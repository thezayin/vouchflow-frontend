import React from 'react';
import ReactDOM from 'react-dom/client';
import { telemetryReporter } from '@vouchflow/core-data';
import '../../../packages/core-ui/src/tokens/vouchflow.css';
import { App } from './App';
import { GlobalErrorBoundary } from './components/GlobalErrorBoundary';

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
