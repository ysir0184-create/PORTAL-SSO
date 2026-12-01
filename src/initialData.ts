import { Song, EventItem, ProductItem, DonationConfig, OfficialLink } from "./types";

export const initialSongs: Song[] = [
  {
    id: "song_1",
    title: "SSO Ambient Synth Wave",
    artist: "Fats ft. Vollen",
    desc: "Lagu tema ambient bernuansa futuristik untuk menemani perjalanan sekte Slai Olai.",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: "song_2",
    title: "Slai Olai Energy Anthem",
    artist: "L & Vollen",
    desc: "Musik penyemangat dalam menjaga kehormatan dan menyebarkan ajaran yang agung.",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: "song_3",
    title: "Penjaga Gerbang Lo-Fi Beats",
    artist: "Dfz Electro",
    desc: "Ketukan santai bikinan Atmin bermartabat untuk menjaga keseimbangan perkumpulan.",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
  }
];

export const initialEvents: EventItem[] = [
  {
    id: "event_1",
    nama: "Gath Akbar Sekte Slai Olai",
    lokasi: "Discord Server Portal",
    date: "2026-06-25",
    time: "20:00",
    deskripsi: "Kumpul bersama seluruh pengembara untuk merayakan pencapaian portal SSO v0.0.5."
  },
  {
    id: "event_2",
    nama: "Ritual Pembagian Slai Olai Gratis",
    lokasi: "Markas Besar Atmin",
    date: "2026-07-02",
    time: "15:00",
    deskripsi: "Acara pembagian makanan sekte yang dipimpin langsung oleh pendiri besar Fats."
  }
];

export const initialProducts: ProductItem[] = [
  {
    id: "prod_1",
    nama: "Slai Olai Strawberry (Special Edition)",
    harga: "Stok Terbatas",
    desc: "Biskuit pusaka sekte dengan selai strawberry murni. Memberikan energi 100% instan untuk Atmin.",
    foto: "https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&q=80&w=200&h=200"
  },
  {
    id: "prod_2",
    nama: "Lanyard & Badge 'Agung Gold'",
    harga: 85000,
    desc: "Lencana member permanen dengan balutan kuningan berlapis emas. Mengesahkan kedudukan Anda di portal.",
    foto: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=200&h=200"
  },
  {
    id: "prod_3",
    nama: "Request Lagu Prioritas Admin",
    harga: 15000,
    desc: "Layanan penambahan lagu pilihan Anda langsung diproses oleh Atmin dalam waktu kurang dari 10 menit.",
    foto: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=200&h=200"
  }
];

export const initialDonation: DonationConfig = {
  targetName: "MEMPERBARUI LAYANAN ONLINE DATABASE & INFRASTRUCTURE",
  goal: 1500000,
  collected: 275000,
  adminPasscode: "Aze15f&%&",
  paymentLink: "https://link.dana.id/minta?full_url=https://qr.dana.id/v1/281012012024052469157819",
  benefits: [
    "Nickname Anda diabadikan selamanya di jajaran Donatur Utama.",
    "Free Slai Olai Strawberry jika dikirim langsung ke kos Atmin Fats.",
    "Hak Istimewa merequest lagu prioritas paling diutamakan.",
    "Mendapatkan pahala dan tabungan surga portal."
  ]
};

export const initialOfficialLinks: OfficialLink[] = [
  {
    id: "link_wa",
    title: "Saluran WhatsApp Resmi SSO",
    url: "https://whatsapp.com/channel/0029Vb77C1n5vKA8OeVTVg38",
    desc: "Media siaran berita maklumat ajaran Fats.",
    badge: "WA"
  },
  {
    id: "link_drive",
    title: "Dokumen Perjalanan SSO (Drive)",
    url: "https://drive.google.com/drive/folders/1d-_OVeB3TGj004jEQsBo_rFJmsxADqil",
    desc: "Arsip riwayat dokumentasi petualangan dan memori.",
    badge: "GD"
  }
];

export const originalMembers = [
  {
    id: "struct_fats",
    name: "Fats",
    avatar: "FA",
    role: "Owner",
    title: "Atmin Terhebat · Pencetus Ide",
    desc: "Pendiri Sekte Slai Olai Yang Agung, sang penggerak pertama seluruh perjalanan spiritual ini.",
    color: "from-cyan-500 to-blue-600",
    badgeColor: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
  },
  {
    id: "struct_l",
    name: "L",
    avatar: "L",
    role: "Owner",
    title: "Atmin Terhormat · Inovator",
    desc: "Penjaga kehormatan dan kebijaksanaan tak terbatas dalam menyebarkan sekte ke penjuru portal.",
    color: "from-purple-500 to-indigo-600",
    badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20"
  },
  {
    id: "struct_vollen",
    name: "Vollen",
    avatar: "VO",
    role: "Owner",
    title: "Atmin Terkuat · Penjaga",
    desc: "Pilar kekuatan mutlak yang melindungi para pengembara dari bahaya kekosongan dan kekacauan luar.",
    color: "from-pink-500 to-rose-600",
    badgeColor: "bg-pink-500/10 text-pink-400 border-pink-500/20"
  },
  {
    id: "struct_dfz",
    name: "Dfz",
    avatar: "DZ",
    role: "Admin",
    title: "Atmin Bermartabat · Belum Diketahui",
    desc: "Pengemban martabat sekte, penata keseimbangan and orkestrator sistem dalam perkumpulan.",
    color: "from-amber-500 to-yellow-600",
    badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20"
  }
];

