import type { RecipeVideo } from '@/types';

export type VideoParseResult =
  | { ok: true; video: RecipeVideo }
  | { ok: false; error: string };

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
]);

const DIRECT_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.ogv', '.ogg', '.m4v', '.mov'];

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\.0\.0\.0$/,
  /^\[::1\]$/,
];

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts an 11-character YouTube video id from the common URL shapes:
 * watch?v=, youtu.be/, /shorts/, /embed/, /live/.
 */
export function youtubeIdFromUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return YOUTUBE_ID.test(id) ? id : null;
  }

  const v = url.searchParams.get('v');
  if (v && YOUTUBE_ID.test(v)) return v;

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
    return YOUTUBE_ID.test(parts[1]) ? parts[1] : null;
  }
  return null;
}

function isPrivateHost(hostname: string): boolean {
  return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
}

/**
 * Validates and canonicalizes a direct external video URL. We intentionally
 * accept only https media files and never raw HTML, `data:` or `javascript:`
 * links, and we refuse private/loopback hosts.
 */
export function parseDirectVideoUrl(input: string): RecipeVideo | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (isPrivateHost(url.hostname.toLowerCase())) return null;
  if (YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;
  const path = url.pathname.toLowerCase();
  if (!DIRECT_VIDEO_EXTENSIONS.some((extension) => path.endsWith(extension))) return null;
  return { provider: 'direct', url: url.toString() };
}

/**
 * Parses user input into a validated video record.
 * Returns Arabic error messages that can be shown directly in the form.
 */
export function parseVideoUrl(input: string, title?: string): VideoParseResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: 'الصق رابط فيديو يوتيوب أو رابط فيديو مباشر ينتهي بـ mp4 أو webm.' };

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, error: 'الرابط غير صالح. تأكد أنه يبدأ بـ https://' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'الروابط المسموحة تبدأ بـ https:// فقط.' };
  }

  const cleanTitle = title?.trim().slice(0, 120) || undefined;

  if (YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) {
    const id = youtubeIdFromUrl(trimmed);
    if (!id) {
      return { ok: false, error: 'رابط يوتيوب غير واضح. استخدم رابط فيديو كامل مثل youtube.com/watch?v=…' };
    }
    return {
      ok: true,
      video: {
        provider: 'youtube',
        url: `https://www.youtube.com/watch?v=${id}`,
        title: cleanTitle,
      },
    };
  }

  const direct = parseDirectVideoUrl(trimmed);
  if (!direct) {
    return {
      ok: false,
      error: 'الرابط المباشر يجب أن يكون https وينتهي بامتداد فيديو (mp4 أو webm أو ogv أو m4v).',
    };
  }
  return { ok: true, video: { ...direct, title: cleanTitle } };
}

/** Privacy-friendly embed URL with no related videos and no autoplay. */
export function youtubeEmbedUrl(video: RecipeVideo): string | null {
  const id = video.provider === 'youtube' ? youtubeIdFromUrl(video.url) : null;
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
}

export function youtubeThumbnailUrl(video: RecipeVideo): string | null {
  const id = video.provider === 'youtube' ? youtubeIdFromUrl(video.url) : null;
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export function videoThumbnail(video: RecipeVideo): string | null {
  return video.thumbnail || youtubeThumbnailUrl(video);
}

/** Human-readable provider label used in the recipe details section. */
export function videoProviderLabel(video: RecipeVideo): string {
  return video.provider === 'youtube' ? 'يوتيوب' : 'فيديو خارجي';
}
