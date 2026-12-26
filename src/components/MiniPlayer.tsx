import {useEffect, useRef, useState} from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {LibraryItem} from '../types/media';
import {isSafeHttpUrl} from '../utils/storage';
import {getPlatformStyle, PlatformIcon} from './PlatformIcon';

interface MiniPlayerProps {
  item: LibraryItem;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function MiniPlayer({
  item,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: MiniPlayerProps) {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [expanded, setExpanded] = useState(item.kind === 'video' || Boolean(item.embedUrl));
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);

  const pStyle = getPlatformStyle(item.platform);
  const hasDirectStream = Boolean(item.directPlayUrl) && (isSafeHttpUrl(item.directPlayUrl) || item.isLocalObjectUrl);
  const hasEmbed = Boolean(item.embedUrl) && isSafeHttpUrl(item.embedUrl);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    el.playbackRate = SPEEDS[speedIndex];
  }, [speedIndex, item.id]);

  function togglePlay() {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    const el = mediaRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  }

  function cycleSpeed() {
    setSpeedIndex((prev) => (prev + 1) % SPEEDS.length);
  }

  return (
    <div
      className={`fixed z-40 transition-all ${
        expanded
          ? 'inset-x-3 bottom-20 lg:bottom-5 lg:left-6 lg:right-auto lg:w-[440px]'
          : 'inset-x-3 bottom-20 lg:bottom-5 lg:left-6 lg:right-auto lg:w-[380px]'
      }`}
    >
      <div className="rounded-2xl overflow-hidden bg-white dark:bg-[#161B22] border border-slate-300 dark:border-slate-700 shadow-2xl">
        {/* Expanded media stage */}
        {expanded && (
          <div className="relative bg-slate-950 aspect-video w-full">
            {item.kind === 'image' && hasDirectStream ? (
              <img
                src={item.directPlayUrl!}
                alt={item.title}
                className="w-full h-full object-contain"
              />
            ) : hasDirectStream && item.kind === 'video' ? (
              <video
                ref={mediaRef as React.RefObject<HTMLVideoElement>}
                src={item.directPlayUrl!}
                controls
                autoPlay
                loop={loop}
                muted={isMuted}
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                  if (!loop && hasNext && onNext) onNext();
                }}
                className="w-full h-full object-contain"
              />
            ) : hasEmbed ? (
              <iframe
                src={item.embedUrl!}
                title={item.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : hasDirectStream && item.kind === 'audio' ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 bg-gradient-to-br from-slate-900 to-slate-950">
                <div className={`h-16 w-16 rounded-2xl flex items-center justify-center ${pStyle.bg} ${pStyle.text}`}>
                  <PlatformIcon platform={item.platform} className="h-8 w-8" />
                </div>
                <audio
                  ref={mediaRef as React.RefObject<HTMLAudioElement>}
                  src={item.directPlayUrl!}
                  controls
                  autoPlay
                  loop={loop}
                  muted={isMuted}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => {
                    if (!loop && hasNext && onNext) onNext();
                  }}
                  className="w-full max-w-xs"
                />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-slate-300 text-center">
                <PlatformIcon platform={item.platform} className="h-8 w-8 text-amber-400" />
                <p className="text-xs leading-relaxed max-w-xs">
                  لا يتوفر تدفق تشغيل مباشر لهذا الرابط. يمكنك فتحه في المنصة الأصلية.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Hidden audio element when collapsed */}
        {!expanded && hasDirectStream && item.kind === 'audio' && (
          <audio
            ref={mediaRef as React.RefObject<HTMLAudioElement>}
            src={item.directPlayUrl!}
            autoPlay
            loop={loop}
            muted={isMuted}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              if (!loop && hasNext && onNext) onNext();
            }}
            className="hidden"
          />
        )}

        {/* Compact bar */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${pStyle.bg} ${pStyle.text}`}>
              <PlatformIcon platform={item.platform} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {item.title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {item.platformNameAr} · {item.format}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {(hasPrev || hasNext) && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!hasPrev}
                  aria-label="المقطع السابق"
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  aria-label="المقطع التالي"
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
              </>
            )}
            {hasDirectStream && item.kind !== 'image' && (
              <>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={cycleSpeed}
                  aria-label="تغيير سرعة التشغيل"
                  className="h-9 px-2 rounded-lg text-[11px] font-mono tabular-nums font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {SPEEDS[speedIndex]}x
                </button>
                <button
                  type="button"
                  onClick={() => setLoop((v) => !v)}
                  aria-label="تكرار التشغيل"
                  className={`h-9 w-9 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 ${
                    loop ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Repeat className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'تصغير المشغّل' : 'توسيع المشغّل'}
              className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المشغّل"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
