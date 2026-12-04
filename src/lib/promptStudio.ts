export const BASE_PROMPT_COST = 1;
export const AUDIO_FEATURE_COST = 3;
export const DATA_IMAGE_FEATURE_COST = 2;
export const DEFAULT_STARTING_CREDITS = 40;
export const ADMIN_EMAIL = 'byakbardesain@gmail.com';

export interface MediaAttachment {
  id: string;
  name: string;
  mimeType: string;
  base64Data: string;
  sizeBytes: number;
  previewUrl?: string;
}

export interface BannerFormState {
  // 1. Data Informasi (Teks)
  judulUtama: string;
  subJudul: string;
  deskripsi: string;
  slogan: string;

  // 2. Panel Kontak & Alamat
  whatsapp: string;
  instagram: string;
  youtube: string;
  tiktok: string;
  facebook: string;
  alamat: string;
  kontakLain: string;

  // 3. Bahan Visual
  daftarNamaProduk: string;
  elemenPendukung: string;

  // 4. Spesifikasi & Referensi
  orientasi: string;
  ukuran: string;
  warnaDominan: string;
  temaDesain: string;

  // 5. Prompt Pendukung & Perintah Khusus
  instruksiTambahan: string;
}

export interface GeneratedPromptOutput {
  promptIndonesia: string;
  promptEnglish: string;
  layoutNotes: string;
  extractedSummary: string;
  creditsUsed: number;
}

export const INITIAL_FORM_STATE: BannerFormState = {
  judulUtama: '',
  subJudul: '',
  deskripsi: '',
  slogan: '',
  whatsapp: '',
  instagram: '',
  youtube: '',
  tiktok: '',
  facebook: '',
  alamat: '',
  kontakLain: '',
  daftarNamaProduk: '',
  elemenPendukung: '',
  orientasi: 'Landscape',
  ukuran: '',
  warnaDominan: '',
  temaDesain: '',
  instruksiTambahan: '',
};

export const ORIENTATION_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'Landscape', label: 'Landscape' },
  { value: 'Portrait', label: 'Portrait' },
  { value: 'Square (1:1)', label: 'Square (1:1)' },
  { value: 'Vertical X-Banner', label: 'Vertical X-Banner (60x160)' },
  { value: 'Story / Reels (9:16)', label: 'Story / Reels (9:16)' },
];

export const DESIGN_THEMES: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: 'Pilih Tema (Opsional)' },
  { value: 'Modern Minimalis', label: 'Modern Minimalis' },
  { value: 'Kuliner Hangat & Menggugah', label: 'Kuliner Hangat & Menggugah' },
  { value: 'Promo Retail & Diskon Agresif', label: 'Promo Retail & Diskon Agresif' },
  { value: 'Korporat & Profesional', label: 'Korporat & Profesional' },
  { value: 'Elegan & Mewah (Emas/Hitam)', label: 'Elegan & Mewah (Emas/Hitam)' },
  { value: 'Islami & Ramadan', label: 'Islami & Ramadan' },
  { value: 'Festive & Perayaan', label: 'Festive & Perayaan' },
  { value: 'Retro / Poster Klasik', label: 'Retro / Poster Klasik' },
  { value: 'UMKM Ceria & Bersih', label: 'UMKM Ceria & Bersih' },
  { value: 'Teknologi & Futuristik', label: 'Teknologi & Futuristik' },
];

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/webm',
  'audio/ogg',
]);

export function isAllowedImageMime(mime: string): boolean {
  return ALLOWED_IMAGE_MIMES.has(mime.toLowerCase());
}

export function isAllowedAudioMime(mime: string): boolean {
  const normalized = mime.toLowerCase().split(';')[0].trim();
  return ALLOWED_AUDIO_MIMES.has(normalized);
}

export function normalizeAudioMime(mime: string): string {
  const base = mime.toLowerCase().split(';')[0].trim();
  if (base === 'audio/mp3') return 'audio/mpeg';
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  if (base === 'audio/x-wav') return 'audio/wav';
  return base || 'audio/webm';
}

export function calculateCreditCost(input: {
  hasAudio: boolean;
  hasDataImages: boolean;
}): number {
  let cost = BASE_PROMPT_COST;
  if (input.hasAudio) cost += AUDIO_FEATURE_COST;
  if (input.hasDataImages) cost += DATA_IMAGE_FEATURE_COST;
  return cost;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  firstErrorMessage: string | null;
}

