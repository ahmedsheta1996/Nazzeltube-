import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type PlatformKey =
  | 'youtube'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'x'
  | 'vimeo'
  | 'soundcloud'
  | 'pinterest'
  | 'direct'
  | 'other';

interface QualityOption {
  id: string;
  label: string;
  kind: 'video' | 'audio' | 'image';
  format: string;
  resolution?: string;
  bitrate?: string;
  estimatedSize: string;
  badge?: string;
  directUrl?: string;
}

interface InspectResult {
  url: string;
  platform: PlatformKey;
  platformNameAr: string;
  mode: 'direct' | 'oembed' | 'platform';
  title: string;
  author: string;
  thumbnail: string | null;
  durationHint: string | null;
  contentType: string | null;
  sizeBytes: number | null;
  noWatermarkSupported: boolean;
  noteAr: string;
  qualities: QualityOption[];
  embedUrl: string | null;
}

const MAX_URL_LENGTH = 2048;
const MAX_PROXY_BYTES = 100 * 1024 * 1024; // 100 MB safety ceiling
const FETCH_TIMEOUT_MS = 8000;
const DOWNLOAD_TIMEOUT_MS = 25000;

function isPrivateOrReservedIp(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) {
    const parts = address.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (family === 6) {
    const lower = address.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // link-local
    }
    if (lower.startsWith('ff')) return true; // multicast
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.length > MAX_URL_LENGTH) {
    throw new Error('الرابط غير صالح أو طويل جداً.');
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('صيغة الرابط غير صحيحة. تأكد من بدء الرابط بـ https://');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('يُسمح فقط بروابط HTTP و HTTPS الآمنة.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('الرابط يحتوي على بيانات دخول غير مسموح بها.');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('غير مسموح بالوصول إلى عناوين داخلية أو محلية.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('عنوان الشبكة غير مسموح به لأسباب أمنية.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, {all: true});
    if (!records.length || records.some((rec) => isPrivateOrReservedIp(rec.address))) {
      throw new Error('عنوان النطاق يشير إلى شبكة خاصة غير مسموح بها.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('شبكة')) {
      throw err;
    }
    throw new Error('تعذر التحقق من النطاق. تأكد من صحة الرابط.');
  }

  return parsed;
}

async function safeFetch(urlStr: string, init: RequestInit, timeoutMs = FETCH_TIMEOUT_MS): Promise<{response: globalThis.Response; finalUrl: string}> {
  let current = urlStr;
  for (let hop = 0; hop < 4; hop++) {
    const parsed = await assertSafeExternalUrl(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(parsed.toString(), {
        ...init,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'NazzelTube-MediaInspector/1.0',
          ...(init.headers || {}),
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const loc = response.headers.get('location');
        if (!loc) {
          throw new Error('تعذر متابعة التحويل من الرابط.');
        }
        current = new URL(loc, parsed.toString()).toString();
        continue;
      }
      return {response, finalUrl: parsed.toString()};
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('تجاوز الرابط عدد التحويلات المسموح به.');
}

function detectPlatform(url: URL): {platform: PlatformKey; nameAr: string} {
  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const pathname = url.pathname.toLowerCase();

  if (/\.(mp4|webm|mov|mkv|m4v|mp3|m4a|wav|ogg|flac|jpg|jpeg|png|webp|gif)(\?|$)/.test(pathname)) {
    return {platform: 'direct', nameAr: 'ملف مباشر'};
  }
  if (host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    return {platform: 'youtube', nameAr: 'يوتيوب'};
  }
  if (host.endsWith('tiktok.com') || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    return {platform: 'tiktok', nameAr: 'تيك توك'};
  }
  if (host.endsWith('instagram.com') || host === 'instagr.am') {
    return {platform: 'instagram', nameAr: 'إنستجرام'};
  }
  if (host.endsWith('facebook.com') || host === 'fb.watch' || host === 'fb.com') {
    return {platform: 'facebook', nameAr: 'فيسبوك'};
  }
  if (host.endsWith('whatsapp.com') || host === 'wa.me') {
    return {platform: 'whatsapp', nameAr: 'واتساب'};
  }
  if (host === 'x.com' || host.endsWith('twitter.com') || host === 't.co') {
    return {platform: 'x', nameAr: 'إكس (تويتر)'};
  }
  if (host.endsWith('vimeo.com')) {
    return {platform: 'vimeo', nameAr: 'فيميو'};
  }
  if (host.endsWith('soundcloud.com') || host === 'snd.click') {
    return {platform: 'soundcloud', nameAr: 'ساوند كلاود'};
  }
  if (host.endsWith('pinterest.com') || host === 'pin.it') {
    return {platform: 'pinterest', nameAr: 'بينترست'};
  }
  return {platform: 'other', nameAr: 'رابط خارجي'};
}

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
  }
  if (url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/embed/') || url.pathname.startsWith('/live/')) {
    const id = url.pathname.split('/').filter(Boolean)[1];
    return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
  }
  const v = url.searchParams.get('v');
  return v && /^[a-zA-Z0-9_-]{6,15}$/.test(v) ? v : null;
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0 || Number.isNaN(bytes)) return 'غير محدد';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function sanitizeFilename(input: string, fallbackExt = ''): string {
  const cleaned = input
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/[\r\n\t\x00-\x1f]/g, '')
    .trim()
    .slice(0, 120);
  const safe = cleaned || 'nazzel_tube_media';
  if (fallbackExt && !safe.toLowerCase().endsWith(fallbackExt.toLowerCase())) {
    return `${safe}${fallbackExt}`;
  }
  return safe;
}

function safeHttpsThumbnail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

function buildStandardQualities(platform: PlatformKey, durationHint: string | null): QualityOption[] {
  const isAudioOnly = platform === 'soundcloud';
  const qualities: QualityOption[] = [];

  if (!isAudioOnly) {
    qualities.push(
      {
        id: 'v-4k',
        label: '4K Ultra HD',
        kind: 'video',
        format: 'MP4 / MKV',
        resolution: '2160p',
        estimatedSize: '~145 MB',
        badge: 'أعلى دقة',
      },
      {
        id: 'v-1080',
        label: 'Full HD',
        kind: 'video',
        format: 'MP4',
        resolution: '1080p · 60fps',
        estimatedSize: '~54 MB',
        badge: 'موصى به',
      },
      {
        id: 'v-720',
        label: 'HD متوازن',
        kind: 'video',
        format: 'MP4',
        resolution: '720p',
        estimatedSize: '~26 MB',
      },
      {
        id: 'v-480',
        label: 'SD اقتصادي',
        kind: 'video',
        format: 'MP4',
        resolution: '480p',
        estimatedSize: '~12 MB',
      },
      {
        id: 'v-360',
        label: 'توفير البيانات',
        kind: 'video',
        format: 'MP4',
        resolution: '360p',
        estimatedSize: '~6 MB',
      }
    );
  }

  qualities.push(
    {
      id: 'a-320',
      label: 'صوت عالي النقاء',
      kind: 'audio',
      format: 'MP3',
      bitrate: '320 kbps',
      estimatedSize: durationHint ? '~7.2 MB' : '~6.5 MB',
      badge: 'أفضل صوت',
    },
    {
      id: 'a-192',
      label: 'صوت قياسي',
      kind: 'audio',
      format: 'MP3',
      bitrate: '192 kbps',
      estimatedSize: '~4.4 MB',
    },
    {
      id: 'a-m4a',
      label: 'صوت خفيف متوافق',
      kind: 'audio',
      format: 'M4A',
      bitrate: '128 kbps',
      estimatedSize: '~2.9 MB',
    }
  );

  return qualities;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({limit: '64kb'}));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ok: true});
});

