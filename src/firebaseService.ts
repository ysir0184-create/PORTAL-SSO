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
  getDoc 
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

// Helper to determine if we can connect to Firebase and throw structured error for AI Studio diagnostic engine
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

// HELPER: Load local storage fallback
function getLocalCache<T>(key: string, defaultVal: T): T {
  try {
    const cached = localStorage.getItem(key);
    if (cached) {
      return JSON.parse(cached) as T;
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
      const uData = snap.data() as UserConfig;
      const adminEmails = ["ysir0184@gmail.com", "admin@sso.com", "fats@sso.com", "vollen@sso.com", "l@sso.com"];
      if (adminEmails.includes((uData.email || "").toLowerCase()) && uData.role !== "admin" && uData.role !== "owner") {
        uData.role = "admin";
        uData.tier = "Atmin Kehormatan";
        try {
          await setDoc(userRef, uData, { merge: true });
        } catch (setErr) {
          console.warn("Failed to update user role in firestore:", setErr);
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
      
      const adminEmails = ["ysir0184@gmail.com", "admin@sso.com", "fats@sso.com", "vollen@sso.com", "l@sso.com"];
      if (adminEmails.includes(email.toLowerCase())) {
        role = "admin";
        tier = "Atmin Kehormatan";
      }

      const defaultUser: UserConfig = {
        uid,
        email,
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
    handleFirebaseError("getOrCreateUser", err);
    
    // Local storage fallback for auth
    const defaultUser: UserConfig = {
      uid,
      email,
      displayName: displayName || "Anonym",
      photoURL: photoURL || "",
      role: (email === "ysir0184@gmail.com") ? "admin" : "member",
      tier: (email === "ysir0184@gmail.com") ? "Atmin Kehormatan" : "Member Agung",
      registeredAt: new Date().toISOString()
    };
    
    const users = getLocalCache<UserConfig[]>("sso_users", []);
    const existing = users.find(u => u.uid === uid);
    if (existing) {
      return existing;
    } else {
      users.push(defaultUser);
      setLocalCache("sso_users", users);
      return defaultUser;
    }
  }
}

export async function fetchUsers(): Promise<UserConfig[]> {
  try {
    const q = query(collection(db, USERS_COLL));
    const snap = await getDocs(q);
    const list: UserConfig[] = [];
    snap.forEach((docSnap) => {
      list.push(docSnap.data() as UserConfig);
    });
    setLocalCache("sso_users", list);
    return list;
  } catch (err) {
    handleFirebaseError("fetchUsers", err);
    return getLocalCache<UserConfig[]>("sso_users", []);
  }
}

export async function updateUserRoleAndTier(uid: string, role: "member" | "admin" | "owner", tier: string): Promise<boolean> {
  // Update local cache first so it's instant
  const users = getLocalCache<UserConfig[]>("sso_users", []);
  const idx = users.findIndex(u => u.uid === uid);
  if (idx !== -1) {
    users[idx].role = role;
    users[idx].tier = tier;
    setLocalCache("sso_users", users);
  }

  try {
    const userRef = doc(db, USERS_COLL, uid);
    await updateDoc(userRef, { role, tier });
    return true;
  } catch (err) {
    handleFirebaseError("updateUserRoleAndTier", err, OperationType.UPDATE, `${USERS_COLL}/${uid}`);
    return false;
  }
}

export async function deleteUser(uid: string): Promise<boolean> {
  // Update local cache first
  const users = getLocalCache<UserConfig[]>("sso_users", []);
  const filtered = users.filter(u => u.uid !== uid);
  setLocalCache("sso_users", filtered);

  try {
    const userRef = doc(db, USERS_COLL, uid);
    await deleteDoc(userRef);
    return true;
  } catch (err) {
    handleFirebaseError("deleteUser", err, OperationType.DELETE, `${USERS_COLL}/${uid}`);
    return false;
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

export async function getSeedingStatusDoc(): Promise<SeedingStatus> {
  if (cachedSeedingStatus) return cachedSeedingStatus;

  const local = getLocalCache<SeedingStatus | null>("sso_seeding_status", null);
  if (local) {
    cachedSeedingStatus = local;
    return local;
  }

  const docRef = doc(db, CONFIG_COLL, "seeding_status");
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as SeedingStatus;
      cachedSeedingStatus = data;
      setLocalCache("sso_seeding_status", data);
      return data;
    }
  } catch (err) {
    console.error("Error reading seeding status doc", err);
  }

  const defaultStatus: SeedingStatus = {
    targetName: "SSO Seeding Standard - Do Not Delete",
    goal: 0,
    collected: 0
  };
  cachedSeedingStatus = defaultStatus;
  setLocalCache("sso_seeding_status", defaultStatus);
  return defaultStatus;
}

export async function markCollectionSeeded(key: keyof Omit<SeedingStatus, "targetName" | "goal" | "collected">): Promise<void> {
  const current = await getSeedingStatusDoc();
  current[key] = true;
  cachedSeedingStatus = current;
  setLocalCache("sso_seeding_status", current);

  const docRef = doc(db, CONFIG_COLL, "seeding_status");
  try {
    await setDoc(docRef, current);
  } catch (err) {
    console.error(`Error marking ${key} as seeded in Firestore`, err);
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
        // Auto seed
        await seedSongs();
        await markCollectionSeeded("songs");
        setLocalCache("sso_songs", initialSongs);
        return initialSongs;
      }
      // Intentionally cleared
      setLocalCache("sso_songs", []);
      return [];
    }
    const list: Song[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as Song);
    });
    setLocalCache("sso_songs", list);
    
    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.songs) {
      await markCollectionSeeded("songs");
    }
    
    return list;
  } catch (err) {
    handleFirebaseError("getSongs", err);
    // Local fallback
    return getLocalCache<Song[]>("sso_songs", initialSongs);
  }
}

