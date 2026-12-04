import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  DEFAULT_STARTING_CREDITS,
  type GeneratedPromptOutput,
} from '../lib/promptStudio';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  credits: number;
  role: 'user' | 'admin';
  activeUntilMs: number;
}

export interface PromptHistoryItem extends GeneratedPromptOutput {
  id: string;
  userId: string;
  title: string;
  subtitle?: string;
  orientation: string;
  theme?: string;
  usedAudio: boolean;
  usedImageExtract: boolean;
  createdAtMs: number;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileData | null;
  history: PromptHistoryItem[];
  authLoading: boolean;
  authError: string | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
  recordPromptAndDeductCredits: (input: {
    title: string;
    subtitle?: string;
    orientation: string;
    theme?: string;
    usedAudio: boolean;
    usedImageExtract: boolean;
    output: GeneratedPromptOutput;
  }) => Promise<void>;
  deletePromptHistory: (promptId: string) => Promise<void>;
  fetchAllUsersForAdmin: () => Promise<UserProfileData[]>;
  adminUpdateUserCredits: (
    targetUid: string,
    newCredits: number,
    newActiveUntilMs: number,
    reason: string
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function generateSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${random}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [history, setHistory] = useState<PromptHistoryItem[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const isAdmin = Boolean(
    user?.email && user.emailVerified && user.email === ADMIN_EMAIL
  );

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubHistory: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubHistory) {
        unsubHistory();
        unsubHistory = null;
      }

      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setHistory([]);
        setAuthLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', currentUser.uid);
        let existingSnap;
        try {
          existingSnap = await getDoc(userRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${currentUser.uid}`);
        }

        if (!existingSnap.exists()) {
          const initialActiveUntil = Timestamp.fromMillis(
            Date.now() + 84 * 24 * 60 * 60 * 1000
          );
          const payload: Record<string, unknown> = {
            uid: currentUser.uid,
            displayName: (currentUser.displayName || currentUser.email || 'Pengguna').slice(0, 100),
            email: (currentUser.email || '').slice(0, 150),
            credits: DEFAULT_STARTING_CREDITS,
            role: 'user',
            activeUntil: initialActiveUntil,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (currentUser.photoURL) {
            payload.photoURL = currentUser.photoURL.slice(0, 500);
          }

          try {
            await setDoc(userRef, payload);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${currentUser.uid}`);
          }
        }

