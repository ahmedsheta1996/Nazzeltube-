import {useRef, useState} from 'react';
import {Download, Lock, Moon, Sun, Trash2, Upload} from 'lucide-react';
import type {AppSettings} from '../types/media';
import {
  estimateLocalStorageBytes,
  formatBytesReadable,
  hashPinWithSalt,
} from '../utils/storage';
import {InstallAppCard} from './InstallAppCard';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onClearAllLibrary: () => void;
  libraryCount: number;
  onToast: (msg: string) => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onClearAllLibrary,
  libraryCount,
  onToast,
}: SettingsViewProps) {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const storageBytes = estimateLocalStorageBytes();
  const hasPin = Boolean(settings.vaultPinHash && settings.vaultPinSalt);

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4,8}$/.test(newPin)) {
      setPinMsg({type: 'err', text: 'يجب أن يتكون رمز PIN من 4 إلى 8 أرقام.'});
      return;
    }
    if (newPin !== confirmPin) {
      setPinMsg({type: 'err', text: 'الرمزان غير متطابقين.'});
      return;
    }
    const {hash, salt} = await hashPinWithSalt(newPin);
    onUpdateSettings({vaultPinHash: hash, vaultPinSalt: salt});
    setNewPin('');
    setConfirmPin('');
    setPinMsg({type: 'ok', text: 'تم حفظ وتشفير رمز الخزنة الخاصة محلياً.'});
  }

  return (
    <div className="space-y-6 pb-8 max-w-3xl">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          الإعدادات والتفضيلات
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          كل التفضيلات والبيانات تُحفظ محلياً على جهازك فقط بدون أي حساب أو تتبع.
        </p>
      </div>

      {/* Install on Phone (PWA) */}
      <InstallAppCard onInstalledToast={onToast} />

      {/* Appearance */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          المظهر
        </h2>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onUpdateSettings({theme: 'light'})}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              settings.theme === 'light'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>وضع نهاري</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({theme: 'dark'})}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              settings.theme === 'dark'
                ? 'bg-[#161B22] text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>وضع ليلي</span>
          </button>
        </div>
      </section>

      {/* Download defaults */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          تفضيلات الجودة والتحميل
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              جودة الفيديو الافتراضية
            </span>
            <select
              value={settings.defaultVideoQuality}
              onChange={(e) =>
                onUpdateSettings({
                  defaultVideoQuality: e.target.value as AppSettings['defaultVideoQuality'],
                })
              }
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="2160p">4K Ultra HD (2160p)</option>
              <option value="1080p">Full HD (1080p) — موصى به</option>
              <option value="720p">HD متوازن (720p)</option>
              <option value="480p">اقتصادي (480p)</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              جودة الصوت الافتراضية
            </span>
            <select
              value={settings.defaultAudioQuality}
              onChange={(e) =>
                onUpdateSettings({
                  defaultAudioQuality: e.target.value as AppSettings['defaultAudioQuality'],
                })
              }
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="320">MP3 · 320 kbps (أعلى نقاء)</option>
              <option value="192">MP3 · 192 kbps (قياسي)</option>
              <option value="m4a">M4A · 128 kbps (خفيف)</option>
            </select>
          </label>
        </div>

        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 pt-2">
          {[
            {
              key: 'tiktokNoWatermark' as const,
              title: 'تفعيل خيار بدون علامة مائية لتيك توك',
              desc: 'اختيار النسخة النظيفة تلقائياً عند فحص روابط تيك توك.',
            },
            {
              key: 'sponsorBlock' as const,
              title: 'تفعيل تخطي المقاطع الدعائية (SponsorBlock)',
              desc: 'وسم الفيديوهات لتخطي المقاطع الإعلانية المدمجة داخل المحتوى.',
            },
            {
              key: 'embedSubtitles' as const,
              title: 'تضمين الترجمات تلقائياً',
              desc: 'تفعيل خيار حفظ الترجمة العربية/الإنجليزية إن كانت متوفرة.',
            },
            {
              key: 'autoInspectPaste' as const,
              title: 'فحص سريع عند استخدام زر اللصق',
              desc: 'تسهيل اكتشاف المنصة فور لصق الرابط.',
            },
          ].map((row) => (
            <label
              key={row.key}
              className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
            >
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {row.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {row.desc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings[row.key]}
                onChange={(e) => onUpdateSettings({[row.key]: e.target.checked})}
                className="h-5 w-5 accent-amber-500 shrink-0"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Private Vault PIN */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              رمز حماية الخزنة الخاصة (PIN)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {hasPin ? 'مفعّل' : 'غير مفعّل'}
          </span>
        </div>

        <form onSubmit={handleSavePin} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className="space-y-1.5">
            <span className="text-xs text-slate-600 dark:text-slate-400">الرمز الجديد (4–8 أرقام)</span>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="••••"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs text-slate-600 dark:text-slate-400">تأكيد الرمز</span>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="••••"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
            />
          </label>
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap"
          >
            {hasPin ? 'تحديث الرمز' : 'تفعيل القفل'}
          </button>
        </form>

        {pinMsg && (
          <p
            className={`text-xs font-medium ${
              pinMsg.type === 'ok'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {pinMsg.text}
          </p>
        )}

        {hasPin && (
          <button
            type="button"
            onClick={() => {
              onUpdateSettings({vaultPinHash: null, vaultPinSalt: null});
              setPinMsg({type: 'ok', text: 'تم إزالة قفل الخزنة الخاصة.'});
            }}
            className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
          >
            إزالة قفل الخزنة
          </button>
        )}
      </section>

      {/* Backup & Restore */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            النسخ الاحتياطي والاستعادة
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            صدّر مكتبتك وقوائم التشغيل كملف JSON لنقلها بسهولة بين الهاتف والكمبيوتر.
          </p>
        </div>

        <input
          ref={backupInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportBackup(file);
              e.target.value = '';
            }
          }}
        />

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>تصدير نسخة</span>
          </button>
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>استعادة</span>
          </button>
        </div>
      </section>

      {/* Storage management */}
      <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            التخزين المحلي
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {libraryCount} عنصر محفوظ · مساحة البيانات: {formatBytesReadable(storageBytes)}
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>مسح سجل المكتبة</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAllLibrary();
                setConfirmReset(false);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white"
            >
              تأكيد المسح
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
