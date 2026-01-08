/* ==================== export typeS ==================== */
export type Jenis = 'Pusat' | 'Daerah';
export type Pendidikan = 'D3' | 'D4 / S1' | 'S2' | 'S3';
export type Gender = 'Pria' | 'Wanita';
export type Jenjang =
  | 'Pemula'
  | 'Terampil'
  | 'Mahir'
  | 'Penyelia'
  | 'Pertama'
  | 'Muda'
  | 'Madya'
  | 'Utama';

export type KategoriNilai = 'Optimal' | 'Cukup Optimal' | 'Kurang Optimal' | '-';

export type RecordRow = {
  jenisInstansi: Jenis;
  namaInstansi: string;
  gender: Gender;
  usia: number;
  pendidikan: Pendidikan;
  jenjang: Jenjang;
  kategoriNilai: KategoriNilai;
  rekomendasi: string;
};