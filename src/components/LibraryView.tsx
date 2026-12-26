import {useMemo, useState} from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Film,
  FolderPlus,
  Image as ImageIcon,
  ListVideo,
  Lock,
  Music,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Star,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type {AppSettings, LibraryItem, PlatformKey, Playlist} from '../types/media';
import {formatRelativeArabic, isSafeHttpUrl, verifyPin} from '../utils/storage';
import {getPlatformStyle, PlatformIcon} from './PlatformIcon';

type LibraryFilter = 'all' | 'favorites' | 'active' | 'video' | 'audio' | 'image' | 'vault';

interface LibraryViewProps {
  items: LibraryItem[];
  playlists: Playlist[];
  settings: AppSettings;
  vaultUnlocked: boolean;
  onUnlockVault: () => void;
  onLockVault: () => void;
  onPlay: (item: LibraryItem, queue: LibraryItem[]) => void;
  onTogglePause: (id: string) => void;
  onRetry: (id: string) => void;
  onToggleVault: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRenameItem: (id: string, newTitle: string) => void;
  onAssignPlaylist: (itemId: string, playlistId: string | null) => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onDelete: (id: string) => void;
  onClearCompleted: () => void;
  onGoToSettings: () => void;
  onGoHome: () => void;
}

export function LibraryView({
  items,
  playlists,
  settings,
  vaultUnlocked,
  onUnlockVault,
  onLockVault,
  onPlay,
  onTogglePause,
  onRetry,
  onToggleVault,
  onToggleFavorite,
  onRenameItem,
  onAssignPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onDelete,
  onClearCompleted,
  onGoToSettings,
  onGoHome,
}: LibraryViewProps) {
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('all');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showNewPlaylist, setShowNewPlaylist] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | PlatformKey>('all');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const hasPin = Boolean(settings.vaultPinHash && settings.vaultPinSalt);

  const counts = useMemo(() => {
    const publicItems = items.filter((i) => !i.inVault);
    return {
      all: publicItems.length,
      favorites: publicItems.filter((i) => i.isFavorite).length,
      active: publicItems.filter((i) => i.status === 'downloading' || i.status === 'paused').length,
      video: publicItems.filter((i) => i.kind === 'video').length,
      audio: publicItems.filter((i) => i.kind === 'audio').length,
      image: publicItems.filter((i) => i.kind === 'image').length,
      vault: items.filter((i) => i.inVault).length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'vault') {
        if (!item.inVault) return false;
      } else {
        if (item.inVault) return false;
        if (filter === 'favorites' && !item.isFavorite) return false;
        if (filter === 'active' && item.status !== 'downloading' && item.status !== 'paused') {
          return false;
        }
        if ((filter === 'video' || filter === 'audio' || filter === 'image') && item.kind !== filter) {
          return false;
        }
        if (selectedPlaylistId !== 'all' && !(item.playlistIds || []).includes(selectedPlaylistId)) {
          return false;
        }
      }
      if (platformFilter !== 'all' && item.platform !== platformFilter) return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q) ||
          item.platformNameAr.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, filter, selectedPlaylistId, platformFilter, searchQuery]);

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!settings.vaultPinHash || !settings.vaultPinSalt) return;
    setCheckingPin(true);
    setPinError(null);
    const ok = await verifyPin(pinInput, settings.vaultPinHash, settings.vaultPinSalt);
    setCheckingPin(false);
    if (ok) {
      setPinInput('');
      onUnlockVault();
    } else {
      setPinError('رمز PIN غير صحيح. حاول مرة أخرى.');
    }
  }

  function handleCreatePlaylistSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
    setShowNewPlaylist(false);
  }

  function commitRename(id: string) {
    const trimmed = editingTitle.trim();
    if (trimmed) onRenameItem(id, trimmed);
    setEditingId(null);
    setEditingTitle('');
  }

  function triggerDownloadFile(item: LibraryItem) {
    if (item.isDirectDownload && item.directPlayUrl) {
      const a = document.createElement('a');
      a.href = `/api/proxy-download?url=${encodeURIComponent(item.url)}&name=${encodeURIComponent(item.title)}`;
      a.download = item.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    if (item.isLocalObjectUrl && item.directPlayUrl) {
      const a = document.createElement('a');
      a.href = item.directPlayUrl;
      a.download = item.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  const tabs: Array<{key: LibraryFilter; label: string; count: number; icon?: React.ReactNode}> = [
    {key: 'all', label: 'الكل', count: counts.all},
    {key: 'favorites', label: 'المفضلة', count: counts.favorites, icon: <Star className="h-3.5 w-3.5" />},
    {key: 'video', label: 'فيديو', count: counts.video, icon: <Film className="h-3.5 w-3.5" />},
    {key: 'audio', label: 'صوت', count: counts.audio, icon: <Music className="h-3.5 w-3.5" />},
    {key: 'image', label: 'صور', count: counts.image, icon: <ImageIcon className="h-3.5 w-3.5" />},
    {key: 'vault', label: 'الخزنة', count: counts.vault, icon: <Lock className="h-3.5 w-3.5" />},
  ];

  const statusLabel = (s: LibraryItem['status']): string => {
    switch (s) {
      case 'downloading':
        return 'جاري التنزيل';
      case 'paused':
        return 'متوقف مؤقتاً';
      case 'completed':
        return 'مكتمل';
      case 'saved':
        return 'محفوظ في المكتبة';
      case 'error':
        return 'تعذّر التحميل';
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            التنزيلات والمكتبة
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            رتّب ملفاتك في قوائم تشغيل ومفضلة، عدّل الأسماء، وشغّل القائمة كاملة في المشغّل المدمج.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {filter !== 'vault' && (
            <button
              type="button"
              onClick={() => setShowNewPlaylist((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap"
            >
              <FolderPlus className="h-4 w-4" />
              <span>قائمة جديدة</span>
            </button>
          )}
          {filter === 'vault' && vaultUnlocked && hasPin && (
            <button
              type="button"
              onClick={onLockVault}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>قفل الخزنة</span>
            </button>
          )}
          {counts.all > 0 && filter !== 'vault' && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              تنظيف المكتمل
            </button>
          )}
        </div>
      </div>

      {/* Create playlist inline form */}
      {showNewPlaylist && (
        <form
          onSubmit={handleCreatePlaylistSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3.5 rounded-2xl bg-white dark:bg-[#161B22] border border-amber-500/40"
        >
          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder="مثال: قرآن كريم، شروحات، سفر، جيم..."
            autoFocus
            className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={!newPlaylistName.trim()}
              className="px-4 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold whitespace-nowrap"
            >
              إنشاء
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewPlaylist(false);
                setNewPlaylistName('');
              }}
              className="px-3 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Filter tabs + search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.key
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في المكتبة..."
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'all' | PlatformKey)}
            aria-label="تصفية حسب المنصة"
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          >
            <option value="all">كل المنصات</option>
            <option value="youtube">يوتيوب</option>
            <option value="tiktok">تيك توك</option>
            <option value="instagram">إنستجرام</option>
            <option value="facebook">فيسبوك</option>
            <option value="whatsapp">واتساب</option>
            <option value="direct">ملف مباشر</option>
          </select>
        </div>
      </div>

      {/* Playlists filter bar */}
      {filter !== 'vault' && playlists.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 ml-1">
            <ListVideo className="h-3.5 w-3.5" />
            <span>قوائم التشغيل:</span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedPlaylistId('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
              selectedPlaylistId === 'all'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-transparent'
                : 'bg-white dark:bg-[#161B22] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            الكل
          </button>
          {playlists.map((pl) => {
            const count = items.filter((i) => !i.inVault && (i.playlistIds || []).includes(pl.id)).length;
            const active = selectedPlaylistId === pl.id;
            return (
              <div
                key={pl.id}
                className={`inline-flex items-center rounded-lg border shrink-0 transition-colors ${
                  active
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedPlaylistId(active ? 'all' : pl.id)}
                  className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5"
                >
                  <span>{pl.name}</span>
                  <span className="font-mono tabular-nums opacity-70">{count}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedPlaylistId === pl.id) setSelectedPlaylistId('all');
                    onDeletePlaylist(pl.id);
                  }}
                  aria-label={`حذف قائمة ${pl.name}`}
                  className="pl-2 pr-0.5 py-1.5 text-slate-400 hover:text-red-500 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Vault locked gate */}
      {filter === 'vault' && hasPin && !vaultUnlocked ? (
        <div className="max-w-md mx-auto rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              الخزنة الخاصة محمية
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              أدخل رمز PIN لعرض العناصر المقفلة محلياً على جهازك.
            </p>
          </div>
          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="w-full h-11 text-center font-mono text-lg tracking-widest rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
            {pinError && <p className="text-xs text-red-600 dark:text-red-400">{pinError}</p>}
            <button
              type="submit"
              disabled={!pinInput || checkingPin}
              className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors"
            >
              {checkingPin ? 'جاري التحقق...' : 'فتح الخزنة'}
            </button>
          </form>
        </div>
      ) : filter === 'vault' && !hasPin && filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <Lock className="h-8 w-8 mx-auto text-slate-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            الخزنة الخاصة فارغة
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            يمكنك نقل أي فيديو أو صورة إلى الخزنة، وتعيين رمز PIN مشفّر لحمايتها من الإعدادات.
          </p>
          <button
            type="button"
            onClick={onGoToSettings}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-bold"
          >
            تعيين رمز PIN من الإعدادات
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            لا توجد عناصر مطابقة حالياً
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            ابدأ بلصق رابط فيديو أو ملف مباشر من الصفحة الرئيسية لإضافته هنا.
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors"
          >
            إضافة رابط الآن
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 overflow-hidden">
          {filteredItems.map((item) => {
            const pStyle = getPlatformStyle(item.platform);
            const hasThumb = isSafeHttpUrl(item.thumbnail) || item.isLocalObjectUrl;
            const currentPlaylistId = (item.playlistIds || [])[0] || '';
            const isEditing = editingId === item.id;

            return (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
              >
                {/* Thumbnail + play trigger */}
                <button
                  type="button"
                  onClick={() => onPlay(item, filteredItems)}
                  aria-label={`تشغيل ${item.title}`}
                  className="relative w-full sm:w-32 aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-900 shrink-0 group"
                >
                  {hasThumb && item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center ${pStyle.bg} ${pStyle.text}`}>
                      <PlatformIcon platform={item.platform} className="h-6 w-6" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/50 transition-colors flex items-center justify-center">
                    <span className="h-9 w-9 rounded-full bg-white/90 text-slate-950 flex items-center justify-center">
                      <Play className="h-4 w-4 fill-current -mr-0.5" />
                    </span>
                  </div>
                </button>

                {/* Details */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(item.id);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        autoFocus
                        className="flex-1 h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-amber-500 text-sm text-slate-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="حفظ الاسم"
                        className="h-9 w-9 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="إلغاء"
                        className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1">
                        {item.title}
                      </h3>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${pStyle.text}`}>{item.platformNameAr}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.qualityLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.sizeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeArabic(item.createdAt)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span
                      className={
                        item.status === 'error'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : item.status === 'completed'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : item.status === 'downloading'
                              ? 'text-amber-700 dark:text-amber-300 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {statusLabel(item.status)}
                    </span>
                    {item.trimStart && item.trimEnd && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 dark:text-amber-300">
                          <Scissors className="h-3 w-3" />
                          {item.trimStart}–{item.trimEnd}
                        </span>
                      </>
                    )}
                    {item.noWatermark && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>بدون علامة مائية</span>
                      </>
                    )}
                    {item.sponsorBlock && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>SponsorBlock</span>
                      </>
                    )}
                  </div>

                  {(item.status === 'downloading' || item.status === 'paused') && (
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{width: `${Math.min(100, Math.max(0, item.progress))}%`}}
                      />
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  {playlists.length > 0 && !item.inVault && (
                    <select
                      value={currentPlaylistId}
                      onChange={(e) => onAssignPlaylist(item.id, e.target.value || null)}
                      aria-label="نقل إلى قائمة تشغيل"
                      className="h-9 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 border-0 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    >
                      <option value="">قائمة...</option>
                      {playlists.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    title={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    aria-label={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 transition-colors ${
                      item.isFavorite
                        ? 'text-amber-500'
                        : 'text-slate-500 dark:text-slate-400 hover:text-amber-500'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${item.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditingTitle(item.title);
                    }}
                    title="إعادة تسمية"
                    aria-label="إعادة تسمية"
                    className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {(item.status === 'downloading' || item.status === 'paused') && (
                    <button
                      type="button"
                      onClick={() => onTogglePause(item.id)}
                      aria-label={item.status === 'paused' ? 'استئناف' : 'إيقاف مؤقت'}
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-500/20"
                    >
                      {item.status === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    </button>
                  )}
                  {item.status === 'error' && (
                    <button
                      type="button"
                      onClick={() => onRetry(item.id)}
                      aria-label="إعادة المحاولة"
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-500/20"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                  {(item.isDirectDownload || item.isLocalObjectUrl) && (
                    <button
                      type="button"
                      onClick={() => triggerDownloadFile(item)}
                      aria-label="تحميل الملف"
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  )}
                  {isSafeHttpUrl(item.url) && !item.isLocalObjectUrl && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="فتح الرابط الأصلي"
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleVault(item.id)}
                    title={item.inVault ? 'إخراج من الخزنة' : 'نقل للخزنة الخاصة'}
                    aria-label={item.inVault ? 'إخراج من الخزنة' : 'نقل للخزنة الخاصة'}
                    className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400"
                  >
                    {item.inVault ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label="حذف العنصر"
                    className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
