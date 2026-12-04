import React from 'react';
import {
  ArrowRight,
  Image as ImageIcon,
  Instagram,
  MapPin,
  MessageCircle,
  Palette,
  PhoneCall,
  Plus,
  Sparkles,
  Trash2,
  Type as TypeIcon,
  Youtube,
} from 'lucide-react';
import {
  DESIGN_THEMES,
  ORIENTATION_OPTIONS,
  type BannerFormState,
  type MediaAttachment,
} from '../lib/promptStudio';
import { MediaDropzone } from './MediaDropzone';
import { AudioSection } from './AudioSection';
import { DataViaImageSection } from './DataViaImageSection';

interface StudioFormProps {
  form: BannerFormState;
  logos: MediaAttachment[];
  productPhotos: MediaAttachment[];
  references: MediaAttachment[];
  dataImages: MediaAttachment[];
  audio: MediaAttachment | null;
  totalCreditCost: number;
  validationError: string | null;
  mediaNotice: string | null;
  isGenerating: boolean;
  onUpdateField: <K extends keyof BannerFormState>(
    field: K,
    value: BannerFormState[K]
  ) => void;
  onAddLogos: (items: MediaAttachment[]) => void;
  onRemoveLogo: (id: string) => void;
  onAddProductPhotos: (items: MediaAttachment[]) => void;
  onRemoveProductPhoto: (id: string) => void;
  onAddReferences: (items: MediaAttachment[]) => void;
  onRemoveReference: (id: string) => void;
  onAddDataImages: (items: MediaAttachment[]) => void;
  onRemoveDataImage: (id: string) => void;
  onChangeAudio: (audio: MediaAttachment | null) => void;
  onMediaError: (msg: string) => void;
  onSubmit: () => void;
  onResetAll: () => void;
}

const inputBaseClass =
  'w-full rounded-xl bg-[#F3F4F6] border border-transparent focus:bg-white focus:border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/20 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors';

