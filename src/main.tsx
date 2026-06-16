// Safeguard to prevent libraries or environment scripts from crashing when attempting to overwrite window.fetch
try {
  if (typeof window !== 'undefined') {
    let currentFetch = window.fetch;
    Object.defineProperty(window, 'fetch', {
      get() {
        return currentFetch;
      },
      set(v) {
        currentFetch = v;
      },
      configurable: true,
    });
  }
} catch (e) {
  console.warn('Failed to define fetch property:', e);
}

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

