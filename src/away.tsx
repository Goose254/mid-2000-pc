import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';
import './index.css';
import { protectDisk } from './common/fs/persistence';
import { hostInfo } from './common/network/hosts';
import { LINK, readRemote } from './common/network/link';
import { currentMachine } from './common/network/machine';
import { waitForMachine } from './common/network/presence';
import type { SavedSession } from './common/network/session';
import { useUsersStore } from './common/stores/usersStore';
import { readStored, writeStored } from './common/utils/storage';
import { AwayScreen } from './components/templates/AwayScreen/AwayScreen';

/** Compte choisi ici : à son retour, l'ordinateur ouvre sa session sans rien redemander. */
let chosenUser: string | null = null;

const reclaim = (userId: string): void => {
  chosenUser = useUsersStore.getState().users.find(({ id }) => id === userId)?.name ?? null;
  const remote = readRemote();
  if (remote) writeStored(LINK.remote, { ...remote, isReclaimed: true });
};

const resume = (): void => {
  if (chosenUser !== null) {
    const session = readStored(LINK.session) as SavedSession | null;
    const isSame = session?.userName === chosenUser;
    writeStored(LINK.session, { userName: chosenUser, isLocked: false, isNew: !isSame, programs: isSame ? session.programs : [] } satisfies SavedSession);
  }
  window.location.reload();
};

/** Cette page montre l'ordinateur sans le faire marcher : un autre écran s'en sert. */
export const showAway = (): void => {
  protectDisk();
  document.title = hostInfo(currentMachine()).name;
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <AwayScreen onLogin={reclaim} />
      </I18nextProvider>
    </StrictMode>
  );
  void waitForMachine().then(resume);
};
