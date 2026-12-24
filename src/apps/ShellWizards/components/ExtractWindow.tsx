import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wizards.module.scss';

import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import ExtractPicture from '@/assets/drives/wizard-extract.png';
import CompressedIcon from '@/assets/icons/compressed-folder.svg';
import { FsError, getBaseName, getParentPath, normalizePath, occupiedBytes, useFsStore } from '@/common/fs';
import { conflictsIn, fsErrorMessage, transferFiles } from '@/common/fs/operations';
import { tried } from '@/common/tips/triedStore';
import { useProgress } from '@/common/utils/useProgress';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FolderPicker } from '@/components/organisms/FolderPicker/FolderPicker';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import type { ExtractLaunchArgs } from '../launchArgs';

/** Un petit fichier prend une demi-seconde, un gros quelques-unes. */
const extractTime = (bytes: number): number => Math.min(6000, 500 + bytes / 8000);

const Work: React.FC<{ duration: number; onDone: () => void }> = ({ duration, onDone }) => {
  const { t } = useTranslation('ShellWizards', { keyPrefix: 'extract' });
  const progress = useProgress(true, duration, onDone);
  return (
    <div className={`${styles.field} ${styles.bottom}`}>
      <p>{t('working')}</p>
      <ProgressBar value={progress} />
    </div>
  );
};

type Question = { kind: 'create' | 'replace'; name: string } | { kind: 'error'; text: string };

/** « Assistant Extraction de dossiers compressés ». */
export const ExtractWindow: React.FC<SingleWindowProps<ExtractLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('ShellWizards', { keyPrefix: 'extract' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const archive = args?.path ?? '';
  const [directory, setDirectory] = useState(() => archive.replace(/\.zip$/i, ''));
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [shows, setShows] = useState(true);
  const [question, setQuestion] = useState<Question | null>(null);
  const fs = useFsStore.getState();
  const node = fs.node(archive);

  /** `accepted` : les questions auxquelles on vient de répondre oui. */
  const start = (accepted: Question['kind'][] = []): void => {
    try {
      const target = normalizePath(directory.trim());
      const files = fs.readDir(archive).map(({ path }) => path);
      if (files.length === 0) {
        setQuestion({ kind: 'error', text: t('empty') });
        return;
      }
      if (!fs.exists(target)) {
        // Le dossier proposé se crée sans rien demander.
        const isProposed = target.toLowerCase() === archive.replace(/\.zip$/i, '').toLowerCase();
        if (!isProposed && !accepted.includes('create')) {
          setQuestion({ kind: 'create', name: target });
          return;
        }
        fs.mkdir(target, { recursive: true });
      }
      const conflicts = conflictsIn(files, target);
      if (conflicts.length > 0 && !accepted.includes('replace')) {
        setQuestion({ kind: 'replace', name: getBaseName(conflicts[0]) });
        return;
      }
      setDirectory(target);
      setIsWorking(true);
    } catch (error) {
      setQuestion({ kind: 'error', text: error instanceof FsError ? t('badFolder') : fsErrorMessage(error) });
    }
  };

  const finishWork = (goOn: () => void) => () => {
    const files = fs.readDir(archive).map(({ path }) => path);
    const error = transferFiles(files, directory, 'copy', conflictsIn(files, directory));
    setIsWorking(false);
    if (error) {
      setQuestion({ kind: 'error', text: error });
      return;
    }
    tried('assistant-extraction');
    goOn();
  };

  const pages: WizardPage[] = [
    {
      title: t('welcome'),
      isCover: true,
      canGoOn: node?.type === 'folder',
      content: (
        <>
          <p>{t('intro')}</p>
          <p className={styles.bottom}>{t('next')}</p>
        </>
      ),
    },
    {
      title: t('chooseTitle'),
      subtitle: t('chooseHelp'),
      picture: ExtractPicture,
      canGoOn: directory.trim() !== '',
      isBusy: isWorking,
      onNext: () => {
        start();
        return false;
      },
      content: (goOn) => (
        <>
          <p>{t('chooseFolder')}</p>
          <label className={styles.field}>
            {t('folder')}
            <Input value={directory} disabled={isWorking} onChange={({ target }) => setDirectory(target.value)} />
          </label>
          <Button type="button" className={styles.browse} disabled={isWorking} onClick={() => setIsBrowsing(true)}>
            {t('browse')}
          </Button>
          {isWorking && <Work duration={extractTime(node ? occupiedBytes(node) : 0)} onDone={finishWork(goOn)} />}
        </>
      ),
    },
    {
      title: t('doneTitle'),
      subtitle: t('doneHelp'),
      picture: ExtractPicture,
      isDone: true,
      content: (
        <>
          <p>{t('done')}</p>
          <p className={styles.path}>{directory}</p>
          <p>{t('showHelp')}</p>
          <Checkbox label={t('show')} checked={shows} onChange={({ target }) => setShows(target.checked)} />
          <p className={styles.bottom}>{t('finish')}</p>
        </>
      ),
    },
  ];

  return (
    <>
      <Wizard windowId={windowId} icon={CompressedIcon} pages={pages} onFinish={() => shows && openPath(directory)} />
      {isBrowsing && (
        <FolderPicker
          windowId={windowId}
          title={t('browseTitle')}
          message={t('browseHelp')}
          confirmLabel={tDialog('ok')}
          initialDirectory={getParentPath(archive) ?? 'C:\\'}
          onSelect={(path) => {
            setDirectory(path);
            setIsBrowsing(false);
          }}
          onClose={() => setIsBrowsing(false)}
        />
      )}
      {question?.kind === 'error' && (
        <MessageBox windowId={windowId} title={t('errorTitle')} icon="error" message={question.text} confirmLabel={tDialog('ok')} onConfirm={() => setQuestion(null)} />
      )}
      {question && question.kind !== 'error' && (
        <MessageBox
          windowId={windowId}
          title={t(question.kind === 'create' ? 'welcomeShort' : 'replaceTitle')}
          icon="question"
          message={t(question.kind, { name: question.name })}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            setQuestion(null);
            start(question.kind === 'create' ? ['create'] : ['create', 'replace']);
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setQuestion(null)}
        />
      )}
    </>
  );
};
