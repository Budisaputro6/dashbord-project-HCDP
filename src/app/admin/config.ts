import { Jenjang, KategoriNilai, Pendidikan } from "./admin.types";

/* ==================== CONFIG ==================== */
export const TONES = [
  '#600DB5',
  '#b599be',
  '#b6b0ba',
  '#1a0827',
  '#C885E9',
  '#7e129f',
  '#F0C6FB',
];

export const KATEGORI: KategoriNilai[] = ['Optimal', 'Cukup Optimal', 'Kurang Optimal'];
export const JENJANG: Jenjang[] = [
  'Pemula',
  'Terampil',
  'Mahir',
  'Penyelia',
  'Pertama',
  'Muda',
  'Madya',
  'Utama',
];
export const PENDIDIKAN: Pendidikan[] = ['D3', 'D4 / S1', 'S2', 'S3'];
export const USIA_BUCKETS = ['<=30', '31-40', '41-50', '>50'];

export const COLOR_KATEGORI: Record<KategoriNilai, string> = {
  Optimal: TONES[0],
  'Cukup Optimal': TONES[1],
  'Kurang Optimal': TONES[2],
  '-': '#ddd',
};