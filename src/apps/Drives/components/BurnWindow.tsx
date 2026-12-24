import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './drives.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import BurnPicture from '@/assets/drives/wizard-burn.png';
import CdIcon from '@/assets/icons/cd-r.svg';
import CdRwIcon from '@/assets/icons/cd-rw.svg';
import { FsNode, isRecordable, isValidLabel, mediumIn, occupiedBytes, pendingFiles, useFsStore } from '@/common/fs';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { playSound } from '@/common/sound/playSound';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { DialogIcon, MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import { burnAgain, ejectMedium } from '../actions';
import type { BurnLaunchArgs } from '../launchArgs';
import { useRecordingStore } from '../recording';
import { useProgress } from '@/common/utils/useProgress';

/** Un petit CD prend quelques secondes, un CD plein une demi-minute : assez pour y croire. */
const burnTime = (files: FsNode[], speed: string): number => {
  const seconds = 9 + files.reduce((sum, file) => sum + occupiedBytes(file), 0) / (24 * 1024 ** 2);
  return Math.min(30, seconds) * 1000 * (speed === '4' ? 2 : speed === '16' ? 1.4 : 1);
};
const ERASE_MS = 7000;

const Work: React.FC<{ duration: number; step: (progress: number) => string; onDone: () => void }> = ({ duration, step, onDone }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'burn' });
  const progress = useProgress(true, duration, onDone);
  const seconds = Math.ceil((duration * (1 - progress)) / 1000);
  return (
    <div className={styles.work}>
      <p>{step(progress)}</p>
      <ProgressBar value={progress} />
      <p>{t('timeLeft', { count: seconds })}</p>
    </div>
  );
};

/** « Assistant Graver un CD » : grave les fichiers en attente, ou efface un CD-RW. */
export const BurnWindow: React.FC<SingleWindowProps<BurnLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('Drives', { keyPrefix: 'burn' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const medium = useFsStore((state) => mediumIn(state.media, 'D:'));
  const isErasing = args?.erase ?? false;
  // Ce qu'il y a à faire se décide à l'ouverture : la gravure vide la liste.
  const [files] = useState(() => pendingFiles(medium));
  const [name, setName] = useState(() =>
    new Intl.DateTimeFormat(i18n.language, { day: '2-digit', month: 'short', year: 'numeric' }).format(systemDate()).replace(/\./g, '')
  );
  const [closesAfter, setClosesAfter] = useState(false);
  const [again, setAgain] = useState(false);
  const [question, setQuestion] = useState<'cancel' | 'badName' | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const leave = useRef<(() => void) | null>(null);
  const { settings } = useRecordingStore();
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  // Fermer pendant la gravure abîme le CD : Windows le demande d'abord.
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      beforeClose: isWorking
        ? (proceed) => {
            leave.current = proceed;
            setQuestion('cancel');
            return false;
          }
        : undefined,
    });
  }, [windowId, isWorking]);

  const [isReady] = useState(() => (isErasing ? medium?.kind === 'cdrw' : files.length > 0));

  const finishWork = (goOn: () => void) => () => {
    const fs = useFsStore.getState();
    if (isErasing) fs.formatDrive('D:');
    else fs.burnDisc(name.trim());
    playSound('asterisk');
    if (!isErasing) tried('graver-un-cd');
    if (!isErasing && settings.ejects) ejectMedium('D:');
    setIsWorking(false);
    if (closesAfter) close();
    else goOn();
  };
  const startWork = (): boolean => {
    if (!isErasing && !isValidLabel(name.trim(), 'cdr')) {
      setQuestion('badName');
      return false;
    }
    playDriveNoise('disc');
    setIsWorking(true);
    return true;
  };
  const step = (progress: number): string => t(isErasing ? 'erasing' : progress < 0.15 ? 'preparing' : progress < 0.3 ? 'image' : progress < 0.92 ? 'writing' : 'finalizing');

  const welcome: WizardPage = {
    title: t('title'),
    isCover: true,
    onNext: startWork,
    canGoOn: isErasing || name.trim() !== '',
    content: isErasing ? (
      <>
        <p>{t('eraseIntro')}</p>
        <p>{t('eraseSure')}</p>
        <Checkbox className={styles.bottom} label={t('closeAfterErase')} checked={closesAfter} onChange={({ target }) => setClosesAfter(target.checked)} />
      </>
    ) : (
      <>
        <p>{t('intro')}</p>
        <p>{t('nameHelp')}</p>
        <label className={styles.name}>
          {t('name')}
          <Input value={name} maxLength={16} autoFocus onChange={({ target }) => setName(target.value)} />
        </label>
        <p>{t('overwrite')}</p>
        <Checkbox className={styles.bottom} label={t('closeAfter')} checked={closesAfter} onChange={({ target }) => setClosesAfter(target.checked)} />
      </>
    ),
  };
  const work: WizardPage = {
    title: t(isErasing ? 'eraseTitle' : 'workTitle'),
    subtitle: t(isErasing ? 'eraseNote' : 'workNote'),
    isBusy: true,
    content: (goOn) => <Work duration={isErasing ? ERASE_MS : burnTime(files, settings.speed)} step={step} onDone={finishWork(goOn)} />,
  };
  const end: WizardPage = {
    title: t('endTitle'),
    isCover: true,
    isDone: true,
    content: isErasing ? (
      <>
        <p>{t('erased')}</p>
        <p className={styles.bottom}>{t('finishHelp')}</p>
      </>
    ) : (
      <>
        <p>{t('burned')}</p>
        <p>{t('againQuestion')}</p>
        <Checkbox label={t('again')} checked={again} onChange={({ target }) => setAgain(target.checked)} />
        <p className={styles.bottom}>{t('finishHelp')}</p>
      </>
    ),
  };
  const nothing: WizardPage = {
    title: t('impossibleTitle'),
    isCover: true,
    content: (
      <>
        <span className={styles.warning}><DialogIcon kind="warning" /></span>
        {medium && isRecordable(medium) && !isErasing ? (
          <>
            <p>{t('copyFirst')}</p>
            <p>{t('howTo')}</p>
            <p>{t('howToSelect')}</p>
          </>
        ) : (
          <p>{t(medium ? 'notRecordable' : 'noDisc')}</p>
        )}
        <p className={styles.bottom}>{t('finishHelp')}</p>
      </>
    ),
  };

  return (
    <>
      <Wizard
        windowId={windowId}
        icon={isErasing ? CdRwIcon : CdIcon}
        picture={BurnPicture}
        pages={isReady ? [welcome, work, end] : [nothing]}
        onCancel={() => setQuestion('cancel')}
        onFinish={() => {
          if (again) burnAgain(files);
        }}
      />
      {question && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="warning"
          message={t(question)}
          confirmLabel={tDialog(question === 'cancel' ? 'yes' : 'ok')}
          onConfirm={() => {
            setQuestion(null);
            if (question === 'badName') return;
            (leave.current ?? close)();
          }}
          {...(question === 'cancel' && { cancelLabel: tDialog('no'), onCancel: () => setQuestion(null) })}
        />
      )}
    </>
  );
};
