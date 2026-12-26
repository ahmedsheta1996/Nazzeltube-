import {
  Camera,
  Download,
  Globe,
  MessageCircle,
  Music,
  Play,
  Share2,
  Video,
} from 'lucide-react';
import type {PlatformKey} from '../types/media';

interface PlatformIconProps {
  platform: PlatformKey;
  className?: string;
}

export function getPlatformStyle(platform: PlatformKey): {
  bg: string;
  text: string;
  label: string;
} {
  switch (platform) {
    case 'youtube':
      return {
        bg: 'bg-red-500/12 dark:bg-red-500/18',
        text: 'text-red-600 dark:text-red-400',
        label: 'يوتيوب',
      };
    case 'tiktok':
      return {
        bg: 'bg-slate-900/10 dark:bg-slate-100/15',
        text: 'text-slate-900 dark:text-slate-100',
        label: 'تيك توك',
      };
    case 'instagram':
      return {
        bg: 'bg-pink-500/12 dark:bg-pink-500/18',
        text: 'text-pink-600 dark:text-pink-400',
        label: 'إنستجرام',
      };
    case 'facebook':
      return {
        bg: 'bg-blue-500/12 dark:bg-blue-500/18',
        text: 'text-blue-600 dark:text-blue-400',
        label: 'فيسبوك',
      };
    case 'whatsapp':
      return {
        bg: 'bg-emerald-500/12 dark:bg-emerald-500/18',
        text: 'text-emerald-600 dark:text-emerald-400',
        label: 'واتساب',
      };
    case 'x':
      return {
        bg: 'bg-slate-800/12 dark:bg-slate-200/15',
        text: 'text-slate-800 dark:text-slate-200',
        label: 'إكس',
      };
    case 'soundcloud':
      return {
        bg: 'bg-orange-500/12 dark:bg-orange-500/18',
        text: 'text-orange-600 dark:text-orange-400',
        label: 'ساوند كلاود',
      };
    case 'vimeo':
      return {
        bg: 'bg-sky-500/12 dark:bg-sky-500/18',
        text: 'text-sky-600 dark:text-sky-400',
        label: 'فيميو',
      };
    case 'pinterest':
      return {
        bg: 'bg-rose-500/12 dark:bg-rose-500/18',
        text: 'text-rose-600 dark:text-rose-400',
        label: 'بينترست',
      };
    case 'direct':
      return {
        bg: 'bg-amber-500/15 dark:bg-amber-400/18',
        text: 'text-amber-700 dark:text-amber-300',
        label: 'ملف مباشر',
      };
    default:
      return {
        bg: 'bg-slate-500/12 dark:bg-slate-400/15',
        text: 'text-slate-600 dark:text-slate-300',
        label: 'رابط خارجي',
      };
  }
}

export function PlatformIcon({platform, className = 'h-5 w-5'}: PlatformIconProps) {
  switch (platform) {
    case 'youtube':
      return <Play className={className} />;
    case 'tiktok':
      return <Music className={className} />;
    case 'instagram':
      return <Camera className={className} />;
    case 'facebook':
      return <Share2 className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'soundcloud':
      return <Music className={className} />;
    case 'vimeo':
      return <Video className={className} />;
    case 'direct':
      return <Download className={className} />;
    default:
      return <Globe className={className} />;
  }
}
