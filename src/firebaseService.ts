import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  addDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  orderBy, 
  getDoc,
  getDocFromServer,
  onSnapshot
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { Song, EventItem, ProductItem, DonationConfig, UserConfig, StructureMember, LegendaryMember, Donator, SektePolicy, OfficialLink } from "./types";
import { initialSongs, initialEvents, initialProducts, initialDonation, originalMembers, originalAgungMembers, initialOfficialLinks } from "./initialData";

// --- Collection Names ---
const SONGS_COLL = "songs";
const EVENTS_COLL = "events";
const PRODUCTS_COLL = "products";
const CONFIG_COLL = "donations_config";
const USERS_COLL = "users";
const OWNER_EMAIL = "ysir0184@gmail.com";
const ADMIN_EMAILS = [OWNER_EMAIL];

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

// Helper to surface structured Firestore error info for diagnostics
const handleFirebaseError = (method: string, err: any, opType: OperationType = OperationType.GET, path: string | null = null) => {
  const errInfo: FirestoreErrorInfo = {
    error: err instanceof Error ? err.message : String(err),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType: opType,
    path: path || method
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
};

// Strict server-verified check for Firebase Auth Admin / Owner status (cannot be spoofed via localStorage/F12)
export async function verifyAuthenticatedAdminSession(): Promise<{
  uid: string | null;
  isAdmin: boolean;
  isOwner: boolean;
  role: "member" | "admin" | "owner";
}> {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    return { uid: null, isAdmin: false, isOwner: false, role: "member" };
  }
  const email = (fbUser.email || "").toLowerCase();
  if (fbUser.emailVerified && email === OWNER_EMAIL) {
    return { uid: fbUser.uid, isAdmin: true, isOwner: true, role: "owner" };
  }
  try {
    const userSnap = await getDocFromServer(doc(db, USERS_COLL, fbUser.uid));
    if (userSnap.exists()) {
      const role = normalizeRole(userSnap.data()?.role);
      return {
        uid: fbUser.uid,
        isAdmin: role === "admin" || role === "owner",
        isOwner: role === "owner",
        role
      };
    }
  } catch {
    // Fallback to getDoc only if temporarily offline; Firestore security rules still enforce server-side
    try {
      const cachedSnap = await getDoc(doc(db, USERS_COLL, fbUser.uid));
      if (cachedSnap.exists()) {
        const role = normalizeRole(cachedSnap.data()?.role);
        return {
          uid: fbUser.uid,
          isAdmin: role === "admin" || role === "owner",
          isOwner: role === "owner",
          role
        };
      }
    } catch {
      return { uid: fbUser.uid, isAdmin: false, isOwner: false, role: "member" };
    }
  }
  return { uid: fbUser.uid, isAdmin: false, isOwner: false, role: "member" };
}

// Check whether the currently authenticated Firebase user has owner privileges
export async function canCurrentUserWriteOwner(): Promise<boolean> {
  const session = await verifyAuthenticatedAdminSession();
  return session.isOwner;
}

async function requireCloudOwnerWrite(): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new Error("Harus login dengan akun Google OWNER untuk melakukan tindakan ini.");
  }
  const allowed = await canCurrentUserWriteOwner();
  if (!allowed) {
    throw new Error("Akses ditolak: hanya akun berstatus OWNER yang memiliki izin ini.");
  }
}

// Check whether the currently authenticated Firebase user has admin privileges in Firestore rules
async function canCurrentUserWriteAdmin(): Promise<boolean> {
  const session = await verifyAuthenticatedAdminSession();
  return session.isAdmin;
}

async function requireCloudAdminWrite(): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new Error("Harus login dengan akun Google Admin/Owner agar perubahan tersimpan ke database global dan terlihat semua orang.");
  }
  const allowed = await canCurrentUserWriteAdmin();
  if (!allowed) {
    throw new Error("Akun Google ini tidak memiliki hak Admin/Owner di database. Minta Owner mengubah role akun Anda menjadi ADMIN/OWNER.");
  }
}

// HELPER: Safe primitive coercion so Firestore Timestamps / missing fields never crash React render
function toSafeString(val: unknown, fallback = ""): string {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object" && typeof (val as any).toDate === "function") {
    try {
      return (val as any).toDate().toISOString();
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function toSafeNumber(val: unknown, fallback = 0): number {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeRole(val: unknown): "member" | "admin" | "owner" {
  const r = toSafeString(val, "member").toLowerCase();
  if (r === "owner") return "owner";
  if (r === "admin") return "admin";
  return "member";
}

function normalizeUser(raw: any, fallbackUid = ""): UserConfig {
  const email = toSafeString(raw?.email, "");
  let role = normalizeRole(raw?.role);
  if (email.toLowerCase() === OWNER_EMAIL) {
    role = "owner";
  } else if (ADMIN_EMAILS.includes(email.toLowerCase()) && role === "member") {
    role = "admin";
  }
  return {
    uid: toSafeString(raw?.uid, fallbackUid),
    email,
    displayName: toSafeString(raw?.displayName, "Anonym"),
    photoURL: toSafeString(raw?.photoURL, ""),
    role,
    tier: toSafeString(raw?.tier, role === "owner" ? "Owner Agung" : role === "admin" ? "Atmin Kehormatan" : "Member Agung"),
    registeredAt: toSafeString(raw?.registeredAt, "")
  };
}

// HELPER: Load local storage fallback safely
function getLocalCache<T>(key: string, defaultVal: T): T {
  try {
    const cached = localStorage.getItem(key);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed === null || parsed === undefined) return defaultVal;
      if (Array.isArray(defaultVal) && !Array.isArray(parsed)) return defaultVal;
      if (!Array.isArray(defaultVal) && typeof defaultVal === "object" && (typeof parsed !== "object" || Array.isArray(parsed))) {
        return defaultVal;
      }
      return parsed as T;
    }
  } catch (e) {
    console.error(`Error reading local storage cache for ${key}`, e);
  }
  return defaultVal;
}

// HELPER: Save local storage fallback
function setLocalCache<T>(key: string, val: T) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error(`Error writing local storage cache for ${key}`, e);
  }
}

