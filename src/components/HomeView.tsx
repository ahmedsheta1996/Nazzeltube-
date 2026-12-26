import {type RefObject, useMemo, useState} from 'react';
import {
  ClipboardPaste,
  Clock,
  Layers,
  Link2,
  Loader2,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import {GENERATED_IMAGES, PLATFORMS, SHOWCASE_ITEMS} from '../data/platforms';
import type {ActiveTab, PlatformKey, RecentLink} from '../types/media';
import {detectPlatformClient, formatRelativeArabic} from '../utils/storage';
import {getPlatformStyle, PlatformIcon} from './PlatformIcon';
import {InstallAppCard} from './InstallAppCard';

interface HomeViewProps {
  urlInput: string;
  onChangeUrl: (val: string) => void;
  onInspectSingle: (url: string) => void;
  onInspectBatch: (urls: string[]) => void;
  isInspecting: boolean;
  inspectError: string | null;
  onClearError: () => void;
  onNavigate: (tab: ActiveTab) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  libraryCount: number;
  whatsappCount: number;
  recentLinks: RecentLink[];
  onClearRecent: () => void;
  onToast: (msg: string) => void;
}

export function HomeView({
  urlInput,
  onChangeUrl,
  onInspectSingle,
  onInspectBatch,
  isInspecting,
  inspectError,
  onClearError,
  onNavigate,
  inputRef,
  libraryCount,
  whatsappCount,
  recentLinks,
  onClearRecent,
  onToast,
}: HomeViewProps) {
  const [batchMode, setBatchMode] = useState(false);
  const [batchText, setBatchText] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformKey>('youtube');
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);

  const detectedKey = useMemo(() => detectPlatformClient(urlInput), [urlInput]);
  const detectedStyle = detectedKey ? getPlatformStyle(detectedKey) : null;
  const activePlatformMeta =
    PLATFORMS.find((p) => p.key === selectedPlatform) || PLATFORMS[0];

  const batchLines = useMemo(
    () =>
      batchText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.startsWith('http://') || l.startsWith('https://')),
    [batchText]
  );

  async function handlePasteClick() {
    onClearError();
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteFeedback('الحافظة فارغة حالياً');
        setTimeout(() => setPasteFeedback(null), 2000);
        return;
      }
      if (batchMode) {
        setBatchText((prev) => (prev ? `${prev}\n${text.trim()}` : text.trim()));
      } else {
        onChangeUrl(text.trim());
      }
      setPasteFeedback('تم اللصق');
      setTimeout(() => setPasteFeedback(null), 1800);
    } catch {
      setPasteFeedback('اضغط Ctrl+V أو لصق يدوياً داخل الحقل');
      setTimeout(() => setPasteFeedback(null), 2500);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onClearError();
    if (batchMode) {
      if (batchLines.length > 0) {
        onInspectBatch(batchLines);
      }
      return;
    }
    if (urlInput.trim()) {
      onInspectSingle(urlInput.trim());
    }
  }

  return (
    <div className="space-y-10 pb-6">
      {/* Hero section: 2-column balanced split with Cobalt simplicity + rich generated visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>بدون إعلانات</span>
              <span aria-hidden="true">·</span>
              <span>خصوصية كاملة</span>
              <span aria-hidden="true">·</span>
              <span>يدعم 4K و MP3</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.2] tracking-tight text-slate-900 dark:text-white">
              حمّل ونظّم فيديوهاتك وحالات واتساب من مكان واحد
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              الصق رابط يوتيوب أو تيك توك أو إنستجرام أو فيسبوك أو أي ملف مباشر لاختيار الجودة وتحويله إلى MP3 بسهولة، بدون نوافذ مزعجة.
            </p>
          </div>

          {/* Mode switch below hero headline */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    setBatchMode(false);
                    onClearError();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    !batchMode
                      ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>رابط واحد</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBatchMode(true);
                    onClearError();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    batchMode
                      ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>روابط متعددة</span>
                </button>
              </div>

              {pasteFeedback && (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  {pasteFeedback}
                </span>
              )}
            </div>

            {/* Smart URL Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {!batchMode ? (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-slate-400">
                      {detectedKey ? (
                        <span className={detectedStyle?.text}>
                          <PlatformIcon platform={detectedKey} className="h-5 w-5" />
                        </span>
                      ) : (
                        <Link2 className="h-5 w-5" />
                      )}
                    </div>
                    <input
                      ref={inputRef}
                      type="url"
                      dir="ltr"
                      value={urlInput}
                      onChange={(e) => {
                        onChangeUrl(e.target.value);
                        if (inspectError) onClearError();
                      }}
                      placeholder="https://youtube.com/... أو tiktok.com/... أو .mp4"
                      aria-label="رابط الفيديو أو الملف"
                      className="w-full h-12 sm:h-13 pr-11 pl-20 rounded-xl bg-white dark:bg-[#161B22] border border-slate-300 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-left transition-colors"
                    />
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {urlInput && (
                        <button
                          type="button"
                          onClick={() => onChangeUrl('')}
                          aria-label="مسح الرابط"
                          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handlePasteClick}
                        className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        <ClipboardPaste className="h-3.5 w-3.5" />
                        <span>لصق</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isInspecting || !urlInput.trim()}
                    className="h-12 sm:h-13 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
                  >
                    {isInspecting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>جاري الفحص...</span>
                      </>
                    ) : (
                      <span>فحص وتحميل</span>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <textarea
                    rows={4}
                    dir="ltr"
                    value={batchText}
                    onChange={(e) => {
                      setBatchText(e.target.value);
                      if (inspectError) onClearError();
                    }}
                    placeholder={'ضع كل رابط في سطر منفصل:\nhttps://www.youtube.com/watch?v=...\nhttps://samplelib.com/lib/preview/mp4/sample-5s.mp4'}
                    className="w-full p-3.5 rounded-xl bg-white dark:bg-[#161B22] border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-left resize-none"
                  />
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      تم رصد {batchLines.length} رابط صالح
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePasteClick}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors"
                      >
                        لصق من الحافظة
                      </button>
                      <button
                        type="submit"
                        disabled={isInspecting || batchLines.length === 0}
                        className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                      >
                        {isInspecting && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>فحص الكل ({batchLines.length})</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {detectedStyle && !batchMode && (
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span>المنصة المكتشفة:</span>
                  <span className={`font-semibold ${detectedStyle.text}`}>{detectedStyle.label}</span>
                  {detectedKey === 'tiktok' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>جاهز لخيار بدون علامة مائية</span>
                    </>
                  )}
                  {detectedKey === 'direct' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>تحميل فوري مباشر عبر الخادم الآمن</span>
                    </>
                  )}
                </div>
              )}

              {inspectError && (
                <p
                  role="alert"
                  className="text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-3.5 py-2.5"
                >
                  {inspectError}
                </p>
              )}
            </form>

            {/* Recent inspected links quick strip */}
            {recentLinks.length > 0 && !batchMode && (
              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    <span>آخر الروابط المفحوصة</span>
                  </span>
                  <button
                    type="button"
                    onClick={onClearRecent}
                    className="hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    مسح السجل
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentLinks.slice(0, 4).map((recent) => {
                    const rStyle = getPlatformStyle(recent.platform);
                    return (
                      <button
                        key={recent.url}
                        type="button"
                        onClick={() => {
                          onChangeUrl(recent.url);
                          onInspectSingle(recent.url);
                        }}
                        className="inline-flex items-center gap-2 max-w-[260px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 text-right transition-colors"
                      >
                        <span className={`shrink-0 ${rStyle.text}`}>
                          <PlatformIcon platform={recent.platform} className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {recent.title}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatRelativeArabic(recent.inspectedAt)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Hero visual anchor */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-slate-900 min-h-[240px] lg:min-h-full">
          <img
            src={GENERATED_IMAGES.heroHub}
            alt="مركز Nazzel tube لتنظيم وتحميل الوسائط"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-6 text-white">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-medium mb-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>محمي بدون متعقبات أو إعلانات</span>
            </div>
            <p className="font-display text-lg font-bold leading-snug">
              تحميل وتنظيم الفيديو والصوت وحالات واتساب في واجهة عربية واحدة
            </p>
            <div className="mt-3 flex items-center gap-3 text-xs text-slate-300 font-mono tabular-nums">
              <span>{libraryCount} في المكتبة</span>
              <span aria-hidden="true">·</span>
              <span>{whatsappCount} حالة واتساب</span>
            </div>
          </div>
        </div>
      </section>

      {/* Supported platforms strip (clean interactive grid) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            المنصات المدعومة
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {PLATFORMS.map((plat) => {
            const pStyle = getPlatformStyle(plat.key);
            const isActive = selectedPlatform === plat.key;
            return (
              <button
                key={plat.key}
                type="button"
                onClick={() => setSelectedPlatform(plat.key)}
                className={`flex flex-col items-start gap-3 p-4 rounded-2xl border text-right transition-all ${
                  isActive
                    ? 'bg-white dark:bg-[#161B22] border-amber-500 shadow-sm'
                    : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span className={`h-10 w-10 rounded-xl flex items-center justify-center ${pStyle.bg} ${pStyle.text}`}>
                  <PlatformIcon platform={plat.key} className="h-5 w-5" />
                </span>
                <div className="space-y-0.5 min-w-0 w-full">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {plat.nameAr}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                    {plat.shortAr}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected platform context bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5 min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {activePlatformMeta.nameAr} — {activePlatformMeta.shortAr}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {activePlatformMeta.hintAr}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
              {activePlatformMeta.capabilitiesAr.map((cap, idx) => (
                <span key={cap} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{cap}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="shrink-0">
            {activePlatformMeta.key === 'whatsapp' ? (
              <button
                type="button"
                onClick={() => onNavigate('whatsapp')}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors whitespace-nowrap"
              >
                {activePlatformMeta.sampleLabelAr}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBatchMode(false);
                  onChangeUrl(activePlatformMeta.sampleUrl);
                  onInspectSingle(activePlatformMeta.sampleUrl);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 text-sm font-bold transition-colors whitespace-nowrap"
              >
                {activePlatformMeta.sampleLabelAr}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Curated editorial showcase (uses all 3 remaining generated images cleanly) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            نماذج سريعة للتجربة
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            اضغط على أي نموذج لمعاينة خيارات الجودة
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SHOWCASE_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setBatchMode(false);
                onChangeUrl(item.sampleUrl);
                onInspectSingle(item.sampleUrl);
              }}
              className="group text-right rounded-2xl overflow-hidden bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 transition-all flex flex-col"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-200 dark:bg-slate-900">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex items-end justify-between p-3 text-white">
                  <span className="h-9 w-9 rounded-full bg-white/90 text-slate-950 flex items-center justify-center shadow-sm">
                    <Play className="h-4 w-4 fill-current -mr-0.5" />
                  </span>
                  <span className="text-xs font-mono tabular-nums font-medium">
                    {item.duration}
                  </span>
                </div>
              </div>
              <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                  {item.title}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{item.platformNameAr}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.quality}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.size}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Install on phone card (auto-hides once installed in standalone mode) */}
      <InstallAppCard compact onInstalledToast={onToast} />
    </div>
  );
}
