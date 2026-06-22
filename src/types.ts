export interface Song {
  id: string;
  title: string;
  artist: string;
  desc: string;
  audio: string; // URL or base64
  createdAt?: any;
}

export interface EventItem {
  id: string;
  nama: string;
  lokasi: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  deskripsi: string;
  createdAt?: any;
}

export interface ProductItem {
  id: string;
  nama: string;
  harga: string | number; // "Disesuaikan" or number
  desc: string;
  foto: string; // URL or base64
  createdAt?: any;
}

export interface DonationConfig {
  targetName: string;
  goal: number;
  collected: number;
  adminPasscode?: string;
  paymentLink?: string;
  benefits?: string[]; // list of string benefits
}

export interface OfficialLink {
  id: string;
  title: string;
  url: string;
  desc: string;
  badge: string; // e.g. "WA", "GD", "YT"
  createdAt?: any;
}

export interface UserConfig {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: "member" | "admin" | "owner";
  tier: string; // e.g. "Agung Gold", "Member Agung", "None"
  registeredAt?: any;
}

export interface StructureMember {
  id: string;
  name: string;
  avatar: string;
  role: string;
  title: string;
  desc: string;
  color: string;
  badgeColor: string;
  order?: number;
}

export interface LegendaryMember {
  id: string;
  name: string;
  avatar: string;
  tier: string;
  tagline: string;
  since: string;
  rank: string;
  color: string;
  glowColor: string;
  order?: number;
}

export interface Donator {
  id: string;
  name: string;
  amount: number;
  message?: string;
  date?: string; // YYYY-MM-DD
  createdAt?: any;
}

export interface SektePolicy {
  id: string;
  number: string;
  title: string;
  content: string;
  createdAt?: any;
}

