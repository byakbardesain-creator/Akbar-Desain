import React, { useState } from 'react';
import { Check, Copy, FileText, Sparkles } from 'lucide-react';
import type { GeneratedPromptOutput } from '../lib/promptStudio';

interface PromptOutputPanelProps {
  output: GeneratedPromptOutput | null;
  isGenerating: boolean;
  errorMessage: string | null;
  onRetry?: () => void;
}

type OutputTab = 'id' | 'en' | 'layout' | 'extracted';

export function PromptOutputPanel({
  output,
  isGenerating,
  errorMessage,
  onRetry,
}: PromptOutputPanelProps) {
  const [activeTab, setActiveTab] = useState<OutputTab>('id');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const getActiveText = () => {
    if (!output) return '';
    if (activeTab === 'en') return output.promptEnglish;
    if (activeTab === 'layout') return output.layoutNotes;
    if (activeTab === 'extracted') return output.extractedSummary;
    return output.promptIndonesia;
  };

  return (
    <aside aria-label="Prompt Output" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-xs font-semibold tracking-widest uppercase text-slate-500">
          Prompt Output
        </h2>
        {output && (
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            -{output.creditsUsed} Kredit terpakai
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-[#16171A] text-zinc-100 border border-zinc-800 shadow-lg overflow-hidden min-h-[420px] flex flex-col">
        {isGenerating ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-zinc-800/90 flex items-center justify-center text-red-400">
              <Sparkles className="w-5 h-5 animate-spin" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-white">
                Merumuskan Prompt Desain...
              </p>
              <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                Gemini sedang menganalisis teks, referensi visual, dan arahan Anda menjadi struktur prompt presisi.
              </p>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-11 h-11 rounded-full bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-red-300">Gagal Merumuskan Prompt</p>
            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">{errorMessage}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-1 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                Coba Lagi
              </button>
            )}
          </div>
        ) : !output ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center text-zinc-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-base font-semibold text-white">
                Menunggu Input
              </p>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-xs leading-relaxed">
                Lengkapi formulir di sebelah kiri untuk merumuskan prompt yang presisi.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            {/* Output Tabs */}
            <div className="flex items-center gap-1 p-2 border-b border-zinc-800 bg-zinc-900/60 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('id')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'id'
                    ? 'bg-zinc-100 text-zinc-900'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Prompt Indonesia
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'en'
                    ? 'bg-zinc-100 text-zinc-900'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Image AI (EN)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('layout')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'layout'
                    ? 'bg-zinc-100 text-zinc-900'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Panduan Layout
              </button>
              {output.extractedSummary && (
                <button
                  type="button"
                  onClick={() => setActiveTab('extracted')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'extracted'
                      ? 'bg-zinc-100 text-zinc-900'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Ekstraksi Data
                </button>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 p-5 overflow-y-auto max-h-[540px]">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs sm:text-[13px] leading-relaxed text-zinc-200 tracking-[0.01em]">
                {getActiveText() || 'Tidak ada catatan tambahan pada bagian ini.'}
              </pre>
            </div>

            {/* Footer Copy Bar */}
            <div className="p-3 border-t border-zinc-800 bg-zinc-900/70 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void handleCopy(getActiveText(), 'active')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-zinc-900 hover:bg-zinc-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'active' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Tab Ini</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    `[PROMPT INDONESIA]\n${output.promptIndonesia}\n\n[IMAGE AI PROMPT (EN)]\n${output.promptEnglish}\n\n[PANDUAN LAYOUT]\n${output.layoutNotes}`,
                    'all'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-700 text-zinc-200 hover:bg-zinc-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'all' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Semua Tersalin</span>
                  </>
                ) : (
                  <span>Salin Semua</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
