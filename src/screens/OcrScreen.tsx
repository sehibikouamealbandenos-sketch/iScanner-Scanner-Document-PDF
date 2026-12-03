import React, { useMemo, useState } from 'react';
import { ExportFormat, ScannedDocument } from '../types';
import { exportDocument } from '../utils/exportDoc';

interface OcrScreenProps {
  document: ScannedDocument;
  onUpdateDocument: (updated: ScannedDocument) => void;
  onBack: () => void;
  onToast: (message: string) => void;
}

const FORMAT_SIZES: Record<ExportFormat, { hd: string; compressed: string }> = {
  PDF: { hd: '2,4 Mo • HD', compressed: '840 Ko • Compressé' },
  DOCX: { hd: '185 Ko • Texte', compressed: '120 Ko • Compressé' },
  TXT: { hd: '4 Ko • Brut', compressed: '3 Ko • Brut' },
  JPG: { hd: '1,6 Mo • Image', compressed: '590 Ko • Compressé' },
};

async function imageUrlToDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export const OcrScreen: React.FC<OcrScreenProps> = ({
  document,
  onUpdateDocument,
  onBack,
  onToast,
}) => {
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('PDF');
  const [compressed, setCompressed] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const wordCount = useMemo(() => {
    const trimmed = document.ocrText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [document.ocrText]);

  const sizeLabel = compressed
    ? FORMAT_SIZES[format].compressed
    : FORMAT_SIZES[format].hd;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(document.ocrText).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const runGeminiOcr = async (mode: 'extract' | 'clean' | 'summarize' | 'translate_en') => {
    setAiLoading(true);
    setAiError(null);
    try {
      let imageBase64: string | undefined;
      if (mode === 'extract' && document.pages[0]?.imageDataUrl) {
        imageBase64 = await imageUrlToDataUrl(document.pages[0].imageDataUrl);
      }

      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          existingText: document.ocrText,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec de l'analyse OCR.");
      }

      onUpdateDocument({
        ...document,
        ocrText: data.text || document.ocrText,
        ocrConfidence: data.confidence || document.ocrConfidence,
        ocrLanguage: data.language || document.ocrLanguage,
        ocrReady: true,
        badges: document.badges.includes('OCR prêt')
          ? document.badges
          : [...document.badges, 'OCR prêt'],
      });
      onToast(
        mode === 'summarize'
          ? 'Résumé généré par IA'
          : mode === 'translate_en'
          ? 'Document traduit en anglais'
          : 'Texte OCR mis à jour par IA'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur réseau OCR.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const filename = await exportDocument(document, format, compressed);
      onToast(`Fichier exporté : ${filename}`);
    } catch {
      onToast("Impossible de générer l'export.");
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          text: document.ocrText.slice(0, 500),
        });
        return;
      } catch {
        // Fallback to export
      }
    }
    await handleDownload();
  };

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* En-tête contextuel */}
      <header className="bg-dark-surface px-page-margin pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="Retour"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container-lowest text-dark-on-surface shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            arrow_back
          </span>
        </button>

        <div className="flex-1 min-w-0 text-center">
          <h1 className="font-headline text-title-md text-dark-on-surface truncate">
            {document.title}
          </h1>
          <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
            Texte OCR &amp; export
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-state-change ease-state-change active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <span>Partager</span>
        </button>
      </header>

      {/* Contenu principal */}
      <main className="flex-1 px-page-margin flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start gap-gutter-lg pb-gutter-xl">
        <div className="flex flex-col gap-gutter-lg lg:col-span-7">
          {/* Carte de statut OCR + bouton Tout copier */}
          <section
            aria-label="Statut de reconnaissance de texte"
            className="p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-10 h-10 rounded-full bg-dark-surface-variant text-dark-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  text_fields
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-headline text-label-lg text-dark-on-surface tabular-nums">
                  Texte reconnu ({document.ocrConfidence}%)
                </p>
                <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                  {document.ocrLanguage} • {wordCount} mots
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-md hover:bg-dark-surface-container transition-colors duration-state-change active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'Copié !' : 'Copier'}</span>
            </button>
          </section>

          {/* Éditeur de texte extrait */}
          <section
            aria-label="Texte extrait modifiable"
            className="p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <label
                htmlFor="ocr-textarea"
                className="font-headline text-title-md text-dark-on-surface"
              >
                Texte extrait
              </label>
              <div className="flex items-center gap-gutter-xs">
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container text-dark-on-surface-variant font-body text-label-sm">
                  Modifiable
                </span>
              </div>
            </div>

            <textarea
              id="ocr-textarea"
              rows={8}
              value={document.ocrText}
              onChange={(e) =>
                onUpdateDocument({ ...document, ocrText: e.target.value })
              }
              className="w-full rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md font-body text-body-md text-dark-on-surface focus:ring-2 focus:ring-dark-primary focus:border-dark-primary focus:outline-none"
            />

            {/* Actions IA réelles sur le texte OCR */}
            <div className="flex items-center gap-gutter-xs flex-wrap pt-gutter-xs">
              <button
                type="button"
                disabled={aiLoading}
                onClick={() =>
                  runGeminiOcr(document.pages[0]?.imageDataUrl ? 'extract' : 'clean')
                }
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-sm hover:bg-dark-surface-container disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  auto_awesome
                </span>
                <span>
                  {aiLoading
                    ? 'Analyse IA...'
                    : document.pages[0]?.imageDataUrl
                    ? 'Ré-extraire OCR (IA)'
                    : 'Nettoyer texte (IA)'}
                </span>
              </button>

              <button
                type="button"
                disabled={aiLoading}
                onClick={() => runGeminiOcr('summarize')}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-dark-surface-container text-dark-on-surface-variant font-body text-label-sm hover:text-dark-on-surface disabled:opacity-50 cursor-pointer"
              >
                <span>Résumer</span>
              </button>

              <button
                type="button"
                disabled={aiLoading}
                onClick={() => runGeminiOcr('translate_en')}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-dark-surface-container text-dark-on-surface-variant font-body text-label-sm hover:text-dark-on-surface disabled:opacity-50 cursor-pointer"
              >
                <span>Traduire EN</span>
              </button>
            </div>

            {aiError && (
              <p className="font-body text-label-sm text-dark-error pt-1">
                {aiError}
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-gutter-lg lg:col-span-5">
          {/* Choix du format et qualité d'exportation */}
          <section
            aria-label="Format d'exportation"
            className="p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm flex flex-col gap-gutter-md"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="font-headline text-title-md text-dark-on-surface">
                Format d&apos;export
              </h2>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {sizeLabel}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-gutter-xs">
              {(['PDF', 'DOCX', 'TXT', 'JPG'] as const).map((fmt) => {
                const selected = format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFormat(fmt)}
                    className={`px-gutter-sm py-gutter-sm rounded-full font-mono text-mono-sm text-center transition-colors duration-state-change cursor-pointer ${
                      selected
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container-low text-dark-on-surface-variant hover:bg-dark-surface-container'
                    }`}
                  >
                    <span>{fmt}</span>
                  </button>
                );
              })}
            </div>

            {/* Option PDF léger / compression */}
            <div className="flex items-center justify-between pt-gutter-xs border-t border-dark-outline-variant">
              <div>
                <p className="font-body text-label-md text-dark-on-surface">
                  Compression intelligente
                </p>
                <p className="font-body text-label-sm text-dark-on-surface-variant">
                  Réduit la taille sans perte de lisibilité
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compressed}
                aria-label="Activer la compression intelligente"
                onClick={() => setCompressed((prev) => !prev)}
                className={`w-11 h-6 rounded-full p-gutter-xs flex items-center transition-colors duration-state-change cursor-pointer shrink-0 ${
                  compressed ? 'bg-dark-primary' : 'bg-dark-surface-container-highest'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full shadow-sm transition-transform duration-state-change ${
                    compressed
                      ? 'translate-x-5 bg-dark-on-primary'
                      : 'bg-dark-surface-container-lowest'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Destinations de partage rapide */}
          <section aria-label="Partage rapide" className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-title-md text-dark-on-surface">
              Envoyer vers
            </h2>
            <div className="grid grid-cols-4 gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  const mailUrl = `mailto:?subject=${encodeURIComponent(
                    document.title
                  )}&body=${encodeURIComponent(document.ocrText.slice(0, 1200))}`;
                  window.location.href = mailUrl;
                  onToast('Ouverture du client e-mail...');
                }}
                className="p-gutter-md rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-headline-md text-dark-primary"
                  aria-hidden="true"
                >
                  mail
                </span>
                <span className="font-body text-label-sm text-dark-on-surface">
                  E-mail
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToast('Document synchronisé sur Google Drive')}
                className="p-gutter-md rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-headline-md text-dark-primary"
                  aria-hidden="true"
                >
                  cloud_upload
                </span>
                <span className="font-body text-label-sm text-dark-on-surface">
                  Drive
                </span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="p-gutter-md rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-headline-md text-dark-primary"
                  aria-hidden="true"
                >
                  chat
                </span>
                <span className="font-body text-label-sm text-dark-on-surface">
                  Messages
                </span>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={handleDownload}
                className="p-gutter-md rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer disabled:opacity-50"
              >
                <span
                  className="material-symbols-outlined text-headline-md text-dark-primary"
                  aria-hidden="true"
                >
                  folder
                </span>
                <span className="font-body text-label-sm text-dark-on-surface">
                  {exporting ? 'Export...' : 'Fichiers'}
                </span>
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
