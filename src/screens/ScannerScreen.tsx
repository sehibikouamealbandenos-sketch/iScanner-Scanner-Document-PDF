import React, { useEffect, useRef, useState } from 'react';
import { SCAN_DESK_SAMPLE_IMAGE } from '../data/initialDocuments';
import { DocPage, FilterPreset, ScanMode } from '../types';

interface ScannerScreenProps {
  initialMode?: ScanMode;
  autoCropAI: boolean;
  exportQuality: string;
  onBack: () => void;
  onFinishScan: (pages: DocPage[], mode: ScanMode) => void;
}

const MODE_HINTS: Record<ScanMode, string> = {
  document: 'Document aligné • Prêt',
  identite: 'Placez le recto de la carte',
  ocr: 'Extraction de texte prête',
  qr: 'Visez un code QR',
};

const PRESET_FILTERS: Record<FilterPreset, string> = {
  ia: 'brightness(106%) contrast(114%) saturate(108%)',
  nb: 'grayscale(100%) brightness(112%) contrast(138%)',
  contraste: 'grayscale(100%) brightness(102%) contrast(115%)',
  original: 'none',
};

export const ScannerScreen: React.FC<ScannerScreenProps> = ({
  initialMode = 'document',
  autoCropAI,
  exportQuality,
  onBack,
  onFinishScan,
}) => {
  const [scanMode, setScanMode] = useState<ScanMode>(initialMode);
  const [renderPreset, setRenderPreset] = useState<FilterPreset>('ia');
  const [flashOn, setFlashOn] = useState(false);
  const [gridOn, setGridOn] = useState(true);
  const [isFlashing, setIsFlashing] = useState(false);
  const [liveCameraActive, setLiveCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [customPreviewImage, setCustomPreviewImage] = useState<string | null>(null);
  const [qrResult, setQrResult] = useState<string | null>(null);
  const [capturedPages, setCapturedPages] = useState<DocPage[]>([]);
  const [badgeCount, setBadgeCount] = useState(2);

  // Draggable 4 corner polygon coordinates in 300x400 SVG space
  const [corners, setCorners] = useState<Array<{ x: number; y: number }>>([
    { x: 44, y: 58 },
    { x: 248, y: 46 },
    { x: 264, y: 344 },
    { x: 36, y: 356 },
  ]);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viewfinderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const toggleLiveCamera = async () => {
    if (liveCameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setLiveCameraActive(false);
      setCameraError(null);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Caméra non disponible dans ce navigateur.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setLiveCameraActive(true);
      setCameraError(null);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Accès caméra refusé — aperçu bureau conservé.');
    }
  };

  const captureCurrentFrameDataUrl = (): string | undefined => {
    if (liveCameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.filter = PRESET_FILTERS[renderPreset];
        ctx.drawImage(videoRef.current, 0, 0);
        return canvas.toDataURL('image/jpeg', 0.9);
      }
    }
    return customPreviewImage || undefined;
  };

  const handleShutter = () => {
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 120);

    if (scanMode === 'qr') {
      setQrResult('https://iscanner.app/verify/LY-2026-084');
      return;
    }

    const frameUrl = captureCurrentFrameDataUrl();
    const nextNum = capturedPages.length + 1;
    const newPage: DocPage = {
      id: `scan-p-${Date.now()}-${nextNum}`,
      label: `Page ${nextNum}`,
      imageDataUrl: frameUrl || SCAN_DESK_SAMPLE_IMAGE,
      filterPreset: renderPreset,
      brightness: renderPreset === 'nb' ? 110 : renderPreset === 'ia' ? 105 : 100,
      contrast: renderPreset === 'nb' ? 135 : renderPreset === 'ia' ? 115 : 100,
      grayscale: renderPreset === 'nb' || renderPreset === 'contraste' ? 100 : 0,
      rotation: 0,
      cropped: autoCropAI,
    };
    setCapturedPages((prev) => [...prev, newPage]);
    setBadgeCount((prev) => prev + 1);
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomPreviewImage(reader.result);
        const nextNum = capturedPages.length + 1;
        setCapturedPages((prev) => [
          ...prev,
          {
            id: `upload-p-${Date.now()}-${nextNum}`,
            label: `Page ${nextNum}`,
            imageDataUrl: reader.result as string,
            filterPreset: renderPreset,
            brightness: 105,
            contrast: 115,
            grayscale: 0,
            rotation: 0,
            cropped: false,
          },
        ]);
        setBadgeCount((prev) => prev + 1);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null || !viewfinderRef.current) return;
    const rect = viewfinderRef.current.getBoundingClientRect();
    const x = Math.max(12, Math.min(288, ((e.clientX - rect.left) / rect.width) * 300));
    const y = Math.max(12, Math.min(388, ((e.clientY - rect.top) / rect.height) * 400));
    setCorners((prev) => prev.map((pt, i) => (i === draggingIdx ? { x, y } : pt)));
  };

  const handleFinish = () => {
    if (capturedPages.length > 0) {
      onFinishScan(capturedPages, scanMode);
    } else {
      onFinishScan([], scanMode);
    }
  };

  const polygonPoints = corners.map((c) => `${Math.round(c.x)},${Math.round(c.y)}`).join(' ');

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* En-tête contextuel de la caméra */}
      <header className="px-page-margin pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="Retour à l'accueil"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            arrow_back
          </span>
        </button>

        <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <span
            className="material-symbols-outlined material-symbols-filled text-label-md"
            aria-hidden="true"
          >
            auto_awesome
          </span>
          <span className="font-body text-label-md whitespace-nowrap">
            {autoCropAI ? 'Bords détectés • Auto' : 'Cadrage manuel'}
          </span>
        </div>

        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={toggleLiveCamera}
            aria-label="Activer la caméra en direct"
            aria-pressed={liveCameraActive}
            title="Caméra en direct"
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors duration-state-change cursor-pointer ${
              liveCameraActive
                ? 'bg-dark-primary text-dark-on-primary'
                : 'bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              videocam
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFlashOn((prev) => !prev)}
            aria-label="Basculer le flash"
            aria-pressed={flashOn}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container hover:bg-dark-surface-container-high transition-colors duration-state-change cursor-pointer ${
              flashOn ? 'text-dark-primary' : 'text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {flashOn ? 'flash_on' : 'flash_off'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setGridOn((prev) => !prev)}
            aria-label="Afficher la grille d'alignement"
            aria-pressed={gridOn}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container hover:bg-dark-surface-container-high transition-colors duration-state-change cursor-pointer ${
              gridOn ? 'text-dark-primary' : 'text-dark-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              grid_on
            </span>
          </button>
        </div>
      </header>

      {/* Main content (2 columns on desktop, vertical stack on mobile) */}
      <main className="flex-1 px-page-margin pb-gutter-lg flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center gap-gutter-md">
        {/* Viseur caméra avec détection de document IA */}
        <section
          aria-label="Viseur de numérisation"
          ref={viewfinderRef}
          className="relative w-full max-w-md mx-auto lg:col-span-7 aspect-[3/4] rounded-lg overflow-hidden bg-dark-surface-container-lowest shadow-lg select-none"
        >
          {liveCameraActive ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ filter: PRESET_FILTERS[renderPreset] }}
            />
          ) : (
            <img
              src={customPreviewImage || SCAN_DESK_SAMPLE_IMAGE}
              alt="Document papier posé sur un bureau prêt à être numérisé"
              className="w-full h-full object-cover transition-all duration-state-change"
              style={{
                filter: `${PRESET_FILTERS[renderPreset]}${flashOn ? ' brightness(112%)' : ''}`,
              }}
            />
          )}

          {/* Grille d'alignement optionnelle */}
          {gridOn && (
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-dark-outline-variant opacity-40" />
              <div className="border-r border-b border-dark-outline-variant opacity-40" />
              <div className="border-b border-dark-outline-variant opacity-40" />
              <div className="border-r border-b border-dark-outline-variant opacity-40" />
              <div className="border-r border-b border-dark-outline-variant opacity-40" />
              <div className="border-b border-dark-outline-variant opacity-40" />
              <div className="border-r border-dark-outline-variant opacity-40" />
              <div className="border-r border-dark-outline-variant opacity-40" />
              <div />
            </div>
          )}

          {/* Cadre de détection automatique des bords par IA (poignées ajustables) */}
          <svg
            viewBox="0 0 300 400"
            className="absolute inset-0 w-full h-full touch-none"
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingIdx(null)}
            onPointerLeave={() => setDraggingIdx(null)}
          >
            <polygon
              points={polygonPoints}
              fill="rgba(128, 213, 203, 0.14)"
              stroke="#80D5CB"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {corners.map((c, idx) => (
              <circle
                key={idx}
                cx={c.x}
                cy={c.y}
                r="8"
                fill="#80D5CB"
                stroke="#003733"
                strokeWidth="2"
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingIdx(idx);
                }}
              />
            ))}
          </svg>

          {/* Flash visuel au déclenchement */}
          <div
            className={`absolute inset-0 bg-dark-on-surface pointer-events-none transition-opacity duration-state-change ${
              isFlashing ? 'opacity-70' : 'opacity-0'
            }`}
          />

          {/* QR banner if scanned */}
          {qrResult && scanMode === 'qr' && (
            <div className="absolute top-gutter-md inset-x-gutter-md p-gutter-md rounded-md bg-dark-surface-container-lowest/95 border border-dark-primary shadow-md flex items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <p className="font-body text-label-sm text-dark-primary">Code QR détecté</p>
                <p className="font-mono text-mono-sm text-dark-on-surface truncate">{qrResult}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(qrResult).catch(() => {});
                  setQrResult(null);
                }}
                className="px-3 py-1.5 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-sm cursor-pointer shrink-0"
              >
                Copier
              </button>
            </div>
          )}

          {cameraError && (
            <div className="absolute top-gutter-md inset-x-gutter-md px-3 py-2 rounded-md bg-dark-surface-container-lowest/90 text-dark-on-surface font-body text-label-sm">
              {cameraError}
            </div>
          )}

          {/* Indicateur de stabilité & résolution en bas du viseur */}
          <div className="absolute bottom-gutter-md inset-x-gutter-md flex items-center justify-between gap-gutter-sm pointer-events-none">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-dark-surface-container-lowest text-dark-on-surface font-body text-label-sm shadow-sm">
              <span
                className="material-symbols-outlined text-label-md text-dark-primary"
                aria-hidden="true"
              >
                center_focus_strong
              </span>
              <span>{MODE_HINTS[scanMode]}</span>
            </span>
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-lowest text-dark-on-surface font-mono text-mono-sm tabular-nums shadow-sm">
              {exportQuality}
            </span>
          </div>
        </section>

        {/* Controls column */}
        <div className="flex flex-col gap-gutter-md lg:col-span-5">
          {/* Filtre de rendu rapide */}
          <section
            aria-label="Préréglage de rendu"
            className="flex items-center justify-between gap-gutter-sm"
          >
            <span className="font-body text-label-sm text-dark-on-surface-variant shrink-0">
              Rendu :
            </span>
            <div className="flex items-center gap-gutter-xs overflow-x-auto">
              {(
                [
                  ['ia', 'Couleur IA'],
                  ['nb', 'Noir & Blanc'],
                  ['contraste', 'Gris'],
                  ['original', 'Original'],
                ] as const
              ).map(([presetKey, label]) => {
                const selected = renderPreset === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setRenderPreset(presetKey)}
                    className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-body text-label-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container text-dark-on-surface-variant hover:bg-dark-surface-container-high'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sélecteur de mode de numérisation */}
          <section
            aria-label="Modes de numérisation"
            className="flex items-center gap-gutter-sm overflow-x-auto py-gutter-xs"
          >
            {(
              [
                ['document', 'description', 'Document'],
                ['identite', 'badge', 'Carte ID'],
                ['ocr', 'text_fields', 'Texte OCR'],
                ['qr', 'qr_code_scanner', 'Code QR'],
              ] as const
            ).map(([modeKey, icon, label]) => {
              const selected = scanMode === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setScanMode(modeKey);
                    setQrResult(null);
                  }}
                  className={`shrink-0 inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-dark-surface-container-high text-dark-primary'
                      : 'bg-dark-surface-container text-dark-on-surface-variant hover:bg-dark-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {icon}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </section>

          <p className="hidden lg:block font-body text-body-md text-dark-on-surface-variant">
            Ajustez les 4 sommets turquoise directement sur le viseur, puis appuyez sur le déclencheur pour ajouter une page.
          </p>
        </div>
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleGalleryUpload}
        className="hidden"
      />

      {/* Dock de capture tactile */}
      <footer className="mt-auto bg-dark-surface-container-low px-page-margin py-gutter-lg flex items-center justify-between gap-gutter-md border-t border-dark-outline-variant">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center gap-gutter-xs text-dark-on-surface-variant hover:text-dark-on-surface transition-colors duration-state-change min-w-16 cursor-pointer"
        >
          <span className="w-10 h-10 rounded-md bg-dark-surface-container flex items-center justify-center">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              photo_library
            </span>
          </span>
          <span className="font-body text-label-sm">Galerie</span>
        </button>

        <button
          type="button"
          onClick={handleShutter}
          aria-label="Capturer la page"
          className="w-16 h-16 rounded-full bg-dark-primary p-gutter-xs shadow-lg flex items-center justify-center hover:bg-light-primary-container transition-transform duration-state-change active:scale-95 cursor-pointer"
        >
          <span className="w-full h-full rounded-full border-2 border-dark-on-primary flex items-center justify-center text-dark-on-primary">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
              photo_camera
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={handleFinish}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high transition-colors duration-state-change min-w-20 justify-center cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-dark-primary text-dark-on-primary font-mono text-mono-sm tabular-nums flex items-center justify-center">
            {badgeCount}
          </span>
          <span className="font-body text-label-md whitespace-nowrap">Terminer</span>
        </button>
      </footer>
    </div>
  );
};
