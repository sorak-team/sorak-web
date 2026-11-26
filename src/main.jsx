import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import '@/shared/lib/i18n';
import { toast } from 'sonner';
import { AppProviders } from './app/providers';
import { AppRouter } from './app/router';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';

// Prevent native browser alert/prompt on entire system & recover from Vite preload errors
if (typeof window !== 'undefined') {
  window.alert = (msg) => {
    toast.info(String(msg));
  };

  window.addEventListener('vite:preloadError', (event) => {
    try {
      const key = 'sorak_chunk_reload_at';
      const lastReload = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - lastReload > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        event.preventDefault();
        window.location.reload();
      }
    } catch {
      // Ignore storage errors
    }
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AppProviders>
        <AppRouter />
      </AppProviders>
    </ErrorBoundary>
  </StrictMode>,
);
