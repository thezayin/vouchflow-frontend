import React from 'react';
import ReactDOM from 'react-dom/client';
import { telemetryReporter } from '@vouchflow/core-data';
import '../../../packages/core-ui/src/tokens/vouchflow.css';
import { App } from './App';
import { GlobalErrorBoundary } from './components/GlobalErrorBoundary';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
if (apiBaseUrl && typeof window !== 'undefined') {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return nativeFetch(`${apiBaseUrl}${input}`, init);
    }
    if (input instanceof URL && input.origin === window.location.origin && input.pathname.startsWith('/api/')) {
      return nativeFetch(`${apiBaseUrl}${input.pathname}${input.search}`, init);
    }
    if (input instanceof Request) {
      const url = new URL(input.url);
      if (url.origin === window.location.origin && url.pathname.startsWith('/api/')) {
        return nativeFetch(new Request(`${apiBaseUrl}${url.pathname}${url.search}`, input), init);
      }
    }
    return nativeFetch(input, init);
  };
}

window.addEventListener('error', (event) => {
  telemetryReporter.captureException(event.error ?? event.message, {
    source: 'window.error',
  });
});

window.addEventListener('unhandledrejection', (event) => {
  telemetryReporter.captureException(event.reason, {
    source: 'window.unhandledrejection',
  });
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GlobalErrorBoundary>
      <App />
    </GlobalErrorBoundary>
  </React.StrictMode>
);
