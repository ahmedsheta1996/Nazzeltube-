import {useEffect, useRef, useState} from 'react';
import {
  FolderDown,
  Home,
  MessageCircle,
  Settings,
} from 'lucide-react';
import {HomeView} from './components/HomeView';
import {OfflineBanner} from './components/InstallAppCard';
import {LibraryView} from './components/LibraryView';
import {MiniPlayer} from './components/MiniPlayer';
import {QualitySheet} from './components/QualitySheet';
import {SettingsView} from './components/SettingsView';
import {WhatsAppSaverView} from './components/WhatsAppSaverView';
import {INITIAL_LIBRARY_ITEMS} from './data/platforms';
import type {
  ActiveTab,
  AppSettings,
  InspectResult,
  LibraryItem,
  Playlist,
  QualityOption,
  RecentLink,
  WhatsAppStatusItem,
} from './types/media';
import {
  buildBackupPayload,
  loadLibrary,
  loadPlaylists,
  loadRecentLinks,
  loadSettings,
  parseBackupPayload,
  saveLibrary,
  savePlaylists,
  saveRecentLinks,
  saveSettings,
} from './utils/storage';

const NAV_ITEMS: Array<{key: ActiveTab; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {key: 'home', label: 'الرئيسية', icon: Home},
  {key: 'whatsapp', label: 'حالات واتساب', icon: MessageCircle},
  {key: 'library', label: 'التنزيلات', icon: FolderDown},
  {key: 'settings', label: 'الإعدادات', icon: Settings},
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [library, setLibrary] = useState<LibraryItem[]>(() => loadLibrary(INITIAL_LIBRARY_ITEMS));
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());
  const [recentLinks, setRecentLinks] = useState<RecentLink[]>(() => loadRecentLinks());
  const [whatsappStatuses, setWhatsappStatuses] = useState<WhatsAppStatusItem[]>([]);

  const [urlInput, setUrlInput] = useState('');
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspectResult, setInspectResult] = useState<InspectResult | null>(null);

  const [playingItem, setPlayingItem] = useState<LibraryItem | null>(null);
  const [playQueue, setPlayQueue] = useState<LibraryItem[]>([]);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync dual-theme .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist library, playlists, and recent links locally
  useEffect(() => {
    saveLibrary(library);
  }, [library]);

  useEffect(() => {
    savePlaylists(playlists);
  }, [playlists]);

  useEffect(() => {
    saveRecentLinks(recentLinks);
  }, [recentLinks]);

  // Clean up object URLs on unmount
  const statusUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const urls = statusUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Handle Android Web Share Target (?url= or ?text= containing a link)
  const shareHandledRef = useRef(false);
  useEffect(() => {
    if (shareHandledRef.current) return;
    shareHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('url') || '';
    const sharedText = params.get('text') || '';
    const candidate = sharedUrl || (sharedText.match(/https?:\/\/[^\s]+/i)?.[0] ?? '');
    if (candidate && (candidate.startsWith('http://') || candidate.startsWith('https://'))) {
      setUrlInput(candidate);
      window.history.replaceState({}, '', window.location.pathname);
      void handleInspectSingle(candidate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }

  function updateSettings(partial: Partial<AppSettings>) {
    setSettings((prev) => ({...prev, ...partial}));
  }

  async function inspectUrlOnServer(targetUrl: string): Promise<InspectResult> {
    const res = await fetch('/api/inspect', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url: targetUrl}),
    });
    const data = (await res.json()) as InspectResult & {error?: string};
    if (!res.ok) {
      throw new Error(data.error || 'تعذر فحص الرابط.');
    }
    return data;
  }

  async function handleInspectSingle(rawUrl: string) {
    setIsInspecting(true);
    setInspectError(null);
    try {
      const result = await inspectUrlOnServer(rawUrl);
      setInspectResult(result);
      setRecentLinks((prev) => {
        const entry: RecentLink = {
          url: result.url,
          title: result.title,
          platform: result.platform,
          platformNameAr: result.platformNameAr,
          inspectedAt: Date.now(),
        };
        return [entry, ...prev.filter((r) => r.url !== result.url)].slice(0, 6);
      });
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'حدث خطأ أثناء فحص الرابط.');
    } finally {
      setIsInspecting(false);
    }
  }

  async function handleInspectBatch(urls: string[]) {
    setIsInspecting(true);
    setInspectError(null);
    let added = 0;
    try {
      const subset = urls.slice(0, 10);
      const settled = await Promise.allSettled(subset.map((u) => inspectUrlOnServer(u)));
      const newItems: LibraryItem[] = [];
      settled.forEach((res) => {
        if (res.status === 'fulfilled') {
          const info = res.value;
          const q = info.qualities[0];
          newItems.push({
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: info.title,
            author: info.author,
            url: info.url,
            platform: info.platform,
            platformNameAr: info.platformNameAr,
            kind: q?.kind || 'video',
            format: q?.format || 'MP4',
            qualityLabel: q?.resolution || q?.bitrate || q?.label || 'قياسي',
            sizeLabel: q?.estimatedSize || 'غير محدد',
            thumbnail: info.thumbnail,
            embedUrl: info.embedUrl,
            directPlayUrl: info.mode === 'direct' ? info.url : null,
            isDirectDownload: info.mode === 'direct',
            status: info.mode === 'direct' ? 'completed' : 'saved',
            progress: 100,
            createdAt: Date.now(),
            inVault: false,
            noteAr: info.noteAr,
          });
          added++;
        }
      });

      if (newItems.length > 0) {
        setLibrary((prev) => [...newItems, ...prev]);
        setActiveTab('library');
        showToast(`تمت إضافة ${added} رابط إلى التنزيلات`);
      } else {
        setInspectError('لم نتمكن من فحص أي رابط من القائمة. تأكد من صحة الروابط.');
      }
    } finally {
      setIsInspecting(false);
    }
  }

  function handleConfirmDownload(payload: {
    result: InspectResult;
    quality: QualityOption;
    noWatermark: boolean;
    includeSubtitles: boolean;
    sponsorBlock: boolean;
    saveToVault: boolean;
    isFavorite: boolean;
    playlistId: string | null;
    trimStart?: string;
    trimEnd?: string;
  }) {
    const {
      result,
      quality,
      noWatermark,
      includeSubtitles,
      sponsorBlock,
      saveToVault,
      isFavorite,
      playlistId,
      trimStart,
      trimEnd,
    } = payload;
    const isDirect = result.mode === 'direct' && Boolean(quality.directUrl);

    const newItem: LibraryItem = {
      id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: result.title,
      author: result.author,
      url: result.url,
      platform: result.platform,
      platformNameAr: result.platformNameAr,
      kind: quality.kind,
      format: quality.format,
      qualityLabel: quality.resolution || quality.bitrate || quality.label,
      sizeLabel: quality.estimatedSize,
      thumbnail: result.thumbnail,
      embedUrl: result.embedUrl,
      directPlayUrl: isDirect ? result.url : null,
      isDirectDownload: isDirect,
      status: isDirect ? 'completed' : 'saved',
      progress: 100,
      createdAt: Date.now(),
      inVault: saveToVault,
      isFavorite,
      playlistIds: playlistId ? [playlistId] : [],
      trimStart,
      trimEnd,
      noWatermark,
      includeSubtitles,
      sponsorBlock,
      noteAr: result.noteAr,
    };

    setLibrary((prev) => [newItem, ...prev]);
    setInspectResult(null);

    if (isDirect && quality.directUrl) {
      const a = document.createElement('a');
      a.href = quality.directUrl;
      a.download = result.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('بدأ تحميل الملف المباشر وتمت إضافته للمكتبة');
    } else {
      showToast(
        saveToVault
          ? 'تم حفظ العنصر في الخزنة الخاصة'
          : 'تمت إضافة العنصر إلى قائمة التنزيلات'
      );
      setActiveTab('library');
    }
  }

  function handleExportBackup() {
    const json = buildBackupPayload(library, playlists, settings);
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nazzel-tube-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('تم تصدير النسخة الاحتياطية بنجاح');
  }

  async function handleImportBackup(file: File) {
    try {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      if (!parsed) {
        showToast('ملف النسخة الاحتياطية غير صالح');
        return;
      }
      setLibrary(parsed.library);
      if (parsed.playlists.length > 0) setPlaylists(parsed.playlists);
      if (parsed.settings) {
        setSettings((prev) => ({...prev, ...parsed.settings}));
      }
      showToast(`تمت استعادة ${parsed.library.length} عنصر من النسخة الاحتياطية`);
    } catch {
      showToast('تعذر قراءة ملف النسخة الاحتياطية');
    }
  }

  function handleImportWhatsAppFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    const added: WhatsAppStatusItem[] = [];

    files.forEach((file) => {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) return;
      const objectUrl = URL.createObjectURL(file);
      statusUrlsRef.current.add(objectUrl);
      added.push({
        id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: file.name,
        displayName: file.name.replace(/\.[^/.]+$/, ''),
        kind: file.type.startsWith('video/') ? 'video' : 'image',
        objectUrl,
        sizeBytes: file.size,
        mimeType: file.type,
        addedAt: Date.now(),
        inVault: false,
      });
    });

    if (added.length > 0) {
      setWhatsappStatuses((prev) => [...added, ...prev]);
      showToast(`تم استيراد ${added.length} حالة بنجاح`);
    } else {
      showToast('اختر ملفات صور أو فيديو صالحة');
    }
  }

  function handleRemoveWhatsAppStatus(id: string) {
    setWhatsappStatuses((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        URL.revokeObjectURL(target.objectUrl);
        statusUrlsRef.current.delete(target.objectUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  }

  function handleClearWhatsApp() {
    setWhatsappStatuses((prev) => {
      prev.forEach((i) => {
        URL.revokeObjectURL(i.objectUrl);
        statusUrlsRef.current.delete(i.objectUrl);
      });
      return [];
    });
    showToast('تم مسح قائمة الحالات المؤقتة');
  }

  function handlePlayWhatsApp(status: WhatsAppStatusItem) {
    setPlayingItem({
      id: status.id,
      title: status.displayName,
      author: 'حالة واتساب محلية',
      url: status.objectUrl,
      platform: 'whatsapp',
      platformNameAr: 'واتساب',
      kind: status.kind,
      format: status.kind === 'video' ? 'MP4' : 'IMAGE',
      qualityLabel: 'جودة أصلية',
      sizeLabel: `${(status.sizeBytes / (1024 * 1024)).toFixed(1)} MB`,
      thumbnail: status.kind === 'image' ? status.objectUrl : null,
      directPlayUrl: status.objectUrl,
      isLocalObjectUrl: true,
      status: 'completed',
      progress: 100,
      createdAt: status.addedAt,
      inVault: status.inVault,
    });
  }

  function handleSaveWhatsAppToVault(status: WhatsAppStatusItem) {
    const newItem: LibraryItem = {
      id: `wv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: status.displayName,
      author: 'حالة واتساب',
      url: status.objectUrl,
      platform: 'whatsapp',
      platformNameAr: 'واتساب',
      kind: status.kind,
      format: status.kind === 'video' ? 'MP4' : 'IMAGE',
      qualityLabel: 'الأصلية',
      sizeLabel: `${Math.max(1, Math.round(status.sizeBytes / 1024))} KB`,
      thumbnail: status.kind === 'image' ? status.objectUrl : null,
      directPlayUrl: status.objectUrl,
      isLocalObjectUrl: true,
      status: 'completed',
      progress: 100,
      createdAt: Date.now(),
      inVault: true,
    };
    setLibrary((prev) => [newItem, ...prev]);
    showToast('تم نقل الحالة إلى الخزنة الخاصة');
  }

  function handlePrimaryHeaderAction() {
    setActiveTab('home');
    window.setTimeout(() => {
      urlInputRef.current?.focus();
      urlInputRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 60);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] dark:bg-[#0D1117] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#0D1117]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Nazzel tube
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-slate-900 dark:text-white border-amber-500 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrimaryHeaderAction}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              إضافة رابط
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'home' && (
          <HomeView
            urlInput={urlInput}
            onChangeUrl={setUrlInput}
            onInspectSingle={handleInspectSingle}
            onInspectBatch={handleInspectBatch}
            isInspecting={isInspecting}
            inspectError={inspectError}
            onClearError={() => setInspectError(null)}
            onNavigate={setActiveTab}
            inputRef={urlInputRef}
            libraryCount={library.length}
            whatsappCount={whatsappStatuses.length}
            recentLinks={recentLinks}
            onClearRecent={() => {
              setRecentLinks([]);
              showToast('تم مسح سجل آخر الروابط');
            }}
            onToast={showToast}
          />
        )}

        {activeTab === 'whatsapp' && (
          <WhatsAppSaverView
            statuses={whatsappStatuses}
            onImportFiles={handleImportWhatsAppFiles}
            onRemoveStatus={handleRemoveWhatsAppStatus}
            onClearAll={handleClearWhatsApp}
            onPlayStatus={handlePlayWhatsApp}
            onSaveToVault={handleSaveWhatsAppToVault}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            items={library}
            playlists={playlists}
            settings={settings}
            vaultUnlocked={vaultUnlocked}
            onUnlockVault={() => setVaultUnlocked(true)}
            onLockVault={() => setVaultUnlocked(false)}
            onPlay={(item, queue) => {
              setPlayQueue(queue);
              setPlayingItem(item);
            }}
            onTogglePause={(id) =>
              setLibrary((prev) =>
                prev.map((i) =>
                  i.id === id
                    ? {...i, status: i.status === 'paused' ? 'downloading' : 'paused'}
                    : i
                )
              )
            }
            onRetry={(id) =>
              setLibrary((prev) =>
                prev.map((i) => (i.id === id ? {...i, status: 'saved', progress: 100} : i))
              )
            }
            onToggleVault={(id) => {
              setLibrary((prev) =>
                prev.map((i) => (i.id === id ? {...i, inVault: !i.inVault} : i))
              );
              showToast('تم تحديث حالة الخزنة الخاصة');
            }}
            onToggleFavorite={(id) => {
              setLibrary((prev) =>
                prev.map((i) => (i.id === id ? {...i, isFavorite: !i.isFavorite} : i))
              );
            }}
            onRenameItem={(id, newTitle) => {
              setLibrary((prev) =>
                prev.map((i) => (i.id === id ? {...i, title: newTitle} : i))
              );
              if (playingItem?.id === id) {
                setPlayingItem((prev) => (prev ? {...prev, title: newTitle} : null));
              }
              showToast('تم تحديث الاسم');
            }}
            onAssignPlaylist={(itemId, playlistId) => {
              setLibrary((prev) =>
                prev.map((i) =>
                  i.id === itemId
                    ? {...i, playlistIds: playlistId ? [playlistId] : []}
                    : i
                )
              );
              showToast(playlistId ? 'تم النقل إلى قائمة التشغيل' : 'تمت الإزالة من القائمة');
            }}
            onCreatePlaylist={(name) => {
              const newPl: Playlist = {
                id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name,
                createdAt: Date.now(),
              };
              setPlaylists((prev) => [...prev, newPl]);
              showToast(`تم إنشاء قائمة «${name}»`);
            }}
            onDeletePlaylist={(playlistId) => {
              setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
              setLibrary((prev) =>
                prev.map((i) => ({
                  ...i,
                  playlistIds: (i.playlistIds || []).filter((id) => id !== playlistId),
                }))
              );
              showToast('تم حذف القائمة');
            }}
            onDelete={(id) => {
              setLibrary((prev) => prev.filter((i) => i.id !== id));
              if (playingItem?.id === id) setPlayingItem(null);
            }}
            onClearCompleted={() => {
              setLibrary((prev) =>
                prev.filter((i) => i.inVault || i.status === 'downloading' || i.status === 'paused')
              );
              showToast('تم تنظيف العناصر المكتملة');
            }}
            onGoToSettings={() => setActiveTab('settings')}
            onGoHome={handlePrimaryHeaderAction}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={updateSettings}
            onExportBackup={handleExportBackup}
            onImportBackup={(file) => void handleImportBackup(file)}
            onClearAllLibrary={() => {
              setLibrary([]);
              setPlayingItem(null);
              showToast('تم مسح سجل المكتبة بالكامل');
            }}
            libraryCount={library.length}
            onToast={showToast}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 py-5">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Nazzel tube · تجربة عربية نظيفة وخالية من الإعلانات لتحميل وتنظيم الوسائط</span>
          <span>جميع التفضيلات والخزنة الخاصة تُخزّن محلياً على جهازك</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="تنقل الجوال"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe bg-white/95 dark:bg-[#0D1117]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive
                  ? 'text-amber-600 dark:text-amber-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] leading-tight whitespace-nowrap truncate max-w-full px-1">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Quality Picker Sheet / Modal */}
      {inspectResult && (
        <QualitySheet
          result={inspectResult}
          settings={settings}
          playlists={playlists}
          onClose={() => setInspectResult(null)}
          onConfirm={handleConfirmDownload}
          onOpenWhatsApp={() => setActiveTab('whatsapp')}
        />
      )}

      {/* Floating Mini Player with queue navigation */}
      {playingItem && (() => {
        const idx = playQueue.findIndex((q) => q.id === playingItem.id);
        const hasPrev = idx > 0;
        const hasNext = idx >= 0 && idx < playQueue.length - 1;
        return (
          <MiniPlayer
            item={playingItem}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={hasPrev ? () => setPlayingItem(playQueue[idx - 1]) : undefined}
            onNext={hasNext ? () => setPlayingItem(playQueue[idx + 1]) : undefined}
            onClose={() => setPlayingItem(null)}
          />
        );
      })()}

      {/* Offline Connectivity Notice */}
      <OfflineBanner />

      {/* Subtle Transient Toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold shadow-lg animate-fade-in whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
