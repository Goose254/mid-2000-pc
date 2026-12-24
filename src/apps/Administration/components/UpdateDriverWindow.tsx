import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FolderPicker } from '@/components/organisms/FolderPicker/FolderPicker';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import HeaderIcon from '@/assets/icons/device-manager.svg';
import SearchStrip from '@/assets/console/searching.png';
import CoverPicture from '@/assets/console/wizard-hardware.png';
import { CLASS_ICONS } from '../devices/deviceIcons';
import { findDevice } from '../devices/deviceTree';
import type { UpdateDriverLaunchArgs } from '../devices/launchArgs';
import { useDeviceTexts } from '../devices/useDeviceTexts';

const SEARCH_MS = 4200;

const Searching: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  useEffect(() => {
    playDriveNoise('disc');
    const timer = window.setTimeout(onDone, SEARCH_MS);
    return () => window.clearTimeout(timer);
    // Une seule recherche par page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className={styles.searching}><i style={{ backgroundImage: `url("${SearchStrip}")` }} /></div>;
};

/** Assistant Mise à jour du matériel (`newdev.dll`) : il ne trouve jamais mieux que le pilote installé. */
export const UpdateDriverWindow: React.FC<SingleWindowProps<UpdateDriverLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.wizard' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { nameOf } = useDeviceTexts();
  const device = findDevice(args?.device ?? '') ?? findDevice('nic')!;
  const [isAutomatic, setIsAutomatic] = useState(true);
  const [searchesMedia, setSearchesMedia] = useState(true);
  const [includesPath, setIncludesPath] = useState(false);
  const [path, setPath] = useState('D:\\');
  const [dialog, setDialog] = useState<'browse' | 'badPath' | null>(null);

  const heading = (
    <div className={styles.updateDevice}>
      <img src={CLASS_ICONS[device.class]} alt="" />
      {nameOf(device)}
    </div>
  );
  const options: WizardPage = {
    title: t('options'),
    onNext: () => {
      if (!includesPath || useFsStore.getState().exists(path.trim())) return true;
      setDialog('badPath');
      return false;
    },
    content: (
      <>
        <strong>{t('search')}</strong>
        <div className={styles.updateIndent}>
          <p>{t('searchNote')}</p>
          <Checkbox label={t('removable')} checked={searchesMedia} onChange={({ target }) => setSearchesMedia(target.checked)} />
          <Checkbox label={t('include')} checked={includesPath} onChange={({ target }) => setIncludesPath(target.checked)} />
          <div>
            <Input aria-label={t('include')} value={path} disabled={!includesPath} onChange={({ target }) => setPath(target.value)} />
            <Button type="button" disabled={!includesPath} onClick={() => setDialog('browse')}>{t('browse')}</Button>
          </div>
        </div>
      </>
    ),
  };
  const pages: WizardPage[] = [
    {
      title: t('title'),
      isCover: true,
      content: (
        <>
          <p>{t('intro')}</p>
          {heading}
          <p>{t('media')}</p>
          <p>{t('question')}</p>
          <div className={styles.updateChoices}>
            <Radio name={`${windowId}-task`} label={t('automatic')} checked={isAutomatic} onChange={() => setIsAutomatic(true)} />
            <Radio name={`${windowId}-task`} label={t('advanced')} checked={!isAutomatic} onChange={() => setIsAutomatic(false)} />
          </div>
          <p>{t('next')}</p>
        </>
      ),
    },
    ...(isAutomatic ? [] : [options]),
    { title: t('wait'), isBusy: true, content: (goOn) => <>{heading}<Searching onDone={goOn} /></> },
    {
      title: t('none'),
      isCover: true,
      content: (
        <>
          <p>{t('noneText')}</p>
          <p>{t('choose')}</p>
          <div className={styles.updateChoices}>
            <p>{t('keep')}</p>
            <p>{t('again')}</p>
          </div>
        </>
      ),
    },
  ];
  return (
    <>
      <Wizard windowId={windowId} icon={HeaderIcon} picture={CoverPicture} pages={pages} onFinish={() => undefined} />
      {dialog === 'browse' && (
        <FolderPicker
          windowId={windowId}
          title={t('browse')}
          message={t('browseTitle')}
          confirmLabel={tDialog('ok')}
          initialDirectory={'C:\\'}
          onSelect={(folder) => {
            setPath(folder);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'badPath' && <MessageBox windowId={windowId} title={t('options')} icon="warning" message={t('badPath')} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} />}
    </>
  );
};