export const originalAgungMembers = [
  {
    id: "azka",
    name: "Azkakingsigma9987",
    avatar: "AZ",
    tier: "AGUNG SIGMA",
    tagline: "Kesetiaan adalah kunci, Slai Olai adalah energi.",
    since: "Awal Perkumpulan",
    rank: "Ksatria Elite",
    color: "from-purple-500 to-indigo-500",
    glowColor: "rgba(163, 0, 255, 0.4)"
  },
  {
    id: "sigit",
    name: "Sigit",
    avatar: "SI",
    tier: "SEPUPU UTAMA",
    tagline: "Tanpa pendaran neon, dunia kita hanyalah kegelapan.",
    since: "Maret 2024",
    rank: "Ketua Keamanan",
    color: "from-blue-500 to-cyan-500",
    glowColor: "rgba(0, 242, 255, 0.4)"
  },
  {
    id: "raja",
    name: "Raja Slai Olai",
    avatar: "RS",
    tier: "MAHARAJA BISKUIT",
    tagline: "Biskuit sejati tidak akan hancur walau diterpa badai dunia.",
    since: "Januari 2024",
    rank: "Bendahara Agung",
    color: "from-yellow-500 to-amber-600",
    glowColor: "rgba(255, 170, 0, 0.4)"
  },
  {
    id: "ksatria",
    name: "Ksatria Jamur",
    avatar: "KJ",
    tier: "KIPER BIODIVERSITAS",
    tagline: "Tumbuh dalam keheningan, kuat dalam kebersamaan.",
    since: "April 2024",
    rank: "Penyidik Hutan",
    color: "from-emerald-500 to-teal-500",
    glowColor: "rgba(16, 185, 129, 0.4)"
  },
  {
    id: "sepuh",
    name: "Sang Sepuh",
    avatar: "SS",
    tier: "SEPUH PURBA",
    tagline: "Aku telah melihat lahir dan tenggelamnya berbagai bintang portal.",
    since: "Zaman Prasejarah Portal",
    rank: "Konsultan Spiritual",
    color: "from-cyan-500 to-pink-500",
    glowColor: "rgba(6, 182, 212, 0.4)"
  },
  {
    id: "penjaga",
    name: "Penjaga Gerbang",
    avatar: "PG",
    tier: "PENJAGA DEFENSI",
    tagline: "Siapa pun yang berniat jahat tidak akan sanggup melangkah melewatiku.",
    since: "Februari 2024",
    rank: "Garda Terdepan",
    color: "from-rose-500 to-red-600",
    glowColor: "rgba(244, 63, 94, 0.4)"
  }
];

export const APP_VERSION = "v1.0.5";
export const APP_UPDATED_AT = "1 Des 2026 · 04:05 WIB";