// --- USER MANAGEMENT ---
export async function getOrCreateUser(uid: string, email: string, displayName: string, photoURL: string): Promise<UserConfig> {
  const userRef = doc(db, USERS_COLL, uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const rawData = snap.data();
      const uData = normalizeUser(rawData, uid);
      const emailLower = (uData.email || "").toLowerCase();
      if (emailLower === OWNER_EMAIL && rawData?.role !== "owner") {
        uData.role = "owner";
        uData.tier = uData.tier || "Owner Agung";
        try {
          await setDoc(userRef, uData, { merge: true });
        } catch (setErr) {
          handleFirebaseError("getOrCreateUser", setErr, OperationType.WRITE, `${USERS_COLL}/${uid}`);
        }
      } else if (ADMIN_EMAILS.includes(emailLower) && rawData?.role !== "admin" && rawData?.role !== "owner") {
        uData.role = "admin";
        uData.tier = uData.tier || "Atmin Kehormatan";
        try {
          await setDoc(userRef, uData, { merge: true });
        } catch (setErr) {
          handleFirebaseError("getOrCreateUser", setErr, OperationType.WRITE, `${USERS_COLL}/${uid}`);
        }
      }
      // Sync list
      const users = getLocalCache<UserConfig[]>("sso_users", []);
      if (!users.some(u => u.uid === uid)) {
        users.push(uData);
        setLocalCache("sso_users", users);
      }
      return uData;
    } else {
      let role: "member" | "admin" | "owner" = "member";
      let tier = "Member Agung";
      
      if (email.toLowerCase() === OWNER_EMAIL) {
        role = "owner";
        tier = "Owner Agung";
      } else if (ADMIN_EMAILS.includes(email.toLowerCase())) {
        role = "admin";
        tier = "Atmin Kehormatan";
      }

      const defaultUser: UserConfig = {
        uid,
        email: email || "",
        displayName: displayName || "Anonym",
        photoURL: photoURL || "",
        role,
        tier,
        registeredAt: new Date().toISOString()
      };
      await setDoc(userRef, defaultUser);
      
      // Update local cache
      const users = getLocalCache<UserConfig[]>("sso_users", []);
      if (!users.some(u => u.uid === uid)) {
        users.push(defaultUser);
        setLocalCache("sso_users", users);
      }
      return defaultUser;
    }
  } catch (err) {
    handleFirebaseError("getOrCreateUser", err, OperationType.GET, `${USERS_COLL}/${uid}`);
    
    // Local storage fallback for auth
    const fallbackRole: "member" | "admin" | "owner" =
      (email || "").toLowerCase() === OWNER_EMAIL
        ? "owner"
        : ADMIN_EMAILS.includes((email || "").toLowerCase())
          ? "admin"
          : "member";
    const defaultUser: UserConfig = {
      uid,
      email: email || "",
      displayName: displayName || "Anonym",
      photoURL: photoURL || "",
      role: fallbackRole,
      tier: fallbackRole === "owner" ? "Owner Agung" : fallbackRole === "admin" ? "Atmin Kehormatan" : "Member Agung",
      registeredAt: new Date().toISOString()
    };
    
    const users = getLocalCache<UserConfig[]>("sso_users", []);
    const existing = users.find(u => u.uid === uid);
    if (existing) {
      return normalizeUser(existing, uid);
    } else {
      users.push(defaultUser);
      setLocalCache("sso_users", users);
      return defaultUser;
    }
  }
}

export async function fetchUsers(): Promise<UserConfig[]> {
  if (!(await canCurrentUserWriteAdmin())) {
    return getLocalCache<UserConfig[]>("sso_users", []).map(u => normalizeUser(u, u?.uid));
  }
  try {
    const q = query(collection(db, USERS_COLL));
    const snap = await getDocs(q);
    const list: UserConfig[] = [];
    snap.forEach((docSnap) => {
      list.push(normalizeUser(docSnap.data(), docSnap.id));
    });
    setLocalCache("sso_users", list);
    return list;
  } catch (err) {
    handleFirebaseError("fetchUsers", err, OperationType.LIST, USERS_COLL);
    return getLocalCache<UserConfig[]>("sso_users", []).map(u => normalizeUser(u, u?.uid));
  }
}

export async function updateUserRoleAndTier(uid: string, role: "member" | "admin" | "owner", tier: string): Promise<boolean> {
  await requireCloudAdminWrite();
  const isOwnerCaller = await canCurrentUserWriteOwner();

  try {
    const userRef = doc(db, USERS_COLL, uid);
    const targetSnap = await getDoc(userRef);
    const targetRole = targetSnap.exists() ? normalizeRole(targetSnap.data()?.role) : "member";
    if (!isOwnerCaller && (targetRole !== "member" || role !== "member")) {
      throw new Error("Hanya OWNER yang dapat mengangkat atau mengubah pangkat Admin/Owner.");
    }

    await updateDoc(userRef, { role, tier });
    const users = getLocalCache<UserConfig[]>("sso_users", []);
    const idx = users.findIndex(u => u.uid === uid);
    if (idx !== -1) {
      users[idx].role = role;
      users[idx].tier = tier;
      setLocalCache("sso_users", users);
    }
    return true;
  } catch (err: any) {
    handleFirebaseError("updateUserRoleAndTier", err, OperationType.UPDATE, `${USERS_COLL}/${uid}`);
    throw new Error(err?.message || "Gagal memperbarui hak akses member di Firestore.");
  }
}

export async function deleteUser(uid: string): Promise<boolean> {
  await requireCloudAdminWrite();
  const isOwnerCaller = await canCurrentUserWriteOwner();

  try {
    const userRef = doc(db, USERS_COLL, uid);
    const targetSnap = await getDoc(userRef);
    const targetRole = targetSnap.exists() ? normalizeRole(targetSnap.data()?.role) : "member";
    if (!isOwnerCaller && targetRole !== "member") {
      throw new Error("Hanya OWNER yang dapat menghapus akun Admin atau Owner.");
    }

    await deleteDoc(userRef);
    const users = getLocalCache<UserConfig[]>("sso_users", []);
    setLocalCache("sso_users", users.filter(u => u.uid !== uid));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteUser", err, OperationType.DELETE, `${USERS_COLL}/${uid}`);
    throw new Error(err?.message || "Gagal menghapus member di Firestore.");
  }
}

// --- SEEDING COORDINATOR ---
export interface SeedingStatus {
  targetName: string;
  goal: number;
  collected: number;
  songs?: boolean;
  events?: boolean;
  products?: boolean;
  structures?: boolean;
  legendary?: boolean;
  donators?: boolean;
  policies?: boolean;
  links?: boolean;
}

let cachedSeedingStatus: SeedingStatus | null = null;
let cachedSeedingStatusAt = 0;
let seedingStatusInFlight: Promise<SeedingStatus> | null = null;

