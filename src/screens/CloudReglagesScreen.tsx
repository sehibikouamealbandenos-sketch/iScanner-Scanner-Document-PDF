import React, { useState } from 'react';
import { AppSettings } from '../types';

interface CloudReglagesScreenProps {
  settings: AppSettings;
  storageUsedLabel: string;
  storagePercent: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearCache: () => void;
  onToast: (message: string) => void;
}

export const CloudReglagesScreen: React.FC<CloudReglagesScreenProps> = ({
  settings,
  storageUsedLabel,
  storagePercent,
  onUpdateSettings,
  onClearCache,
  onToast,
}) => {
  const [showQualityPicker, setShowQualityPicker] = useState(false);
  const [showServicesModal, setShowServicesModal] = useState(false);

  const connectedSummary = [
    settings.connectedServices.googleDrive && 'Google Drive',
    settings.connectedServices.icloud && 'iCloud',
    settings.connectedServices.dropbox && 'Dropbox',
  ]
    .filter(Boolean)
    .join(', ');

  const renderSwitch = (
    checked: boolean,
    label: string,
    onToggle: () => void
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-11 h-6 rounded-full p-gutter-xs flex items-center transition-colors duration-state-change shrink-0 cursor-pointer ${
        checked ? 'bg-dark-primary' : 'bg-dark-surface-container-highest'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-full shadow-sm transition-transform duration-state-change ${
          checked
            ? 'translate-x-5 bg-dark-on-primary'
            : 'bg-dark-surface-container-lowest'
        }`}
      />
    </button>
  );

  return (
    <div className="flex flex-col gap-gutter-lg lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
      {/* Carte identité & espace Cloud */}
      <section
        aria-label="Compte et stockage Cloud"
        className="lg:col-span-5 flex flex-col gap-gutter-lg"
      >
        <article className="p-gutter-xl rounded-lg bg-dark-surface-container-lowest shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-12 h-12 rounded-full bg-dark-primary text-dark-on-primary font-headline text-title-md flex items-center justify-center shrink-0">
                <span>ML</span>
              </div>
              <div className="min-w-0">
                <h2 className="font-headline text-title-md text-dark-on-surface truncate">
                  Marc Laurent
                </h2>
                <p className="font-body text-label-md text-dark-on-surface-variant truncate">
                  marc.laurent@iscanner.app
                </p>
              </div>
            </div>
            <span className="shrink-0 px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-variant text-dark-primary font-body text-label-sm">
              Cloud actif
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <div className="flex items-baseline justify-between">
              <span className="font-body text-label-md text-dark-on-surface">
                Espace Cloud
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {storageUsedLabel}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-dark-primary transition-all duration-state-change"
                style={{ width: `${storagePercent}%` }}
              />
            </div>
          </div>
        </article>

        {/* Action de maintenance */}
        <section aria-label="Maintenance" className="hidden lg:block">
          <button
            type="button"
            onClick={onClearCache}
            className="w-full p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low flex items-center justify-between gap-gutter-md transition-colors duration-state-change cursor-pointer"
          >
            <span className="font-body text-label-lg text-dark-error">
              Vider le cache local
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {settings.localCacheMb} Mo
            </span>
          </button>
        </section>
      </section>

      <div className="flex flex-col gap-gutter-lg lg:col-span-7">
        {/* Section Numérisation & IA */}
        <section aria-label="Réglages de numérisation" className="flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-dark-on-surface">
            Numérisation et IA
          </h3>

          <div className="rounded-lg bg-dark-surface-container-lowest shadow-sm divide-y divide-dark-outline-variant">
            {/* Option 1 */}
            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-body text-body-md text-dark-on-surface">
                  Recadrage automatique IA
                </p>
                <p className="font-body text-label-sm text-dark-on-surface-variant">
                  Détecter les bords dès l&apos;ouverture
                </p>
              </div>
              {renderSwitch(
                settings.autoCropAI,
                'Activer le recadrage automatique IA',
                () => onUpdateSettings({ autoCropAI: !settings.autoCropAI })
              )}
            </div>

            {/* Option 2 */}
            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-body text-body-md text-dark-on-surface">
                  OCR automatique
                </p>
                <p className="font-body text-label-sm text-dark-on-surface-variant">
                  Indexer le texte après chaque scan
                </p>
              </div>
              {renderSwitch(
                settings.autoOCR,
                "Activer l'OCR automatique",
                () => onUpdateSettings({ autoOCR: !settings.autoOCR })
              )}
            </div>

            {/* Option 3 */}
            <div>
              <button
                type="button"
                onClick={() => setShowQualityPicker((prev) => !prev)}
                className="w-full p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-dark-surface-container-low transition-colors duration-state-change cursor-pointer"
              >
                <div>
                  <p className="font-body text-body-md text-dark-on-surface">
                    Qualité d&apos;exportation
                  </p>
                  <p className="font-mono text-mono-sm text-dark-primary mt-gutter-xs tabular-nums">
                    {settings.exportQuality}
                  </p>
                </div>
                <span
                  className="material-symbols-outlined text-headline-md text-dark-on-surface-variant"
                  aria-hidden="true"
                >
                  {showQualityPicker ? 'expand_less' : 'chevron_right'}
                </span>
              </button>

              {showQualityPicker && (
                <div className="px-gutter-lg pb-gutter-lg flex items-center gap-gutter-xs flex-wrap">
                  {(
                    [
                      'Standard 150 DPI',
                      'HD 300 DPI',
                      'Ultra 600 DPI',
                    ] as const
                  ).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ exportQuality: q });
                        setShowQualityPicker(false);
                        onToast(`Qualité réglée sur ${q}`);
                      }}
                      className={`px-gutter-md py-1.5 rounded-full font-mono text-mono-sm cursor-pointer ${
                        settings.exportQuality === q
                          ? 'bg-dark-primary text-dark-on-primary'
                          : 'bg-dark-surface-container text-dark-on-surface-variant'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section Cloud & Sécurité */}
        <section aria-label="Cloud et sécurité" className="flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-dark-on-surface">
            Cloud et sécurité
          </h3>

          <div className="rounded-lg bg-dark-surface-container-lowest shadow-sm divide-y divide-dark-outline-variant">
            {/* Option 4 */}
            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-body text-body-md text-dark-on-surface">
                  Sauvegarde Wi-Fi uniquement
                </p>
                <p className="font-body text-label-sm text-dark-on-surface-variant">
                  Économiser les données mobiles
                </p>
              </div>
              {renderSwitch(
                settings.wifiOnlyBackup,
                'Sauvegarder uniquement en Wi-Fi',
                () =>
                  onUpdateSettings({ wifiOnlyBackup: !settings.wifiOnlyBackup })
              )}
            </div>

            {/* Option 5 */}
            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-body text-body-md text-dark-on-surface">
                  Verrouillage biométrique
                </p>
                <p className="font-body text-label-sm text-dark-on-surface-variant">
                  Protéger l&apos;accès aux dossiers chiffrés
                </p>
              </div>
              {renderSwitch(
                settings.biometricLock,
                'Activer le verrouillage biométrique',
                () =>
                  onUpdateSettings({ biometricLock: !settings.biometricLock })
              )}
            </div>

            {/* Option 6 */}
            <button
              type="button"
              onClick={() => setShowServicesModal((prev) => !prev)}
              className="w-full p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-dark-surface-container-low transition-colors duration-state-change cursor-pointer"
            >
              <div>
                <p className="font-body text-body-md text-dark-on-surface">
                  Services connectés
                </p>
                <p className="font-body text-label-sm text-dark-primary mt-gutter-xs">
                  {connectedSummary
                    ? `${connectedSummary} • Connecté`
                    : 'Aucun service connecté'}
                </p>
              </div>
              <span
                className="material-symbols-outlined text-headline-md text-dark-on-surface-variant"
                aria-hidden="true"
              >
                {showServicesModal ? 'expand_less' : 'chevron_right'}
              </span>
            </button>

            {showServicesModal && (
              <div className="p-gutter-lg flex flex-col gap-gutter-sm bg-dark-surface-container-low/50">
                {(
                  [
                    ['googleDrive', 'Google Drive'],
                    ['icloud', 'iCloud Drive'],
                    ['dropbox', 'Dropbox'],
                  ] as const
                ).map(([serviceKey, label]) => (
                  <div
                    key={serviceKey}
                    className="flex items-center justify-between"
                  >
                    <span className="font-body text-body-md text-dark-on-surface">
                      {label}
                    </span>
                    {renderSwitch(
                      settings.connectedServices[serviceKey],
                      `Connecter ${label}`,
                      () =>
                        onUpdateSettings({
                          connectedServices: {
                            ...settings.connectedServices,
                            [serviceKey]: !settings.connectedServices[serviceKey],
                          },
                        })
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Action de maintenance en bas (mobile) */}
        <section aria-label="Maintenance" className="lg:hidden">
          <button
            type="button"
            onClick={onClearCache}
            className="w-full p-gutter-lg rounded-lg bg-dark-surface-container-lowest shadow-sm hover:bg-dark-surface-container-low flex items-center justify-between gap-gutter-md transition-colors duration-state-change cursor-pointer"
          >
            <span className="font-body text-label-lg text-dark-error">
              Vider le cache local
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {settings.localCacheMb} Mo
            </span>
          </button>
        </section>
      </div>
    </div>
  );
};
