import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './remoteDesktop.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import CloseMark from '@/assets/remote-desktop/bar-close.png';
import MinimizeMark from '@/assets/remote-desktop/bar-minimize.png';
import PinOff from '@/assets/remote-desktop/bar-pin-off.png';
import PinOn from '@/assets/remote-desktop/bar-pin-on.png';
import RestoreMark from '@/assets/remote-desktop/bar-restore.png';
import ErrorIcon from '@/assets/remote-desktop/error.png';
import LogonBanner from '@/assets/remote-desktop/logon-banner.png';
import LogonLine from '@/assets/remote-desktop/logon-line.png';
import QuestionIcon from '@/assets/remote-desktop/speed.png';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { TitleBar } from '@/components/molecules/TitleBar/TitleBar';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { REMOTE } from '../hosts';
import type { RdpSettings } from '../rdp';

/** Écran noir avant que l'ordinateur distant envoie son image. */
const FIRST_PICTURE_MS = 900;
/** La barre de connexion se cache après ce temps sans la souris. */
const BAR_VISIBLE_MS = 2500;

interface FrameProps {
  title: string;
  size: [width: number, height: number];
  /** Sans lui, la boîte n'a pas de croix. */
  onClose?: () => void;
  onEnter: () => void;
  onEscape: () => void;
  children: React.ReactNode;
}

/**
 * Boîte posée dans l'image de l'ordinateur distant. `Dialog` se centre sur la
 * fenêtre d'ici : elle passerait derrière le plein écran.
 */
const Frame: React.FC<FrameProps> = ({ title, size, onClose, onEnter, onEscape, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const fields = [...ref.current!.querySelectorAll<HTMLElement>('input, [data-autofocus]')];
    // Le nom déjà rempli, on tape tout de suite le mot de passe.
    (fields.find((field) => field instanceof HTMLInputElement && field.value === '') ?? fields[0])?.focus();
  }, []);
  return (
    <div className={styles.modal}>
      <div
        ref={ref}
        role="dialog"
        aria-label={title}
        className={styles.frame}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Escape') onEscape();
          else if (event.key === 'Enter' && !(event.target as HTMLElement).matches('button')) onEnter();
          else return;
          event.preventDefault();
        }}
      >
        <TitleBar options={{ title, buttons: onClose && { close: { visible: true, enabled: true, action: onClose } } }} />
        <div className={styles.frameBody}>
          <div className={styles.dialog}>
            <DialogPage size={size}>{children}</DialogPage>
          </div>
        </div>
        <div className={styles.frameBottom} />
      </div>
    </div>
  );
};

interface LogonProps {
  username: string;
  password: string;
  onCancel: () => void;
}

/** « Ouverture de session Windows », envoyée par l'ordinateur distant. Il ne connaît personne d'ici. */
const Logon: React.FC<LogonProps> = ({ username, password, onCancel }) => {
  const { t } = useTranslation('RemoteDesktop', { keyPrefix: 'logon' });
  const [name, setName] = useState(username);
  const [typed, setTyped] = useState('');
  const [hasOptions, setHasOptions] = useState(false);
  // Un mot de passe donné dans les options est essayé d'emblée.
  const [error, setError] = useState<'unknown' | 'restricted' | null>(password ? 'unknown' : null);
  const buttonsTop = hasOptions ? 224 : 196;

  const submit = () => {
    // À distance, Windows refuse les comptes sans mot de passe.
    setError(typed === '' ? 'restricted' : 'unknown');
    setTyped('');
  };

  if (error) {
    const dismiss = () => setError(null);
    return (
      // La clé en fait une autre boîte : chacune prend le clavier en s'ouvrant.
      <Frame key="message" title={t('message')} size={[380, 108]} onClose={dismiss} onEnter={dismiss} onEscape={dismiss}>
        <At box={[11, 11, 32, 32]}>
          <img src={ErrorIcon} alt="" />
        </At>
        <At box={[60, 14, 310]}>{t(error)}</At>
        <At box={[152, 74, 75, 23]}>
          <Button data-autofocus="" onClick={dismiss}>
            OK
          </Button>
        </At>
      </Frame>
    );
  }
  return (
    <Frame key="logon" title={t('title')} size={[413, buttonsTop + 34]} onEnter={submit} onEscape={onCancel}>
      <At box={[0, 0, 413, 72]}>
        <img src={LogonBanner} alt="" />
      </At>
      <At box={[0, 72, 413, 5]}>
        <img src={LogonLine} alt="" />
      </At>
      <At box={[9, 104, 90]}>{t('user')}</At>
      <At box={[102, 101, 243, 20]}>
        <Input aria-label={t('user')} value={name} onChange={({ target }) => setName(target.value)} />
      </At>
      <At box={[9, 131, 90]}>{t('password')}</At>
      <At box={[102, 128, 243, 20]}>
        <Input type="password" autoComplete="off" aria-label={t('password')} value={typed} onChange={({ target }) => setTyped(target.value)} />
      </At>
      {hasOptions && (
        <>
          <At box={[9, 159, 90]}>{t('domain')}</At>
          <At box={[102, 156, 243, 21]}>
            <Select aria-label={t('domain')}>
              <option>{t('thisComputer', { name: REMOTE.name })}</option>
            </Select>
          </At>
        </>
      )}
      <At box={[162, buttonsTop, 75, 23]}>
        <Button onClick={submit}>OK</Button>
      </At>
      <At box={[243, buttonsTop, 75, 23]}>
        <Button onClick={onCancel}>{t('cancel')}</Button>
      </At>
      <At box={[324, buttonsTop, 75, 23]}>
        <Button onClick={() => setHasOptions(!hasOptions)}>{t(hasOptions ? 'lessOptions' : 'moreOptions')}</Button>
      </At>
    </Frame>
  );
};

