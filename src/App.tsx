import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { tried } from '@/common/tips/triedStore';
import { Desktop } from './components/templates/Desktop/Desktop';
import DisplayProvider from './contexts/Display/DisplayProvider';
import Display from './components/wrapper/Display';
import WindowsXPBootScreenCanvas from './components/templates/WindowsXPBootScreen/WindowsXPBootScreenCanvas';
import BiosScreenCanvas from './components/templates/BiosScreen/BiosScreenCanvas';
import BiosSetupCanvas from './components/templates/BiosSetup/BiosSetupCanvas';
import { BootLoader, BootMenu, BootTarget } from './components/templates/BootLoader/BootLoader';
import { FirstRun } from './components/templates/FirstRun/FirstRun';
import { GraphicalSetup } from './components/templates/GraphicalSetup/GraphicalSetup';
import { PcFront } from './components/templates/PcFront/PcFront';
import { DosShell } from './components/templates/TextConsole/dosShell';
import { RecoveryShell } from './components/templates/TextConsole/recoveryShell';
import type { ConsoleProgram } from './components/templates/TextConsole/program';
import { TextConsole } from './components/templates/TextConsole/TextConsole';
import { TextSetup } from './components/templates/TextSetup/TextSetup';
import { WindowsXPSplashScreen } from './components/templates/WindowsXPSplashScreen/WindowsXPSplashScreen';
import { WindowsXPLogonScreen } from './components/templates/WindowsXPLogonScreen/WindowsXPLogonScreen';
import { WindowsXPLogoffScreen } from './components/templates/WindowsXPLogoffScreen/WindowsXPLogoffScreen';
import { WindowsXPShutdownScreen } from './components/templates/WindowsXPShutdownScreen/WindowsXPShutdownScreen';
import { WindowsBSODCanvas } from './components/templates/WindowsBSOD/WindowsBSODCanvas';
import { missingProcess } from './common/boot/bootTarget';
import { finishSetup, isFirstRun, pendingSetup } from './common/boot/install';
import { confirmDrivers, loadDrivers } from './common/drivers/install';
import { useFsStore } from './common/fs';
import { enterStage } from './common/machine';
import { useSystemStore } from './common/stores/systemStore';
import { detectDevices } from './common/stores/devicesStore';
import { useDisplayStore } from './common/stores/displayStore';
import { useShellStore } from './common/stores/shellStore';
import { useUsersStore } from './common/stores/usersStore';
import { isRemoteSession } from './common/network/link';
import { currentMachine } from './common/network/machine';
import { powerOf } from './common/network/power';
import { reportStage } from './common/network/session';
import { resetSession } from './common/session';
import { reloadPage } from './common/utils/site';
import { MessengerService } from './components/organisms/NetworkNotices/MessengerService';
import { ScreenMode } from './components/organisms/ScreenMode/ScreenMode';
import { ShutdownNotice } from './components/organisms/NetworkNotices/ShutdownNotice';
import { applyEffects, useEffectsStore } from './common/stores/effectsStore';
import { logEvent } from './common/stores/eventLogStore';
import { onWindowsStarted } from './common/windowsStart';
import { Tower } from './josette/components/Tower';
import { applyColorScheme } from './styles/colorScheme';

export type BootStage =
  | 'bios'
  | 'bios-setup'
  | 'boot'
  | 'dos'
  | 'kolibri'
  | 'setup'
  | 'recovery'
  | 'windows-boot'
  | 'graphical-setup'
  | 'first-run'
  | 'logon'
  | 'windows-splash-screen'
  | 'desktop'
  | 'logoff'
  | 'shutting-down'
  | 'bsod'
  | 'poweroff';

/** Écrans où Windows n'est pas là : on se sert du PC par sa façade. */
const FRONT_STAGES: BootStage[] = ['bios', 'bios-setup', 'boot', 'dos', 'kolibri', 'setup', 'recovery', 'graphical-setup', 'poweroff'];

/** Écrans qui ont leur propre taille : la résolution de Windows ne vaut pas pour eux. */
const OWN_SIZE_STAGES: BootStage[] = [...FRONT_STAGES, 'windows-boot', 'bsod'];

const userName = (userId: string): string => useUsersStore.getState().users.find(({ id }) => id === userId)?.name ?? '';

/** La disquette de Julien : l'émulateur ne se charge que si le PC démarre dessus. */
const Kolibri = lazy(async () => ({ default: (await import('./apps/Shareware/disquette/Kolibri')).Kolibri }));

/** La chambre de Kévin : le temps y passe, et son père finit par entrer. */
const KevinRoom = lazy(async () => ({ default: (await import('./kevin/components/Room')).Room }));
const KevinTower = lazy(async () => ({ default: (await import('./kevin/components/Tower')).Tower }));

