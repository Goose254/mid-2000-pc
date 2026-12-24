import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './magnifier.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { getWorkArea } from '@/common/utils/workArea';
import MagnifierIcon from '@/assets/icons/magnifier.svg';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { LEVELS, lensRect } from '../geometry';
import { MagnifierSettings, useMagnifierSettings } from '../settings';
import { Lens } from './Lens';

/** Taille de la page du CD, et ce que la fenêtre y ajoute : barre de titre et bordures. */
const PAGE: [number, number] = [282, 294];
const FRAME = { width: 6, height: 32 };

type Toggle = { [Key in keyof MagnifierSettings]: MagnifierSettings[Key] extends boolean ? Key : never }[keyof MagnifierSettings];

/** « Paramètres de la Loupe », et la Loupe elle-même tant que la fenêtre est ouverte. */
export const MagnifierMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Magnifier');
  const { settings, change } = useMagnifierSettings();
  const [showsWelcome, setShowsWelcome] = useState(!settings.isWelcomeOff);
  const [isWelcomeOff, setIsWelcomeOff] = useState(false);
  const quit = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => {
    const { updateWindow, setWindowPosition, toggleMinimizeWindow } = useWindowsStore.getState();
    updateWindow(windowId, { title: t('title'), size: { width: PAGE[0] + FRAME.width, height: PAGE[1] + FRAME.height } });
    const current = useMagnifierSettings.getState().settings;
    // La bande du haut ne doit pas cacher la barre de titre.
    const { position } = useWindowsStore.getState().windows.find(({ id }) => id === windowId)!;
    const band = lensRect(current, getWorkArea());
    if (current.isShown && current.dock === 'top') setWindowPosition(windowId, { x: position.x, y: Math.max(position.y, band.height + 20) });
    const { startsMinimized, isWelcomeOff: isQuiet } = current;
    // Réduite, la fenêtre cacherait le message d'accueil : il passe d'abord.
    if (startsMinimized && isQuiet) toggleMinimizeWindow(windowId, true);
  }, [windowId, t]);

  const checkbox = (name: Toggle, x: number, y: number, width: number) => (
    <At box={[x, y, width, 16]}>
      <Checkbox
        label={t(name)}
        checked={settings[name]}
        onChange={({ target }) => {
          change({ [name]: target.checked });
          if (name === 'isInverted') tried('loupe-negative');
        }}
      />
    </At>
  );

  const closeWelcome = () => {
    if (isWelcomeOff) change({ isWelcomeOff: true });
    setShowsWelcome(false);
    if (settings.startsMinimized) useWindowsStore.getState().toggleMinimizeWindow(windowId, true);
  };

  return (
    <div className={styles.settings}>
      <DialogPage size={PAGE}>
        <At box={[10, 16, 150]}>{t('level')}</At>
        <At box={[166, 13, 93, 21]}>
          <Select aria-label={t('level')} value={settings.level} onChange={({ target }) => change({ level: Number(target.value) })}>
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </Select>
        </At>
        <PageGroup box={[10, 41, 258, 96]} label={t('tracking')}>
          {checkbox('followsMouse', 21, 60, 240)}
          {checkbox('followsKeyboard', 21, 84, 240)}
          {checkbox('followsText', 21, 109, 240)}
        </PageGroup>
        <PageGroup box={[10, 141, 258, 96]} label={t('presentation')}>
          {checkbox('isInverted', 21, 161, 240)}
          {checkbox('startsMinimized', 21, 185, 240)}
          {checkbox('isShown', 21, 210, 240)}
        </PageGroup>
        <At box={[60, 258, 75, 23]}>
          <Button onClick={() => openHelp()}>{t('help')}</Button>
        </At>
        <At box={[141, 258, 75, 23]}>
          <Button onClick={quit}>{t('exit')}</Button>
        </At>
      </DialogPage>

      {settings.isShown && <Lens onOptions={() => useWindowsStore.getState().restoreWindow(windowId)} onQuit={quit} />}

      {showsWelcome && (
        <Dialog windowId={windowId} title={t('welcome.title')} onClose={closeWelcome} onEnter={closeWelcome}>
          <div data-page="" className={styles.dialog}>
          <DialogPage size={[375, 179]}>
            <At box={[16, 28, 32, 32]}>
              <img src={MagnifierIcon} alt="" width={32} height={32} />
            </At>
            <At box={[58, 16, 300]}>{t('welcome.notice')}</At>
            <At box={[58, 89, 262]}>{t('welcome.more')}</At>
            <At box={[58, 120, 304]}>
              <PageLink onClick={() => openPath('http://www.microsoft.com/france/accessibilite/')}>{t('welcome.link')}</PageLink>
            </At>
            <At box={[60, 153, 200, 16]}>
              <Checkbox label={t('welcome.off')} checked={isWelcomeOff} onChange={({ target }) => setIsWelcomeOff(target.checked)} />
            </At>
            <At box={[290, 148, 75, 23]}>
              <Button data-autofocus="" onClick={closeWelcome}>
                {t('welcome.ok')}
              </Button>
            </At>
          </DialogPage>
          </div>
        </Dialog>
      )}
    </div>
  );
};
