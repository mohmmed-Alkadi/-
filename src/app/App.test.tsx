import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '@/app/App';
import { AppProviders } from '@/app/providers';

describe('app smoke test', () => {
  it('renders the home page inside the app shell', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /لا تشيلي همّ المطبخ/ })).toBeInTheDocument();
    expect(screen.getByText(/فزعة أخوك ©/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'شارك الموقع مع احبابك' })).toBeInTheDocument();
  });

  it('renders the not-found page for unknown routes', async () => {
    render(
      <MemoryRouter initialEntries={['/no-such-page']}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'هذي الصفحة مو موجودة' })).toBeInTheDocument();
  });
});
