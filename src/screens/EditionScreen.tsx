import React, { useRef, useState } from 'react';
import { DocPage, FilterPreset, ScannedDocument, ScreenId } from '../types';

interface EditionScreenProps {
  document: ScannedDocument;
  onUpdateDocument: (updated: ScannedDocument) => void;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
  onSaveComplete: () => void;
}

export const EditionScreen: React.FC<EditionScreenProps> = ({
  document,
  onUpdateDocument,
  onBack,
  onNavigate,
  onSaveComplete,
}) => {
  const [pageIndex, setPageIndex] = useState(0);
  const [cropMode, setCropMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePage = document.pages[pageIndex] || document.pages[0];

  const updateActivePage = (patch: Partial<DocPage>) => {
    const nextPages = document.pages.map((p, idx) =>
      idx === pageIndex ? { ...p, ...patch } : p
    );
    onUpdateDocument({ ...document, pages: nextPages });
  };

  const handlePreset = (mode: FilterPreset) => {
    if (mode === 'ia') {
      updateActivePage({
        filterPreset: 'ia',
        grayscale: 0,
        brightness: 105,
        contrast: 115,
      });
    } else if (mode === 'nb') {
      updateActivePage({
        filterPreset: 'nb',
        grayscale: 100,
        brightness: 110,
        contrast: 135,
      });
    } else if (mode === 'contraste') {
      updateActivePage({
        filterPreset: 'contraste',
        grayscale: 0,
        brightness: 108,
        contrast: 145,
      });
    } else {
      updateActivePage({
        filterPreset: 'original',
        grayscale: 0,
        brightness: 100,
        contrast: 100,
      });
    }
  };

  const handleAddPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const nextNum = document.pages.length + 1;
        const newPage: DocPage = {
          id: `${document.id}-p-${Date.now()}`,
          label: `Page ${nextNum}`,
          imageDataUrl: reader.result,
          filterPreset: 'ia',
          brightness: 105,
          contrast: 115,
          grayscale: 0,
          rotation: 0,
          cropped: false,
        };
        const updatedPages = [...document.pages, newPage];
        onUpdateDocument({ ...document, pages: updatedPages });
        setPageIndex(updatedPages.length - 1);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* En-tête contextuel d'édition */}
      <header className="bg-dark-surface px-page-margin pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="Retour au scanner"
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
            Page {pageIndex + 1} sur {document.pages.length} • PDF
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveComplete}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-state-change ease-state-change active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <span>Enregistrer</span>
        </button>
      </header>

      {/* Zone d'aperçu du document */}
      <main className="flex-1 px-page-margin flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start gap-gutter-lg pb-gutter-lg">
        {/* Canevas de prévisualisation avec filtres en direct */}
        <section
          aria-label="Aperçu du document numérisé"
          className="lg:col-span-7 p-gutter-lg rounded-lg bg-dark-surface-container-low flex flex-col items-center gap-gutter-md"
        >
          <div className="relative w-full max-w-xs aspect-[3/4] flex items-center justify-center overflow-hidden rounded-md">
            <div
              className="w-full h-full rounded-md bg-dark-surface-container-lowest shadow-md flex flex-col justify-between transition-all duration-state-change overflow-hidden"
              style={{
                filter: `brightness(${activePage.brightness}%) contrast(${activePage.contrast}%) grayscale(${activePage.grayscale}%)`,
                transform: `rotate(${activePage.rotation}deg) scale(${
                  activePage.cropped ? 1.08 : 1
                })`,
              }}
            >
              {activePage.imageDataUrl ? (
                <img
                  src={activePage.imageDataUrl}
                  alt={`${document.title} - ${activePage.label}`}
                  className="w-full h-full object-cover"
                />
              ) : activePage.structuredContent ? (
                <div className="w-full h-full p-gutter-xl flex flex-col justify-between">
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-start justify-between gap-gutter-sm border-b border-dark-outline-variant pb-gutter-sm">
                      <div>
                        <p className="font-headline text-title-md text-dark-on-surface">
                          {activePage.structuredContent.heading}
                        </p>
                        <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                          {activePage.structuredContent.ref}
                        </p>
                      </div>
                      <span className="px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-variant text-dark-primary font-mono text-mono-sm">
                        {activePage.structuredContent.badge}
                      </span>
                    </div>

                    {activePage.structuredContent.articles.map((art, i) => (
                      <div key={i} className="flex flex-col gap-gutter-xs mt-gutter-xs">
                        <p className="font-body text-label-md text-dark-on-surface">
                          {art.title}
                        </p>
                        <p className="font-body text-label-sm text-dark-on-surface-variant text-pretty">
                          {art.body}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-gutter-md border-t border-dark-outline-variant flex items-end justify-between gap-gutter-md">
                    <div>
                      <p className="font-body text-label-sm text-dark-on-surface-variant">
                        {activePage.structuredContent.footerDate}
                      </p>
                      <p className="font-mono text-mono-sm text-dark-primary mt-gutter-xs">
                        {activePage.structuredContent.footerStatus}
                      </p>
                    </div>
                    <div className="w-20 h-10 rounded-sm bg-dark-surface-container-low border border-dark-outline-variant flex items-center justify-center">
                      <span
                        className="material-symbols-outlined text-headline-md text-dark-primary"
                        aria-hidden="true"
                      >
                        draw
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {cropMode && (
              <div className="absolute inset-3 border-2 border-dashed border-dark-primary rounded-sm pointer-events-none flex items-center justify-center bg-dark-primary/10">
                <span className="px-2 py-1 rounded bg-dark-surface-container-lowest/90 font-mono text-mono-sm text-dark-primary">
                  Recadrage actif
                </span>
              </div>
            )}
          </div>

          {/* Sélecteur de pages */}
          <div className="flex items-center justify-center gap-gutter-sm flex-wrap">
            {document.pages.map((p, idx) => {
              const selected = idx === pageIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPageIndex(idx)}
                  className={`px-gutter-md py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums transition-colors duration-state-change cursor-pointer ${
                    selected
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container-lowest text-dark-on-surface-variant shadow-sm hover:bg-dark-surface-container'
                  }`}
                >
                  <span>{p.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-sm hover:bg-dark-surface-container transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                add
              </span>
              <span>Ajouter</span>
            </button>
          </div>
        </section>

        {/* Panneau de filtres et réglages */}
        <section
          aria-label="Filtres et réglages d'image"
          className="lg:col-span-5 p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-title-md text-dark-on-surface">
              Filtre de lisibilité
            </h2>
            <button
              type="button"
              onClick={() =>
                updateActivePage({
                  filterPreset: 'original',
                  grayscale: 0,
                  brightness: 100,
                  contrast: 100,
                  rotation: 0,
                  cropped: false,
                })
              }
              className="font-body text-label-md text-dark-primary hover:underline cursor-pointer"
            >
              Réinitialiser
            </button>
          </div>

          {/* Puces de filtres */}
          <div className="grid grid-cols-4 gap-gutter-xs">
            {(
              [
                ['ia', 'Couleur IA'],
                ['nb', 'N&B'],
                ['contraste', 'Contraste +'],
                ['original', 'Original'],
              ] as const
            ).map(([presetKey, label]) => {
              const selected = activePage.filterPreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handlePreset(presetKey)}
                  className={`px-gutter-sm py-gutter-sm rounded-full font-body text-label-sm text-center transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container-low text-dark-on-surface-variant hover:bg-dark-surface-container'
                  }`}
                >
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Curseurs Luminosité & Contraste */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-md">
              <label
                htmlFor="brightness-range"
                className="font-body text-label-md text-dark-on-surface-variant flex items-center gap-gutter-xs"
              >
                <span
                  className="material-symbols-outlined text-title-md text-dark-primary"
                  aria-hidden="true"
                >
                  light_mode
                </span>
                <span>Luminosité</span>
              </label>
              <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                {activePage.brightness}%
              </span>
            </div>
            <input
              id="brightness-range"
              type="range"
              min={70}
              max={140}
              value={activePage.brightness}
              onChange={(e) =>
                updateActivePage({ brightness: Number(e.target.value) })
              }
              className="w-full h-2 rounded-full bg-dark-surface-container-high accent-dark-primary cursor-pointer"
            />

            <div className="flex items-center justify-between gap-gutter-md mt-gutter-xs">
              <label
                htmlFor="contrast-range"
                className="font-body text-label-md text-dark-on-surface-variant flex items-center gap-gutter-xs"
              >
                <span
                  className="material-symbols-outlined text-title-md text-dark-primary"
                  aria-hidden="true"
                >
                  contrast
                </span>
                <span>Contraste</span>
              </label>
              <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                {activePage.contrast}%
              </span>
            </div>
            <input
              id="contrast-range"
              type="range"
              min={80}
              max={160}
              value={activePage.contrast}
              onChange={(e) =>
                updateActivePage({ contrast: Number(e.target.value) })
              }
              className="w-full h-2 rounded-full bg-dark-surface-container-high accent-dark-primary cursor-pointer"
            />
          </div>
        </section>
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleAddPage}
        className="hidden"
      />

      {/* Barre d'outils d'édition */}
      <footer className="mt-auto bg-dark-surface-container-lowest border-t border-dark-outline-variant px-gutter-md py-gutter-sm flex items-center justify-around">
        <button
          type="button"
          onClick={() => {
            setCropMode((prev) => !prev);
            updateActivePage({ cropped: !activePage.cropped });
          }}
          className={`flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer ${
            cropMode
              ? 'text-dark-primary'
              : 'text-dark-on-surface-variant hover:text-dark-primary'
          }`}
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            crop
          </span>
          <span className="font-body text-label-sm">Recadrer</span>
        </button>

        <button
          type="button"
          onClick={() =>
            updateActivePage({ rotation: (activePage.rotation + 90) % 360 })
          }
          className="flex flex-col items-center gap-gutter-xs text-dark-on-surface-variant hover:text-dark-primary transition-colors duration-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            rotate_right
          </span>
          <span className="font-body text-label-sm">Pivoter</span>
        </button>

        <button
          type="button"
          className="flex flex-col items-center gap-gutter-xs text-dark-primary cursor-pointer"
        >
          <span
            className="material-symbols-outlined material-symbols-filled text-headline-md"
            aria-hidden="true"
          >
            tune
          </span>
          <span className="font-body text-label-sm">Filtres</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('signature')}
          className="flex flex-col items-center gap-gutter-xs text-dark-on-surface-variant hover:text-dark-primary transition-colors duration-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            draw
          </span>
          <span className="font-body text-label-sm">Signer</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ocr')}
          className="flex flex-col items-center gap-gutter-xs text-dark-on-surface-variant hover:text-dark-primary transition-colors duration-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            text_fields
          </span>
          <span className="font-body text-label-sm">OCR</span>
        </button>
      </footer>
    </div>
  );
};