export function validateBannerForm(
  form: BannerFormState,
  options: { hasAudio?: boolean; hasDataImages?: boolean } = {}
): ValidationResult {
  const errors: Record<string, string> = {};
  const judul = (form.judulUtama ?? '').trim();
  const hasAudio = Boolean(options.hasAudio);
  const hasDataImages = Boolean(options.hasDataImages);

  if (!judul && !hasAudio && !hasDataImages) {
    errors.judulUtama =
      'Isi Judul Utama atau sertakan instruksi Audio / Data via Image untuk merumuskan prompt.';
  } else if (judul.length > 140) {
    errors.judulUtama = 'Judul Utama maksimal 140 karakter.';
  }

  if ((form.subJudul ?? '').length > 200) {
    errors.subJudul = 'Sub-judul maksimal 200 karakter.';
  }
  if ((form.deskripsi ?? '').length > 1500) {
    errors.deskripsi = 'Informasi Data / Deskripsi maksimal 1.500 karakter.';
  }
  if ((form.slogan ?? '').length > 160) {
    errors.slogan = 'Slogan maksimal 160 karakter.';
  }
  if ((form.orientasi ?? '').trim().length === 0) {
    errors.orientasi = 'Pilih orientasi banner.';
  }
  if ((form.instruksiTambahan ?? '').length > 2000) {
    errors.instruksiTambahan = 'Instruksi Tambahan maksimal 2.000 karakter.';
  }

  const keys = Object.keys(errors);
  return {
    valid: keys.length === 0,
    errors,
    firstErrorMessage: keys.length > 0 ? errors[keys[0]] : null,
  };
}

export function buildGeminiPromptInstructions(
  form: BannerFormState,
  counts: {
    logoCount: number;
    productPhotoCount: number;
    referenceCount: number;
    dataImageCount: number;
    hasAudio: boolean;
  }
): string {
  const lines: string[] = [
    'Berikut adalah data konfigurasi 7 bagian untuk merumuskan prompt desain banner profesional:',
    '',
    '1. DATA INFORMASI (TEKS):',
    `- Judul Utama: ${form.judulUtama.trim() || '(Belum diisi - ekstrak dari audio/gambar bila tersedia)'}`,
    `- Sub-judul: ${form.subJudul.trim() || '-'}`,
    `- Informasi Data / Deskripsi: ${form.deskripsi.trim() || '-'}`,
    `- Slogan: ${form.slogan.trim() || '-'}`,
    '',
    '2. PANEL KONTAK & ALAMAT:',
    `- WhatsApp: ${form.whatsapp.trim() || '-'}`,
    `- Instagram: ${form.instagram.trim() || '-'}`,
    `- YouTube: ${form.youtube.trim() || '-'}`,
    `- TikTok: ${form.tiktok.trim() || '-'}`,
    `- Facebook: ${form.facebook.trim() || '-'}`,
    `- Alamat: ${form.alamat.trim() || '-'}`,
    `- Kontak Lain / Tambahan: ${form.kontakLain.trim() || '-'}`,
    '',
    '3. BAHAN VISUAL:',
    `- Jumlah Upload Logo terlampir: ${counts.logoCount}`,
    `- Jumlah Foto Produk terlampir: ${counts.productPhotoCount}`,
    `- Daftar Nama Produk (teks): ${form.daftarNamaProduk.trim() || '-'}`,
    `- Elemen Pendukung Lain: ${form.elemenPendukung.trim() || '-'}`,
    '',
    '4. SPESIFIKASI & REFERENSI:',
    `- Orientasi: ${form.orientasi.trim() || 'Landscape'}`,
    `- Ukuran Fisik / Rasio: ${form.ukuran.trim() || 'Standar sesuai orientasi'}`,
    `- Warna Dominan: ${form.warnaDominan.trim() || 'Harmonis menyesuaikan tema & logo'}`,
    `- Tema Desain: ${form.temaDesain.trim() || 'Profesional & sesuai konteks brand'}`,
    `- Jumlah Referensi Desain terlampir: ${counts.referenceCount}`,
    '',
    '5. PROMPT PENDUKUNG & PERINTAH KHUSUS:',
    `- Instruksi Tambahan: ${form.instruksiTambahan.trim() || '-'}`,
    '',
    '6. INSTRUKSI & DATA VIA AUDIO:',
    counts.hasAudio
      ? '- Lampiran audio disertakan. Dengarkan dan ekstrak seluruh arahan, koreksi teks, nama produk, atau gaya desain dari audio tersebut.'
      : '- Tidak ada lampiran audio.',
    '',
    '7. DATA VIA IMAGE:',
    counts.dataImageCount > 0
      ? `- ${counts.dataImageCount} gambar data/referensi chat/sketsa/menu terlampir. Lakukan OCR dan ekstraksi menyeluruh terhadap teks, harga, daftar menu, kontak, atau arahan desain dari gambar tersebut lalu gabungkan ke dalam prompt akhir.`
      : '- Tidak ada gambar Data via Image.',
  ];

  return lines.join('\n');
}

export function formatRemainingDurationId(
  activeUntilMs: number,
  nowMs: number = Date.now()
): string {
  const diffMs = activeUntilMs - nowMs;
  if (diffMs <= 0) {
    return 'Masa Aktif Habis';
  }
  const totalDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const months = Math.floor(totalDays / 30);
  const days = totalDays % 30;
  if (months > 0 && days > 0) {
    return `${months} bln ${days} hr`;
  }
  if (months > 0) {
    return `${months} bln`;
  }
  return `${days} hr`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\- ]/g, '_').slice(0, 80);
}
