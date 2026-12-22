import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';
import './index.css';
import { installScrollbars } from './common/scrollbars/scrollbars';

const root = document.getElementById('root')!;

installScrollbars(root);
createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <App />
    </I18nextProvider>
  </StrictMode>
);
