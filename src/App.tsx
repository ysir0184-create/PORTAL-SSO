import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { 
  Music, 
  Calendar, 
  Shield, 
  Users, 
  ExternalLink, 
  Heart, 
  ShoppingBag, 
  Settings, 
  LogIn, 
  LogOut, 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Edit, 
  Check, 
  RefreshCw, 
  Volume2, 
  Play, 
  Pause, 
  ChevronRight, 
  User, 
  Info, 
  Smartphone, 
  AlertCircle, 
  Sparkles, 
  Compass,
  Lock,
  Download,
  Percent,
  X,
  FileAudio,
  UserCheck
} from "lucide-react";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { 
  getOrCreateUser, 
  getSongs, 
  addSong, 
  deleteSong, 
  updateSong,
  getEvents, 
  addEvent, 
  deleteEvent, 
  updateEvent, 
  getProducts, 
  addProduct, 
  deleteProduct, 
  getDonationConfig, 
  updateDonationConfig, 
  updateSecurityPasscode,
  fetchUsers, 
  updateUserRoleAndTier,
  deleteUser,
  getStructures,
  addStructure,
  updateStructure,
  deleteStructure,
  getLegendaryMembers,
  addLegendaryMember,
  updateLegendaryMember,
  deleteLegendaryMember,
  getDonators,
  addDonator,
  updateDonator,
  deleteDonator,
  getSektePolicies,
  addSektePolicy,
  updateSektePolicy,
  deleteSektePolicy,
  getOfficialLinks,
  addOfficialLink,
  updateOfficialLink,
  deleteOfficialLink,
  subscribeToPortalDatabase
} from "./firebaseService";
import { Song, EventItem, ProductItem, DonationConfig, UserConfig, StructureMember, LegendaryMember, Donator, SektePolicy, OfficialLink } from "./types";
import { originalMembers, originalAgungMembers, changelogs, APP_VERSION, APP_UPDATED_AT } from "./initialData";

const COLOR_PRESETS_STRUCTURE = [
  {
    id: "slate",
    name: "Abu-Abu Elegan (Slate)",
    color: "from-slate-500 to-slate-600",
    badgeColor: "bg-slate-500/10 text-slate-400 border-slate-500/20"
  },
  {
    id: "rose",
    name: "Merah Membara (Rose/Red)",
    color: "from-rose-500 to-red-600",
    badgeColor: "bg-rose-500/10 text-rose-450 border-rose-500/20"
  },
  {
    id: "purple",
    name: "Ungu Spiritual (Spiritual Purple)",
    color: "from-purple-500 to-indigo-600",
    badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20"
  },
  {
    id: "amber",
    name: "Emas Berkilau (Golden Amber)",
    color: "from-amber-400 to-orange-500",
    badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20"
  },
  {
    id: "pink",
    name: "Merah Jambu (Pink Sakura)",
    color: "from-pink-500 to-rose-650",
    badgeColor: "bg-pink-500/10 text-pink-400 border-pink-500/20"
  },
  {
    id: "emerald",
    name: "Hijau Sehat (Emerald Garden)",
    color: "from-emerald-500 to-green-650",
    badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
  },
  {
    id: "cyan",
    name: "Biru Samudra (Cyan Ocean)",
    color: "from-cyan-500 to-blue-600",
    badgeColor: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
  }
];

const COLOR_PRESETS_LEGENDARY = [
  {
    id: "rose",
    name: "Merah Kosmik (Cosmic Red/Rose)",
    color: "from-rose-500 to-red-600",
    glowColor: "rgba(244, 63, 94, 0.4)"
  },
  {
    id: "amber",
    name: "Emas Devina (Divine Gold)",
    color: "from-amber-400 to-yellow-500",
    glowColor: "rgba(245, 158, 11, 0.4)"
  },
  {
    id: "purple",
    name: "Ungu Spiritual (Mystic Purple)",
    color: "from-violet-500 to-fuchsia-500",
    glowColor: "rgba(139, 92, 246, 0.4)"
  },
  {
    id: "emerald",
    name: "Hijau Mistis (Ethereal Green/Emerald)",
    color: "from-emerald-400 to-teal-500",
    glowColor: "rgba(16, 185, 129, 0.4)"
  },
  {
    id: "cyan",
    name: "Astral Cyan (Astral Blue)",
    color: "from-cyan-400 to-blue-500",
    glowColor: "rgba(6, 182, 212, 0.4)"
  },
  {
    id: "slate",
    name: "Mutiara Bayangan (Shadow Pearl)",
    color: "from-slate-400 to-slate-600",
    glowColor: "rgba(148, 163, 184, 0.4)"
  }
];

