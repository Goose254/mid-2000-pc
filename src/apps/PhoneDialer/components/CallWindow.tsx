import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dialer.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import AudioPicture from '@/assets/phone-dialer/audio.png';
import ConnectedClip from '@/assets/phone-dialer/connected.png';
import ConnectingClip from '@/assets/phone-dialer/connecting.png';
import EndedStrip from '@/assets/phone-dialer/ended.png';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { CALL_SIZE, HEIGHT, KEYS_HEIGHT, WIDTH } from '../callSize';
import { isCallActive, useCallStore } from '../callStore';
import { formatDuration } from '../numbers';
import { saveSpeedDial, useDialerStore } from '../settings';
import { Keypad } from './Keypad';
import { PageButton } from './Page';

/** La fenêtre reste le temps de lire comment l'appel a fini. */
const CLOSING_MS = 3000;

/** Fenêtre de l'appel en cours. */
export const CallWindow: React.FC<{ windowId: string }> = ({ windowId }) => {
  const { t } = useTranslation('PhoneDialer');
  const { call, dial, hangUp } = useCallStore();
  const { settings, change } = useDialerStore();
  const [now, setNow] = useState(Date.now());
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const isActive = isCallActive(call);
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const { callOnTop, callKeys, callCloses } = settings;
  // Fini, l'appel ne reste pas devant les autres fenêtres.
  const isOnTop = callOnTop && isActive;
  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { alwaysOnTop: isOnTop }), [windowId, isOnTop]);
  useEffect(
    () => useWindowsStore.getState().setWindowSize(windowId, { width: CALL_SIZE.width, height: CALL_SIZE.height - (callKeys ? 0 : KEYS_HEIGHT) }),
    [windowId, callKeys]
  );
  useEffect(() => {
    if (isActive || !callCloses) return;
    const timer = setTimeout(() => useWindowsStore.getState().closeWindow(windowId), CLOSING_MS);
    return () => clearTimeout(timer);
  }, [isActive, callCloses, windowId]);

  const isTalking = call?.state === 'connected';
  useEffect(() => {
    if (!isTalking) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [isTalking]);

  if (!call) return null;
  const { state, name, address, kind, connectedAt, message } = call;
  const clip = state === 'connected' ? ConnectedClip : ConnectingClip;

  return (
    <div
      className={styles.call}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      <DialogPage size={[WIDTH, HEIGHT + (callKeys ? KEYS_HEIGHT : 0)]}>
        <At box={[8, 5, 186, 16]} className={styles.callName}>
          {name}
        </At>
        <At box={[8, 23, 186]}>
          <div>{t(`kind.${kind}`)}</div>
          {address !== name && <div>{address}</div>}
          {connectedAt && <div>{t('duration', { time: formatDuration(Math.max(0, (now - connectedAt) / 1000)) })}</div>}
        </At>
        <At box={[200, 5, 88, 72]}>
          <img src={AudioPicture} alt="" />
        </At>
        <At box={[9, 88, 24, 24]}>
          {isActive && state !== 'busy' ? <i className={styles.clip} style={{ backgroundImage: `url("${clip}")` }} /> : <StripIcon strip={EndedStrip} index={1} width={24} height={24} />}
        </At>
        <At box={[45, 84, 246]}>
          <div role="status">
            <div>{t(`state.${state}`)}</div>
            {message && isTalking && <div className={styles.message}>{message}</div>}
          </div>
        </At>
        {isActive ? (
          <PageButton box={[304, 5, 132, 23]} label={t('call.hangUp')} onClick={hangUp} />
        ) : (
          <>
            <PageButton box={[304, 5, 132, 23]} label={t('call.redial')} onClick={() => dial({ name, address, kind })} />
            <PageButton box={[304, 32, 132, 23]} label={t('close')} onClick={close} />
          </>
        )}
        {callKeys && (
          <At box={[8, 131, 220, 21]}>
            <Keypad />
          </At>
        )}
      </DialogPage>
      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          <MenuItem label={t('call.hide')} onClick={close} />
          <MenuItem label={t('call.onTop')} mark={callOnTop && 'check'} onClick={() => change({ callOnTop: !callOnTop })} />
          <MenuItem label={t('call.keys')} mark={callKeys && 'check'} onClick={() => change({ callKeys: !callKeys })} />
          <MenuSeparator />
          <MenuItem label={t('call.keep')} onClick={() => saveSpeedDial({ name, address, kind })} />
        </ContextMenu>
      )}
    </div>
  );
};
