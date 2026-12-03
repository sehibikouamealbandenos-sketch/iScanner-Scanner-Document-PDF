import React, { useRef, useState } from 'react';
import { AI_TOOL_SAMPLES } from '../data/initialDocuments';
import { AiAnalysisResult, AiToolId } from '../types';

interface OutilsIaScreenProps {
  onToast: (message: string) => void;
}

const TOOL_CARDS: Array<{
  id: AiToolId;
  icon: string;
  title: string;
  subtitle: string;
  cta: string;
}> = [
  {
    id: 'comptage',
    icon: 'inventory_2',
    title: "Comptage d'objets",
    subtitle: 'Dénombrez vis, colis ou pièces en un clic.',
    cta: 'Compter maintenant',
  },
  {
    id: 'maths',
    icon: 'calculate',
    title: 'Résolution mathématique',
    subtitle: 'Équations manuscrites avec étapes détaillées.',
    cta: 'Résoudre une équation',
  },
  {
    id: 'mesure',
    icon: 'square_foot',
    title: 'Mesure de surface',
    subtitle: 'Calculez longueurs et surfaces en m².',
    cta: 'Mesurer une surface',
  },
];

async function urlToBase64(url: string): Promise<string> {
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

export const OutilsIaScreen: React.FC<OutilsIaScreenProps> = ({ onToast }) => {
  const [selectedTool, setSelectedTool] = useState<AiToolId>('comptage');
  const [results, setResults] = useState<Record<AiToolId, AiAnalysisResult>>(AI_TOOL_SAMPLES);
  const [showInspector, setShowInspector] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeResult = results[selectedTool];
  const activeCardMeta = TOOL_CARDS.find((t) => t.id === selectedTool)!;

  const analyzeImageWithGemini = async (imageSource: string) => {
    setAnalyzing(true);
    setErrorMsg(null);
    setShowInspector(true);
    try {
      const base64 = await urlToBase64(imageSource);
      const res = await fetch('/api/ai/analyze-tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: selectedTool,
          imageBase64: base64,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec de l'analyse vision IA.");
      }

      setResults((prev) => ({
        ...prev,
        [selectedTool]: {
          badge: data.badge || activeResult.badge,
          metric: data.metric || activeResult.metric,
          title: data.title || activeResult.title,
          description: data.description || activeResult.description,
          details: Array.isArray(data.details) ? data.details : activeResult.details,
          markers: Array.isArray(data.markers) ? data.markers : [],
          imageUrl: imageSource,
        },
      }));
      onToast('Analyse IA terminée');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur lors de l'analyse par vision IA."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        analyzeImageWithGemini(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-gutter-lg lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
      <div className="flex flex-col gap-gutter-lg lg:col-span-6">
        {/* Titre de section */}
        <section aria-label="Introduction Outils IA">
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-secondary-container text-dark-on-secondary-container font-body text-label-sm mb-gutter-sm">
            <span
              className="material-symbols-outlined material-symbols-filled text-label-md"
              aria-hidden="true"
            >
              auto_awesome
            </span>
            Vision par ordinateur
          </span>
          <h2 className="font-headline text-headline-lg text-dark-on-surface">
            Outils IA
          </h2>
          <p className="font-body text-body-md text-dark-on-surface-variant mt-gutter-xs text-pretty">
            Comptez des objets, résolvez des équations ou mesurez une surface en une photo.
          </p>
        </section>

        {/* Carte d'aperçu interactif du résultat IA */}
        <section aria-label="Aperçu du dernier résultat IA">
          <article className="p-gutter-xl rounded-lg bg-dark-primary text-dark-on-primary shadow-md flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-dark-primary-container text-dark-on-primary-container font-body text-label-sm">
                {activeResult.badge}
              </span>
              <span className="font-mono text-mono-sm text-dark-on-primary tabular-nums">
                {activeResult.metric}
              </span>
            </div>

            <div>
              <h3 className="font-headline text-headline-md text-dark-on-primary tabular-nums">
                {activeResult.title}
              </h3>
              <p className="font-body text-body-md text-dark-on-primary mt-gutter-xs text-pretty">
                {activeResult.description}
              </p>
            </div>

            <div className="flex items-center gap-gutter-sm flex-wrap">
              <button
                type="button"
                onClick={() => setShowInspector((prev) => !prev)}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-dark-surface-container-lowest text-dark-primary font-body text-label-lg shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  photo_camera
                </span>
                <span>{activeCardMeta.cta}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-dark-primary-container text-dark-on-primary-container font-body text-label-md hover:bg-dark-surface-variant transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  upload_file
                </span>
                <span>Ma photo</span>
              </button>
            </div>
          </article>
        </section>

        {/* Liste des 3 outils IA spécialisés */}
        <section aria-label="Modules IA disponibles" className="flex flex-col gap-gutter-md">
          <h3 className="font-headline text-title-lg text-dark-on-surface">
            Choisir un outil
          </h3>

          {TOOL_CARDS.map((tool) => {
            const selected = selectedTool === tool.id;
            return (
              <article
                key={tool.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setSelectedTool(tool.id);
                  setErrorMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTool(tool.id);
                  }
                }}
                className={`p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm flex items-center gap-gutter-md cursor-pointer transition-colors duration-state-change ${
                  selected
                    ? 'ring-2 ring-dark-primary'
                    : 'hover:bg-dark-surface-container-low'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-dark-surface-variant text-dark-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                    {tool.icon}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-headline text-title-md text-dark-on-surface">
                    {tool.title}
                  </h4>
                  <p className="font-body text-body-md text-dark-on-surface-variant mt-gutter-xs">
                    {tool.subtitle}
                  </p>
                </div>
                <span
                  className={`material-symbols-outlined text-headline-md shrink-0 ${
                    selected ? 'text-dark-primary' : 'text-dark-on-surface-variant'
                  }`}
                  aria-hidden="true"
                >
                  chevron_right
                </span>
              </article>
            );
          })}
        </section>
      </div>

      {/* Inspecteur visuel interactif (toujours visible sur desktop lg+, ou au clic sur mobile) */}
      <section
        aria-label="Inspecteur d'analyse visuelle"
        className={`lg:col-span-6 lg:flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm ${
          showInspector ? 'flex' : 'hidden'
        }`}
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h3 className="font-headline text-title-md text-dark-on-surface">
              Analyse visuelle en direct
            </h3>
            <p className="font-body text-label-sm text-dark-on-surface-variant">
              {activeCardMeta.title}
            </p>
          </div>
          <button
            type="button"
            disabled={analyzing}
            onClick={() => analyzeImageWithGemini(activeResult.imageUrl)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-md hover:bg-dark-surface-container disabled:opacity-50 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              auto_awesome
            </span>
            <span>{analyzing ? 'Analyse...' : 'Analyser (IA)'}</span>
          </button>
        </div>

        <div className="relative w-full aspect-[4/3] rounded-md overflow-hidden bg-dark-surface-container-low border border-dark-outline-variant">
          <img
            src={activeResult.imageUrl}
            alt={activeCardMeta.title}
            className="w-full h-full object-cover"
          />

          {/* Marqueurs détectés */}
          {activeResult.markers.map((m, idx) => (
            <div
              key={idx}
              style={{ left: `${m.x}%`, top: `${m.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-dark-primary text-dark-on-primary font-mono text-mono-sm shadow-md border border-dark-on-primary/30 pointer-events-none"
            >
              {m.label}
            </div>
          ))}

          {analyzing && (
            <div className="absolute inset-0 bg-dark-surface/70 backdrop-blur-xs flex flex-col items-center justify-center gap-gutter-sm">
              <span className="material-symbols-outlined text-headline-lg text-dark-primary animate-spin">
                progress_activity
              </span>
              <p className="font-body text-label-lg text-dark-on-surface">
                Analyse par vision IA en cours...
              </p>
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="font-body text-label-sm text-dark-error">{errorMsg}</p>
        )}

        <div className="flex flex-col gap-gutter-xs">
          <p className="font-headline text-label-lg text-dark-on-surface">
            Détails détectés
          </p>
          <ul className="flex flex-col gap-gutter-xs">
            {activeResult.details.map((line, i) => (
              <li
                key={i}
                className="font-body text-body-md text-dark-on-surface-variant flex items-start gap-gutter-sm"
              >
                <span className="font-mono text-mono-sm text-dark-primary mt-0.5 tabular-nums">
                  0{i + 1}.
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadPhoto}
        className="hidden"
      />
    </div>
  );
};
