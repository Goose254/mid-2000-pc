import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';
import './index.css';
import { watchClipboard } from './apps/ClipBook/clipboard';
import { awaitCalls } from './apps/WinChat/conversation';
import { installPixelText } from './common/pixelText/pixelText';
import { installScrollbars } from './common/scrollbars/scrollbars';
import { setMachineProfile } from './common/machine';
import { hostInfo } from './common/network/hosts';
import { currentMachine } from './common/network/machine';
import { receiveMessages } from './common/network/messages';
import { reopenPrograms, resumeSession, watchSession } from './common/network/session';
import { startSharing } from './common/network/shares';
import { watchShutdown } from './common/network/shutdown';
import { unlockFromAddress } from './apps/Shareware/licences';
import { followTried } from './common/tips/triedStore';
import { alignContextMenu } from './common/utils/contextMenuTiming';

/** Met l'ordinateur sous tension, une fois son disque ouvert. SALON, lui, est resté allumé. */
export const start = (): void => {
  const root = document.getElementById('root')!;

  unlockFromAddress();
  watchSession();
  watchShutdown();
  receiveMessages();
  startSharing();
  followTried();
  awaitCalls();
  if (currentMachine() !== 'bureau') document.title = hostInfo(currentMachine()).name;
  // Personne n'a jamais ouvert le capot de sa tour.
  if (currentMachine() === 'josette') setMachineProfile('worn');
  const { stage, programs } = resumeSession();

  alignContextMenu();
  installScrollbars(root);
  installPixelText();
  watchClipboard();
  createRoot(root).render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <App initialStage={stage} />
      </I18nextProvider>
    </StrictMode>
  );
  reopenPrograms(programs);
};