export async function getSeedingStatusDoc(forceRefresh = false): Promise<SeedingStatus> {
  const now = Date.now();
  if (!forceRefresh && cachedSeedingStatus && now - cachedSeedingStatusAt < 5000) {
    return cachedSeedingStatus;
  }
  if (!forceRefresh && seedingStatusInFlight) {
    return seedingStatusInFlight;
  }

  seedingStatusInFlight = (async () => {
    const docRef = doc(db, CONFIG_COLL, "seeding_status");
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as SeedingStatus;
        cachedSeedingStatus = data;
        cachedSeedingStatusAt = Date.now();
        setLocalCache("sso_seeding_status", data);
        return data;
      }
    } catch (err) {
      handleFirebaseError("getSeedingStatusDoc", err, OperationType.GET, `${CONFIG_COLL}/seeding_status`);
      const local = getLocalCache<SeedingStatus | null>("sso_seeding_status", null);
      if (local) return local;
    }

    const defaultStatus: SeedingStatus = {
      targetName: "SSO Seeding Standard - Do Not Delete",
      goal: 0,
      collected: 0
    };
    cachedSeedingStatus = defaultStatus;
    cachedSeedingStatusAt = Date.now();
    return defaultStatus;
  })();

  try {
    return await seedingStatusInFlight;
  } finally {
    seedingStatusInFlight = null;
  }
}

export async function markCollectionSeeded(key: keyof Omit<SeedingStatus, "targetName" | "goal" | "collected">): Promise<void> {
  if (!(await canCurrentUserWriteAdmin())) {
    return;
  }

  const current = { ...(await getSeedingStatusDoc(true)) };
  current[key] = true;

  const docRef = doc(db, CONFIG_COLL, "seeding_status");
  try {
    await setDoc(docRef, current, { merge: true });
    cachedSeedingStatus = current;
    cachedSeedingStatusAt = Date.now();
    setLocalCache("sso_seeding_status", current);
  } catch (err) {
    handleFirebaseError("markCollectionSeeded", err, OperationType.WRITE, `${CONFIG_COLL}/seeding_status`);
  }
}

// --- SONGS MANAGEMENT ---
export async function getSongs(): Promise<Song[]> {
  try {
    const q = query(collection(db, SONGS_COLL), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.songs) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedSongs();
          if (seeded) {
            await markCollectionSeeded("songs");
          }
        }
        return getLocalCache<Song[]>("sso_songs", initialSongs);
      }
      // Intentionally cleared
      setLocalCache("sso_songs", []);
      return [];
    }
    const list: Song[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        title: toSafeString(d?.title, "Tanpa Judul"),
        artist: toSafeString(d?.artist, "Anonim"),
        desc: toSafeString(d?.desc, ""),
        audio: toSafeString(d?.audio, ""),
        createdAt: toSafeString(d?.createdAt, "")
      });
    });
    setLocalCache("sso_songs", list);
    
    // Auto-mark seeded if there are items in the database (only by an authenticated admin)
    const status = await getSeedingStatusDoc();
    if (!status.songs) {
      await markCollectionSeeded("songs");
    }
    
    return list;
  } catch (err) {
    handleFirebaseError("getSongs", err, OperationType.LIST, SONGS_COLL);
    // Local fallback
    return getLocalCache<Song[]>("sso_songs", initialSongs);
  }
}

export async function addSong(song: Omit<Song, "id">): Promise<Song | null> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, SONGS_COLL), {
      ...song,
      createdAt: new Date().toISOString()
    });
    const realSong: Song = { id: docRef.id, ...song };
    const latestSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
    setLocalCache("sso_songs", [realSong, ...latestSongs]);
    await markCollectionSeeded("songs");
    return realSong;
  } catch (err: any) {
    handleFirebaseError("addSong", err, OperationType.CREATE, SONGS_COLL);
    throw new Error(err?.message || "Gagal menyimpan lagu ke Firestore.");
  }
}

export async function deleteSong(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, SONGS_COLL, id));
    const currentSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
    setLocalCache("sso_songs", currentSongs.filter(s => s.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteSong", err, OperationType.DELETE, `${SONGS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus lagu dari Firestore.");
  }
}

export async function updateSong(id: string, updateData: Partial<Song>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, SONGS_COLL, id), updateData);
    const currentSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
    setLocalCache("sso_songs", currentSongs.map(s => s.id === id ? { ...s, ...updateData } as Song : s));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateSong", err, OperationType.UPDATE, `${SONGS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui lagu di Firestore.");
  }
}

async function seedSongs(): Promise<boolean> {
  try {
    for (const song of initialSongs) {
      const { id, ...data } = song;
      await setDoc(doc(db, SONGS_COLL, id), {
        ...data,
        createdAt: new Date().toISOString()
      });
    }
    setLocalCache("sso_songs", initialSongs);
    return true;
  } catch (err) {
    handleFirebaseError("seedSongs", err, OperationType.WRITE, SONGS_COLL);
    return false;
  }
}

// --- EVENTS MANAGEMENT ---
export async function getEvents(): Promise<EventItem[]> {
  try {
    const q = query(collection(db, EVENTS_COLL), orderBy("date", "asc"));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.events) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedEvents();
          if (seeded) {
            await markCollectionSeeded("events");
          }
        }
        return getLocalCache<EventItem[]>("sso_events", initialEvents);
      }
      // Intentionally cleared
      setLocalCache("sso_events", []);
      return [];
    }
    const list: EventItem[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        nama: toSafeString(d?.nama, "Acara Sekte"),
        lokasi: toSafeString(d?.lokasi, "-"),
        date: toSafeString(d?.date, ""),
        time: toSafeString(d?.time, "00:00"),
        deskripsi: toSafeString(d?.deskripsi, ""),
        createdAt: toSafeString(d?.createdAt, "")
      });
    });
    setLocalCache("sso_events", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.events) {
      await markCollectionSeeded("events");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getEvents", err, OperationType.LIST, EVENTS_COLL);
    return getLocalCache<EventItem[]>("sso_events", initialEvents);
  }
}

export async function addEvent(event: Omit<EventItem, "id">): Promise<EventItem | null> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, EVENTS_COLL), {
      ...event,
      createdAt: new Date().toISOString()
    });
    const realEvent: EventItem = { id: docRef.id, ...event };
    const latestEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
    setLocalCache("sso_events", [...latestEvents, realEvent]);
    await markCollectionSeeded("events");
    return realEvent;
  } catch (err: any) {
    handleFirebaseError("addEvent", err, OperationType.CREATE, EVENTS_COLL);
    throw new Error(err?.message || "Gagal menyimpan jadwal ke Firestore.");
  }
}

