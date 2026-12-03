import { AiAnalysisResult, AiToolId, AppSettings, ScannedDocument } from '../types';

export const SCAN_DESK_SAMPLE_IMAGE = '/src/assets/images/scan_desk_doc_1796262919561.jpg';

export const AI_TOOL_SAMPLES: Record<AiToolId, AiAnalysisResult> = {
  comptage: {
    badge: 'Aperçu • Comptage',
    metric: '98% confiance',
    title: '14 éléments détectés',
    description:
      'Lot de pièces métalliques identifiées automatiquement avec marqueurs numérotés.',
    details: [
      '6 écrous hexagonaux en acier inoxydable',
      '4 boulons filetés M8 / M10',
      '4 rondelles plates en laiton',
    ],
    markers: [
      { x: 18, y: 18, label: '1' },
      { x: 36, y: 18, label: '2' },
      { x: 51, y: 20, label: '3' },
      { x: 78, y: 18, label: '4' },
      { x: 25, y: 34, label: '5' },
      { x: 46, y: 34, label: '6' },
      { x: 75, y: 34, label: '7' },
      { x: 14, y: 49, label: '8' },
      { x: 28, y: 49, label: '9' },
      { x: 49, y: 49, label: '10' },
      { x: 69, y: 49, label: '11' },
      { x: 85, y: 42, label: '12' },
      { x: 26, y: 64, label: '13' },
      { x: 23, y: 82, label: '14' },
    ],
    imageUrl: '/src/assets/images/sample_objects_count_1796262919953.jpg',
  },
  maths: {
    badge: 'Aperçu • Résolution',
    metric: '2 étapes',
    title: '2x + 5 = 19  →  x = 7',
    description:
      'Équation manuscrite reconnue : soustraire 5 des deux côtés, puis diviser par 2.',
    details: [
      'Étape 1 : 2x + 5 - 5 = 19 - 5  ⇒  2x = 14',
      'Étape 2 : 2x / 2 = 14 / 2  ⇒  x = 7',
      'Vérification : 2(7) + 5 = 14 + 5 = 19 ✓',
    ],
    markers: [{ x: 52, y: 58, label: 'x=7' }],
    imageUrl: '/src/assets/images/sample_math_notes_1796262920500.jpg',
  },
  mesure: {
    badge: 'Aperçu • Mesure AR',
    metric: '± 1 cm',
    title: '18,4 m² (4,6 m × 4,0 m)',
    description:
      'Dimensions de la pièce calculées par caméra avec exportation du plan coté.',
    details: [
      'Longueur mur fenêtre : 4,60 m',
      'Largeur séjour : 4,00 m',
      'Hauteur sous plafond estimée : 2,85 m',
      'Surface au sol : 18,40 m²',
    ],
    markers: [
      { x: 24, y: 74, label: '4,6 m' },
      { x: 74, y: 76, label: '4,0 m' },
      { x: 52, y: 24, label: '2,85 m' },
    ],
    imageUrl: '/src/assets/images/sample_room_measure_1796262921352.jpg',
  },
};

