import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './remoteDesktop.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { FIXED_WINDOW, SingleWindowProps } from '@/apps/singleWindowApp';
import { getBaseName, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useComputerStore } from '@/common/stores/computerStore';
import { isOnline } from '@/common/stores/networkStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import BannerLine from '@/assets/remote-desktop/banner-line.png';
import Banner from '@/assets/remote-desktop/banner.png';
import ErrorIcon from '@/assets/remote-desktop/error.png';
import ProgramIcon from '@/assets/remote-desktop/program.png';
import WarningIcon from '@/assets/remote-desktop/warning.png';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { addressError, connect, hostOf, Outcome } from '../hosts';
import { formatRdp, parseRdp, RdpSettings } from '../rdp';
import { useRemoteStore, withRecent } from '../settings';
import { BrowseDialog } from './BrowseDialog';
import { AddressField, Options } from './Options';
import { Session } from './Session';

/** Ce que la fenêtre ajoute à son contenu, fixe puis redimensionnable. */
const FIXED_FRAME = { width: 6, height: 32 };
const SESSION_FRAME = { width: 8, height: 34 };
const BUTTONS = { minimize: { visible: true, enabled: true }, close: { visible: true, enabled: true } };
const WIDTH = 405;
const HEIGHTS = { reduced: 180, full: 437 };
/** Temps que met un ordinateur à répondre, ou à ne pas répondre. */
const DELAYS: Record<Outcome, number> = { connected: 1800, self: 900, refused: 2500, missing: 4000 };

type Open =
  | { kind: 'open' | 'save' | 'browse' | 'warning' | 'connecting' }
  | { kind: 'ended'; message: string }
  | { kind: 'message'; message: string };

