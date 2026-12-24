import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openPath } from '@/apps/openPath';
import HtmlIcon from '@/assets/icons/html-file.svg';
import { childPath, FsError, getBaseName, getParentPath, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { DialogIcon, MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DownloadFile } from '../sites';

/** Octets par seconde : un modem 56k, pressé ; un gros fichier a droit à l'ADSL. */
const SPEED = 60_000;
const LONGEST_SECONDS = 12;
const TICK = 100;

interface DownloadDialogsProps {
  windowId: string;
  file: DownloadFile;
  host: string;
  onClose: () => void;
}

/** Télécharger un fichier : l'ouvrir ou l'enregistrer, puis attendre. */
export const DownloadDialogs: React.FC<DownloadDialogsProps> = ({ windowId, file, host, onClose }) => {
  const { t } = useTranslation('InternetExplorer');
  const [step, setStep] = useState<'ask' | 'choose' | 'transfer'>('ask');
  const [target, setTarget] = useState('');
  const [opensWhenDone, setOpensWhenDone] = useState(false);
  const [closesWhenDone, setClosesWhenDone] = useState(false);
  const [received, setReceived] = useState(0);
  const speed = Math.max(SPEED, file.size / LONGEST_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const isDone = received >= file.size;

  useEffect(() => {
    if (step !== 'transfer' || isDone) return;
    let isCancelled = false;
    const timer = window.setTimeout(() => {
      const next = Math.min(file.size, received + (speed * TICK) / 1000);
      if (next < file.size) {
        setReceived(next);
        return;
      }
      void (file.load ? file.load() : Promise.resolve({ content: file.content, dataUrl: undefined }))
        .then(({ content, dataUrl }) => {
          if (isCancelled) return;
          const fs = useFsStore.getState();
          if (file.files) {
            if (fs.exists(target)) fs.deletePermanently(target);
            fs.addFolder(target, file.files());
          } else fs.writeFile(target, content, dataUrl);
          // Windows demandera confirmation avant d'exécuter ce qui vient d'Internet.
          if (dataUrl) fs.setAttributes(target, { fromInternet: true });
          if (opensWhenDone) openPath(target);
          if (opensWhenDone && file.name === 'salut.bat') tried('telecharger-salut-bat');
          if (opensWhenDone || closesWhenDone) onClose();
          setReceived(next);
        })
        .catch((failure: unknown) => {
          if (!isCancelled) setError(failure instanceof FsError ? fsErrorMessage(failure) : t('download.lost'));
        });
    }, TICK);
    return () => {
      isCancelled = true;
      window.clearTimeout(timer);
    };
  }, [step, isDone, received, speed, file, target, opensWhenDone, closesWhenDone, onClose, t]);

  const start = (path: string) => {
    setTarget(path);
    setStep('transfer');
  };

  if (step === 'choose') {
    return (
      <FileDialog
        windowId={windowId}
        mode="save"
        initialName={file.name}
        initialDirectory={SPECIAL_PATHS.desktop}
        filters={[{ label: t('download.allFiles') }]}
        onSelect={start}
        onClose={onClose}
      />
    );
  }

  if (step === 'ask') {
    return (
      <Dialog windowId={windowId} title={t('download.title')} onClose={onClose}>
        <div className={styles.download}>
          <DialogIcon kind="question" />
          <div>
            <p>{t('download.warning')}</p>
            <dl>
              <dt>{t('download.name')}</dt>
              <dd>{file.name}</dd>
              <dt>{t('download.from')}</dt>
              <dd>{host}</dd>
            </dl>
            <p>{t('download.question')}</p>
            <div className={styles.downloadButtons}>
              <Button
                onClick={() => {
                  setOpensWhenDone(true);
                  start(childPath('C:\\WINDOWS\\Temp', file.name));
                }}
              >
                {t('download.open')}
              </Button>
              <Button data-autofocus="" onClick={() => setStep('choose')}>
                {t('download.save')}
              </Button>
              <Button onClick={onClose}>{t('download.cancel')}</Button>
            </div>
          </div>
        </div>
      </Dialog>
    );
  }

  if (error) return <MessageBox windowId={windowId} title={t('download.errorTitle')} icon="error" message={t('download.error', { name: file.name, error })} confirmLabel={t('download.close')} onConfirm={onClose} />;

  const percent = Math.round((received / file.size) * 100);
  return (
    <Dialog windowId={windowId} title={isDone ? t('download.doneTitle') : t('download.progressTitle', { percent, name: file.name })} onClose={onClose}>
      <div className={styles.transfer}>
        {isDone ? (
          <h3>{t('download.done')}</h3>
        ) : (
          <div className={styles.flight} aria-hidden="true">
            <img src={HtmlIcon} alt="" />
          </div>
        )}
        <p>{t('download.saving', { name: getBaseName(target), host })}</p>
        <progress value={received} max={file.size} />
        <dl>
          <dt>{t('download.remaining')}</dt>
          <dd>{t('download.seconds', { count: Math.ceil((file.size - received) / speed), done: Math.round(received / 1024), total: Math.round(file.size / 1024) })}</dd>
          <dt>{t('download.target')}</dt>
          <dd>{target}</dd>
        </dl>
        <Checkbox label={t('download.closeWhenDone')} checked={closesWhenDone} disabled={isDone} onChange={(event) => setClosesWhenDone(event.target.checked)} />
        <div className={styles.downloadButtons}>
          <Button
            disabled={!isDone}
            onClick={() => {
              openPath(target);
              onClose();
            }}
          >
            {t('download.open')}
          </Button>
          <Button
            disabled={!isDone}
            onClick={() => {
              openPath(getParentPath(target) ?? 'C:\\');
              onClose();
            }}
          >
            {t('download.openFolder')}
          </Button>
          <Button onClick={onClose}>{t(isDone ? 'download.close' : 'download.cancel')}</Button>
        </div>
      </div>
    </Dialog>
  );
};
