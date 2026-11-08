import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from '@/app/App';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { AppProviders } from '@/app/providers';
import { PwaUpdatePrompt } from '@/components/pwa/PwaUpdatePrompt';
import '@/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <AppProviders>
          <App />
          <PwaUpdatePrompt />
        </AppProviders>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