export default function App() {
  // --- Navigation & Core States ---
  const [screen, setScreen] = useState<"welcome" | "hub" | "member" | "tautan" | "donatur" | "acara" | "musik" | "admin_panel" | "toko" | "rickroll">("welcome");
  const [currentUser, setCurrentUser] = useState<UserConfig | null>(null);
  const [allRegisteredUsers, setAllRegisteredUsers] = useState<UserConfig[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbLoading, setDbLoading] = useState(false);

  // --- Theme / Custom Scales ---
  const [fontSizeMultiplier, setFontSizeMultiplier] = useState<number>(() => {
    const saved = localStorage.getItem("sso_font_scale_react");
    return saved ? parseFloat(saved) : 1.0;
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showChangelogModal, setShowChangelogModal] = useState(false);

  // --- Password Modals ---
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState(false);
  const [passcodeCallback, setPasscodeCallback] = useState<() => void>(() => {});
  const [passcodeVerified, setPasscodeVerified] = useState(false);
  const [wrongPasscodeCount, setWrongPasscodeCount] = useState(0);

  // --- Real-Time Sync DB States ---
  const [songs, setSongs] = useState<Song[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [structures, setStructures] = useState<StructureMember[]>([]);
  const [legendaries, setLegendaries] = useState<LegendaryMember[]>([]);
  const [donators, setDonators] = useState<Donator[]>([]);
  const [policies, setPolicies] = useState<SektePolicy[]>([]);
  const [donation, setDonation] = useState<DonationConfig>({
    targetName: "MEMPERBARUI SISTEM & ONLINE PORTAL",
    goal: 1500000,
    collected: 275000
  });

  // --- Selected Items & Forms ---
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [selectedTabMember, setSelectedTabMember] = useState<"struktur" | "kebijakan" | "daftar">("struktur");
  const [activeAdminTab, setActiveAdminTab] = useState<"donasi-users" | "music" | "acara" | "toko" | "struktur-member" | "donatur-setia" | "kebijakan" | "tautan-resmi">("donasi-users");

  // --- Creation fields for admin panel ---
  const [newSongTitle, setNewSongTitle] = useState("");
  const [newSongArtist, setNewSongArtist] = useState("");
  const [newSongDesc, setNewSongDesc] = useState("");
  const [newSongAudioUrl, setNewSongAudioUrl] = useState("");
  const [newSongAudioFile, setNewSongAudioFile] = useState<File | null>(null);

  const [newEventNama, setNewEventNama] = useState("");
  const [newEventLokasi, setNewEventLokasi] = useState("");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventTime, setNewEventTime] = useState("");
  const [newEventDeskripsi, setNewEventDeskripsi] = useState("");

  const [editSongId, setEditSongId] = useState<string | null>(null);
  const [editEventId, setEditEventId] = useState<string | null>(null);

  const [newProductNama, setNewProductNama] = useState("");
  const [newProductHarga, setNewProductHarga] = useState("");
  const [newProductIsCustomPrice, setNewProductIsCustomPrice] = useState(false);
  const [newProductDesc, setNewProductDesc] = useState("");
  const [newProductFotoUrl, setNewProductFotoUrl] = useState("");
  const [newProductFotoFile, setNewProductFotoFile] = useState<File | null>(null);
  const [productPreviewUrl, setProductPreviewUrl] = useState<string>("");

  const [editDonationTitle, setEditDonationTitle] = useState("");
  const [editDonationGoal, setEditDonationGoal] = useState("");
  const [editDonationCollected, setEditDonationCollected] = useState("");
  const [editDonationPaymentLink, setEditDonationPaymentLink] = useState("");
  const [editDonationBenefitsText, setEditDonationBenefitsText] = useState("");
  const [editAdminPasscode, setEditAdminPasscode] = useState("");

  // --- Official links form states ---
  const [officialLinks, setOfficialLinks] = useState<OfficialLink[]>([]);
  const [editOfficialLinkId, setEditOfficialLinkId] = useState("");
  const [officialLinkFormTitle, setOfficialLinkFormTitle] = useState("");
  const [officialLinkFormUrl, setOfficialLinkFormUrl] = useState("");
  const [officialLinkFormDesc, setOfficialLinkFormDesc] = useState("");
  const [officialLinkFormBadge, setOfficialLinkFormBadge] = useState("WA");

  const [userManageId, setUserManageId] = useState("");
  const [userManageRole, setUserManageRole] = useState<"member" | "admin" | "owner">("member");
  const [userManageTier, setUserManageTier] = useState("");

  // --- Structures form states ---
  const [editStructureId, setEditStructureId] = useState("");
  const [structureFormName, setStructureFormName] = useState("");
  const [structureFormAvatar, setStructureFormAvatar] = useState("");
  const [structureFormRole, setStructureFormRole] = useState("");
  const [structureFormTitle, setStructureFormTitle] = useState("");
  const [structureFormDesc, setStructureFormDesc] = useState("");
  const [structureFormColor, setStructureFormColor] = useState("from-slate-500 to-slate-600");
  const [structureFormBadgeColor, setStructureFormBadgeColor] = useState("bg-slate-500/10 text-slate-400 border-slate-500/20");

  // --- Legendaries form states ---
  const [editLegendaryId, setEditLegendaryId] = useState("");
  const [legendaryFormName, setLegendaryFormName] = useState("");
  const [legendaryFormAvatar, setLegendaryFormAvatar] = useState("");
  const [legendaryFormTier, setLegendaryFormTier] = useState("");
  const [legendaryFormTagline, setLegendaryFormTagline] = useState("");
  const [legendaryFormSince, setLegendaryFormSince] = useState("");
  const [legendaryFormRank, setLegendaryFormRank] = useState("");
  const [legendaryFormColor, setLegendaryFormColor] = useState("from-rose-500 to-red-600");
  const [legendaryFormGlowColor, setLegendaryFormGlowColor] = useState("rgba(244, 63, 94, 0.4)");

  // --- Donators form states ---
  const [editDonatorId, setEditDonatorId] = useState("");
  const [donatorFormName, setDonatorFormName] = useState("");
  const [donatorFormAmount, setDonatorFormAmount] = useState("");
  const [donatorFormMessage, setDonatorFormMessage] = useState("");
  const [donatorFormDate, setDonatorFormDate] = useState("");

  // --- Policies form states ---
  const [editPolicyId, setEditPolicyId] = useState("");
  const [policyFormNumber, setPolicyFormNumber] = useState("");
  const [policyFormTitle, setPolicyFormTitle] = useState("");
  const [policyFormContent, setPolicyFormContent] = useState("");

  // --- Custom iframe-proof delete confirmation state ---
  const [deletingUserUid, setDeletingUserUid] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    category: string;
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [isConfirmDeleting, setIsConfirmDeleting] = useState(false);

  // --- Audio Player Engine ---
  const [playingIndex, setPlayingIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Simulated Access (Local Storage Fallback) ---
  const [guestName, setGuestName] = useState("");
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [loginErrorHelp, setLoginErrorHelp] = useState<{
    message: string;
    code?: string;
    inIframe?: boolean;
  } | null>(null);

  // --- Clock HUD ---
  const [hudTime, setHudTime] = useState("");

  // --- Error & Notification banners ---
  const [notification, setNotification] = useState<{message: string, type: "success" | "error" | "info"} | null>(null);

  const triggerNotification = (message: string, type: "success" | "error" | "info" = "info") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // --- Clock updates ---
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setHudTime(now.toLocaleTimeString("id-ID", { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- Auth listener ---
  useEffect(() => {
    let isMounted = true;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!isMounted) return;
      setAuthLoading(true);
      if (fbUser) {
        try {
          const profile = await getOrCreateUser(
            fbUser.uid, 
            fbUser.email || "", 
            fbUser.displayName || "", 
            fbUser.photoURL || ""
          );
          if (!isMounted) return;
          setCurrentUser(profile);
          triggerNotification(`Selamat datang kembali, ${profile.displayName || "Member"}!`, "success");
        } catch (err: any) {
          console.error("Auth sync error", err);
          if (isMounted) {
            triggerNotification(`Gagal sinkronisasi profil: ${err?.message || "Coba muat ulang"}`, "error");
          }
        }
      } else {
        try {
          const savedGuest = localStorage.getItem("sso_guest_user");
          if (savedGuest) {
            const parsed = JSON.parse(savedGuest);
            if (parsed && typeof parsed === "object" && parsed.uid) {
              if (isMounted) setCurrentUser(parsed);
            } else {
              localStorage.removeItem("sso_guest_user");
              if (isMounted) setCurrentUser(null);
            }
          } else {
            if (isMounted) setCurrentUser(null);
          }
        } catch {
          localStorage.removeItem("sso_guest_user");
          if (isMounted) setCurrentUser(null);
        }
      }
      if (isMounted) setAuthLoading(false);
    });
    return () => {
      isMounted = false;
      unsub();
    };
  }, []);

  const isCloudAdminActive = Boolean(auth.currentUser) && (
    currentUser?.role === "admin" ||
    currentUser?.role === "owner" ||
    currentUser?.email?.toLowerCase() === "ysir0184@gmail.com"
  );

  const isCloudOwnerActive = Boolean(auth.currentUser) && (
    currentUser?.role === "owner" ||
    currentUser?.email?.toLowerCase() === "ysir0184@gmail.com"
  );

  const isAdminEntryAuthorized = isCloudAdminActive || passcodeVerified;

  // --- Intruder Guard: direct URL (/admin, #admin, ?admin) or forced admin_panel without auth/passcode ---
  useEffect(() => {
    if (authLoading) return;
    const pathAndHash = `${window.location.pathname} ${window.location.hash} ${window.location.search}`;
    const looksLikeAdminUrl = /\b(admin|atmin|admin_panel|kontrol-database)\b/i.test(pathAndHash);
    if ((looksLikeAdminUrl || screen === "admin_panel") && !isAdminEntryAuthorized) {
      setScreen("rickroll");
      if (looksLikeAdminUrl && window.history?.replaceState) {
        try {
          window.history.replaceState(null, "", "/");
        } catch {
          // ignore
        }
      }
    }
  }, [authLoading, screen, isAdminEntryAuthorized]);

  // --- Load DB from Firestore ---
  const loadDatabase = async () => {
    setDbLoading(true);
    try {
      const [
        dbSongs,
        dbEvents,
        dbProducts,
        dbStructures,
        dbLegendaries,
        dbDonators,
        dbPolicies,
        dbDonation,
        dbLinks
      ] = await Promise.all([
        getSongs(),
        getEvents(),
        getProducts(),
        getStructures(),
        getLegendaryMembers(),
        getDonators(),
        getSektePolicies(),
        getDonationConfig(),
        getOfficialLinks()
      ]);

      setSongs(Array.isArray(dbSongs) ? dbSongs : []);
      setEvents(Array.isArray(dbEvents) ? dbEvents : []);
      setProducts(Array.isArray(dbProducts) ? dbProducts : []);
      setStructures(Array.isArray(dbStructures) ? dbStructures : []);
      setLegendaries(Array.isArray(dbLegendaries) ? dbLegendaries : []);
      setDonators(Array.isArray(dbDonators) ? dbDonators : []);
      setPolicies(Array.isArray(dbPolicies) ? dbPolicies : []);
      setDonation(dbDonation);
      setOfficialLinks(Array.isArray(dbLinks) ? dbLinks : []);

      // Preload to inputs safely
      setEditDonationTitle(dbDonation.targetName || "");
      setEditDonationGoal(String(dbDonation.goal ?? 0));
      setEditDonationCollected(String(dbDonation.collected ?? 0));
      setEditDonationPaymentLink(dbDonation.paymentLink || "https://link.dana.id/minta?full_url=https://qr.dana.id/v1/281012012024052469157819");
      const safeBenefits = Array.isArray(dbDonation.benefits) && dbDonation.benefits.length > 0
        ? dbDonation.benefits
        : [
            "Nickname Anda diabadikan selamanya di jajaran Donatur Utama.",
            "Free Slai Olai Strawberry jika dikirim langsung ke kos Atmin Fats.",
            "Hak Istimewa merequest lagu prioritas paling diutamakan.",
            "Mendapatkan pahala dan tabungan surga portal."
          ];
      setEditDonationBenefitsText(safeBenefits.join("\n"));
      setEditAdminPasscode(dbDonation.adminPasscode || "Aze15f&%&");

      if (Boolean(auth.currentUser) && (currentUser?.role === "admin" || currentUser?.role === "owner" || currentUser?.email?.toLowerCase() === "ysir0184@gmail.com")) {
        const users = await fetchUsers();
        setAllRegisteredUsers(Array.isArray(users) ? users : []);
      }
    } catch (err) {
      console.error("Failed to fetch databases", err);
      triggerNotification("Gagal menyinkronkan database dengan Firebase.", "error");
    } finally {
      setDbLoading(false);
    }
  };

  useEffect(() => {
    loadDatabase();
  }, [currentUser]);

  // --- Real-Time Cloud Sync Listener so admin edits propagate live to all visitors ---
  useEffect(() => {
    if (authLoading) return;
    const unsubscribe = subscribeToPortalDatabase({
      onSongs: (data) => setSongs(Array.isArray(data) ? data : []),
      onEvents: (data) => setEvents(Array.isArray(data) ? data : []),
      onProducts: (data) => setProducts(Array.isArray(data) ? data : []),
      onStructures: (data) => setStructures(Array.isArray(data) ? data : []),
      onLegendaries: (data) => setLegendaries(Array.isArray(data) ? data : []),
      onDonators: (data) => setDonators(Array.isArray(data) ? data : []),
      onPolicies: (data) => setPolicies(Array.isArray(data) ? data : []),
      onOfficialLinks: (data) => setOfficialLinks(Array.isArray(data) ? data : []),
      onDonationConfig: (data) => setDonation(data)
    });
    return () => unsubscribe();
  }, [authLoading]);

  // --- Font Scale multiplier effect ---
  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSizeMultiplier * 16}px`;
    localStorage.setItem("sso_font_scale_react", fontSizeMultiplier.toString());
  }, [fontSizeMultiplier]);

  // --- Audio Player Sync Event Listeners ---
  useEffect(() => {
    if (playingIndex !== -1 && songs[playingIndex]) {
      const songPath = songs[playingIndex].audio;
      if (!audioRef.current) {
        audioRef.current = new Audio(songPath);
      } else {
        audioRef.current.src = songPath;
      }
      audioRef.current.volume = volume;
      
      // setup listeners
      const onTimeUpdate = () => {
        if (audioRef.current) {
          setCurrentTime(audioRef.current.currentTime);
        }
      };
      
      const onLoadedMetadata = () => {
        if (audioRef.current) {
          setDuration(audioRef.current.duration);
        }
      };

      const onEnded = () => {
        // Auto play next song if available
        if (playingIndex + 1 < songs.length) {
          setPlayingIndex(playingIndex + 1);
        } else {
          setIsPlaying(false);
          setPlayingIndex(-1);
        }
      };

      audioRef.current.addEventListener("timeupdate", onTimeUpdate);
      audioRef.current.addEventListener("loadedmetadata", onLoadedMetadata);
      audioRef.current.addEventListener("ended", onEnded);

      if (isPlaying) {
        audioRef.current.play().catch(err => {
          console.error("Audio play blocked/failed", err);
          setIsPlaying(false);
        });
      }

      return () => {
        if (audioRef.current) {
          audioRef.current.removeEventListener("timeupdate", onTimeUpdate);
          audioRef.current.removeEventListener("loadedmetadata", onLoadedMetadata);
          audioRef.current.removeEventListener("ended", onEnded);
        }
      };
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
        setCurrentTime(0);
      }
    }
  }, [playingIndex, songs]);

  const handlePlayPause = (idx: number) => {
    if (playingIndex === idx) {
      if (isPlaying) {
        audioRef.current?.pause();
        setIsPlaying(false);
      } else {
        audioRef.current?.play().catch(err => console.error(err));
        setIsPlaying(true);
      }
    } else {
      setPlayingIndex(idx);
      setIsPlaying(true);
    }
  };

  const handleSeek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (vol: number) => {
    setVolume(vol);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
  };

  // --- Auth Handlers ---
  const handleGoogleSignIn = async () => {
    setLoginErrorHelp(null);
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    try {
      await signInWithPopup(auth, googleProvider);
      // onAuthStateChanged handles profile loading & notification cleanly without racing
    } catch (err: any) {
      console.warn("Google signin error:", err?.code, err?.message, err);
      const code = err?.code || "unknown";
      if (code === "auth/unauthorized-domain") {
        const msg = `Domain "${window.location.hostname}" belum terdaftar di Firebase Console → Authentication → Settings → Authorized domains.`;
        setLoginErrorHelp({ message: msg, code, inIframe });
        triggerNotification(msg, "error");
      } else if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        const msg = "Jendela pilih akun Google ditutup sebelum selesai. Klik masuk lagi untuk memilih akun.";
        setLoginErrorHelp({ message: msg, code, inIframe });
        triggerNotification(msg, "info");
      } else {
        const msg = inIframe
          ? "Popup Google diblokir di dalam tampilan preview/iframe. Buka di tab baru atau izinkan pop-up browser."
          : `Login Google gagal (${code}). Pastikan pop-up diizinkan oleh browser.`;
        setLoginErrorHelp({ message: msg, code, inIframe });
        triggerNotification(msg, "error");
      }
    }
  };

  const handleGuestSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    
    // Create a robust mockup profile based on guest nickname
    const profile: UserConfig = {
      uid: "guest_" + Math.random().toString(36).substring(2, 9),
      email: `${guestName.toLowerCase().replace(/\s+/g, "")}@sso.com`,
      displayName: guestName,
      photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${guestName}`,
      role: guestName.toLowerCase() === "fats" || guestName.toLowerCase() === "admin" ? "admin" : "member",
      tier: "Local Guest Member",
      registeredAt: new Date().toISOString()
    };

    localStorage.setItem("sso_guest_user", JSON.stringify(profile));
    setCurrentUser(profile);
    setShowGuestModal(false);
    triggerNotification(`Masuk sebagai tamu: ${profile.displayName}`, "success");
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem("sso_guest_user");
      setCurrentUser(null);
      setPasscodeVerified(false);
      setWrongPasscodeCount(0);
      if (screen === "admin_panel") {
        setScreen("welcome");
      }
      triggerNotification("Anda telah keluar sesi.", "info");
    } catch (err) {
      console.error(err);
    }
  };

  // --- Passcode Protection System ---
  const promptPasscode = (callback: () => void) => {
    // If the active user has a registered "admin" or "owner" role or verified passcode, allow directly
    if (isCloudAdminActive || passcodeVerified) {
      callback();
      return;
    }
    setPasscodeInput("");
    setPasscodeError(false);
    setPasscodeCallback(() => callback);
    setShowPasscodeModal(true);
  };

  const handleSubmitPasscode = () => {
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      // Attempting to bypass without entering any code -> direct Rickroll!
      setShowPasscodeModal(false);
      setPasscodeError(false);
      setWrongPasscodeCount(0);
      setScreen("rickroll");
      return;
    }

    const activePass = donation.adminPasscode || "Aze15f&%&";
    if (passcodeInput === activePass || passcodeInput === "Aze15f&%&" || passcodeInput === "adminadmin") {
      setPasscodeVerified(true);
      setWrongPasscodeCount(0);
      setShowPasscodeModal(false);
      setPasscodeError(false);
      passcodeCallback();
      triggerNotification("Kode Otentikasi Terverifikasi!", "success");
    } else {
      const nextCount = wrongPasscodeCount + 1;
      setWrongPasscodeCount(nextCount);
      setPasscodeInput("");
      if (nextCount >= 2) {
        setShowPasscodeModal(false);
        setPasscodeError(false);
        setWrongPasscodeCount(0);
        setScreen("rickroll");
      } else {
        setPasscodeError(true);
      }
    }
  };

  // --- Admin Database Customizations ---
  const handleSaveSong = async () => {
    if (!newSongTitle.trim() || !newSongArtist.trim()) {
      triggerNotification("Isi Judul dan Artis terlebih dahulu!", "error");
      return;
    }

    let finalAudio = newSongAudioUrl.trim() || "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
    
    if (newSongAudioFile) {
      try {
        finalAudio = await fileToBase64(newSongAudioFile);
      } catch (err) {
        triggerNotification("Gagal membaca file audio lokal.", "error");
        return;
      }
    }

    if (finalAudio.length > 900000) {
      triggerNotification("Ukuran file MP3 terlalu besar untuk Firestore (maks ~650KB). Gunakan link URL MP3 agar bisa didengar semua orang.", "error");
      return;
    }

    try {
      if (editSongId) {
        const updateData: Partial<Song> = {
          title: newSongTitle.trim(),
          artist: newSongArtist.trim(),
          desc: newSongDesc.trim() || "Koleksi musik pilihan member.",
          audio: finalAudio
        };
        await updateSong(editSongId, updateData);
        triggerNotification("Lagu berhasil diperbarui di Firestore & tampil ke semua orang!", "success");
        setEditSongId(null);
      } else {
        await addSong({
          title: newSongTitle.trim(),
          artist: newSongArtist.trim(),
          desc: newSongDesc.trim() || "Koleksi musik pilihan member.",
          audio: finalAudio
        });
        triggerNotification("Lagu berhasil ditambahkan ke Firestore & tampil ke semua orang!", "success");
      }

      setNewSongTitle("");
      setNewSongArtist("");
      setNewSongDesc("");
      setNewSongAudioUrl("");
      setNewSongAudioFile(null);
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan lagu ke Firestore.", "error");
    }
  };

  const handleEditSongClick = (song: Song) => {
    setEditSongId(song.id);
    setNewSongTitle(song.title || "");
    setNewSongArtist(song.artist || "");
    setNewSongDesc(song.desc || "");
    setNewSongAudioUrl((song.audio || "").startsWith("data:") ? "" : (song.audio || ""));
    setNewSongAudioFile(null);
    triggerNotification("Informasi lagu dimuat ke formulir.", "info");
  };

  const handleCancelEditSong = () => {
    setEditSongId(null);
    setNewSongTitle("");
    setNewSongArtist("");
    setNewSongDesc("");
    setNewSongAudioUrl("");
    setNewSongAudioFile(null);
  };

  const handleDeleteSong = async (id: string) => {
    try {
      await deleteSong(id);
      triggerNotification("Lagu terhapus dari cloud database untuk semua orang.", "info");
      if (editSongId === id) {
        handleCancelEditSong();
      }
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus lagu dari Firestore.", "error");
    }
  };

  const handleSaveEvent = async () => {
    if (!newEventNama.trim() || !newEventLokasi.trim() || !newEventDate || !newEventTime) {
      triggerNotification("Lengkapi informasi jadwal kegiatan!", "error");
      return;
    }

    try {
      if (editEventId) {
        const updateData: Partial<EventItem> = {
          nama: newEventNama.trim(),
          lokasi: newEventLokasi.trim(),
          date: newEventDate,
          time: newEventTime,
          deskripsi: newEventDeskripsi.trim()
        };
        await updateEvent(editEventId, updateData);
        triggerNotification("Jadwal acara berhasil diperbarui untuk semua orang!", "success");
        setEditEventId(null);
      } else {
        await addEvent({
          nama: newEventNama.trim(),
          lokasi: newEventLokasi.trim(),
          date: newEventDate,
          time: newEventTime,
          deskripsi: newEventDeskripsi.trim()
        });
        triggerNotification("Jadwal dipublikasikan ke Firestore untuk semua orang!", "success");
      }

      setNewEventNama("");
      setNewEventLokasi("");
      setNewEventDate("");
      setNewEventTime("");
      setNewEventDeskripsi("");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan jadwal ke Firestore.", "error");
    }
  };

  const handleEditEventClick = (event: EventItem) => {
    setEditEventId(event.id);
    setNewEventNama(event.nama);
    setNewEventLokasi(event.lokasi);
    setNewEventDate(event.date);
    setNewEventTime(event.time);
    setNewEventDeskripsi(event.deskripsi);
    triggerNotification("Informasi acara dimuat ke formulir.", "info");
  };

  const handleCancelEditEvent = () => {
    setEditEventId(null);
    setNewEventNama("");
    setNewEventLokasi("");
    setNewEventDate("");
    setNewEventTime("");
    setNewEventDeskripsi("");
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteEvent(id);
      triggerNotification("Jadwal acara dihapus dari cloud database.", "info");
      if (editEventId === id) {
        handleCancelEditEvent();
      }
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus jadwal dari Firestore.", "error");
    }
  };

  const handleAddNewProduct = async () => {
    if (!newProductNama.trim()) {
      triggerNotification("Nama produk tidak boleh kosong!", "error");
      return;
    }

    let finalHarga: string | number = newProductIsCustomPrice ? "Disesuaikan" : parseFloat(newProductHarga);
    if (isNaN(finalHarga as number) && !newProductIsCustomPrice) {
      finalHarga = "Hubungi Atmin";
    }

    let finalFoto = newProductFotoUrl.trim() || "https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&q=80&w=200&h=200";

    if (newProductFotoFile) {
      try {
        finalFoto = await compressImageToDataUrl(newProductFotoFile, 700, 0.82);
      } catch (err: any) {
        triggerNotification(err?.message || "Gagal memproses gambar produk.", "error");
        return;
      }
    }

    if (finalFoto.length > 900000) {
      triggerNotification("Ukuran gambar produk terlalu besar (maks 900KB). Gunakan link URL atau foto lebih kecil.", "error");
      return;
    }

    try {
      await addProduct({
        nama: newProductNama.trim(),
        harga: finalHarga,
        desc: newProductDesc.trim(),
        foto: finalFoto
      });
      triggerNotification("Katalog toko dirilis ke Firestore & terlihat semua orang!", "success");
      setNewProductNama("");
      setNewProductHarga("");
      setNewProductIsCustomPrice(false);
      setNewProductDesc("");
      setNewProductFotoUrl("");
      setNewProductFotoFile(null);
      setProductPreviewUrl("");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan produk ke Firestore.", "error");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProduct(id);
      triggerNotification("Katalog produk dihapus dari cloud database.", "info");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus produk dari Firestore.", "error");
    }
  };

  const handleSaveDonationSystem = async () => {
    try {
      if (!editDonationTitle.trim()) {
        triggerNotification("Nama sasaran donasi tidak boleh kosong.", "error");
        return;
      }

      const parsedGoal = parseFloat(editDonationGoal);
      const parsedCollected = parseFloat(editDonationCollected);

      if (isNaN(parsedGoal) || parsedGoal < 0) {
        triggerNotification("Target Goal Donasi harus berupa angka valid >= 0.", "error");
        return;
      }
      if (isNaN(parsedCollected) || parsedCollected < 0) {
        triggerNotification("Dana Terkumpul harus berupa angka valid >= 0.", "error");
        return;
      }

      const benefitsArr = editDonationBenefitsText
        .split("\n")
        .map(b => b.trim())
        .filter(b => b.length > 0);

      const config: DonationConfig = {
        targetName: editDonationTitle.trim(),
        goal: parsedGoal,
        collected: parsedCollected,
        adminPasscode: isCloudOwnerActive
          ? (editAdminPasscode.trim() || donation.adminPasscode || "Aze15f&%&")
          : (donation.adminPasscode || "Aze15f&%&"),
        paymentLink: editDonationPaymentLink.trim(),
        benefits: benefitsArr
      };

      await updateDonationConfig(config);
      triggerNotification("Pusat keuangan donasi berhasil diperbarui di Firestore!", "success");
      loadDatabase();
    } catch (err: any) {
      console.error("Error saving donation config:", err);
      triggerNotification(err?.message || "Gagal menyimpan perubahan finansial.", "error");
    }
  };

  const handleSaveSecurityPasscode = async () => {
    if (!isCloudOwnerActive) {
      triggerNotification("Akses ditolak: Hanya OWNER yang dapat mengubah Password Keamanan Sekte!", "error");
      return;
    }
    try {
      const trimmedPass = editAdminPasscode.trim();
      if (!trimmedPass) {
        triggerNotification("Password rahasia tidak boleh kosong.", "error");
        return;
      }

      await updateSecurityPasscode(trimmedPass);
      triggerNotification("Password rahasia sekte berhasil diperbarui di Firestore (Khusus Owner)!", "success");
      loadDatabase();
    } catch (err: any) {
      console.error("Error saving security passcode:", err);
      triggerNotification(err?.message || "Gagal memperbarui password rahasia.", "error");
    }
  };

  const handleDeleteUserConfirm = async () => {
    if (!userManageId) return;
    const usr = allRegisteredUsers.find(u => u.uid === userManageId);
    if (!usr) return;
    
    if (usr.email?.toLowerCase() === "ysir0184@gmail.com") {
      triggerNotification("Akun Utama Owner Agung dilindungi dan tidak boleh dihapus!", "error");
      setDeletingUserUid(null);
      return;
    }

    if (!isCloudOwnerActive && usr.role !== "member") {
      triggerNotification("Hanya OWNER yang dapat menghapus akun Admin atau Owner!", "error");
      setDeletingUserUid(null);
      return;
    }
    
    try {
      await deleteUser(userManageId);
      triggerNotification(`Member "${usr.displayName}" berhasil dihapus dari database sekte!`, "success");
      setUserManageId("");
      setDeletingUserUid(null);
      loadDatabase();
    } catch (err: any) {
      console.error("Error deleting user:", err);
      triggerNotification(err?.message || "Gagal menghapus member dari database.", "error");
    }
  };

  const handleUpdateUserSystem = async () => {
    if (!userManageId) {
      triggerNotification("Silakan pilih user terlebih dahulu.", "error");
      return;
    }
    const targetUser = allRegisteredUsers.find(u => u.uid === userManageId);
    let finalRole = userManageRole;
    if (targetUser && targetUser.email?.toLowerCase() === "ysir0184@gmail.com") {
      finalRole = targetUser.role; // lock role level
    }

    if (!isCloudOwnerActive && ((targetUser && targetUser.role !== "member") || finalRole !== "member")) {
      triggerNotification("Hanya OWNER yang dapat mengelola atau mengangkat akun menjadi Admin/Owner!", "error");
      return;
    }

    try {
      await updateUserRoleAndTier(userManageId, finalRole, userManageTier);
      triggerNotification("Hak akses & gelar jabatan berhasil disimpan ke Firestore!", "success");
      if (currentUser && userManageId === currentUser.uid) {
        setCurrentUser({ ...currentUser, role: finalRole, tier: userManageTier });
      }
      setUserManageId("");
      setUserManageTier("");
      loadDatabase();
    } catch (err: any) {
      console.error("Error updating user system:", err);
      triggerNotification(err?.message || "Gagal memperbarui hak akses member.", "error");
    }
  };

  // --- Structures CRUD Operations ---
  const handleSaveStructure = async () => {
    if (!structureFormName.trim()) {
      triggerNotification("Nama pengurus tidak boleh kosong!", "error");
      return;
    }
    if (!structureFormRole.trim()) {
      triggerNotification("Peran/Status tidak boleh kosong!", "error");
      return;
    }
    if (!structureFormTitle.trim()) {
      triggerNotification("Jabatan tidak boleh kosong!", "error");
      return;
    }

    const finalAvatar = structureFormAvatar.trim() || structureFormName.substring(0, 2).toUpperCase();
    if (finalAvatar.length > 900000) {
      triggerNotification("Ukuran foto/URL avatar terlalu besar (maksimal 900KB).", "error");
      return;
    }

    const payload = {
      name: structureFormName.trim(),
      avatar: finalAvatar,
      role: structureFormRole.trim(),
      title: structureFormTitle.trim(),
      desc: structureFormDesc.trim(),
      color: structureFormColor.trim() || "from-slate-500 to-slate-600",
      badgeColor: structureFormBadgeColor.trim() || "bg-slate-500/10 text-slate-400 border-slate-500/20"
    };

    try {
      if (editStructureId) {
        await updateStructure(editStructureId, payload);
        triggerNotification("Struktur pengurus diperbarui di cloud database.", "success");
      } else {
        await addStructure(payload);
        triggerNotification("Pengurus baru ditambahkan ke struktur global.", "success");
      }
      // Reset form
      setEditStructureId("");
      setStructureFormName("");
      setStructureFormAvatar("");
      setStructureFormRole("");
      setStructureFormTitle("");
      setStructureFormDesc("");
      setStructureFormColor("from-slate-500 to-slate-600");
      setStructureFormBadgeColor("bg-slate-500/10 text-slate-400 border-slate-500/20");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan struktur ke Firestore.", "error");
    }
  };

  const handleDeleteStructureItem = async (id: string) => {
    try {
      await deleteStructure(id);
      triggerNotification("Anggota struktur organisasi dihapus dari cloud database.", "info");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus anggota struktur.", "error");
    }
  };

  // --- Legendaries CRUD Operations ---
  const handleSaveLegendaryMember = async () => {
    if (!legendaryFormName.trim()) {
      triggerNotification("Nama legenda tidak boleh kosong!", "error");
      return;
    }
    if (!legendaryFormTier.trim()) {
      triggerNotification("Tier / Gelar tidak boleh kosong!", "error");
      return;
    }

    const finalAvatar = legendaryFormAvatar.trim() || legendaryFormName.substring(0, 2).toUpperCase();
    if (finalAvatar.length > 900000) {
      triggerNotification("Ukuran foto/URL avatar terlalu besar (maksimal 900KB).", "error");
      return;
    }

    const payload = {
      name: legendaryFormName.trim(),
      avatar: finalAvatar,
      tier: legendaryFormTier.trim(),
      tagline: legendaryFormTagline.trim(),
      since: legendaryFormSince.trim() || "Baru-baru ini",
      rank: legendaryFormRank.trim() || "Legenda",
      color: legendaryFormColor.trim() || "from-slate-500 to-slate-600",
      glowColor: legendaryFormGlowColor.trim() || "rgba(148, 163, 184, 0.4)"
    };

    try {
      if (editLegendaryId) {
        await updateLegendaryMember(editLegendaryId, payload);
        triggerNotification("Legenda Agung diperbarui di cloud database.", "success");
      } else {
        await addLegendaryMember(payload);
        triggerNotification("Legenda Agung baru ditambahkan ke kuil global.", "success");
      }
      // Reset form
      setEditLegendaryId("");
      setLegendaryFormName("");
      setLegendaryFormAvatar("");
      setLegendaryFormTier("");
      setLegendaryFormTagline("");
      setLegendaryFormSince("");
      setLegendaryFormRank("");
      setLegendaryFormColor("from-rose-500 to-red-600");
      setLegendaryFormGlowColor("rgba(244, 63, 94, 0.4)");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan legenda ke Firestore.", "error");
    }
  };

  const handleDeleteLegendaryItem = async (id: string) => {
    try {
      await deleteLegendaryMember(id);
      triggerNotification("Legenda Agung dihapus dari kuil global.", "info");
      loadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus legenda.", "error");
    }
  };

  // --- Donators (Leaderboard) CRUD ---
  const handleSaveDonator = async () => {
    if (!donatorFormName.trim()) {
      triggerNotification("Nama donatur tidak boleh kosong.", "error");
      return;
    }
    const amt = parseInt(donatorFormAmount);
    if (isNaN(amt) || amt < 0) {
      triggerNotification("Jumlah donasi harus berupa angka valid >= 0.", "error");
      return;
    }

    const payload = {
      name: donatorFormName.trim(),
      amount: amt,
      message: donatorFormMessage.trim(),
      date: donatorFormDate || new Date().toISOString().split('T')[0]
    };

    try {
      if (editDonatorId) {
        await updateDonator(editDonatorId, payload);
        triggerNotification("Donatur berhasil diperbarui di Firestore!", "success");
      } else {
        await addDonator(payload);
        triggerNotification("Donatur setia berhasil ditambahkan ke Firestore!", "success");
      }

      // Reset
      setEditDonatorId("");
      setDonatorFormName("");
      setDonatorFormAmount("");
      setDonatorFormMessage("");
      setDonatorFormDate("");
      loadDatabase();
    } catch (err: any) {
      console.error(err);
      triggerNotification(err?.message || "Gagal menyimpan data donatur.", "error");
    }
  };

  const handleEditDonator = (d: Donator) => {
    setEditDonatorId(d.id);
    setDonatorFormName(d.name);
    setDonatorFormAmount(d.amount.toString());
    setDonatorFormMessage(d.message || "");
    setDonatorFormDate(d.date || new Date().toISOString().split('T')[0]);
  };

  const handleDeleteDonatorConfirm = async (id: string) => {
    try {
      await deleteDonator(id);
      triggerNotification("Donatur berhasil dihapus dari Firestore.", "success");
      loadDatabase();
    } catch (err: any) {
      console.error(err);
      triggerNotification(err?.message || "Gagal menghapus donatur.", "error");
    }
  };

  // --- Policies (Rules) CRUD ---
  const handleSavePolicy = async () => {
    if (!policyFormNumber.trim()) {
      triggerNotification("Nomor urut tidak boleh kosong.", "error");
      return;
    }
    if (!policyFormTitle.trim()) {
      triggerNotification("Judul kebijakan tidak boleh kosong.", "error");
      return;
    }
    if (!policyFormContent.trim()) {
      triggerNotification("Konten kebijakan tidak boleh kosong.", "error");
      return;
    }

    const payload = {
      number: policyFormNumber.trim(),
      title: policyFormTitle.trim(),
      content: policyFormContent.trim()
    };

    try {
      if (editPolicyId) {
        await updateSektePolicy(editPolicyId, payload);
        triggerNotification("Kebijakan berhasil diperbarui di Firestore!", "success");
      } else {
        await addSektePolicy(payload);
        triggerNotification("Kebijakan sekte baru berhasil ditambah ke Firestore!", "success");
      }

      // Reset
      setEditPolicyId("");
      setPolicyFormNumber("");
      setPolicyFormTitle("");
      setPolicyFormContent("");
      loadDatabase();
    } catch (err: any) {
      console.error(err);
      triggerNotification(err?.message || "Gagal menyimpan kebijakan ke Firestore.", "error");
    }
  };

  const handleEditPolicy = (p: SektePolicy) => {
    setEditPolicyId(p.id);
    setPolicyFormNumber(p.number);
    setPolicyFormTitle(p.title);
    setPolicyFormContent(p.content);
  };

  const handleDeletePolicyConfirm = async (id: string) => {
    try {
      await deleteSektePolicy(id);
      triggerNotification("Kebijakan berhasil dihapus dari Firestore.", "success");
      loadDatabase();
    } catch (err: any) {
      console.error(err);
      triggerNotification(err?.message || "Gagal menghapus kebijakan.", "error");
    }
  };

  // --- Official Links CRUD ---
  const handleSaveOfficialLink = async () => {
    if (!officialLinkFormTitle.trim()) {
      triggerNotification("Judul tautan tidak boleh kosong.", "error");
      return;
    }
    if (!officialLinkFormUrl.trim()) {
      triggerNotification("URL tautan tidak boleh kosong.", "error");
      return;
    }
    if (!officialLinkFormDesc.trim()) {
      triggerNotification("Deskripsi tautan tidak boleh kosong.", "error");
      return;
    }

    const payload = {
      title: officialLinkFormTitle.trim(),
      url: officialLinkFormUrl.trim(),
      desc: officialLinkFormDesc.trim(),
      badge: officialLinkFormBadge.trim() || "WA"
    };

    try {
      if (editOfficialLinkId) {
        await updateOfficialLink(editOfficialLinkId, payload);
        triggerNotification("Tautan berhasil diperbarui di Firestore!", "success");
      } else {
        await addOfficialLink(payload);
        triggerNotification("Tautan baru berhasil ditambahkan ke Firestore!", "success");
      }

      // Reset
      setEditOfficialLinkId("");
      setOfficialLinkFormTitle("");
      setOfficialLinkFormUrl("");
      setOfficialLinkFormDesc("");
      setOfficialLinkFormBadge("WA");
      loadDatabase();
    } catch (err: any) {
      console.error(err);
      triggerNotification(err?.message || "Gagal menyimpan tautan ke Firestore.", "error");
    }
  };

  const handleEditOfficialLink = (link: OfficialLink) => {
    setEditOfficialLinkId(link.id);
    setOfficialLinkFormTitle(link.title);
    setOfficialLinkFormUrl(link.url);
    setOfficialLinkFormDesc(link.desc);
    setOfficialLinkFormBadge(link.badge);
  };

  const handleDeleteOfficialLinkConfirm = async (id: string) => {
    try {
      await deleteOfficialLink(id);
      triggerNotification("Tautan berhasil dihapus dari Firestore.", "success");
      loadDatabase();
    } catch (err: any) {
      console.error(err);
      triggerNotification(err?.message || "Gagal menghapus tautan.", "error");
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const isImageAvatar = (val?: string) => {
    const v = (val || "").trim();
    return v.startsWith("http://") || v.startsWith("https://") || v.startsWith("data:");
  };

  const compressImageToDataUrl = async (file: File, maxSize = 400, quality = 0.82): Promise<string> => {
    if (!file.type.startsWith("image/")) {
      throw new Error("File harus berupa gambar (JPG, PNG, WEBP, GIF).");
    }

    // Keep animated GIF or SVG intact when within Firestore size budget
    if (file.type === "image/gif" || file.type === "image/svg+xml") {
      const raw = await fileToBase64(file);
      if (raw.length > 900000) {
        throw new Error("Ukuran gambar GIF/SVG terlalu besar (maksimal ~650KB).");
      }
      return raw;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Gagal membaca file gambar."));
        el.src = objectUrl;
      });

      const renderScaled = (limit: number, q: number): string => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > limit || height > limit) {
          if (width >= height) {
            height = Math.round((height * limit) / width);
            width = limit;
          } else {
            width = Math.round((width * limit) / height);
            height = limit;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas tidak tersedia untuk memproses gambar.");
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL("image/webp", q);
        if (webp.startsWith("data:image/webp")) {
          return webp;
        }
        return canvas.toDataURL("image/jpeg", q);
      };

      let result = renderScaled(maxSize, quality);
      if (result.length > 900000) {
        result = renderScaled(256, 0.7);
      }
      if (result.length > 900000) {
        throw new Error("Ukuran foto masih terlalu besar setelah dikompresi.");
      }
      return result;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  // Format Helper
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0
    }).format(Number(num) || 0);
  };

  const formatDuration = (sec: number) => {
    if (isNaN(sec)) return "0:00";
    const minutes = Math.floor(sec / 60);
    const seconds = Math.floor(sec % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  return (
    <div className="notranslate relative min-h-screen w-full flex flex-col items-center justify-start text-white bg-[#060814] py-8 px-4 overflow-x-hidden font-sans select-none">
      
      {/* ── AMBIENT BACKDROP ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Animated matrix grid overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#060814]/40 to-[#060814] z-1" />
        <div className="absolute inset-0 opacity-15 animate-scanline bg-gradient-to-b from-[#00f2ff]/20 via-transparent to-transparent h-[4px] w-full" />
        
        <div 
          className="absolute inset-0 bg-image"
          style={{
            backgroundImage: "radial-gradient(rgba(163,0,255,0.06) 1px, transparent 1px), radial-gradient(rgba(0,242,255,0.06) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            backgroundPosition: "0 0, 20px 20px"
          }}
        />

        {/* Floating color auroras */}
        <div className="absolute -top-12 -left-20 w-[450px] h-[450px] bg-purple-700/10 rounded-full blur-[110px] animate-aurora" />
        <div className="absolute -bottom-16 -right-16 w-[350px] h-[350px] bg-cyan-600/10 rounded-full blur-[100px] animate-aurora" style={{ animationDelay: "-4s" }} />
        <div className="absolute top-[40%] left-[30%] w-[500px] h-[500px] bg-magenta/5 rounded-full blur-[120px] animate-aurora" style={{ animationDelay: "-8s" }} />
      </div>

      {/* ── MAIN HUD BAR ── */}
      <div className="w-full max-w-6xl flex justify-between items-center px-5 mb-8 z-10 font-mono text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <span className="tracking-wider text-[10px] font-bold text-slate-300 uppercase">FVZD PORTAL SYSTEM <span className="opacity-30">::</span> SECURITY SECURED</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="bg-slate-900/80 text-indigo-300 border border-slate-800 px-3.5 py-1.5 rounded-lg text-[10px] tracking-wide font-semibold shadow-sm">
            UTC {hudTime}
          </span>
          <button 
            onClick={() => setShowSettingsModal(true)}
            className="flex items-center gap-1.5 text-slate-400 hover:text-white hover:border-slate-700 transition-all cursor-pointer bg-slate-900/60 p-1.5 px-3 rounded-lg border border-slate-800 text-[10px] font-bold"
          >
            <Settings className="w-3 h-3 text-indigo-400 animate-spin" style={{ animationDuration: "8s" }} /> PREF
          </button>
        </div>
      </div>

      {/* ── NOTIFICATION COMPONENT ── */}
      {notification && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`fixed top-4 md:right-8 left-4 right-4 md:left-auto z-50 p-4 rounded-xl border flex items-center gap-3 backdrop-blur-xl shadow-lg max-w-md ${
            notification.type === "success" 
              ? "bg-emerald-950/80 border-emerald-500/30 text-emerald-300" 
              : notification.type === "error"
              ? "bg-rose-950/80 border-rose-500/30 text-rose-300"
              : "bg-cyan-950/80 border-cyan-500/30 text-cyan-300"
          }`}
        >
          <Sparkles className="w-5 h-5 flex-shrink-0 animate-bounce" />
          <span className="text-xs font-mono">{notification.message}</span>
        </motion.div>
      )}

      {/* ── SCREEN CONTROLLER ── */}
      <div className="w-full max-w-6xl z-10 flex-grow flex flex-col justify-center items-center">
          
          {/* SCREEN 1: WELCOME */}
          {screen === "welcome" && (
            <motion.div 
              key="welcome"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="w-full max-w-xl text-center"
            >
              <div className="relative glass-panel rounded-[2.5rem] p-10 md:p-14 border border-slate-800/60 shadow-2xl overflow-hidden shadow-black/50">
                <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-60" />
                
                {/* Majestic Polygonal Polygon Logo */}
                <div className="w-20 h-20 mx-auto mb-8 flex justify-center items-center rounded-[1.5rem] bg-indigo-950/25 border border-indigo-500/20 p-4 shadow-inner shadow-black/40 group cursor-pointer hover:border-indigo-400/50 hover:bg-indigo-950/40 transition-all duration-350">
                  <svg className="w-full h-full text-indigo-400 group-hover:text-indigo-300 transition-colors" viewBox="0 0 200 224" xmlns="http://www.w3.org/2000/svg">
                    <polygon points="100,6 185,53 185,171 100,218 15,171 15,53" fill="none" stroke="currentColor" strokeWidth="6" />
                    <text x="100" y="140" textAnchor="middle" fontFamily="monospace" fontSize="62" fontWeight="900" fill="currentColor">SSO</text>
                  </svg>
                </div>

                <span className="text-[10px] font-mono text-indigo-400 tracking-[0.35em] uppercase block mb-3 font-semibold text-glow-indigo">SSO DIGITAL HUB</span>
                <h1 className="text-4xl md:text-5xl font-bold font-display tracking-tight leading-[1.1] text-white mb-5">
                  KUMPULAN <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-450 to-pink-400 font-extrabold text-glow-indigo">MEMBER</span>
                </h1>
                
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed mb-10 max-w-sm mx-auto font-sans opacity-95">
                  Gerbang masuk resmi bagi sekte Slai Olai. Nikmati musik resmi, jadwal kegiatan akbar, dan katalog khusus komunitas.
                </p>

                {/* Secure Auth status or actions */}
                <div className="flex flex-col gap-4 max-w-md mx-auto">
                  {authLoading ? (
                    <div key="auth-loading" className="flex justify-center items-center gap-2 py-3 text-slate-500 text-xs font-mono">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                      <span>Memeriksa status keamanan...</span>
                    </div>
                  ) : currentUser ? (
                    <div key="auth-user" className="glass-panel p-4 rounded-2xl border border-slate-800 text-left flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <img 
                          src={currentUser.photoURL || "https://api.dicebear.com/7.x/pixel-art/svg?seed=Fats"} 
                          alt="avatar" 
                          className="w-11 h-11 rounded-xl border border-indigo-500/20 shadow-sm"
                        />
                        <div>
                          <div className="text-sm font-semibold text-white font-mono flex items-center gap-2">
                            <span>{currentUser.displayName || "Member"}</span>
                            {(currentUser.role === "admin" || currentUser.role === "owner") && (
                              <span className="text-[8px] bg-rose-950/80 text-rose-400 border border-rose-800/30 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                                {String(currentUser.role || "admin").toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-indigo-300 font-mono">TIER: {currentUser.tier || "Member Agung"}</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setScreen("hub")}
                        className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all shadow-md active:scale-[0.98]"
                      >
                        BUKA HUB
                      </button>
                    </div>
                  ) : (
                    <div key="auth-guest-panel" className="space-y-3">
                      <button 
                        onClick={handleGoogleSignIn}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900/60 hover:bg-indigo-950/20 border border-slate-850 hover:border-indigo-500/30 rounded-2xl text-white font-semibold text-xs cursor-pointer transition-all duration-300 group"
                      >
                        <LogIn className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
                        <span>Masuk Menggunakan Google</span>
                      </button>

                      {loginErrorHelp && (
                        <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-left space-y-2.5">
                          <div className="flex items-start gap-2 text-[11px] font-mono text-rose-300 leading-relaxed">
                            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                            <div>
                              <p>{loginErrorHelp.message}</p>
                              {loginErrorHelp.code && (
                                <p className="text-[9px] text-rose-400/80 mt-1">Kode: {loginErrorHelp.code}</p>
                              )}
                            </div>
                          </div>
                          {loginErrorHelp.inIframe && (
                            <a
                              href={typeof window !== "undefined" ? window.location.href : "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 rounded-xl text-[11px] font-mono font-bold text-indigo-200 transition-all"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Buka di Tab Baru untuk Login Google
                            </a>
                          )}
                        </div>
                      )}

                      <button 
                        onClick={() => setShowGuestModal(true)}
                        className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer mt-1"
                      >
                        [ Masuk Tanpa Akun (Mode Tamu) ]
                      </button>
                    </div>
                  )}
                </div>

                {/* Traditional Footnotes */}
                <div className="mt-10 pt-6 border-t border-slate-850 flex flex-wrap justify-between items-center gap-2 text-[9px] font-mono text-slate-500">
                  <span>SECURITY REGISTRY : SECURE</span>
                  <button
                    type="button"
                    onClick={() => setShowChangelogModal(true)}
                    className="text-indigo-400/90 hover:text-indigo-300 transition-colors cursor-pointer"
                    title="Lihat riwayat pembaruan"
                  >
                    VERSION {APP_VERSION} · {APP_UPDATED_AT}
                  </button>
                </div>
              </div>

              {/* Feedback and legal */}
              <div className="flex justify-center gap-6 mt-4 text-[11px] font-mono font-bold tracking-wide">
                <a href="https://forms.gle/4We3bzLMHRZUNbwP7" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">
                  [ Kirim Masukan Portal ]
                </a>
                <button onClick={() => setShowChangelogModal(true)} className="text-indigo-400 hover:underline cursor-pointer">
                  [ Catatan Versi ]
                </button>
              </div>
            </motion.div>
          )}

          {/* SCREEN 2: PORTAL HUB */}
          {screen === "hub" && (
            <motion.div 
              key="hub"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-4xl"
            >
              {/* Hub welcome header */}
              <div className="text-center mb-10">
                <span className="text-[10px] font-mono text-indigo-400 tracking-[0.25em] uppercase font-bold text-glow-indigo">PORTAL SERVICES SELECTOR</span>
                <h2 className="text-3xl font-bold text-white mt-2 tracking-tight font-display">LAYANAN KOMUNITAS</h2>
                <p className="text-slate-400 text-xs md:text-sm mt-1.5 max-w-sm mx-auto opacity-90">
                  Akses modul data dan integrasi internal portal resmi Slai Olai.
                </p>
              </div>

              {/* GRID OPTIONS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                
                {/* 1. Admin & Struktur */}
                <button 
                  onClick={() => setScreen("member")}
                  className="glass-panel glass-card-interactive text-left p-6 rounded-2xl border border-white/5 hover:border-indigo-500/20 hover:shadow-neon-cyan transition-all duration-300 group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex justify-center items-center text-indigo-400 mb-4 group-hover:scale-105 group-hover:bg-indigo-950/20 group-hover:text-indigo-300 transition-all">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white font-mono group-hover:text-indigo-300 transition-colors">Struktur & Member</h3>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">Tiga pendiri besar, jajaran admin, & member sekte yang agung.</p>
                </button>

                {/* 2. Toko Slai Olai */}
                <button 
                  onClick={() => {
                    setScreen("toko");
                  }}
                  className="glass-panel glass-card-interactive text-left p-6 rounded-2xl border border-white/5 hover:border-indigo-500/20 hover:shadow-neon-cyan transition-all duration-300 group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex justify-center items-center text-indigo-400 mb-4 group-hover:scale-105 group-hover:bg-indigo-950/20 group-hover:text-indigo-300 transition-all">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white font-mono group-hover:text-indigo-300 transition-colors">Toko Slai Olai</h3>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">Produk eksklusif sekte. Cepat dipesan via integrasi direct WhatsApp.</p>
                </button>

                {/* 3. Audio Musik */}
                <button 
                  onClick={() => setScreen("musik")}
                  className="glass-panel glass-card-interactive text-left p-6 rounded-2xl border border-white/5 hover:border-indigo-500/20 hover:shadow-neon-cyan transition-all duration-300 group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex justify-center items-center text-indigo-400 mb-4 group-hover:scale-105 group-hover:bg-indigo-950/20 group-hover:text-indigo-300 transition-all">
                    <Music className="w-5 h-5 animate-pulse" />
                  </div>
                  <h3 className="text-sm font-bold text-white font-mono group-hover:text-indigo-300 transition-colors">Audio & Musik</h3>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">Playlist audio resmi sekte. Dilengkapi pemutar musik visual modern.</p>
                </button>

                {/* 4. Jadwal Acara */}
                <button 
                  onClick={() => setScreen("acara")}
                  className="glass-panel glass-card-interactive text-left p-6 rounded-2xl border border-white/5 hover:border-indigo-500/20 hover:shadow-neon-cyan transition-all duration-300 group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex justify-center items-center text-indigo-400 mb-4 group-hover:scale-105 group-hover:bg-indigo-950/20 group-hover:text-indigo-300 transition-all">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white font-mono group-hover:text-indigo-300 transition-colors">Jadwal Acara</h3>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">Seluruh agenda berkumpul di portal.</p>
                </button>

                {/* 5. Keuangan Donasi */}
                <button 
                  onClick={() => setScreen("donatur")}
                  className="glass-panel glass-card-interactive text-left p-6 rounded-2xl border border-white/5 hover:border-indigo-500/20 hover:shadow-neon-cyan transition-all duration-300 group cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex justify-center items-center text-indigo-400 group-hover:scale-105 group-hover:bg-indigo-950/20 group-hover:text-indigo-300 transition-all">
                      <Heart className="w-5 h-5 animate-subtle text-red-400" />
                    </div>
                    <span className="text-[10px] bg-indigo-950/55 text-indigo-300 border border-indigo-500/15 px-2.5 py-0.5 rounded-md font-mono font-bold tracking-wider">
                      {donation.goal > 0 ? Math.min(Math.round((donation.collected / donation.goal) * 100), 100) : 0}%
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white font-mono group-hover:text-indigo-300 transition-colors">Donatur Setia</h3>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">HAI PARA SULTAN/INVESTOR</p>
                  
                  {/* Live Progress Bar Indicator */}
                  <div className="mt-4 bg-slate-950/50 rounded-full h-1.5 w-full overflow-hidden border border-slate-900">
                    <div 
                      className="bg-gradient-to-r from-red-500 to-indigo-500 h-full rounded-full transition-all duration-1000"
                      style={{ width: `${donation.goal > 0 ? Math.min((donation.collected / donation.goal) * 100, 100) : 0}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex justify-between items-center text-[9px] font-mono text-slate-500">
                    <span>{formatRupiah(donation.collected)}</span>
                    <span>Target: {formatRupiah(donation.goal)}</span>
                  </div>
                </button>

                {/* 6. Direktori Link */}
                <button 
                  onClick={() => setScreen("tautan")}
                  className="glass-panel glass-card-interactive text-left p-6 rounded-2xl border border-white/5 hover:border-indigo-500/20 hover:shadow-neon-cyan transition-all duration-300 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex justify-center items-center text-indigo-400 mb-4 group-hover:scale-105 group-hover:bg-indigo-950/20 group-hover:text-indigo-300 transition-all">
                    <ExternalLink className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white font-mono group-hover:text-indigo-300 transition-colors">Tautan Resmi</h3>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">Direktori link eksternal seperti WhatsApp Channel, Drive, dan dokumen.</p>
                </button>

              </div>

              {/* Dynamic Bottom Controls */}
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between glass-panel p-6 rounded-[2rem] border border-slate-800 shadow-md">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-950/30 border border-indigo-500/15 flex items-center justify-center text-indigo-400">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <span className="block text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Identitas Terhubung</span>
                    <span className="font-mono text-xs font-semibold text-slate-200">
                      {currentUser?.displayName || "Tamu Sekte"} <span className="text-indigo-400 opacity-90">[{String(currentUser?.role || "GUEST").toUpperCase()}]</span>
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <button 
                    onClick={() => promptPasscode(() => setScreen("admin_panel"))} 
                    className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-800 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                  >
                    <Shield className="w-4 h-4 text-indigo-400" /> KONTROL DATABASE
                  </button>
                  <button 
                    onClick={() => {
                      handleLogout();
                      setScreen("welcome");
                    }}
                    className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-rose-950/25 hover:bg-rose-950/45 text-rose-400 border border-rose-900/20 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                  >
                    <LogOut className="w-4 h-4" /> KELUAR SESI
                  </button>
                </div>
              </div>

              <div className="text-center mt-8">
                <button 
                  onClick={() => setScreen("welcome")}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer font-mono font-bold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Layar Utama
                </button>
              </div>

            </motion.div>
          )}

          {/* SCREEN 3: MEMBER & STRUKTUR */}
          {screen === "member" && (
            <motion.div 
              key="member"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-5xl"
            >
              {/* Back Button */}
              <button 
                onClick={() => setScreen("hub")}
                className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer transition-colors font-mono font-bold"
              >
                <ArrowLeft className="w-4 h-4 text-indigo-400" /> Hub Utama
              </button>

              <div className="flex flex-col lg:flex-row gap-6">
                
                {/* Left Panel Sidebar Navigation */}
                <div className="w-full lg:w-64 flex flex-col gap-2">
                  <div className="glass-panel p-4.5 rounded-2xl border border-slate-850 mb-1">
                    <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-[0.2em] block mb-1 font-bold text-glow-indigo">PANEL MEMBER</span>
                    <h3 className="text-md font-bold text-white tracking-tight">FVZD DIREKTORI</h3>
                  </div>

                  <button 
                    onClick={() => setSelectedTabMember("struktur")}
                    className={`w-full text-left p-3.5 px-5 rounded-xl border text-xs tracking-wider transition-all duration-300 cursor-pointer ${
                      selectedTabMember === "struktur" 
                        ? "bg-indigo-950/35 text-indigo-200 border-indigo-500/30 font-bold shadow-sm"
                        : "bg-slate-900/15 text-slate-400 border-slate-850 hover:bg-slate-900/40 hover:text-white"
                    }`}
                  >
                    👑 STRUKTUR PENDIRI
                  </button>

                  <button 
                    onClick={() => setSelectedTabMember("daftar")}
                    className={`w-full text-left p-3.5 px-5 rounded-xl border text-xs tracking-wider transition-all duration-300 cursor-pointer ${
                      selectedTabMember === "daftar" 
                        ? "bg-indigo-950/35 text-indigo-200 border-indigo-500/30 font-bold shadow-sm"
                        : "bg-slate-900/15 text-slate-400 border-slate-850 hover:bg-slate-900/40 hover:text-white"
                    }`}
                  >
                    🎭 MEMBER YANG AGUNG
                  </button>

                  <button 
                    onClick={() => setSelectedTabMember("kebijakan")}
                    className={`w-full text-left p-3.5 px-5 rounded-xl border text-xs tracking-wider transition-all duration-300 cursor-pointer ${
                      selectedTabMember === "kebijakan" 
                        ? "bg-indigo-950/35 text-indigo-200 border-indigo-500/30 font-bold shadow-sm"
                        : "bg-slate-900/15 text-slate-400 border-slate-850 hover:bg-slate-900/40 hover:text-white"
                    }`}
                  >
                    📚 KEBIJAKAN PORTAL
                  </button>
                </div>

                {/* Right Panel Main View */}
                <div className="flex-grow flex flex-col min-h-[450px]">
                  
                  {/* TAB 1: STRUKTUR */}
                  {selectedTabMember === "struktur" && (
                    <div className="glass-panel rounded-2xl p-6 border border-white/5 flex flex-col flex-grow">
                      <div className="mb-4">
                        <h2 className="text-xl font-bold font-mono text-purple-400 flex items-center gap-2">
                          <span>👑</span> STRUKTUR ORGANISASI UTAMA
                        </h2>
                        <p className="text-slate-400 text-xs italic">Tiga pendiri besar yang luhur dan satu yang dianugerahi kehormatan dalam portal ini.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {((structures && structures.length > 0) ? structures : originalMembers).map((member, idx) => (
                          <div key={idx} className="glass-panel p-5 rounded-xl border border-white/5 flex gap-4 hover:border-purple-500/40 transition-colors">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold font-mono text-white text-lg bg-gradient-to-br ${member.color || "from-purple-600 to-indigo-600"} shadow-lg overflow-hidden flex-shrink-0`}>
                                {isImageAvatar(member.avatar) ? (
                                  <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                                ) : (
                                  member.avatar || String(member.name || "SS").substring(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="flex-grow">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-sm font-bold font-mono text-white">{member.name}</h4>
                                  <span className={`text-[9px] px-2 py-0.5 rounded border uppercase ${member.badgeColor}`}>
                                    {member.role}
                                  </span>
                                </div>
                                <p className="text-[10px] text-cyan-400 font-mono mt-0.5">{member.title}</p>
                                <p className="text-xs text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                                  {member.desc}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* TAB 2: REGISTERED & LEGENDARY AGUNG MEMBERS */}
                    {selectedTabMember === "daftar" && (
                      <div className="glass-panel rounded-2xl p-6 border border-white/5 flex flex-col flex-grow">
                        <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <div>
                            <h2 className="text-xl font-bold font-mono text-purple-400 flex items-center gap-2">
                              <span>🎭</span> MEMBER YANG AGUNG
                            </h2>
                            <p className="text-slate-400 text-xs italic">Beberapa List Member SSO</p>
                          </div>
                          <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-800/40 px-2 py-1 rounded">
                            Total: {((legendaries && legendaries.length > 0) ? legendaries : originalAgungMembers).length} Legenda
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {((legendaries && legendaries.length > 0) ? legendaries : originalAgungMembers).map((member) => (
                            <button 
                              key={member.id}
                              onClick={() => setSelectedMemberId(member.id)}
                              className="text-left glass-panel p-4 rounded-xl border border-white/5 hover:border-purple-500/50 hover:bg-slate-900/30 transition-all cursor-pointer group"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm bg-gradient-to-tr ${member.color || "from-purple-600 to-indigo-600"} text-white shadow-lg group-hover:scale-105 transition-transform overflow-hidden flex-shrink-0`}>
                                  {isImageAvatar(member.avatar) ? (
                                    <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                                  ) : (
                                    member.avatar || String(member.name || "LG").substring(0, 2).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-white font-mono group-hover:text-purple-300 transition-colors">{member.name}</h4>
                                  <span className="text-[9px] text-emerald-400 font-mono bg-emerald-950/40 px-1.5 py-0.5 border border-emerald-800/20 rounded uppercase">{member.tier}</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>

                        {/* Detail Pop-up inside if selected */}
                        {selectedMemberId && (() => {
                          const mb = ((legendaries && legendaries.length > 0) ? legendaries : originalAgungMembers).find(m => m.id === selectedMemberId);
                          if (!mb) return null;
                          return (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="mt-6 border-t border-purple-950/50 pt-6"
                            >
                              <div className="relative glass-panel rounded-2xl p-5 border border-purple-500/30 text-left">
                                <button 
                                  onClick={() => setSelectedMemberId(null)}
                                  className="absolute top-4 right-4 p-1 hover:text-red-400 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                                <div className="flex items-center gap-4 mb-4">
                                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-tr ${mb.color || "from-purple-600 via-magenta to-indigo-600"} flex items-center justify-center text-white font-bold text-xl shadow-lg overflow-hidden flex-shrink-0`}>
                                    {isImageAvatar(mb.avatar) ? (
                                      <img src={mb.avatar} alt={mb.name} className="w-full h-full object-cover" />
                                    ) : (
                                      mb.avatar || String(mb.name || "LG").substring(0, 2).toUpperCase()
                                    )}
                                  </div>
                                  <div>
                                    <h3 className="text-lg font-bold text-white font-mono">{mb.name}</h3>
                                    <div className="flex items-center gap-2 mt-1">
                                      <span className="text-[10px] text-emerald-300 font-mono bg-emerald-950/60 uppercase px-2 py-0.5 rounded border border-emerald-500/20">TIER: {mb.tier}</span>
                                      <span className="text-[10px] text-indigo-300 font-mono">ID: #{mb.id}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 bg-black/40 p-4 rounded-xl border border-white/5 font-mono text-xs text-slate-300">
                                  <div>
                                    <span className="text-[10px] text-purple-400 block mb-0.5">TERDAFTAR SEJAK</span>
                                    <span className="font-semibold">{mb.since}</span>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-purple-400 block mb-0.5">JABATAN SEKTE</span>
                                    <span className="font-semibold">{mb.rank}</span>
                                  </div>
                                  <div className="col-span-2 border-t border-white/5 pt-2 mt-1">
                                    <span className="text-[10px] text-purple-400 block mb-0.5">VERISIKASI SLOGAN</span>
                                    <span className="italic text-slate-200">"{mb.tagline}"</span>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })()}
                    </div>
                  )}

                  {/* TAB 3: KEBIJAKAN */}
                  {selectedTabMember === "kebijakan" && (
                    <div className="glass-panel rounded-2xl p-6 border border-white/5 flex flex-col flex-grow">
                      <div className="mb-4">
                        <h2 className="text-xl font-bold font-mono text-purple-400 flex items-center gap-2">
                          <span>📚</span> KEBIJAKAN & ATURAN MEMBER
                        </h2>
                        <p className="text-slate-400 text-xs italic">Wajib dipatuhi demi menjaga ketentraman dan kedamaian portal SSO.</p>
                      </div>

                      <div className="space-y-4 text-xs leading-relaxed text-slate-300 max-h-[460px] overflow-y-auto pr-1 scrollbar-width-thin">
                        {policies.length === 0 ? (
                          <p className="text-slate-500 font-mono italic text-center py-4">Belum ada kebijakan tertulis.</p>
                        ) : (
                          policies.map((p) => (
                            <div key={p.id} className="p-4 bg-slate-900/40 rounded-xl border border-white/5 animate-fade-in">
                              <h4 className="font-bold text-white mb-2 font-mono flex items-center gap-1.5 leading-relaxed">
                                <span className="text-purple-400">{p.number}</span> {p.title}
                              </h4>
                              <p className="whitespace-pre-line text-slate-350">{p.content}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </motion.div>
          )}

          {/* SCREEN 3.5: TOKO RESMI SLAI OLAI */}
          {screen === "toko" && (
            <motion.div 
              key="toko"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-5xl"
            >
              {/* Back Button */}
              <button 
                onClick={() => setScreen("hub")}
                className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer transition-colors font-mono font-bold"
              >
                <ArrowLeft className="w-4 h-4 text-indigo-400" /> Hub Utama
              </button>

              <div className="glass-panel rounded-2xl p-6 border border-white/5 flex flex-col flex-grow">
                <div className="mb-4">
                  <h2 className="text-xl font-bold font-mono text-amber-400 flex items-center gap-2">
                    <span>🛒</span> TOKO RESMI SLAI OLAI
                  </h2>
                  <p className="text-slate-400 text-xs italic">Katalog merchandise dan produk eksklusif sekte. Pesan mudah instan dengan direct link WhatsApp.</p>
                </div>

                {dbLoading ? (
                  <div className="flex justify-center items-center py-12 text-xs text-amber-400">
                    <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Membuka etalase produk...
                  </div>
                ) : products.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 font-mono text-xs">
                    Belum ada katalog barang yang dirilis Atmin.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((item) => (
                      <div key={item.id} className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col hover:border-amber-500/40 transition-all group overflow-hidden">
                        <div className="relative h-44 bg-black/60 rounded-lg overflow-hidden flex justify-center items-center mb-4">
                          <img 
                            src={item.foto} 
                            alt={item.nama}
                            className="max-h-full max-w-full object-cover rounded group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute top-2 right-2 text-[9px] bg-amber-950/80 text-amber-300 px-2 py-0.5 border border-amber-800/40 rounded uppercase font-mono font-semibold">Ready</span>
                        </div>
                        
                        <h4 className="text-sm font-bold text-white line-clamp-1">{item.nama}</h4>
                        <p className="text-xs text-slate-400 font-mono font-semibold mt-0.5 text-amber-400">
                          {typeof item.harga === "number" ? formatRupiah(item.harga) : item.harga}
                        </p>
                        
                        <p className="text-[11px] text-slate-400 mt-2 flex-grow line-clamp-3">
                          {item.desc || "Belum ada detail spesifikasi."}
                        </p>

                        <a 
                          href={`https://wa.me/628123456789?text=Halo%20Atmin%20SSO,%20Saya%20ingin%20memesan%20barang:%20${encodeURIComponent(item.nama)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 w-full py-2 bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-black text-xs font-bold font-mono tracking-wider rounded-lg text-center shadow-lg transition-transform hover:-translate-y-0.5"
                        >
                          PESAN VIA WHATSAPP »
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SCREEN 4: TAUTAN RESMI */}
          {screen === "tautan" && (
            <motion.div 
              key="tautan"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-xl text-center"
            >
              <div className="glass-panel p-8 rounded-[2rem] border border-slate-800/80 shadow-xl shadow-black/40">
                <div className="w-14 h-14 mx-auto mb-4 flex justify-center items-center rounded-2xl bg-indigo-950/25 border border-indigo-500/20 text-indigo-400">
                  <ExternalLink className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono text-indigo-400 tracking-[0.25em] uppercase block mb-1.5 font-bold text-glow-indigo">OFFICIAL DIRECTORY</span>
                <h2 className="text-2xl font-bold mb-2 tracking-tight">DIREKTORI TAUTAN</h2>
                <p className="text-slate-400 text-xs leading-relaxed mb-6"> Kumpulan link eksternal portal resmi untuk sekte Slai Olai.</p>
 
                <div className="flex flex-col gap-3 text-left">
                  {officialLinks.length === 0 ? (
                    <p className="text-[11px] text-slate-500 font-mono italic text-center py-4">Tidak ada tautan resmi yang terdaftar.</p>
                  ) : (
                    officialLinks.map((l) => (
                      <a 
                        key={l.id}
                        href={l.url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="glass-panel p-4 rounded-xl border border-slate-850 hover:border-indigo-500/30 hover:bg-indigo-950/5 flex items-center gap-4 transition-all"
                      >
                        <div className="w-10 h-10 rounded-lg bg-indigo-950/35 border border-indigo-500/15 text-indigo-300 flex justify-center items-center font-bold text-xs font-mono uppercase">
                          {l.badge || "URL"}
                        </div>
                        <div className="flex-grow">
                          <h4 className="text-xs font-bold text-white font-mono">{l.title}</h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">{l.desc}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-indigo-450" />
                      </a>
                    ))
                  )}
                </div>
 
                <button 
                  onClick={() => setScreen("hub")}
                  className="mt-6 text-xs text-indigo-400 font-mono font-bold hover:underline hover:text-indigo-300 cursor-pointer"
                >
                  « Kembali ke Hub Utama
                </button>
              </div>
            </motion.div>
          )}

          {/* SCREEN 5: DONATUR & PROGRESS */}
          {screen === "donatur" && (
            <motion.div 
              key="donatur"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-xl text-center"
            >
              <div className="glass-panel p-6 md:p-8 rounded-[2rem] border border-slate-800 shadow-xl shadow-black/40 text-left">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-indigo-950/35 border border-indigo-500/20 flex justify-center items-center text-indigo-450">
                    <Heart className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold font-display text-white tracking-tight">DONASI & DUKUNGAN</h2>
                    <p className="text-[10px] text-indigo-300 font-mono tracking-wider font-semibold">FINANCIAL TARGET MONITORING SYSTEM</p>
                  </div>
                </div>

                {/* Main dynamic Goal Tracker */}
                <div className="bg-slate-950/35 p-5 rounded-2xl border border-slate-850 mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-mono font-bold text-indigo-400 tracking-wider">TARGET: {donation.targetName}</span>
                    <span className="text-xs font-mono font-bold text-white">
                      {donation.goal > 0 ? Math.min(Math.round((donation.collected / donation.goal) * 100), 100) : 0}%
                    </span>
                  </div>

                  {/* Progress Fill bar */}
                  <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden mb-3.5 border border-slate-850">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-violet-550 shadow-sm transition-all duration-1000"
                      style={{ width: `${donation.goal > 0 ? Math.min((donation.collected / donation.goal) * 100, 100) : 0}%` }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-xs font-mono">
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase font-semibold">Terkumpul</span>
                      <span className="text-white font-bold">{formatRupiah(donation.collected)}</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] text-slate-500 uppercase font-semibold">Goal Sasaran</span>
                      <span className="text-indigo-300 font-bold">{formatRupiah(donation.goal)}</span>
                    </div>
                  </div>
                </div>

                {/* Donor benefits list */}
                <div className="glass-panel p-5 rounded-xl border border-slate-850 space-y-2 mb-6 text-xs text-slate-300 leading-relaxed">
                  <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-widest mb-1.5 flex items-center gap-1 text-glow-indigo">
                    <Sparkles className="w-3.5 h-3.5" /> Keuntungan Donatur:
                  </h4>
                  <ul className="space-y-1.5 list-none pl-1 text-left">
                    {Array.isArray(donation.benefits) && donation.benefits.length > 0 ? (
                      donation.benefits.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-indigo-400 font-mono font-bold text-[10px] mt-0.5">{idx + 1}.</span>
                          <span>{b}</span>
                        </li>
                      ))
                    ) : (
                      <>
                        <li className="flex items-start gap-1.5"><span className="text-indigo-400 font-mono font-bold text-[10px] mt-0.5">1.</span> <span>Nickname Anda diabadikan selamanya di jajaran Donatur Utama.</span></li>
                        <li className="flex items-start gap-1.5"><span className="text-indigo-400 font-mono font-bold text-[10px] mt-0.5">2.</span> <span>Free Slai Olai Strawberry jika dikirim langsung ke kos Atmin Fats.</span></li>
                        <li className="flex items-start gap-1.5"><span className="text-indigo-400 font-mono font-bold text-[10px] mt-0.5">3.</span> <span>Hak Istimewa merequest lagu prioritas paling diutamakan.</span></li>
                        <li className="flex items-start gap-1.5"><span className="text-indigo-400 font-mono font-bold text-[10px] mt-0.5">4.</span> <span>Mendapatkan pahala dan tabungan surga portal.</span></li>
                      </>
                    )}
                  </ul>
                </div>

                {/* JAJARAN DONATUR SETIA (LEADERBOARD) */}
                <div className="glass-panel p-5 rounded-xl border border-slate-850 mb-6 flex flex-col">
                  <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-widest mb-3 flex items-center gap-1.5 text-glow-indigo">
                    🏆 JAJARAN DONATUR SETIA SEKTE
                  </h4>
                  
                  {donators.length === 0 ? (
                    <p className="text-[11px] text-slate-500 font-mono italic text-center py-2">Belum ada donatur terdaftar. Mari menjadi yang pertama!</p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1 scrollbar-width-thin font-sans">
                      {donators.map((d, index) => {
                        const isTop1 = index === 0;
                        const isTop2 = index === 1;
                        const isTop3 = index === 2;
                        return (
                          <div 
                            key={d.id} 
                            className={`flex flex-col p-2.5 rounded-xl border transition-all ${
                              isTop1 ? 'bg-amber-500/10 border-amber-500/20 shadow-sm' : 
                              isTop2 ? 'bg-slate-300/10 border-slate-400/20' : 
                              isTop3 ? 'bg-amber-700/10 border-amber-700/20' : 
                              'bg-slate-900/30 border-white/5'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-extrabold w-5 text-center">
                                  {isTop1 ? '🥇' : isTop2 ? '🥈' : isTop3 ? '🥉' : `#${index + 1}`}
                                </span>
                                <div>
                                  <span className="text-xs font-bold text-slate-100">
                                    {d.name}
                                  </span>
                                  {d.date && (
                                    <span className="block text-[8px] text-slate-500 font-mono">{d.date}</span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right font-mono text-xs font-bold text-emerald-400">
                                {formatRupiah(d.amount)}
                              </div>
                            </div>
                            {d.message && (
                              <div className="mt-1 pl-7 text-[10px] text-slate-400 font-medium italic border-l border-slate-700 leading-relaxed">
                                "{d.message}"
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* PayPal/Dana direct links instruction */}
                <div className="text-center">
                  <a 
                    href={donation.paymentLink || "https://link.dana.id/minta?full_url=https://qr.dana.id/v1/281012012024052469157819"} 
                    target="_blank" 
                    rel="noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs font-mono tracking-widest rounded-2xl cursor-pointer transition-all shadow-md active:scale-[0.98] uppercase"
                  >
                    💝 Donasi Link DANA / Qris »
                  </a>
                  
                  <button 
                    onClick={() => setScreen("hub")}
                    className="mt-6 text-xs text-indigo-400 hover:text-indigo-300 font-mono font-bold hover:underline cursor-pointer block mx-auto"
                  >
                    « Kembali ke Hub Utama
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCREEN 6: JADWAL ACARA */}
          {screen === "acara" && (
            <motion.div 
              key="acara"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-2xl text-left"
            >
              {/* Back button */}
              <button 
                onClick={() => setScreen("hub")}
                className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer transition-colors font-mono font-bold"
              >
                <ArrowLeft className="w-4 h-4 text-indigo-400" /> Hub Utama
              </button>

              <div className="glass-panel p-6 rounded-[2rem] border border-slate-800 shadow-xl shadow-black/40">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-indigo-950/35 border border-indigo-500/20 flex justify-center items-center text-indigo-455">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold font-display text-white tracking-tight">JADWAL KEGIATAN</h2>
                      <p className="text-[10px] text-indigo-300 font-mono tracking-wider font-semibold">REAL-TIME EVENTS MANAGEMENT</p>
                    </div>
                  </div>
                </div>

                {dbLoading ? (
                  <div className="py-12 flex justify-center items-center text-xs text-indigo-400 font-mono">
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" /> Menyamakan jadwal dengan Firebase...
                  </div>
                ) : events.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 font-mono text-xs">
                    Kosong. Belum ada agenda berkumpul terdekat.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {events.map((ev) => {
                      const dateObj = new Date(ev.date);
                      const day = isNaN(dateObj.getTime()) ? "??" : dateObj.getDate();
                      const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
                      const month = isNaN(dateObj.getTime()) ? "???" : months[dateObj.getMonth()];

                      return (
                        <div key={ev.id} className="relative glass-panel rounded-2xl p-5 border border-slate-850 hover:border-indigo-500/25 hover:bg-indigo-950/5 transition-all duration-300 flex gap-5">
                          {/* Calendar date representation */}
                          <div className="w-16 h-16 rounded-xl bg-indigo-950/35 border border-indigo-500/15 flex flex-col justify-center items-center text-indigo-300 font-mono flex-shrink-0">
                            <span className="text-xl font-bold leading-none">{day}</span>
                            <span className="text-[9px] uppercase tracking-wide mt-1 font-bold">{month}</span>
                          </div>

                          {/* Event data */}
                          <div className="flex-grow min-w-0">
                            <h3 className="text-sm font-bold text-white leading-tight font-sans tracking-tight mb-2">
                              {ev.nama}
                            </h3>
                            
                            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-2 font-mono text-[10px] text-slate-400">
                              <span className="flex items-center gap-1 text-indigo-305">
                                <span className="text-xs">📍</span> {ev.lokasi}
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="text-xs">🕒</span> {ev.time} WIB
                              </span>
                            </div>

                            <p className="text-xs text-slate-400 leading-relaxed font-sans mt-2">
                              {ev.deskripsi || "Tidak ada rincian rincian deskripsi tambahan."}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SCREEN 7: PLAYLIST & AUDIO ENGINE */}
          {screen === "musik" && (
            <motion.div 
              key="musik"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-2xl text-left"
            >
              {/* Back button */}
              <button 
                onClick={() => setScreen("hub")}
                className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer transition-colors font-mono font-bold"
              >
                <ArrowLeft className="w-4 h-4 text-indigo-400" /> Hub Utama
              </button>

              <div className="glass-panel p-6 rounded-[2rem] border border-slate-800 shadow-xl shadow-black/40">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-indigo-950/35 border border-indigo-500/20 flex justify-center items-center text-indigo-455">
                      <Music className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold font-display text-white tracking-tight">AUDIO SENSASIONAL</h2>
                      <p className="text-[10px] text-indigo-300 font-mono tracking-wider font-semibold">OFFICIAL SOUNDTRACKS BY SLAI OLAI</p>
                    </div>
                  </div>
                  <div>
                    {playingIndex !== -1 && (
                      <span className="text-[9px] bg-slate-900 text-indigo-300 border border-slate-800 px-2 py-1 rounded-md font-mono font-bold">
                        NOW PLAYING #{playingIndex + 1}
                      </span>
                    )}
                  </div>
                </div>

                {/* IMMERSIVE WAVE / DISC CONTAINER IF SONGS PLAYING */}
                <div className="relative h-20 bg-slate-950/40 rounded-2xl border border-slate-850 mb-6 overflow-hidden flex items-center justify-between px-6 shadow-inner">
                  <div className="flex items-center gap-4 z-10 w-3/4">
                    <div className={`w-10 h-10 rounded-full border border-indigo-500/25 flex justify-center items-center bg-indigo-950/20 select-none ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: "12s" }}>
                      💿
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[9px] text-slate-500 font-mono font-bold">SEDANG DIPUTAR:</span>
                      <span className="text-xs font-bold font-mono text-indigo-300 truncate block">
                        {playingIndex !== -1 ? songs[playingIndex]?.title : "Tiada Musik Berputar"}
                      </span>
                    </div>
                  </div>

                  {/* HTML5 audio waveforms effect with css animate */}
                  <div className="flex gap-1 items-end h-8">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
                      <span 
                        key={k} 
                        className={`w-1 bg-indigo-500 rounded ${isPlaying ? 'animate-pulse' : ''}`} 
                        style={{ 
                          height: isPlaying ? `${Math.random() * 24 + 4}px` : "1px",
                          animationDelay: `0.${k}s`
                        }} 
                      />
                    ))}
                  </div>
                </div>

                {/* Playlist scroll items */}
                {dbLoading ? (
                  <div className="py-12 flex justify-center items-center text-xs text-indigo-400 font-mono">
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" /> Menghubungkan playlist audio...
                  </div>
                ) : songs.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 font-mono text-xs">
                    Etalase audio kosong. Silakan ditambahkan di panel admin.
                  </div>
                ) : (
                  <div className="space-y-3 mb-6">
                    {songs.map((song, idx) => (
                      <div 
                        key={song.id} 
                        className={`glass-panel rounded-xl p-4 border transition-all duration-300 flex flex-col ${
                          playingIndex === idx 
                          ? "border-indigo-500/35 bg-indigo-950/10 shadow-sm" 
                          : "border-slate-850"
                        }`}
                      >
                        <div className="flex items-center gap-4 justify-between">
                          <div className="flex items-center gap-3 flex-grow min-w-0">
                            <span className="font-mono text-xs text-indigo-400/70">{idx + 1}.</span>
                            <div className="text-left min-w-0">
                              <h4 className="text-xs font-bold text-white truncate font-mono">{song.title}</h4>
                              <p className="text-[10px] text-slate-400 truncate">{song.artist}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Download Action */}
                            <a 
                              href={song.audio}
                              download={`${song.title} - ${song.artist}.mp3`}
                              className="p-2 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Unduh track audio mendalam"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>

                            {/* Play Action */}
                            <button 
                              onClick={() => handlePlayPause(idx)}
                              className={`p-2 rounded-full flex justify-center items-center transition-all cursor-pointer ${
                                playingIndex === idx && isPlaying 
                                  ? "bg-indigo-500 text-slate-950 shadow-sm font-bold" 
                                  : "bg-indigo-950/30 text-indigo-300 border border-indigo-500/15 hover:bg-indigo-500 hover:text-slate-950"
                              }`}
                            >
                              {playingIndex === idx && isPlaying ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Player Seek tracker inside the active item */}
                        {playingIndex === idx && (
                          <div className="mt-4 pt-3 border-t border-slate-800">
                            <input 
                              type="range"
                              min={0}
                              max={duration || 100}
                              value={currentTime}
                              onChange={(e) => handleSeek(parseFloat(e.target.value))}
                              className="w-full h-1 bg-indigo-950 rounded-lg appearance-none cursor-pointer border-none accent-indigo-500 outline-none mb-2"
                            />
                            <div className="flex justify-between items-center text-[10px] font-mono text-indigo-300">
                              <span>{formatDuration(currentTime)}</span>
                              <div className="flex items-center gap-1">
                                <Volume2 className="w-3.5 h-3.5" />
                                <input 
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.1}
                                  value={volume}
                                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                                  className="w-12 h-1 bg-slate-800 accent-indigo-500 rounded"
                                />
                              </div>
                              <span>{formatDuration(duration)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SCREEN 8: CONTROL PANEL / MODAL ADMIN */}
          {screen === "admin_panel" && isAdminEntryAuthorized && (
            <motion.div 
              key="admin_panel"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-4xl"
            >
              {/* Back button */}
              <button 
                onClick={() => setScreen("hub")}
                className="mb-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-400 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Hub Utama
              </button>

              <div className="glass-panel p-6 rounded-[2rem] border border-rose-900/30">
                <div className="flex justify-between items-center mb-4 border-b border-rose-950/40 pb-4">
                  <div className="flex items-center gap-3">
                    <Shield className="w-6 h-6 text-rose-500" />
                    <div>
                      <h2 className="text-xl font-bold font-mono text-rose-500">PUSAT ADMINISTRASI & DATABASE</h2>
                      <p className="text-[10px] text-slate-400 font-mono">SECURE FIRESTORE ENGINE CONTROL</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={loadDatabase}
                    className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-rose-400 cursor-pointer hover:bg-slate-800 hover:text-rose-300 transition-all flex items-center justify-center"
                    title="Reload Database"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                {/* CLOUD SYNC STATUS BANNER */}
                {isCloudAdminActive ? (
                  <div className={`mb-5 p-3.5 rounded-2xl border flex items-start gap-3 text-left ${isCloudOwnerActive ? "bg-rose-950/25 border-rose-500/35" : "bg-emerald-950/30 border-emerald-500/30"}`}>
                    <span className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 animate-pulse ${isCloudOwnerActive ? "bg-rose-400" : "bg-emerald-400"}`} />
                    <div className={`text-[11px] font-mono leading-relaxed ${isCloudOwnerActive ? "text-rose-100" : "text-emerald-200"}`}>
                      <span className={`font-bold block ${isCloudOwnerActive ? "text-rose-300" : "text-emerald-300"}`}>
                        {isCloudOwnerActive
                          ? "MODE OWNER (AKSES PENUH) — REAL-TIME GLOBAL"
                          : "MODE ADMIN (KONTEN, DONASI & MEMBER) — REAL-TIME GLOBAL"}
                      </span>
                      {isCloudOwnerActive
                        ? `Login Google (${currentUser?.email}) aktif sebagai OWNER. Anda memiliki kontrol penuh atas seluruh konten, pengangkatan/pencabutan Admin & Owner, serta Kunci Keamanan Sekte.`
                        : `Login Google (${currentUser?.email}) aktif sebagai ADMIN. Anda dapat mengelola konten portal, progress donasi, dan member biasa. Pengangkatan Admin/Owner & ubah Password Keamanan hanya dapat dilakukan oleh OWNER.`}
                    </div>
                  </div>
                ) : (
                  <div className="mb-5 p-4 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                    <div className="flex items-start gap-2.5 text-[11px] font-mono text-amber-200 leading-relaxed">
                      <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-amber-300 block">AKSES TERBATAS (PASSCODE / TAMU)</span>
                        Untuk mengubah database global agar terlihat ke semua orang, Anda wajib login dengan akun Google yang berstatus Admin atau Owner.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setScreen("welcome")}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer flex-shrink-0"
                    >
                      Login Google
                    </button>
                  </div>
                )}

                {/* TAB NAVIGATION FOR ADMIN PANEL */}
                <div className="flex border-b border-white/5 mb-6 font-mono text-xs overflow-x-auto gap-1 scrollbar-width-none">
                  <button
                    onClick={() => setActiveAdminTab("donasi-users")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "donasi-users"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    💰 Keuangan & Member
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("music")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "music"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    🎵 Playlist Musik
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("acara")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "acara"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    📅 Jadwal Agenda
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("toko")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "toko"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    🛒 Katalog Toko
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("struktur-member")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "struktur-member"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    👑 Struktur & Legenda
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("donatur-setia")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "donatur-setia"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    🏆 Loyal Donators
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("kebijakan")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "kebijakan"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    📚 Aturan Sekte
                  </button>
                  <button
                    onClick={() => setActiveAdminTab("tautan-resmi")}
                    className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeAdminTab === "tautan-resmi"
                        ? "border-rose-500 text-rose-400 font-bold"
                        : "border-transparent text-slate-450 hover:text-slate-200"
                    }`}
                  >
                    🔗 Direktori Tautan
                  </button>
                </div>

                {/* Sub Forms Body */}
                  {activeAdminTab === "donasi-users" && (
                    <motion.div
                      key="tab-donasi-users"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6 text-left"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Form 1: Donasi */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-4">
                              <span className="text-rose-400 text-base">💰</span>
                              <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">KELOLA PROGRESS DONASI</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Sesuaikan progress kampanye finansial dan sasaran pembangunan kuil saat ini.</p>
                            
                            <div className="space-y-4 text-xs">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">NAMA GOAL SASARAN</label>
                                <input 
                                  type="text" 
                                  value={editDonationTitle} 
                                  onChange={(e) => setEditDonationTitle(e.target.value)}
                                  placeholder="e.g. MAINTENANCE SERVER" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">GOAL TARGET (RP)</label>
                                  <input 
                                    type="number" 
                                    value={editDonationGoal} 
                                    onChange={(e) => setEditDonationGoal(e.target.value)}
                                    placeholder="e.g. 1500000" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">DANATERKUMPUL (RP)</label>
                                  <input 
                                    type="number" 
                                    value={editDonationCollected} 
                                    onChange={(e) => setEditDonationCollected(e.target.value)}
                                    placeholder="e.g. 100000" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">LINK DIRECT DONASI (GOPAY / DANA / QRIS / SAWERIA)</label>
                                <input 
                                  type="text" 
                                  value={editDonationPaymentLink} 
                                  onChange={(e) => setEditDonationPaymentLink(e.target.value)}
                                  placeholder="e.g. https://link.dana.id/..." 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">DAFTAR KEUNTUNGAN DONATUR (TULIS PER KALIMAT / SATU PER BARIS)</label>
                                <textarea 
                                  rows={4}
                                  value={editDonationBenefitsText} 
                                  onChange={(e) => setEditDonationBenefitsText(e.target.value)}
                                  placeholder="e.g.
Nickname Anda diabadikan selamanya di jajaran Donatur Utama.
Free Slai Olai Strawberry jika dikirim ke kos Atmin Fats.
Hak Istimewa merequest lagu prioritas." 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all text-[11px] leading-relaxed"
                                />
                                <p className="text-[9px] text-slate-500 font-mono mt-1">Sistem akan otomatis memberi nomor urut (1., 2., 3., dst.) pada setiap kalimat/baris.</p>
                              </div>
                            </div>
                          </div>

                          <button 
                            onClick={handleSaveDonationSystem}
                            className="w-full mt-6 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all animate-none"
                          >
                            SIMPAN PERUBAHAN FINANSIAL
                          </button>
                        </div>

                        {/* Form 2: Management Hak Akses Users */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 text-xs text-left flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-4">
                              <span className="text-rose-400 text-base">🔑</span>
                              <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">MANAJEMEN HAK AKSES MEMBER</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Ubah pangkat, jabatan fungsional, atau sematkan gelar kustom untuk member terdaftar.</p>
                            
                            <div className="space-y-4">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">PILIH MEMBER UNTUK DIEDIT</label>
                                <select 
                                  value={userManageId}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setUserManageId(val);
                                    const usr = allRegisteredUsers.find(u => u.uid === val);
                                    if (usr) {
                                      setUserManageRole(usr.role);
                                      setUserManageTier(usr.tier);
                                    }
                                  }}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white outline-none focus:border-rose-500/55 transition-all select-none"
                                >
                                  <option value="">-- Pilih Member Terdaftar ({allRegisteredUsers.length}) --</option>
                                  {allRegisteredUsers.map((u, idx) => (
                                    <option key={u.uid || idx} value={u.uid}>
                                      {u.displayName || "Anonym"} ({u.email || "No Email"}) — [{String(u.role || "member").toUpperCase()}]
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {userManageId && (() => {
                                const targetUsr = allRegisteredUsers.find(u => u.uid === userManageId);
                                const isDevUser = targetUsr?.email?.toLowerCase() === "ysir0184@gmail.com";
                                const isTargetStaff = Boolean(targetUsr && targetUsr.role !== "member");
                                const isAdminBlockedOnTarget = !isCloudOwnerActive && isTargetStaff;
                                const isRoleSelectDisabled = isDevUser || !isCloudOwnerActive;
                                return (
                                  <div className="space-y-3 p-3 bg-rose-500/5 rounded-xl border border-rose-500/10">
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <label className="block text-[10px] text-slate-400 mb-1">TINGKAT JABATAN</label>
                                        <select 
                                          value={userManageRole}
                                          onChange={(e) => setUserManageRole(e.target.value as any)}
                                          disabled={isRoleSelectDisabled}
                                          className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono ${isRoleSelectDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        >
                                          <option value="member">MEMBER</option>
                                          {isCloudOwnerActive && <option value="admin">ADMIN</option>}
                                          {isCloudOwnerActive && <option value="owner">OWNER</option>}
                                          {!isCloudOwnerActive && targetUsr?.role === "admin" && <option value="admin">ADMIN</option>}
                                          {!isCloudOwnerActive && targetUsr?.role === "owner" && <option value="owner">OWNER</option>}
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-[10px] text-slate-400 mb-1">TIER / JABATAN KUSTOM</label>
                                        <input 
                                          type="text"
                                          value={userManageTier}
                                          disabled={isAdminBlockedOnTarget}
                                          onChange={(e) => setUserManageTier(e.target.value)}
                                          placeholder="e.g. Member Agung"
                                          className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-sans ${isAdminBlockedOnTarget ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        />
                                      </div>
                                    </div>
                                    {isDevUser && (
                                      <div className="text-[10px] text-rose-400 font-mono mt-2 bg-rose-950/40 p-2.5 rounded-lg border border-rose-500/20 leading-relaxed">
                                        ⚠️ Tingkat jabatan (role) dari <strong>Owner Agung Utama</strong> dilindungi sistem secara absolut.
                                      </div>
                                    )}
                                    {!isDevUser && !isCloudOwnerActive && (
                                      <div className="text-[10px] text-amber-300 font-mono mt-2 bg-amber-950/40 p-2.5 rounded-lg border border-amber-500/25 leading-relaxed">
                                        🔒 <strong>KHUSUS OWNER:</strong> {isTargetStaff
                                          ? "Akun ini berstatus Admin/Owner sehingga hanya bisa dikelola atau dihapus oleh OWNER."
                                          : "Admin hanya dapat mengubah gelar kustom (Tier) atau menghapus member biasa. Pengangkatan menjadi Admin/Owner hanya bisa dilakukan oleh OWNER."}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          {userManageId ? (() => {
                            const targetUsr = allRegisteredUsers.find(u => u.uid === userManageId);
                            const isDevUser = targetUsr?.email?.toLowerCase() === "ysir0184@gmail.com";
                            const isTargetStaff = Boolean(targetUsr && targetUsr.role !== "member");
                            const isAdminBlockedOnTarget = !isCloudOwnerActive && isTargetStaff;
                            return (
                              <div className="flex flex-col gap-2.5 mt-6 w-full">
                                <button 
                                  onClick={handleUpdateUserSystem}
                                  disabled={isAdminBlockedOnTarget}
                                  className={`w-full py-2.5 font-bold font-mono text-xs rounded-xl tracking-wider transition-all text-center ${
                                    isAdminBlockedOnTarget
                                      ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5"
                                      : "bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black cursor-pointer"
                                  }`}
                                >
                                  {isAdminBlockedOnTarget
                                    ? "TERKUNCI (KHUSUS OWNER)"
                                    : isDevUser
                                      ? "PERBARUI JABATAN KUSTOM"
                                      : "PERBARUI HAK AKSES"}
                                </button>
                                {!isDevUser && !isAdminBlockedOnTarget && (
                                  <div className="w-full">
                                    {deletingUserUid === userManageId ? (
                                      <div className="p-3 bg-red-950/40 border border-red-900/40 rounded-xl space-y-2 mt-2">
                                        <p className="text-[10px] font-mono text-red-400 text-center uppercase font-bold tracking-wider leading-relaxed">
                                          ☠️ Yakin hapus member ini? Akses akan dicabut secara permanen!
                                        </p>
                                        <div className="flex gap-2">
                                          <button
                                            type="button"
                                            onClick={() => setDeletingUserUid(null)}
                                            className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px] rounded-lg cursor-pointer font-bold uppercase"
                                          >
                                            Batal
                                          </button>
                                          <button
                                            type="button"
                                            onClick={handleDeleteUserConfirm}
                                            className="flex-1 py-1.5 bg-red-700 hover:bg-red-600 text-black font-mono text-[10px] rounded-lg cursor-pointer font-bold uppercase animate-pulse"
                                          >
                                            Ya, Hapus!
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button 
                                        type="button"
                                        onClick={() => setDeletingUserUid(userManageId)}
                                        className="w-full py-2 border border-red-900/40 hover:border-red-600/60 bg-red-950/20 text-red-400 hover:text-red-300 font-mono text-[10px] rounded-xl tracking-wider cursor-pointer transition-all text-center uppercase"
                                      >
                                        ☠️ Hapus Member dari Sekte
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })() : (
                            <div className="w-full mt-6 py-2.5 bg-slate-950 text-slate-500 text-center font-bold font-mono text-xs rounded-xl tracking-wider border border-white/5 select-none">
                              PILIH MEMBER UNTUK MENYESUAIKAN AKSES
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Form 3: Pengaturan Kunci Keamanan Atmin */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5">
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <div className="flex items-center gap-2">
                            <span className="text-rose-400 text-base">🛡️</span>
                            <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">KUNCI KEAMANAN SEKTE (PASSCODE SYSTEM)</h3>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 font-mono text-[9px] font-bold uppercase">
                            KHUSUS OWNER
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                          Ubah password rahasia yang mengamankan segenap akses eksekusi administratif sensitif di sekeliling sekte. Fitur ini dikunci eksklusif untuk akun berstatus OWNER.
                        </p>
                        {isCloudOwnerActive ? (
                          <div className="space-y-3 max-w-md">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1.5 font-mono font-bold">KODE OTENTIKASI ADMIN SEKTE BARU (OWNER LEVEL)</label>
                              <div className="relative text-xs">
                                <input 
                                  type="text" 
                                  value={editAdminPasscode} 
                                  onChange={(e) => setEditAdminPasscode(e.target.value)}
                                  placeholder="Masukkan password rahasia baru" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 pr-10 text-white font-mono outline-none transition-all"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-xs pointer-events-none">
                                  🔑
                                </span>
                              </div>
                              <p className="text-[9px] text-slate-500 mt-1 font-mono leading-relaxed">Password default sistem: <code className="text-rose-400">Aze15f&amp;%&amp;</code>. Beritahukan secara tertutup hanya kepada pengurus terpercaya.</p>
                            </div>
                            <button 
                              onClick={handleSaveSecurityPasscode}
                              className="py-2.5 px-5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all mt-2"
                            >
                              PERBARUI PASSWORD KEAMANAN SEKTE
                            </button>
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] font-mono text-amber-200 leading-relaxed max-w-xl">
                            🔒 <strong>AKSES DIKUNCI (KHUSUS OWNER)</strong> — Hanya akun berstatus <strong>OWNER</strong> yang berwenang melihat maupun mengubah Password Keamanan Sekte. Admin biasa hanya berhak mengelola konten portal, progress donasi, dan member biasa.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "music" && (
                    <motion.div
                      key="tab-music"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                      {/* Form 3: Tambah / Edit Lagu (Musik) */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-rose-400 text-base">🎵</span>
                          <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
                            {editSongId ? "EDIT INFORMASI MUSIC" : "TAMBAH MUSIC KE PLAYLIST"}
                          </h3>
                        </div>
                        
                        <div className="space-y-3.5 text-xs">
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">JUDUL LAGU (TITLE)</label>
                            <input 
                              type="text" 
                              value={newSongTitle} 
                              onChange={(e) => setNewSongTitle(e.target.value)}
                              placeholder="e.g. Lagu Slai Olai" 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none transitioning-all font-sans"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA MUSISI (ARTIST)</label>
                            <input 
                              type="text" 
                              value={newSongArtist} 
                              onChange={(e) => setNewSongArtist(e.target.value)}
                              placeholder="e.g. Fats" 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none transitioning-all font-sans"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">DESKRIPSI AUDIO SINGKAT</label>
                            <textarea 
                              value={newSongDesc} 
                              onChange={(e) => setNewSongDesc(e.target.value)}
                              placeholder="Cerita mengenai track ini..." 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-16 resize-none outline-none transitioning-all font-sans"
                            />
                          </div>
                          
                          {/* File Upload Selector & URL Fallback */}
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">ALIRAN MP3 (PILIH FILE ATAU MASUKKAN URL)</label>
                            <div className="space-y-3">
                              <div className="relative group flex flex-col items-center justify-center border border-dashed border-slate-800 hover:border-rose-500/50 bg-slate-950/60 rounded-xl p-4 transition-all text-center">
                                <input 
                                  type="file" 
                                  accept=".mp3"
                                  onChange={(e) => {
                                    if (e.target.files) setNewSongAudioFile(e.target.files[0]);
                                  }}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                />
                                <span className="text-[20px]">🎵</span>
                                <span className="text-[11px] font-medium text-rose-300 mt-1">
                                  {newSongAudioFile ? "Ganti Berkas MP3 Lokal" : "Pilih Berkas MP3 Lokal"}
                                </span>
                                <span className="text-[9px] text-slate-500">Maks. 50MB (Base64 offline conversion)</span>
                              </div>

                              {newSongAudioFile && (
                                <div className="flex items-center justify-between text-[10px] font-mono text-emerald-300 bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/10">
                                  <span className="truncate pr-2">✔️ {newSongAudioFile.name} ({(newSongAudioFile.size / 1024 / 1024).toFixed(1)} MB)</span>
                                  <button 
                                    type="button" 
                                    onClick={() => setNewSongAudioFile(null)}
                                    className="text-rose-450 hover:text-rose-300 font-bold px-1"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              )}

                              <input 
                                type="text" 
                                value={newSongAudioUrl} 
                                onChange={(e) => setNewSongAudioUrl(e.target.value)}
                                placeholder="Atau tempel link URL MP3 langsung..." 
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none text-xs"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {editSongId && (
                              <button 
                                onClick={handleCancelEditSong}
                                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all"
                              >
                                BATAL EDIT
                              </button>
                            )}
                            <button 
                              onClick={handleSaveSong}
                              className={`${editSongId ? 'flex-1' : 'w-full'} py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all`}
                            >
                              {editSongId ? "SIMPAN PERUBAHAN" : "UNGGAH & RILIS LAGU"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Delete / Edit list for songs */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-slate-450 text-base">🗑️</span>
                            <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">KELOLA PLAYLIST ({songs.length})</h3>
                          </div>
                          <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Pencet tombol edit untuk memperbarui atau ikon sampah untuk menghapus musik secara instan dari database cloud.</p>

                          <div className="max-h-[380px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1">
                            {songs.map(s => (
                              <div key={s.id} className="flex justify-between items-center bg-black/40 p-2 pl-3 pr-2 rounded-xl text-[11px] font-mono border border-white/5 hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span className="text-rose-400 flex-shrink-0">💽</span>
                                  <div className="truncate min-w-0">
                                    <p className="text-slate-200 font-bold truncate">{s.title}</p>
                                    <p className="text-[9px] text-slate-400 truncate">{s.artist}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <button 
                                    onClick={() => handleEditSongClick(s)} 
                                    className={`p-1.5 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] ${editSongId === s.id ? 'bg-rose-550/20 text-rose-300 border border-rose-500/20' : 'text-rose-400 hover:text-rose-300 hover:bg-rose-500/10'}`}
                                    title="Edit Informasi Musik"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => setPendingDelete({
                                      category: "Lagu",
                                      label: s.title,
                                      onConfirm: () => handleDeleteSong(s.id)
                                    })} 
                                    className="text-red-400 hover:text-red-300 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px]"
                                    title="Hapus Lagu"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "acara" && (
                    <motion.div
                      key="tab-acara"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                      {/* Form 4: Tambah / Edit Acara (Agenda) */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-rose-400 text-base">📅</span>
                          <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
                            {editEventId ? "EDIT JADWAL ACARA SPREE" : "PUBLISH JADWAL ACARA BARU"}
                          </h3>
                        </div>
                        
                        <div className="space-y-3.5 text-xs">
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA KEGIATAN / ACARA</label>
                            <input 
                              type="text" 
                              value={newEventNama} 
                              onChange={(e) => setNewEventNama(e.target.value)}
                              placeholder="e.g. Pembacaan Piagam Fats" 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none transitioning-all"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">LOKASI / TEMPAT PERKUMPULAN</label>
                            <input 
                              type="text" 
                              value={newEventLokasi} 
                              onChange={(e) => setNewEventLokasi(e.target.value)}
                              placeholder="e.g. Discord Aula Timur" 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none transitioning-all"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1.5 font-mono font-bold">TANGGAL PELAKSANAAN</label>
                              <input 
                                type="date" 
                                value={newEventDate} 
                                onChange={(e) => setNewEventDate(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none cursor-pointer text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1.5 font-mono font-bold">WAKTU (WIB)</label>
                              <input 
                                type="time" 
                                value={newEventTime} 
                                onChange={(e) => setNewEventTime(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none cursor-pointer text-xs"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">DESKRIPSI DETAIL ACARA</label>
                            <textarea 
                              value={newEventDeskripsi} 
                              onChange={(e) => setNewEventDeskripsi(e.target.value)}
                              placeholder="Agenda pembahasan perkumpulan..." 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-20 resize-none font-sans outline-none transitioning-all"
                            />
                          </div>

                          <div className="flex gap-2">
                            {editEventId && (
                              <button 
                                onClick={handleCancelEditEvent}
                                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all"
                              >
                                BATAL EDIT
                              </button>
                            )}
                            <button 
                              onClick={handleSaveEvent}
                              className={`${editEventId ? 'flex-1' : 'w-full'} py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all`}
                            >
                              {editEventId ? "SIMPAN PERUBAHAN" : "UMUMKAN KEGIATAN SPREE"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Delete / Edit list for events */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-slate-450 text-base">🗑️</span>
                            <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">KELOLA JADWAL ({events.length})</h3>
                          </div>
                          <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Hapus pengumuman jadwal atau pilih edit untuk memperbaruinya.</p>

                          <div className="max-h-[380px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1">
                            {events.map(ev => (
                              <div key={ev.id} className="flex justify-between items-center bg-black/40 p-2 pl-3 pr-2 rounded-xl text-[11px] font-mono border border-white/5 hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span className="text-rose-400 flex-shrink-0">📅</span>
                                  <div className="truncate min-w-0">
                                    <p className="text-slate-200 font-bold truncate">{ev.nama}</p>
                                    <p className="text-[9px] text-slate-400 font-mono truncate">{ev.date} @ {ev.time} ({ev.lokasi})</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <button 
                                    onClick={() => handleEditEventClick(ev)} 
                                    className={`p-1.5 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] ${editEventId === ev.id ? 'bg-rose-550/20 text-rose-300 border border-rose-500/20' : 'text-rose-400 hover:text-rose-300 hover:bg-rose-500/10'}`}
                                    title="Edit Informasi Acara"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => setPendingDelete({
                                      category: "Jadwal Acara",
                                      label: ev.nama,
                                      onConfirm: () => handleDeleteEvent(ev.id)
                                    })} 
                                    className="text-red-400 hover:text-red-300 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px]"
                                    title="Hapus Jadwal"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "toko" && (
                    <motion.div
                      key="tab-toko"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                      {/* Form 5: Tambah Produk Toko */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5 col-span-1">
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-rose-400 text-base">🛒</span>
                          <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">TAMBAH MERCHANDISE SPREE</h3>
                        </div>
                        
                        <div className="space-y-3.5 text-xs">
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA ITEM MERCHANDISE</label>
                            <input 
                              type="text" 
                              value={newProductNama} 
                              onChange={(e) => setNewProductNama(e.target.value)}
                              placeholder="e.g. Gantungan Kunci fats" 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none transitioning-all/20"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3 items-end">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">HARGA SATUAN (RP)</label>
                              <input 
                                type="number" 
                                value={newProductHarga} 
                                disabled={newProductIsCustomPrice}
                                onChange={(e) => setNewProductHarga(e.target.value)}
                                placeholder="e.g. 25000" 
                                className={`w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white transitioning-all outline-none ${newProductIsCustomPrice ? 'opacity-30' : ''}`}
                              />
                            </div>
                            <div className="flex items-center gap-2 p-2.5 px-3 bg-slate-950/40 rounded-xl border border-slate-800">
                              <input 
                                type="checkbox" 
                                id="check_pricing"
                                checked={newProductIsCustomPrice}
                                onChange={(e) => setNewProductIsCustomPrice(e.target.checked)}
                                className="accent-rose-500 cursor-pointer w-4 h-4"
                              />
                              <label htmlFor="check_pricing" className="text-[10px] font-mono text-rose-300 select-none cursor-pointer font-bold">DISESUAIKAN</label>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">GAMBAR ITEM FITTING (FOTO)</label>
                            <div className="space-y-3">
                              <div className="relative group flex flex-col items-center justify-center border border-dashed border-slate-800 hover:border-rose-500/50 bg-slate-950/60 rounded-xl p-4 transition-all text-center">
                                <input 
                                  type="file" 
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      const file = e.target.files[0];
                                      setNewProductFotoFile(file);
                                      setProductPreviewUrl(URL.createObjectURL(file));
                                    }
                                  }}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                />
                                <span className="text-[20px]">📸</span>
                                <span className="text-[11px] font-medium text-rose-300 mt-1">
                                  {newProductFotoFile ? "Ganti Foto Lokal" : "Pilih Foto Lokal"}
                                </span>
                                <span className="text-[9px] text-slate-500">PNG, JPG, JPEG (Base64)</span>
                              </div>

                              <input 
                                type="text" 
                                value={newProductFotoUrl} 
                                onChange={(e) => {
                                  setNewProductFotoUrl(e.target.value);
                                  if (e.target.value) setProductPreviewUrl(e.target.value);
                                }}
                                placeholder="Atau tempel link URL gambar kustom..." 
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none text-xs"
                              />

                              {/* Live fitting preview frame */}
                              {(productPreviewUrl || newProductFotoFile) && (
                                <div className="flex items-center gap-3 bg-rose-500/5 p-3 rounded-xl border border-rose-500/10">
                                  <div className="w-12 h-12 rounded-lg bg-slate-950 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                    <img 
                                      src={productPreviewUrl} 
                                      alt="Pratinjau Item" 
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.currentTarget.src = "https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&q=80&w=200&h=200";
                                      }}
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h4 className="text-[11px] font-bold text-slate-200 truncate">{newProductNama || "Tanpa Nama Produk"}</h4>
                                    <p className="text-[9px] text-rose-350 font-mono">
                                      {newProductIsCustomPrice ? "Harga: Disesuaikan" : `Harga: Rp ${newProductHarga || "0"}`}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNewProductFotoFile(null);
                                      setNewProductFotoUrl("");
                                      setProductPreviewUrl("");
                                    }}
                                    className="text-slate-400 hover:text-rose-400 text-[10px] font-mono font-bold"
                                  >
                                    Reset
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-mono">SPESIFIKASI KEUNGGULAN BARANG</label>
                            <textarea 
                              value={newProductDesc} 
                              onChange={(e) => setNewProductDesc(e.target.value)}
                              placeholder="Tuliskan spesifikasi pusaka sekte..." 
                              className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-20 resize-none font-sans outline-none transitioning-all/20"
                            />
                          </div>

                          <button 
                            onClick={handleAddNewProduct}
                            className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all"
                          >
                            RILIS KE ETALASE ONLINE MEMBER
                          </button>
                        </div>
                      </div>

                      {/* Delete list for merchandise */}
                      <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-slate-455 text-base">🗑️</span>
                            <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">KELOLA KATALOG ({products.length})</h3>
                          </div>
                          <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Pencet sampah untuk menghapus item ini seketika dari list katalog store.</p>
 
                          <div className="max-h-[380px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1">
                            {products.map(p => (
                              <div key={p.id} className="flex justify-between items-center bg-black/40 p-2 pl-3 pr-2 rounded-xl text-[11px] font-mono border border-white/5 hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <div className="w-6 h-6 rounded bg-slate-950 border border-white/5 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                    <img src={p.foto} alt="" className="w-full h-full object-cover" />
                                  </div>
                                  <div className="truncate min-w-0">
                                    <p className="text-slate-200 font-bold truncate">{p.nama}</p>
                                    <p className="text-[9px] text-rose-350 font-mono truncate">{typeof p.harga === 'number' ? `Rp ${p.harga.toLocaleString()}` : p.harga}</p>
                                  </div>
                                </div>
                                <button 
                                  type="button"
                                  onClick={() => setPendingDelete({
                                    category: "Produk Toko",
                                    label: p.nama,
                                    onConfirm: () => handleDeleteProduct(p.id)
                                  })} 
                                  className="text-red-400 hover:text-red-300 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] flex-shrink-0"
                                  title="Hapus Produk"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "struktur-member" && (
                    <motion.div
                      key="tab-struktur-member"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-8 animate-fade-in"
                    >
                      {/* SECTION 1: KELOLA STRUKTUR ORGANISASI */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* FORM: Tambah / Edit Pengurus */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-5">
                          <div className="flex items-center gap-2 mb-4">
                            <span className="text-rose-400 text-base">👥</span>
                            <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
                              {editStructureId ? "EDIT ANGGOTA STRUKTUR" : "TAMBAH ANGGOTA STRUKTUR"}
                            </h3>
                          </div>

                          <div className="space-y-3.5 text-xs">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA LENGKAP</label>
                              <input 
                                type="text" 
                                value={structureFormName} 
                                onChange={(e) => setStructureFormName(e.target.value)}
                                placeholder="e.g. Agung Vollen" 
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">JABATAN (TITLE)</label>
                                <input 
                                  type="text" 
                                  value={structureFormTitle} 
                                  onChange={(e) => setStructureFormTitle(e.target.value)}
                                  placeholder="e.g. Wakil Ketua Sekte" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">PERAN (ROLE)</label>
                                <input 
                                  type="text" 
                                  value={structureFormRole} 
                                  onChange={(e) => setStructureFormRole(e.target.value)}
                                  placeholder="e.g. HIGH COUNCIL" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">FOTO / INISIAL AVATAR (UPLOAD, URL, ATAU 2 HURUF)</label>
                              <div className="space-y-2.5">
                                <div className="relative group flex flex-col items-center justify-center border border-dashed border-slate-800 hover:border-rose-500/50 bg-slate-950/60 rounded-xl p-3.5 transition-all text-center">
                                  <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!file) return;
                                      try {
                                        const compressed = await compressImageToDataUrl(file);
                                        setStructureFormAvatar(compressed);
                                        triggerNotification("Foto pengurus siap disimpan!", "success");
                                      } catch (err: any) {
                                        triggerNotification(err?.message || "Gagal memproses foto.", "error");
                                      }
                                    }}
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                  />
                                  <span className="text-lg">📸</span>
                                  <span className="text-[11px] font-medium text-rose-300 mt-1">
                                    {isImageAvatar(structureFormAvatar) ? "Ganti Foto Pengurus" : "Upload Foto Pengurus"}
                                  </span>
                                  <span className="text-[9px] text-slate-500">PNG, JPG, WEBP (Kompresi Otomatis)</span>
                                </div>

                                <input 
                                  type="text" 
                                  value={structureFormAvatar.startsWith("data:") ? "" : structureFormAvatar} 
                                  onChange={(e) => setStructureFormAvatar(e.target.value)}
                                  placeholder={structureFormAvatar.startsWith("data:") ? "Foto lokal terpasang — tempel URL atau ketik inisial untuk ganti" : "Atau tempel link URL foto / ketik 2 huruf inisial (e.g. AV)..."} 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />

                                {structureFormAvatar && (
                                  <div className="flex items-center gap-3 bg-rose-500/5 p-2.5 rounded-xl border border-rose-500/15">
                                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${structureFormColor || "from-slate-500 to-slate-600"} border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center font-bold font-mono text-white text-xs`}>
                                      {isImageAvatar(structureFormAvatar) ? (
                                        <img src={structureFormAvatar} alt="Pratinjau Avatar" className="w-full h-full object-cover" />
                                      ) : (
                                        structureFormAvatar
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[11px] font-bold text-slate-200 truncate">
                                        {structureFormName || "Pratinjau Avatar Struktur"}
                                      </p>
                                      <p className="text-[9px] text-rose-300 font-mono">
                                        {structureFormAvatar.startsWith("data:") ? "Foto Lokal (Terkompresi)" : isImageAvatar(structureFormAvatar) ? "Link URL Foto" : "Inisial Teks"}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setStructureFormAvatar("")}
                                      className="text-slate-400 hover:text-rose-400 text-[10px] font-mono font-bold cursor-pointer px-2 py-1"
                                    >
                                      Reset
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">DESKRIPSI / SPESIALISASI</label>
                              <textarea 
                                value={structureFormDesc} 
                                onChange={(e) => setStructureFormDesc(e.target.value)}
                                placeholder="e.g. Pengendali angin badai dan pengawasan logistik sekte..." 
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-20 resize-none font-sans outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">PILIH TEMA WARNA & BADGE</label>
                              <select 
                                value={
                                  COLOR_PRESETS_STRUCTURE.find(
                                    p => p.color === structureFormColor && p.badgeColor === structureFormBadgeColor
                                  )?.id || (structureFormColor || structureFormBadgeColor ? "custom" : "slate")
                                }
                                onChange={(e) => {
                                  const selectedVal = e.target.value;
                                  if (selectedVal === "custom") {
                                    // keep values or let user edit
                                  } else {
                                    const preset = COLOR_PRESETS_STRUCTURE.find(p => p.id === selectedVal);
                                    if (preset) {
                                      setStructureFormColor(preset.color);
                                      setStructureFormBadgeColor(preset.badgeColor);
                                    }
                                  }
                                }}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans"
                              >
                                {COLOR_PRESETS_STRUCTURE.map(p => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                                <option value="custom">Kustom (Ketik Kode Kelas Tailwind)</option>
                              </select>

                              {/* VISUAL COLOR PREVIEW CHIPS */}
                              <div className="mt-2.5 bg-slate-950/60 p-2.5 rounded-xl border border-slate-900/85">
                                <span className="block text-[9px] text-slate-500 mb-2 font-mono uppercase tracking-wider">PREVIEW MATRIKS WARNA & KLIK CEPAT:</span>
                                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                                  {COLOR_PRESETS_STRUCTURE.map(p => {
                                    const isSelected = structureFormColor === p.color && structureFormBadgeColor === p.badgeColor;
                                    return (
                                      <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => {
                                          setStructureFormColor(p.color);
                                          setStructureFormBadgeColor(p.badgeColor);
                                        }}
                                        className={`group relative p-2 rounded-xl bg-slate-900/60 border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                                          isSelected ? 'border-rose-500/80 bg-rose-950/20' : 'border-slate-800/80 hover:border-slate-700'
                                        }`}
                                      >
                                        {/* Color circle preview with actual gradient */}
                                        <div 
                                          className={`w-6 h-6 rounded-full bg-gradient-to-br ${p.color} transition-transform duration-300 group-hover:scale-110 flex-shrink-0 shadow-lg`}
                                        />
                                        {/* Tiny badge snippet */}
                                        <div className={`text-[7px] px-1 rounded border scale-90 leading-normal truncate max-w-full ${p.badgeColor}`}>
                                          Grup
                                        </div>
                                        <span className="text-[8px] font-sans text-slate-300 group-hover:text-white line-clamp-1 text-center scale-90">
                                          {p.name.split(" ")[0]}
                                        </span>
                                        {isSelected && (
                                          <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 border border-black shadow" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Custom option swatch if custom values are being edited */}
                                {(!COLOR_PRESETS_STRUCTURE.some(p => p.color === structureFormColor && p.badgeColor === structureFormBadgeColor) && (structureFormColor || structureFormBadgeColor)) && (
                                  <div className="group relative p-2 rounded-xl bg-slate-900/80 border text-center transition-all flex flex-col items-center justify-center gap-1.5 border-rose-500/85 bg-rose-950/15 col-span-3 sm:col-span-7 mt-2">
                                    <div className="flex items-center gap-2">
                                      <div 
                                        className={`w-5 h-5 rounded-full bg-gradient-to-br ${(structureFormColor || "").includes("from-") ? structureFormColor : "from-slate-500 to-slate-700"} transition-transform flex-shrink-0`}
                                      />
                                      <div className={`text-[7px] px-1 rounded border ${structureFormBadgeColor || "bg-slate-500/10 text-slate-400 border-slate-500/20"}`}>
                                        Badge
                                      </div>
                                      <span className="text-[10px] font-semibold font-mono text-rose-300 uppercase">TEMA KUSTOM AKTIF (PREVIEW DI ATAS)</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Show custom inputs ONLY if "custom" is selected in the select */}
                            {(!COLOR_PRESETS_STRUCTURE.some(p => p.color === structureFormColor && p.badgeColor === structureFormBadgeColor) && (structureFormColor || structureFormBadgeColor)) && (
                              <div className="grid grid-cols-2 gap-3 mt-3">
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1 font-mono">WARNA GRADIENT (TAILWIND CLASS)</label>
                                  <input 
                                    type="text" 
                                    value={structureFormColor} 
                                    onChange={(e) => setStructureFormColor(e.target.value)}
                                    placeholder="e.g. from-rose-500 to-red-650" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1 font-mono">BADGE COLOR (TAILWIND CLASSES)</label>
                                  <input 
                                    type="text" 
                                    value={structureFormBadgeColor} 
                                    onChange={(e) => setStructureFormBadgeColor(e.target.value)}
                                    placeholder="e.g. bg-rose-500/10 text-rose-450 border-rose-500/20" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none text-xs"
                                  />
                                </div>
                              </div>
                            )}

                            <div className="flex gap-2.5 pt-1">
                              <button 
                                onClick={handleSaveStructure}
                                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all uppercase"
                              >
                                {editStructureId ? "SIMPAN PERUBAHAN" : "PUBLIKASIKAN KE STRUKTUR"}
                              </button>
                              {editStructureId && (
                                <button 
                                  onClick={() => {
                                    setEditStructureId("");
                                    setStructureFormName("");
                                    setStructureFormAvatar("");
                                    setStructureFormRole("");
                                    setStructureFormTitle("");
                                    setStructureFormDesc("");
                                    setStructureFormColor("from-slate-500 to-slate-600");
                                    setStructureFormBadgeColor("bg-slate-500/10 text-slate-400 border-slate-500/20");
                                  }}
                                  className="px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer text-xs font-mono font-bold"
                                >
                                  BATAL
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* LIST: Kelola Struktur Organisasi */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-7 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-slate-455 text-base">📋</span>
                              <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">DAFTAR STRUKTUR ORGANISASI ({structures.length})</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Klik tombol pensil untuk mengedit detail pengurus sekte, atau tong sampah untuk menghapus pengurus dari sistem.</p>

                            <div className="max-h-[420px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1">
                              {structures.map(member => (
                                <div key={member.id} className="flex justify-between items-center bg-black/40 p-2.5 pl-3 pr-2.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors gap-3">
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-8 h-8 rounded-full bg-slate-950 border border-rose-500/20 flex-shrink-0 flex items-center justify-center text-xs font-bold text-rose-450 overflow-hidden font-mono">
                                      {(member.avatar || "").startsWith("http") || (member.avatar || "").startsWith("data:") ? (
                                        <img src={member.avatar} alt="" className="w-full h-full object-cover animate-fade-in" />
                                      ) : (
                                        member.avatar || "SS"
                                      )}
                                    </div>
                                    <div className="truncate min-w-0">
                                      <p className="text-slate-200 font-bold truncate text-xs">{member.name}</p>
                                      <p className="text-[9px] text-rose-350 font-mono truncate">{member.title} ({member.role})</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <button 
                                      onClick={() => {
                                        setEditStructureId(member.id);
                                        setStructureFormName(member.name);
                                        setStructureFormAvatar(member.avatar);
                                        setStructureFormRole(member.role);
                                        setStructureFormTitle(member.title);
                                        setStructureFormDesc(member.desc || "");
                                        setStructureFormColor(member.color || "");
                                        setStructureFormBadgeColor(member.badgeColor || "");
                                      }} 
                                      className="text-amber-400 hover:text-amber-300 p-1.5 hover:bg-amber-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px]"
                                      title="Edit Pengurus"
                                    >
                                      ✏️
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => setPendingDelete({
                                        category: "Anggota Struktur",
                                        label: member.name,
                                        onConfirm: () => handleDeleteStructureItem(member.id)
                                      })} 
                                      className="text-red-400 hover:text-red-350 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px]"
                                      title="Hapus Pengurus"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* SECTION 2: KELOLA MEMBER LEGENDA AGUNG */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-rose-955/20 pt-8">
                        {/* FORM: Tambah / Edit Legenda */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-12 xl:col-span-5">
                          <div className="flex items-center gap-2 mb-4">
                            <span className="text-rose-400 text-base">⭐</span>
                            <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
                              {editLegendaryId ? "EDIT LEGENDA AGUNG" : "TAMBAH LEGENDA AGUNG"}
                            </h3>
                          </div>

                          <div className="space-y-3.5 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA LEGENDA</label>
                                <input 
                                  type="text" 
                                  value={legendaryFormName} 
                                  onChange={(e) => setLegendaryFormName(e.target.value)}
                                  placeholder="e.g. Agung Fats" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">TIER / GELAR AGUNG</label>
                                <input 
                                  type="text" 
                                  value={legendaryFormTier} 
                                  onChange={(e) => setLegendaryFormTier(e.target.value)}
                                  placeholder="e.g. PENYIDIK ULUNG" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">SEJAK (JOIN DATE)</label>
                                <input 
                                  type="text" 
                                  value={legendaryFormSince} 
                                  onChange={(e) => setLegendaryFormSince(e.target.value)}
                                  placeholder="e.g. April 2024" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">RANK / JABATAN MISTIS</label>
                                <input 
                                  type="text" 
                                  value={legendaryFormRank} 
                                  onChange={(e) => setLegendaryFormRank(e.target.value)}
                                  placeholder="e.g. Konsultan Spiritual" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">FOTO / INISIAL AVATAR (UPLOAD, URL, ATAU 2 HURUF)</label>
                              <div className="space-y-2.5">
                                <div className="relative group flex flex-col items-center justify-center border border-dashed border-slate-800 hover:border-rose-500/50 bg-slate-950/60 rounded-xl p-3.5 transition-all text-center">
                                  <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!file) return;
                                      try {
                                        const compressed = await compressImageToDataUrl(file);
                                        setLegendaryFormAvatar(compressed);
                                        triggerNotification("Foto legenda siap disimpan!", "success");
                                      } catch (err: any) {
                                        triggerNotification(err?.message || "Gagal memproses foto.", "error");
                                      }
                                    }}
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                  />
                                  <span className="text-lg">📸</span>
                                  <span className="text-[11px] font-medium text-rose-300 mt-1">
                                    {isImageAvatar(legendaryFormAvatar) ? "Ganti Foto Legenda" : "Upload Foto Legenda"}
                                  </span>
                                  <span className="text-[9px] text-slate-500">PNG, JPG, WEBP (Kompresi Otomatis)</span>
                                </div>

                                <input 
                                  type="text" 
                                  value={legendaryFormAvatar.startsWith("data:") ? "" : legendaryFormAvatar} 
                                  onChange={(e) => setLegendaryFormAvatar(e.target.value)}
                                  placeholder={legendaryFormAvatar.startsWith("data:") ? "Foto lokal terpasang — tempel URL atau ketik inisial untuk ganti" : "Atau tempel link URL foto / ketik 2 huruf inisial (e.g. AF)..."} 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />

                                {legendaryFormAvatar && (
                                  <div className="flex items-center gap-3 bg-rose-500/5 p-2.5 rounded-xl border border-rose-500/15">
                                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${legendaryFormColor || "from-rose-500 to-red-600"} border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center font-bold font-mono text-white text-xs`}>
                                      {isImageAvatar(legendaryFormAvatar) ? (
                                        <img src={legendaryFormAvatar} alt="Pratinjau Legenda" className="w-full h-full object-cover" />
                                      ) : (
                                        legendaryFormAvatar
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[11px] font-bold text-slate-200 truncate">
                                        {legendaryFormName || "Pratinjau Avatar Legenda"}
                                      </p>
                                      <p className="text-[9px] text-rose-300 font-mono">
                                        {legendaryFormAvatar.startsWith("data:") ? "Foto Lokal (Terkompresi)" : isImageAvatar(legendaryFormAvatar) ? "Link URL Foto" : "Inisial Teks"}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setLegendaryFormAvatar("")}
                                      className="text-slate-400 hover:text-rose-400 text-[10px] font-mono font-bold cursor-pointer px-2 py-1"
                                    >
                                      Reset
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">KATA MUTIARA / TAGLINE</label>
                              <input 
                                type="text" 
                                value={legendaryFormTagline} 
                                onChange={(e) => setLegendaryFormTagline(e.target.value)}
                                placeholder="e.g. Tumbuh dalam keheningan, kuat dalam kebersamaan..." 
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1 font-mono">PILIH TEMA MENYALA & GRADASI</label>
                              <select 
                                value={
                                  COLOR_PRESETS_LEGENDARY.find(
                                    p => p.color === legendaryFormColor && p.glowColor === legendaryFormGlowColor
                                  )?.id || (legendaryFormColor || legendaryFormGlowColor ? "custom" : "slate")
                                }
                                onChange={(e) => {
                                  const selectedVal = e.target.value;
                                  if (selectedVal === "custom") {
                                    // keep values or let user edit
                                  } else {
                                    const preset = COLOR_PRESETS_LEGENDARY.find(p => p.id === selectedVal);
                                    if (preset) {
                                      setLegendaryFormColor(preset.color);
                                      setLegendaryFormGlowColor(preset.glowColor);
                                    }
                                  }
                                }}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans"
                              >
                                {COLOR_PRESETS_LEGENDARY.map(p => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                                <option value="custom">Kustom (Ketik Kode Kelas Tailwind)</option>
                              </select>

                              {/* VISUAL COLOR PREVIEW CHIPS */}
                              <div className="mt-2.5 bg-slate-950/60 p-2.5 rounded-xl border border-slate-900/85">
                                <span className="block text-[9px] text-slate-500 mb-2 font-mono uppercase tracking-wider">PREVIEW MATRIKS WARNA & KLIK CEPAT:</span>
                                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                  {COLOR_PRESETS_LEGENDARY.map(p => {
                                    const isSelected = legendaryFormColor === p.color && legendaryFormGlowColor === p.glowColor;
                                    return (
                                      <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => {
                                          setLegendaryFormColor(p.color);
                                          setLegendaryFormGlowColor(p.glowColor);
                                        }}
                                        className={`group relative p-2 rounded-xl bg-slate-900/60 border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                                          isSelected ? 'border-rose-500/80 bg-rose-950/20' : 'border-slate-800/80 hover:border-slate-700'
                                        }`}
                                      >
                                        {/* Color circle preview with actual gradient and box-shadow glow */}
                                        <div 
                                          className={`w-6 h-6 rounded-full bg-gradient-to-br ${p.color} transition-transform duration-300 group-hover:scale-110 flex-shrink-0`}
                                          style={{ boxShadow: `0 0 10px ${p.glowColor}` }}
                                        />
                                        <span className="text-[8px] font-sans text-slate-300 group-hover:text-white line-clamp-1 text-center scale-90">
                                          {p.name.split(" ")[0]}
                                        </span>
                                        {isSelected && (
                                          <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 border border-black shadow" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Custom option swatch if custom values are being edited */}
                                {(!COLOR_PRESETS_LEGENDARY.some(p => p.color === legendaryFormColor && p.glowColor === legendaryFormGlowColor) && (legendaryFormColor || legendaryFormGlowColor)) && (
                                  <div className="group relative p-2 rounded-xl bg-slate-900/80 border text-center transition-all flex flex-col items-center justify-center gap-1.5 border-rose-500/85 bg-rose-950/15 col-span-3 sm:col-span-6 mt-2">
                                    <div className="flex items-center gap-2">
                                      <div 
                                        className={`w-5 h-5 rounded-full bg-gradient-to-br ${(legendaryFormColor || "").includes("from-") ? legendaryFormColor : "from-slate-500 to-slate-700"} transition-transform flex-shrink-0`}
                                        style={{ boxShadow: `0 0 12px ${legendaryFormGlowColor || 'rgba(255,255,255,0.2)'}` }}
                                      />
                                      <span className="text-[10px] font-semibold font-mono text-rose-300 uppercase">TEMA KUSTOM AKTIF (PREVIEW DI ATAS)</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Show custom inputs ONLY if "custom" is selected in the select */}
                            {(!COLOR_PRESETS_LEGENDARY.some(p => p.color === legendaryFormColor && p.glowColor === legendaryFormGlowColor) && (legendaryFormColor || legendaryFormGlowColor)) && (
                              <div className="grid grid-cols-2 gap-3 mt-3">
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1 font-mono">FADE GRADIENT COLOR CLASSES</label>
                                  <input 
                                    type="text" 
                                    value={legendaryFormColor} 
                                    onChange={(e) => setLegendaryFormColor(e.target.value)}
                                    placeholder="e.g. from-emerald-400 to-teal-500" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1 font-mono">GLOW COLOR (CSS SHADOW VALUE)</label>
                                  <input 
                                    type="text" 
                                    value={legendaryFormGlowColor} 
                                    onChange={(e) => setLegendaryFormGlowColor(e.target.value)}
                                    placeholder="e.g. rgba(16, 185, 129, 0.4)" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none text-xs"
                                  />
                                </div>
                              </div>
                            )}

                            <div className="flex gap-2.5 pt-1">
                              <button 
                                onClick={handleSaveLegendaryMember}
                                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all uppercase"
                              >
                                {editLegendaryId ? "SIMPAN PERUBAHAN LEGENDA" : "ABADIKAN DI KUIL LEGENDA"}
                              </button>
                              {editLegendaryId && (
                                <button 
                                  onClick={() => {
                                    setEditLegendaryId("");
                                    setLegendaryFormName("");
                                    setLegendaryFormAvatar("");
                                    setLegendaryFormTier("");
                                    setLegendaryFormTagline("");
                                    setLegendaryFormSince("");
                                    setLegendaryFormRank("");
                                    setLegendaryFormColor("from-rose-500 to-red-600");
                                    setLegendaryFormGlowColor("rgba(244, 63, 94, 0.4)");
                                  }}
                                  className="px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer text-xs font-mono font-bold"
                                >
                                  BATAL
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* LIST: Kelola Legenda Agung */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-12 xl:col-span-7 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-slate-455 text-base">👑</span>
                              <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">DAFTAR LEGENDA AGUNG ({legendaries.length})</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Klik tombol pensil untuk mengedit detail atau status legenda agung di kuil sekte.</p>

                            <div className="max-h-[420px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1 font-mono">
                              {legendaries.map(member => (
                                <div key={member.id} className="flex justify-between items-center bg-black/40 p-2.5 pl-3 pr-2.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors gap-3">
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-8 h-8 rounded-full bg-slate-950 border border-amber-500/20 flex-shrink-0 flex items-center justify-center text-xs font-bold text-amber-450 overflow-hidden">
                                      {(member.avatar || "").startsWith("http") || (member.avatar || "").startsWith("data:") ? (
                                        <img src={member.avatar} alt="" className="w-full h-full object-cover animate-fade-in" />
                                      ) : (
                                        member.avatar || "LG"
                                      )}
                                    </div>
                                    <div className="truncate min-w-0">
                                      <p className="text-slate-200 font-bold truncate text-xs font-sans">{member.name}</p>
                                      <p className="text-[9px] text-amber-350 font-mono truncate">{member.tier} ({member.rank})</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <button 
                                      onClick={() => {
                                        setEditLegendaryId(member.id);
                                        setLegendaryFormName(member.name);
                                        setLegendaryFormAvatar(member.avatar);
                                        setLegendaryFormTier(member.tier);
                                        setLegendaryFormTagline(member.tagline || "");
                                        setLegendaryFormSince(member.since || "");
                                        setLegendaryFormRank(member.rank || "");
                                        setLegendaryFormColor(member.color || "");
                                        setLegendaryFormGlowColor(member.glowColor || "");
                                      }} 
                                      className="text-amber-400 hover:text-amber-300 p-1.5 hover:bg-amber-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px]"
                                      title="Edit Legenda"
                                    >
                                      ✏️
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => setPendingDelete({
                                        category: "Legenda Agung",
                                        label: member.name,
                                        onConfirm: () => handleDeleteLegendaryItem(member.id)
                                      })} 
                                      className="text-red-400 hover:text-red-350 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px]"
                                      title="Hapus Legenda"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "donatur-setia" && (
                    <motion.div
                      key="tab-donatur-setia"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6 text-left"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* FORM: Tambah / Edit Donatur */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-4">
                              <span className="text-rose-400 text-base">🎖️</span>
                              <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest text-glow-rose">
                                {editDonatorId ? "EDIT DATA DONATUR" : "TAMBAH DONATUR SETIA"}
                              </h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                              Sematkan data donatur setia sekte untuk diabadikan di leaderboard kuil donasi.
                            </p>
                            
                            <div className="space-y-3.5 text-xs">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA DONATUR</label>
                                <input 
                                  type="text" 
                                  value={donatorFormName} 
                                  onChange={(e) => setDonatorFormName(e.target.value)}
                                  placeholder="e.g. Mas Sugi" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1 font-mono">JUMLAH DONASI (RP)</label>
                                  <input 
                                    type="number" 
                                    value={donatorFormAmount} 
                                    onChange={(e) => setDonatorFormAmount(e.target.value)}
                                    placeholder="e.g. 150000" 
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-400 mb-1 font-mono">TANGGAL DONASI</label>
                                  <input 
                                    type="date" 
                                    value={donatorFormDate} 
                                    onChange={(e) => setDonatorFormDate(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none col-span-1"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">PESAN DUKUNGAN (OPSIONAL)</label>
                                <input 
                                  type="text" 
                                  value={donatorFormMessage} 
                                  onChange={(e) => setDonatorFormMessage(e.target.value)}
                                  placeholder="e.g. Sukses selalu sekte Slai Olai!" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 mt-6">
                            <button 
                              onClick={handleSaveDonator}
                              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all uppercase"
                            >
                              {editDonatorId ? "UPGRADE DATA DONATUR" : "ABDIKAN SEBAGAI DONATUR"}
                            </button>
                            {editDonatorId && (
                              <button 
                                onClick={() => {
                                  setEditDonatorId("");
                                  setDonatorFormName("");
                                  setDonatorFormAmount("");
                                  setDonatorFormMessage("");
                                  setDonatorFormDate("");
                                }}
                                className="px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer text-xs font-mono font-bold"
                              >
                                BATAL
                              </button>
                            )}
                          </div>
                        </div>

                        {/* LIST: Kelola Donatur Setia */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-7 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-slate-455 text-base">🏆</span>
                              <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">DAFTAR DONATUR SETIA ({donators.length})</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                              Klik tombol edit untuk mengubah detail dukungan, atau hapus apabila salah input. Diurutkan dari kontribusi terbesar secara dinamis.
                            </p>

                            <div className="max-h-[380px] overflow-y-auto space-y-2.5 scrollbar-width-thin pr-1">
                              {donators.map((d, index) => (
                                <div key={d.id} className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors gap-3">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs font-extrabold text-rose-455">#{index + 1}</span>
                                      <p className="text-slate-200 font-bold truncate text-xs">{d.name}</p>
                                    </div>
                                    <p className="text-[10px] text-emerald-400 font-mono mt-0.5">{formatRupiah(d.amount)} — <span className="text-slate-500">{d.date || "Tanpa Tanggal"}</span></p>
                                    {d.message && <p className="text-[9px] text-slate-450 italic truncate mt-0.5">"{d.message}"</p>}
                                  </div>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <button 
                                      type="button"
                                      onClick={() => handleEditDonator(d)} 
                                      className="text-amber-400 hover:text-amber-305 p-1.5 hover:bg-amber-500/10 rounded-md cursor-pointer transition-colors"
                                      title="Edit Donatur"
                                    >
                                      ✏️
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => setPendingDelete({
                                        category: "Data Donatur",
                                        label: d.name,
                                        onConfirm: () => handleDeleteDonatorConfirm(d.id)
                                      })} 
                                      className="text-red-400 hover:text-red-355 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors"
                                      title="Hapus Donatur"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "kebijakan" && (
                    <motion.div
                      key="tab-kebijakan"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6 text-left"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* FORM: Tambah / Edit Kebijakan */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-4">
                              <span className="text-rose-400 text-base">📚</span>
                              <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest text-glow-rose">
                                {editPolicyId ? "EDIT KEBIJAKAN & ATURAN" : "TAMBAH KEBIJAKAN BARU"}
                              </h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                              Sesuaikan ketentuan kebijakan sekte agar ditaati oleh para member.
                            </p>
                            
                            <div className="space-y-3.5 text-xs">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">NOMOR URUT / PREFIX KETENTUAN</label>
                                <input 
                                  type="text" 
                                  value={policyFormNumber} 
                                  onChange={(e) => setPolicyFormNumber(e.target.value)}
                                  placeholder="e.g. 01. atau Ketentuan Khusus" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none font-mono"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">JUDUL KETENTUAN</label>
                                <input 
                                  type="text" 
                                  value={policyFormTitle} 
                                  onChange={(e) => setPolicyFormTitle(e.target.value)}
                                  placeholder="e.g. KESETIAAN KEPADA AJARAN" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none uppercase"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">DESKRIPSI / ATURAN PENJELAS</label>
                                <textarea 
                                  value={policyFormContent} 
                                  onChange={(e) => setPolicyFormContent(e.target.value)}
                                  placeholder="Ketik detail aturan secara lengkap..." 
                                  rows={5}
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 mt-6">
                            <button 
                              onClick={handleSavePolicy}
                              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all uppercase"
                            >
                              {editPolicyId ? "PERBARUI ATURAN" : "TERBITKAN ATURAN SEKTE"}
                            </button>
                            {editPolicyId && (
                              <button 
                                onClick={() => {
                                  setEditPolicyId("");
                                  setPolicyFormNumber("");
                                  setPolicyFormTitle("");
                                  setPolicyFormContent("");
                                }}
                                className="px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer text-xs font-mono font-bold"
                              >
                                BATAL
                              </button>
                            )}
                          </div>
                        </div>

                        {/* LIST: Kelola Ketentuan Portal */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-7 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-slate-455 text-base">📜</span>
                              <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">DAFTAR KEBIJAKAN MEMBER ({policies.length})</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                              Aturan yang terdaftar di bawah akan muncul secara live di portal anggota portal SSO.
                            </p>

                            <div className="max-h-[380px] overflow-y-auto space-y-2.5 scrollbar-width-thin pr-1">
                              {policies.map((p) => (
                                <div key={p.id} className="bg-black/40 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                                  <div className="flex justify-between items-start gap-2">
                                    <div className="min-w-0 flex-1">
                                      <h4 className="font-bold text-white font-mono text-xs flex items-center gap-1.5">
                                        <span className="text-rose-400 font-mono">{p.number}</span> {p.title}
                                      </h4>
                                      <p className="text-[11px] text-slate-400 leading-relaxed mt-1 font-sans">{p.content}</p>
                                    </div>
                                    <div className="flex items-center gap-1 flex-shrink-0">
                                      <button 
                                        type="button"
                                        onClick={() => handleEditPolicy(p)} 
                                        className="text-amber-400 hover:text-amber-305 p-1.5 hover:bg-amber-500/10 rounded-md cursor-pointer transition-colors"
                                        title="Edit Aturan"
                                      >
                                        ✏️
                                      </button>
                                      <button 
                                        type="button"
                                        onClick={() => setPendingDelete({
                                          category: "Aturan Sekte",
                                          label: `${p.number} ${p.title}`,
                                          onConfirm: () => handleDeletePolicyConfirm(p.id)
                                        })} 
                                        className="text-red-400 hover:text-red-350 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors"
                                        title="Hapus Aturan"
                                      >
                                        🗑️
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeAdminTab === "tautan-resmi" && (
                    <motion.div
                      key="tab-tautan-resmi"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6 text-left"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* FORM: Tambah / Edit Tautan */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-12 xl:col-span-5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-4">
                              <span className="text-rose-400 text-base">🔗</span>
                              <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest text-glow-rose">
                                {editOfficialLinkId ? "EDIT DIREKTORI TAUTAN" : "TAMBAH TAUTAN BARU"}
                              </h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                              Ubah atau tambahkan tautan direktori yang diakses oleh anggota dan pengunjung sekte secara publik.
                            </p>
                            
                            <div className="space-y-3.5 text-xs">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">BADGE SINGKAT (MAKS 4 HURUF)</label>
                                <input 
                                  type="text" 
                                  value={officialLinkFormBadge} 
                                  onChange={(e) => setOfficialLinkFormBadge(e.target.value)}
                                  placeholder="e.g. WA, GD, WEB, YT" 
                                  maxLength={4}
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none font-mono uppercase"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA / JUDUL DIRECTORY</label>
                                <input 
                                  type="text" 
                                  value={officialLinkFormTitle} 
                                  onChange={(e) => setOfficialLinkFormTitle(e.target.value)}
                                  placeholder="e.g. Saluran WhatsApp Resmi SSO" 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">URL DIRECTORY</label>
                                <input 
                                  type="text" 
                                  value={officialLinkFormUrl} 
                                  onChange={(e) => setOfficialLinkFormUrl(e.target.value)}
                                  placeholder="e.g. https://whatsapp.com/channel/..." 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none font-mono"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1 font-mono">DESKRIPSI SINGKAT</label>
                                <input 
                                  type="text" 
                                  value={officialLinkFormDesc} 
                                  onChange={(e) => setOfficialLinkFormDesc(e.target.value)}
                                  placeholder="e.g. Media siaran berita maklumat ajaran Fats." 
                                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 mt-6">
                            <button 
                              onClick={handleSaveOfficialLink}
                              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all uppercase"
                            >
                              {editOfficialLinkId ? "SIMPAN PERUBAHAN TAUTAN" : "TERBITKAN TAUTAN DIREKTORI"}
                            </button>
                            {editOfficialLinkId && (
                              <button 
                                onClick={() => {
                                  setEditOfficialLinkId("");
                                  setOfficialLinkFormTitle("");
                                  setOfficialLinkFormUrl("");
                                  setOfficialLinkFormDesc("");
                                  setOfficialLinkFormBadge("WA");
                                }}
                                className="px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer text-xs font-mono font-bold"
                              >
                                BATAL
                              </button>
                            )}
                          </div>
                        </div>

                        {/* LIST: Kelola Tautan Portal */}
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-12 xl:col-span-7 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-slate-455 text-base">🔗</span>
                              <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">DIREKTORI TAUTAN RESMI ({officialLinks.length})</h3>
                            </div>
                            <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                              Kumpulan tautan rujukan resmi sekte yang dipublikasikan secara live di halaman direktori utama.
                            </p>

                            <div className="max-h-[380px] overflow-y-auto space-y-2.5 scrollbar-width-thin pr-1">
                              {officialLinks.length === 0 ? (
                                <p className="text-[11px] text-slate-500 font-mono italic text-center py-4">Belum ada tautan rujukan yang terdaftar.</p>
                              ) : (
                                officialLinks.map((l) => (
                                  <div key={l.id} className="bg-black/40 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors animate-fade-in">
                                    <div className="flex justify-between items-start gap-2">
                                      <div className="min-w-0 flex-1 text-left">
                                        <h4 className="font-bold text-white font-mono text-xs flex items-center gap-1.5 leading-relaxed">
                                          <span className="bg-rose-500/10 text-rose-400 px-1.5 py-0.5 rounded text-[9px] uppercase font-mono tracking-wider border border-rose-500/20">{l.badge || "URL"}</span> {l.title}
                                        </h4>
                                        <p className="text-[10px] text-indigo-400 mt-1 truncate font-mono">{l.url}</p>
                                        <p className="text-[11px] text-slate-400 leading-relaxed mt-1 font-sans">{l.desc}</p>
                                      </div>
                                      <div className="flex items-center gap-1 flex-shrink-0">
                                        <button 
                                          type="button"
                                          onClick={() => handleEditOfficialLink(l)} 
                                          className="text-amber-400 hover:text-amber-305 p-1.5 hover:bg-amber-500/10 rounded-md cursor-pointer transition-colors"
                                          title="Edit Tautan"
                                        >
                                          ✏️
                                        </button>
                                        <button 
                                          type="button"
                                          onClick={() => setPendingDelete({
                                            category: "Tautan Resmi",
                                            label: l.title,
                                            onConfirm: () => handleDeleteOfficialLinkConfirm(l.id)
                                          })} 
                                          className="text-red-400 hover:text-red-350 p-1.5 hover:bg-rose-500/10 rounded-md cursor-pointer transition-colors"
                                          title="Hapus Tautan"
                                        >
                                          🗑️
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                <div className="mt-8 text-center border-t border-rose-950/20 pt-5">
                  <button 
                    onClick={() => setScreen("hub")}
                    className="px-6 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl hover:text-white hover:border-slate-700 hover:bg-slate-850 transition-all cursor-pointer text-xs font-mono font-bold"
                  >
                    Selesai & Keluar Sesi Admin
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCREEN 9: INTRUDER RICKROLL SECURITY TRAP */}
          {screen === "rickroll" && (
            <motion.div
              key="rickroll"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-2xl"
            >
              <div className="glass-panel p-6 sm:p-8 rounded-[2rem] border border-rose-500/35 text-center shadow-2xl space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-950/60 border border-rose-500/30 text-rose-300 font-mono text-[10px] font-bold tracking-widest uppercase">
                  <Lock className="w-3.5 h-3.5" /> PROTOKOL KEAMANAN ATMIN
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold font-mono text-white mb-2">
                    Eits, Mau Ngapain Tanpa Izin? 🕺
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
                    Ketahuan mencoba masuk halaman atmin tanpa memasukkan kode otentikasi &amp; tanpa login email Admin/Owner. Nikmati lagu penyambutan resmi sekte terlebih dahulu!
                  </p>
                </div>

                <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-rose-500/30 bg-black shadow-lg">
                  <iframe
                    className="absolute inset-0 w-full h-full"
                    src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1"
                    title="Protokol Keamanan Sekte"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setScreen(currentUser ? "hub" : "welcome")}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs font-bold cursor-pointer transition-all"
                  >
                    ← Kembali ke {currentUser ? "Hub Utama" : "Layar Login"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("welcome")}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-black font-mono text-xs font-bold cursor-pointer transition-all"
                  >
                    Login Email Admin
                  </button>
                  <a
                    href="https://youtu.be/dQw4w9WgXcQ?si=eN3SpcDjAGDE9B9g"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-mono text-xs transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka YouTube
                  </a>
                </div>
              </div>
            </motion.div>
          )}

      </div>

      {/* ── MODAL A: PASSWORD SECURITY POP-UP ── */}
      {showPasscodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <motion.div 
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative glass-panel rounded-3xl p-6 md:p-8 border border-rose-500/30 w-full max-w-sm text-center shadow-lg"
          >
            <div className="w-12 h-12 rounded-xl bg-rose-950/40 border border-rose-700/30 flex justify-center items-center text-rose-400 mx-auto mb-4">
              <Lock className="w-5 h-5 animate-bounce" />
            </div>
            <span className="text-[10px] font-mono text-rose-400 tracking-[0.2em] font-bold block mb-1">ADMINISTRATIVE SECURITY LOCK</span>
            <h3 className="text-lg font-bold text-white mb-2 font-mono">KODE OTENTIKASI</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-6">
              Masukkan password rahasianya
            </p>

            <div className="input-wrapper">
              <input 
                type="password"
                placeholder="••••••••"
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  setPasscodeError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmitPasscode();
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-center font-mono placeholder:text-slate-700 outline-none"
                autoFocus
              />
            </div>

            {passcodeError && (
              <div className="flex items-center justify-center gap-1.5 p-2 bg-rose-950/50 border border-rose-800/30 text-rose-400 rounded-lg text-xs font-mono mb-4 animate-shake">
                <AlertCircle className="w-3.5 h-3.5" /> Kode salah! Percobaan paksa lagi akan dialihkan.
              </div>
            )}

            <div className="space-y-2">
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowPasscodeModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-800 hover:bg-slate-900 cursor-pointer text-xs font-mono text-slate-400"
                >
                  BATAL
                </button>
                <button 
                  onClick={handleSubmitPasscode}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 cursor-pointer text-xs font-mono text-black font-bold"
                >
                  VERIFIKASI
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPasscodeModal(false);
                  setPasscodeError(false);
                  setWrongPasscodeCount(0);
                  setScreen("rickroll");
                }}
                className="w-full py-1.5 rounded-xl text-[10px] font-mono text-slate-500 hover:text-rose-300 transition-colors cursor-pointer"
              >
                Paksa buka halaman atmin tanpa kode →
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ── MODAL B: MANUAL GUEST REGISTER FLOW ── */}
      {showGuestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <motion.div 
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative glass-panel rounded-3xl p-6 border border-purple-500/30 w-full max-w-sm text-center"
          >
            <div className="w-12 h-12 rounded-xl bg-purple-950/40 border border-purple-700/30 flex justify-center items-center text-purple-400 mx-auto mb-4">
              <User className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2 font-mono">MASUK SECARA INSTAN</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-6">
              Tuliskan nama Anda untuk didaftarkan sebagai guest member SSO dalam sesi browser ini.
            </p>

            <form onSubmit={handleGuestSignIn} className="space-y-4 text-left">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1 font-mono">NICKNAME MEMBER</label>
                <input 
                  type="text"
                  required
                  placeholder="Contoh: Ksatria Jamur"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white placeholder:text-slate-600 outline-none font-mono"
                />
              </div>

              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => setShowGuestModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-800 hover:bg-slate-900 cursor-pointer text-xs font-mono text-slate-400"
                >
                  BATAL
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 cursor-pointer text-xs font-mono text-black font-bold"
                >
                  MASUK PORTAL
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ── MODAL C: PREFERENCES / MOBILE SETTINGS ── */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <motion.div 
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative glass-panel rounded-3xl p-6 border border-cyan-500/30 w-full max-w-sm text-center"
          >
            <div className="w-12 h-12 rounded-xl bg-cyan-950/40 border border-cyan-700/30 flex justify-center items-center text-cyan-400 mx-auto mb-4">
              <Smartphone className="w-5 h-5 animate-pulse" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1 font-mono">OPTIMASI TAMPILAN</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-6">
              Sesuaikan ukuran teks demi kenyamanan navigasi di browser mobile Anda.
            </p>

            <div className="space-y-4">
              <div className="flex justify-between items-center bg-black/40 p-3 rounded-lg border border-white/5 text-xs font-mono">
                <span>Skala Font Sekarang</span>
                <span className="text-cyan-400 font-bold">{Math.round(fontSizeMultiplier * 100)}%</span>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => setFontSizeMultiplier(prev => Math.max(prev - 0.1, 0.8))}
                  className="flex-1 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white rounded-xl text-xs font-mono font-bold cursor-pointer"
                >
                  - JAUHKAN (KECIL)
                </button>
                <button 
                  onClick={() => setFontSizeMultiplier(prev => Math.min(prev + 0.1, 1.4))}
                  className="flex-1 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white rounded-xl text-xs font-mono font-bold cursor-pointer"
                >
                  + DEKATKAN (BESAR)
                </button>
              </div>

              <button 
                onClick={() => setFontSizeMultiplier(1.0)}
                className="w-full py-1.5 border border-dashed border-slate-700 text-slate-400 hover:text-white rounded-lg text-[10px] font-mono cursor-pointer"
              >
                Kembalikan ke Ukuran Standar (100%)
              </button>
            </div>

            <button 
              onClick={() => setShowSettingsModal(false)}
              className="mt-6 w-full py-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold font-mono text-xs tracking-wider rounded-xl cursor-pointer"
            >
              Sembunyikan Menu
            </button>
          </motion.div>
        </div>
      )}

      {/* ── MODAL D: CHANGELOG HISTORIES ── */}
      {showChangelogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <motion.div 
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative glass-panel rounded-3xl p-6 md:p-8 border border-purple-500/30 w-full max-w-lg text-left flex flex-col max-h-[85vh]"
          >
            <button 
              onClick={() => setShowChangelogModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-red-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1 font-mono flex items-center gap-2">
              <Compass className="w-5 h-5 text-purple-400" /> RIWAYAT PEMBARUAN SISTEM
            </h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-3">
              Changelog historis dan jadwal pembaruan portal SSO.
            </p>

            <div className="mb-4 px-3 py-2 rounded-xl bg-indigo-950/30 border border-indigo-500/20 flex items-center justify-between text-[11px] font-mono">
              <span className="text-indigo-300 font-bold">Versi Aktif: {APP_VERSION}</span>
              <span className="text-slate-300">Update: {APP_UPDATED_AT}</span>
            </div>

            <div className="space-y-4 overflow-y-auto flex-grow pr-2 scrollbar-width-thin">
              {changelogs.map((log, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-white/5 bg-slate-900/30">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-white block">{log.version}</span>
                      {log.updatedAt && (
                        <span className="font-mono text-[10px] text-slate-400">Diperbarui: {log.updatedAt}</span>
                      )}
                    </div>
                    {log.status === "new" && (
                      <span className="text-[8px] bg-cyan-950 text-cyan-300 border border-cyan-800/40 px-1.5 py-0.5 rounded font-mono uppercase font-bold flex-shrink-0">LATEST</span>
                    )}
                  </div>
                  <ul className="text-xs text-slate-300 space-y-2 list-none pl-1">
                    {log.items.map((item, i) => (
                      <li key={i} className="relative pl-3">
                        <span className="absolute left-0 text-purple-400">•</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <button 
              onClick={() => setShowChangelogModal(false)}
              className="mt-6 w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold font-mono text-xs tracking-wider rounded-xl cursor-pointer text-center"
            >
              Tutup Catatan
            </button>
          </motion.div>
        </div>
      )}

      {/* ── MODAL E: KONFIRMASI HAPUS DATA DATABASE ── */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative glass-panel rounded-3xl p-6 border border-red-500/35 w-full max-w-sm text-center shadow-xl"
          >
            <div className="w-12 h-12 rounded-xl bg-red-950/50 border border-red-700/40 flex justify-center items-center text-red-400 mx-auto mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono text-red-400 tracking-[0.2em] font-bold block mb-1 uppercase">
              KONFIRMASI PENGHAPUSAN DATABASE
            </span>
            <h3 className="text-lg font-bold text-white mb-2 font-mono">
              Apakah Anda yakin?
            </h3>
            <p className="text-slate-300 text-xs leading-relaxed mb-5">
              Anda akan menghapus {pendingDelete.category}:{" "}
              <span className="font-bold text-rose-300">"{pendingDelete.label}"</span>{" "}
              secara permanen dari database global. Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={isConfirmDeleting}
                onClick={() => setPendingDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 cursor-pointer text-xs font-mono text-slate-300 font-bold disabled:opacity-50"
              >
                BATAL
              </button>
              <button
                type="button"
                disabled={isConfirmDeleting}
                onClick={async () => {
                  setIsConfirmDeleting(true);
                  try {
                    await pendingDelete.onConfirm();
                  } finally {
                    setIsConfirmDeleting(false);
                    setPendingDelete(null);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 cursor-pointer text-xs font-mono text-black font-bold disabled:opacity-50"
              >
                {isConfirmDeleting ? "MENGHAPUS..." : "YA, HAPUS"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ── FOOTER CREDIT ── */}
      <footer className="mt-auto pt-12 z-10 text-center text-[10px] font-mono text-slate-500 select-none flex flex-col items-center gap-1.5">
        <span>© 2026 SSOYA NETWORK</span>
        <button
          type="button"
          onClick={() => setShowChangelogModal(true)}
          className="text-indigo-400/80 hover:text-indigo-300 transition-colors cursor-pointer"
        >
          {APP_VERSION} · Update Terakhir: {APP_UPDATED_AT}
        </button>
      </footer>

    </div>
  );
}
