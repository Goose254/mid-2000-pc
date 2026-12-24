import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import BarPicture from '@/assets/icons/information-bar.png';
import AllowedIcon from '@/assets/icons/popups-allowed-32.png';
import BlockedIcon from '@/assets/icons/popups-blocked-16.png';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { Popups } from '../usePopups';
import { useWebOptions } from '../webOptions';
import { PopupSettings } from './PopupSettings';

/** La barre jaune au-dessus de la page : un clic n'importe où ouvre son menu. */
export const InformationBar: React.FC<{ popups: Popups }> = ({ popups: { notice, isBarOpen, setMenu, closeBar } }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup' });
  if (!notice || !isBarOpen) return null;
  const open = (event: React.MouseEvent) => {
    event.preventDefault();
    const { top, height } = event.currentTarget.getBoundingClientRect();
    // Au clavier, le menu s'ouvre au début de la barre.
    setMenu({ x: event.clientX || event.currentTarget.getBoundingClientRect().left, y: event.clientY || top + height, from: 'bar' });
  };
  return (
    <div className={styles.informationBar}>
      <button type="button" onClick={open} onContextMenu={open}>
        <img src={BlockedIcon} alt="" />
        <span role="alert">{t(notice === 'blocked' ? 'blocked' : 'temporary')}</span>
      </button>
      <button type="button" aria-label={t('closeBar')} title={t('closeBar')} onClick={closeBar} />
    </div>
  );
};

/** Troisième case de la barre d'état : une fenêtre vient d'être bloquée. */
export const BlockedPane: React.FC<{ popups: Popups }> = ({ popups: { notice, setMenu } }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup' });
  return (
    <StatusBarItem className={styles.pane}>
      {notice === 'blocked' && (
        <button type="button" className={styles.blockedIcon} title={t('iconNote')} onClick={({ clientX, clientY }) => setMenu({ x: clientX, y: clientY, from: 'icon' })}>
          <img src={BlockedIcon} alt={t('iconMenu')} />
        </button>
      )}
    </StatusBarItem>
  );
};

/** Réglages du bloqueur, dans ses menus et dans celui des Outils. */
const useToggle = () => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup' });
  const { settings, change } = useWebOptions();
  return {
    t,
    settings,
    change,
    toggle: <MenuItem label={t(settings.blocksPopups ? 'turnOff' : 'turnOn')} onClick={() => change({ blocksPopups: !settings.blocksPopups })} />,
  };
};

/** « Bloqueur de fenêtre publicitaire intempestive » du menu Outils. */
export const BlockerItem: React.FC<{ onSettings: () => void }> = ({ onSettings }) => {
  const { t, settings, toggle } = useToggle();
  return (
    <MenuItem label={t('menu')}>
      <FloatingMenu>
        {toggle}
        <MenuSeparator />
        <MenuItem label={t('menuSettings')} disabled={!settings.blocksPopups} onClick={onSettings} />
      </FloatingMenu>
    </MenuItem>
  );
};

const SettingsItem: React.FC<{ label: string; onSettings: () => void }> = ({ label, onSettings }) => {
  const { t, settings, change, toggle } = useToggle();
  return (
    <MenuItem label={label}>
      <FloatingMenu>
        {toggle}
        <MenuItem label={t('showBar')} mark={settings.showsPopupBar && 'check'} onClick={() => change({ showsPopupBar: !settings.showsPopupBar })} />
        <MenuItem label={t('moreSettings')} disabled={!settings.blocksPopups} onClick={onSettings} />
      </FloatingMenu>
    </MenuItem>
  );
};