export async function deleteEvent(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, EVENTS_COLL, id));
    const currentEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
    setLocalCache("sso_events", currentEvents.filter(e => e.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteEvent", err, OperationType.DELETE, `${EVENTS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus jadwal dari Firestore.");
  }
}

export async function updateEvent(id: string, updateData: Partial<EventItem>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, EVENTS_COLL, id), updateData);
    const currentEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
    setLocalCache("sso_events", currentEvents.map(e => e.id === id ? { ...e, ...updateData } as EventItem : e));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateEvent", err, OperationType.UPDATE, `${EVENTS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui jadwal di Firestore.");
  }
}

async function seedEvents(): Promise<boolean> {
  try {
    for (const ev of initialEvents) {
      const { id, ...data } = ev;
      await setDoc(doc(db, EVENTS_COLL, id), {
        ...data,
        createdAt: new Date().toISOString()
      });
    }
    setLocalCache("sso_events", initialEvents);
    return true;
  } catch (err) {
    handleFirebaseError("seedEvents", err, OperationType.WRITE, EVENTS_COLL);
    return false;
  }
}

// --- PRODUCTS MANAGEMENT ---
export async function getProducts(): Promise<ProductItem[]> {
  try {
    const q = query(collection(db, PRODUCTS_COLL), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.products) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedProducts();
          if (seeded) {
            await markCollectionSeeded("products");
          }
        }
        return getLocalCache<ProductItem[]>("sso_products", initialProducts);
      }
      // Intentionally cleared
      setLocalCache("sso_products", []);
      return [];
    }
    const list: ProductItem[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        nama: toSafeString(d?.nama, "Produk Sekte"),
        harga: typeof d?.harga === "number" ? toSafeNumber(d.harga, 0) : toSafeString(d?.harga, "Disesuaikan"),
        desc: toSafeString(d?.desc, ""),
        foto: toSafeString(d?.foto, ""),
        createdAt: toSafeString(d?.createdAt, "")
      });
    });
    setLocalCache("sso_products", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.products) {
      await markCollectionSeeded("products");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getProducts", err, OperationType.LIST, PRODUCTS_COLL);
    return getLocalCache<ProductItem[]>("sso_products", initialProducts);
  }
}

export async function addProduct(prod: Omit<ProductItem, "id">): Promise<ProductItem | null> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, PRODUCTS_COLL), {
      ...prod,
      createdAt: new Date().toISOString()
    });
    const realProd: ProductItem = { id: docRef.id, ...prod };
    const latestProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
    setLocalCache("sso_products", [realProd, ...latestProds]);
    await markCollectionSeeded("products");
    return realProd;
  } catch (err: any) {
    handleFirebaseError("addProduct", err, OperationType.CREATE, PRODUCTS_COLL);
    throw new Error(err?.message || "Gagal menyimpan produk ke Firestore.");
  }
}

export async function updateProduct(id: string, prod: Partial<ProductItem>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, PRODUCTS_COLL, id), prod);
    const currentProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
    setLocalCache("sso_products", currentProds.map(p => (p.id === id ? { ...p, ...prod } as ProductItem : p)));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateProduct", err, OperationType.UPDATE, `${PRODUCTS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui produk di Firestore.");
  }
}

export async function deleteProduct(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, PRODUCTS_COLL, id));
    const currentProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
    setLocalCache("sso_products", currentProds.filter(p => p.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteProduct", err, OperationType.DELETE, `${PRODUCTS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus produk dari Firestore.");
  }
}

async function seedProducts(): Promise<boolean> {
  try {
    for (const prod of initialProducts) {
      const { id, ...data } = prod;
      await setDoc(doc(db, PRODUCTS_COLL, id), {
        ...data,
        createdAt: new Date().toISOString()
      });
    }
    setLocalCache("sso_products", initialProducts);
    return true;
  } catch (err) {
    handleFirebaseError("seedProducts", err, OperationType.WRITE, PRODUCTS_COLL);
    return false;
  }
}

// --- DONATION CONFIG MANAGEMENT ---
export async function getDonationConfig(): Promise<DonationConfig> {
  const docRef = doc(db, CONFIG_COLL, "global_config");
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const raw = snap.data();
      const data: DonationConfig = {
        targetName: toSafeString(raw?.targetName, initialDonation.targetName),
        goal: toSafeNumber(raw?.goal, initialDonation.goal),
        collected: toSafeNumber(raw?.collected, initialDonation.collected),
        paymentLink: toSafeString(raw?.paymentLink, initialDonation.paymentLink || ""),
        benefits: Array.isArray(raw?.benefits)
          ? raw.benefits.map((b: unknown) => toSafeString(b, "")).filter(Boolean)
          : initialDonation.benefits
      };
      setLocalCache("sso_donation_config", data);
      return data;
    } else {
      if (await canCurrentUserWriteOwner()) {
        await setDoc(docRef, initialDonation);
        setLocalCache("sso_donation_config", initialDonation);
      }
      return getLocalCache<DonationConfig>("sso_donation_config", initialDonation);
    }
  } catch (err) {
    handleFirebaseError("getDonationConfig", err, OperationType.GET, `${CONFIG_COLL}/global_config`);
    return getLocalCache<DonationConfig>("sso_donation_config", initialDonation);
  }
}

export async function updateDonationConfig(config: DonationConfig): Promise<boolean> {
  await requireCloudAdminWrite();
  const isOwnerCaller = await canCurrentUserWriteOwner();

  const docRef = doc(db, CONFIG_COLL, "global_config");
  try {
    const existingSnap = await getDoc(docRef);
    const hasExistingPaymentLink = existingSnap.exists() && typeof existingSnap.data()?.paymentLink === "string";
    const existingPaymentLink = hasExistingPaymentLink ? existingSnap.data()!.paymentLink : "";

    let payloadToWrite: Record<string, any>;
    let cachedConfig: DonationConfig;

    if (isOwnerCaller) {
      payloadToWrite = {
        targetName: config.targetName,
        goal: config.goal,
        collected: config.collected,
        paymentLink: config.paymentLink || "",
        benefits: Array.isArray(config.benefits) ? config.benefits : []
      };
      cachedConfig = payloadToWrite as DonationConfig;
    } else {
      const baseConfig = {
        targetName: config.targetName,
        goal: config.goal,
        collected: config.collected,
        benefits: Array.isArray(config.benefits) ? config.benefits : []
      };
      payloadToWrite = hasExistingPaymentLink
        ? { ...baseConfig, paymentLink: existingPaymentLink }
        : { ...baseConfig };
      cachedConfig = {
        ...baseConfig,
        paymentLink: existingPaymentLink || initialDonation.paymentLink || ""
      };
    }

    await setDoc(docRef, payloadToWrite);
    setLocalCache("sso_donation_config", cachedConfig);
    return true;
  } catch (err: any) {
    handleFirebaseError("updateDonationConfig", err, OperationType.WRITE, `${CONFIG_COLL}/global_config`);
    throw new Error(err?.message || "Gagal menyimpan konfigurasi donasi ke Firestore.");
  }
}

