import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './drives.module.scss';

import { driveAt, driveLabel, mediumIcon } from '@/apps/Explorer/model';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { mediumIn, useFsStore } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { actionsFor, contentOf, runAction, useAutoPlayStore } from '../autoPlay';
import type { DriveLaunchArgs } from '../launchArgs';
import { ActionList } from './ActionList';
import { CONTENT_ICONS } from '@/apps/Drives/contentIcons';

/** Question posée à l'arrivée d'un disque (« Contenu mixte », « CD Musique »...). */
export const AutoPlayWindow: React.FC<SingleWindowProps<DriveLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'autoPlay' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const drive = args?.drive ?? 'D:';
  const medium = useFsStore((state) => mediumIn(state.media, drive));
  const actions = medium ? actionsFor(medium) : [];
  const [chosen, setChosen] = useState(actions[0]);
  const [isAlways, setIsAlways] = useState(false);
  const place = driveAt(`${drive}\\`);
  const title = place ? driveLabel(place) : drive;
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { title }), [windowId, title]);
  useEffect(() => {
    // Le disque est reparti avant la réponse.
    if (!medium) useWindowsStore.getState().closeWindow(windowId);
  }, [medium, windowId]);
  if (!medium) return null;

  const content = contentOf(medium);
  const accept = () => {
    if (isAlways) useAutoPlayStore.getState().change({ [content]: chosen });
    close();
    runAction(medium, chosen);
    if (medium.kind === 'audio') tried('cd-audio-lecture-auto');
  };
  return (
    <DialogPage isDialog size={[340, 335]}>
      <At box={[10, 8, 32, 32]}><img src={mediumIcon(medium)} width={32} height={32} alt="" /></At>
      <At box={[51, 5, 279, 42]}>{t('intro')}</At>
      <At box={[24, 60, 16, 16]}><img src={CONTENT_ICONS[content]} width={16} height={16} alt="" /></At>
      <At box={[51, 62, 279]} className={styles.content}>{t(`content.${content}`)}</At>
      <At box={[48, 115, 282]}>{t('question')}</At>
      <At box={[48, 134, 282, 130]}>
        <ActionList label={t('question')} actions={actions} selected={chosen} onSelect={setChosen} onOpen={accept} />
      </At>
      <At box={[48, 274, 279, 16]}><Checkbox label={t('always')} checked={isAlways} onChange={({ target }) => setIsAlways(target.checked)} /></At>
      <At box={[174, 301, 75, 23]}><Button data-autofocus="" onClick={accept}>{tDialog('ok')}</Button></At>
      <At box={[255, 301, 75, 23]}><Button onClick={close}>{tDialog('cancel')}</Button></At>
    </DialogPage>
  );
};