        unsubProfile = onSnapshot(
          userRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              const activeUntilTs = data.activeUntil as Timestamp | undefined;
              setProfile({
                uid: String(data.uid || currentUser.uid),
                displayName: String(data.displayName || 'Pengguna'),
                email: String(data.email || ''),
                photoURL: data.photoURL ? String(data.photoURL) : undefined,
                credits: typeof data.credits === 'number' ? data.credits : 0,
                role: data.role === 'admin' ? 'admin' : 'user',
                activeUntilMs: activeUntilTs ? activeUntilTs.toMillis() : Date.now(),
              });
            }
            setAuthLoading(false);
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${currentUser.uid}`);
          }
        );

        const promptsQuery = query(
          collection(db, 'prompts'),
          where('userId', '==', currentUser.uid),
          limit(50)
        );
        unsubHistory = onSnapshot(
          promptsQuery,
          (snapshot) => {
            const items: PromptHistoryItem[] = snapshot.docs.map((d) => {
              const data = d.data();
              const createdAtTs = data.createdAt as Timestamp | undefined;
              return {
                id: d.id,
                userId: String(data.userId || ''),
                title: String(data.title || 'Tanpa Judul'),
                subtitle: data.subtitle ? String(data.subtitle) : undefined,
                orientation: String(data.orientation || 'Landscape'),
                theme: data.theme ? String(data.theme) : undefined,
                creditsUsed: typeof data.creditsUsed === 'number' ? data.creditsUsed : 1,
                usedAudio: Boolean(data.usedAudio),
                usedImageExtract: Boolean(data.usedImageExtract),
                promptIndonesia: String(data.promptIndonesia || ''),
                promptEnglish: String(data.promptEnglish || ''),
                layoutNotes: String(data.layoutNotes || ''),
                extractedSummary: String(data.extractedSummary || ''),
                createdAtMs: createdAtTs ? createdAtTs.toMillis() : Date.now(),
              };
            });
            items.sort((a, b) => b.createdAtMs - a.createdAtMs);
            setHistory(items);
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'prompts');
          }
        );
      } catch (err) {
        console.error('Auth initialization error:', err);
        setAuthError('Gagal memuat data akun. Silakan coba masuk kembali.');
        setAuthLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubHistory) unsubHistory();
    };
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        return false;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Popup login diblokir oleh browser. Izinkan popup untuk melanjutkan.');
      } else {
        setAuthError('Gagal masuk dengan Google. Silakan coba lagi.');
      }
      return false;
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const clearAuthError = () => setAuthError(null);

  const recordPromptAndDeductCredits: AuthContextValue['recordPromptAndDeductCredits'] = async ({
    title,
    subtitle,
    orientation,
    theme,
    usedAudio,
    usedImageExtract,
    output,
  }) => {
    if (!user) {
      throw new Error('Pengguna belum masuk.');
    }
    const cost = Math.max(1, Math.min(6, output.creditsUsed));
    const userRef = doc(db, 'users', user.uid);
    const promptRef = doc(db, 'prompts', generateSafeId('prm'));
    const txRef = doc(db, 'creditTransactions', generateSafeId('ctx'));

    try {
      await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Profil pengguna tidak ditemukan.');
        }
        const currentCredits = Number(userSnap.data().credits || 0);
        if (currentCredits < cost) {
          throw new Error('Saldo kredit tidak mencukupi untuk pemotongan.');
        }
        const nextCredits = currentCredits - cost;

        tx.update(userRef, {
          credits: nextCredits,
          updatedAt: serverTimestamp(),
        });

        const promptPayload: Record<string, unknown> = {
          userId: user.uid,
          title: (title.trim() || 'Prompt Banner').slice(0, 140),
          orientation: (orientation || 'Landscape').slice(0, 40),
          creditsUsed: cost,
          usedAudio,
          usedImageExtract,
          promptIndonesia: output.promptIndonesia.slice(0, 12000),
          promptEnglish: output.promptEnglish.slice(0, 12000),
          createdAt: serverTimestamp(),
        };
        if (subtitle && subtitle.trim()) {
          promptPayload.subtitle = subtitle.trim().slice(0, 200);
        }
        if (theme && theme.trim()) {
          promptPayload.theme = theme.trim().slice(0, 80);
        }
        if (output.layoutNotes && output.layoutNotes.trim()) {
          promptPayload.layoutNotes = output.layoutNotes.trim().slice(0, 6000);
        }
        if (output.extractedSummary && output.extractedSummary.trim()) {
          promptPayload.extractedSummary = output.extractedSummary.trim().slice(0, 4000);
        }

        tx.set(promptRef, promptPayload);

        tx.set(txRef, {
          userId: user.uid,
          delta: -cost,
          reason: `Generate Prompt: ${(title.trim() || 'Banner').slice(0, 120)}`,
          balanceAfter: nextCredits,
          createdAt: serverTimestamp(),
        });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const deletePromptHistory = async (promptId: string) => {
    try {
      await deleteDoc(doc(db, 'prompts', promptId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `prompts/${promptId}`);
    }
  };

  const fetchAllUsersForAdmin = async (): Promise<UserProfileData[]> => {
    if (!isAdmin) return [];
    try {
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map((d) => {
        const data = d.data();
        const activeUntilTs = data.activeUntil as Timestamp | undefined;
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Pengguna'),
          email: String(data.email || ''),
          photoURL: data.photoURL ? String(data.photoURL) : undefined,
          credits: typeof data.credits === 'number' ? data.credits : 0,
          role: data.role === 'admin' ? 'admin' : 'user',
          activeUntilMs: activeUntilTs ? activeUntilTs.toMillis() : Date.now(),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  };

  const adminUpdateUserCredits = async (
    targetUid: string,
    newCredits: number,
    newActiveUntilMs: number,
    reason: string
  ) => {
    if (!isAdmin) {
      throw new Error('Akses khusus administrator.');
    }
    const targetRef = doc(db, 'users', targetUid);
    const txRef = doc(db, 'creditTransactions', generateSafeId('adm'));
    try {
      const snap = await getDoc(targetRef);
      const prevCredits = snap.exists() ? Number(snap.data().credits || 0) : 0;
      const safeCredits = Math.max(0, Math.min(100000, Math.round(newCredits)));
      const delta = safeCredits - prevCredits;

      const batch = writeBatch(db);
      batch.update(targetRef, {
        credits: safeCredits,
        activeUntil: Timestamp.fromMillis(newActiveUntilMs),
        updatedAt: serverTimestamp(),
      });
      if (delta !== 0) {
        batch.set(txRef, {
          userId: targetUid,
          delta: Math.max(-6, Math.min(10000, delta)),
          reason: (reason || 'Penyesuaian Kredit Admin').slice(0, 200),
          balanceAfter: safeCredits,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        history,
        authLoading,
        authError,
        isAdmin,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
        recordPromptAndDeductCredits,
        deletePromptHistory,
        fetchAllUsersForAdmin,
        adminUpdateUserCredits,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
