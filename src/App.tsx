import React, { useMemo, useState } from 'react';
import { AuthProvider, useAuth, type PromptHistoryItem } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeaderBar } from './components/HeaderBar';
import { StudioForm } from './components/StudioForm';
import { PromptOutputPanel } from './components/PromptOutputPanel';
import { FeaturePillarsAndFooter } from './components/FeaturePillarsAndFooter';
import {
  AdminCreditModal,
  HistoryModal,
  PolicyModal,
  SignInModal,
} from './components/StudioModals';
import {
  calculateCreditCost,
  INITIAL_FORM_STATE,
  validateBannerForm,
  type BannerFormState,
  type GeneratedPromptOutput,
  type MediaAttachment,
} from './lib/promptStudio';

function PromptStudioWorkspace() {
  const { user, profile, recordPromptAndDeductCredits } = useAuth();

  const [form, setForm] = useState<BannerFormState>(INITIAL_FORM_STATE);
  const [logos, setLogos] = useState<MediaAttachment[]>([]);
  const [productPhotos, setProductPhotos] = useState<MediaAttachment[]>([]);
  const [references, setReferences] = useState<MediaAttachment[]>([]);
  const [dataImages, setDataImages] = useState<MediaAttachment[]>([]);
  const [audio, setAudio] = useState<MediaAttachment | null>(null);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [output, setOutput] = useState<GeneratedPromptOutput | null>(null);

  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInReason, setSignInReason] = useState<string | null>(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [policyModalType, setPolicyModalType] = useState<'privacy' | 'terms' | null>(null);

  const totalCreditCost = useMemo(
    () =>
      calculateCreditCost({
        hasAudio: Boolean(audio),
        hasDataImages: dataImages.length > 0,
      }),
    [audio, dataImages.length]
  );

  const handleUpdateField = <K extends keyof BannerFormState>(
    field: K,
    value: BannerFormState[K]
  ) => {
    setValidationError(null);
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleMediaError = (msg: string) => {
    setMediaNotice(msg);
  };

  const handleResetAll = () => {
    setForm(INITIAL_FORM_STATE);
    setLogos([]);
    setProductPhotos([]);
    setReferences([]);
    setDataImages([]);
    setAudio(null);
    setValidationError(null);
    setMediaNotice(null);
    setGenerationError(null);
  };

  const handleGeneratePrompt = async () => {
    setValidationError(null);
    setMediaNotice(null);
    setGenerationError(null);

    const hasAudio = Boolean(audio);
    const hasDataImages = dataImages.length > 0;
    const validation = validateBannerForm(form, { hasAudio, hasDataImages });

    if (!validation.valid) {
      setValidationError(
        validation.firstErrorMessage || 'Lengkapi data yang diperlukan terlebih dahulu.'
      );
      return;
    }

    if (!user) {
      setSignInReason(
        'Silakan masuk dengan akun Google Anda untuk merumuskan prompt banner menggunakan Gemini AI.'
      );
      setSignInModalOpen(true);
      return;
    }

    if (profile && profile.activeUntilMs <= Date.now()) {
      setGenerationError(
        'Masa aktif studio Anda telah berakhir. Hubungi admin Akbar Design untuk perpanjangan.'
      );
      return;
    }

    if (profile && profile.credits < totalCreditCost) {
      setGenerationError(
        `Saldo kredit Anda (${profile.credits} Kredit) tidak mencukupi. Dibutuhkan ${totalCreditCost} Kredit untuk konfigurasi ini.`
      );
      return;
    }

    setIsGenerating(true);

    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          form,
          logos: logos.map(({ name, mimeType, base64Data }) => ({
            name,
            mimeType,
            base64Data,
          })),
          productPhotos: productPhotos.map(({ name, mimeType, base64Data }) => ({
            name,
            mimeType,
            base64Data,
          })),
          references: references.map(({ name, mimeType, base64Data }) => ({
            name,
            mimeType,
            base64Data,
          })),
          dataImages: dataImages.map(({ name, mimeType, base64Data }) => ({
            name,
            mimeType,
            base64Data,
          })),
          audio: audio
            ? {
                name: audio.name,
                mimeType: audio.mimeType,
                base64Data: audio.base64Data,
              }
            : null,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        result?: GeneratedPromptOutput;
      };

      if (!response.ok || !data.ok || !data.result) {
        setGenerationError(
          data.error || 'Gagal merumuskan prompt dari server. Silakan coba lagi.'
        );
        return;
      }

      setOutput(data.result);

      await recordPromptAndDeductCredits({
        title: form.judulUtama.trim() || 'Prompt Multimodal Banner',
        subtitle: form.subJudul.trim() || undefined,
        orientation: form.orientasi,
        theme: form.temaDesain || undefined,
        usedAudio: hasAudio,
        usedImageExtract: hasDataImages,
        output: data.result,
      });
    } catch (err) {
      console.error('Prompt generation failed:', err);
      setGenerationError(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan jaringan saat menghubungi server.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectHistory = (item: PromptHistoryItem) => {
    setGenerationError(null);
    setOutput({
      promptIndonesia: item.promptIndonesia,
      promptEnglish: item.promptEnglish,
      layoutNotes: item.layoutNotes,
      extractedSummary: item.extractedSummary,
      creditsUsed: item.creditsUsed,
    });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#111827]">
      <HeaderBar
        onOpenSignIn={() => {
          setSignInReason(null);
          setSignInModalOpen(true);
        }}
        onOpenHistory={() => setHistoryModalOpen(true)}
        onOpenAdmin={() => setAdminModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <StudioForm
              form={form}
              logos={logos}
              productPhotos={productPhotos}
              references={references}
              dataImages={dataImages}
              audio={audio}
              totalCreditCost={totalCreditCost}
              validationError={validationError}
              mediaNotice={mediaNotice}
              isGenerating={isGenerating}
              onUpdateField={handleUpdateField}
              onAddLogos={(items) => {
                setMediaNotice(null);
                setLogos((prev) => [...prev, ...items]);
              }}
              onRemoveLogo={(id) =>
                setLogos((prev) => prev.filter((item) => item.id !== id))
              }
              onAddProductPhotos={(items) => {
                setMediaNotice(null);
                setProductPhotos((prev) => [...prev, ...items]);
              }}
              onRemoveProductPhoto={(id) =>
                setProductPhotos((prev) => prev.filter((item) => item.id !== id))
              }
              onAddReferences={(items) => {
                setMediaNotice(null);
                setReferences((prev) => [...prev, ...items]);
              }}
              onRemoveReference={(id) =>
                setReferences((prev) => prev.filter((item) => item.id !== id))
              }
              onAddDataImages={(items) => {
                setMediaNotice(null);
                setValidationError(null);
                setDataImages((prev) => [...prev, ...items]);
              }}
              onRemoveDataImage={(id) =>
                setDataImages((prev) => prev.filter((item) => item.id !== id))
              }
              onChangeAudio={(nextAudio) => {
                setMediaNotice(null);
                setValidationError(null);
                setAudio(nextAudio);
              }}
              onMediaError={handleMediaError}
              onSubmit={() => void handleGeneratePrompt()}
              onResetAll={handleResetAll}
            />
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <PromptOutputPanel
              output={output}
              isGenerating={isGenerating}
              errorMessage={generationError}
              onRetry={() => void handleGeneratePrompt()}
            />
          </div>
        </div>
      </main>

      <FeaturePillarsAndFooter onOpenPolicy={setPolicyModalType} />

      <SignInModal
        open={signInModalOpen}
        onClose={() => setSignInModalOpen(false)}
        reasonMessage={signInReason}
      />
      <HistoryModal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        onSelectPrompt={handleSelectHistory}
      />
      <AdminCreditModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
      />
      <PolicyModal
        type={policyModalType}
        onClose={() => setPolicyModalType(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PromptStudioWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