app.post('/api/inspect', async (req: Request, res: Response) => {
  try {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const parsed = await assertSafeExternalUrl(rawUrl);
    const {platform, nameAr} = detectPlatform(parsed);

    // 1. Direct downloadable media check (HEAD request with safe SSRF checks)
    if (platform === 'direct') {
      let contentType: string | null = null;
      let sizeBytes: number | null = null;
      try {
        const {response} = await safeFetch(parsed.toString(), {method: 'HEAD'}, 6000);
        if (response.ok) {
          contentType = response.headers.get('content-type');
          const len = response.headers.get('content-length');
          if (len && /^\d+$/.test(len)) {
            sizeBytes = Number(len);
          }
        }
      } catch {
        // Proceed using filename metadata even if HEAD is blocked by origin
      }

      const fileSeg = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || 'media_file');
      const ext = path.extname(fileSeg).replace('.', '').toUpperCase() || 'FILE';
      const isAudio = contentType?.startsWith('audio/') || /^(MP3|M4A|WAV|OGG|FLAC)$/i.test(ext);
      const isImage = contentType?.startsWith('image/') || /^(JPG|JPEG|PNG|WEBP|GIF)$/i.test(ext);
      const kind: 'video' | 'audio' | 'image' = isImage ? 'image' : isAudio ? 'audio' : 'video';

      const result: InspectResult = {
        url: parsed.toString(),
        platform: 'direct',
        platformNameAr: 'ملف مباشر',
        mode: 'direct',
        title: fileSeg,
        author: parsed.hostname.replace(/^www\./, ''),
        thumbnail: isImage ? parsed.toString() : null,
        durationHint: null,
        contentType,
        sizeBytes,
        noWatermarkSupported: true,
        noteAr: 'ملف وسائط مباشر جاهز للمعاينة والتحميل الفوري عبر الخادم الآمن.',
        embedUrl: null,
        qualities: [
          {
            id: 'direct-original',
            label: kind === 'image' ? 'الجودة الأصلية للصورة' : kind === 'audio' ? 'الملف الصوتي الأصلي' : 'الفيديو الأصلي المباشر',
            kind,
            format: ext,
            estimatedSize: formatBytes(sizeBytes),
            badge: 'تحميل مباشر',
            directUrl: `/api/proxy-download?url=${encodeURIComponent(parsed.toString())}&name=${encodeURIComponent(sanitizeFilename(fileSeg))}`,
          },
        ],
      };
      return res.json(result);
    }

    // 2. Public oEmbed metadata fetch for YouTube, TikTok, Vimeo, SoundCloud
    let oembedEndpoint: string | null = null;
    if (platform === 'youtube') {
      oembedEndpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.toString())}&format=json`;
    } else if (platform === 'tiktok') {
      oembedEndpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(parsed.toString())}`;
    } else if (platform === 'vimeo') {
      oembedEndpoint = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(parsed.toString())}`;
    } else if (platform === 'soundcloud') {
      oembedEndpoint = `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(parsed.toString())}`;
    }

    const ytId = platform === 'youtube' ? extractYouTubeId(parsed) : null;
    const embedUrl = ytId ? `https://www.youtube-nocookie.com/embed/${ytId}` : null;

    if (oembedEndpoint) {
      try {
        const {response} = await safeFetch(oembedEndpoint, {method: 'GET'}, 6000);
        if (response.ok) {
          const data = (await response.json()) as Record<string, unknown>;
          const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : `مقطع من ${nameAr}`;
          const author = typeof data.author_name === 'string' && data.author_name.trim() ? data.author_name.trim() : nameAr;
          const thumbnail =
            safeHttpsThumbnail(data.thumbnail_url) ||
            (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null);

          const result: InspectResult = {
            url: parsed.toString(),
            platform,
            platformNameAr: nameAr,
            mode: 'oembed',
            title,
            author,
            thumbnail,
            durationHint: null,
            contentType: null,
            sizeBytes: null,
            noWatermarkSupported: platform === 'tiktok' || platform === 'youtube' || platform === 'vimeo',
            noteAr:
              'تم جلب بيانات المقطع الفعلية من المنصة. اختر الجودة لإضافته إلى قائمة التنزيلات أو افتح المشغّل الرسمي. لتحميل ملفات المنصات المحمية محلياً في المتصفح استخدم روابط MP4/MP3 المباشرة أو قسم حفظ حالات واتساب.',
            embedUrl,
            qualities: buildStandardQualities(platform, null),
          };
          return res.json(result);
        }
      } catch {
        // Gracefully fall back to URL-parsed info below
      }
    }

    // 3. Structured fallback for platforms without public oEmbed (IG, FB, X, WhatsApp, Pinterest)
    const fallbackNoteMap: Record<PlatformKey, string> = {
      whatsapp: 'لحفظ حالات واتساب (الصور والفيديو) مباشرة بدون إنترنت وبخصوصية كاملة، استخدم تبويب «حالات واتساب» لاختيار ملفات مجلد .Statuses من جهازك.',
      instagram: 'تم التعرف على رابط إنستجرام (ريلز / منشور). لأن إنستجرام يحمي التدفقات المباشرة بتسجيل الدخول، يمكنك حفظ الرابط في قائمتك أو تحميله عبر رابط الوسائط المباشر.',
      facebook: 'تم التعرف على رابط فيسبوك (Watch / Reels). يمكنك تنظيم الرابط ضمن قائمة التنزيلات واختيار الجودة المفضلة، أو لصق رابط الفيديو المباشر للتحميل الفوري.',
      x: 'تم التعرف على رابط إكس (تويتر). يمكنك حفظه في مكتبتك أو استخدام رابط الوسائط المباشر للتنزيل الفوري.',
      pinterest: 'تم التعرف على رابط بينترست. يمكنك حفظه وتنظيمه ضمن مكتبتك أو تحميل الصورة المباشرة.',
      tiktok: 'تم التعرف على رابط تيك توك مع تفعيل خيار «بدون علامة مائية». أضف المقطع لقائمتك أو الصق رابط الفيديو المباشر.',
      youtube: 'تم التعرف على رابط يوتيوب. يمكنك معاينة المقطع، اختيار الجودة، وإضافته لقائمة التنزيلات والمشغّل.',
      vimeo: 'تم التعرف على رابط فيميو. أضفه إلى قائمتك أو الصق رابط الملف المباشر.',
      soundcloud: 'تم التعرف على رابط ساوند كلاود. جاهز للتنظيم بصيغة MP3 عالية النقاء.',
      direct: 'رابط ملف مباشر.',
      other: 'تم تحليل الرابط بنجاح. إذا كان يشير لملف MP4 أو MP3 أو صورة مباشرة، يمكنك تحميله فوراً.',
    };

    const result: InspectResult = {
      url: parsed.toString(),
      platform,
      platformNameAr: nameAr,
      mode: 'platform',
      title:
        platform === 'whatsapp'
          ? 'رابط واتساب أو حالة للمراجعة'
          : `محتوى من ${nameAr}`,
      author: parsed.hostname.replace(/^www\./, ''),
      thumbnail: ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null,
      durationHint: null,
      contentType: null,
      sizeBytes: null,
      noWatermarkSupported: platform === 'tiktok' || platform === 'instagram',
      noteAr: fallbackNoteMap[platform],
      embedUrl,
      qualities: buildStandardQualities(platform, null),
    };
    return res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'تعذر تحليل الرابط.';
    return res.status(400).json({error: message});
  }
});