// --- STRUCTURES MANAGEMENT ---
const STRUCTURES_COLL = "structures";

export async function getStructures(): Promise<StructureMember[]> {
  try {
    const q = query(collection(db, STRUCTURES_COLL));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.structures) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedStructures();
          if (seeded) {
            await markCollectionSeeded("structures");
          }
        }
        return getLocalCache<StructureMember[]>("sso_structures", originalMembers);
      }
      // Intentionally cleared
      setLocalCache("sso_structures", []);
      return [];
    }
    const list: StructureMember[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const name = toSafeString(d?.name, "Pengurus");
      list.push({
        id: docSnap.id,
        name,
        avatar: toSafeString(d?.avatar, name.substring(0, 2).toUpperCase() || "SS"),
        role: toSafeString(d?.role, "Member"),
        title: toSafeString(d?.title, ""),
        desc: toSafeString(d?.desc, ""),
        color: toSafeString(d?.color, "from-slate-500 to-slate-600"),
        badgeColor: toSafeString(d?.badgeColor, "bg-slate-500/10 text-slate-400 border-slate-500/20"),
        order: toSafeNumber(d?.order, 0)
      });
    });
    list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    setLocalCache("sso_structures", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.structures) {
      await markCollectionSeeded("structures");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getStructures", err, OperationType.LIST, STRUCTURES_COLL);
    return getLocalCache<StructureMember[]>("sso_structures", originalMembers);
  }
}

export async function addStructure(member: Omit<StructureMember, "id">): Promise<StructureMember | null> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, STRUCTURES_COLL), {
      ...member,
      order: member.order ?? Date.now()
    });
    const realMember: StructureMember = { id: docRef.id, ...member };
    const currentList = getLocalCache<StructureMember[]>("sso_structures", originalMembers);
    setLocalCache("sso_structures", [...currentList, realMember]);
    await markCollectionSeeded("structures");
    return realMember;
  } catch (err: any) {
    handleFirebaseError("addStructure", err, OperationType.CREATE, STRUCTURES_COLL);
    throw new Error(err?.message || "Gagal menyimpan pengurus ke Firestore.");
  }
}

export async function updateStructure(id: string, member: Partial<StructureMember>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, STRUCTURES_COLL, id), member);
    const currentList = getLocalCache<StructureMember[]>("sso_structures", originalMembers);
    setLocalCache("sso_structures", currentList.map(m => m.id === id ? { ...m, ...member } as StructureMember : m));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateStructure", err, OperationType.UPDATE, `${STRUCTURES_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui pengurus di Firestore.");
  }
}

export async function deleteStructure(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, STRUCTURES_COLL, id));
    const currentList = getLocalCache<StructureMember[]>("sso_structures", originalMembers);
    setLocalCache("sso_structures", currentList.filter(m => m.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteStructure", err, OperationType.DELETE, `${STRUCTURES_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus pengurus dari Firestore.");
  }
}

async function seedStructures(): Promise<boolean> {
  try {
    let order = 1;
    for (const member of originalMembers) {
      const id = "struct_" + order;
      await setDoc(doc(db, STRUCTURES_COLL, id), {
        name: member.name,
        avatar: member.avatar,
        role: member.role,
        title: member.title,
        desc: member.desc,
        color: member.color,
        badgeColor: member.badgeColor,
        order: order++
      });
    }
    setLocalCache("sso_structures", originalMembers);
    return true;
  } catch (err) {
    handleFirebaseError("seedStructures", err, OperationType.WRITE, STRUCTURES_COLL);
    return false;
  }
}

// --- LEGENDARY MEMBERS MANAGEMENT ---
const LEGENDARY_COLL = "legendary_members";

export async function getLegendaryMembers(): Promise<LegendaryMember[]> {
  try {
    const q = query(collection(db, LEGENDARY_COLL));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.legendary) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedLegendaryMembers();
          if (seeded) {
            await markCollectionSeeded("legendary");
          }
        }
        return getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
      }
      // Intentionally cleared
      setLocalCache("sso_legendary", []);
      return [];
    }
    const list: LegendaryMember[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const name = toSafeString(d?.name, "Legenda");
      list.push({
        id: docSnap.id,
        name,
        avatar: toSafeString(d?.avatar, name.substring(0, 2).toUpperCase() || "LG"),
        tier: toSafeString(d?.tier, "LEGEND"),
        tagline: toSafeString(d?.tagline, ""),
        since: toSafeString(d?.since, "-"),
        rank: toSafeString(d?.rank, "Legenda"),
        color: toSafeString(d?.color, "from-rose-500 to-red-600"),
        glowColor: toSafeString(d?.glowColor, "rgba(244, 63, 94, 0.4)"),
        order: toSafeNumber(d?.order, 0)
      });
    });
    list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    setLocalCache("sso_legendary", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.legendary) {
      await markCollectionSeeded("legendary");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getLegendaryMembers", err, OperationType.LIST, LEGENDARY_COLL);
    return getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
  }
}

export async function addLegendaryMember(member: Omit<LegendaryMember, "id">): Promise<LegendaryMember | null> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, LEGENDARY_COLL), {
      ...member,
      order: member.order ?? Date.now()
    });
    const realMember: LegendaryMember = { id: docRef.id, ...member };
    const currentList = getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
    setLocalCache("sso_legendary", [...currentList, realMember]);
    await markCollectionSeeded("legendary");
    return realMember;
  } catch (err: any) {
    handleFirebaseError("addLegendaryMember", err, OperationType.CREATE, LEGENDARY_COLL);
    throw new Error(err?.message || "Gagal menyimpan Legenda Agung ke Firestore.");
  }
}

export async function updateLegendaryMember(id: string, member: Partial<LegendaryMember>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, LEGENDARY_COLL, id), member);
    const currentList = getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
    setLocalCache("sso_legendary", currentList.map(m => m.id === id ? { ...m, ...member } as LegendaryMember : m));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateLegendaryMember", err, OperationType.UPDATE, `${LEGENDARY_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui Legenda Agung di Firestore.");
  }
}

