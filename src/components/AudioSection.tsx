import React, { useEffect, useRef, useState } from 'react';
import { Mic, Music, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import {
  isAllowedAudioMime,
  normalizeAudioMime,
  sanitizeFileName,
  type MediaAttachment,
} from '../lib/promptStudio';

interface AudioSectionProps {
  audio: MediaAttachment | null;
  onChange: (audio: MediaAttachment | null) => void;
  onError: (msg: string) => void;
}

const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

export function AudioSection({ audio, onChange, onError }: AudioSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const blobToAttachment = (blob: Blob, fileName: string): Promise<MediaAttachment> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIndex = result.indexOf(',');
        const base64Data = commaIndex >= 0 ? result.slice(commaIndex + 1) : result;
        resolve({
          id: `aud_${Date.now()}`,
          name: sanitizeFileName(fileName),
          mimeType: normalizeAudioMime(blob.type || 'audio/webm'),
          base64Data,
          sizeBytes: blob.size,
          previewUrl: result,
        });
      };
      reader.onerror = () => reject(new Error('Gagal memproses audio.'));
      reader.readAsDataURL(blob);
    });
  };

  const handleStartRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onError('Browser Anda tidak mendukung perekaman audio langsung.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size > MAX_AUDIO_BYTES) {
          onError('Rekaman audio melebihi batas maksimal 5MB.');
          return;
        }
        if (blob.size > 0) {
          try {
            const att = await blobToAttachment(blob, 'rekaman_suara.webm');
            onChange(att);
          } catch {
            onError('Gagal menyimpan hasil rekaman suara.');
          }
        }
      };

      setRecordSeconds(0);
      recorder.start();
      setIsRecording(true);
    } catch {
      onError('Izin mikrofon ditolak atau perangkat audio tidak tersedia.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAudioFile = async (file: File | undefined) => {
    if (!file) return;
    const extAllowed = /\.(mp3|wav|m4a|ogg|webm)$/i.test(file.name);
    if (!isAllowedAudioMime(file.type) && !extAllowed) {
      onError('Format file audio harus .mp3, .wav, .m4a, .ogg, atau .webm.');
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      onError('Ukuran file audio melebihi batas maksimal 5MB.');
      return;
    }
    try {
      const att = await blobToAttachment(file, file.name);
      onChange(att);
    } catch {
      onError('Gagal membaca file audio.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold tracking-wider uppercase text-slate-900 flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-slate-700 shrink-0" />
            <span>6. Instruksi &amp; Data via Audio</span>
          </h2>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-lg whitespace-nowrap">
            Fitur Audio: -3 Kredit / Prompt
          </span>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Rekam instruksi lisan Anda secara live atau masukkan file audio dari perangkat Anda.
        </p>
        <p className="text-xs font-medium text-amber-700">
          Catatan: Setiap pembuatan prompt yang menggunakan fitur audio ini akan mengurangi 3 kredit.
        </p>
      </div>

      {audio ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-4 h-4 text-red-600 shrink-0" />
              <span className="text-sm font-medium text-slate-900 truncate">{audio.name}</span>
              <span className="text-xs text-slate-500 tabular-nums shrink-0">
                ({Math.max(1, Math.round(audio.sizeBytes / 1024))} KB)
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label="Hapus lampiran audio"
              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus
            </button>
          </div>
          {audio.previewUrl && (
            <audio controls src={audio.previewUrl} className="w-full h-10" />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Live Recording Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col items-center justify-between text-center gap-4">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Mic className="w-4 h-4 text-slate-500" />
              <span>Live Recording</span>
            </div>

            {isRecording ? (
              <button
                type="button"
                onClick={handleStopRecording}
                aria-label="Hentikan rekaman suara"
                className="w-16 h-16 rounded-full bg-[#D90416] text-white shadow-md flex items-center justify-center hover:bg-red-700 transition-colors cursor-pointer"
              >
                <Square className="w-6 h-6 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleStartRecording()}
                aria-label="Mulai rekam instruksi suara"
                className="w-16 h-16 rounded-full bg-white border border-slate-200 text-slate-800 shadow-sm flex items-center justify-center hover:border-red-300 hover:text-red-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <Mic className="w-6 h-6" />
              </button>
            )}

            <p className="text-xs text-slate-500 leading-snug">
              {isRecording ? (
                <span className="font-semibold text-red-600 tabular-nums">
                  Merekam {formatSeconds(recordSeconds)} — Klik untuk berhenti
                </span>
              ) : (
                'Klik tombol mikrofon untuk merekam'
              )}
            </p>
          </div>

          {/* File Audio Upload Box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleAudioFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-xl border p-5 flex flex-col items-center justify-between text-center gap-4 transition-colors ${
              isDragging
                ? 'border-red-400 bg-red-50/40'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/m4a,audio/ogg,audio/webm,.mp3,.wav,.m4a"
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
              onChange={(e) => void handleAudioFile(e.target.files?.[0])}
            />
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Music className="w-4 h-4 text-slate-500" />
              <span>File Audio</span>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Pilih file audio dari perangkat"
              className="w-16 h-16 rounded-full bg-white border border-slate-200 text-slate-800 shadow-sm flex items-center justify-center hover:border-slate-400 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <Upload className="w-6 h-6" />
            </button>

            <p className="text-xs text-slate-500 leading-snug">
              Pilih atau drag audio (.mp3, .wav, .m4a)
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