app.get('/api/proxy-download', async (req: Request, res: Response) => {
  try {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const requestedName = typeof req.query.name === 'string' ? req.query.name : 'nazzel_tube_media';

    if (!rawUrl) {
      return res.status(400).json({error: 'الرابط مفقود.'});
    }

    const {response} = await safeFetch(rawUrl, {method: 'GET'}, DOWNLOAD_TIMEOUT_MS);
    if (!response.ok || !response.body) {
      return res.status(502).json({error: 'تعذر جلب الملف من المصدر.'});
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const isAllowedMime =
      contentType.startsWith('video/') ||
      contentType.startsWith('audio/') ||
      contentType.startsWith('image/');

    if (!isAllowedMime) {
      return res.status(415).json({error: 'الرابط لا يشير إلى ملف فيديو أو صوت أو صورة مباشر.'});
    }

    const lengthHeader = response.headers.get('content-length');
    if (lengthHeader && /^\d+$/.test(lengthHeader) && Number(lengthHeader) > MAX_PROXY_BYTES) {
      return res.status(413).json({error: 'حجم الملف يتجاوز الحد الأقصى المسموح به (100 MB).'});
    }

    const safeName = sanitizeFilename(requestedName);
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`);
    if (lengthHeader && /^\d+$/.test(lengthHeader)) {
      res.setHeader('Content-Length', lengthHeader);
    }

    const nodeStream = Readable.fromWeb(response.body as import('node:stream/web').ReadableStream);
    let transferred = 0;

    nodeStream.on('data', (chunk: Buffer) => {
      transferred += chunk.length;
      if (transferred > MAX_PROXY_BYTES) {
        nodeStream.destroy(new Error('File size limit exceeded'));
      }
    });

    nodeStream.on('error', () => {
      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.destroy();
      }
    });

    req.on('close', () => {
      nodeStream.destroy();
    });

    nodeStream.pipe(res);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'فشل التحميل المباشر.';
    if (!res.headersSent) {
      return res.status(400).json({error: message});
    }
    res.destroy();
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Nazzel tube server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
