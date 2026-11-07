import { useMemo, useState } from 'react';
import { ExternalLink, Play, Video } from 'lucide-react';
import type { RecipeVideo as RecipeVideoType } from '@/types';
import {
  videoProviderLabel,
  videoThumbnail,
  youtubeEmbedUrl,
} from '@/utils/video';
import { cn } from '@/utils/helpers';

interface RecipeVideoProps {
  video?: RecipeVideoType;
  /** Recipe title, used as accessible fallback text. */
  title: string;
  className?: string;
}

/**
 * Lazy, no-autoplay video section.
 * - YouTube uses the privacy-enhanced `youtube-nocookie.com` embed and loads
 *   only after the user presses play.
 * - Direct links use a native `<video>` element and are never embedded as HTML.
 * - Recipes without a video get a clear, honest empty state.
 */
export function RecipeVideo({ video, title, className }: RecipeVideoProps) {
  const [playing, setPlaying] = useState(false);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  const embedUrl = useMemo(() => (video ? youtubeEmbedUrl(video) : null), [video]);
  const thumbnail = useMemo(() => (video ? videoThumbnail(video) : null), [video]);

  if (!video) {
    return (
      <section
        className={cn('rounded-2xl border border-dashed border-line bg-surface/60 p-4', className)}
        aria-label="فيديو الوصفة"
      >
        <div className="flex items-start gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-peach/70 text-brand dark:bg-elevated">
            <Video className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h3 className="text-sm font-bold text-ink">ما فيه فيديو لهذه الوصفة</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              تقدر تضيف رابط فيديو يوتيوب أو رابط فيديو مباشر عند تعديل الوصفة. الوصفات القديمة تبقى تعمل
              بدون فيديو.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={cn('overflow-hidden rounded-2xl border border-line bg-surface', className)} aria-label="فيديو الوصفة">
      <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <Video className="h-4 w-4 text-brand" aria-hidden />
          {video.title?.trim() || `فيديو ${title}`}
        </h3>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
        >
          {videoProviderLabel(video)}
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      </header>

      <div className="relative aspect-video w-full bg-[#1c1712]">
        {video.provider === 'youtube' && embedUrl ? (
          playing ? (
            <iframe
              src={embedUrl}
              title={`فيديو وصفة ${title}`}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="group absolute inset-0 flex items-center justify-center overflow-hidden"
              aria-label={`شغّل فيديو ${title}`}
            >
              {thumbnail && !thumbnailFailed ? (
                <img
                  src={thumbnail}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
                  onError={() => setThumbnailFailed(true)}
                />
              ) : (
                <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#5a4636,#1c1712_70%)]" />
              )}
              <span className="relative grid h-14 w-14 place-items-center rounded-full bg-white/90 text-[#1c1712] shadow-lg transition group-hover:scale-105">
                <Play className="ms-0.5 h-6 w-6 fill-current" aria-hidden />
              </span>
              <span className="absolute bottom-2 end-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                يوتيوب · بدون تشغيل تلقائي
              </span>
            </button>
          )
        ) : (
          <video
            src={video.url}
            controls
            preload="metadata"
            playsInline
            className="absolute inset-0 h-full w-full bg-black object-contain"
            aria-label={`فيديو وصفة ${title}`}
          >
            متصفحك ما يقدر يشغّل هذا الفيديو.{' '}
            <a href={video.url} target="_blank" rel="noopener noreferrer">
              افتح الرابط مباشرة
            </a>
            .
          </video>
        )}
      </div>

      <p className="px-3 py-2 text-[11px] leading-relaxed text-muted">
        الفيديو اختياري وقد يكون من مصدر خارجي. إذا ما اشتغل، افتحه من زر المصدر. لا يتم تشغيل أي فيديو
        تلقائياً.
      </p>
    </section>
  );
}
