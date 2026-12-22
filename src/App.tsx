import { useEffect, useState } from 'react';

import { Desktop } from './components/templates/Desktop/Desktop';
import DisplayProvider from './contexts/Display/DisplayProvider';
import Display from './components/wrapper/Display';
import WindowsXPBootScreenCanvas from './components/templates/WindowsXPBootScreen/WindowsXPBootScreenCanvas';
import BiosScreenCanvas from './components/templates/BiosScreen/BiosScreenCanvas';
import BiosSetupCanvas from './components/templates/BiosSetup/BiosSetupCanvas';
import { WindowsXPSplashScreen } from './components/templates/WindowsXPSplashScreen/WindowsXPSplashScreen';
import { WindowsXPLogonScreen } from './components/templates/WindowsXPLogonScreen/WindowsXPLogonScreen';
import { WindowsXPLogoffScreen } from './components/templates/WindowsXPLogoffScreen/WindowsXPLogoffScreen';
import { WindowsXPShutdownScreen } from './components/templates/WindowsXPShutdownScreen/WindowsXPShutdownScreen';
import { WindowsBSODCanvas } from './components/templates/WindowsBSOD/WindowsBSODCanvas';
import { useSystemStore } from './common/stores/systemStore';
import { useDisplayStore } from './common/stores/displayStore';
import { useUsersStore } from './common/stores/usersStore';
import { resetSession } from './common/session';
import { applyEffects, useEffectsStore } from './common/stores/effectsStore';
import { logEvent } from './common/stores/eventLogStore';
import { onWindowsStarted } from './common/windowsStart';
import { applyColorScheme } from './styles/colorScheme';
import 'overlayscrollbars/overlayscrollbars.css'
import { ClickScrollPlugin, OverlayScrollbars } from 'overlayscrollbars';
import { WindowsXpArrowsPlugin } from '@/plugins/OverlayScrollbars/WindowsXpArrowsPlugin';
import '@/plugins/OverlayScrollbars/WindowsXpArrowsPlugin.css';

OverlayScrollbars.plugin(ClickScrollPlugin);
OverlayScrollbars.plugin(WindowsXpArrowsPlugin);

export type BootStage =
  | 'bios'
  | 'bios-setup'
  | 'windows-boot'
  | 'logon'
  | 'windows-splash-screen'
  | 'desktop'
  | 'logoff'
  | 'shutting-down'
  | 'bsod'
  | 'poweroff';

const userName = (userId: string): string => useUsersStore.getState().users.find(({ id }) => id === userId)?.name ?? '';