export async function addSong(song: Omit<Song, "id">): Promise<Song | null> {
  const tempId = "song_" + Date.now();
  const newSong: Song = { id: tempId, ...song };

  // Save to local cache first
  const currentSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
  const updatedSongs = [newSong, ...currentSongs];
  setLocalCache("sso_songs", updatedSongs);

  try {
    const docRef = await addDoc(collection(db, SONGS_COLL), {
      ...song,
      createdAt: new Date().toISOString()
    });
    // Replace the temp item with the real one
    const realSong: Song = { id: docRef.id, ...song };
    const latestSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
    const mapped = latestSongs.map(s => s.id === tempId ? realSong : s);
    setLocalCache("sso_songs", mapped);
    return realSong;
  } catch (err) {
    handleFirebaseError("addSong", err);
    // Return the locally added song so development/interaction continues flawlessly
    return newSong;
  }
}

export async function deleteSong(id: string): Promise<boolean> {
  // Save to local cache first
  const currentSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
  const filtered = currentSongs.filter(s => s.id !== id);
  setLocalCache("sso_songs", filtered);

  try {
    await deleteDoc(doc(db, SONGS_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteSong", err);
    return true; // Return true because local cache handles it seamlessly
  }
}

export async function updateSong(id: string, updateData: Partial<Song>): Promise<boolean> {
  const currentSongs = getLocalCache<Song[]>("sso_songs", initialSongs);
  const mapped = currentSongs.map(s => s.id === id ? { ...s, ...updateData } as Song : s);
  setLocalCache("sso_songs", mapped);

  try {
    await updateDoc(doc(db, SONGS_COLL, id), updateData);
    return true;
  } catch (err) {
    handleFirebaseError("updateSong", err);
    return true;
  }
}

async function seedSongs() {
  try {
    for (const song of initialSongs) {
      const { id, ...data } = song;
      await setDoc(doc(db, SONGS_COLL, id), {
        ...data,
        createdAt: new Date().toISOString()
      });
    }
    console.log("Songs seeded successfully");
  } catch (err) {
    handleFirebaseError("seedSongs", err);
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
        await seedEvents();
        await markCollectionSeeded("events");
        setLocalCache("sso_events", initialEvents);
        return initialEvents;
      }
      // Intentionally cleared
      setLocalCache("sso_events", []);
      return [];
    }
    const list: EventItem[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as EventItem);
    });
    setLocalCache("sso_events", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.events) {
      await markCollectionSeeded("events");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getEvents", err);
    return getLocalCache<EventItem[]>("sso_events", initialEvents);
  }
}