export const INITIAL_DOCUMENTS: ScannedDocument[] = [
  {
    id: 'doc-bail-lyon',
    title: 'Bail Appartement Lyon 6e',
    category: 'contrats',
    dateLabel: "Aujourd'hui",
    sizeLabel: '2,4 Mo',
    sizeBytes: 2400000,
    badges: ['Signé', 'OCR prêt'],
    isSigned: true,
    isEncrypted: false,
    ocrReady: true,
    ocrConfidence: 99,
    ocrLanguage: 'Français',
    thumbnailType: 'contract',
    ocrText: `CONTRAT DE BAIL — Réf. LY-2026-084

Article 1 — Désignation du bien
Appartement T3 situé au 18 Cours Franklin Roosevelt, 69006 Lyon, d'une surface habitable de 68 m².

Article 2 — Loyer et charges
Le loyer mensuel est fixé à 1 280,00 € hors charges, payable le 5 de chaque mois par virement bancaire.`,
    signature: {
      mode: 'full',
      inkClass: 'text-dark-on-surface',
      highlighted: true,
    },
    pages: [
      {
        id: 'bail-p1',
        label: 'Page 1',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'CONTRAT DE BAIL',
          ref: 'Réf. LY-2026-084',
          badge: 'ORIGINAL',
          articles: [
            {
              title: 'Article 1 — Désignation du bien',
              body: "Appartement T3 situé au 18 Cours Franklin Roosevelt, 69006 Lyon, d'une surface habitable de 68 m².",
            },
            {
              title: 'Article 2 — Loyer et charges',
              body: 'Le loyer mensuel est fixé à 1 280,00 € hors charges, payable le 5 de chaque mois par virement bancaire.',
              highlight: '1 280,00 € hors charges',
            },
          ],
          footerDate: 'Fait à Lyon, le 2 déc. 2026',
          footerStatus: 'Paraphe validé',
        },
      },
      {
        id: 'bail-p2',
        label: 'Page 2',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'ANNEXE — ÉTAT DES LIEUX',
          ref: 'Réf. LY-2026-084-B',
          badge: 'PAGE 2',
          articles: [
            {
              title: 'Article 3 — Dépôt de garantie',
              body: "Un dépôt de garantie d'un montant de 1 280,00 € est versé à la signature du présent bail.",
            },
            {
              title: 'Article 4 — Durée et préavis',
              body: 'Le bail est conclu pour une durée de trois ans renouvelable, avec préavis légal d’un mois en zone tendue.',
            },
          ],
          footerDate: 'Paraphé le 2 déc. 2026',
          footerStatus: 'Conforme',
        },
      },
    ],
  },
  {
    id: 'doc-facture-edf',
    title: 'Facture EDF Nov. 2026',
    category: 'factures',
    dateLabel: 'Hier',
    sizeLabel: '640 Ko',
    sizeBytes: 640000,
    badges: ['Factures'],
    isSigned: false,
    isEncrypted: false,
    ocrReady: true,
    ocrConfidence: 98,
    ocrLanguage: 'Français',
    thumbnailType: 'invoice',
    ocrText: `EDF PARTICULIERS — FACTURE N° 2026-11-9482

Client : Marc Laurent — 18 Cours Franklin Roosevelt, 69006 Lyon
Période : 01/11/2026 au 30/11/2026
Consommation : 342 kWh (Tarif Bleu Option Base)
Montant TTC à payer : 89,40 €`,
    signature: {
      mode: 'initials',
      inkClass: 'text-dark-primary',
      highlighted: false,
    },
    pages: [
      {
        id: 'edf-p1',
        label: 'Page 1',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'FACTURE ÉLECTRICITÉ',
          ref: 'N° 2026-11-9482',
          badge: 'PAYÉE',
          articles: [
            {
              title: 'Titulaire du contrat',
              body: 'Marc Laurent — PDL 14209876543210 — 18 Cours Franklin Roosevelt, 69006 Lyon.',
            },
            {
              title: 'Détail de facturation',
              body: 'Consommation mesurée : 342 kWh. Montant total TTC prélevé le 28 nov. 2026 : 89,40 €.',
              highlight: '89,40 €',
            },
          ],
          footerDate: 'Émise le 25 nov. 2026',
          footerStatus: 'Prélèvement effectué',
        },
      },
      {
        id: 'edf-p2',
        label: 'Page 2',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'HISTORIQUE & TAXES',
          ref: 'N° 2026-11-9482',
          badge: 'DÉTAIL',
          articles: [
            {
              title: 'Contribution et TVA',
              body: 'Accise sur l’électricité : 7,18 € · TVA 20% : 13,45 € · Abonnement mensuel : 12,80 €.',
            },
          ],
          footerDate: 'Archive comptable',
          footerStatus: 'Vérifié',
        },
      },
    ],
  },
  {
    id: 'doc-passeport-id',
    title: 'Passeport & Carte Vitale',
    category: 'identite',
    dateLabel: '29 nov.',
    sizeLabel: '1,1 Mo',
    sizeBytes: 1100000,
    badges: ['Chiffré'],
    isSigned: false,
    isEncrypted: true,
    ocrReady: true,
    ocrConfidence: 97,
    ocrLanguage: 'Français',
    thumbnailType: 'id',
    ocrText: `RÉPUBLIQUE FRANÇAISE — PASSEPORT BIOMÉTRIQUE

Nom : LAURENT
Prénoms : Marc, Henri
Date de naissance : 14/05/1991
Numéro de document : 24FR892014
Date d'expiration : 18/06/2034`,
    signature: {
      mode: 'initials',
      inkClass: 'text-dark-on-surface',
      highlighted: false,
    },
    pages: [
      {
        id: 'id-p1',
        label: 'Recto',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'PASSEPORT BIOMÉTRIQUE',
          ref: '24FR892014',
          badge: 'CHIFFRÉ',
          articles: [
            {
              title: 'Identité du titulaire',
              body: 'LAURENT Marc Henri · Né le 14/05/1991 à Paris (75) · Nationalité Française.',
            },
            {
              title: 'Validité officielle',
              body: 'Délivré par la Préfecture du Rhône le 19/06/2024 · Expire le 18/06/2034.',
            },
          ],
          footerDate: 'Coffre-fort AES-256',
          footerStatus: 'Document protégé',
        },
      },
      {
        id: 'id-p2',
        label: 'Verso',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'CARTE VITALE',
          ref: 'N° 1 91 05 75 112 084',
          badge: 'VERSO',
          articles: [
            {
              title: 'Assuré social',
              body: 'CPAM du Rhône — Droits ouverts régime général sans mention particulière.',
            },
          ],
          footerDate: 'Mise à jour 2026',
          footerStatus: 'Valide',
        },
      },
    ],
  },
  {
    id: 'doc-notes-paris',
    title: 'Note de frais Paris',
    category: 'factures',
    dateLabel: '26 nov.',
    sizeLabel: '920 Ko',
    sizeBytes: 920000,
    badges: ['OCR prêt'],
    isSigned: false,
    isEncrypted: false,
    ocrReady: true,
    ocrConfidence: 99,
    ocrLanguage: 'Français',
    thumbnailType: 'expense',
    ocrText: `NOTE DE FRAIS — DÉPLACEMENT PARIS

Billet TGV INOUI Lyon Part-Dieu ↔ Paris Gare de Lyon : 118,00 €
Hôtel Saint-Germain (1 nuit) : 164,50 €
Déjeuner client (TVA 10%) : 42,80 €
Total remboursable TTC : 325,30 €`,
    signature: {
      mode: 'full',
      inkClass: 'text-dark-on-surface',
      highlighted: false,
    },
    pages: [
      {
        id: 'paris-p1',
        label: 'Page 1',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'NOTE DE FRAIS',
          ref: 'MISSION PAR-1126',
          badge: 'OCR PRÊT',
          articles: [
            {
              title: 'Transport ferroviaire',
              body: 'TGV INOUI A/R Lyon Part-Dieu ↔ Paris Gare de Lyon — Classe 1 : 118,00 € TTC.',
            },
            {
              title: 'Hébergement & restauration',
              body: 'Nuitée + déjeuner professionnel : 207,30 € TTC. Total général : 325,30 €.',
              highlight: '325,30 €',
            },
          ],
          footerDate: 'Soumis le 26 nov. 2026',
          footerStatus: 'Justificatifs joints',
        },
      },
      {
        id: 'paris-p2',
        label: 'Page 2',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'JUSTIFICATIF SNCF',
          ref: 'DOSSIER WXK94L',
          badge: 'BILLET',
          articles: [
            {
              title: 'Trajet Aller — 25 nov. 2026',
              body: 'Départ 07h04 Lyon Part-Dieu · Arrivée 09h01 Paris Gare de Lyon · Voiture 3 Place 42.',
            },
          ],
          footerDate: 'SNCF Voyageurs',
          footerStatus: 'Validé',
        },
      },
      {
        id: 'paris-p3',
        label: 'Page 3',
        filterPreset: 'ia',
        brightness: 105,
        contrast: 115,
        grayscale: 0,
        rotation: 0,
        cropped: false,
        structuredContent: {
          heading: 'FACTURE HÔTEL',
          ref: 'HSG-2026-441',
          badge: 'REÇU',
          articles: [
            {
              title: 'Séjour 25 → 26 nov. 2026',
              body: 'Chambre Supérieure + Taxe de séjour Paris : 164,50 € TTC acquittés par carte.',
            },
          ],
          footerDate: 'Hôtel Saint-Germain',
          footerStatus: 'Acquitté',
        },
      },
    ],
  },
];

export const INITIAL_SETTINGS: AppSettings = {
  autoCropAI: true,
  autoOCR: true,
  exportQuality: 'HD 300 DPI',
  wifiOnlyBackup: false,
  biometricLock: true,
  connectedServices: {
    googleDrive: true,
    dropbox: false,
    icloud: true,
  },
  localCacheMb: 48,
};
