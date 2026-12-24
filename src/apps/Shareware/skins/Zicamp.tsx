import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zicamp.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { fileKind } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { useFileDrop } from '@/common/utils/useFileDrop';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { LOOK_IDS, LOOK_SIZES, LookId, LookProps, soundFilters } from './look';
import { Car } from './looks/Car';
import { Grey } from './looks/Grey';
import { Minitel } from './looks/Minitel';
import { Tape } from './looks/Tape';
import { Washer } from './looks/Washer';
import { addFiles, captionOf, changeZicamp, choosePreset, duration, pause, play, position, say, seek, step, stop, useZicamp, useZicampSetting, zicampSetting } from './player';
import { PRESET_IDS } from './rooms';
import { zoomOf } from './size';

const LOOKS: Record<LookId, React.FC<LookProps>> = { grey: Grey, car: Car, tape: Tape, minitel: Minitel, washer: Washer };
/** Une lettre du titre passe à chaque pas, dans la barre des tâches. */
const TITLE_MS = 260;
const TITLE_ROOM = 60;

interface ZicampProps {
  windowId: string;
  /** Les autres fenêtres, dont les touches valent aussi. */
  sideIds: string[];
  onToggleSide: (side: 'list' | 'equalizer') => void;
  /** L'habillage vient de changer, et la taille du lecteur avec lui. */
  onWear: (look: LookId) => void;
  onQuit: () => void;
}

/** La fenêtre du lecteur : l'habillage choisi, le menu et les touches. */
export const Zicamp: React.FC<ZicampProps> = ({ windowId, sideIds, onToggleSide, onWear, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const setting = useZicampSetting((all) => all);
  const { look } = setting;
  const title = useZicamp(({ tracks, index, status }) => (status === 'playing' ? `${index + 1}. ${captionOf(tracks[index])} - Zicamp` : 'Zicamp'));
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [dialog, setDialog] = useState<'open' | 'about' | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  useFileDrop(hostRef, (paths) => {
    const sounds = paths.filter((path) => fileKind(path) === 'audio');
    if (sounds.length > 0) play(addFiles(sounds));
  });

  // Le titre défile dans la barre des tâches, comme dans tous les bons lecteurs.
  useEffect(() => {
    const { updateWindow } = useWindowsStore.getState();
    updateWindow(windowId, { title });
    if (title === 'Zicamp') return;
    const loop = `${title} *** `;
    let from = 0;
    const timer = setInterval(() => {
      from = (from + 1) % loop.length;
      updateWindow(windowId, { title: (loop + loop).slice(from, from + Math.min(loop.length, TITLE_ROOM)) });
    }, TITLE_MS);
    return () => clearInterval(timer);
  }, [windowId, title]);

  // Les touches d'époque, d'après leur place sur le clavier : W X C V B, ou Z X C V B.
  const isBusy = menu !== null || dialog !== null;
  useEffect(() => {
    const shift = (volume: number) => {
      changeZicamp({ volume: Math.min(1, Math.max(0, volume)) });
      say(t('volumeNow', { percent: Math.round(zicampSetting().volume * 100) }));
    };
    const keys: Record<string, () => void> = {
      KeyZ: () => step(-1),
      KeyX: () => play(),
      KeyC: () => (useZicamp.getState().status === 'paused' ? play() : pause()),
      KeyV: () => stop(),
      KeyB: () => step(1),
      KeyL: () => setDialog('open'),
      KeyS: () => changeZicamp({ isShuffled: !zicampSetting().isShuffled }),
      KeyR: () => changeZicamp({ isRepeated: !zicampSetting().isRepeated }),
      ArrowLeft: () => seek(position() - 5),
      ArrowRight: () => seek(Math.min(duration() - 0.5, position() + 5)),
      ArrowUp: () => shift(zicampSetting().volume + 0.05),
      ArrowDown: () => shift(zicampSetting().volume - 0.05),
    };
    const press = (event: KeyboardEvent) => {
      const active = useWindowsStore.getState().windows.find((window) => window.isActive)?.id;
      if (isBusy || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || !active || ![windowId, ...sideIds].includes(active)) return;
      // Le Minitel a son propre clavier, et un curseur garde ses flèches.
      if (look === 'minitel' && active === windowId && !event.code.startsWith('Arrow')) return;
      if (event.code.startsWith('Arrow') && (event.target as Element).closest('input, [role=listbox], [role=slider]')) return;
      const action = keys[event.code];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [windowId, sideIds, look, isBusy, t]);

  const wear = (next: LookId) => {
    const worn = [...new Set([...setting.worn, look, next])];
    changeZicamp({ look: next, worn });
    if (worn.length === LOOK_IDS.length) tried('skins-habillages');
    onWear(next);
  };

  const Look = LOOKS[look];
  const { width, height } = LOOK_SIZES[look];
  return (
    <div ref={hostRef} className={styles.host} data-drop-files="">
      <div style={{ zoom: zoomOf(look), width, height }}>
        <Look
          windowId={windowId}
          isBusy={isBusy}
          onMenu={(event) => {
            event.preventDefault();
            setMenu({ x: event.clientX, y: event.clientY });
          }}
          onOpen={() => setDialog('open')}
          onToggleSide={onToggleSide}
          onMinimize={() => useWindowsStore.getState().toggleMinimizeWindow(windowId)}
          onClose={onQuit}
        />
      </div>
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <MenuItem label={t('looksMenu')} primary>
            <FloatingMenu>{LOOK_IDS.map((id) => <MenuItem key={id} label={t(`looks.${id}`)} mark={id === look && 'bullet'} onClick={() => wear(id)} />)}</FloatingMenu>
          </MenuItem>
          <MenuItem label={t('presetsMenu')}>
            <FloatingMenu>{PRESET_IDS.map((id) => <MenuItem key={id} label={t(`presets.${id}`)} mark={id === setting.preset && 'bullet'} onClick={() => choosePreset(id)} />)}</FloatingMenu>
          </MenuItem>
          <MenuSeparator />
          <MenuItem label={t('list')} mark={setting.showsList && 'check'} onClick={() => onToggleSide('list')} />
          <MenuItem label={t('equalizer')} mark={setting.showsEqualizer && 'check'} onClick={() => onToggleSide('equalizer')} />
          <MenuItem label={t('shuffle')} info="S" mark={setting.isShuffled && 'check'} onClick={() => changeZicamp({ isShuffled: !setting.isShuffled })} />
          <MenuItem label={t('repeat')} info="R" mark={setting.isRepeated && 'check'} onClick={() => changeZicamp({ isRepeated: !setting.isRepeated })} />
          <MenuSeparator />
          <MenuItem label={t('openFile')} info="L" onClick={() => setDialog('open')} />
          <MenuItem label={t('about')} onClick={() => setDialog('about')} />
          <MenuItem label={t('quit')} onClick={onQuit} />
        </ContextMenu>
      )}
      {dialog === 'open' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          initialDirectory={SPECIAL_PATHS.myMusic}
          filters={soundFilters(t)}
          onSelect={(path) => {
            setDialog(null);
            play(addFiles([path]));
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && <MessageBox windowId={windowId} title={t('about')} icon="info" message={t('aboutText')} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} onCancel={() => setDialog(null)} />}
    </div>
  );
};
