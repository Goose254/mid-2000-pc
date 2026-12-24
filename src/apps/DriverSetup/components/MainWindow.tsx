import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './driverSetup.module.scss';

import { InstallDriver, InstallResult } from '@/apps/Administration/components/InstallDriver';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { DriverSource, findDrivers } from '@/common/drivers/install';
import { packageFiles, packageOfSetup, PACKAGES } from '@/common/drivers/packages';
import { childPath, getParentPath, useFsStore } from '@/common/fs';
import { DEVICES, useDevicesStore } from '@/common/stores/devicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { systemNow } from '@/common/utils/systemClock';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import SetupIcon from '@/assets/panels/programs-item.png';
import CoverPicture from '@/assets/console/wizard-hardware.png';
import type { DriverSetupLaunchArgs } from '../launchArgs';

const STEP_MS = 260;

/** Décompresse les fichiers un à un dans le dossier du fabricant. */
const Extracting: React.FC<{ files: string[]; label: string; onDone: () => void }> = ({ files, label, onDone }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => (count < files.length ? setCount(count + 1) : onDone()), STEP_MS);
    return () => window.clearTimeout(timer);
    // `onDone` change à chaque rendu : seule l'avancée compte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return (
    <>
      <p>{files[Math.min(count, files.length - 1)]}</p>
      <progress className={styles.progress} aria-label={label} max={files.length} value={count} />
    </>
  );
};

export const DriverSetupWindow: React.FC<SingleWindowProps<DriverSetupLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('DriverSetup');
  const driver = packageOfSetup(args?.setup ?? '') ?? PACKAGES[0];
  const device = DEVICES.find(({ id }) => id === driver.device)!;
  const [files] = useState(() => packageFiles(driver, systemNow()));
  const [source, setSource] = useState<DriverSource | null>(null);
  const [result, setResult] = useState<InstallResult | null>(null);
  const [restartsNow, setRestartsNow] = useState(true);
  const isMissing = useDevicesStore((state) => state.settings.removed.includes(device.id));

  const extract = () => {
    const fs = useFsStore.getState();
    try {
      if (fs.exists(driver.folder)) fs.deletePermanently(driver.folder);
      fs.mkdir(getParentPath(driver.folder)!, { recursive: true });
      fs.addFolder(driver.folder, files);
      setSource(findDrivers(driver.folder, device)[0] ?? null);
    } catch {
      setSource(null);
    }
  };

  const failure: WizardPage = { title: t('failed'), isCover: true, isDone: true, content: <p>{t(isMissing ? 'noDevice' : 'failedText', { name: device.name })}</p> };
  const pages: WizardPage[] = [
    { title: t('welcome', { name: driver.name }), isCover: true, content: <><p>{t('intro', { name: driver.name })}</p><p>{t('advice')}</p><p>{t('next')}</p></> },
    ...(isMissing
      ? [failure]
      : [
          {
            title: t('extracting'),
            subtitle: driver.folder,
            isBusy: true,
            content: (goOn: () => void) => (
              <Extracting
                files={files.map(({ name }) => childPath(driver.folder, name))}
                label={t('extracting')}
                onDone={() => {
                  extract();
                  goOn();
                }}
              />
            ),
          },
          ...(source
            ? [
                {
                  title: t('installing'),
                  subtitle: t('installingText'),
                  isBusy: true,
                  content: (goOn: () => void) => (
                    <InstallDriver
                      windowId={windowId}
                      device={device}
                      source={source}
                      onDone={(next) => {
                        setResult(next);
                        goOn();
                      }}
                    />
                  ),
                },
              ]
            : []),
          !source || result === 'refused'
            ? failure
            : {
                title: t('done'),
                isCover: true,
                isDone: true,
                content: (
                  <>
                    <p>{t('doneText', { name: driver.name })}</p>
                    {result === 'restart' && (
                      <div className={styles.choices}>
                        <p>{t('restart')}</p>
                        <Radio name={`${windowId}-restart`} label={t('now')} checked={restartsNow} onChange={() => setRestartsNow(true)} />
                        <Radio name={`${windowId}-restart`} label={t('later')} checked={!restartsNow} onChange={() => setRestartsNow(false)} />
                      </div>
                    )}
                    <p>{t('finish')}</p>
                  </>
                ),
              },
        ]),
  ];

  return (
    <Wizard
      windowId={windowId}
      icon={SetupIcon}
      picture={CoverPicture}
      pages={pages}
      onFinish={() => {
        if (result === 'restart' && restartsNow) useSystemStore.getState().requestRestart();
      }}
    />
  );
};