/** Menu de la barre d'informations, ou de l'icône de la barre d'état. */
export const BlockerMenu: React.FC<{ popups: Popups }> = ({ popups: { menu, notice, setMenu, setDialog, allowOnce, blockSite } }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup' });
  if (!menu) return null;
  const isBar = menu.from === 'bar';
  return (
    <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
      {isBar && notice === 'blocked' && <MenuItem label={t('allowOnce')} onClick={allowOnce} />}
      {isBar && <MenuItem label={t('allowSite')} onClick={() => setDialog('allow')} />}
      {isBar && notice === 'allowed' && <MenuItem label={t('blockSite')} onClick={blockSite} />}
      <SettingsItem label={t(isBar ? 'settings' : 'iconMenu')} onSettings={() => setDialog('settings')} />
      <MenuSeparator />
      <MenuItem label={t('help')} onClick={() => openHelp('internet')} />
    </ContextMenu>
  );
};

/** « Avez-vous remarqué la barre d'informations ? », la première fois. */
const Noticed: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup.noticed' });
  const { t: tCommon } = useTranslation();
  const [isLast, setIsLast] = useState(true);
  const close = () => {
    if (isLast) useWebOptions.getState().change({ knowsPopupBar: true });
    onClose();
  };
  return (
    <Dialog windowId={windowId} title={t('title')} onClose={close} onEnter={close}>
      <DialogPage isDialog size={[405, 179]}>
        <At box={[30, 24, 50, 50]}>
          <img src={BarPicture} alt="" />
        </At>
        <At box={[102, 11, 292]}>
          <strong>{t('question')}</strong>
        </At>
        <At box={[102, 36, 292]}>{t('text')}</At>
        <At box={[102, 114, 292, 16]}>
          <Checkbox label={t('dismiss')} checked={isLast} onChange={({ target }) => setIsLast(target.checked)} />
        </At>
        <At box={[10, 151, 290]}>
          <PageLink onClick={() => openHelp('internet')}>{t('help')}</PageLink>
        </At>
        <At box={[315, 145, 75, 23]}>
          <Button data-autofocus onClick={close}>
            {tCommon('dialog.ok')}
          </Button>
        </At>
      </DialogPage>
    </Dialog>
  );
};

/** « Voulez-vous autoriser les fenêtres publicitaires intempestives de ce site ? » */
const AllowSite: React.FC<{ windowId: string; popups: Popups }> = ({ windowId, popups: { site, allowSite, setDialog } }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup' });
  const { t: tCommon } = useTranslation();
  const close = () => setDialog(null);
  const accept = () => {
    allowSite();
    close();
  };
  return (
    <Dialog windowId={windowId} title={t('askTitle')} onClose={close} onEnter={accept}>
      <DialogPage isDialog size={[544, 107]}>
        <At box={[15, 16, 32, 32]}>
          <img src={AllowedIcon} alt="" />
        </At>
        <At box={[60, 16, 472]}>{t('ask', { site, interpolation: { escapeValue: false } })}</At>
        <At box={[194, 76, 75, 23]}>
          <Button data-autofocus onClick={accept}>
            {tCommon('dialog.yes')}
          </Button>
        </At>
        <At box={[276, 76, 75, 23]}>
          <Button onClick={close}>{tCommon('dialog.no')}</Button>
        </At>
      </DialogPage>
    </Dialog>
  );
};

export const BlockerDialogs: React.FC<{ windowId: string; popups: Popups }> = ({ windowId, popups }) => {
  const { settings, change } = useWebOptions();
  const [isNoticed, setIsNoticed] = useState(false);
  // Elle attend que la fenêtre soit devant : ailleurs, elle prendrait le clavier à ce qu'on fait.
  const isActive = useWindowsStore(({ windows }) => windows.some(({ id, isActive }) => id === windowId && isActive));
  const asks = popups.notice === 'blocked' && popups.isBarOpen && !settings.knowsPopupBar && !isNoticed && popups.dialog === null;
  return (
    <>
      {asks && isActive && <Noticed windowId={windowId} onClose={() => setIsNoticed(true)} />}
      {popups.dialog === 'allow' && <AllowSite windowId={windowId} popups={popups} />}
      {popups.dialog === 'settings' && <PopupSettings windowId={windowId} options={settings} onChange={change} onClose={() => popups.setDialog(null)} />}
    </>
  );
};