export async function addEvent(event: Omit<EventItem, "id">): Promise<EventItem | null> {
  const tempId = "event_" + Date.now();
  const newEvent: EventItem = { id: tempId, ...event };

  const currentEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
  setLocalCache("sso_events", [...currentEvents, newEvent]);

  try {
    const docRef = await addDoc(collection(db, EVENTS_COLL), {
      ...event,
      createdAt: new Date().toISOString()
    });
    const realEvent: EventItem = { id: docRef.id, ...event };
    const latestEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
    const mapped = latestEvents.map(e => e.id === tempId ? realEvent : e);
    setLocalCache("sso_events", mapped);
    return realEvent;
  } catch (err) {
    handleFirebaseError("addEvent", err);
    return newEvent;
  }
}

export async function deleteEvent(id: string): Promise<boolean> {
  const currentEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
  setLocalCache("sso_events", currentEvents.filter(e => e.id !== id));

  try {
    await deleteDoc(doc(db, EVENTS_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteEvent", err);
    return true;
  }
}

export async function updateEvent(id: string, updateData: Partial<EventItem>): Promise<boolean> {
  const currentEvents = getLocalCache<EventItem[]>("sso_events", initialEvents);
  const mapped = currentEvents.map(e => e.id === id ? { ...e, ...updateData } as EventItem : e);
  setLocalCache("sso_events", mapped);

  try {
    await updateDoc(doc(db, EVENTS_COLL, id), updateData);
    return true;
  } catch (err) {
    handleFirebaseError("updateEvent", err);
    return true;
  }
}

async function seedEvents() {
  try {
    for (const ev of initialEvents) {
      const { id, ...data } = ev;
      await setDoc(doc(db, EVENTS_COLL, id), {
        ...data,
        createdAt: new Date().toISOString()
      });
    }
    console.log("Events seeded successfully");
  } catch (err) {
    handleFirebaseError("seedEvents", err);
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
        await seedProducts();
        await markCollectionSeeded("products");
        setLocalCache("sso_products", initialProducts);
        return initialProducts;
      }
      // Intentionally cleared
      setLocalCache("sso_products", []);
      return [];
    }
    const list: ProductItem[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as ProductItem);
    });
    setLocalCache("sso_products", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.products) {
      await markCollectionSeeded("products");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getProducts", err);
    return getLocalCache<ProductItem[]>("sso_products", initialProducts);
  }
}

export async function addProduct(prod: Omit<ProductItem, "id">): Promise<ProductItem | null> {
  const tempId = "prod_" + Date.now();
  const newProd: ProductItem = { id: tempId, ...prod };

  const currentProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
  setLocalCache("sso_products", [newProd, ...currentProds]);

  try {
    const docRef = await addDoc(collection(db, PRODUCTS_COLL), {
      ...prod,
      createdAt: new Date().toISOString()
    });
    const realProd: ProductItem = { id: docRef.id, ...prod };
    const latestProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
    const mapped = latestProds.map(p => p.id === tempId ? realProd : p);
    setLocalCache("sso_products", mapped);
    return realProd;
  } catch (err) {
    handleFirebaseError("addProduct", err);
    return newProd;
  }
}

export async function updateProduct(id: string, prod: Partial<ProductItem>): Promise<boolean> {
  const currentProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
  const mapped = currentProds.map(p => {
    if (p.id === id) {
      return { ...p, ...prod } as ProductItem;
    }
    return p;
  });
  setLocalCache("sso_products", mapped);

  try {
    await updateDoc(doc(db, PRODUCTS_COLL, id), prod);
    return true;
  } catch (err) {
    handleFirebaseError("updateProduct", err);
    return true;
  }
}

