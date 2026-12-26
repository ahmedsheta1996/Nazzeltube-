export type PlatformKey =
  | 'youtube'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'x'
  | 'vimeo'
  | 'soundcloud'
  | 'pinterest'
  | 'direct'
  | 'other';

export type ActiveTab = 'home' | 'whatsapp' | 'library' | 'settings';

export type MediaKind = 'video' | 'audio' | 'image';

export type DownloadStatus = 'downloading' | 'paused' | 'completed' | 'saved' | 'error';

export interface QualityOption {
  id: string;
  label: string;
  kind: MediaKind;
  format: string;
  resolution?: string;
  bitrate?: string;
  estimatedSize: string;
  badge?: string;
  directUrl?: string;
}

export interface InspectResult {
  url: string;
  platform: PlatformKey;
  platformNameAr: string;
  mode: 'direct' | 'oembed' | 'platform';
  title: string;
  author: string;
  thumbnail: string | null;
  durationHint: string | null;
  contentType: string | null;
  sizeBytes: number | null;
  noWatermarkSupported: boolean;
  noteAr: string;
  qualities: QualityOption[];
  embedUrl: string | null;
}

export interface LibraryItem {
  id: string;
  title: string;
  author: string;
  url: string;
  platform: PlatformKey;
  platformNameAr: string;
  kind: MediaKind;
  format: string;
  qualityLabel: string;
  sizeLabel: string;
  thumbnail: string | null;
  embedUrl?: string | null;
  directPlayUrl?: string | null;
  isLocalObjectUrl?: boolean;
  isDirectDownload?: boolean;
  status: DownloadStatus;
  progress: number;
  speedLabel?: string;
  createdAt: number;
  inVault: boolean;
  isFavorite?: boolean;
  playlistIds?: string[];
  trimStart?: string;
  trimEnd?: string;
  noWatermark?: boolean;
  includeSubtitles?: boolean;
  sponsorBlock?: boolean;
  noteAr?: string;
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
}

export interface RecentLink {
  url: string;
  title: string;
  platform: PlatformKey;
  platformNameAr: string;
  inspectedAt: number;
}

export interface WhatsAppStatusItem {
  id: string;
  fileName: string;
  displayName: string;
  kind: 'video' | 'image';
  objectUrl: string;
  sizeBytes: number;
  mimeType: string;
  addedAt: number;
  inVault: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  defaultVideoQuality: '2160p' | '1080p' | '720p' | '480p';
  defaultAudioQuality: '320' | '192' | 'm4a';
  autoInspectPaste: boolean;
  tiktokNoWatermark: boolean;
  sponsorBlock: boolean;
  embedSubtitles: boolean;
  vaultPinHash: string | null;
  vaultPinSalt: string | null;
}

export interface PlatformMeta {
  key: PlatformKey;
  nameAr: string;
  shortAr: string;
  accentHex: string;
  hintAr: string;
  sampleUrl: string;
  sampleLabelAr: string;
  capabilitiesAr: string[];
}
