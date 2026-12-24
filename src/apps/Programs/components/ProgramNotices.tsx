import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './notices.module.scss';

import WarningIcon from '@/assets/icons/message-warning.svg';
import { getBaseName, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { faultAddress, FAULT_CODES } from '../runtime/faults';
import { ProgramNotice, useProgramNoticesStore } from '../runtime/noticesStore';

type Of<Type extends ProgramNotice['type']> = { notice: Extract<ProgramNotice, { type: Type }>; onClose: () => void };

/** « rondepi.exe - Erreur d'application ». */
const Crash: React.FC<Of<'crash'>> = ({ notice }) => {
  const { t } = useTranslation('Programs', { keyPrefix: 'crash' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { fault, name, pid } = notice;
  return (
    <MessageBox
      title={t('title', { name })}
      icon="error"
      message={
        <div className={styles.text}>
          {fault.kind === 'missingImport'
            ? t('missingImport')
            : t('text', { fault: t(`kind.${fault.kind}`), code: FAULT_CODES[fault.kind], address: faultAddress(fault) })}
          {'\n\n'}
          {t('end')}
        </div>
      }
      confirmLabel={tDialog('ok')}
      onConfirm={() => useAppsStore.getState().killInstance(pid)}
    />
  );
};

/** « Fin du programme » : on ferme une fenêtre qui ne répond pas. */
const EndProgram: React.FC<Of<'endProgram'>> = ({ notice, onClose }) => {
  const { t } = useTranslation('Programs', { keyPrefix: 'endProgram' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  return (
    <Dialog title={t('title', { name: notice.name })} onClose={onClose}>
      <div className={styles.endProgram}>
        <p>{t('waiting')}</p>
        <ProgressBar value={1} />
        <p>{t('text')}</p>
        <p>{t('loss')}</p>
        <div className={styles.buttons}>
          <Button type="button" onClick={notice.end}>
            {t('endNow')}
          </Button>
          <Button type="button" data-autofocus="" onClick={onClose}>
            {tDialog('cancel')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};

/** « Fichier ouvert - Avertissement de sécurité », pour ce qui vient d'Internet. */
const Untrusted: React.FC<Of<'untrusted'>> = ({ notice, onClose }) => {
  const { t } = useTranslation('Programs', { keyPrefix: 'untrusted' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [asksAgain, setAsksAgain] = React.useState(true);
  const { path, file, run } = notice;
  const confirm = () => {
    onClose();
    if (!asksAgain) {
      try {
        useFsStore.getState().setAttributes(path, { fromInternet: undefined });
      } catch {
        // Disque en lecture seule : la question reviendra.
      }
    }
    run();
  };
  return (
    <Dialog title={t('title')} onClose={onClose}>
      <div className={styles.untrusted}>
        <p>{t('question')}</p>
        <div className={styles.file}>
          <img src={file.icon} alt="" width={32} height={32} />
          <dl>
            <dt>{t('name')}</dt>
            <dd>{getBaseName(path)}</dd>
            <dt>{t('publisher')}</dt>
            <dd>
              <b>{t('unknown')}</b>
            </dd>
            <dt>{t('kind')}</dt>
            <dd>{t('application')}</dd>
            <dt>{t('from')}</dt>
            <dd>{path.slice(0, path.lastIndexOf('\\'))}</dd>
          </dl>
        </div>
        <div className={styles.buttons}>
          <Button type="button" onClick={confirm}>
            {t('run')}
          </Button>
          <Button type="button" data-autofocus="" onClick={onClose}>
            {tDialog('cancel')}
          </Button>
        </div>
        <Checkbox label={t('always')} checked={asksAgain} onChange={({ target }) => setAsksAgain(target.checked)} />
        <div className={styles.advice}>
          <img src={WarningIcon} alt="" width={32} height={32} />
          <p>{t('advice')}</p>
        </div>
      </div>
    </Dialog>
  );
};

/** Boîtes de Windows au sujet des programmes ; elles restent quand la fenêtre est figée. */
export const ProgramNotices: React.FC = () => {
  const { notices, close } = useProgramNoticesStore();
  return (
    <>
      {notices.map((notice) => {
        const onClose = () => close(notice);
        if (notice.type === 'crash') return <Crash key={`crash-${notice.pid}`} notice={notice} onClose={onClose} />;
        if (notice.type === 'endProgram') return <EndProgram key={`end-${notice.pid}`} notice={notice} onClose={onClose} />;
        return <Untrusted key={`untrusted-${notice.path}`} notice={notice} onClose={onClose} />;
      })}
    </>
  );
};