export function StudioForm({
  form,
  logos,
  productPhotos,
  references,
  dataImages,
  audio,
  totalCreditCost,
  validationError,
  mediaNotice,
  isGenerating,
  onUpdateField,
  onAddLogos,
  onRemoveLogo,
  onAddProductPhotos,
  onRemoveProductPhoto,
  onAddReferences,
  onRemoveReference,
  onAddDataImages,
  onRemoveDataImage,
  onChangeAudio,
  onMediaError,
  onSubmit,
  onResetAll,
}: StudioFormProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      noValidate
      className="space-y-6"
    >
      {/* Page Intro */}
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Konfigurasi Desain
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Isi data di bawah untuk membangun struktur PROMPT yang solid.
        </p>
      </div>

      {/* 1. DATA INFORMASI (TEKS) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
        <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
          <TypeIcon className="w-4 h-4 text-slate-700 shrink-0" />
          <span>1. Data Informasi (Teks)</span>
        </h2>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="judulUtama" className="block text-sm font-medium text-slate-700">
              Judul Utama
            </label>
            <input
              id="judulUtama"
              type="text"
              maxLength={140}
              value={form.judulUtama}
              onChange={(e) => onUpdateField('judulUtama', e.target.value)}
              placeholder="E.g. Promo Merdeka"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="subJudul" className="block text-sm font-medium text-slate-700">
              Sub-judul
            </label>
            <input
              id="subJudul"
              type="text"
              maxLength={200}
              value={form.subJudul}
              onChange={(e) => onUpdateField('subJudul', e.target.value)}
              placeholder="E.g. Diskon hingga 50%"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="deskripsi" className="block text-sm font-medium text-slate-700">
              Informasi Data / Deskripsi
            </label>
            <textarea
              id="deskripsi"
              rows={3}
              maxLength={1500}
              value={form.deskripsi}
              onChange={(e) => onUpdateField('deskripsi', e.target.value)}
              placeholder="Detail penawaran, syarat, dsb..."
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="slogan" className="block text-sm font-medium text-slate-700">
              Slogan
            </label>
            <input
              id="slogan"
              type="text"
              maxLength={160}
              value={form.slogan}
              onChange={(e) => onUpdateField('slogan', e.target.value)}
              placeholder="E.g. Cepat, Murah, Enak"
              className={inputBaseClass}
            />
          </div>
        </div>
      </section>

      {/* 2. PANEL KONTAK & ALAMAT */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
        <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-slate-700 shrink-0" />
          <span>2. Panel Kontak &amp; Alamat</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="whatsapp"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>WhatsApp</span>
            </label>
            <input
              id="whatsapp"
              type="text"
              value={form.whatsapp}
              onChange={(e) => onUpdateField('whatsapp', e.target.value)}
              placeholder="0812..."
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="instagram"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <Instagram className="w-4 h-4 text-pink-600 shrink-0" />
              <span>Instagram</span>
            </label>
            <input
              id="instagram"
              type="text"
              value={form.instagram}
              onChange={(e) => onUpdateField('instagram', e.target.value)}
              placeholder="@brand_anda"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="youtube"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <Youtube className="w-4 h-4 text-red-600 shrink-0" />
              <span>Youtube</span>
            </label>
            <input
              id="youtube"
              type="text"
              value={form.youtube}
              onChange={(e) => onUpdateField('youtube', e.target.value)}
              placeholder="Nama Channel"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="tiktok"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-4 h-4 rounded bg-slate-900 text-white text-[10px] font-bold shrink-0"
              >
                T
              </span>
              <span>Tiktok</span>
            </label>
            <input
              id="tiktok"
              type="text"
              value={form.tiktok}
              onChange={(e) => onUpdateField('tiktok', e.target.value)}
              placeholder="@username_tiktok"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="facebook"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold shrink-0"
              >
                f
              </span>
              <span>Facebook</span>
            </label>
            <input
              id="facebook"
              type="text"
              value={form.facebook}
              onChange={(e) => onUpdateField('facebook', e.target.value)}
              placeholder="Username FB"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="alamat"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <MapPin className="w-4 h-4 text-slate-600 shrink-0" />
              <span>Alamat</span>
            </label>
            <input
              id="alamat"
              type="text"
              value={form.alamat}
              onChange={(e) => onUpdateField('alamat', e.target.value)}
              placeholder="Jl. Anggrek No. 12"
              className={inputBaseClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="kontakLain"
            className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
          >
            <Plus className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Kontak Lain / Tambahan</span>
          </label>
          <input
            id="kontakLain"
            type="text"
            value={form.kontakLain}
            onChange={(e) => onUpdateField('kontakLain', e.target.value)}
            placeholder="Website atau info lain..."
            className={inputBaseClass}
          />
        </div>
      </section>

      {/* 3. BAHAN VISUAL */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-slate-700 shrink-0" />
            <span>3. Bahan Visual</span>
          </h2>
          <span className="text-xs font-mono text-slate-500">PNG / JPG / WebP</span>
        </div>

        <MediaDropzone
          id="upload-logo"
          label="Upload Logo (Bisa Lebih Dari Satu)"
          items={logos}
          maxFiles={5}
          multiple
          onAdd={onAddLogos}
          onRemove={onRemoveLogo}
          onError={onMediaError}
        />

        <MediaDropzone
          id="upload-produk"
          label="Foto Produk (Bisa Lebih Dari Satu)"
          items={productPhotos}
          maxFiles={8}
          multiple
          onAdd={onAddProductPhotos}
          onRemove={onRemoveProductPhoto}
          onError={onMediaError}
        />

        <div className="space-y-1.5">
          <label htmlFor="daftarNamaProduk" className="block text-sm font-medium text-slate-700">
            Daftar Nama Produk (Jika foto tidak ada/kurang)
          </label>
          <textarea
            id="daftarNamaProduk"
            rows={2}
            value={form.daftarNamaProduk}
            onChange={(e) => onUpdateField('daftarNamaProduk', e.target.value)}
            placeholder="E.g. Sate Ayam, Gule Kambing, Es Teh..."
            className={inputBaseClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="elemenPendukung" className="block text-sm font-medium text-slate-700">
            Elemen Pendukung Lain
          </label>
          <input
            id="elemenPendukung"
            type="text"
            value={form.elemenPendukung}
            onChange={(e) => onUpdateField('elemenPendukung', e.target.value)}
            placeholder="E.g. Ornamen batik, ikon diskon..."
            className={inputBaseClass}
          />
        </div>
      </section>

      {/* 4. SPESIFIKASI & REFERENSI */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
        <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
          <Palette className="w-4 h-4 text-slate-700 shrink-0" />
          <span>4. Spesifikasi &amp; Referensi</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="orientasi" className="block text-sm font-medium text-slate-700">
              Orientasi
            </label>
            <select
              id="orientasi"
              value={form.orientasi}
              onChange={(e) => onUpdateField('orientasi', e.target.value)}
              className={inputBaseClass}
            >
              {ORIENTATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ukuran" className="block text-sm font-medium text-slate-700">
              Ukuran
            </label>
            <input
              id="ukuran"
              type="text"
              value={form.ukuran}
              onChange={(e) => onUpdateField('ukuran', e.target.value)}
              placeholder="E.g. 3x1m"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="warnaDominan" className="block text-sm font-medium text-slate-700">
              Warna Dominan
            </label>
            <input
              id="warnaDominan"
              type="text"
              value={form.warnaDominan}
              onChange={(e) => onUpdateField('warnaDominan', e.target.value)}
              placeholder="E.g. Biru Navy & Kuning"
              className={inputBaseClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="temaDesain" className="block text-sm font-medium text-slate-700">
              Tema Desain
            </label>
            <select
              id="temaDesain"
              value={form.temaDesain}
              onChange={(e) => onUpdateField('temaDesain', e.target.value)}
              className={inputBaseClass}
            >
              {DESIGN_THEMES.map((theme) => (
                <option key={theme.value || 'empty'} value={theme.value}>
                  {theme.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <MediaDropzone
          id="upload-referensi"
          label="Upload Referensi Desain"
          items={references}
          maxFiles={3}
          multiple
          onAdd={onAddReferences}
          onRemove={onRemoveReference}
          onError={onMediaError}
        />
      </section>

      {/* 5. PROMPT PENDUKUNG & PERINTAH KHUSUS */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
        <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-slate-700 shrink-0" />
          <span>5. Prompt Pendukung &amp; Perintah Khusus</span>
        </h2>

        <div className="space-y-1.5">
          <label htmlFor="instruksiTambahan" className="block text-sm font-medium text-slate-700">
            Instruksi Tambahan (Opsional)
          </label>
          <textarea
            id="instruksiTambahan"
            rows={3}
            maxLength={2000}
            value={form.instruksiTambahan}
            onChange={(e) => onUpdateField('instruksiTambahan', e.target.value)}
            placeholder="E.g. Gunakan style ala poster film 90-an, atau tambahkan kesan mewah dengan aksen emas..."
            className={inputBaseClass}
          />
        </div>
      </section>

      {/* 6. INSTRUKSI & DATA VIA AUDIO */}
      <AudioSection audio={audio} onChange={onChangeAudio} onError={onMediaError} />

      {/* 7. DATA VIA IMAGE */}
      <DataViaImageSection
        images={dataImages}
        onAdd={onAddDataImages}
        onRemove={onRemoveDataImage}
        onError={onMediaError}
      />

      {/* Validation / Media Error Alerts */}
      {(validationError || mediaNotice) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {validationError || mediaNotice}
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3 pt-1">
        <button
          type="submit"
          disabled={isGenerating}
          data-testid="generate-prompt-btn"
          className="w-full py-3.5 px-6 rounded-2xl bg-[#111827] hover:bg-slate-800 disabled:opacity-60 text-white font-display font-semibold text-base shadow-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{isGenerating ? 'Merumuskan Prompt...' : 'Generate Design Prompt'}</span>
          <span className="text-xs font-mono bg-white/15 px-2 py-0.5 rounded-md tabular-nums">
            -{totalCreditCost} Kredit
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onResetAll}
          disabled={isGenerating}
          className="w-full py-3 px-6 rounded-2xl border border-red-200 bg-white hover:bg-red-50 text-red-600 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>Kosongkan Semua Data Form</span>
        </button>
      </div>
    </form>
  );
}
