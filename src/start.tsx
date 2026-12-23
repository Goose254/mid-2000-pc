import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';
import './index.css';
import { watchClipboard } from './apps/ClipBook/clipboard';
import { installPixelText } from './common/pixelText/pixelText';
import { installScrollbars } from './common/scrollbars/scrollbars';
import { alignContextMenu } from './common/utils/contextMenuTiming';

/** Met l'ordinateur sous tension, une fois son disque ouvert. */
export const start = (): void => {
  const root = document.getElementById('root')!;

  alignContextMenu();
  installScrollbars(root);
  installPixelText();
  watchClipboard();
  createRoot(root).render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>
    </StrictMode>
  );
};