export async function deleteLegendaryMember(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, LEGENDARY_COLL, id));
    const currentList = getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
    setLocalCache("sso_legendary", currentList.filter(m => m.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteLegendaryMember", err, OperationType.DELETE, `${LEGENDARY_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus Legenda Agung dari Firestore.");
  }
}

async function seedLegendaryMembers(): Promise<boolean> {
  try {
    let order = 1;
    for (const member of originalAgungMembers) {
      const id = member.id || "legend_" + order;
      await setDoc(doc(db, LEGENDARY_COLL, id), {
        name: member.name,
        avatar: member.avatar,
        tier: member.tier,
        tagline: member.tagline,
        since: member.since,
        rank: member.rank,
        color: member.color,
        glowColor: member.glowColor,
        order: order++
      });
    }
    setLocalCache("sso_legendary", originalAgungMembers);
    return true;
  } catch (err) {
    handleFirebaseError("seedLegendaryMembers", err, OperationType.WRITE, LEGENDARY_COLL);
    return false;
  }
}

// --- DONATORS / LEADERBOARD MANAGEMENT ---
const DONATORS_COLL = "donators";
const POLICIES_COLL = "policies";

const initialDonators: Donator[] = [
  {
    id: "donator_1",
    name: "Acong Slai",
    amount: 500000,
    message: "Dukungan penuh demi kelancaran server kuil!",
    date: "2026-06-20"
  },
  {
    id: "donator_2",
    name: "Lord Biskuit",
    amount: 1000000,
    message: "Upah biskuit sebulan disumbangkan demi portal suci.",
    date: "2026-06-21"
  }
];

const initialPolicies: SektePolicy[] = [
  {
    id: "policy_1",
    number: "01.",
    title: "KESETIAAN KEPADA AJARAN",
    content: "Menjaga martabat, menghargai sesama member, serta tidak memicu perselisihan di forum luar. Prioritaskan biskuit Slai Olai sebagai pusaka resmi sekte."
  },
  {
    id: "policy_2",
    number: "02.",
    title: "PENGAMANAN IDENTITAS",
    content: "Semua sandi portal dan kode otentikasi admin adalah rahasia spiritual. Dilarang membagikan atau meretas sistem jika Anda tidak terdaftar sebagai Atmin atau pengurus kehormatan."
  },
  {
    id: "policy_3",
    number: "03.",
    title: "REPUTASI BERSAMA",
    content: "Gunakan layanan donasi, musik, dan obrolan secara sehat. Semua kontribusi keuangan diarahkan seutuhnya buat kelangsungan server portal online."
  }
];

export async function getDonators(): Promise<Donator[]> {
  try {
    const q = query(collection(db, DONATORS_COLL));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.donators) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedDonators();
          if (seeded) {
            await markCollectionSeeded("donators");
          }
        }
        return getLocalCache<Donator[]>("sso_donators", initialDonators);
      }
      // Intentionally cleared
      setLocalCache("sso_donators", []);
      return [];
    }
    const list: Donator[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        name: toSafeString(d?.name, "Donatur"),
        amount: toSafeNumber(d?.amount, 0),
        message: toSafeString(d?.message, ""),
        date: toSafeString(d?.date, ""),
        createdAt: toSafeString(d?.createdAt, "")
      });
    });
    // Sort by amount desc (leaderboard!)
    list.sort((a, b) => b.amount - a.amount);
    setLocalCache("sso_donators", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.donators) {
      await markCollectionSeeded("donators");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getDonators", err, OperationType.LIST, DONATORS_COLL);
    return getLocalCache<Donator[]>("sso_donators", initialDonators);
  }
}

export async function addDonator(donator: Omit<Donator, "id">): Promise<Donator> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, DONATORS_COLL), {
      ...donator,
      createdAt: new Date().toISOString()
    });
    const realDonator: Donator = { ...donator, id: docRef.id };
    const current = getLocalCache<Donator[]>("sso_donators", initialDonators);
    setLocalCache("sso_donators", [...current, realDonator]);
    await markCollectionSeeded("donators");
    return realDonator;
  } catch (err: any) {
    handleFirebaseError("addDonator", err, OperationType.CREATE, DONATORS_COLL);
    throw new Error(err?.message || "Gagal menyimpan donatur ke Firestore.");
  }
}

export async function updateDonator(id: string, updateData: Partial<Donator>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, DONATORS_COLL, id), updateData);
    const current = getLocalCache<Donator[]>("sso_donators", initialDonators);
    setLocalCache("sso_donators", current.map(d => d.id === id ? { ...d, ...updateData } : d));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateDonator", err, OperationType.UPDATE, `${DONATORS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui donatur di Firestore.");
  }
}

export async function deleteDonator(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, DONATORS_COLL, id));
    const current = getLocalCache<Donator[]>("sso_donators", initialDonators);
    setLocalCache("sso_donators", current.filter(d => d.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteDonator", err, OperationType.DELETE, `${DONATORS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus donatur dari Firestore.");
  }
}

async function seedDonators(): Promise<boolean> {
  try {
    for (const d of initialDonators) {
      await setDoc(doc(db, DONATORS_COLL, d.id), {
        name: d.name,
        amount: d.amount,
        message: d.message || "",
        date: d.date || new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString()
      });
    }
    setLocalCache("sso_donators", initialDonators);
    return true;
  } catch (err) {
    handleFirebaseError("seedDonators", err, OperationType.WRITE, DONATORS_COLL);
    return false;
  }
}

export async function getSektePolicies(): Promise<SektePolicy[]> {
  try {
    const q = query(collection(db, POLICIES_COLL));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.policies) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedPolicies();
          if (seeded) {
            await markCollectionSeeded("policies");
          }
        }
        return getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
      }
      // Intentionally cleared
      setLocalCache("sso_policies", []);
      return [];
    }
    const list: SektePolicy[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        number: toSafeString(d?.number, "00."),
        title: toSafeString(d?.title, "Kebijakan"),
        content: toSafeString(d?.content, ""),
        createdAt: toSafeString(d?.createdAt, "")
      });
    });
    // Sort by number
    list.sort((a, b) => a.number.localeCompare(b.number));
    setLocalCache("sso_policies", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.policies) {
      await markCollectionSeeded("policies");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getSektePolicies", err, OperationType.LIST, POLICIES_COLL);
    return getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
  }
}