/** Votre bureau, quand l'ordinateur est éteint : ses images ne se chargent qu'à ce moment-là. */
const loadDesk = () => import('./components/templates/Desk/Desk');
type DeskScreen = React.FC<{ onPowerOn: () => void; onFail: () => void }>;
const NoDesk: DeskScreen = ({ onFail }) => {
  useEffect(() => onFail(), [onFail]);
  return null;
};
const Desk = lazy<DeskScreen>(() => loadDesk().then((module) => ({ default: module.Desk }), () => ({ default: NoDesk })));

/** Le programme d'une console vit autant qu'elle. */
const ConsoleStage: React.FC<{ create: () => ConsoleProgram; label: string; onExit: () => void }> = ({ create, label, onExit }) => {
  const [program] = useState(create);
  return <TextConsole program={program} label={label} onExit={onExit} />;
};

function App({ initialStage }: { initialStage: BootStage }) {
  const { t } = useTranslation('TextConsole');
  const [bootStage, setBootStage] = useState<BootStage>(initialStage);
  const [bootMenu, setBootMenu] = useState<BootMenu | null>(null);
  const [bootFlags, setBootFlags] = useState<string[]>([]);
  /** Le bouton de la façade, ou un autre système, a coupé le courant : Windows n'a pas son mot à dire. */
  const [isPowerCut, setIsPowerCut] = useState(false);
  /** Un « Reset » pendant les tests du BIOS les recommence. */
  const [resetCount, setResetCount] = useState(0);

  const sessionRequest = useSystemStore((state) => state.sessionRequest);
  const clearSessionRequest = useSystemStore((state) => state.clearSessionRequest);
  const requestShutdown = useSystemStore((state) => state.requestShutdown);
  const bsodProcessName = useSystemStore((state) => state.bsodProcessName);
  const clearBsod = useSystemStore((state) => state.clearBsod);
  const isLocked = useSystemStore((state) => state.isLocked);
  const hasShell = useShellStore((state) => state.isRunning);
  const unlock = useSystemStore((state) => state.unlock);
  const login = useUsersStore((state) => state.login);
  const logout = useUsersStore((state) => state.logout);
  const currentUserId = useUsersStore((state) => state.currentUserId);
  const scheme = useDisplayStore((state) => state.settings.scheme);
  const power = powerOf(bootStage);
  const [isAtKevins] = useState(() => currentMachine() === 'kevin');
  /** On ne recule sa chaise que chez soi ; sans ses images, l'écran éteint d'avant reprend sa place. */
  const [hasDesk, setHasDesk] = useState(() => currentMachine() === 'bureau' && !isRemoteSession());
  const isAtDesk = bootStage === 'poweroff' && hasDesk;
  const loseDesk = useCallback(() => setHasDesk(false), []);

  const effects = useEffectsStore((state) => state.settings);

  useEffect(() => void applyColorScheme(scheme), [scheme]);
  useEffect(() => applyEffects(effects), [effects]);

  // L'autre ordinateur de la maison sait si celui-ci répond, et qui s'en sert.
  useEffect(() => reportStage(power, bootStage), [power, bootStage, currentUserId]);

  // Le ventilateur et le disque suivent la machine, d'un écran à l'autre.
  useEffect(() => enterStage(bootStage), [bootStage, resetCount]);

  // Windows s'arrête : la photo du bureau a le temps d'arriver.
  useEffect(() => {
    if (bootStage !== 'shutting-down' || !hasDesk) return;
    Promise.all([import('./components/templates/Desk/scene'), loadDesk()]).then(([{ preloadDesk }]) => preloadDesk(), loseDesk);
  }, [bootStage, hasDesk, loseDesk]);

  // L'écran est noir entre l'arrêt de Windows et le BIOS : la page se recharge sans que ça se voie.
  useEffect(() => {
    if (bootStage === 'bios' && useSystemStore.getState().needsReload && !isRemoteSession()) void reloadPage();
  }, [bootStage]);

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
    if (isLocked) {
      endSession();
      tried('changer-utilisateur');
    }
    login(userId);
    confirmDrivers();
    logEvent('security', 'success', 'Security', 528, 'logon', { user: userName(userId) });
    setBootStage('windows-splash-screen');
  };

  const restart = useCallback(() => {
    setResetCount((count) => count + 1);
    setBootStage('bios');
  }, []);
  const cutPower = () => {
    setIsPowerCut(true);
    setBootStage('poweroff');
  };
  const powerOn = () => {
    setIsPowerCut(false);
    restart();
  };
  /** Sans `explorer.exe`, plus de menu Démarrer : il reste les boutons du PC, pour qui est assis devant. */
  const isStranded = bootStage === 'desktop' && !hasShell && !isLocked && !isRemoteSession();
  /** Reset ou courant coupé pendant que Windows tourne : la session se perd. */
  const pull = (button: () => void) => () => {
    if (isStranded) endSession();
    button();
  };

  /** Windows est chargé : son logo s'efface devant ce qui l'attend. */
  const enterWindows = useCallback((flags: string[]) => {
    const { root } = useFsStore.getState();
    const missing = missingProcess(root);
    if (missing) {
      useSystemStore.getState().triggerBsod(missing);
      tried('effacer-winlogon');
      return;
    }
    if (pendingSetup(root)) {
      setBootStage('graphical-setup');
      return;
    }
    detectDevices();
    const faultyDriver = loadDrivers(flags);
    if (faultyDriver) {
      useSystemStore.getState().triggerBsod(faultyDriver);
      return;
    }
    onWindowsStarted(flags);
    setBootStage(isFirstRun() ? 'first-run' : 'logon');
  }, []);

  const boot = useCallback((target: BootTarget) => {
    if (target.kind === 'restart') restart();
    else if (target.kind !== 'windows') setBootStage(target.kind);
    // La liste des pilotes, ou `/NOGUIBOOT`, tient lieu de logo.
    else if (target.flags.some((flag) => flag === '/SOS' || flag === '/NOGUIBOOT')) enterWindows(target.flags);
    else {
      setBootFlags(target.flags);
      setBootStage('windows-boot');
    }
  }, [restart, enterWindows]);

  const leaveBios = useCallback((stage: BootStage, menu: BootMenu | null = null) => {
    setBootMenu(menu);
    setBootStage(stage);
  }, []);

  const renderStage = () => {
    switch (bootStage) {
      case 'bios':
        return <Display width={800} height={600}><BiosScreenCanvas key={resetCount} onComplete={leaveBios} /></Display>;
      case 'bios-setup':
        return <Display width={640} height={400}><BiosSetupCanvas onExit={() => setBootStage('bios')} /></Display>;
      case 'boot':
        return <BootLoader menu={bootMenu} onBoot={boot} />;
      case 'dos':
        return <ConsoleStage create={() => new DosShell()} label={t('dos')} onExit={restart} />;
      case 'kolibri':
        return (
          <Suspense fallback={null}>
            <Kolibri onRestart={restart} onPowerOff={cutPower} />
          </Suspense>
        );
      case 'setup':
        return <TextSetup onConsole={() => setBootStage('recovery')} onQuit={restart} />;
      case 'recovery':
        return <ConsoleStage key="recovery" create={() => new RecoveryShell()} label={t('recovery.title')} onExit={restart} />;
      case 'windows-boot':
        return <Display><WindowsXPBootScreenCanvas onComplete={() => enterWindows(bootFlags)} /></Display>;
      case 'graphical-setup':
        return (
          <GraphicalSetup
            mode={pendingSetup(useFsStore.getState().root) ?? 'fresh'}
            onComplete={(mode) => {
              finishSetup(mode);
              restart();
            }}
          />
        );
      case 'first-run':
        return <FirstRun onComplete={() => setBootStage('logon')} />;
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
        if (hasDesk) {
          return (
            <Suspense fallback={null}>
              <Desk onPowerOn={powerOn} onFail={loseDesk} />
            </Suspense>
          );
        }
        return <WindowsXPShutdownScreen isCut={isPowerCut} onPowerOn={powerOn} />;
      default:
        return null;
    }
  };

  return (
    <div style={{ minHeight: 'var(--screen-height)' }}>
      <DisplayProvider>
        <ScreenMode isWindows={!OWN_SIZE_STAGES.includes(bootStage)} isDesktop={bootStage === 'desktop'} />
        {renderStage()}
        {power === 'up' && bootStage !== 'logoff' && <ShutdownNotice />}
        {bootStage === 'desktop' && !isLocked && <MessengerService />}
        {bootStage === 'poweroff' && !hasDesk && <Tower />}
        {isAtKevins && (
          <Suspense fallback={null}>
            {bootStage === 'desktop' && !isLocked && <KevinRoom />}
            {bootStage === 'poweroff' && <KevinTower />}
          </Suspense>
        )}
        {((FRONT_STAGES.includes(bootStage) && !isAtDesk) || isStranded) && (
          <PcFront isOn={bootStage !== 'poweroff'} isWindows={isStranded} onReset={pull(restart)} onPower={bootStage === 'poweroff' ? powerOn : pull(cutPower)} />
        )}
      </DisplayProvider>
    </div>
  );
}

export default App;
