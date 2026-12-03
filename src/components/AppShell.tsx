import React from 'react';
import { ScreenId } from '../types';

interface AppShellProps {
  activeScreen: ScreenId;
  cloudSubTab?: 'cloud' | 'reglages';
  onNavigate: (screen: ScreenId, subTab?: 'cloud' | 'reglages') => void;
  onImportFiles: () => void;
  storageUsedLabel: string;
  storagePercent: number;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeScreen,
  cloudSubTab = 'reglages',
  onNavigate,
  onImportFiles,
  storageUsedLabel,
  storagePercent,
  children,
}) => {
  const isMainShell =
    activeScreen === 'accueil' ||
    activeScreen === 'outils-ia' ||
    activeScreen === 'cloud-reglages';

  if (!isMainShell) {
    return (
      <div className="min-h-screen w-full bg-dark-surface text-dark-on-surface">
        <div className="min-h-screen w-full max-w-md lg:max-w-5xl mx-auto bg-dark-surface flex flex-col">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-dark-surface text-dark-on-surface flex">
      {/* Desktop sidebar rail (lg+) to prevent a narrow mobile strip on 1440px screens */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-dark-surface-container-lowest border-r border-dark-outline-variant p-gutter-xl justify-between">
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded-full bg-dark-primary text-dark-on-primary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                document_scanner
              </span>
            </div>
            <div>
              <h1 className="font-headline text-title-lg text-dark-on-surface leading-none">
                iScanner
              </h1>
              <span className="font-body text-label-sm text-dark-primary inline-flex items-center gap-gutter-xs mt-gutter-xs">
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  cloud_done
                </span>
                Synchronisé
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="w-full py-3 px-4 rounded-full bg-dark-primary text-dark-on-primary font-body text-label-lg shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-state-change flex items-center justify-center gap-gutter-sm cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              photo_camera
            </span>
            <span className="whitespace-nowrap">Nouveau scan</span>
          </button>

          <nav aria-label="Navigation latérale" className="flex flex-col gap-gutter-xs">
            <button
              type="button"
              onClick={() => onNavigate('accueil')}
              className={`w-full px-4 py-3 rounded-lg flex items-center gap-gutter-md font-body text-label-lg transition-colors duration-state-change cursor-pointer ${
                activeScreen === 'accueil'
                  ? 'bg-dark-surface-variant text-dark-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-headline-md ${
                  activeScreen === 'accueil' ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                folder_open
              </span>
              <span className="whitespace-nowrap">Documents</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('outils-ia')}
              className={`w-full px-4 py-3 rounded-lg flex items-center gap-gutter-md font-body text-label-lg transition-colors duration-state-change cursor-pointer ${
                activeScreen === 'outils-ia'
                  ? 'bg-dark-surface-variant text-dark-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-headline-md ${
                  activeScreen === 'outils-ia' ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                auto_fix_high
              </span>
              <span className="whitespace-nowrap">Outils IA</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('cloud-reglages', 'cloud')}
              className={`w-full px-4 py-3 rounded-lg flex items-center gap-gutter-md font-body text-label-lg transition-colors duration-state-change cursor-pointer ${
                activeScreen === 'cloud-reglages' && cloudSubTab === 'cloud'
                  ? 'bg-dark-surface-variant text-dark-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-headline-md ${
                  activeScreen === 'cloud-reglages' && cloudSubTab === 'cloud'
                    ? 'material-symbols-filled'
                    : ''
                }`}
                aria-hidden="true"
              >
                cloud_queue
              </span>
              <span className="whitespace-nowrap">Cloud</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('cloud-reglages', 'reglages')}
              className={`w-full px-4 py-3 rounded-lg flex items-center gap-gutter-md font-body text-label-lg transition-colors duration-state-change cursor-pointer ${
                activeScreen === 'cloud-reglages' && cloudSubTab === 'reglages'
                  ? 'bg-dark-surface-variant text-dark-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-headline-md ${
                  activeScreen === 'cloud-reglages' && cloudSubTab === 'reglages'
                    ? 'material-symbols-filled'
                    : ''
                }`}
                aria-hidden="true"
              >
                settings
              </span>
              <span className="whitespace-nowrap">Réglages</span>
            </button>
          </nav>
        </div>

        {/* Bottom Storage & Profile Summary in Desktop Sidebar */}
        <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-baseline justify-between">
              <span className="font-body text-label-sm text-dark-on-surface-variant">
                Espace Cloud
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                {storageUsedLabel}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-dark-primary transition-all duration-state-change"
                style={{ width: `${storagePercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('cloud-reglages', 'reglages')}
              className="flex items-center gap-gutter-sm min-w-0 text-left hover:opacity-90 cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-dark-surface-variant text-dark-primary font-headline text-label-md flex items-center justify-center shrink-0">
                ML
              </span>
              <div className="min-w-0">
                <p className="font-body text-label-md text-dark-on-surface truncate">
                  Marc Laurent
                </p>
                <p className="font-body text-label-sm text-dark-on-surface-variant truncate">
                  Compte actif
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onImportFiles}
              aria-label="Importer un fichier"
              title="Importer un fichier"
              className="w-9 h-9 rounded-full bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                upload_file
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Container (exact Stitch max-w-md on mobile, full responsive workspace on lg+) */}
      <div className="min-h-screen w-full max-w-md lg:max-w-5xl mx-auto bg-dark-surface flex flex-col relative">
        {/* Stitch Mobile Header (hidden on lg+ where sidebar shows brand/profile) */}
        <header className="lg:hidden bg-dark-surface px-page-margin pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-dark-primary text-dark-on-primary flex items-center justify-center shadow-sm">
              <span
                className="material-symbols-outlined material-symbols-filled text-title-lg"
                aria-hidden="true"
              >
                document_scanner
              </span>
            </div>
            <div>
              <h1 className="font-headline text-title-lg text-dark-on-surface leading-none">
                iScanner
              </h1>
              <span className="font-body text-label-sm text-dark-primary inline-flex items-center gap-gutter-xs mt-gutter-xs">
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  cloud_done
                </span>
                Synchronisé
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onImportFiles}
              aria-label="Importer un fichier"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container-lowest text-dark-on-surface shadow-sm hover:bg-dark-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                upload_file
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cloud-reglages', 'reglages')}
              aria-label="Mon compte"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-variant text-dark-primary font-headline text-label-lg hover:bg-dark-surface-container transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span>ML</span>
            </button>
          </div>
        </header>

        {/* Desktop top context bar */}
        <header className="hidden lg:flex items-center justify-between px-8 pt-6 pb-2">
          <div>
            <p className="font-body text-label-sm text-dark-on-surface-variant">
              Espace de travail iScanner
            </p>
            <h2 className="font-headline text-headline-md text-dark-on-surface">
              {activeScreen === 'accueil' && 'Accueil et documents'}
              {activeScreen === 'outils-ia' && 'Outils de vision IA'}
              {activeScreen === 'cloud-reglages' &&
                (cloudSubTab === 'cloud' ? 'Synchronisation Cloud' : 'Cloud et réglages')}
            </h2>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onImportFiles}
              className="inline-flex items-center gap-gutter-sm px-4 py-2 rounded-full bg-dark-surface-container-lowest text-dark-on-surface shadow-sm hover:bg-dark-surface-container-low font-body text-label-md transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                upload_file
              </span>
              <span className="whitespace-nowrap">Importer un fichier</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-page-margin lg:px-8 pb-gutter-xl lg:pt-4 flex flex-col gap-gutter-lg">
          {children}
        </main>

        {/* Stitch Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Navigation principale"
          className="lg:hidden sticky bottom-0 z-30 mt-auto bg-dark-surface-container-lowest border-t border-dark-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-around"
        >
          <button
            type="button"
            onClick={() => onNavigate('accueil')}
            className={`flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer min-w-[44px] ${
              activeScreen === 'accueil'
                ? 'text-dark-primary'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-headline-md ${
                activeScreen === 'accueil' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              folder_open
            </span>
            <span className="font-body text-label-sm whitespace-nowrap">Documents</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('outils-ia')}
            className={`flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer min-w-[44px] ${
              activeScreen === 'outils-ia'
                ? 'text-dark-primary'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-headline-md ${
                activeScreen === 'outils-ia' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              auto_fix_high
            </span>
            <span className="font-body text-label-sm whitespace-nowrap">Outils IA</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            aria-label="Scanner un nouveau document"
            className="w-12 h-12 rounded-full bg-dark-primary text-dark-on-primary shadow-md flex items-center justify-center hover:bg-dark-primary-container transition-transform duration-state-change active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
              photo_camera
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cloud-reglages', 'cloud')}
            className={`flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer min-w-[44px] ${
              activeScreen === 'cloud-reglages' && cloudSubTab === 'cloud'
                ? 'text-dark-primary'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-headline-md ${
                activeScreen === 'cloud-reglages' && cloudSubTab === 'cloud'
                  ? 'material-symbols-filled'
                  : ''
              }`}
              aria-hidden="true"
            >
              cloud_queue
            </span>
            <span className="font-body text-label-sm whitespace-nowrap">Cloud</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cloud-reglages', 'reglages')}
            className={`flex flex-col items-center gap-gutter-xs transition-colors duration-state-change cursor-pointer min-w-[44px] ${
              activeScreen === 'cloud-reglages' && cloudSubTab === 'reglages'
                ? 'text-dark-primary'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-headline-md ${
                activeScreen === 'cloud-reglages' && cloudSubTab === 'reglages'
                  ? 'material-symbols-filled'
                  : ''
              }`}
              aria-hidden="true"
            >
              settings
            </span>
            <span className="font-body text-label-sm whitespace-nowrap">Réglages</span>
          </button>
        </nav>
      </div>
    </div>
  );
};
