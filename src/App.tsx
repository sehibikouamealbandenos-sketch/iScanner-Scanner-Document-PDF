import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { INITIAL_DOCUMENTS, INITIAL_SETTINGS } from './data/initialDocuments';
import { AccueilScreen } from './screens/AccueilScreen';
import { CloudReglagesScreen } from './screens/CloudReglagesScreen';
import { EditionScreen } from './screens/EditionScreen';
import { OcrScreen } from './screens/OcrScreen';
import { OutilsIaScreen } from './screens/OutilsIaScreen';
import { ScannerScreen } from './screens/ScannerScreen';
import { SignatureScreen } from './screens/SignatureScreen';
import { AppSettings, DocPage, ScannedDocument, ScanMode, ScreenId } from './types';

const STORAGE_DOCS_KEY = 'iscanner_documents_v1';
const STORAGE_SETTINGS_KEY = 'iscanner_settings_v1';

export default function App() {
  const [documents, setDocuments] = useState<ScannedDocument[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DOCS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_DOCUMENTS;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) return { ...INITIAL_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // fallback
    }
    return INITIAL_SETTINGS;
  });

  const [activeScreen, setActiveScreen] = useState<ScreenId>('accueil');
  const [cloudSubTab, setCloudSubTab] = useState<'cloud' | 'reglages'>('reglages');
  const [activeDocId, setActiveDocId] = useState<string>(documents[0]?.id || 'doc-bail-lyon');
  const [scannerInitialMode, setScannerInitialMode] = useState<ScanMode>('document');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [biometricPromptDoc, setBiometricPromptDoc] = useState<{
    docId: string;
    targetScreen: ScreenId;
  } | null>(null);

  const fileImportRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(documents));
    } catch {
      // ignore storage quota errors
    }
  }, [documents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const activeDocument = useMemo(
    () => documents.find((d) => d.id === activeDocId) || documents[0],
    [documents, activeDocId]
  );

  // Storage meter calculation (1.4 Go base + documents)
  const { storageUsedLabel, storagePercent } = useMemo(() => {
    const extraBytes = documents.reduce((sum, d) => sum + (d.sizeBytes || 0), 0);
    const totalGb = 1.4 + extraBytes / 1_000_000_000;
    const formatted = `${totalGb.toFixed(1).replace('.', ',')} Go / 5,0 Go`;
    const pct = Math.min(95, Math.max(20, Math.round((totalGb / 5.0) * 100)));
    return { storageUsedLabel: formatted, storagePercent: pct };
  }, [documents]);

  const handleNavigate = (screen: ScreenId, subTab?: 'cloud' | 'reglages') => {
    if (subTab) setCloudSubTab(subTab);
    setActiveScreen(screen);
  };

  const handleOpenDocument = (docId: string, targetScreen: ScreenId = 'edition') => {
    const targetDoc = documents.find((d) => d.id === docId);
    if (targetDoc?.isEncrypted && settings.biometricLock) {
      setBiometricPromptDoc({ docId, targetScreen });
      return;
    }
    setActiveDocId(docId);
    setActiveScreen(targetScreen);
  };

  const handleUpdateDocument = (updated: ScannedDocument) => {
    setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  };

  const handleDeleteDocument = (docId: string) => {
    setDocuments((prev) => {
      const next = prev.filter((d) => d.id !== docId);
      if (activeDocId === docId && next[0]) {
        setActiveDocId(next[0].id);
      }
      return next;
    });
    showToast('Document supprimé');
  };

  const handleRenameDocument = (docId: string, newTitle: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, title: newTitle } : d))
    );
    showToast('Document renommé');
  };

  const handleMergeDocuments = (docIds: string[], mergedTitle: string) => {
    const sources = documents.filter((d) => docIds.includes(d.id));
    if (sources.length < 2) return;
    const combinedPages = sources.flatMap((d) => d.pages);
    const combinedOcr = sources.map((d) => d.ocrText).join('\n\n---\n\n');
    const totalBytes = sources.reduce((sum, d) => sum + d.sizeBytes, 0);
    const sizeLabel =
      totalBytes >= 1_000_000
        ? `${(totalBytes / 1_000_000).toFixed(1).replace('.', ',')} Mo`
        : `${Math.round(totalBytes / 1000)} Ko`;

    const mergedDoc: ScannedDocument = {
      id: `doc-merged-${Date.now()}`,
      title: mergedTitle,
      category: sources[0].category,
      dateLabel: "Aujourd'hui",
      sizeLabel,
      sizeBytes: totalBytes,
      badges: ['Fusionné', 'OCR prêt'],
      isSigned: false,
      isEncrypted: false,
      ocrReady: true,
      ocrConfidence: 99,
      ocrLanguage: 'Français',
      thumbnailType: 'contract',
      pages: combinedPages.map((p, idx) => ({
        ...p,
        id: `merged-p-${Date.now()}-${idx}`,
        label: `Page ${idx + 1}`,
      })),
      ocrText: combinedOcr,
      signature: {
        mode: 'full',
        inkClass: 'text-dark-on-surface',
      },
    };

    setDocuments((prev) => [mergedDoc, ...prev]);
    setActiveDocId(mergedDoc.id);
    showToast(`${sources.length} documents fusionnés`);
  };

  const handleFinishScan = (pages: DocPage[], mode: ScanMode) => {
    if (pages.length === 0) {
      // User clicked Terminer on the initial viewfinder: open active document in Édition
      setActiveScreen('edition');
      return;
    }

    const newDoc: ScannedDocument = {
      id: `doc-scan-${Date.now()}`,
      title:
        mode === 'identite'
          ? 'Pièce d’identité numérisée'
          : `Scan du ${new Date().toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
            })}`,
      category: mode === 'identite' ? 'identite' : 'contrats',
      dateLabel: "Aujourd'hui",
      sizeLabel: `${(pages.length * 0.8).toFixed(1).replace('.', ',')} Mo`,
      sizeBytes: pages.length * 800000,
      badges: settings.autoOCR ? ['Nouveau', 'OCR prêt'] : ['Nouveau'],
      isSigned: false,
      isEncrypted: mode === 'identite',
      ocrReady: settings.autoOCR,
      ocrConfidence: 97,
      ocrLanguage: 'Français',
      thumbnailType: mode === 'identite' ? 'id' : 'contract',
      pages,
      ocrText: 'Texte en attente d’extraction OCR. Appuyez sur "Ré-extraire OCR (IA)" pour analyser l’image.',
      signature: {
        mode: 'full',
        inkClass: 'text-dark-on-surface',
      },
    };

    setDocuments((prev) => [newDoc, ...prev]);
    setActiveDocId(newDoc.id);
    setActiveScreen('edition');
    showToast(`${pages.length} page(s) numérisée(s)`);
  };

  const handleFileImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      const newDocId = `doc-import-${Date.now()}`;
      const baseTitle = file.name.replace(/\.[^/.]+$/, '') || 'Document importé';
      const sizeKb = Math.max(120, Math.round(file.size / 1024));
      const sizeLabel =
        sizeKb >= 1024
          ? `${(sizeKb / 1024).toFixed(1).replace('.', ',')} Mo`
          : `${sizeKb} Ko`;

      const newDoc: ScannedDocument = {
        id: newDocId,
        title: baseTitle,
        category: 'contrats',
        dateLabel: "Aujourd'hui",
        sizeLabel,
        sizeBytes: file.size || 500000,
        badges: settings.autoOCR ? ['Importé', 'OCR prêt'] : ['Importé'],
        isSigned: false,
        isEncrypted: false,
        ocrReady: true,
        ocrConfidence: 96,
        ocrLanguage: 'Français',
        thumbnailType: 'contract',
        pages: [
          {
            id: `imp-p-${Date.now()}`,
            label: 'Page 1',
            imageDataUrl: dataUrl,
            filterPreset: 'ia',
            brightness: 105,
            contrast: 115,
            grayscale: 0,
            rotation: 0,
            cropped: false,
          },
        ],
        ocrText: 'Analyse OCR en cours...',
        signature: {
          mode: 'full',
          inkClass: 'text-dark-on-surface',
        },
      };

      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocId(newDocId);
      setActiveScreen('edition');
      showToast(`Document "${baseTitle}" importé`);

      if (settings.autoOCR && file.type.startsWith('image/')) {
        try {
          const res = await fetch('/api/ai/ocr', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: dataUrl, mode: 'extract' }),
          });
          if (res.ok) {
            const ocrData = await res.json();
            setDocuments((prev) =>
              prev.map((d) =>
                d.id === newDocId
                  ? {
                      ...d,
                      title: ocrData.titleSuggestion || d.title,
                      category: ocrData.categorySuggestion || d.category,
                      ocrText: ocrData.text || d.ocrText,
                      ocrConfidence: ocrData.confidence || 96,
                      ocrLanguage: ocrData.language || 'Français',
                    }
                  : d
              )
            );
          }
        } catch {
          // User can manually trigger OCR in OcrScreen
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <>
      <input
        ref={fileImportRef}
        type="file"
        accept="image/*"
        onChange={handleFileImportChange}
        className="hidden"
      />

      <AppShell
        activeScreen={activeScreen}
        cloudSubTab={cloudSubTab}
        onNavigate={handleNavigate}
        onImportFiles={() => fileImportRef.current?.click()}
        storageUsedLabel={storageUsedLabel}
        storagePercent={storagePercent}
      >
        {activeScreen === 'accueil' && (
          <AccueilScreen
            documents={documents}
            onOpenDocument={handleOpenDocument}
            onStartScan={(mode = 'document') => {
              setScannerInitialMode(mode);
              setActiveScreen('scanner');
            }}
            onImportFromGallery={() => fileImportRef.current?.click()}
            onMergeDocuments={handleMergeDocuments}
            onDeleteDocument={handleDeleteDocument}
            onRenameDocument={handleRenameDocument}
            onNavigate={(s) => handleNavigate(s)}
          />
        )}

        {activeScreen === 'scanner' && (
          <ScannerScreen
            initialMode={scannerInitialMode}
            autoCropAI={settings.autoCropAI}
            exportQuality={settings.exportQuality}
            onBack={() => setActiveScreen('accueil')}
            onFinishScan={handleFinishScan}
          />
        )}

        {activeScreen === 'edition' && activeDocument && (
          <EditionScreen
            document={activeDocument}
            onUpdateDocument={handleUpdateDocument}
            onBack={() => setActiveScreen('accueil')}
            onNavigate={(s) => setActiveScreen(s)}
            onSaveComplete={() => {
              showToast('Modifications enregistrées');
              setActiveScreen('ocr');
            }}
          />
        )}

        {activeScreen === 'signature' && activeDocument && (
          <SignatureScreen
            document={activeDocument}
            onUpdateDocument={handleUpdateDocument}
            onBack={() => setActiveScreen('edition')}
            onApply={() => {
              showToast('Signature appliquée au PDF');
              setActiveScreen('ocr');
            }}
          />
        )}

        {activeScreen === 'ocr' && activeDocument && (
          <OcrScreen
            document={activeDocument}
            onUpdateDocument={handleUpdateDocument}
            onBack={() => setActiveScreen('edition')}
            onToast={showToast}
          />
        )}

        {activeScreen === 'outils-ia' && <OutilsIaScreen onToast={showToast} />}

        {activeScreen === 'cloud-reglages' && (
          <CloudReglagesScreen
            settings={settings}
            storageUsedLabel={storageUsedLabel}
            storagePercent={storagePercent}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            onClearCache={() => {
              setSettings((prev) => ({ ...prev, localCacheMb: 0 }));
              showToast('Cache local vidé (48 Mo libérés)');
            }}
            onToast={showToast}
          />
        )}
      </AppShell>

      {/* Modal verrouillage biométrique pour documents chiffrés */}
      {biometricPromptDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBiometricPromptDoc(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-md shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-full bg-dark-surface-variant text-dark-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                fingerprint
              </span>
            </div>
            <div>
              <h3 className="font-headline text-title-lg text-dark-on-surface">
                Dossier chiffré
              </h3>
              <p className="font-body text-body-md text-dark-on-surface-variant mt-gutter-xs">
                Confirmez l&apos;accès biométrique pour ouvrir ce document d&apos;identité.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm w-full">
              <button
                type="button"
                onClick={() => setBiometricPromptDoc(null)}
                className="flex-1 py-2.5 rounded-full bg-dark-surface-container text-dark-on-surface-variant font-body text-label-md cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const { docId, targetScreen } = biometricPromptDoc;
                  setBiometricPromptDoc(null);
                  setActiveDocId(docId);
                  setActiveScreen(targetScreen);
                }}
                className="flex-1 py-2.5 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-md cursor-pointer"
              >
                Déverrouiller
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-dark-inverse-surface text-dark-inverse-on-surface font-body text-label-md shadow-lg pointer-events-none whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </>
  );
}
