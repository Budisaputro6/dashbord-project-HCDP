'use client';

import { ChartCard } from '@/app/components/ChartCard';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
  Cell,
} from 'recharts';
import { Jenjang, KategoriNilai, Pendidikan, RecordRow } from '../admin.types';
import {
  COLOR_KATEGORI,
  JENJANG,
  KATEGORI,
  USIA_BUCKETS,
} from '../config';

/* ==================== UTILS ==================== */
const usiaBucket = (u: number): (typeof USIA_BUCKETS)[number] => {
  if (u <= 30) return '<=30';
  if (u <= 40) return '31-40';
  if (u <= 50) return '41-50';
  return '>50';
};

const NILAI_BUCKETS = ['0-20', '21-40', '41-60', '61-80', '81-100'] as const;

const nilaiBucket = (n: number): (typeof NILAI_BUCKETS)[number] => {
  if (n <= 20) return '0-20';
  if (n <= 40) return '21-40';
  if (n <= 60) return '41-60';
  if (n <= 80) return '61-80';
  return '81-100';
};

const extractJenjang = (jenjangJabatan: string): Jenjang => {
  const words = jenjangJabatan.trim().split(/\s+/);
  const last = words[words.length - 1];
  return (last as Jenjang) || 'Pemula';
};

const applyFilters = (data: any[], jenis: string, nama: string) =>
  data.filter(
    (r) =>
      (jenis === 'All' || r.jenisInstansi === jenis) &&
      (nama === 'All' || r.namaInstansi === nama)
  );

const getSheet = (excelData: Record<string, any[]>, keyword: string) => {
  const key = Object.keys(excelData).find((k) =>
    k.toLowerCase().includes(keyword.toLowerCase())
  );
  return key ? excelData[key] : [];
};

