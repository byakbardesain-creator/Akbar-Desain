import React, { useEffect, useRef, useState } from 'react';
import { ScanLine, Upload, X } from 'lucide-react';
import { isAllowedImageMime, type MediaAttachment } from '../lib/promptStudio';
import { readFileAsMediaAttachment } from './MediaDropzone';

interface DataViaImageSectionProps {
  images: MediaAttachment[];
  onAdd: (items: MediaAttachment[]) => void;
  onRemove: (id: string) => void;
  onError: (msg: string) => void;
}

const MAX_DATA_IMAGES = 5;
const MAX_BYTES = 5 * 1024 * 1024;

export function DataViaImageSection({
  images,
  onAdd,
  onRemove,
  onError,
}: DataViaImageSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = async (files: File[]) => {
    const remaining = MAX_DATA_IMAGES - images.length;
    if (remaining <= 0) {
      onError(`Maksimal ${MAX_DATA_IMAGES} gambar untuk Data via Image.`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    const added: MediaAttachment[] = [];

    for (const file of toProcess) {
      if (!isAllowedImageMime(file.type)) {
        onError(`Format "${file.name}" harus PNG, JPG, atau WebP.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        onError(`Ukuran "${file.name}" melebihi 5MB.`);
        continue;
      }
      try {
        added.push(await readFileAsMediaAttachment(file));
      } catch {
        onError(`Gagal memuat gambar "${file.name}".`);
      }
    }

    if (added.length > 0) {
      onAdd(added);
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      const items = e.clipboardData?.items;
      if (!items) return;

      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }

      if (imageFiles.length > 0 && !isTextInput) {
        e.preventDefault();
        void processFiles(imageFiles);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-slate-700 shrink-0" />
            <span>7. Data via Image</span>
          </h2>
          <span className="text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200/80 px-2.5 py-1 rounded-lg whitespace-nowrap">
            Fitur Gambar: -2 Kredit / Prompt
          </span>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Ambil dan ekstrak data desain lewat gambar: bisa dari contoh desain jadi, screenshot percakapan chat (WhatsApp/DM), sketsa/coretan tulisan di kertas, daftar harga/menu, atau dokumen visual lainnya.
        </p>
        <p className="text-xs font-medium text-sky-700">
          Catatan: Setiap pembuatan prompt yang menggunakan fitur Data via Image ini akan dikenakan 2 kredit.
        </p>
      </div>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative w-28 h-24 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
            >
              {img.previewUrl && (
                <img
                  src={img.previewUrl}
                  alt={img.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => onRemove(img.id)}
                aria-label={`Hapus ${img.name}`}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="absolute inset-x-0 bottom-0 bg-slate-900/65 text-white text-[10px] px-1.5 py-0.5 truncate">
                {img.name}
              </div>
            </div>
          ))}
        </div>
      )}

      {images.length < MAX_DATA_IMAGES && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files) {
              void processFiles(Array.from(e.dataTransfer.files));
            }
          }}
          className={`rounded-xl border border-dashed p-6 sm:p-8 text-center transition-colors ${
            isDragging
              ? 'border-sky-500 bg-sky-50/50'
              : 'border-slate-300 bg-slate-50/60 hover:bg-slate-100/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) {
                void processFiles(Array.from(e.target.files));
              }
            }}
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label="Pilih gambar untuk Data via Image"
            className="w-14 h-14 mx-auto rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:text-slate-900 hover:border-slate-300 transition-colors cursor-pointer mb-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <Upload className="w-5 h-5" />
          </button>

          <p className="text-sm font-semibold text-slate-800 mb-1.5">
            Klik untuk pilih gambar atau Drag &amp; Drop ke sini
          </p>
          <p className="text-xs text-slate-500 mb-4">
            Atau langsung tempel gambar dengan menekan shortcut{' '}
            <kbd className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-mono text-[11px] text-slate-700">
              Ctrl + V
            </kbd>
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Mendukung Screenshot Chat, Foto Coretan Kertas, Desain Jadi (PNG, JPG, WebP)
          </p>
        </div>
      )}
    </section>
  );
}
