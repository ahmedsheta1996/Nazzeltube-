import {useMemo, useState} from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Lock,
  Music,
  Play,
  Scissors,
  Star,
  X,
} from 'lucide-react';
import type {AppSettings, InspectResult, MediaKind, Playlist, QualityOption} from '../types/media';
import {isSafeHttpUrl} from '../utils/storage';
import {getPlatformStyle, PlatformIcon} from './PlatformIcon';

interface QualitySheetProps {
  result: InspectResult;
  settings: AppSettings;
  playlists: Playlist[];
  onClose: () => void;
  onConfirm: (payload: {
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
  }) => void;
  onOpenWhatsApp: () => void;
}

export function QualitySheet({
  result,
  settings,
  playlists,
  onClose,
  onConfirm,
  onOpenWhatsApp,
}: QualitySheetProps) {
  const hasVideo = result.qualities.some((q) => q.kind === 'video');
  const hasAudio = result.qualities.some((q) => q.kind === 'audio');
  const hasImage = result.qualities.some((q) => q.kind === 'image');

  const initialKind: MediaKind = hasImage && !hasVideo && !hasAudio
    ? 'image'
    : hasVideo
      ? 'video'
      : 'audio';

  const [selectedKind, setSelectedKind] = useState<MediaKind>(initialKind);
  const filteredQualities = useMemo(
    () => result.qualities.filter((q) => q.kind === selectedKind),
    [result.qualities, selectedKind]
  );

  const defaultSelectedId = useMemo(() => {
    const match = filteredQualities.find((q) =>
      selectedKind === 'video'
        ? q.resolution?.includes(settings.defaultVideoQuality)
        : selectedKind === 'audio'
          ? q.id.includes(settings.defaultAudioQuality)
          : true
    );
    return (match || filteredQualities[0] || result.qualities[0])?.id ?? '';
  }, [filteredQualities, result.qualities, selectedKind, settings.defaultAudioQuality, settings.defaultVideoQuality]);

  const [selectedId, setSelectedId] = useState<string>(defaultSelectedId);
  const [noWatermark, setNoWatermark] = useState<boolean>(settings.tiktokNoWatermark);
  const [includeSubtitles, setIncludeSubtitles] = useState<boolean>(settings.embedSubtitles);
  const [sponsorBlock, setSponsorBlock] = useState<boolean>(settings.sponsorBlock);
  const [saveToVault, setSaveToVault] = useState<boolean>(false);
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('');
  const [enableTrim, setEnableTrim] = useState<boolean>(false);
  const [trimStart, setTrimStart] = useState<string>('00:00');
  const [trimEnd, setTrimEnd] = useState<string>('00:30');
  const [showEmbed, setShowEmbed] = useState<boolean>(false);
  const [thumbBroken, setThumbBroken] = useState<boolean>(false);

  const activeQuality =
    filteredQualities.find((q) => q.id === selectedId) ||
    filteredQualities[0] ||
    result.qualities[0];

  const pStyle = getPlatformStyle(result.platform);
  const safeThumb = isSafeHttpUrl(result.thumbnail) && !thumbBroken ? result.thumbnail : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="خيارات الجودة والتنزيل"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-2xl animate-sheet-rise"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${pStyle.bg} ${pStyle.text}`}>
              <PlatformIcon platform={result.platform} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{result.platformNameAr}</span>
                <span aria-hidden="true">·</span>
                <span>{result.mode === 'direct' ? 'تحميل مباشر' : result.mode === 'oembed' ? 'بيانات موثّقة من المنصة' : 'رابط منصة'}</span>
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {result.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Preview row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <div className="sm:col-span-5 relative aspect-video rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900">
              {showEmbed && result.embedUrl && isSafeHttpUrl(result.embedUrl) ? (
                <iframe
                  src={result.embedUrl}
                  title={result.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : safeThumb ? (
                <>
                  <img
                    src={safeThumb}
                    alt={result.title}
                    referrerPolicy="no-referrer"
                    onError={() => setThumbBroken(true)}
                    className="w-full h-full object-cover"
                  />
                  {result.embedUrl && (
                    <button
                      type="button"
                      onClick={() => setShowEmbed(true)}
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/50 transition-colors text-white"
                      aria-label="تشغيل المعاينة"
                    >
                      <span className="h-12 w-12 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg">
                        <Play className="h-5 w-5 fill-current -mr-0.5" />
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400">
                  <PlatformIcon platform={result.platform} className="h-8 w-8" />
                  <span className="text-xs">{result.platformNameAr}</span>
                </div>
              )}
            </div>

            <div className="sm:col-span-7 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                  {result.title}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{result.author}</span>
                  {result.durationHint && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{result.durationHint}</span>
                    </>
                  )}
                  {result.contentType && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{result.contentType}</span>
                    </>
                  )}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-3 border border-slate-200/70 dark:border-slate-800">
                {result.noteAr}
              </p>

              {result.platform === 'whatsapp' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWhatsApp();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  افتح حافظ حالات واتساب الآن
                </button>
              )}
            </div>
          </div>

          {/* Kind segmented control */}
          {(hasVideo || hasAudio) && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 w-fit">
              {hasVideo && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKind('video');
                    const first = result.qualities.find((q) => q.kind === 'video');
                    if (first) setSelectedId(first.id);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedKind === 'video'
                      ? 'bg-white dark:bg-[#1E242D] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Film className="h-4 w-4" />
                  <span>فيديو</span>
                </button>
              )}
              {hasAudio && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKind('audio');
                    const first = result.qualities.find((q) => q.kind === 'audio');
                    if (first) setSelectedId(first.id);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedKind === 'audio'
                      ? 'bg-white dark:bg-[#1E242D] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Music className="h-4 w-4" />
                  <span>صوت فقط (MP3)</span>
                </button>
              )}
              {hasImage && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKind('image');
                    const first = result.qualities.find((q) => q.kind === 'image');
                    if (first) setSelectedId(first.id);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedKind === 'image'
                      ? 'bg-white dark:bg-[#1E242D] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>صورة</span>
                </button>
              )}
            </div>
          )}

          {/* Quality list */}
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {filteredQualities.map((q) => {
              const isSelected = activeQuality?.id === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedId(q.id)}
                  className={`w-full flex items-center justify-between gap-4 px-4 py-3.5 text-right transition-colors ${
                    isSelected
                      ? 'bg-amber-500/10 dark:bg-amber-400/10'
                      : 'bg-white dark:bg-[#161B22] hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-amber-500 border-amber-500 text-slate-950'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <span className="truncate">{q.label}</span>
                        {q.badge && (
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap">
                            · {q.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {q.format}
                        {q.resolution ? ` · ${q.resolution}` : ''}
                        {q.bitrate ? ` · ${q.bitrate}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {q.estimatedSize}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Smart competitor-inspired toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {result.noWatermarkSupported && (
              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
                <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                  بدون علامة مائية (تيك توك)
                </span>
                <input
                  type="checkbox"
                  checked={noWatermark}
                  onChange={(e) => setNoWatermark(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            )}
            {selectedKind === 'video' && result.platform === 'youtube' && (
              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
                <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                  تخطي المقاطع الدعائية (SponsorBlock)
                </span>
                <input
                  type="checkbox"
                  checked={sponsorBlock}
                  onChange={(e) => setSponsorBlock(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            )}
            {selectedKind === 'video' && (
              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
                <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                  تضمين الترجمة إن وجدت
                </span>
                <input
                  type="checkbox"
                  checked={includeSubtitles}
                  onChange={(e) => setIncludeSubtitles(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            )}
            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                حفظ في الخزنة الخاصة
              </span>
              <input
                type="checkbox"
                checked={saveToVault}
                onChange={(e) => setSaveToVault(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
            </label>
            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                <Star className={`h-3.5 w-3.5 ${isFavorite ? 'text-amber-500 fill-amber-500' : 'text-slate-500'}`} />
                إضافة إلى المفضلة
              </span>
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>

          {/* Playlist & Clip Trim row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {playlists.length > 0 && (
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  حفظ داخل قائمة تشغيل
                </span>
                <select
                  value={selectedPlaylistId}
                  onChange={(e) => setSelectedPlaylistId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white"
                >
                  <option value="">بدون قائمة محددة</option>
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selectedKind !== 'image' && (
              <div className="space-y-1.5">
                <label className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Scissors className="h-3.5 w-3.5" />
                    تحديد مقطع للقص (MM:SS)
                  </span>
                  <input
                    type="checkbox"
                    checked={enableTrim}
                    onChange={(e) => setEnableTrim(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                </label>
                {enableTrim && (
                  <div className="grid grid-cols-2 gap-2" dir="ltr">
                    <input
                      type="text"
                      value={trimStart}
                      onChange={(e) => setTrimStart(e.target.value)}
                      placeholder="00:00"
                      aria-label="وقت البداية"
                      className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={trimEnd}
                      onChange={(e) => setTrimEnd(e.target.value)}
                      placeholder="00:30"
                      aria-label="وقت النهاية"
                      className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 px-5 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1117]/60">
          {isSafeHttpUrl(result.url) && (
            <a
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="h-4 w-4" />
              <span>فتح المصدر الأصلي</span>
            </a>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeQuality) return;
                onConfirm({
                  result,
                  quality: activeQuality,
                  noWatermark,
                  includeSubtitles,
                  sponsorBlock,
                  saveToVault,
                  isFavorite,
                  playlistId: selectedPlaylistId || null,
                  trimStart: enableTrim ? trimStart.trim() || undefined : undefined,
                  trimEnd: enableTrim ? trimEnd.trim() || undefined : undefined,
                });
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>{result.mode === 'direct' ? 'تحميل الملف الآن' : 'إضافة إلى التنزيلات'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