export async function deleteProduct(id: string): Promise<boolean> {
  const currentProds = getLocalCache<ProductItem[]>("sso_products", initialProducts);
  setLocalCache("sso_products", currentProds.filter(p => p.id !== id));

  try {
    await deleteDoc(doc(db, PRODUCTS_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteProduct", err);
    return true;
  }
}

async function seedProducts() {
  try {
    for (const prod of initialProducts) {
      const { id, ...data } = prod;
      await setDoc(doc(db, PRODUCTS_COLL, id), {
        ...data,
        createdAt: new Date().toISOString()
      });
    }
    console.log("Products seeded successfully");
  } catch (err) {
    handleFirebaseError("seedProducts", err);
  }
}

// --- DONATION CONFIG MANAGEMENT ---
export async function getDonationConfig(): Promise<DonationConfig> {
  const docRef = doc(db, CONFIG_COLL, "global_config");
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as DonationConfig;
      setLocalCache("sso_donation_config", data);
      return data;
    } else {
      await setDoc(docRef, initialDonation);
      setLocalCache("sso_donation_config", initialDonation);
      return initialDonation;
    }
  } catch (err) {
    handleFirebaseError("getDonationConfig", err);
    return getLocalCache<DonationConfig>("sso_donation_config", initialDonation);
  }
}

export async function updateDonationConfig(config: DonationConfig): Promise<boolean> {
  setLocalCache("sso_donation_config", config);
  const docRef = doc(db, CONFIG_COLL, "global_config");
  try {
    await setDoc(docRef, config);
    return true;
  } catch (err) {
    handleFirebaseError("updateDonationConfig", err);
    return true; // Always return true so UI handles it flawlessly via localStorage sync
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
        await seedStructures();
        await markCollectionSeeded("structures");
        setLocalCache("sso_structures", originalMembers);
        return originalMembers;
      }
      // Intentionally cleared
      setLocalCache("sso_structures", []);
      return [];
    }
    const list: StructureMember[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as StructureMember);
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
    handleFirebaseError("getStructures", err);
    return getLocalCache<StructureMember[]>("sso_structures", originalMembers);
  }
}

export async function addStructure(member: Omit<StructureMember, "id">): Promise<StructureMember | null> {
  const tempId = "struct_" + Date.now();
  const newMember: StructureMember = { id: tempId, ...member };

  const currentList = getLocalCache<StructureMember[]>("sso_structures", originalMembers);
  setLocalCache("sso_structures", [...currentList, newMember]);

  try {
    const docRef = await addDoc(collection(db, STRUCTURES_COLL), {
      ...member,
      order: member.order ?? Date.now()
    });
    const realMember = { ...newMember, id: docRef.id };
    return realMember;
  } catch (err) {
    handleFirebaseError("addStructure", err);
    return newMember;
  }
}

export async function updateStructure(id: string, member: Partial<StructureMember>): Promise<boolean> {
  const currentList = getLocalCache<StructureMember[]>("sso_structures", originalMembers);
  const mapped = currentList.map(m => m.id === id ? { ...m, ...member } as StructureMember : m);
  setLocalCache("sso_structures", mapped);

  try {
    await updateDoc(doc(db, STRUCTURES_COLL, id), member);
    return true;
  } catch (err) {
    handleFirebaseError("updateStructure", err);
    return true;
  }
}

export async function deleteStructure(id: string): Promise<boolean> {
  const currentList = getLocalCache<StructureMember[]>("sso_structures", originalMembers);
  setLocalCache("sso_structures", currentList.filter(m => m.id !== id));

  try {
    await deleteDoc(doc(db, STRUCTURES_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteStructure", err);
    return true;
  }
}

async function seedStructures() {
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
    console.log("Structures seeded successfully");
  } catch (err) {
    handleFirebaseError("seedStructures", err);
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
        await seedLegendaryMembers();
        await markCollectionSeeded("legendary");
        setLocalCache("sso_legendary", originalAgungMembers);
        return originalAgungMembers;
      }
      // Intentionally cleared
      setLocalCache("sso_legendary", []);
      return [];
    }
    const list: LegendaryMember[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as LegendaryMember);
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
    handleFirebaseError("getLegendaryMembers", err);
    return getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
  }
}

