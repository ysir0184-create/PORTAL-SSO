import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  Shield,
  ArrowLeft,
  RefreshCw,
  Edit,
  Trash2,
  AlertCircle,
  Lock
} from "lucide-react";
import {
  addSong,
  deleteSong,
  updateSong,
  addEvent,
  deleteEvent,
  updateEvent,
  addProduct,
  deleteProduct,
  updateDonationConfig,
  fetchUsers,
  updateUserRoleAndTier,
  deleteUser,
  addStructure,
  updateStructure,
  deleteStructure,
  addLegendaryMember,
  updateLegendaryMember,
  deleteLegendaryMember,
  addDonator,
  updateDonator,
  deleteDonator,
  addSektePolicy,
  updateSektePolicy,
  deleteSektePolicy,
  addOfficialLink,
  updateOfficialLink,
  deleteOfficialLink,
  verifyAuthenticatedAdminSession
} from "../firebaseService";
import {
  Song,
  EventItem,
  ProductItem,
  DonationConfig,
  UserConfig,
  StructureMember,
  LegendaryMember,
  Donator,
  SektePolicy,
  OfficialLink
} from "../types";
import {
  formatRupiah,
  isImageAvatar,
  fileToBase64,
  compressImageToDataUrl
} from "../utils";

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

export interface AdminPanelProps {
  currentUser: UserConfig | null;
  isCloudOwnerActive: boolean;
  songs: Song[];
  events: EventItem[];
  products: ProductItem[];
  structures: StructureMember[];
  legendaries: LegendaryMember[];
  donators: Donator[];
  policies: SektePolicy[];
  officialLinks: OfficialLink[];
  donation: DonationConfig;
  onBackToHub: () => void;
  onUnauthorized: () => void;
  onReloadDatabase: () => Promise<void>;
  onCurrentUserUpdated: (role: "member" | "admin" | "owner", tier: string) => void;
  triggerNotification: (message: string, type?: "success" | "error" | "info") => void;
}