export async function addSektePolicy(policy: Omit<SektePolicy, "id">): Promise<SektePolicy> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, POLICIES_COLL), {
      ...policy,
      createdAt: new Date().toISOString()
    });
    const realPolicy: SektePolicy = { ...policy, id: docRef.id };
    const current = getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
    setLocalCache("sso_policies", [...current, realPolicy]);
    await markCollectionSeeded("policies");
    return realPolicy;
  } catch (err: any) {
    handleFirebaseError("addSektePolicy", err, OperationType.CREATE, POLICIES_COLL);
    throw new Error(err?.message || "Gagal menyimpan kebijakan ke Firestore.");
  }
}

export async function updateSektePolicy(id: string, updateData: Partial<SektePolicy>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, POLICIES_COLL, id), updateData);
    const current = getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
    setLocalCache("sso_policies", current.map(p => p.id === id ? { ...p, ...updateData } : p));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateSektePolicy", err, OperationType.UPDATE, `${POLICIES_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui kebijakan di Firestore.");
  }
}

export async function deleteSektePolicy(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, POLICIES_COLL, id));
    const current = getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
    setLocalCache("sso_policies", current.filter(p => p.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteSektePolicy", err, OperationType.DELETE, `${POLICIES_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus kebijakan dari Firestore.");
  }
}

async function seedPolicies(): Promise<boolean> {
  try {
    for (const p of initialPolicies) {
      await setDoc(doc(db, POLICIES_COLL, p.id), {
        number: p.number,
        title: p.title,
        content: p.content,
        createdAt: new Date().toISOString()
      });
    }
    setLocalCache("sso_policies", initialPolicies);
    return true;
  } catch (err) {
    handleFirebaseError("seedPolicies", err, OperationType.WRITE, POLICIES_COLL);
    return false;
  }
}

// --- OFFICIAL LINKS DIRECTORY MANAGEMENT ---
const OFFICIAL_LINKS_COLL = "official_links";

export async function getOfficialLinks(): Promise<OfficialLink[]> {
  try {
    const q = query(collection(db, OFFICIAL_LINKS_COLL), orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.links) {
        if (await canCurrentUserWriteAdmin()) {
          const seeded = await seedOfficialLinks();
          if (seeded) {
            await markCollectionSeeded("links");
          }
        }
        return getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
      }
      // Intentionally cleared
      setLocalCache("sso_official_links", []);
      return [];
    }
    const list: OfficialLink[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        title: toSafeString(d?.title, "Tautan"),
        url: toSafeString(d?.url, "#"),
        desc: toSafeString(d?.desc, ""),
        badge: toSafeString(d?.badge, "URL"),
        createdAt: toSafeString(d?.createdAt, "")
      });
    });
    setLocalCache("sso_official_links", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.links) {
      await markCollectionSeeded("links");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getOfficialLinks", err, OperationType.LIST, OFFICIAL_LINKS_COLL);
    return getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
  }
}

export async function addOfficialLink(link: Omit<OfficialLink, "id">): Promise<OfficialLink> {
  await requireCloudAdminWrite();

  try {
    const docRef = await addDoc(collection(db, OFFICIAL_LINKS_COLL), {
      ...link,
      createdAt: new Date().toISOString()
    });
    const saved: OfficialLink = { ...link, id: docRef.id };
    const latest = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
    setLocalCache("sso_official_links", [...latest, saved]);
    await markCollectionSeeded("links");
    return saved;
  } catch (err: any) {
    handleFirebaseError("addOfficialLink", err, OperationType.CREATE, OFFICIAL_LINKS_COLL);
    throw new Error(err?.message || "Gagal menyimpan tautan ke Firestore.");
  }
}

