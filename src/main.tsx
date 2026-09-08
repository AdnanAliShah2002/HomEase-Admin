// Ensure window.fetch has a setter if third-party scripts or iframes attempt to assign to it
try {
  if (typeof window !== 'undefined') {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!desc || typeof desc.set !== 'function') {
      let _fetch = window.fetch ? window.fetch.bind(window) : null;
      Object.defineProperty(window, 'fetch', {
        get() {
          return _fetch;
        },
        set(fn) {
          _fetch = fn;
        },
        configurable: true,
        enumerable: true,
      });
    }
  }
} catch {
  // Ignore fallback errors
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
