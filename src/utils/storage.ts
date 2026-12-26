import type {AppSettings, LibraryItem, PlatformKey, Playlist, RecentLink} from '../types/media';

const STORAGE_KEYS = {
  settings: 'snapload_settings_v1',
  library: 'snapload_library_v1',
  playlists: 'nazzeltube_playlists_v1',
  recent: 'nazzeltube_recent_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultVideoQuality: '1080p',
  defaultAudioQuality: '320',
  autoInspectPaste: true,
  tiktokNoWatermark: true,
  sponsorBlock: true,
  embedSubtitles: false,
  vaultPinHash: null,
  vaultPinSalt: null,
};

export const DEFAULT_PLAYLISTS: Playlist[] = [
  {id: 'pl-watch-later', name: 'للمشاهدة لاحقاً', createdAt: Date.now() - 86400000 * 3},
  {id: 'pl-audio', name: 'صوتيات وموسيقى', createdAt: Date.now() - 86400000 * 2},
];

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {...DEFAULT_SETTINGS, ...parsed};
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLibrary(fallback: LibraryItem[]): LibraryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.library);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as LibraryItem[];
    if (!Array.isArray(parsed)) return fallback;
    return parsed.filter((item) => !item.isLocalObjectUrl);
  } catch {
    return fallback;
  }
}

export function saveLibrary(items: LibraryItem[]): void {
  try {
    const persistable = items.filter((item) => !item.isLocalObjectUrl);
    localStorage.setItem(STORAGE_KEYS.library, JSON.stringify(persistable));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.playlists);
    if (!raw) return DEFAULT_PLAYLISTS;
    const parsed = JSON.parse(raw) as Playlist[];
    if (!Array.isArray(parsed)) return DEFAULT_PLAYLISTS;
    return parsed.filter(
      (p) => p && typeof p.id === 'string' && typeof p.name === 'string'
    );
  } catch {
    return DEFAULT_PLAYLISTS;
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(playlists));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRecentLinks(): RecentLink[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.recent);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentLink[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r) => r && typeof r.url === 'string' && (r.url.startsWith('https://') || r.url.startsWith('http://'))
    ).slice(0, 6);
  } catch {
    return [];
  }
}

export function saveRecentLinks(links: RecentLink[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(links.slice(0, 6)));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildBackupPayload(
  library: LibraryItem[],
  playlists: Playlist[],
  settings: AppSettings
): string {
  const safeLibrary = library.filter((item) => !item.isLocalObjectUrl);
  // Omit PIN hash/salt from portable backup so security stays bound to device
  const {vaultPinHash: _h, vaultPinSalt: _s, ...portableSettings} = settings;
  return JSON.stringify(
    {
      app: 'Nazzel tube',
      version: 1,
      exportedAt: new Date().toISOString(),
      library: safeLibrary,
      playlists,
      settings: portableSettings,
    },
    null,
    2
  );
}

export function parseBackupPayload(rawJson: string): {
  library: LibraryItem[];
  playlists: Playlist[];
  settings?: Partial<AppSettings>;
} | null {
  try {
    const data = JSON.parse(rawJson) as Record<string, unknown>;
    if (!data || typeof data !== 'object' || !Array.isArray(data.library)) {
      return null;
    }
    const cleanLibrary = data.library
      .filter((item): item is LibraryItem => {
        if (!item || typeof item !== 'object') return false;
        const rec = item as Record<string, unknown>;
        return (
          typeof rec.id === 'string' &&
          typeof rec.title === 'string' &&
          typeof rec.url === 'string' &&
          (rec.url.startsWith('https://') || rec.url.startsWith('http://'))
        );
      })
      .map((item) => ({...item, isLocalObjectUrl: false}));

    const cleanPlaylists = Array.isArray(data.playlists)
      ? data.playlists.filter(
          (p): p is Playlist =>
            Boolean(p) &&
            typeof p === 'object' &&
            typeof (p as Record<string, unknown>).id === 'string' &&
            typeof (p as Record<string, unknown>).name === 'string'
        )
      : [];

    const rawSettings =
      data.settings && typeof data.settings === 'object'
        ? (data.settings as Partial<AppSettings>)
        : undefined;
    if (rawSettings) {
      delete rawSettings.vaultPinHash;
      delete rawSettings.vaultPinSalt;
    }

    return {
      library: cleanLibrary,
      playlists: cleanPlaylists,
      settings: rawSettings,
    };
  } catch {
    return null;
  }
}

export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:' || raw.startsWith('/api/') || raw.startsWith('/src/assets/');
  } catch {
    return false;
  }
}

export function detectPlatformClient(rawUrl: string): PlatformKey | null {
  if (!rawUrl.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const pathname = parsed.pathname.toLowerCase();

  if (/\.(mp4|webm|mov|mkv|m4v|mp3|m4a|wav|ogg|flac|jpg|jpeg|png|webp|gif)(\?|$)/.test(pathname)) {
    return 'direct';
  }
  if (host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    return 'youtube';
  }
  if (host.endsWith('tiktok.com') || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    return 'tiktok';
  }
  if (host.endsWith('instagram.com') || host === 'instagr.am') {
    return 'instagram';
  }
  if (host.endsWith('facebook.com') || host === 'fb.watch' || host === 'fb.com') {
    return 'facebook';
  }
  if (host.endsWith('whatsapp.com') || host === 'wa.me') {
    return 'whatsapp';
  }
  if (host === 'x.com' || host.endsWith('twitter.com') || host === 't.co') {
    return 'x';
  }
  if (host.endsWith('vimeo.com')) return 'vimeo';
  if (host.endsWith('soundcloud.com')) return 'soundcloud';
  if (host.endsWith('pinterest.com') || host === 'pin.it') return 'pinterest';
  return 'other';
}

export function formatBytesReadable(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatRelativeArabic(timestamp: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'الآن';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} يوم`;
}

export function estimateLocalStorageBytes(): number {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('snapload_') || k.startsWith('nazzeltube_'))) {
        const v = localStorage.getItem(k) || '';
        total += (k.length + v.length) * 2;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

// Client-side salted SHA-256 PIN hashing via Web Crypto API for Private Vault
export async function hashPinWithSalt(pin: string, existingSalt?: string): Promise<{hash: string; salt: string}> {
  const saltBytes = existingSalt
    ? Uint8Array.from(atob(existingSalt), (c) => c.charCodeAt(0))
    : crypto.getRandomValues(new Uint8Array(16));
  const saltBase64 = existingSalt || btoa(String.fromCharCode(...saltBytes));
  const enc = new TextEncoder();
  const payload = enc.encode(`${saltBase64}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  const hashHex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return {hash: hashHex, salt: saltBase64};
}

export async function verifyPin(pin: string, expectedHash: string, salt: string): Promise<boolean> {
  const {hash} = await hashPinWithSalt(pin, salt);
  if (hash.length !== expectedHash.length) return false;
  let mismatch = 0;
  for (let i = 0; i < hash.length; i++) {
    mismatch |= hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return mismatch === 0;
}
