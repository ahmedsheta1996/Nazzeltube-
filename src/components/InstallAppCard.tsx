import {useState} from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

interface InstallAppCardProps {
  compact?: boolean;
  onInstalledToast?: (msg: string) => void;
}

export function InstallAppCard({compact = false, onInstalledToast}: InstallAppCardProps) {
  const {isInstallable, isInstalled, isIOS, isAndroid, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  async function handleAction() {
    if (isInstallable) {
      const ok = await install();
      if (ok && onInstalledToast) {
        onInstalledToast('تم تثبيت Nazzel tube على جهازك بنجاح');
      }
      return;
    }
    setShowGuide(true);
  }

  if (compact && isInstalled) {
    return null;
  }

  return (
    <>
      <div
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          compact ? 'p-4 sm:p-5' : 'p-5'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            {isInstalled ? <CheckCircle2 className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {isInstalled
                ? 'التطبيق مثبّت بالفعل على جهازك'
                : 'نزّل «Nazzel tube» كتطبيق على تليفونك'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isInstalled
                ? 'يعمل الآن بوضع التطبيق المستقل مع دعم الوضع دون اتصال واستقبال الروابط من زر المشاركة.'
                : 'يثبّت على الشاشة الرئيسية لأندرويد وآيفون كأي تطبيق عادي، بملء الشاشة وبدون متصفح، مع استقبال الروابط من زر المشاركة مباشرة.'}
            </p>
          </div>
        </div>

        {!isInstalled && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAction}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{isInstallable ? 'تثبيت التطبيق الآن' : 'طريقة التثبيت'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Step-by-step Android & iOS Install Guide Modal */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="خطوات تثبيت التطبيق على الهاتف"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-2xl animate-sheet-rise overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة Nazzel tube"
                  className="h-10 w-10 rounded-xl shrink-0"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    تثبيت Nazzel tube على الهاتف
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    يعمل كتطبيق مستقل على أندرويد وآيفون
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Android Instructions */}
              <div
                className={`space-y-2.5 p-4 rounded-xl border ${
                  isAndroid || !isIOS
                    ? 'bg-slate-50 dark:bg-slate-900/70 border-amber-500/40'
                    : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  على أندرويد (Chrome / Edge / Samsung Internet)
                </div>
                <ol className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">1.</span>
                    <span>افتح رابط التطبيق في متصفح Chrome على هاتفك.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">2.</span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      اضغط على قائمة المتصفح
                      <MoreVertical className="h-4 w-4 inline text-slate-500" />
                      في الأعلى.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">3.</span>
                    <span>اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«الإضافة إلى الشاشة الرئيسية»</strong>.</span>
                  </li>
                </ol>
              </div>

              {/* iPhone / iPad Instructions */}
              <div
                className={`space-y-2.5 p-4 rounded-xl border ${
                  isIOS
                    ? 'bg-slate-50 dark:bg-slate-900/70 border-amber-500/40'
                    : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  على آيفون وآيباد (Safari)
                </div>
                <ol className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">1.</span>
                    <span>افتح رابط التطبيق داخل متصفح Safari.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">2.</span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      اضغط على زر المشاركة
                      <Share className="h-4 w-4 inline text-slate-500" />
                      في شريط Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">3.</span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      اسحب للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية»</strong>
                      <PlusSquare className="h-4 w-4 inline text-slate-500" />
                      ثم اضغط <strong>«إضافة»</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-bold"
              >
                فهمت
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 right-4 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-amber-300 border border-amber-500/40 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>وضع بدون إنترنت — تصفح مكتبتك وحالات واتساب المحلية</span>
    </div>
  );
}