export const changelogs = [
  {
    version: "v1.0.5 — Fix Crash Login removeChild & Anti Auto-Translate DOM",
    updatedAt: "1 Des 2026 · 04:05 WIB",
    items: [
      "Perbaikan Error Login removeChild: Mengatur lang=\"id\" + notranslate dan pengaman DOM Node agar Chrome Auto-Translate/ekstensi browser tidak merusak node React saat sinkronisasi login.",
      "Pemisahan Key Branch Login & Layar: Memberi key unik pada status auth dan menghapus sisa properti transisi exit agar perpindahan dari tombol login ke Hub berjalan mulus."
    ],
    status: "new"
  },
  {
    version: "v1.0.4 — Fix Gangguan Tampilan & Real-Time Cloud Sync",
    updatedAt: "1 Des 2026 · 03:50 WIB",
    items: [
      "Perbaikan Gangguan Tampilan (React 19): Menghapus transisi AnimatePresence yang memicu crash removeChild saat perpindahan layar, notifikasi, atau login cepat, serta mengamankan pembacaan cache lokal.",
      "Sinkronisasi Real-Time Global: Setiap perubahan oleh Admin/Owner di Panel Kontrol kini langsung tersinkronisasi via Firestore onSnapshot ke seluruh pengunjung secara langsung.",
      "Validasi Ketat Penulisan Cloud & Kompresi Toko: Menolak simpanan lokal palsu untuk sesi Passcode/Tamu tanpa akun Google Admin/Owner, serta mengompresi foto produk toko otomatis."
    ],
    status: "past"
  },
  {
    version: "v1.0.3 — Fix Login Google & Pilih Akun",
    updatedAt: "30 Nov 2026 · 19:15 WIB",
    items: [
      "Pemilih Akun Google Otomatis: Menambahkan opsi pilih akun (select_account) saat login dengan Google.",
      "Tidak Lagi Dipaksa Mode Tamu: Kegagalan popup/domain tidak lagi otomatis membuka Mode Tamu, melainkan menampilkan penyebab error dan opsi buka di tab baru."
    ],
    status: "past"
  },
  {
    version: "v1.0.2 — Upload Foto Struktur & Member Agung",
    updatedAt: "30 Nov 2026 · 18:30 WIB",
    items: [
      "Upload Foto Struktur Organisasi & Member Yang Agung: Admin dan Owner kini dapat mengunggah foto langsung dari galeri/perangkat dengan kompresi otomatis.",
      "Pratinjau & Tampilan Publik: Kartu Struktur Organisasi, grid Member Yang Agung, dan detail profil kini merender foto avatar secara penuh maupun fallback inisial."
    ],
    status: "past"
  },
  {
    version: "v1.0.1 — Security, Stability & Version Tracker",
    updatedAt: "30 Nov 2026 · 18:15 WIB",
    items: [
      "Perbaikan Login Owner/Admin: Mengatasi konflik sinkronisasi login ganda dan mencegah layar putih (whiteblank) saat memuat profil atau panel atmin.",
      "Keamanan Firestore Rules: Validasi ketat akses baca/tulis database serta mencegah auto-seeding berjalan tanpa izin atmin.",
      "Portal Recovery Mode: Penambahan ErrorBoundary otomatis agar gangguan rendering menampilkan opsi muat ulang aman.",
      "Pelacak Versi & Tanggal Update: Penambahan informasi versi aktif dan waktu pembaruan terakhir di footer serta catatan versi."
    ],
    status: "past"
  },
  {
    version: "v1.0.0 (Beta Edition) - Modern Update",
    updatedAt: "26 Nov 2026",
    items: [
      "Firestore Sync: Sistem database riil terintegrasi Firebase Firestore. Tidak lagi tergantung memori browser lokal!",
      "Firebase Security Auth: Menggunakan Google Sign-in resmi untuk perlindungan identitas Member yang Agung secara aman.",
      "Desain Aura Obsidian: Antarmuka yang didesain ulang total dengan detail border halus, blur backdrop tinggi, aurora pendaran visual, dan interaksi yang halus.",
      "Player Audio Premium: Pemutar lagu visual modern dengan visualizer gelombang (wave) CSS, live tracking seekbar yang presisi, kontrol waktu (elapsed/duration), dan auto-next track.",
      "Donasi & Toko Live: Kustomisasi target donasi dengan bar persentase riil dan integrasi foto Base64/URL untuk katalog toko.",
      "Satu Sentuhan Integrasi Google: Member Agung mendapatkan tier unik langsung tersimpan di Firestore setelah login pertama mereka."
    ],
    status: "past"
  },
  {
    version: "v0.0.5 (Alpha Edition)",
    updatedAt: "Arsip Awal",
    items: [
      "Online mode: Gak punya anggaran untuk bayar database online cik woilah😹"
    ],
    status: "past"
  },
  {
    version: "v0.0.4 (Alpha Edition)",
    updatedAt: "Arsip Awal",
    items: [
      "Musik: Implementasi fitur Play/Pause, Download, dan Seekbar (Bilah Durasi).",
      "Admin Musik: Penambahan fitur Preview Audio sebelum publikasi database.",
      "Donatur: Sistem Target Donasi dinamis dengan Progress Bar & Persentase otomatis.",
      "Mode Atmin: Layar pusat kendali baru dengan sistem navigasi menu (Secure Access).",
      "Dashboard Atmin: Akses monitoring struktur organisasi kini terbuka tanpa password.",
      "Status Sistem: Diagnostik penggunaan memori riil dengan visualisasi Donut Chart."
    ],
    status: "past"
  },
  {
    version: "v0.0.3 (Alpha Edition)",
    updatedAt: "Arsip Awal",
    items: [
      "Optimasi Mobile: Penambahan Floating Button & Settings Modal.",
      "Manajemen Font: Kontrol skala teks tersimpan di LocalStorage.",
      "Admin Acara (AAC): Sistem CRUD & Filter Status.",
      "UI/UX: Minimalist Scrollbar & Refinement tema."
    ],
    status: "past"
  }
];
