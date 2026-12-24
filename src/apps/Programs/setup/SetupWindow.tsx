import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './setup.module.scss';

import { openPath } from '@/apps/openPath';
import { FsError, normalizePath, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import type { InstalledProgram } from '@/common/stores/installedProgramsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Textarea } from '@/components/atoms/Textarea/Textarea';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FolderPicker } from '@/components/organisms/FolderPicker/FolderPicker';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import type { ProgramFile } from '../exe/format';
import { PROGRAM_FILES } from './folders';
import { Installation, prepareInstallation, proposedFolder } from './install';

/** Un fichier toutes les quelques centaines de millisecondes : on a le temps de lire. */
const STEP_MS = 320;

interface WorkProps {
  installation: Installation;
  /** Une question attend sa réponse. */
  isPaused: boolean;
  onDone: () => void;
  onError: (error: unknown) => void;
}

/** Copie des fichiers, l'un après l'autre. */
const Work: React.FC<WorkProps> = ({ installation, isPaused, onDone, onError }) => {
  const { t } = useTranslation('Programs', { keyPrefix: 'setup' });
  const [step, setStep] = useState(0);
  const latest = useRef({ onDone, onError });
  latest.current = { onDone, onError };
  const { steps } = installation;

  useEffect(() => {
    if (isPaused) return;
    const timer = setTimeout(() => {
      if (step === steps.length) {
        latest.current.onDone();
        return;
      }
      try {
        steps[step].run();
        setStep(step + 1);
      } catch (error) {
        latest.current.onError(error);
      }
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [step, steps, isPaused]);

  return (
    <div className={styles.work}>
      <p>{t(step === steps.length ? 'registering' : 'copying')}</p>
      <p className={styles.path}>{steps[Math.min(step, steps.length - 1)].path}</p>
      <ProgressBar value={step / steps.length} label={t('copying')} />
    </div>
  );
};

type Question = { kind: 'exists' | 'cancel' } | { kind: 'error'; text: string };

interface SetupWindowProps {
  windowId: string;
  path: string;
  file: ProgramFile;
}

/** Assistant d'installation, le même pour tous les programmes. */
export const SetupWindow: React.FC<SetupWindowProps> = ({ windowId, path, file }) => {
  const { t, i18n } = useTranslation('Programs', { keyPrefix: 'setup' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { name, version } = file.about;
  const language = i18n.language.startsWith('en') ? 'en' : 'fr';
  const [accepts, setAccepts] = useState(false);
  const [folder, setFolder] = useState(() => proposedFolder(file, PROGRAM_FILES));
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [hasDesktopIcon, setHasDesktopIcon] = useState(true);
  const [hasStartMenu, setHasStartMenu] = useState(true);
  const [installation, setInstallation] = useState<Installation | null>(null);
  const [installed, setInstalled] = useState<InstalledProgram | null>(null);
  const [launches, setLaunches] = useState(true);
  const [showsReadme, setShowsReadme] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: t('title', { name }) });
  }, [windowId, name, t]);

  // Fermer pendant la copie revient à l'annuler.
  const isWorking = installation !== null && installed === null;
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      beforeClose: () => {
        if (isWorking) setQuestion({ kind: 'cancel' });
        return !isWorking;
      },
    });
  }, [windowId, isWorking]);

  const checkFolder = (): boolean => {
    try {
      const target = normalizePath(folder.trim());
      const stat = useFsStore.getState().stat(target);
      if (!/^[a-z]:\\[^\\]/i.test(target) || stat?.type === 'file') throw new FsError('EINVAL', 'Dossier invalide', target);
      setFolder(target);
      if (stat) {
        setQuestion({ kind: 'exists' });
        return false;
      }
      return true;
    } catch {
      setQuestion({ kind: 'error', text: t('badFolder') });
      return false;
    }
  };
  /** Le dossier existe, mais on l'accepte : de quoi passer à la page suivante. */
  const goOnFromFolder = useRef<() => void>(() => undefined);

  const undo = (isClosing: boolean) => {
    installation?.rollBack();
    setInstallation(null);
    if (isClosing) useWindowsStore.getState().closeWindow(windowId);
  };

  const pages: WizardPage[] = [
    {
      title: t('welcome', { name }),
      isCover: true,
      content: (
        <>
          <p>{t('intro', { name, version })}</p>
          <p>{t('closeOthers')}</p>
          <p className={styles.bottom}>{t('goOn')}</p>
        </>
      ),
    },
    {
      title: t('licenceTitle'),
      subtitle: t('licenceHelp'),
      canGoOn: accepts,
      content: (
        <div className={styles.licence}>
          <Textarea readOnly aria-label={t('licenceTitle')} value={file.setup?.licence[language] ?? ''} />
          <Radio name={`${windowId}-licence`} label={t('accept')} checked={accepts} onChange={() => setAccepts(true)} />
          <Radio name={`${windowId}-licence`} label={t('refuse')} checked={!accepts} onChange={() => setAccepts(false)} />
        </div>
      ),
    },
    {
      title: t('folderTitle'),
      subtitle: t('folderHelp', { name }),
      canGoOn: folder.trim() !== '',
      onNext: checkFolder,
      content: (goOn) => {
        goOnFromFolder.current = goOn;
        return (
        <>
          <p>{t('folderText', { name })}</p>
          <div className={styles.row}>
            <Input aria-label={t('folderTitle')} value={folder} onChange={({ target }) => setFolder(target.value)} />
            <Button type="button" onClick={() => setIsBrowsing(true)}>
              {t('browse')}
            </Button>
          </div>
          <p className={styles.bottom}>{t('space', { size: Math.max(1, Math.round((useFsStore.getState().stat(path)?.size ?? 0) / 1024)) })}</p>
        </>
        );
      },
    },
    {
      title: t('iconsTitle'),
      subtitle: t('iconsHelp', { name }),
      content: (
        <>
          <p>{t('iconsText')}</p>
          <Checkbox label={t('desktopIcon')} checked={hasDesktopIcon} onChange={({ target }) => setHasDesktopIcon(target.checked)} />
          <Checkbox label={t('startMenu')} checked={hasStartMenu} onChange={({ target }) => setHasStartMenu(target.checked)} />
          <p className={styles.bottom}>{t('ready', { folder })}</p>
        </>
      ),
      onNext: () => {
        try {
          setInstallation(prepareInstallation(path, file, { folder, hasDesktopIcon, hasStartMenu }));
          return true;
        } catch (error) {
          setQuestion({ kind: 'error', text: fsErrorMessage(error) });
          return false;
        }
      },
    },
    {
      title: t('workTitle'),
      subtitle: t('workHelp', { name }),
      isBusy: installation !== null,
      content: (goOn) =>
        installation ? (
          <Work
            installation={installation}
            isPaused={question !== null}
            onDone={() => {
              setInstalled(installation.finish());
              goOn();
            }}
            onError={(error) => {
              undo(false);
              setQuestion({ kind: 'error', text: t('failed', { error: fsErrorMessage(error) }) });
            }}
          />
        ) : (
          <p>{t('stopped')}</p>
        ),
      canGoOn: false,
    },
    {
      title: t('doneTitle', { name }),
      isCover: true,
      isDone: true,
      content: (
        <>
          <p>{t('done', { name })}</p>
          <Checkbox label={t('launch', { name })} checked={launches} onChange={({ target }) => setLaunches(target.checked)} />
          <Checkbox label={t('showReadme')} checked={showsReadme} onChange={({ target }) => setShowsReadme(target.checked)} />
          <p className={styles.bottom}>{t('finish')}</p>
        </>
      ),
    },
  ];

  const finish = () => {
    if (!installed) return;
    const readme = installed.files.find((entry) => entry.endsWith(t('files.readme')));
    if (showsReadme && readme) openPath(readme);
    if (launches) openPath(installed.exe);
  };

  return (
    <div className={styles.setup}>
      <Wizard windowId={windowId} icon={file.icon} pages={pages} onFinish={finish} onCancel={() => setQuestion({ kind: 'cancel' })} />
      {isBrowsing && (
        <FolderPicker
          windowId={windowId}
          title={t('browseTitle')}
          message={t('browseHelp')}
          confirmLabel={tDialog('ok')}
          initialDirectory={PROGRAM_FILES}
          onSelect={(chosen) => {
            setFolder(`${chosen.replace(/\\$/, '')}\\${file.setup?.folder ?? name}`);
            setIsBrowsing(false);
          }}
          onClose={() => setIsBrowsing(false)}
        />
      )}
      {question?.kind === 'error' && (
        <MessageBox windowId={windowId} title={t('title', { name })} icon="error" message={question.text} confirmLabel={tDialog('ok')} onConfirm={() => setQuestion(null)} />
      )}
      {question && question.kind !== 'error' && (
        <MessageBox
          windowId={windowId}
          title={t(question.kind === 'exists' ? 'existsTitle' : 'cancelTitle')}
          icon="question"
          message={question.kind === 'exists' ? t('exists', { folder }) : t('cancel')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            setQuestion(null);
            if (question.kind === 'cancel') undo(true);
            else goOnFromFolder.current();
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setQuestion(null)}
        />
      )}
    </div>
  );
};