/* ==================== MAIN COMPONENT ==================== */
export default function SectionHasilPemetaan({
  excelData,
}: {
  excelData: Record<string, any[]>;
}) {
  const sheetUtama = getSheet(excelData, 'worksheet');
  const sheetNilai = getSheet(excelData, 'nilai kompetensi');

  const kategoriMap = new Map<string, string>();
  const nilaiMap = new Map<string, number>();

  sheetNilai.forEach((row) => {
    const nip = String(row['NIP'] || '').trim();
    if (nip) {
      kategoriMap.set(nip, String(row['Kategori'] || '-'));
      nilaiMap.set(nip, parseFloat(String(row['Nilai Kompetensi'] || 0)));
    }
  });

  const records = useMemo((): (RecordRow & {
    nip: string;
    nama: string;
    nilaiKompetensi: number;
  })[] => {
    if (!Array.isArray(sheetUtama) || sheetUtama.length === 0) return [];

    const unique = Array.from(
      new Map(sheetUtama.map((r) => [r.NIP, r])).values()
    );

    return unique.map((r: any) => {
      const instansi = String(r.Instansi || '').trim();
      const isPusat = instansi === 'Badan Kepegawaian Negara';
      const jenjangRaw = String(r['Jenjang Jabatan'] || '');
      const nip = String(r.NIP || '').trim();

      return {
        jenisInstansi: isPusat ? 'Pusat' : 'Daerah',
        namaInstansi: instansi || '-',
        gender:
          String(r.GENDER || '').toLowerCase() === 'wanita' ? 'Wanita' : 'Pria',
        usia: parseInt(String(r.USIA || 0)) || 0,
        pendidikan: (r.Pendidikan ? (r.Pendidikan as Pendidikan) : '') as Pendidikan,
        jenjang: extractJenjang(jenjangRaw),
        kategoriNilai: (kategoriMap.get(nip) as KategoriNilai) || '-',
        rekomendasi: String(r.REKOMENDASI || '-'),
        nip: nip,
        nama: String(r.Nama || 'N/A'),
        nilaiKompetensi: nilaiMap.get(nip) || 0,
      };
    });
  }, [sheetUtama, sheetNilai]);

  /* ---------- filters ---------- */
  const [jenisInstansi, setJenisInstansi] = useState('All');
  const [namaInstansi, setNamaInstansi] = useState('All');
  const [selectedKategori, setSelectedKategori] = useState<KategoriNilai | null>(null);

  const namaOptions = useMemo(() => {
    const scoped =
      jenisInstansi === 'All'
        ? records
        : records.filter((r) => r.jenisInstansi === jenisInstansi);
    return [
      'All',
      ...Array.from(new Set(scoped.map((r) => r.namaInstansi))).sort(),
    ];
  }, [jenisInstansi, records]);

  useEffect(() => {
    if (!namaOptions.includes(namaInstansi)) setNamaInstansi('All');
  }, [namaOptions, namaInstansi]);

  const resetFilters = () => {
    setJenisInstansi('All');
    setNamaInstansi('All');
    setSelectedKategori(null);
  };

  const resetKategoriFilter = () => {
    setSelectedKategori(null);
  };

  const handleKategoriClick = (kategori: KategoriNilai) => {
    setSelectedKategori(prev => prev === kategori ? null : kategori);
  };

  const filtered = useMemo(
    () => applyFilters(records, jenisInstansi, namaInstansi),
    [records, jenisInstansi, namaInstansi]
  );

  /* ---------- data aggregation ---------- */
  const dataByJenjang = useMemo(() => {
    type RowType = { name: Jenjang } & Record<KategoriNilai, number> & {
      [key: string]: number | Jenjang
    };

    const base: RowType[] = JENJANG.map((j) => ({
      name: j,
      ...Object.fromEntries(KATEGORI.map((k) => [k, 0])),
    })) as RowType[];

    const map = new Map<Jenjang, RowType>(base.map((b) => [b.name, b]));

    filtered.forEach((r) => {
      const row = map.get(r.jenjang);
      if (row) {
        const key = r.kategoriNilai as string;
        row[key] = (row[key] as number) + 1;
      }
    });

    return base;
  }, [filtered]);

  const dataByUsia = useMemo(() => {
    type RowType = { name: (typeof USIA_BUCKETS)[number] } & Record<
      KategoriNilai,
      number
    > & { [key: string]: number | (typeof USIA_BUCKETS)[number] };

    const base: RowType[] = USIA_BUCKETS.map((u) => ({
      name: u,
      ...Object.fromEntries(KATEGORI.map((k) => [k, 0])),
    })) as RowType[];

    const map = new Map<(typeof USIA_BUCKETS)[number], RowType>(base.map((b) => [b.name, b]));

    filtered.forEach((r) => {
      const bucket = usiaBucket(r.usia);
      const row = map.get(bucket);
      if (row) {
        const key = r.kategoriNilai as string;
        row[key] = (row[key] as number) + 1;
      }
    });

    return base;
  }, [filtered]);

  const dataByGender = useMemo(() => {
    const base = KATEGORI.map((k) => ({ name: k, Pria: 0, Wanita: 0 }));
    const map = new Map(base.map((b) => [b.name, b]));
    filtered.forEach((r) => {
      const row = map.get(r.kategoriNilai);
      if (!row) return;
      if (r.gender === 'Pria') row.Pria++;
      else if (r.gender === 'Wanita') row.Wanita++;
    });
    return base;
  }, [filtered]);

  const dataByKategori = useMemo(() => {
    const counts = new Map<string, number>();
    KATEGORI.forEach((k) => counts.set(k, 0));

    filtered.forEach((r) => {
      counts.set(r.kategoriNilai, (counts.get(r.kategoriNilai) || 0) + 1);
    });

    return Array.from(counts.entries()).map(([name, value]) => ({
      name,
      value,
      fill: COLOR_KATEGORI[name as KategoriNilai] || '#8884d8',
    }));
  }, [filtered]);

  const dataByNilaiKompetensi = useMemo(() => {
    const counts = new Map<string, number>();
    NILAI_BUCKETS.forEach((b) => counts.set(b, 0));

    filtered.forEach((r) => {
      const bucket = nilaiBucket(r.nilaiKompetensi);
      counts.set(bucket, (counts.get(bucket) || 0) + 1);
    });

    return Array.from(counts.entries()).map(([name, value]) => ({
      name,
      value,
    }));
  }, [filtered]);

  const top20Peserta = useMemo(() => {
    const source = selectedKategori
      ? filtered.filter(r => r.kategoriNilai === selectedKategori)
      : filtered;
    return [...source]
      .sort((a, b) => b.nilaiKompetensi - a.nilaiKompetensi)
      .slice(0, 20);
  }, [filtered, selectedKategori]);

  const chartWrapperRef = useRef<HTMLDivElement>(null);

  const handleChartAreaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chartWrapperRef.current) return;

    const rect = chartWrapperRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const relativeY = y / rect.height;
    const categoryIndex = Math.floor(relativeY * dataByKategori.length);

    if (categoryIndex >= 0 && categoryIndex < dataByKategori.length) {
      const category = dataByKategori[categoryIndex];
      handleKategoriClick(category.name as KategoriNilai);
    }
  };


  /* ---------- render ---------- */
  return (
    <div className="min-h-screen bg-gray-50 p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">
          Dashboard Hasil Pemetaan
        </h1>
        <p className="text-sm text-gray-500">
          Menampilkan {filtered.length} dari total {records.length} peserta unik
          {selectedKategori && (
            <span className="ml-2 inline-flex items-center rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-800">
              Filter Kategori: {selectedKategori}
              <button
                onClick={resetKategoriFilter}
                className="ml-2 text-indigo-600 hover:text-indigo-800"
              >
                ✕
              </button>
            </span>
          )}
        </p>
      </header>

      <div className="bg-white p-4 rounded-xl shadow border border-gray-200">
        <p className="text-sm text-gray-500 mb-4">
          Filterisasi untuk menyesuaikan grafik
        </p>
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Jenis Instansi
            </label>
            <select
              value={jenisInstansi}
              onChange={(e) => {
                setJenisInstansi(e.target.value);
                setNamaInstansi('All');
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500"
            >
              {['All', 'Pusat', 'Daerah'].map((o) => (
                <option key={o} value={o}>
                  {o === 'All' ? 'Semua Jenis' : o}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nama Instansi
            </label>
            <select
              value={namaInstansi}
              onChange={(e) => setNamaInstansi(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500"
            >
              {namaOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={resetFilters}
              disabled={jenisInstansi === 'All' && namaInstansi === 'All'}
              className={`px-4 py-2 bg-gray-200 rounded-lg shadow-sm transition ${jenisInstansi === 'All' && namaInstansi === 'All'
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-gray-300'
                }`}>
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ChartCard title="Nilai Kompetensi per Jenjang Jabatan">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dataByJenjang}>
              <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              {KATEGORI.map((k) => (
                <Bar key={k} dataKey={k} stackId="a" fill={COLOR_KATEGORI[k]}>
                  <LabelList dataKey={k} position="top" />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Nilai Kompetensi per Rentang Usia">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dataByUsia}>
              <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              {KATEGORI.map((k) => (
                <Bar key={k} dataKey={k} stackId="a" fill={COLOR_KATEGORI[k]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Nilai Kompetensi Berdasarkan Gender">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dataByGender}>
              <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="Pria" fill="#6C63FF" />
              <Bar dataKey="Wanita" fill="#FF9F9F" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Distribusi Nilai Kompetensi (Skor)">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dataByNilaiKompetensi}>
              <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#82ca9d">
                <LabelList dataKey="value" position="top" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="md:basis-2/5 md:flex-shrink-0">
          <ChartCard title="Distribusi Kategori Kompetensi">
            <div
              ref={chartWrapperRef}
              onClick={handleChartAreaClick}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const y = e.clientY - rect.top;
                const index = Math.floor((y / rect.height) * dataByKategori.length);
                if (index >= 0 && index < dataByKategori.length) {
                  e.currentTarget.style.cursor = 'pointer';
                } else {
                  e.currentTarget.style.cursor = 'default';
                }
              }}
              style={{ position: 'relative' }}
            >
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={dataByKategori}
                  layout="vertical"
                  margin={{ top: 5, right: 20, bottom: 5, left: 20 }}
                >
                  <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="value" minPointSize={20}>
                    {dataByKategori.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.fill}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleKategoriClick(entry.name as KategoriNilai);
                        }}
                        stroke={selectedKategori === entry.name ? '#64748b' : 'none'}
                        strokeWidth={selectedKategori === entry.name ? 1 : 0}
                      />
                    ))}
                    <LabelList dataKey="value" position="right" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Klik pada area kategori untuk filter top 20 peserta
            </p>
          </ChartCard>
        </div>

        <div className="md:basis-3/5 md:flex-shrink-0">
          <div className="bg-white p-6 rounded-xl shadow border border-gray-200 h-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                {selectedKategori ? `Top 20 - ${selectedKategori}` : 'Top 20 Peserta'}
              </h2>
              {selectedKategori && (
                <button
                  onClick={resetKategoriFilter}
                  className="text-sm text-indigo-600 hover:text-indigo-800"
                >
                  Reset Filter
                </button>
              )}
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nama
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nilai
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {top20Peserta.map((p, index) => (
                    <tr key={p.nip} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                        <div className="flex flex-col">
                          <span>{p.nama}</span>
                          <span className="text-xs text-gray-500">{p.nip}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-gray-800">
                        {p.nilaiKompetensi.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {top20Peserta.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-500">
                        Tidak ada data peserta untuk kategori ini
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 text-xs text-gray-500">
              {selectedKategori
                ? `Menampilkan 20 peserta teratas dari ${filtered.filter(r => r.kategoriNilai === selectedKategori).length} peserta kategori ${selectedKategori}`
                : `Menampilkan 20 peserta teratas dari ${filtered.length} peserta`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}