export default function AdminPanel({
  currentUser,
  isCloudOwnerActive,
  songs,
  events,
  products,
  structures,
  legendaries,
  donators,
  policies,
  officialLinks,
  donation,
  onBackToHub,
  onUnauthorized,
  onReloadDatabase,
  onCurrentUserUpdated,
  triggerNotification
}: AdminPanelProps) {
  const [serverChecked, setServerChecked] = useState(false);
  const [serverAllowed, setServerAllowed] = useState(false);
  const [serverIsOwner, setServerIsOwner] = useState(isCloudOwnerActive);
  const [allRegisteredUsers, setAllRegisteredUsers] = useState<UserConfig[]>([]);

  const [activeAdminTab, setActiveAdminTab] = useState<
    "donasi-users" | "music" | "acara" | "toko" | "struktur-member" | "donatur-setia" | "kebijakan" | "tautan-resmi"
  >("donasi-users");

  // --- Song states ---
  const [editSongId, setEditSongId] = useState<string | null>(null);
  const [newSongTitle, setNewSongTitle] = useState("");
  const [newSongArtist, setNewSongArtist] = useState("");
  const [newSongDesc, setNewSongDesc] = useState("");
  const [newSongAudioUrl, setNewSongAudioUrl] = useState("");
  const [newSongAudioFile, setNewSongAudioFile] = useState<File | null>(null);

  // --- Event states ---
  const [editEventId, setEditEventId] = useState<string | null>(null);
  const [newEventNama, setNewEventNama] = useState("");
  const [newEventLokasi, setNewEventLokasi] = useState("");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventTime, setNewEventTime] = useState("");
  const [newEventDeskripsi, setNewEventDeskripsi] = useState("");

  // --- Product states ---
  const [newProductNama, setNewProductNama] = useState("");
  const [newProductHarga, setNewProductHarga] = useState("");
  const [newProductIsCustomPrice, setNewProductIsCustomPrice] = useState(false);
  const [newProductDesc, setNewProductDesc] = useState("");
  const [newProductFotoUrl, setNewProductFotoUrl] = useState("");
  const [newProductFotoFile, setNewProductFotoFile] = useState<File | null>(null);
  const [productPreviewUrl, setProductPreviewUrl] = useState<string>("");

  // --- Donation states ---
  const [editDonationTitle, setEditDonationTitle] = useState(donation.targetName || "");
  const [editDonationGoal, setEditDonationGoal] = useState(String(donation.goal ?? 0));
  const [editDonationCollected, setEditDonationCollected] = useState(String(donation.collected ?? 0));
  const [editDonationPaymentLink, setEditDonationPaymentLink] = useState(donation.paymentLink || "");
  const [editDonationBenefitsText, setEditDonationBenefitsText] = useState(
    Array.isArray(donation.benefits) && donation.benefits.length > 0
      ? donation.benefits.join("\n")
      : ""
  );

  // --- Official links form states ---
  const [editOfficialLinkId, setEditOfficialLinkId] = useState("");
  const [officialLinkFormTitle, setOfficialLinkFormTitle] = useState("");
  const [officialLinkFormUrl, setOfficialLinkFormUrl] = useState("");
  const [officialLinkFormDesc, setOfficialLinkFormDesc] = useState("");
  const [officialLinkFormBadge, setOfficialLinkFormBadge] = useState("WA");

  // --- User manage states ---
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

  // --- Delete confirmations ---
  const [deletingUserUid, setDeletingUserUid] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    category: string;
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [isConfirmDeleting, setIsConfirmDeleting] = useState(false);

  // Sync donation inputs when prop updates
  useEffect(() => {
    setEditDonationTitle(donation.targetName || "");
    setEditDonationGoal(String(donation.goal ?? 0));
    setEditDonationCollected(String(donation.collected ?? 0));
    setEditDonationPaymentLink(
      donation.paymentLink || "https://link.dana.id/minta?full_url=https://qr.dana.id/v1/281012012024052469157819"
    );
    const safeBenefits = Array.isArray(donation.benefits) && donation.benefits.length > 0
      ? donation.benefits
      : [
          "Nickname Anda diabadikan selamanya di jajaran Donatur Utama.",
          "Free Slai Olai Strawberry jika dikirim langsung ke kos Atmin Fats.",
          "Hak Istimewa merequest lagu prioritas paling diutamakan.",
          "Mendapatkan pahala dan tabungan surga portal."
        ];
    setEditDonationBenefitsText(safeBenefits.join("\n"));
  }, [donation]);

  const loadRegisteredUsers = async () => {
    try {
      const users = await fetchUsers();
      setAllRegisteredUsers(Array.isArray(users) ? users : []);
    } catch {
      setAllRegisteredUsers([]);
    }
  };

  // Defense-in-depth server verification inside AdminPanel itself
  useEffect(() => {
    let active = true;
    (async () => {
      const session = await verifyAuthenticatedAdminSession();
      if (!active) return;
      if (!session.isAdmin) {
        setServerAllowed(false);
        setServerChecked(true);
        onUnauthorized();
        return;
      }
      setServerAllowed(true);
      setServerIsOwner(session.isOwner);
      setServerChecked(true);
      await loadRegisteredUsers();
    })();
    return () => {
      active = false;
    };
  }, [currentUser?.uid]);

  const refreshAll = async () => {
    await Promise.all([onReloadDatabase(), loadRegisteredUsers()]);
  };

  if (!serverChecked) {
    return (
      <div className="w-full max-w-4xl py-16 text-center">
        <div className="glass-panel p-8 rounded-[2rem] border border-rose-900/30 inline-flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono text-slate-300 uppercase tracking-widest">
            Memverifikasi Otoritas Admin/Owner di Server...
          </p>
        </div>
      </div>
    );
  }

  if (!serverAllowed) {
    return (
      <div className="w-full max-w-md py-16 text-center">
        <div className="glass-panel p-8 rounded-[2rem] border border-red-500/40 space-y-4">
          <Lock className="w-8 h-8 text-red-400 mx-auto" />
          <h2 className="text-base font-bold font-mono text-red-400">AKSES DITOLAK</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Halaman kontrol database hanya dapat diakses oleh akun Google yang terverifikasi sebagai Admin atau Owner di Firestore.
          </p>
          <button
            type="button"
            onClick={onBackToHub}
            className="px-5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white cursor-pointer"
          >
            Kembali ke Hub
          </button>
        </div>
      </div>
    );
  }

  const effectiveIsOwner = isCloudOwnerActive && serverIsOwner;

  // --- CRUD Handlers ---
  const handleSaveSong = async () => {
    if (!newSongTitle.trim() || !newSongArtist.trim()) {
      triggerNotification("Isi Judul dan Artis terlebih dahulu!", "error");
      return;
    }

    let finalAudio = newSongAudioUrl.trim() || "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
    if (newSongAudioFile) {
      try {
        finalAudio = await fileToBase64(newSongAudioFile);
      } catch {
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
        await updateSong(editSongId, {
          title: newSongTitle.trim(),
          artist: newSongArtist.trim(),
          desc: newSongDesc.trim() || "Koleksi musik pilihan member.",
          audio: finalAudio
        });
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
      await onReloadDatabase();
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
      await onReloadDatabase();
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
        await updateEvent(editEventId, {
          nama: newEventNama.trim(),
          lokasi: newEventLokasi.trim(),
          date: newEventDate,
          time: newEventTime,
          deskripsi: newEventDeskripsi.trim()
        });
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
      await onReloadDatabase();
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
      await onReloadDatabase();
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
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan produk ke Firestore.", "error");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProduct(id);
      triggerNotification("Katalog produk dihapus dari cloud database.", "info");
      await onReloadDatabase();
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
        paymentLink: effectiveIsOwner
          ? editDonationPaymentLink.trim()
          : (donation.paymentLink || ""),
        benefits: benefitsArr
      };

      await updateDonationConfig(config);
      triggerNotification("Pusat keuangan donasi berhasil diperbarui di Firestore!", "success");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan perubahan finansial.", "error");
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

    if (!effectiveIsOwner && usr.role !== "member") {
      triggerNotification("Hanya OWNER yang dapat menghapus akun Admin atau Owner!", "error");
      setDeletingUserUid(null);
      return;
    }

    try {
      await deleteUser(userManageId);
      triggerNotification(`Member "${usr.displayName}" berhasil dihapus dari database sekte!`, "success");
      setUserManageId("");
      setDeletingUserUid(null);
      await refreshAll();
    } catch (err: any) {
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
      finalRole = targetUser.role;
    }

    if (!effectiveIsOwner && ((targetUser && targetUser.role !== "member") || finalRole !== "member")) {
      triggerNotification("Hanya OWNER yang dapat mengelola atau mengangkat akun menjadi Admin/Owner!", "error");
      return;
    }

    try {
      await updateUserRoleAndTier(userManageId, finalRole, userManageTier);
      triggerNotification("Hak akses & gelar jabatan berhasil disimpan ke Firestore!", "success");
      if (currentUser && userManageId === currentUser.uid) {
        onCurrentUserUpdated(finalRole, userManageTier);
      }
      setUserManageId("");
      setUserManageTier("");
      await refreshAll();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal memperbarui hak akses member.", "error");
    }
  };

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
      setEditStructureId("");
      setStructureFormName("");
      setStructureFormAvatar("");
      setStructureFormRole("");
      setStructureFormTitle("");
      setStructureFormDesc("");
      setStructureFormColor("from-slate-500 to-slate-600");
      setStructureFormBadgeColor("bg-slate-500/10 text-slate-400 border-slate-500/20");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan struktur ke Firestore.", "error");
    }
  };

  const handleDeleteStructureItem = async (id: string) => {
    try {
      await deleteStructure(id);
      triggerNotification("Anggota struktur organisasi dihapus dari cloud database.", "info");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus anggota struktur.", "error");
    }
  };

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
      color: legendaryFormColor.trim() || "from-rose-500 to-red-600",
      glowColor: legendaryFormGlowColor.trim() || "rgba(244, 63, 94, 0.4)"
    };

    try {
      if (editLegendaryId) {
        await updateLegendaryMember(editLegendaryId, payload);
        triggerNotification("Legenda Agung diperbarui di cloud database.", "success");
      } else {
        await addLegendaryMember(payload);
        triggerNotification("Legenda Agung baru ditambahkan ke kuil global.", "success");
      }
      setEditLegendaryId("");
      setLegendaryFormName("");
      setLegendaryFormAvatar("");
      setLegendaryFormTier("");
      setLegendaryFormTagline("");
      setLegendaryFormSince("");
      setLegendaryFormRank("");
      setLegendaryFormColor("from-rose-500 to-red-600");
      setLegendaryFormGlowColor("rgba(244, 63, 94, 0.4)");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan legenda ke Firestore.", "error");
    }
  };

  const handleDeleteLegendaryItem = async (id: string) => {
    try {
      await deleteLegendaryMember(id);
      triggerNotification("Legenda Agung dihapus dari kuil global.", "info");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus legenda.", "error");
    }
  };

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
      date: donatorFormDate || new Date().toISOString().split("T")[0]
    };

    try {
      if (editDonatorId) {
        await updateDonator(editDonatorId, payload);
        triggerNotification("Donatur berhasil diperbarui di Firestore!", "success");
      } else {
        await addDonator(payload);
        triggerNotification("Donatur setia berhasil ditambahkan ke Firestore!", "success");
      }

      setEditDonatorId("");
      setDonatorFormName("");
      setDonatorFormAmount("");
      setDonatorFormMessage("");
      setDonatorFormDate("");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menyimpan data donatur.", "error");
    }
  };

  const handleEditDonator = (d: Donator) => {
    setEditDonatorId(d.id);
    setDonatorFormName(d.name);
    setDonatorFormAmount(d.amount.toString());
    setDonatorFormMessage(d.message || "");
    setDonatorFormDate(d.date || new Date().toISOString().split("T")[0]);
  };

  const handleDeleteDonatorConfirm = async (id: string) => {
    try {
      await deleteDonator(id);
      triggerNotification("Donatur berhasil dihapus dari Firestore.", "success");
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus donatur.", "error");
    }
  };

  const handleSavePolicy = async () => {
    if (!policyFormNumber.trim() || !policyFormTitle.trim() || !policyFormContent.trim()) {
      triggerNotification("Lengkapi nomor urut, judul, dan deskripsi kebijakan!", "error");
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

      setEditPolicyId("");
      setPolicyFormNumber("");
      setPolicyFormTitle("");
      setPolicyFormContent("");
      await onReloadDatabase();
    } catch (err: any) {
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
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus kebijakan.", "error");
    }
  };

  const handleSaveOfficialLink = async () => {
    if (!officialLinkFormTitle.trim() || !officialLinkFormUrl.trim() || !officialLinkFormDesc.trim()) {
      triggerNotification("Lengkapi judul, URL, dan deskripsi tautan!", "error");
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

      setEditOfficialLinkId("");
      setOfficialLinkFormTitle("");
      setOfficialLinkFormUrl("");
      setOfficialLinkFormDesc("");
      setOfficialLinkFormBadge("WA");
      await onReloadDatabase();
    } catch (err: any) {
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
      await onReloadDatabase();
    } catch (err: any) {
      triggerNotification(err?.message || "Gagal menghapus tautan.", "error");
    }
  };

  const staffUsers = allRegisteredUsers.filter(u => u.role === "owner" || u.role === "admin");

  return (
    <>
      <motion.div
        key="admin_panel"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl"
      >
        <button
          onClick={onBackToHub}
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
              onClick={refreshAll}
              className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-rose-400 cursor-pointer hover:bg-slate-800 hover:text-rose-300 transition-all flex items-center justify-center"
              title="Reload Database"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* CLOUD SYNC STATUS BANNER */}
          <div className={`mb-5 p-3.5 rounded-2xl border flex items-start gap-3 text-left ${effectiveIsOwner ? "bg-rose-950/25 border-rose-500/35" : "bg-emerald-950/30 border-emerald-500/30"}`}>
            <span className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 animate-pulse ${effectiveIsOwner ? "bg-rose-400" : "bg-emerald-400"}`} />
            <div className={`text-[11px] font-mono leading-relaxed ${effectiveIsOwner ? "text-rose-100" : "text-emerald-200"}`}>
              <span className={`font-bold block ${effectiveIsOwner ? "text-rose-300" : "text-emerald-300"}`}>
                {effectiveIsOwner
                  ? "MODE OWNER (AKSES PENUH) — TERVERIFIKASI SERVER"
                  : "MODE ADMIN (KONTEN, DONASI & MEMBER) — TERVERIFIKASI SERVER"}
              </span>
              {effectiveIsOwner
                ? `Login Google (${currentUser?.email}) aktif sebagai OWNER. Anda memegang kendali penuh atas konten, pengangkatan/pencabutan Admin & Owner, serta Link Pembayaran Donasi.`
                : `Login Google (${currentUser?.email}) aktif sebagai ADMIN. Anda dapat mengelola konten portal, progress donasi, dan member biasa. Pengangkatan Admin/Owner & ubah Link Pembayaran Donasi khusus untuk OWNER.`}
            </div>
          </div>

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
                          <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">DANA TERKUMPUL (RP)</label>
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
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-[10px] text-slate-400 font-mono">LINK DIRECT DONASI (GOPAY / DANA / QRIS)</label>
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 font-mono text-[8px] font-bold uppercase">
                            KHUSUS OWNER
                          </span>
                        </div>
                        <input
                          type="text"
                          value={editDonationPaymentLink}
                          disabled={!effectiveIsOwner}
                          onChange={(e) => setEditDonationPaymentLink(e.target.value)}
                          placeholder="e.g. https://link.dana.id/..."
                          className={`w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all text-xs ${!effectiveIsOwner ? "opacity-50 cursor-not-allowed" : ""}`}
                        />
                        {!effectiveIsOwner && (
                          <p className="text-[9px] text-amber-300 font-mono mt-1">
                            🔒 Link tujuan pembayaran donasi dikunci di server agar hanya dapat diubah oleh OWNER.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1.5 font-mono">DAFTAR KEUNTUNGAN DONATUR (SATU PER BARIS)</label>
                        <textarea
                          rows={4}
                          value={editDonationBenefitsText}
                          onChange={(e) => setEditDonationBenefitsText(e.target.value)}
                          placeholder="Nickname Anda diabadikan selamanya di jajaran Donatur Utama."
                          className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans transition-all text-[11px] leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleSaveDonationSystem}
                    className="w-full mt-6 py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all"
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
                        const isAdminBlockedOnTarget = !effectiveIsOwner && isTargetStaff;
                        const isRoleSelectDisabled = isDevUser || !effectiveIsOwner;
                        return (
                          <div className="space-y-3 p-3 bg-rose-500/5 rounded-xl border border-rose-500/10">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1">TINGKAT JABATAN</label>
                                <select
                                  value={userManageRole}
                                  onChange={(e) => setUserManageRole(e.target.value as any)}
                                  disabled={isRoleSelectDisabled}
                                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono ${isRoleSelectDisabled ? "opacity-50 cursor-not-allowed" : ""}`}
                                >
                                  <option value="member">MEMBER</option>
                                  {effectiveIsOwner && <option value="admin">ADMIN</option>}
                                  {effectiveIsOwner && <option value="owner">OWNER</option>}
                                  {!effectiveIsOwner && targetUsr?.role === "admin" && <option value="admin">ADMIN</option>}
                                  {!effectiveIsOwner && targetUsr?.role === "owner" && <option value="owner">OWNER</option>}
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
                                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-sans ${isAdminBlockedOnTarget ? "opacity-50 cursor-not-allowed" : ""}`}
                                />
                              </div>
                            </div>
                            {isDevUser && (
                              <div className="text-[10px] text-rose-400 font-mono mt-2 bg-rose-950/40 p-2.5 rounded-lg border border-rose-500/20 leading-relaxed">
                                ⚠️ Tingkat jabatan (role) dari <strong>Owner Agung Utama</strong> dilindungi sistem secara absolut.
                              </div>
                            )}
                            {!isDevUser && !effectiveIsOwner && (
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
                    const isAdminBlockedOnTarget = !effectiveIsOwner && isTargetStaff;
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
                                  ☠️ Apakah Anda yakin hapus member ini? Akses akan dicabut permanen!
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

              {/* Form 3: Audit Keamanan & Pengurus Terotorisasi (Owner Only) */}
              <div className="glass-panel p-5 rounded-2xl border border-white/5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-rose-400 text-base">🛡️</span>
                    <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">AUDIT KEAMANAN & DAFTAR STAF TEROTORISASI</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 font-mono text-[9px] font-bold uppercase">
                    KHUSUS OWNER
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                  Halaman admin kini dikunci penuh oleh Firebase Auth Google + verifikasi Firestore server (tanpa passcode browser yang bisa dibypass lewat F12). Hanya akun Google terverifikasi di bawah ini yang dapat membuka panel ini.
                </p>
                {effectiveIsOwner ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {staffUsers.map((st) => (
                      <div key={st.uid} className="flex items-center justify-between bg-black/40 border border-white/5 rounded-xl px-3.5 py-2.5 text-xs font-mono">
                        <div className="min-w-0">
                          <p className="text-white font-bold truncate">{st.displayName}</p>
                          <p className="text-[10px] text-slate-400 truncate">{st.email}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${st.role === "owner" ? "bg-rose-500/20 text-rose-300 border-rose-500/30" : "bg-emerald-500/15 text-emerald-300 border-emerald-500/25"}`}>
                          {st.role}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] font-mono text-amber-200 leading-relaxed flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>AKSES DIKUNCI (KHUSUS OWNER)</strong> — Hanya akun <strong>OWNER</strong> yang dapat melihat daftar audit staf penuh serta mengangkat/menurunkan jabatan Admin atau Owner.
                    </span>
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
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1 font-mono">NAMA MUSISI (ARTIST)</label>
                    <input
                      type="text"
                      value={newSongArtist}
                      onChange={(e) => setNewSongArtist(e.target.value)}
                      placeholder="e.g. Fats"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1 font-mono">DESKRIPSI AUDIO SINGKAT</label>
                    <textarea
                      value={newSongDesc}
                      onChange={(e) => setNewSongDesc(e.target.value)}
                      placeholder="Cerita mengenai track ini..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-16 resize-none outline-none font-sans"
                    />
                  </div>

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
                        <span className="text-[9px] text-slate-500">Maks ~650KB Base64 atau gunakan URL</span>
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
                      className={`${editSongId ? "flex-1" : "w-full"} py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all`}
                    >
                      {editSongId ? "SIMPAN PERUBAHAN" : "UNGGAH & RILIS LAGU"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-slate-450 text-base">🗑️</span>
                    <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">KELOLA PLAYLIST ({songs.length})</h3>
                  </div>
                  <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Pencet tombol edit untuk memperbarui atau ikon sampah untuk menghapus musik.</p>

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
                            type="button"
                            onClick={() => handleEditSongClick(s)}
                            className={`p-1.5 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] ${editSongId === s.id ? "bg-rose-550/20 text-rose-300 border border-rose-500/20" : "text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"}`}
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
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1 font-mono">LOKASI / TEMPAT PERKUMPULAN</label>
                    <input
                      type="text"
                      value={newEventLokasi}
                      onChange={(e) => setNewEventLokasi(e.target.value)}
                      placeholder="e.g. Discord Aula Timur"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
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
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-20 resize-none font-sans outline-none"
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
                      className={`${editEventId ? "flex-1" : "w-full"} py-2.5 bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-600/10 text-black font-bold font-mono text-xs rounded-xl tracking-wider cursor-pointer transition-all`}
                    >
                      {editEventId ? "SIMPAN PERUBAHAN" : "UMUMKAN KEGIATAN SPREE"}
                    </button>
                  </div>
                </div>
              </div>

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
                            type="button"
                            onClick={() => handleEditEventClick(ev)}
                            className={`p-1.5 rounded-md cursor-pointer transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] ${editEventId === ev.id ? "bg-rose-550/20 text-rose-300 border border-rose-500/20" : "text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"}`}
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
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-sans outline-none"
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
                        className={`w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white outline-none ${newProductIsCustomPrice ? "opacity-30" : ""}`}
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
                        <span className="text-[9px] text-slate-500">PNG, JPG, JPEG (Kompresi Otomatis)</span>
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
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white h-20 resize-none font-sans outline-none"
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

              <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-slate-455 text-base">🗑️</span>
                    <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">KELOLA KATALOG ({products.length})</h3>
                  </div>
                  <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Pencet sampah untuk menghapus item dari list katalog store.</p>

                  <div className="max-h-[380px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1">
                    {products.map(p => (
                      <div key={p.id} className="flex justify-between items-center bg-black/40 p-2 pl-3 pr-2 rounded-xl text-[11px] font-mono border border-white/5 hover:border-white/10 transition-colors">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="w-6 h-6 rounded bg-slate-950 border border-white/5 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            <img src={p.foto} alt="" className="w-full h-full object-cover" />
                          </div>
                          <div className="truncate min-w-0">
                            <p className="text-slate-200 font-bold truncate">{p.nama}</p>
                            <p className="text-[9px] text-rose-350 font-mono truncate">{typeof p.harga === "number" ? `Rp ${p.harga.toLocaleString()}` : p.harga}</p>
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
                          if (selectedVal !== "custom") {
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
                                  isSelected ? "border-rose-500/80 bg-rose-950/20" : "border-slate-800/80 hover:border-slate-700"
                                }`}
                              >
                                <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${p.color} transition-transform duration-300 group-hover:scale-110 flex-shrink-0 shadow-lg`} />
                                <div className={`text-[7px] px-1 rounded border scale-90 leading-normal truncate max-w-full ${p.badgeColor}`}>Grup</div>
                                <span className="text-[8px] font-sans text-slate-300 group-hover:text-white line-clamp-1 text-center scale-90">
                                  {p.name.split(" ")[0]}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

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

                <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-slate-455 text-base">📋</span>
                      <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">STRUKTUR TERDAFTAR ({structures.length})</h3>
                    </div>
                    <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">Daftar pengurus inti yang tampil di tab Struktur Organisasi.</p>

                    <div className="max-h-[420px] overflow-y-auto space-y-1.5 scrollbar-width-thin pr-1 font-mono">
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
                              type="button"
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
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-900/85">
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
                                isSelected ? "border-rose-500/80 bg-rose-950/20" : "border-slate-800/80 hover:border-slate-700"
                              }`}
                            >
                              <div
                                className={`w-6 h-6 rounded-full bg-gradient-to-br ${p.color} transition-transform duration-300 group-hover:scale-110 flex-shrink-0`}
                                style={{ boxShadow: `0 0 10px ${p.glowColor}` }}
                              />
                              <span className="text-[8px] font-sans text-slate-300 group-hover:text-white line-clamp-1 text-center scale-90">
                                {p.name.split(" ")[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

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
                              type="button"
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
                <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-rose-400 text-base">🎖️</span>
                      <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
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

                <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-slate-455 text-base">🏆</span>
                      <h3 className="text-xs font-bold font-mono text-slate-350 uppercase tracking-widest">DAFTAR DONATUR SETIA ({donators.length})</h3>
                    </div>
                    <p className="text-[10px] text-slate-400 mb-4 font-mono leading-relaxed">
                      Klik tombol edit untuk mengubah detail dukungan, atau hapus apabila salah input.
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
                <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-rose-400 text-base">📚</span>
                      <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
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
                          className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none"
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
                <div className="glass-panel p-5 rounded-2xl border border-white/5 lg:col-span-12 xl:col-span-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-rose-400 text-base">🔗</span>
                      <h3 className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest">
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
                          className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none uppercase"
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
                          className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/55 rounded-xl p-2.5 text-white font-mono outline-none"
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
              onClick={onBackToHub}
              className="px-6 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl hover:text-white hover:border-slate-700 hover:bg-slate-850 transition-all cursor-pointer text-xs font-mono font-bold"
            >
              Selesai & Keluar Sesi Admin
            </button>
          </div>
        </div>
      </motion.div>

      {/* MODAL KONFIRMASI HAPUS DATA DATABASE */}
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
    </>
  );
}
