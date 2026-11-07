import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RecipeVideo } from '@/components/recipe/RecipeVideo';
import type { RecipeVideo as RecipeVideoType } from '@/types';

const youtube: RecipeVideoType = {
  provider: 'youtube',
  url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  title: 'طريقة الكبسة',
};

describe('RecipeVideo', () => {
  it('shows an honest empty state for old recipes without a video', () => {
    render(<RecipeVideo title="كبسة" />);
    expect(screen.getByRole('region', { name: 'فيديو الوصفة' })).toBeInTheDocument();
    expect(screen.getByText('ما فيه فيديو لهذه الوصفة')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
    expect(document.querySelector('video')).toBeNull();
  });

  it('lazy-loads a privacy-friendly YouTube embed only after pressing play', async () => {
    const user = userEvent.setup();
    render(<RecipeVideo video={youtube} title="كبسة" />);

    expect(screen.getByText('طريقة الكبسة')).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'شغّل فيديو كبسة' }));

    const iframe = document.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('src')).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(iframe?.getAttribute('src')).not.toContain('autoplay=1');
    expect(iframe?.getAttribute('title')).toBe('فيديو وصفة كبسة');
  });

  it('renders a native video for validated direct links without autoplay', () => {
    render(
      <RecipeVideo
        video={{ provider: 'direct', url: 'https://cdn.example.com/clip.mp4' }}
        title="كبسة"
      />,
    );

    const video = document.querySelector('video');
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('src', 'https://cdn.example.com/clip.mp4');
    expect(video).toHaveAttribute('controls');
    expect(video).not.toHaveAttribute('autoplay');
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('links to the original source in a new tab', () => {
    render(<RecipeVideo video={youtube} title="كبسة" />);
    const source = screen.getByRole('link', { name: /يوتيوب/ });
    expect(source).toHaveAttribute('href', youtube.url);
    expect(source).toHaveAttribute('target', '_blank');
    expect(source.getAttribute('rel')).toContain('noopener');
  });
});
