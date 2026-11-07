import { describe, expect, it } from 'vitest';
import {
  parseDirectVideoUrl,
  parseVideoUrl,
  videoProviderLabel,
  videoThumbnail,
  youtubeEmbedUrl,
  youtubeIdFromUrl,
} from '@/utils/video';
import type { RecipeVideo } from '@/types';

describe('video links', () => {
  it('extracts YouTube ids from every common URL shape', () => {
    const id = 'dQw4w9WgXcQ';
    expect(youtubeIdFromUrl(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
    expect(youtubeIdFromUrl(`https://youtu.be/${id}?t=10`)).toBe(id);
    expect(youtubeIdFromUrl(`https://www.youtube.com/shorts/${id}`)).toBe(id);
    expect(youtubeIdFromUrl(`https://m.youtube.com/embed/${id}`)).toBe(id);
    expect(youtubeIdFromUrl(`https://www.youtube-nocookie.com/embed/${id}`)).toBe(id);
    expect(youtubeIdFromUrl('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
  });

  it('canonicalizes YouTube links and rejects malformed ids', () => {
    const parsed = parseVideoUrl('  https://youtu.be/dQw4w9WgXcQ  ', 'طريقة الكبسة');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.video).toMatchObject({
      provider: 'youtube',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      title: 'طريقة الكبسة',
    });
    expect(parseVideoUrl('https://www.youtube.com/watch?v=short').ok).toBe(false);
  });

  it('only accepts https direct video files on public hosts', () => {
    expect(parseDirectVideoUrl('https://cdn.example.com/clip.mp4')?.provider).toBe('direct');
    expect(parseDirectVideoUrl('https://cdn.example.com/clip.WEBM')?.url).toContain('clip.WEBM');
    expect(parseDirectVideoUrl('http://cdn.example.com/clip.mp4')).toBeNull();
    expect(parseDirectVideoUrl('https://cdn.example.com/page.html')).toBeNull();
    expect(parseDirectVideoUrl('https://localhost/clip.mp4')).toBeNull();
    expect(parseDirectVideoUrl('https://192.168.1.4/clip.mp4')).toBeNull();
    expect(parseDirectVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
  });

  it('refuses javascript and data links', () => {
    expect(parseVideoUrl('javascript:alert(1)').ok).toBe(false);
    expect(parseVideoUrl('data:video/mp4;base64,AAAA').ok).toBe(false);
    expect(parseVideoUrl('').ok).toBe(false);
    expect(parseVideoUrl('not a url').ok).toBe(false);
  });

  it('builds a privacy-friendly embed with no autoplay', () => {
    const video: RecipeVideo = {
      provider: 'youtube',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    };
    const embed = youtubeEmbedUrl(video);
    expect(embed).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(embed).not.toContain('autoplay=1');
    expect(videoThumbnail(video)).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect(videoProviderLabel(video)).toBe('يوتيوب');
    expect(
      youtubeEmbedUrl({ provider: 'direct', url: 'https://cdn.example.com/clip.mp4' }),
    ).toBeNull();
  });
});