function App() {
  const [bootStage, setBootStage] = useState<BootStage>('bios');

  const sessionRequest = useSystemStore((state) => state.sessionRequest);
  const clearSessionRequest = useSystemStore((state) => state.clearSessionRequest);
  const requestShutdown = useSystemStore((state) => state.requestShutdown);
  const bsodProcessName = useSystemStore((state) => state.bsodProcessName);
  const clearBsod = useSystemStore((state) => state.clearBsod);
  const isLocked = useSystemStore((state) => state.isLocked);
  const unlock = useSystemStore((state) => state.unlock);
  const login = useUsersStore((state) => state.login);
  const logout = useUsersStore((state) => state.logout);
  const scheme = useDisplayStore((state) => state.settings.scheme);

  const effectsOff = useEffectsStore((state) => state.settings.off);

  useEffect(() => void applyColorScheme(scheme), [scheme]);
  useEffect(() => applyEffects(effectsOff), [effectsOff]);

  /** Fin de session : l'utilisateur est déconnecté et son bureau vidé. */
  const endSession = () => {
    const { currentUserId } = useUsersStore.getState();
    if (currentUserId) logEvent('security', 'success', 'Security', 551, 'logoff', { user: userName(currentUserId) });
    resetSession();
    logout();
  };

  // Pont store -> machine à états : l'overlay d'arrêt et le menu Démarrer
  // publient une demande de session ; on la traduit ici en transition d'écran.
  useEffect(() => {
    if (!sessionRequest) return;

    if (sessionRequest === 'logoff') {
      setBootStage('logoff');
    } else {
      // 'shutdown' comme 'restart' passent par l'écran « Windows va s'arrêter… ».
      setBootStage('shutting-down');
    }
  }, [sessionRequest]);

  // Pont BSOD : la terminaison d'un processus système critique (Gestionnaire des
  // tâches) déclenche l'écran bleu, quel que soit l'écran courant.
  useEffect(() => {
    if (bsodProcessName) {
      setBootStage('bsod');
    }
  }, [bsodProcessName]);

  /** Un compte est choisi : sa session s'ouvre, ou reprend là où elle était. */
  const openSession = (userId: string) => {
    const isResuming = isLocked && userId === useUsersStore.getState().currentUserId;
    if (isResuming) {
      unlock();
      return;
    }
    if (isLocked) endSession();
    login(userId);
    logEvent('security', 'success', 'Security', 528, 'logon', { user: userName(userId) });
    setBootStage('windows-splash-screen');
  };

  const renderStage = () => {
    switch (bootStage) {
      case 'bios':
        return <Display width={800} height={600}><BiosScreenCanvas onComplete={setBootStage} /></Display>;
      case 'bios-setup':
        return <Display width={640} height={400}><BiosSetupCanvas onExit={() => setBootStage('bios')} /></Display>;
      case 'windows-boot':
        // Après le boot Windows, on arrive sur l'écran de logon (et non plus
        // directement sur le splash + bureau).
        return <Display><WindowsXPBootScreenCanvas onComplete={() => {
          onWindowsStarted();
          setBootStage('logon');
        }} /></Display>;
      case 'logon':
        return (
          <WindowsXPLogonScreen
            onLogin={openSession}
            onPowerOff={() => setBootStage('poweroff')}
          />
        );
      case 'windows-splash-screen':
        return <WindowsXPSplashScreen onComplete={(bootStage = 'bios') => setBootStage(bootStage)} />;
      case 'desktop':
        return (
          <>
            <Desktop />
            {isLocked && <WindowsXPLogonScreen onLogin={openSession} onPowerOff={requestShutdown} />}
          </>
        );
      case 'logoff':
        // « Fermer la session » : fermeture puis retour au logon.
        return (
          <WindowsXPLogoffScreen
            variant="logoff"
            onComplete={() => {
              endSession();
              clearSessionRequest();
              setBootStage('logon');
            }}
          />
        );
      case 'shutting-down': {
        // Arrêt -> écran d'extinction ; redémarrage -> retour au BIOS (reboot
        // in-app, sans location.reload, ce qui préserve le localStorage).
        const isRestart = sessionRequest === 'restart';
        return (
          <WindowsXPLogoffScreen
            variant="shutdown"
            onComplete={() => {
              endSession();
              clearSessionRequest();
              setBootStage(isRestart ? 'bios' : 'poweroff');
            }}
          />
        );
      }
      case 'bsod':
        // Écran bleu rendu au canvas et enveloppé dans Display (comme le BIOS)
        // pour obtenir le ratio 4:3 et le flou CRT ; puis redémarrage vers le
        // BIOS (reboot in-app).
        return (
          <Display width={640} height={480}>
            <WindowsBSODCanvas
              processName={bsodProcessName ?? 'csrss.exe'}
              onComplete={() => {
                endSession();
                clearBsod();
                clearSessionRequest();
                setBootStage('bios');
              }}
            />
          </Display>
        );
      case 'poweroff':
        return <WindowsXPShutdownScreen onPowerOn={() => setBootStage('bios')} />;
      default:
        return null;
    }
  };

  return (
    <div style={{ minHeight: '100vh' }}>
      <DisplayProvider>
        {renderStage()}
      </DisplayProvider>
    </div>
  );
}

export default App;
