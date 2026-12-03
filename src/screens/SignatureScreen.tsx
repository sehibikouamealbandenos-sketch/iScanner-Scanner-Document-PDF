import React, { useEffect, useRef, useState } from 'react';
import { ScannedDocument, SignatureInk } from '../types';

interface SignatureScreenProps {
  document: ScannedDocument;
  onUpdateDocument: (updated: ScannedDocument) => void;
  onBack: () => void;
  onApply: () => void;
}

type AnnotationTool = 'signer' | 'texte' | 'surligner' | 'tampon' | 'masquer';

export const SignatureScreen: React.FC<SignatureScreenProps> = ({
  document,
  onUpdateDocument,
  onBack,
  onApply,
}) => {
  const [activeTool, setActiveTool] = useState<AnnotationTool>('signer');
  const [showDrawPad, setShowDrawPad] = useState(false);
  const [noteInput, setNoteInput] = useState(document.signature.customNote || '');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const sig = document.signature;
  const firstPage = document.pages[0];

  const updateSignature = (patch: Partial<ScannedDocument['signature']>) => {
    onUpdateDocument({
      ...document,
      signature: { ...document.signature, ...patch },
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle =
      sig.inkClass === 'text-dark-primary'
        ? '#80D5CB'
        : sig.inkClass === 'text-dark-tertiary'
        ? '#FFB598'
        : '#E0E3E2';
  }, [sig.inkClass, showDrawPad]);

  const getCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    isDrawingRef.current = true;
    const p = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const p = getCanvasPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !canvasRef.current) return;
    isDrawingRef.current = false;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    updateSignature({ mode: 'drawn', drawnDataUrl: dataUrl });
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    updateSignature({ mode: 'full', drawnDataUrl: undefined });
  };

  const handleApply = () => {
    const badges = document.badges.includes('Signé')
      ? document.badges
      : ['Signé', ...document.badges];
    onUpdateDocument({
      ...document,
      isSigned: true,
      badges,
    });
    onApply();
  };

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* En-tête contextuel */}
      <header className="bg-dark-surface px-page-margin pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="Retour à l'édition"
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
            Signature &amp; annotation
          </p>
        </div>

        <button
          type="button"
          onClick={handleApply}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-state-change ease-state-change active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <span>Appliquer</span>
        </button>
      </header>

      {/* Zone document interactive */}
      <main className="flex-1 px-page-margin flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start gap-gutter-lg pb-gutter-lg">
        {/* Page PDF avec surlignage, note et bloc signature */}
        <section
          aria-label="Document à signer et annoter"
          className="lg:col-span-7 p-gutter-lg rounded-lg bg-dark-surface-container-low flex flex-col items-center gap-gutter-md"
        >
          <div className="w-full max-w-xs rounded-md bg-dark-surface-container-lowest shadow-md p-gutter-xl flex flex-col justify-between gap-gutter-lg relative">
            {sig.stamp && (
              <div className="self-end -rotate-6 px-3 py-1 rounded-sm border-2 border-dark-primary text-dark-primary font-mono text-mono-sm uppercase tracking-wider">
                {sig.stamp}
              </div>
            )}

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-start justify-between gap-gutter-sm border-b border-dark-outline-variant pb-gutter-sm">
                <div>
                  <p className="font-headline text-title-md text-dark-on-surface">
                    {firstPage?.structuredContent?.heading || document.title}
                  </p>
                  <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    {firstPage?.structuredContent?.ref || 'Réf. iScanner'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-variant text-dark-primary font-mono text-mono-sm shrink-0">
                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                    verified
                  </span>
                  Vérifié
                </span>
              </div>

              {firstPage?.imageDataUrl ? (
                <img
                  src={firstPage.imageDataUrl}
                  alt={document.title}
                  className="w-full h-44 object-cover rounded-sm"
                />
              ) : (
                <>
                  <div className="flex flex-col gap-gutter-xs mt-gutter-xs">
                    <p className="font-body text-label-md text-dark-on-surface">
                      {firstPage?.structuredContent?.articles[0]?.title || 'Article 1 — Désignation'}
                    </p>
                    <p className="font-body text-label-sm text-dark-on-surface-variant text-pretty">
                      {sig.redacted ? (
                        <span className="bg-dark-on-surface text-dark-on-surface select-none rounded-sm px-1">
                          Information masquée confidentielle
                        </span>
                      ) : (
                        firstPage?.structuredContent?.articles[0]?.body || document.ocrText.slice(0, 120)
                      )}
                    </p>
                  </div>

                  <div className="flex flex-col gap-gutter-xs mt-gutter-xs">
                    <p className="font-body text-label-md text-dark-on-surface">
                      {firstPage?.structuredContent?.articles[1]?.title || 'Article 2 — Conditions'}
                    </p>
                    <p className="font-body text-label-sm text-dark-on-surface-variant text-pretty">
                      {firstPage?.structuredContent?.articles[1]?.highlight ? (
                        <>
                          Montant convenu :{' '}
                          <mark
                            className={`px-gutter-xs rounded-sm font-semibold ${
                              sig.highlighted !== false
                                ? 'bg-dark-secondary-container text-dark-on-secondary-container'
                                : 'bg-transparent text-dark-on-surface'
                            }`}
                          >
                            {firstPage.structuredContent.articles[1].highlight}
                          </mark>
                          , exigible à échéance.
                        </>
                      ) : (
                        firstPage?.structuredContent?.articles[1]?.body || 'Clauses validées par les parties.'
                      )}
                    </p>
                  </div>
                </>
              )}

              {sig.customNote && (
                <div className="mt-gutter-xs px-3 py-2 rounded-sm bg-dark-surface-variant/60 border border-dark-primary/40 font-body text-label-sm text-dark-primary">
                  Note : {sig.customNote}
                </div>
              )}
            </div>

            {/* Zone de placement de signature interactive */}
            <div className="pt-gutter-md border-t border-dark-outline-variant flex items-end justify-between gap-gutter-sm">
              <div>
                <p className="font-body text-label-sm text-dark-on-surface-variant">
                  Signé à Lyon, le 2 déc. 2026
                </p>
                <p className="font-mono text-mono-sm text-dark-primary mt-gutter-xs">
                  Lu et approuvé
                </p>
              </div>

              <div className="relative w-32 h-14 rounded-sm bg-dark-surface-container-low border-2 border-dashed border-dark-primary flex items-center justify-center p-gutter-xs">
                {sig.mode === 'drawn' && sig.drawnDataUrl ? (
                  <img
                    src={sig.drawnDataUrl}
                    alt="Signature tracée"
                    className="w-full h-full object-contain"
                  />
                ) : sig.mode === 'initials' ? (
                  <span className={`font-headline text-title-lg tracking-tight ${sig.inkClass}`}>
                    ML
                  </span>
                ) : (
                  <svg
                    viewBox="0 0 140 48"
                    className={`w-full h-full ${sig.inkClass}`}
                    fill="none"
                    aria-label="Signature manuscrite M. Laurent"
                  >
                    <path
                      d="M12 34 C18 14, 24 14, 28 32 C32 16, 40 16, 44 30 C52 28, 60 22, 68 28 C76 34, 88 18, 98 26 C106 32, 118 22, 128 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Panneau Signatures enregistrées & Outils d'annotation */}
        <section
          aria-label="Gestion des signatures"
          className="lg:col-span-5 p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-md text-dark-on-surface">
              {activeTool === 'signer' && 'Signatures'}
              {activeTool === 'texte' && 'Ajouter une note'}
              {activeTool === 'surligner' && 'Surlignage'}
              {activeTool === 'tampon' && 'Tampons officiels'}
              {activeTool === 'masquer' && 'Masquage confidentiel'}
            </h2>
            <div className="flex items-center gap-gutter-xs" aria-label="Couleur d'encre">
              {(
                [
                  ['text-dark-on-surface', 'bg-dark-on-surface', 'Encre claire'],
                  ['text-dark-primary', 'bg-dark-primary', 'Encre sarcelle'],
                  ['text-dark-tertiary', 'bg-dark-tertiary', 'Encre bordeaux'],
                ] as Array<[SignatureInk, string, string]>
              ).map(([inkClass, bgClass, label]) => {
                const selected = sig.inkClass === inkClass;
                return (
                  <button
                    key={inkClass}
                    type="button"
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={() => updateSignature({ inkClass })}
                    className={`w-6 h-6 rounded-full ${bgClass} cursor-pointer ${
                      selected ? 'ring-2 ring-offset-2 ring-dark-primary ring-offset-dark-surface-container-lowest' : ''
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {activeTool === 'signer' && (
            <>
              <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
                <button
                  type="button"
                  aria-pressed={sig.mode === 'full'}
                  onClick={() => {
                    updateSignature({ mode: 'full' });
                    setShowDrawPad(false);
                  }}
                  className={`shrink-0 px-gutter-lg py-gutter-sm rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                    sig.mode === 'full'
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container-low text-dark-on-surface-variant hover:bg-dark-surface-container'
                  }`}
                >
                  <span>M. Laurent</span>
                </button>
                <button
                  type="button"
                  aria-pressed={sig.mode === 'initials'}
                  onClick={() => {
                    updateSignature({ mode: 'initials' });
                    setShowDrawPad(false);
                  }}
                  className={`shrink-0 px-gutter-lg py-gutter-sm rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                    sig.mode === 'initials'
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container-low text-dark-on-surface-variant hover:bg-dark-surface-container'
                  }`}
                >
                  <span>Paraphe ML</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDrawPad((prev) => !prev)}
                  className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-md hover:bg-dark-surface-container transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    gesture
                  </span>
                  <span>Tracer</span>
                </button>
              </div>

              {showDrawPad && (
                <div className="flex flex-col gap-gutter-sm">
                  <canvas
                    ref={canvasRef}
                    width={310}
                    height={96}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    className="w-full h-24 rounded-md bg-dark-surface-container-low border border-dark-outline-variant touch-none cursor-crosshair"
                  />
                  <div className="flex items-center justify-between">
                    <span className="font-body text-label-sm text-dark-on-surface-variant">
                      Tracez votre signature ci-dessus
                    </span>
                    <button
                      type="button"
                      onClick={clearPad}
                      className="font-body text-label-sm text-dark-primary hover:underline cursor-pointer"
                    >
                      Effacer
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {activeTool === 'texte' && (
            <div className="flex flex-col gap-gutter-sm">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Ex: Bon pour accord — Lyon"
                className="w-full rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-3 py-2 font-body text-body-md text-dark-on-surface focus:ring-2 focus:ring-dark-primary focus:outline-none"
              />
              <div className="flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    setNoteInput('');
                    updateSignature({ customNote: undefined });
                  }}
                  className="px-4 py-2 rounded-full bg-dark-surface-container text-dark-on-surface-variant font-body text-label-md cursor-pointer"
                >
                  Effacer
                </button>
                <button
                  type="button"
                  onClick={() => updateSignature({ customNote: noteInput.trim() || undefined })}
                  className="px-4 py-2 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md cursor-pointer"
                >
                  Placer la note
                </button>
              </div>
            </div>
          )}

          {activeTool === 'surligner' && (
            <div className="flex items-center justify-between gap-gutter-md">
              <p className="font-body text-body-md text-dark-on-surface-variant">
                Mettre en évidence les montants clés sur le document.
              </p>
              <button
                type="button"
                onClick={() =>
                  updateSignature({ highlighted: sig.highlighted === false })
                }
                className="px-4 py-2 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md shrink-0 cursor-pointer"
              >
                {sig.highlighted === false ? 'Activer' : 'Masquer'}
              </button>
            </div>
          )}

          {activeTool === 'tampon' && (
            <div className="flex items-center gap-gutter-sm flex-wrap">
              {['APPROUVÉ', 'LU ET SIGNÉ', 'CONFIDENTIEL', 'COPIE CONFORME'].map(
                (label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      updateSignature({
                        stamp: sig.stamp === label ? undefined : label,
                      })
                    }
                    className={`px-gutter-md py-gutter-xs rounded-full font-mono text-mono-sm cursor-pointer ${
                      sig.stamp === label
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container-low text-dark-on-surface-variant'
                    }`}
                  >
                    {label}
                  </button>
                )
              )}
            </div>
          )}

          {activeTool === 'masquer' && (
            <div className="flex items-center justify-between gap-gutter-md">
              <p className="font-body text-body-md text-dark-on-surface-variant">
                Masquer les données personnelles sensibles avant partage.
              </p>
              <button
                type="button"
                onClick={() => updateSignature({ redacted: !sig.redacted })}
                className="px-4 py-2 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md shrink-0 cursor-pointer"
              >
                {sig.redacted ? 'Révéler' : 'Masquer'}
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Barre d'outils d'annotation */}
      <footer className="mt-auto bg-dark-surface-container-lowest border-t border-dark-outline-variant px-gutter-md py-gutter-sm flex items-center justify-around">
        {(
          [
            ['signer', 'draw', 'Signer'],
            ['texte', 'title', 'Texte'],
            ['surligner', 'border_color', 'Surligner'],
            ['tampon', 'approval', 'Tampon'],
            ['masquer', 'blur_on', 'Masquer'],
          ] as Array<[AnnotationTool, string, string]>
        ).map(([toolKey, icon, label]) => {
          const active = activeTool === toolKey;
          return (
            <button
              key={toolKey}
              type="button"
              onClick={() => setActiveTool(toolKey)}
              className={`flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer ${
                active
                  ? 'text-dark-primary'
                  : 'text-dark-on-surface-variant hover:text-dark-primary'
              }`}
            >
              <span
                className={`material-symbols-outlined text-headline-md ${
                  active ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {icon}
              </span>
              <span className="font-body text-label-sm">{label}</span>
            </button>
          );
        })}
      </footer>
    </div>
  );
};
