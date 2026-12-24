import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './setup.module.scss';

import ErrorIcon from '@/assets/icons/message-error.svg';
import InfoIcon from '@/assets/icons/message-info.svg';
import QuestionIcon from '@/assets/icons/message-question.svg';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useProgress } from '@/common/utils/useProgress';
import { Button } from '@/components/atoms/Button/Button';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import type { ProgramFile } from '../exe/format';
import { findInstalled, isRunning, uninstall } from './install';

type Stage = 'ask' | 'running' | 'work' | 'done' | 'leftovers' | 'unknown';

const ICONS: Partial<Record<Stage, string>> = { ask: QuestionIcon, running: ErrorIcon, unknown: ErrorIcon, done: InfoIcon, leftovers: InfoIcon };
const WORK_MS = 1500;

/** Désinstalleur, le même pour tous les programmes. */
export const UninstallWindow: React.FC<{ windowId: string; path: string; file: ProgramFile }> = ({ windowId, path, file }) => {
  const { t } = useTranslation('Programs', { keyPrefix: 'uninstall' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [program] = useState(() => findInstalled(file, path));
  const [stage, setStage] = useState<Stage>(program ? 'ask' : 'unknown');
  const { name } = file.about;
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: t('title', { name }) });
  }, [windowId, name, t]);

  const progress = useProgress(stage === 'work', WORK_MS, () => program && setStage(uninstall(program) ? 'done' : 'leftovers'));
  // Le travail commencé va jusqu'au bout.
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { beforeClose: () => stage !== 'work' });
  }, [windowId, stage]);

  const start = () => setStage(program && isRunning(program) ? 'running' : 'work');

  return (
    <div className={styles.uninstall} role="group" aria-label={t('title', { name })}>
      <div className={styles.question}>
        <img src={ICONS[stage] ?? file.icon} alt="" />
        <p>{t(stage, { name })}</p>
      </div>
      {stage === 'work' && <ProgressBar value={progress} label={t('title', { name })} />}
      {/* La clé redonne le clavier au premier bouton de chaque étape. */}
      <div key={stage} className={styles.buttons}>
        {stage === 'ask' && (
          <>
            <Button type="button" autoFocus onClick={start}>
              {tDialog('yes')}
            </Button>
            <Button type="button" onClick={close}>
              {tDialog('no')}
            </Button>
          </>
        )}
        {stage === 'running' && (
          <>
            <Button type="button" autoFocus onClick={start}>
              {t('retry')}
            </Button>
            <Button type="button" onClick={close}>
              {tDialog('cancel')}
            </Button>
          </>
        )}
        {(stage === 'done' || stage === 'leftovers' || stage === 'unknown') && (
          <Button type="button" autoFocus onClick={close}>
            {tDialog('ok')}
          </Button>
        )}
      </div>
    </div>
  );
};
