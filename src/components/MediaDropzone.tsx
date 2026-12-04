import React, { useRef } from 'react';
import { Plus, X } from 'lucide-react';
import {
  isAllowedImageMime,
  sanitizeFileName,
  type MediaAttachment,
} from '../lib/promptStudio';

interface MediaDropzoneProps {
  id: string;
  label: string;
  items: MediaAttachment[];
  maxFiles: number;
  multiple?: boolean;
  onAdd: (newItems: MediaAttachment[]) => void;
  onRemove: (id: string) => void;
  onError: (msg: string) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB per image

export function readFileAsMediaAttachment(file: File): Promise<MediaAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      const base64Data = commaIndex >= 0 ? result.slice(commaIndex + 1) : result;
      resolve({
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: sanitizeFileName(file.name || 'lampiran'),
        mimeType: file.type || 'image/png',
        base64Data,
        sizeBytes: file.size,
        previewUrl: result,
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export function MediaDropzone({
  id,
  label,
  items,
  maxFiles,
  multiple = true,
  onAdd,
  onRemove,
  onError,
}: MediaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = maxFiles - items.length;
    if (remainingSlots <= 0) {
      onError(`Maksimal ${maxFiles} gambar untuk ${label}.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remainingSlots);
    const validAttachments: MediaAttachment[] = [];

    for (const file of selected) {
      if (!isAllowedImageMime(file.type)) {
        onError(`File "${file.name}" harus berformat PNG, JPG, atau WebP.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        onError(`Ukuran "${file.name}" melebihi batas 5MB.`);
        continue;
      }
      try {
        const attachment = await readFileAsMediaAttachment(file);
        validAttachments.push(attachment);
      } catch {
        onError(`Gagal memuat gambar "${file.name}".`);
      }
    }

    if (validAttachments.length > 0) {
      onAdd(validAttachments);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <span className="block text-sm font-medium text-slate-700">{label}</span>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={multiple}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      <div className="flex flex-wrap gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="relative w-28 h-24 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden group"
          >
            {item.previewUrl && (
              <img
                src={item.previewUrl}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Hapus ${item.name}`}
              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="absolute inset-x-0 bottom-0 bg-slate-900/65 text-white text-[10px] px-1.5 py-0.5 truncate">
              {item.name}
            </div>
          </div>
        ))}

        {items.length < maxFiles && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label={`Tambah file untuk ${label}`}
            className="w-36 h-24 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-400 text-slate-500 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <Plus className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium">Add</span>
          </button>
        )}
      </div>
    </div>
  );
}
