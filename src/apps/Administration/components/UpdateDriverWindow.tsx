import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { bestDriver, DriverSource, findDrivers, isBetter } from '@/common/drivers/install';
import { useFsStore } from '@/common/fs';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { driverOf } from '@/common/stores/devicesStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { FolderPicker } from '@/components/organisms/FolderPicker/FolderPicker';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import HeaderIcon from '@/assets/icons/device-manager.svg';
import SearchStrip from '@/assets/console/searching.png';
import CoverPicture from '@/assets/console/wizard-hardware.png';
import { CLASS_ICONS } from '../devices/deviceIcons';
import { findDevice } from '../devices/deviceTree';
import type { UpdateDriverLaunchArgs } from '../devices/launchArgs';
import { useDeviceTexts, useInstalledDevice } from '../devices/useDeviceTexts';
import { InstallDriver, InstallResult } from './InstallDriver';
import { RestartQuestion } from './RestartQuestion';

const SEARCH_MS = 4200;
const REMOVABLE = ['A:\\', 'D:\\', 'E:\\'];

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

/** Assistants « Mise à jour du matériel » et « Ajout de nouveau matériel détecté » (`newdev.dll`). */
export const UpdateDriverWindow: React.FC<SingleWindowProps<UpdateDriverLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.wizard' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { nameOf, dayOf } = useDeviceTexts();
  const device = useInstalledDevice(findDevice(args?.device ?? '') ?? findDevice('nic')!);
  const isNew = args?.isNew ?? false;
  const [shown] = useState(device);
  const [isAutomatic, setIsAutomatic] = useState(true);
  const [searchesMedia, setSearchesMedia] = useState(true);
  const [includesPath, setIncludesPath] = useState(false);
  const [path, setPath] = useState('D:\\');
  const [found, setFound] = useState<DriverSource[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [result, setResult] = useState<InstallResult | null>(null);
  const [dialog, setDialog] = useState<'browse' | 'badPath' | 'noInf' | 'restart' | null>(null);
  const source = found.find((candidate) => candidate.path === chosen);
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => {
    if (isNew) useWindowsStore.getState().updateWindow(windowId, { title: t('newWindow') });
  }, [isNew, windowId, t]);

  const heading = (
    <div className={styles.updateDevice}>
      <img src={CLASS_ICONS[shown.class]} alt="" />
      {nameOf(shown)}
    </div>
  );

  const search = () => {
    const folders = [...(isAutomatic || searchesMedia ? REMOVABLE : []), ...(!isAutomatic && includesPath ? [path.trim()] : [])];
    const { exists } = useFsStore.getState();
    const drivers = new Map(folders.filter(exists).flatMap((folder) => findDrivers(folder, device)).map((driver) => [driver.path, driver]));
    const better = [...drivers.values()].filter((driver) => isBetter(driver, device));
    setFound(better);
    setChosen(bestDriver(better)?.path ?? null);
    setResult(null);
  };

  const options: WizardPage = {
    title: t('options'),
    onNext: () => {
      if (!includesPath) return true;
      const folder = path.trim();
      const node = useFsStore.getState().exists(folder) ? useFsStore.getState().node(folder) : null;
      if (node?.type !== 'folder') setDialog('badPath');
      else if (!node.children.some(({ type, name }) => type === 'folder' || /\.inf$/i.test(name))) setDialog('noInf');
      else return true;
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

  const list: WizardPage = {
    title: t('best'),
    canGoOn: source !== undefined,
    content: (
      <>
        {heading}
        <div className={styles.driverList}>
          <DetailsList
            label={t('best')}
            columns={[{ label: t('column.description'), width: 150 }, { label: t('column.version'), width: 74 }, { label: t('column.maker'), width: 64 }, { label: t('column.location') }]}
            rows={found.map((driver) => ({ id: driver.path, cells: [driver.name, driver.inf.version, driver.inf.provider, driver.path] }))}
            selected={chosen}
            onSelect={setChosen}
          />
        </div>
        {source && <p>{t(source.isSigned ? 'signed' : 'notSigned')}</p>}
      </>
    ),
  };

  const failed = (key: 'none' | 'failed', texts: React.ReactNode): WizardPage => ({ title: t(key), isCover: true, content: texts });
  const pages: WizardPage[] = [
    {
      title: t(isNew ? 'newTitle' : 'title'),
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
    {
      title: t('wait'),
      isBusy: true,
      content: (goOn) => (
        <>
          {heading}
          <Searching
            onDone={() => {
              search();
              goOn();
            }}
          />
        </>
      ),
    },
    ...(found.length > 1 ? [list] : []),
    ...(source
      ? [
          {
            title: t('installing'),
            isBusy: true,
            content: (goOn: () => void) => (
              <>
                {heading}
                <InstallDriver
                  windowId={windowId}
                  device={device}
                  source={source}
                  onDone={(next) => {
                    setResult(next);
                    goOn();
                  }}
                />
              </>
            ),
          },
          result === 'refused'
            ? failed('failed', <><p>{t('refusedText')}</p>{heading}<p>{t('close')}</p></>)
            : {
                title: t(isNew ? 'newEnd' : 'end'),
                isCover: true,
                isDone: true,
                content: (
                  <>
                    <p>{t('installed')}</p>
                    {heading}
                    {source && <p>{t('installedVersion', { version: source.inf.version, date: dayOf(source.inf.date) })}</p>}
                    {result === 'restart' && <p>{t('needsRestart')}</p>}
                    <p>{t('close')}</p>
                  </>
                ),
                onNext: () => {
                  if (result !== 'restart') return true;
                  setDialog('restart');
                  return false;
                },
              },
        ]
      : driverOf(device)
        ? [
            failed(
              'none',
              <>
                <p>{t('noneText')}</p>
                <p>{t('choose')}</p>
                <div className={styles.updateChoices}>
                  <p>{t('keep')}</p>
                  <p>{t('again')}</p>
                </div>
              </>
            ),
          ]
        : [failed('failed', <><p>{t('failedText')}</p>{heading}<p>{t('goBack')}</p><p>{t('close')}</p></>)]),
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
      {(dialog === 'badPath' || dialog === 'noInf') && (
        <MessageBox windowId={windowId} title={t('options')} icon="warning" message={t(dialog)} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} />
      )}
      {dialog === 'restart' && <RestartQuestion windowId={windowId} onClose={close} />}
    </>
  );
};