export async function updateOfficialLink(id: string, updateData: Partial<OfficialLink>): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await updateDoc(doc(db, OFFICIAL_LINKS_COLL, id), updateData);
    const current = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
    setLocalCache("sso_official_links", current.map(l => l.id === id ? { ...l, ...updateData } as OfficialLink : l));
    return true;
  } catch (err: any) {
    handleFirebaseError("updateOfficialLink", err, OperationType.UPDATE, `${OFFICIAL_LINKS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal memperbarui tautan di Firestore.");
  }
}

export async function deleteOfficialLink(id: string): Promise<boolean> {
  await requireCloudAdminWrite();

  try {
    await deleteDoc(doc(db, OFFICIAL_LINKS_COLL, id));
    const current = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
    setLocalCache("sso_official_links", current.filter(l => l.id !== id));
    return true;
  } catch (err: any) {
    handleFirebaseError("deleteOfficialLink", err, OperationType.DELETE, `${OFFICIAL_LINKS_COLL}/${id}`);
    throw new Error(err?.message || "Gagal menghapus tautan dari Firestore.");
  }
}

async function seedOfficialLinks(): Promise<boolean> {
  try {
    for (const link of initialOfficialLinks) {
      await setDoc(doc(db, OFFICIAL_LINKS_COLL, link.id), {
        title: link.title,
        url: link.url,
        desc: link.desc,
        badge: link.badge,
        createdAt: new Date().toISOString()
      });
    }
    setLocalCache("sso_official_links", initialOfficialLinks);
    return true;
  } catch (err) {
    handleFirebaseError("seedOfficialLinks", err, OperationType.WRITE, OFFICIAL_LINKS_COLL);
    return false;
  }
}

export interface PortalRealtimeCallbacks {
  onSongs: (songs: Song[]) => void;
  onEvents: (events: EventItem[]) => void;
  onProducts: (products: ProductItem[]) => void;
  onStructures: (structures: StructureMember[]) => void;
  onLegendaries: (legendaries: LegendaryMember[]) => void;
  onDonators: (donators: Donator[]) => void;
  onPolicies: (policies: SektePolicy[]) => void;
  onOfficialLinks: (links: OfficialLink[]) => void;
  onDonationConfig: (config: DonationConfig) => void;
}

export function subscribeToPortalDatabase(callbacks: PortalRealtimeCallbacks): () => void {
  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, SONGS_COLL), orderBy("createdAt", "desc")),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.songs) {
            setLocalCache("sso_songs", []);
            callbacks.onSongs([]);
          }
          return;
        }
        const list: Song[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            title: toSafeString(d?.title, "Tanpa Judul"),
            artist: toSafeString(d?.artist, "Anonim"),
            desc: toSafeString(d?.desc, ""),
            audio: toSafeString(d?.audio, ""),
            createdAt: toSafeString(d?.createdAt, "")
          });
        });
        setLocalCache("sso_songs", list);
        callbacks.onSongs(list);
      },
      (err) => handleFirebaseError("onSnapshot:songs", err, OperationType.LIST, SONGS_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, EVENTS_COLL), orderBy("date", "asc")),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.events) {
            setLocalCache("sso_events", []);
            callbacks.onEvents([]);
          }
          return;
        }
        const list: EventItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            nama: toSafeString(d?.nama, "Acara Sekte"),
            lokasi: toSafeString(d?.lokasi, "-"),
            date: toSafeString(d?.date, ""),
            time: toSafeString(d?.time, "00:00"),
            deskripsi: toSafeString(d?.deskripsi, ""),
            createdAt: toSafeString(d?.createdAt, "")
          });
        });
        setLocalCache("sso_events", list);
        callbacks.onEvents(list);
      },
      (err) => handleFirebaseError("onSnapshot:events", err, OperationType.LIST, EVENTS_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, PRODUCTS_COLL), orderBy("createdAt", "desc")),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.products) {
            setLocalCache("sso_products", []);
            callbacks.onProducts([]);
          }
          return;
        }
        const list: ProductItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            nama: toSafeString(d?.nama, "Produk Sekte"),
            harga: typeof d?.harga === "number" ? toSafeNumber(d.harga, 0) : toSafeString(d?.harga, "Disesuaikan"),
            desc: toSafeString(d?.desc, ""),
            foto: toSafeString(d?.foto, ""),
            createdAt: toSafeString(d?.createdAt, "")
          });
        });
        setLocalCache("sso_products", list);
        callbacks.onProducts(list);
      },
      (err) => handleFirebaseError("onSnapshot:products", err, OperationType.LIST, PRODUCTS_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, STRUCTURES_COLL)),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.structures) {
            setLocalCache("sso_structures", []);
            callbacks.onStructures([]);
          }
          return;
        }
        const list: StructureMember[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const name = toSafeString(d?.name, "Pengurus");
          list.push({
            id: docSnap.id,
            name,
            avatar: toSafeString(d?.avatar, name.substring(0, 2).toUpperCase() || "SS"),
            role: toSafeString(d?.role, "Member"),
            title: toSafeString(d?.title, ""),
            desc: toSafeString(d?.desc, ""),
            color: toSafeString(d?.color, "from-slate-500 to-slate-600"),
            badgeColor: toSafeString(d?.badgeColor, "bg-slate-500/10 text-slate-400 border-slate-500/20"),
            order: toSafeNumber(d?.order, 0)
          });
        });
        list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setLocalCache("sso_structures", list);
        callbacks.onStructures(list);
      },
      (err) => handleFirebaseError("onSnapshot:structures", err, OperationType.LIST, STRUCTURES_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, LEGENDARY_COLL)),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.legendary) {
            setLocalCache("sso_legendary", []);
            callbacks.onLegendaries([]);
          }
          return;
        }
        const list: LegendaryMember[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const name = toSafeString(d?.name, "Legenda");
          list.push({
            id: docSnap.id,
            name,
            avatar: toSafeString(d?.avatar, name.substring(0, 2).toUpperCase() || "LG"),
            tier: toSafeString(d?.tier, "LEGEND"),
            tagline: toSafeString(d?.tagline, ""),
            since: toSafeString(d?.since, "-"),
            rank: toSafeString(d?.rank, "Legenda"),
            color: toSafeString(d?.color, "from-rose-500 to-red-600"),
            glowColor: toSafeString(d?.glowColor, "rgba(244, 63, 94, 0.4)"),
            order: toSafeNumber(d?.order, 0)
          });
        });
        list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setLocalCache("sso_legendary", list);
        callbacks.onLegendaries(list);
      },
      (err) => handleFirebaseError("onSnapshot:legendaries", err, OperationType.LIST, LEGENDARY_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, DONATORS_COLL)),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.donators) {
            setLocalCache("sso_donators", []);
            callbacks.onDonators([]);
          }
          return;
        }
        const list: Donator[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            name: toSafeString(d?.name, "Donatur"),
            amount: toSafeNumber(d?.amount, 0),
            message: toSafeString(d?.message, ""),
            date: toSafeString(d?.date, ""),
            createdAt: toSafeString(d?.createdAt, "")
          });
        });
        list.sort((a, b) => b.amount - a.amount);
        setLocalCache("sso_donators", list);
        callbacks.onDonators(list);
      },
      (err) => handleFirebaseError("onSnapshot:donators", err, OperationType.LIST, DONATORS_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, POLICIES_COLL)),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.policies) {
            setLocalCache("sso_policies", []);
            callbacks.onPolicies([]);
          }
          return;
        }
        const list: SektePolicy[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            number: toSafeString(d?.number, "00."),
            title: toSafeString(d?.title, "Kebijakan"),
            content: toSafeString(d?.content, ""),
            createdAt: toSafeString(d?.createdAt, "")
          });
        });
        list.sort((a, b) => a.number.localeCompare(b.number));
        setLocalCache("sso_policies", list);
        callbacks.onPolicies(list);
      },
      (err) => handleFirebaseError("onSnapshot:policies", err, OperationType.LIST, POLICIES_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, OFFICIAL_LINKS_COLL), orderBy("createdAt", "asc")),
      async (snap) => {
        if (snap.empty) {
          const status = await getSeedingStatusDoc();
          if (status.links) {
            setLocalCache("sso_official_links", []);
            callbacks.onOfficialLinks([]);
          }
          return;
        }
        const list: OfficialLink[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            title: toSafeString(d?.title, "Tautan"),
            url: toSafeString(d?.url, "#"),
            desc: toSafeString(d?.desc, ""),
            badge: toSafeString(d?.badge, "URL"),
            createdAt: toSafeString(d?.createdAt, "")
          });
        });
        setLocalCache("sso_official_links", list);
        callbacks.onOfficialLinks(list);
      },
      (err) => handleFirebaseError("onSnapshot:official_links", err, OperationType.LIST, OFFICIAL_LINKS_COLL)
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, CONFIG_COLL, "global_config"),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data();
        const data: DonationConfig = {
          targetName: toSafeString(raw?.targetName, initialDonation.targetName),
          goal: toSafeNumber(raw?.goal, initialDonation.goal),
          collected: toSafeNumber(raw?.collected, initialDonation.collected),
          paymentLink: toSafeString(raw?.paymentLink, initialDonation.paymentLink || ""),
          benefits: Array.isArray(raw?.benefits)
            ? raw.benefits.map((b: unknown) => toSafeString(b, "")).filter(Boolean)
            : initialDonation.benefits
        };
        setLocalCache("sso_donation_config", data);
        callbacks.onDonationConfig(data);
      },
      (err) => handleFirebaseError("onSnapshot:donation_config", err, OperationType.GET, `${CONFIG_COLL}/global_config`)
    )
  );

  return () => {
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore unsubscribe errors
      }
    });
  };
}