/** « Connexion Bureau à distance » : la boîte de connexion, puis l'ordinateur distant dans la même fenêtre. */
export const RemoteDesktopMainWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('RemoteDesktop');
  const { settings: stored, change: store } = useRemoteStore();
  const localName = useComputerStore((state) => state.name);
  const userName = useCurrentUser()?.name ?? '';
  const [settings, setSettings] = useState<RdpSettings>(() => ({ ...stored.last, username: stored.last.username || userName }));
  const [password, setPassword] = useState('');
  const [hasOptions, setHasOptions] = useState(stored.hasOptions);
  const [open, setOpen] = useState<Open | null>(null);
  const [isTrusted, setIsTrusted] = useState(false);
  const [inSession, setInSession] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const change = (changes: Partial<RdpSettings>) => setSettings((previous) => ({ ...previous, ...changes }));
  const address = settings.address.trim();
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const dismiss = () => setOpen(null);

  const readFile = useRef((path: string) => {
    try {
      const next = parseRdp(useFsStore.getState().readFile(path));
      if (next) setSettings(next);
      else setOpen({ kind: 'message', message: t('badFile', { name: getBaseName(path) }) });
    } catch (error) {
      setOpen({ kind: 'message', message: fsErrorMessage(error) });
    }
  }).current;
  useEffect(() => {
    if (args?.path) readFile(args.path);
  }, [args, readFile]);

  // Taille, titre et boutons : ceux de la boîte, ou de l'ordinateur distant.
  useLayoutEffect(() => {
    const { updateWindow, setWindowPosition, windows } = useWindowsStore.getState();
    const { position } = windows.find(({ id }) => id === windowId)!;
    if (inSession) {
      const area = getWorkArea();
      const wanted = settings.size ?? { width: 800, height: 600 };
      const size = { width: Math.min(area.width, wanted.width + SESSION_FRAME.width), height: Math.min(area.height, wanted.height + SESSION_FRAME.height) };
      updateWindow(windowId, { title: t('session.title', { name: address }), fixedSize: false, buttons: { ...BUTTONS, maximize: BUTTONS.minimize }, size });
      setWindowPosition(windowId, { x: Math.round((area.width - size.width) / 2), y: Math.round((area.height - size.height) / 2) });
    } else {
      updateWindow(windowId, {
        title: t('title'),
        fixedSize: true,
        isMaximized: false,
        buttons: { ...BUTTONS, ...FIXED_WINDOW.buttons },
        size: { width: WIDTH + FIXED_FRAME.width, height: HEIGHTS[hasOptions ? 'full' : 'reduced'] + FIXED_FRAME.height },
      });
      // La boîte agrandie reste entière à l'écran.
      const lowest = getWorkArea().height - HEIGHTS[hasOptions ? 'full' : 'reduced'] - FIXED_FRAME.height;
      if (position.y > lowest) setWindowPosition(windowId, { x: position.x, y: Math.max(0, lowest) });
    }
    // Le nom et la taille choisis ne changent pas pendant la session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowId, inSession, hasOptions, t]);

  // Le nom de l'ordinateur reçoit le clavier, à l'ouverture comme au retour d'une session.
  useEffect(() => {
    if (!inSession) formRef.current?.querySelector('input')?.focus();
  }, [inSession]);

  const start = () => {
    const error = addressError(address);
    if (error) {
      setOpen({ kind: 'message', message: t(error) });
      return;
    }
    const isRisky = settings.drives || settings.ports;
    if (isRisky && !stored.trusted.includes(hostOf(address).toLowerCase())) {
      setIsTrusted(false);
      setOpen({ kind: 'warning' });
    } else setOpen({ kind: 'connecting' });
  };

  const isConnecting = open?.kind === 'connecting';
  useEffect(() => {
    if (!isConnecting) return;
    store({ last: { ...settings, address }, recents: withRecent(useRemoteStore.getState().settings.recents, address) });
    const outcome = connect(address, localName, isOnline());
    const timer = setTimeout(() => {
      if (outcome === 'connected') {
        setOpen(null);
        setInSession(true);
      } else setOpen({ kind: 'ended', message: t(outcome) });
    }, DELAYS[outcome]);
    return () => clearTimeout(timer);
    // La connexion part avec les réglages du moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnecting]);

  const acceptWarning = () => {
    if (isTrusted) store({ trusted: [...stored.trusted, hostOf(address).toLowerCase()] });
    setOpen({ kind: 'connecting' });
  };

  const save = (path: string) => {
    try {
      useFsStore.getState().writeFile(path, formatRdp(settings));
      dismiss();
    } catch (error) {
      setOpen({ kind: 'message', message: fsErrorMessage(error) });
    }
  };

  if (inSession) {
    return (
      <Session
        windowId={windowId}
        address={address}
        settings={settings}
        password={password}
        onQuit={close}
        onEnd={() => {
          setInSession(false);
          setOpen({ kind: 'ended', message: t('endedByRemote') });
        }}
      />
    );
  }

  const field = <AddressField value={settings.address} recents={stored.recents} onChange={(value) => change({ address: value })} onBrowse={() => setOpen({ kind: 'browse' })} />;
  const buttonsTop = hasOptions ? 408 : 151;

  return (
    <div
      ref={formRef}
      className={styles.connection}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return;
        if (event.key === 'Escape') close();
        else if (event.key === 'Enter' && !(event.target as HTMLElement).matches('button')) start();
        else return;
        event.preventDefault();
      }}
    >
      <DialogPage size={[WIDTH, HEIGHTS[hasOptions ? 'full' : 'reduced']]}>
        <At box={[0, 0, 405, 67]} className={styles.banner}>
          <img src={Banner} alt="" />
          <span>{t('banner')}</span>
          <strong>{t('connection')}</strong>
        </At>
        <At box={[0, 67, 405, 3]}>
          <img src={BannerLine} alt="" />
        </At>
        {hasOptions ? (
          <At box={[6, 76, 392, 322]}>
            <Options
              settings={settings}
              password={password}
              addressField={field}
              onChange={change}
              onPassword={setPassword}
              onSave={() => setOpen({ kind: 'save' })}
              onOpen={() => setOpen({ kind: 'open' })}
            />
          </At>
        ) : (
          <>
            <At box={[10, 86, 70]}>{t('computer')}</At>
            <At box={[82, 81, 237, 22]}>{field}</At>
          </>
        )}
        <At box={[82, buttonsTop, 75, 23]}>
          <Button onClick={start}>{t('connect')}</Button>
        </At>
        <At box={[162, buttonsTop, 75, 23]}>
          <Button onClick={close}>{t('cancel')}</Button>
        </At>
        <At box={[242, buttonsTop, 75, 23]}>
          <Button onClick={() => openHelp()}>{t('help')}</Button>
        </At>
        <At box={[322, buttonsTop, 75, 23]}>
          <Button
            aria-expanded={hasOptions}
            onClick={() => {
              store({ hasOptions: !hasOptions });
              setHasOptions(!hasOptions);
            }}
          >
            {t(hasOptions ? 'lessOptions' : 'moreOptions')}
          </Button>
        </At>
      </DialogPage>

      {open?.kind === 'browse' && (
        <BrowseDialog
          windowId={windowId}
          onSelect={(name) => {
            change({ address: name });
            dismiss();
          }}
          onClose={dismiss}
        />
      )}
      {(open?.kind === 'open' || open?.kind === 'save') && (
        <FileDialog
          windowId={windowId}
          mode={open.kind}
          initialName={open.kind === 'save' ? `${hostOf(address) || 'Default'}.rdp` : ''}
          filters={[{ label: t('fileType'), extensions: ['rdp'] }]}
          onSelect={(path) => {
            if (open.kind === 'save') save(path);
            else {
              dismiss();
              readFile(path);
            }
          }}
          onClose={dismiss}
        />
      )}
      {open?.kind === 'message' && <MessageBox windowId={windowId} title={t('title')} icon="error" message={open.message} confirmLabel="OK" onConfirm={dismiss} />}
      {open?.kind === 'warning' && (
        <Dialog windowId={windowId} title={t('warning.title')} onClose={dismiss} onEnter={acceptWarning}>
          <div data-page="" className={styles.dialog}>
            <DialogPage size={[396, 216]}>
              <At box={[10, 11, 32, 32]}>
                <img src={WarningIcon} alt="" />
              </At>
              <At box={[56, 15, 334]}>{t('warning.text')}</At>
              <At box={[56, 62, 309]}>
                {settings.drives && <div>{t('warning.drives')}</div>}
                {settings.ports && <div>{t('warning.ports')}</div>}
              </At>
              <At box={[56, 107, 326]}>{t('warning.trust')}</At>
              <At box={[57, 143, 333, 32]}>
                <Checkbox label={t('warning.never')} checked={isTrusted} onChange={({ target }) => setIsTrusted(target.checked)} />
              </At>
              <At box={[236, 187, 75, 23]}>
                <Button data-autofocus="" onClick={acceptWarning}>
                  OK
                </Button>
              </At>
              <At box={[315, 187, 75, 23]}>
                <Button onClick={dismiss}>{t('cancel')}</Button>
              </At>
            </DialogPage>
          </div>
        </Dialog>
      )}
      {isConnecting && (
        <Dialog windowId={windowId} title={t('connecting.title')} onClose={dismiss}>
          <div data-page="" className={styles.dialog}>
            <DialogPage size={[280, 89]}>
              <At box={[10, 13, 32, 32]}>
                <img src={ProgramIcon} alt="" />
              </At>
              <At box={[56, 13, 212]} className={styles.wrap}>
                {t('connecting.text', { name: address })}
              </At>
              <At box={[108, 55, 75, 23]}>
                <Button onClick={dismiss}>{t('cancel')}</Button>
              </At>
            </DialogPage>
          </div>
        </Dialog>
      )}
      {open?.kind === 'ended' && (
        <Dialog windowId={windowId} title={t('ended')} onClose={dismiss} onEnter={dismiss}>
          <div data-page="" className={styles.dialog}>
            <DialogPage size={[393, 190]}>
              <At box={[10, 11, 32, 32]}>
                <img src={ErrorIcon} alt="" />
              </At>
              <At box={[60, 11, 314]} className={styles.wrap}>
                {open.message}
              </At>
              <At box={[232, 161, 75, 23]}>
                <Button data-autofocus="" onClick={dismiss}>
                  {t('close')}
                </Button>
              </At>
              <At box={[314, 161, 75, 23]}>
                <Button onClick={() => openHelp()}>{t('help')}</Button>
              </At>
            </DialogPage>
          </div>
        </Dialog>
      )}
    </div>
  );
};
