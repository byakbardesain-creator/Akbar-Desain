import React from 'react';
import { Image as ImageIcon, Palette, Type as TypeIcon } from 'lucide-react';

interface FeaturePillarsAndFooterProps {
  onOpenPolicy: (type: 'privacy' | 'terms') => void;
}

export function FeaturePillarsAndFooter({ onOpenPolicy }: FeaturePillarsAndFooterProps) {
  return (
    <div className="mt-16 border-t border-slate-200/80 pt-12 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* 3 Design Pillars */}
        <section
          aria-label="Keunggulan Sistem"
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          <div className="space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-slate-600 shrink-0" />
              <span>Desain Terpadu</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sistem ini memastikan setiap elemen desain, mulai dari warna primer hingga elemen pendukung, bekerja secara sinkron untuk audiens target Anda.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <TypeIcon className="w-4 h-4 text-slate-600 shrink-0" />
              <span>Hirarki Informasi</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tipografi tidak hanya tentang font, tapi tentang bagaimana audiens membaca informasi dari yang terpenting hingga detail terkecil.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-slate-600 shrink-0" />
              <span>Multimodal Input</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mendukung upload aset visual untuk membantu AI memahami aset nyata yang Anda miliki guna hasil yang lebih kontekstual.
            </p>
          </div>
        </section>

        {/* Clean Footer */}
        <footer className="pt-8 border-t border-slate-200/70 flex flex-col items-center text-center gap-2 text-xs tracking-wider text-slate-500">
          <p className="font-semibold text-slate-600 uppercase">
            &copy; 2026 AKBAR DESIGN — PROMPT STUDIO BANNER
          </p>
          <p className="uppercase">MADE WITH PRECISION FOR DESIGNERS</p>
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenPolicy('privacy')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors cursor-pointer uppercase"
            >
              Kebijakan Privasi
            </button>
            <span aria-hidden="true">&middot;</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('terms')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors cursor-pointer uppercase"
            >
              Syarat &amp; Ketentuan
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
