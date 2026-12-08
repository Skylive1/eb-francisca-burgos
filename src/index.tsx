import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register Service Worker for PWA & Offline Support
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(
      (registration) => {
        console.log('PWA ServiceWorker registrado con éxito:', registration.scope);
      },
      (err) => {
        console.warn('PWA ServiceWorker falló en el registro:', err);
      }
    );
  });
}

// Medidor de Web Vitals de rendimiento en tiempo real
reportWebVitals((metric) => {
  if (import.meta.env.DEV) {
    console.log('[Web Vitals]', metric.name, metric.value);
  }
});
