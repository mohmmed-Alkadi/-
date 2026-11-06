import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ImageWithFallback } from './Feedback';

describe('ImageWithFallback', () => {
  it('shows a clear fallback when an image cannot load', () => {
    render(<ImageWithFallback src="/images/missing.jpg" alt="حمص بالطحينة" />);

    fireEvent.error(screen.getByRole('img', { name: 'حمص بالطحينة' }));

    expect(screen.getByText('حمص بالطحينة')).toBeInTheDocument();
    expect(screen.getByText('الصورة غير متوفرة')).toBeInTheDocument();
  });

  it('retries loading when the source changes after a failure', async () => {
    const { rerender } = render(<ImageWithFallback src="/images/missing.jpg" alt="غلاف الفصل" />);

    fireEvent.error(screen.getByRole('img', { name: 'غلاف الفصل' }));
    expect(screen.getByText('الصورة غير متوفرة')).toBeInTheDocument();

    rerender(<ImageWithFallback src="/images/hummus.jpg" alt="غلاف الفصل" />);

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'غلاف الفصل' })).toHaveAttribute('src', '/images/hummus.jpg');
    });
  });
});
