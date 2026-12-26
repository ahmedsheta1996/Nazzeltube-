import {useRef, useState} from 'react';
import {
  Download,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  Play,
  ShieldCheck,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type {WhatsAppStatusItem} from '../types/media';
import {formatBytesReadable, formatRelativeArabic} from '../utils/storage';

interface WhatsAppSaverViewProps {
  statuses: WhatsAppStatusItem[];
  onImportFiles: (files: FileList | File[]) => void;
  onRemoveStatus: (id: string) => void;
  onClearAll: () => void;
  onPlayStatus: (item: WhatsAppStatusItem) => void;
  onSaveToVault: (item: WhatsAppStatusItem) => void;
}

export function WhatsAppSaverView({
  statuses,
  onImportFiles,
  onRemoveStatus,
  onClearAll,
  onPlayStatus,
  onSaveToVault,
}: WhatsAppSaverViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = useState<'all' | 'video' | 'image'>('all');
  const [isDragging, setIsDragging] = useState(false);

  const visibleStatuses = statuses.filter((s) => filter === 'all' || s.kind === filter);
  const videoCount = statuses.filter((s) => s.kind === 'video').length;
  const imageCount = statuses.filter((s) => s.kind === 'image').length;

  function triggerDownload(item: WhatsAppStatusItem) {
    const a = document.createElement('a');
    a.href = item.objectUrl;
    a.download = item.fileName || `status-${item.id}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <div className="space-y-8 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>معالجة محلية 100% — ملفاتك لا تغادر جهازك</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            حافظ حالات واتساب
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            استورد صور وفيديوهات حالات واتساب من مدير الملفات على هاتفك أو الكمبيوتر لمعاينتها وحفظها أو نقلها للخزنة الخاصة فوراً.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {statuses.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              مسح القائمة
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
          >
            <FolderOpen className="h-4 w-4" />
            <span>اختيار ملفات الحالات</span>
          </button>
        </div>
      </div>

      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Drag & drop import zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onImportFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-emerald-500 bg-emerald-500/10'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] hover:border-emerald-500/70'
        }`}
      >
        <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
          <Upload className="h-6 w-6" />
        </div>
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
          اسحب وأفلت صور أو فيديوهات الحالات هنا
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          يدعم MP4 و WebM و JPG و PNG و WebP · يتم الفتح والمعاينة مباشرة في المتصفح
        </p>
      </div>

      {/* Filters & grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              الكل ({statuses.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('video')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === 'video'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              <span>فيديو ({videoCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('image')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === 'image'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>صور ({imageCount})</span>
            </button>
          </div>
        </div>

        {visibleStatuses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleStatuses.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl overflow-hidden bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onPlayStatus(item)}
                  className="relative aspect-[4/3] w-full bg-slate-900 overflow-hidden group"
                  aria-label={`معاينة ${item.displayName}`}
                >
                  {item.kind === 'video' ? (
                    <video
                      src={item.objectUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.objectUrl}
                      alt={item.displayName}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end justify-between p-3 text-white">
                    <span className="h-9 w-9 rounded-full bg-white/90 text-slate-950 flex items-center justify-center">
                      {item.kind === 'video' ? (
                        <Play className="h-4 w-4 fill-current -mr-0.5" />
                      ) : (
                        <ImageIcon className="h-4 w-4" />
                      )}
                    </span>
                    <span className="text-xs font-mono tabular-nums">
                      {formatBytesReadable(item.sizeBytes)}
                    </span>
                  </div>
                </button>

                <div className="p-3.5 flex flex-col gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.kind === 'video' ? 'فيديو حالة' : 'صورة حالة'}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{formatRelativeArabic(item.addedAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerDownload(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>حفظ نسخة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveToVault(item)}
                      title="نقل إلى الخزنة الخاصة"
                      aria-label="نقل إلى الخزنة الخاصة"
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                    >
                      <Lock className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveStatus(item.id)}
                      title="إزالة"
                      aria-label="إزالة الحالة"
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              كيف تصل إلى حالات واتساب على جهازك؟
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-amber-700 dark:text-amber-400 font-semibold">
                  01. أندرويد (الأحدث)
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  افتح مدير الملفات، فعّل «إظهار الملفات المخفية»، ثم انتقل إلى:
                  <span dir="ltr" className="block mt-1 font-mono text-xs text-slate-800 dark:text-slate-200 break-all">
                    Android/media/com.whatsapp/WhatsApp/Media/.Statuses
                  </span>
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-amber-700 dark:text-amber-400 font-semibold">
                  02. شاهد الحالة أولاً
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  افتح الحالة داخل واتساب مرة واحدة ليتم تخزينها مؤقتاً على الهاتف، ثم ارجع هنا لاختيارها من المجلد.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-amber-700 dark:text-amber-400 font-semibold">
                  03. آيفون أو كمبيوتر
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  على آيفون أو سطح المكتب يمكنك مشاركة أو حفظ لقطة/فيديو الحالة ثم استيرادها هنا لترتيبها وقفلها في الخزنة الخاصة.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
