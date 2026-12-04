import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  buildGeminiPromptInstructions,
  calculateCreditCost,
  isAllowedAudioMime,
  isAllowedImageMime,
  normalizeAudioMime,
  validateBannerForm,
  type BannerFormState,
} from './src/lib/promptStudio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseConfigFile {
  projectId?: string;
}

function loadFirebaseProjectId(): string | undefined {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return undefined;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseConfigFile;
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      return raw.projectId;
    }
  } catch {
    // Ignore read errors; handled during verification check
  }
  return undefined;
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp = getApps().length
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : {});
const adminAuth = getAuth(adminApp);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface IncomingMediaPart {
  name?: string;
  mimeType: string;
  base64Data: string;
}

interface GeneratePromptBody {
  form: BannerFormState;
  logos?: IncomingMediaPart[];
  productPhotos?: IncomingMediaPart[];
  references?: IncomingMediaPart[];
  dataImages?: IncomingMediaPart[];
  audio?: IncomingMediaPart | null;
}

const MAX_BASE64_CHARS = 8_500_000; // ~6MB binary limit per attachment

function validateMediaList(
  items: unknown,
  maxCount: number,
  label: string
): { ok: true; items: IncomingMediaPart[] } | { ok: false; error: string } {
  if (items === undefined || items === null) {
    return { ok: true, items: [] };
  }
  if (!Array.isArray(items)) {
    return { ok: false, error: `Format ${label} tidak valid.` };
  }
  if (items.length > maxCount) {
    return { ok: false, error: `Maksimal ${maxCount} file untuk ${label}.` };
  }
  const validated: IncomingMediaPart[] = [];
  for (const item of items) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof (item as IncomingMediaPart).mimeType !== 'string' ||
      typeof (item as IncomingMediaPart).base64Data !== 'string'
    ) {
      return { ok: false, error: `Lampiran ${label} tidak lengkap.` };
    }
    const media = item as IncomingMediaPart;
    if (!isAllowedImageMime(media.mimeType)) {
      return {
        ok: false,
        error: `Format gambar pada ${label} harus PNG, JPG, atau WebP.`,
      };
    }
    if (media.base64Data.length === 0 || media.base64Data.length > MAX_BASE64_CHARS) {
      return {
        ok: false,
        error: `Ukuran gambar pada ${label} melebihi batas maksimal 6MB.`,
      };
    }
    validated.push(media);
  }
  return { ok: true, items: validated };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '28mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-prompt', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          error: 'Autentikasi diperlukan. Silakan masuk dengan akun Google Anda terlebih dahulu.',
        });
        return;
      }

      const idToken = authHeader.slice('Bearer '.length).trim();
      if (!idToken) {
        res.status(401).json({ error: 'Token autentikasi tidak valid.' });
        return;
      }

      let decodedToken;
      try {
        decodedToken = await adminAuth.verifyIdToken(idToken);
      } catch {
        res.status(401).json({
          error: 'Sesi login tidak valid atau telah berakhir. Silakan masuk ulang.',
        });
        return;
      }

      if (!decodedToken.email_verified) {
        res.status(403).json({
          error: 'Email akun Google Anda harus terverifikasi untuk menggunakan studio.',
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'Kunci layanan AI belum dikonfigurasi di server. Hubungi administrator studio.',
        });
        return;
      }

      const body = req.body as Partial<GeneratePromptBody> | undefined;
      if (!body || !body.form || typeof body.form !== 'object') {
        res.status(400).json({ error: 'Data formulir konfigurasi desain tidak ditemukan.' });
        return;
      }

      const logosCheck = validateMediaList(body.logos, 5, 'Upload Logo');
      if (!logosCheck.ok) {
        res.status(400).json({ error: logosCheck.error });
        return;
      }

      const productsCheck = validateMediaList(body.productPhotos, 8, 'Foto Produk');
      if (!productsCheck.ok) {
        res.status(400).json({ error: productsCheck.error });
        return;
      }

      const refsCheck = validateMediaList(body.references, 3, 'Referensi Desain');
      if (!refsCheck.ok) {
        res.status(400).json({ error: refsCheck.error });
        return;
      }

      const dataImagesCheck = validateMediaList(body.dataImages, 5, 'Data via Image');
      if (!dataImagesCheck.ok) {
        res.status(400).json({ error: dataImagesCheck.error });
        return;
      }

      let validatedAudio: IncomingMediaPart | null = null;
      if (body.audio !== undefined && body.audio !== null) {
        const rawAudio = body.audio;
        if (
          typeof rawAudio !== 'object' ||
          typeof rawAudio.mimeType !== 'string' ||
          typeof rawAudio.base64Data !== 'string'
        ) {
          res.status(400).json({ error: 'Format lampiran audio tidak valid.' });
          return;
        }
        if (!isAllowedAudioMime(rawAudio.mimeType)) {
          res.status(400).json({
            error: 'Format audio harus MP3, WAV, M4A, WebM, atau OGG.',
          });
          return;
        }
        if (rawAudio.base64Data.length === 0 || rawAudio.base64Data.length > MAX_BASE64_CHARS) {
          res.status(400).json({
            error: 'Ukuran file audio melebihi batas maksimal 6MB.',
          });
          return;
        }
        validatedAudio = {
          mimeType: normalizeAudioMime(rawAudio.mimeType),
          base64Data: rawAudio.base64Data,
        };
      }

      const hasAudio = Boolean(validatedAudio);
      const hasDataImages = dataImagesCheck.items.length > 0;
      const formValidation = validateBannerForm(body.form, { hasAudio, hasDataImages });
      if (!formValidation.valid) {
        res.status(400).json({
          error: formValidation.firstErrorMessage || 'Data formulir tidak lengkap.',
        });
        return;
      }

      const briefText = buildGeminiPromptInstructions(body.form, {
        logoCount: logosCheck.items.length,
        productPhotoCount: productsCheck.items.length,
        referenceCount: refsCheck.items.length,
        dataImageCount: dataImagesCheck.items.length,
        hasAudio,
      });

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      logosCheck.items.forEach((item, idx) => {
        parts.push({ text: `[ASET LOGO #${idx + 1}: ${item.name || 'logo'}]` });
        parts.push({ inlineData: { mimeType: item.mimeType, data: item.base64Data } });
      });

      productsCheck.items.forEach((item, idx) => {
        parts.push({ text: `[FOTO PRODUK #${idx + 1}: ${item.name || 'produk'}]` });
        parts.push({ inlineData: { mimeType: item.mimeType, data: item.base64Data } });
      });

      refsCheck.items.forEach((item, idx) => {
        parts.push({ text: `[REFERENSI GAYA DESAIN #${idx + 1}]` });
        parts.push({ inlineData: { mimeType: item.mimeType, data: item.base64Data } });
      });

      dataImagesCheck.items.forEach((item, idx) => {
        parts.push({
          text: `[DATA VIA IMAGE #${idx + 1} — Ekstrak semua teks, chat, harga, atau sketsa di dalamnya]`,
        });
        parts.push({ inlineData: { mimeType: item.mimeType, data: item.base64Data } });
      });

      if (validatedAudio) {
        parts.push({
          text: '[INSTRUKSI AUDIO — Transkrip dan ikuti seluruh arahan lisan pengguna dari rekaman ini]',
        });
        parts.push({
          inlineData: { mimeType: validatedAudio.mimeType, data: validatedAudio.base64Data },
        });
      }

      parts.push({ text: briefText });

      const systemInstruction = `Anda adalah Creative Director & Senior Graphic Designer di studio "Akbar Design".
Tugas Anda adalah merumuskan PROMPT DESAIN BANNER yang sangat presisi, terstruktur, siap cetak/publikasi, dan mudah dieksekusi oleh AI Image Generator modern (seperti Gemini Image, Ideogram, Midjourney) maupun desainer grafis manusia.

Aturan penyusunan:
1. Analisa seluruh teks formulir 7 bagian, gambar aset (logo, produk, referensi gaya, screenshot chat/sketsa pada Data via Image), dan instruksi lisan audio bila ada.
2. Pada "promptIndonesia": tulis prompt master lengkap berbahasa Indonesia yang mendeskripsikan:
   - Konsep & mood visual banner, orientasi & rasio ukuran
   - Hirarki tipografi yang jelas (Judul Utama paling menonjol, Sub-judul, Deskripsi/Daftar Produk, Slogan)
   - Komposisi tata letak (penempatan logo, foto produk, latar belakang, aksen visual)
   - Palet warna dominan & kontras keterbacaan
   - Panel kontak & alamat di bagian footer/zona aman banner secara rapi dengan ikon masing-masing
3. Pada "promptEnglish": tulis satu prompt berbahasa Inggris yang padat, sinematik, dan presisi untuk AI image generator, mempertahankan teks kutipan banner yang akurat dalam bahasa Indonesia (diapit tanda kutip ganda) agar teks pada banner tidak salah eja, serta menjelaskan lighting, material, layout grid, dan color palette.
4. Pada "layoutNotes": berikan catatan ringkas pembagian grid/zona desain (Zona Atas/Logo, Zona Fokus/Produk & Headline, Zona Info/Harga, Panel Kontak Bawah) dalam poin-poin rapi.
5. Pada "extractedSummary": jika pengguna melampirkan Audio atau Data via Image, tuliskan ringkasan poin penting yang berhasil diekstrak; jika tidak ada, kembalikan string kosong "".`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              promptIndonesia: {
                type: Type.STRING,
                description: 'Prompt desain banner lengkap berbahasa Indonesia.',
              },
              promptEnglish: {
                type: Type.STRING,
                description: 'Prompt siap pakai berbahasa Inggris untuk AI generator.',
              },
              layoutNotes: {
                type: Type.STRING,
                description: 'Panduan hirarki informasi, grid tata letak, dan warna.',
              },
              extractedSummary: {
                type: Type.STRING,
                description: 'Ringkasan data yang diekstrak dari audio atau gambar.',
              },
            },
            required: ['promptIndonesia', 'promptEnglish', 'layoutNotes', 'extractedSummary'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Model AI mengembalikan respons kosong. Silakan coba rumuskan ulang.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        promptIndonesia: string;
        promptEnglish: string;
        layoutNotes: string;
        extractedSummary: string;
      };

      const creditsUsed = calculateCreditCost({ hasAudio, hasDataImages });

      res.json({
        ok: true,
        result: {
          promptIndonesia: parsed.promptIndonesia,
          promptEnglish: parsed.promptEnglish,
          layoutNotes: parsed.layoutNotes || '',
          extractedSummary: parsed.extractedSummary || '',
          creditsUsed,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Error in /api/generate-prompt:', msg);
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'Kuota permintaan AI sedang penuh. Mohon tunggu sejenak dan coba lagi.',
        });
        return;
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(500).json({
          error: 'Konfigurasi kunci API Gemini bermasalah. Silakan periksa Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({
        error: 'Gagal merumuskan prompt banner. Pastikan koneksi stabil dan coba lagi.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Akbar Design Prompt Studio server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