interface BarProps {
  address: string;
  onMinimize: () => void;
  onRestore: () => void;
  onClose: () => void;
}

/** Barre de connexion du plein écran. Sa couleur est celle des info-bulles, comme dans `mstscax.dll`. */
const ConnectionBar: React.FC<BarProps> = ({ address, onMinimize, onRestore, onClose }) => {
  const { t } = useTranslation('RemoteDesktop', { keyPrefix: 'session' });
  const [isPinned, setIsPinned] = useState(true);
  const [isShown, setIsShown] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isPinned || isHovered || !isShown) return;
    const timer = setTimeout(() => setIsShown(false), BAR_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [isPinned, isHovered, isShown]);

  const button = (label: string, image: string, onClick: () => void) => (
    <button type="button" tabIndex={-1} title={label} aria-label={label} onClick={onClick}>
      <img src={image} alt="" />
    </button>
  );
  return (
    <div
      className={styles.barZone}
      data-hidden={isPinned || isShown ? undefined : ''}
      onPointerEnter={() => {
        setIsHovered(true);
        setIsShown(true);
      }}
      onPointerLeave={() => setIsHovered(false)}
    >
      <div className={styles.bar} role="toolbar" aria-label={t('bar')}>
        <div>
          {button(t(isPinned ? 'unpin' : 'pin'), isPinned ? PinOn : PinOff, () => setIsPinned(!isPinned))}
          <span>{address}</span>
          {button(t('minimize'), MinimizeMark, onMinimize)}
          {button(t('restore'), RestoreMark, onRestore)}
          {button(t('close'), CloseMark, onClose)}
        </div>
      </div>
    </div>
  );
};

interface SessionProps {
  windowId: string;
  address: string;
  settings: RdpSettings;
  password: string;
  /** L'utilisateur se déconnecte. */
  onQuit: () => void;
  /** L'ordinateur distant met fin à la connexion. */
  onEnd: () => void;
}

/** Image de l'ordinateur distant : dans sa fenêtre, ou en plein écran sous la barre de connexion. */
export const Session: React.FC<SessionProps> = ({ windowId, address, settings, password, onQuit, onEnd }) => {
  const { t } = useTranslation('RemoteDesktop');
  const [isFull, setIsFull] = useState(settings.size === null);
  const [hasPicture, setHasPicture] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  /** Suite à donner une fois déconnecté : l'arrêt de Windows attend la réponse. */
  const proceedRef = useRef<(() => void) | null>(null);
  const isHidden = useWindowsStore((state) => {
    const own = state.windows.find(({ id }) => id === windowId);
    return !own || own.isMinimized || own.animationState === 'minimizing' || own.animationState === 'restoring';
  });

  useEffect(() => {
    const timer = setTimeout(() => setHasPicture(true), FIRST_PICTURE_MS);
    return () => clearTimeout(timer);
  }, []);

  // Fermer la fenêtre, c'est se déconnecter ; l'agrandir, c'est passer en plein écran.
  useEffect(() => {
    const { updateWindow } = useWindowsStore.getState();
    const { buttons } = useWindowsStore.getState().windows.find(({ id }) => id === windowId)!;
    updateWindow(windowId, {
      beforeClose: (proceed) => {
        proceedRef.current = proceed;
        setIsLeaving(true);
        return false;
      },
      buttons: { ...buttons, maximize: { visible: true, enabled: true, action: () => setIsFull(true) } },
    });
    return () => useWindowsStore.getState().updateWindow(windowId, { beforeClose: undefined });
  }, [windowId]);

  const ask = () => setIsLeaving(true);
  const stay = () => {
    proceedRef.current = null;
    setIsLeaving(false);
  };
  const leave = () => {
    const proceed = proceedRef.current;
    if (proceed) proceed();
    else onQuit();
  };
  const desktop = (
    <div className={styles.desktop} data-ready={hasPicture ? '' : undefined} style={!isFull && settings.size ? { minWidth: settings.size.width, minHeight: settings.size.height } : undefined}>
      {hasPicture && !isLeaving && <Logon username={settings.username} password={password} onCancel={onEnd} />}
      {isLeaving && (
        <Frame title={t('leave.title')} size={[369, 120]} onClose={stay} onEnter={leave} onEscape={stay}>
          <At box={[10, 11, 32, 32]}>
            <img src={QuestionIcon} alt="" />
          </At>
          <At box={[60, 11, 298]}>{t('leave.text')}</At>
          <At box={[105, 86, 75, 23]}>
            <Button data-autofocus="" onClick={leave}>
              OK
            </Button>
          </At>
          <At box={[186, 86, 75, 23]}>
            <Button onClick={stay}>{t('cancel')}</Button>
          </At>
        </Frame>
      )}
    </div>
  );

  if (!isFull) return <div className={styles.view}>{desktop}</div>;
  return createPortal(
    <div data-popup="" className={styles.fullScreen} hidden={isHidden} onContextMenu={(event) => event.preventDefault()}>
      {desktop}
      {settings.hasBar && (
        <ConnectionBar
          address={address}
          onMinimize={() => useWindowsStore.getState().toggleMinimizeWindow(windowId, true)}
          onRestore={() => setIsFull(false)}
          onClose={ask}
        />
      )}
    </div>,
    document.getElementById('root') ?? document.body
  );
};
