import React, { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  LogIn,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  useAuth,
  type PromptHistoryItem,
  type UserProfileData,
} from '../context/AuthContext';
import { formatRemainingDurationId } from '../lib/promptStudio';

/* 1. Sign-In Modal */
export function SignInModal({
  open,
  onClose,
  reasonMessage,
}: {
  open: boolean;
  onClose: () => void;
  reasonMessage?: string | null;
}) {
  const { signInWithGoogle, authError, clearAuthError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    clearAuthError();
    const ok = await signInWithGoogle();
    setSigningIn(false);
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog login"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/logo_a51dae05.webp"
            alt="Logo Akbar Design"
            referrerPolicy="no-referrer"
            className="h-9 w-auto object-contain rounded"
          />
          <div>
            <h2 id="signin-title" className="font-display text-lg font-bold text-slate-900">
              Masuk ke Akbar Design
            </h2>
            <p className="text-xs text-slate-500">Prompt Studio Banner</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          {reasonMessage ||
            'Masuk dengan akun Google Anda untuk merumuskan prompt lewat Gemini AI, menyimpan riwayat desain, dan mendapatkan 40 Kredit awal.'}
        </p>

        {authError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700"
          >
            {authError}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleGoogleLogin()}
            className="w-full py-3 px-4 rounded-xl bg-[#111827] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors cursor-pointer"
          >
            Nanti Saja
          </button>
        </div>
      </div>
    </div>
  );
}

/* 2. Prompt History Modal */
export function HistoryModal({
  open,
  onClose,
  onSelectPrompt,
}: {
  open: boolean;
  onClose: () => void;
  onSelectPrompt: (item: PromptHistoryItem) => void;
}) {
  const { history, deletePromptHistory } = useAuth();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="history-title" className="font-display text-lg font-bold text-slate-900">
              Riwayat Prompt Desain
            </h2>
            <p className="text-xs text-slate-500">
              Klik salah satu riwayat untuk memuat hasilnya ke panel output.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat prompt"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {history.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">Belum ada riwayat prompt</p>
              <p className="text-xs text-slate-500">
                Prompt yang Anda rumuskan akan tersimpan otomatis di akun Anda.
              </p>
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition-colors flex items-start justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectPrompt(item);
                    onClose();
                  }}
                  className="text-left flex-1 min-w-0 space-y-1 cursor-pointer"
                >
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>{item.orientation}</span>
                    {item.theme && (
                      <>
                        <span aria-hidden="true">&middot;</span>
                        <span>{item.theme}</span>
                      </>
                    )}
                    <span aria-hidden="true">&middot;</span>
                    <span>-{item.creditsUsed} Kredit</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>
                      {new Date(item.createdAtMs).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void deletePromptHistory(item.id)}
                  aria-label={`Hapus riwayat ${item.title}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* 3. Admin Credit Management Modal */
export function AdminCreditModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { isAdmin, fetchAllUsersForAdmin, adminUpdateUserCredits } = useAuth();
  const [usersList, setUsersList] = useState<UserProfileData[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [creditEdits, setCreditEdits] = useState<Record<string, number>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !isAdmin) return;
    setLoading(true);
    fetchAllUsersForAdmin()
      .then((list) => {
        setUsersList(list);
        const map: Record<string, number> = {};
        list.forEach((u) => {
          map[u.uid] = u.credits;
        });
        setCreditEdits(map);
      })
      .finally(() => setLoading(false));
  }, [open, isAdmin, fetchAllUsersForAdmin]);

  if (!open || !isAdmin) return null;

  const handleSaveUser = async (target: UserProfileData, extraDays = 0) => {
    setSavingUid(target.uid);
    setSavedNotice(null);
    const nextCredits = creditEdits[target.uid] ?? target.credits;
    const baseMs = Math.max(Date.now(), target.activeUntilMs);
    const nextActiveUntil = baseMs + extraDays * 24 * 60 * 60 * 1000;
    try {
      await adminUpdateUserCredits(
        target.uid,
        nextCredits,
        nextActiveUntil,
        extraDays > 0 ? `Top-up & Perpanjang ${extraDays} hari oleh Admin` : 'Update Kredit Admin'
      );
      setUsersList((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? { ...u, credits: nextCredits, activeUntilMs: nextActiveUntil }
            : u
        )
      );
      setSavedNotice(`Kredit ${target.displayName} diperbarui.`);
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-red-600" />
            <div>
              <h2 id="admin-title" className="font-display text-lg font-bold text-slate-900">
                Panel Kredit Pengguna (Admin)
              </h2>
              <p className="text-xs text-slate-500">
                Kelola saldo kredit dan masa aktif pengguna Akbar Design.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel admin"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {savedNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{savedNotice}</span>
            </div>
          )}

          {loading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Memuat daftar pengguna...</p>
          ) : usersList.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">Belum ada pengguna terdaftar.</p>
          ) : (
            usersList.map((u) => (
              <div
                key={u.uid}
                className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900 truncate">{u.displayName}</p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                  <p className="text-xs text-emerald-700 tabular-nums">
                    Masa aktif: {formatRemainingDurationId(u.activeUntilMs)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="sr-only" htmlFor={`credits-${u.uid}`}>
                    Kredit untuk {u.displayName}
                  </label>
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    <input
                      id={`credits-${u.uid}`}
                      type="number"
                      min={0}
                      max={100000}
                      value={creditEdits[u.uid] ?? u.credits}
                      onChange={(e) =>
                        setCreditEdits((prev) => ({
                          ...prev,
                          [u.uid]: Number(e.target.value || 0),
                        }))
                      }
                      className="w-20 bg-transparent text-sm font-mono font-semibold text-slate-900 focus:outline-none tabular-nums"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingUid === u.uid}
                    onClick={() => void handleSaveUser(u, 0)}
                    className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Simpan
                  </button>

                  <button
                    type="button"
                    disabled={savingUid === u.uid}
                    onClick={() => void handleSaveUser(u, 30)}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  >
                    +30 Hari
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* 4. Privacy & Terms Modal */
export function PolicyModal({
  type,
  onClose,
}: {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}) {
  if (!type) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="policy-title" className="font-display text-lg font-bold text-slate-900">
          {type === 'privacy' ? 'Kebijakan Privasi' : 'Syarat & Ketentuan'}
        </h2>

        {type === 'privacy' ? (
          <div className="text-sm text-slate-600 space-y-2.5 leading-relaxed">
            <p>
              Akbar Design — Prompt Studio Banner menyimpan informasi akun dasar (nama, email terverifikasi, saldo kredit, dan riwayat teks prompt) secara aman di Firebase Firestore untuk keperluan autentikasi dan layanan studio.
            </p>
            <p>
              File logo, foto produk, rekaman audio, dan gambar referensi yang Anda unggah hanya diproses sementara oleh server untuk merumuskan prompt desain via Gemini AI dan tidak dipublikasikan kepada pihak lain.
            </p>
          </div>
        ) : (
          <div className="text-sm text-slate-600 space-y-2.5 leading-relaxed">
            <p>
              Setiap perumusan prompt desain standar menggunakan 1 Kredit. Penggunaan fitur tambahan Instruksi Audio dikenakan +3 Kredit, dan fitur Data via Image dikenakan +2 Kredit.
            </p>
            <p>
              Kredit hanya dipotong apabila Gemini AI berhasil merumuskan output prompt desain. Pengguna bertanggung jawab atas hak penggunaan aset logo dan foto produk yang diunggah.
            </p>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
