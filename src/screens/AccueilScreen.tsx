import React, { useMemo, useState } from 'react';
import { DocCategory, ScannedDocument, ScanMode, ScreenId } from '../types';

interface AccueilScreenProps {
  documents: ScannedDocument[];
  onOpenDocument: (docId: string, targetScreen?: ScreenId) => void;
  onStartScan: (mode?: ScanMode) => void;
  onImportFromGallery: () => void;
  onMergeDocuments: (docIds: string[], mergedTitle: string) => void;
  onDeleteDocument: (docId: string) => void;
  onRenameDocument: (docId: string, newTitle: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const AccueilScreen: React.FC<AccueilScreenProps> = ({
  documents,
  onOpenDocument,
  onStartScan,
  onImportFromGallery,
  onMergeDocuments,
  onDeleteDocument,
  onRenameDocument,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'tous' | DocCategory>('tous');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'signed' | 'ocr' | 'encrypted'>('all');
  const [menuDocId, setMenuDocId] = useState<string | null>(null);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [selectedMergeIds, setSelectedMergeIds] = useState<string[]>([]);
  const [mergeTitle, setMergeTitle] = useState('Dossier fusionné PDF');
  const [renamingDoc, setRenamingDoc] = useState<{ id: string; title: string } | null>(null);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchCat = activeFilter === 'tous' || doc.category === activeFilter;
      const matchQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.ocrText.toLowerCase().includes(q) ||
        doc.badges.some((b) => b.toLowerCase().includes(q));
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'signed' && doc.isSigned) ||
        (statusFilter === 'ocr' && doc.ocrReady) ||
        (statusFilter === 'encrypted' && doc.isEncrypted);
      return matchCat && matchQuery && matchStatus;
    });
  }, [documents, activeFilter, searchQuery, statusFilter]);

  const toggleMergeSelection = (id: string) => {
    setSelectedMergeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmMerge = () => {
    if (selectedMergeIds.length < 2) return;
    onMergeDocuments(selectedMergeIds, mergeTitle.trim() || 'Dossier fusionné PDF');
    setShowMergeModal(false);
    setSelectedMergeIds([]);
  };

  const renderThumbnail = (doc: ScannedDocument) => {
    const firstImg = doc.pages[0]?.imageDataUrl;
    if (firstImg) {
      return (
        <div className="w-12 h-16 rounded-sm bg-dark-surface-container-low overflow-hidden shrink-0 border border-dark-outline-variant relative">
          <img
            src={firstImg}
            alt={doc.title}
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-dark-surface-container-lowest/90 font-mono text-[9px] text-dark-primary leading-tight">
            PDF
          </span>
        </div>
      );
    }

    if (doc.thumbnailType === 'id') {
      return (
        <div className="w-12 h-16 rounded-sm bg-dark-surface-container-low p-gutter-xs flex flex-col justify-between shrink-0 border border-dark-outline-variant">
          <div className="w-4 h-4 rounded-sm bg-dark-surface-variant self-center mt-gutter-xs" />
          <div className="flex flex-col gap-gutter-xs">
            <div className="w-full h-1 rounded-full bg-dark-outline-variant" />
            <div className="w-3/4 h-1 rounded-full bg-dark-outline-variant" />
          </div>
          <span className="font-mono text-mono-sm text-dark-primary self-end leading-none">
            ID
          </span>
        </div>
      );
    }

    const barColor =
      doc.thumbnailType === 'invoice'
        ? 'bg-dark-secondary text-dark-secondary'
        : doc.thumbnailType === 'expense'
        ? 'bg-dark-tertiary text-dark-tertiary'
        : 'bg-dark-primary text-dark-primary';
    const [bgBar, textLabel] = barColor.split(' ');

    return (
      <div className="w-12 h-16 rounded-sm bg-dark-surface-container-low p-gutter-xs flex flex-col justify-between shrink-0 border border-dark-outline-variant">
        <div className={`w-6 h-1 rounded-full ${bgBar}`} />
        <div className="flex flex-col gap-gutter-xs">
          <div className="w-full h-1 rounded-full bg-dark-outline-variant" />
          <div className="w-4/5 h-1 rounded-full bg-dark-outline-variant" />
          <div className="w-3/5 h-1 rounded-full bg-dark-outline-variant" />
        </div>
        <span className={`font-mono text-mono-sm ${textLabel} self-end leading-none`}>
          PDF
        </span>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-gutter-lg lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
      {/* Left column on desktop (full stack on mobile) */}
      <div className="flex flex-col gap-gutter-lg lg:col-span-5">
        {/* Barre de recherche OCR */}
        <section aria-label="Recherche de documents" className="flex flex-col gap-gutter-sm">
          <form
            onSubmit={(e) => e.preventDefault()}
            role="search"
            className="w-full flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-dark-surface-container-lowest shadow-sm focus-within:ring-2 focus-within:ring-dark-primary"
          >
            <span
              className="material-symbols-outlined text-headline-md text-dark-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Rechercher un document ou un texte OCR"
              placeholder="Rechercher un document..."
              className="w-full bg-transparent border-0 p-0 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:outline-none focus:ring-0"
            />
            <button
              type="button"
              onClick={() => setShowAdvancedFilter((prev) => !prev)}
              aria-label="Filtrer la recherche"
              aria-expanded={showAdvancedFilter}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0 cursor-pointer transition-colors ${
                showAdvancedFilter || statusFilter !== 'all'
                  ? 'bg-dark-surface-variant text-dark-primary'
                  : 'text-dark-primary hover:bg-dark-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                tune
              </span>
            </button>
          </form>

          {showAdvancedFilter && (
            <div className="flex items-center gap-gutter-xs flex-wrap p-gutter-sm rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant">
              {(
                [
                  ['all', 'Tous'],
                  ['signed', 'Signés'],
                  ['ocr', 'OCR prêt'],
                  ['encrypted', 'Chiffrés'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-gutter-md py-1 rounded-full font-body text-label-sm cursor-pointer transition-colors ${
                    statusFilter === key
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Carte héro d'action rapide : Nouveau scan IA */}
        <section aria-label="Action rapide de numérisation">
          <article className="w-full p-gutter-xl rounded-lg bg-dark-primary text-dark-on-primary shadow-md flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-md">
              <div>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-secondary-container text-dark-on-secondary-container font-body text-label-sm mb-gutter-sm">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-label-md"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  Détection IA active
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-primary text-balance">
                  Nouveau scan IA
                </h2>
                <p className="font-body text-body-md text-dark-on-primary mt-gutter-xs text-pretty">
                  Recadrage automatique, suppression des ombres et OCR instantané.
                </p>
              </div>
            </header>
            <footer className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onStartScan('document')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-dark-surface-container-lowest text-dark-primary font-body text-label-lg shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  photo_camera
                </span>
                <span className="whitespace-nowrap">Scanner</span>
              </button>
              <button
                type="button"
                onClick={onImportFromGallery}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-dark-primary-container text-dark-on-primary-container font-body text-label-md hover:bg-dark-surface-variant hover:text-dark-on-surface transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  photo_library
                </span>
                <span className="whitespace-nowrap">Galerie</span>
              </button>
            </footer>
          </article>
        </section>

        {/* Grille 2x2 d'outils intelligents */}
        <section aria-label="Outils intelligents" className="flex flex-col gap-gutter-md">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              Outils rapides
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('outils-ia')}
              className="font-body text-label-md text-dark-primary hover:underline cursor-pointer"
            >
              Tout voir
            </button>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md items-stretch">
            {/* Outil 1 : Texte OCR */}
            <button
              type="button"
              onClick={() => {
                if (documents[0]) onOpenDocument(documents[0].id, 'ocr');
              }}
              className="text-left h-full p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer flex flex-col gap-gutter-sm"
            >
              <div className="w-10 h-10 rounded-full bg-dark-surface-variant flex items-center justify-center text-dark-primary">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  text_fields
                </span>
              </div>
              <div>
                <h3 className="font-headline text-title-md text-dark-on-surface">
                  Texte OCR
                </h3>
                <p className="font-body text-label-md text-dark-on-surface-variant mt-gutter-xs">
                  Extraire et copier
                </p>
              </div>
            </button>

            {/* Outil 2 : Signer un PDF */}
            <button
              type="button"
              onClick={() => {
                if (documents[0]) onOpenDocument(documents[0].id, 'signature');
              }}
              className="text-left h-full p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer flex flex-col gap-gutter-sm"
            >
              <div className="w-10 h-10 rounded-full bg-dark-surface-variant flex items-center justify-center text-dark-primary">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  draw
                </span>
              </div>
              <div>
                <h3 className="font-headline text-title-md text-dark-on-surface">
                  Signer PDF
                </h3>
                <p className="font-body text-label-md text-dark-on-surface-variant mt-gutter-xs">
                  Paraphe et date
                </p>
              </div>
            </button>

            {/* Outil 3 : Carte ID */}
            <button
              type="button"
              onClick={() => onStartScan('identite')}
              className="text-left h-full p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer flex flex-col gap-gutter-sm"
            >
              <div className="w-10 h-10 rounded-full bg-dark-surface-variant flex items-center justify-center text-dark-primary">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  badge
                </span>
              </div>
              <div>
                <h3 className="font-headline text-title-md text-dark-on-surface">
                  Carte ID
                </h3>
                <p className="font-body text-label-md text-dark-on-surface-variant mt-gutter-xs">
                  Recto-verso auto
                </p>
              </div>
            </button>

            {/* Outil 4 : Fusionner PDF */}
            <button
              type="button"
              onClick={() => {
                setSelectedMergeIds(documents.slice(0, 2).map((d) => d.id));
                setShowMergeModal(true);
              }}
              className="text-left h-full p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer flex flex-col gap-gutter-sm"
            >
              <div className="w-10 h-10 rounded-full bg-dark-surface-variant flex items-center justify-center text-dark-primary">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  picture_as_pdf
                </span>
              </div>
              <div>
                <h3 className="font-headline text-title-md text-dark-on-surface">
                  Fusionner
                </h3>
                <p className="font-body text-label-md text-dark-on-surface-variant mt-gutter-xs">
                  Combiner PDF
                </p>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Right column on desktop (Documents récents) */}
      <section
        aria-label="Documents récents"
        className="flex flex-col gap-gutter-md lg:col-span-7"
      >
        <div className="flex items-baseline justify-between">
          <h2 className="font-headline text-title-lg text-dark-on-surface">
            Documents récents
          </h2>
          <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
            {filteredDocs.length} {filteredDocs.length > 1 ? 'fichiers' : 'fichier'}
          </span>
        </div>

        {/* Filtres dossiers en pilules */}
        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
          {(
            [
              ['tous', `Tous (${documents.length})`],
              ['contrats', 'Contrats'],
              ['factures', 'Factures'],
              ['identite', 'Identité'],
            ] as const
          ).map(([filterKey, label]) => {
            const isSelected = activeFilter === filterKey;
            return (
              <button
                key={filterKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveFilter(filterKey)}
                className={`shrink-0 inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-body text-label-md shadow-sm transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'bg-dark-surface-container-lowest text-dark-on-surface-variant hover:bg-dark-surface-container-low'
                }`}
              >
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Fil chronologique des documents */}
        <div className="flex flex-col gap-gutter-md">
          {filteredDocs.length === 0 ? (
            <div className="p-gutter-xl rounded-lg bg-dark-surface-container-lowest text-center flex flex-col items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-headline-lg text-dark-on-surface-variant"
                aria-hidden="true"
              >
                search_off
              </span>
              <p className="font-body text-body-md text-dark-on-surface">
                Aucun document ne correspond à votre recherche.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('tous');
                  setStatusFilter('all');
                }}
                className="px-gutter-lg py-gutter-xs rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-md cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            filteredDocs.map((doc) => (
              <article
                key={doc.id}
                className="relative w-full p-gutter-md rounded-lg bg-dark-surface-container-lowest shadow-sm flex items-center gap-gutter-md hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
                onClick={() => onOpenDocument(doc.id, 'edition')}
              >
                {renderThumbnail(doc)}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-gutter-xs flex-wrap">
                    {doc.badges.map((badge, idx) => (
                      <span
                        key={`${doc.id}-b-${idx}`}
                        className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm ${
                          badge === 'Signé' || badge === 'Chiffré'
                            ? 'bg-dark-surface-variant text-dark-primary'
                            : 'bg-dark-surface-container text-dark-on-surface-variant'
                        }`}
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-body text-title-md text-dark-on-surface truncate mt-gutter-xs">
                    {doc.title}
                  </h3>
                  <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums mt-gutter-xs">
                    {doc.dateLabel} • {doc.pages.length} p. • {doc.sizeLabel}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Actions pour ${doc.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuDocId((prev) => (prev === doc.id ? null : doc.id));
                  }}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    more_vert
                  </span>
                </button>

                {menuDocId === doc.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-4 top-14 z-20 w-48 rounded-md bg-dark-surface-container-high border border-dark-outline-variant shadow-lg py-1 flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDocId(null);
                        onOpenDocument(doc.id, 'edition');
                      }}
                      className="px-4 py-2.5 text-left font-body text-body-md text-dark-on-surface hover:bg-dark-surface-container flex items-center gap-gutter-sm cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md text-dark-primary">
                        tune
                      </span>
                      Éditer et filtres
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDocId(null);
                        onOpenDocument(doc.id, 'ocr');
                      }}
                      className="px-4 py-2.5 text-left font-body text-body-md text-dark-on-surface hover:bg-dark-surface-container flex items-center gap-gutter-sm cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md text-dark-primary">
                        text_fields
                      </span>
                      Extraire OCR
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDocId(null);
                        onOpenDocument(doc.id, 'signature');
                      }}
                      className="px-4 py-2.5 text-left font-body text-body-md text-dark-on-surface hover:bg-dark-surface-container flex items-center gap-gutter-sm cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md text-dark-primary">
                        draw
                      </span>
                      Signer le PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDocId(null);
                        setRenamingDoc({ id: doc.id, title: doc.title });
                      }}
                      className="px-4 py-2.5 text-left font-body text-body-md text-dark-on-surface hover:bg-dark-surface-container flex items-center gap-gutter-sm cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md text-dark-on-surface-variant">
                        edit
                      </span>
                      Renommer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDocId(null);
                        onDeleteDocument(doc.id);
                      }}
                      className="px-4 py-2.5 text-left font-body text-body-md text-dark-error hover:bg-dark-surface-container flex items-center gap-gutter-sm cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md">delete</span>
                      Supprimer
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>

      {/* Modal Fusionner PDF */}
      {showMergeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowMergeModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg text-dark-on-surface">
                Fusionner des documents
              </h3>
              <button
                type="button"
                onClick={() => setShowMergeModal(false)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-full bg-dark-surface-container text-dark-on-surface-variant flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-body text-label-md text-dark-on-surface-variant">
                Nom du fichier combiné
              </label>
              <input
                type="text"
                value={mergeTitle}
                onChange={(e) => setMergeTitle(e.target.value)}
                className="w-full rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant px-3 py-2 font-body text-body-md text-dark-on-surface focus:ring-2 focus:ring-dark-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs max-h-60 overflow-y-auto">
              {documents.map((doc) => {
                const checked = selectedMergeIds.includes(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => toggleMergeSelection(doc.id)}
                    className={`w-full p-3 rounded-md flex items-center justify-between gap-gutter-sm border text-left cursor-pointer transition-colors ${
                      checked
                        ? 'bg-dark-surface-variant border-dark-primary text-dark-on-surface'
                        : 'bg-dark-surface-container-lowest border-dark-outline-variant text-dark-on-surface-variant'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-body text-label-lg truncate text-dark-on-surface">
                        {doc.title}
                      </p>
                      <p className="font-mono text-mono-sm tabular-nums">
                        {doc.pages.length} p. • {doc.sizeLabel}
                      </p>
                    </div>
                    <span
                      className={`material-symbols-outlined text-headline-md ${
                        checked ? 'text-dark-primary' : 'text-dark-outline'
                      }`}
                    >
                      {checked ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={selectedMergeIds.length < 2}
              onClick={handleConfirmMerge}
              className="w-full py-3 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-lg disabled:opacity-40 cursor-pointer"
            >
              Combiner ({selectedMergeIds.length} sélectionnés)
            </button>
          </div>
        </div>
      )}

      {/* Modal Renommer */}
      {renamingDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRenamingDoc(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">
              Renommer le document
            </h3>
            <input
              type="text"
              value={renamingDoc.title}
              onChange={(e) =>
                setRenamingDoc((prev) => (prev ? { ...prev, title: e.target.value } : null))
              }
              className="w-full rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant px-3 py-2 font-body text-body-md text-dark-on-surface focus:ring-2 focus:ring-dark-primary focus:outline-none"
            />
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setRenamingDoc(null)}
                className="px-4 py-2 rounded-full bg-dark-surface-container text-dark-on-surface-variant font-body text-label-md cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  if (renamingDoc.title.trim()) {
                    onRenameDocument(renamingDoc.id, renamingDoc.title.trim());
                  }
                  setRenamingDoc(null);
                }}
                className="px-4 py-2 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md cursor-pointer"
              >
                Valider
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
