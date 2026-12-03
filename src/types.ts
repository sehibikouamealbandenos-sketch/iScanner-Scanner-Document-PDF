export type ScreenId =
  | 'accueil'
  | 'scanner'
  | 'edition'
  | 'signature'
  | 'ocr'
  | 'outils-ia'
  | 'cloud-reglages';

export type DocCategory = 'contrats' | 'factures' | 'identite';

export type FilterPreset = 'ia' | 'nb' | 'contraste' | 'original';

export type ScanMode = 'document' | 'identite' | 'ocr' | 'qr';

export type AiToolId = 'comptage' | 'maths' | 'mesure';

export type ExportFormat = 'PDF' | 'DOCX' | 'TXT' | 'JPG';

export type SignatureInk =
  | 'text-dark-on-surface'
  | 'text-dark-primary'
  | 'text-dark-tertiary';

export interface StructuredArticle {
  title: string;
  body: string;
  highlight?: string;
}

export interface StructuredPageContent {
  heading: string;
  ref: string;
  badge: string;
  articles: StructuredArticle[];
  footerDate: string;
  footerStatus: string;
}

export interface DocPage {
  id: string;
  label: string;
  imageDataUrl?: string;
  structuredContent?: StructuredPageContent;
  filterPreset: FilterPreset;
  brightness: number;
  contrast: number;
  grayscale: number;
  rotation: number;
  cropped: boolean;
}

export interface DocumentSignature {
  mode: 'full' | 'initials' | 'drawn';
  inkClass: SignatureInk;
  drawnDataUrl?: string;
  stamp?: string;
  customNote?: string;
  redacted?: boolean;
  highlighted?: boolean;
}

export interface ScannedDocument {
  id: string;
  title: string;
  category: DocCategory;
  dateLabel: string;
  sizeLabel: string;
  sizeBytes: number;
  badges: string[];
  isSigned: boolean;
  isEncrypted: boolean;
  ocrReady: boolean;
  ocrText: string;
  ocrConfidence: number;
  ocrLanguage: string;
  thumbnailType: 'contract' | 'invoice' | 'id' | 'expense';
  pages: DocPage[];
  signature: DocumentSignature;
}

export interface AppSettings {
  autoCropAI: boolean;
  autoOCR: boolean;
  exportQuality: 'Standard 150 DPI' | 'HD 300 DPI' | 'Ultra 600 DPI';
  wifiOnlyBackup: boolean;
  biometricLock: boolean;
  connectedServices: {
    googleDrive: boolean;
    dropbox: boolean;
    icloud: boolean;
  };
  localCacheMb: number;
}

export interface AiAnalysisResult {
  badge: string;
  metric: string;
  title: string;
  description: string;
  details: string[];
  markers: Array<{ x: number; y: number; label: string }>;
  imageUrl: string;
}