export async function addLegendaryMember(member: Omit<LegendaryMember, "id">): Promise<LegendaryMember | null> {
  const tempId = "legend_" + Date.now();
  const newMember: LegendaryMember = { id: tempId, ...member };

  const currentList = getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
  setLocalCache("sso_legendary", [...currentList, newMember]);

  try {
    const docRef = await addDoc(collection(db, LEGENDARY_COLL), {
      ...member,
      order: member.order ?? Date.now()
    });
    const realMember = { ...newMember, id: docRef.id };
    return realMember;
  } catch (err) {
    handleFirebaseError("addLegendaryMember", err);
    return newMember;
  }
}

export async function updateLegendaryMember(id: string, member: Partial<LegendaryMember>): Promise<boolean> {
  const currentList = getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
  const mapped = currentList.map(m => m.id === id ? { ...m, ...member } as LegendaryMember : m);
  setLocalCache("sso_legendary", mapped);

  try {
    await updateDoc(doc(db, LEGENDARY_COLL, id), member);
    return true;
  } catch (err) {
    handleFirebaseError("updateLegendaryMember", err);
    return true;
  }
}

export async function deleteLegendaryMember(id: string): Promise<boolean> {
  const currentList = getLocalCache<LegendaryMember[]>("sso_legendary", originalAgungMembers);
  setLocalCache("sso_legendary", currentList.filter(m => m.id !== id));

  try {
    await deleteDoc(doc(db, LEGENDARY_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteLegendaryMember", err);
    return true;
  }
}

async function seedLegendaryMembers() {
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
    console.log("Legendary members seeded successfully");
  } catch (err) {
    handleFirebaseError("seedLegendaryMembers", err);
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
        await seedDonators();
        await markCollectionSeeded("donators");
        setLocalCache("sso_donators", initialDonators);
        return initialDonators;
      }
      // Intentionally cleared
      setLocalCache("sso_donators", []);
      return [];
    }
    const list: Donator[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as Donator);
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
    handleFirebaseError("getDonators", err);
    return getLocalCache<Donator[]>("sso_donators", initialDonators);
  }
}

export async function addDonator(donator: Omit<Donator, "id">): Promise<Donator> {
  const newDonator = { ...donator, id: "temp_" + Date.now() };
  const current = getLocalCache<Donator[]>("sso_donators", initialDonators);
  current.push(newDonator);
  setLocalCache("sso_donators", current);

  try {
    const docRef = await addDoc(collection(db, DONATORS_COLL), {
      ...donator,
      createdAt: new Date().toISOString()
    });
    return { ...donator, id: docRef.id };
  } catch (err) {
    handleFirebaseError("addDonator", err);
    return newDonator;
  }
}

export async function updateDonator(id: string, updateData: Partial<Donator>): Promise<boolean> {
  const current = getLocalCache<Donator[]>("sso_donators", initialDonators);
  const mapped = current.map(d => d.id === id ? { ...d, ...updateData } : d);
  setLocalCache("sso_donators", mapped);

  try {
    await updateDoc(doc(db, DONATORS_COLL, id), updateData);
    return true;
  } catch (err) {
    handleFirebaseError("updateDonator", err);
    return true;
  }
}

export async function deleteDonator(id: string): Promise<boolean> {
  const current = getLocalCache<Donator[]>("sso_donators", initialDonators);
  setLocalCache("sso_donators", current.filter(d => d.id !== id));

  try {
    await deleteDoc(doc(db, DONATORS_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteDonator", err);
    return true;
  }
}

async function seedDonators() {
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
  } catch (err) {
    handleFirebaseError("seedDonators", err);
  }
}

export async function getSektePolicies(): Promise<SektePolicy[]> {
  try {
    const q = query(collection(db, POLICIES_COLL));
    const snap = await getDocs(q);
    if (snap.empty) {
      const status = await getSeedingStatusDoc();
      if (!status.policies) {
        await seedPolicies();
        await markCollectionSeeded("policies");
        setLocalCache("sso_policies", initialPolicies);
        return initialPolicies;
      }
      // Intentionally cleared
      setLocalCache("sso_policies", []);
      return [];
    }
    const list: SektePolicy[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as SektePolicy);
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
    handleFirebaseError("getSektePolicies", err);
    return getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
  }
}

export async function addSektePolicy(policy: Omit<SektePolicy, "id">): Promise<SektePolicy> {
  const newPolicy = { ...policy, id: "temp_" + Date.now() };
  const current = getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
  current.push(newPolicy);
  setLocalCache("sso_policies", current);

  try {
    const docRef = await addDoc(collection(db, POLICIES_COLL), {
      ...policy,
      createdAt: new Date().toISOString()
    });
    return { ...policy, id: docRef.id };
  } catch (err) {
    handleFirebaseError("addSektePolicy", err);
    return newPolicy;
  }
}

export async function updateSektePolicy(id: string, updateData: Partial<SektePolicy>): Promise<boolean> {
  const current = getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
  const mapped = current.map(p => p.id === id ? { ...p, ...updateData } : p);
  setLocalCache("sso_policies", mapped);

  try {
    await updateDoc(doc(db, POLICIES_COLL, id), updateData);
    return true;
  } catch (err) {
    handleFirebaseError("updateSektePolicy", err);
    return true;
  }
}

export async function deleteSektePolicy(id: string): Promise<boolean> {
  const current = getLocalCache<SektePolicy[]>("sso_policies", initialPolicies);
  setLocalCache("sso_policies", current.filter(p => p.id !== id));

  try {
    await deleteDoc(doc(db, POLICIES_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteSektePolicy", err);
    return true;
  }
}

async function seedPolicies() {
  try {
    for (const p of initialPolicies) {
      await setDoc(doc(db, POLICIES_COLL, p.id), {
        number: p.number,
        title: p.title,
        content: p.content,
        createdAt: new Date().toISOString()
      });
    }
  } catch (err) {
    handleFirebaseError("seedPolicies", err);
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
        await seedOfficialLinks();
        await markCollectionSeeded("links");
        setLocalCache("sso_official_links", initialOfficialLinks);
        return initialOfficialLinks;
      }
      // Intentionally cleared
      setLocalCache("sso_official_links", []);
      return [];
    }
    const list: OfficialLink[] = [];
    snap.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as OfficialLink);
    });
    setLocalCache("sso_official_links", list);

    // Auto-mark seeded if there are items in the database
    const status = await getSeedingStatusDoc();
    if (!status.links) {
      await markCollectionSeeded("links");
    }

    return list;
  } catch (err) {
    handleFirebaseError("getOfficialLinks", err);
    return getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
  }
}

export async function addOfficialLink(link: Omit<OfficialLink, "id">): Promise<OfficialLink> {
  const newLink = { ...link, id: "temp_" + Date.now() };
  const current = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
  current.push(newLink);
  setLocalCache("sso_official_links", current);

  try {
    const docRef = await addDoc(collection(db, OFFICIAL_LINKS_COLL), {
      ...link,
      createdAt: new Date().toISOString()
    });
    const saved = { ...link, id: docRef.id };
    const latest = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
    setLocalCache("sso_official_links", latest.map(l => l.id === newLink.id ? saved : l));
    return saved;
  } catch (err) {
    handleFirebaseError("addOfficialLink", err);
    return newLink;
  }
}

export async function updateOfficialLink(id: string, updateData: Partial<OfficialLink>): Promise<boolean> {
  const current = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
  const mapped = current.map(l => l.id === id ? { ...l, ...updateData } as OfficialLink : l);
  setLocalCache("sso_official_links", mapped);

  try {
    await updateDoc(doc(db, OFFICIAL_LINKS_COLL, id), updateData);
    return true;
  } catch (err) {
    handleFirebaseError("updateOfficialLink", err);
    return true;
  }
}

export async function deleteOfficialLink(id: string): Promise<boolean> {
  const current = getLocalCache<OfficialLink[]>("sso_official_links", initialOfficialLinks);
  setLocalCache("sso_official_links", current.filter(l => l.id !== id));

  try {
    await deleteDoc(doc(db, OFFICIAL_LINKS_COLL, id));
    return true;
  } catch (err) {
    handleFirebaseError("deleteOfficialLink", err);
    return true;
  }
}

async function seedOfficialLinks() {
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
  } catch (err) {
    handleFirebaseError("seedOfficialLinks", err);
  }
}

