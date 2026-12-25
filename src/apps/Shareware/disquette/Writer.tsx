import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './writer.module.scss';

import { askMedium } from '@/apps/Drives/actions';
import { mediumName } from '@/apps/Drives/mediumName';
import { FsNode, isKolibriDisk, mediumIn, useFsStore } from '@/common/fs';
import { FLOPPY_SECTORS } from '@/common/fs/fat12';
import { bootOrder, loadCmos } from '@/common/bios/cmos';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { playSound } from '@/common/sound/playSound';
import { useSystemStore } from '@/common/stores/systemStore';
import { useProgress } from '@/common/utils/useProgress';
import { Button } from '@/components/atoms/Button/Button';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { MessageBox, MessageIcon } from '@/components/organisms/Dialog/MessageBox';
import { sharewareText } from '../texts';
import { kolibriImage } from './assets';
import { Disc } from './Disc';
import { julienFiles, ownersOf, originalsOf } from './floppy';

/** Le temps d'écrire quatre-vingts pistes sur deux faces, puis de les relire. */
const WRITE_MS = 9000;
const VERIFY_MS = 4000;
const SIDE_SECTORS = 18;
const LABEL = 'KOLIBRI';

interface Copy {
  files: FsNode[];
  owners: (string | null)[];
}

interface Job extends Copy {
  mediumId: string;
}

interface Message {
  icon: MessageIcon;
  text: string;
  onConfirm?: () => void;
}

const prepare = async (): Promise<Copy> => {
  const image = await kolibriImage();
  const files = julienFiles(image, sharewareText('disquette.note'));
  return { files, owners: ownersOf(files, originalsOf(image)) };
};

/** `disquette.exe` : écrit KolibriOS sur la disquette du lecteur A:, piste après piste. */
export const Writer: React.FC<{ windowId: string; name: string; onQuit: () => void }> = ({ windowId, name, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'disquette.writer' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const medium = useFsStore((state) => mediumIn(state.media, 'A:'));
  const [copy, setCopy] = useState<Copy | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  /** Disquette que l'on vient d'écrire. */
  const [doneId, setDoneId] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    // De quoi montrer ce que porte une disquette déjà écrite, et ne pas attendre au moment d'écrire.
    prepare().then((ready) => isMounted.current && setCopy(ready), () => undefined);
    return () => {
      isMounted.current = false;
    };
  }, []);

  const progress = useProgress(job !== null, WRITE_MS + VERIFY_MS, () => {
    if (!job) return;
    useFsStore.getState().formatDrive('A:', LABEL, job.files);
    setJob(null);
    setDoneId(job.mediumId);
    playSound('ding');
  });

  useEffect(() => {
    if (!job) return;
    playDriveNoise('floppy');
    const timer = window.setInterval(() => playDriveNoise('floppy'), 1400);
    return () => window.clearInterval(timer);
  }, [job]);

  // Sortie du lecteur : la suite n'a nulle part où s'écrire.
  const mediumId = medium?.id;
  useEffect(() => {
    if (!job || job.mediumId === mediumId) return;
    setJob(null);
    setMessage({ icon: 'error', text: t('removed') });
  }, [job, mediumId, t]);

  const write = async () => {
    const inserted = mediumIn(useFsStore.getState().media, 'A:');
    if (!inserted) return;
    try {
      const ready = copy ?? (await prepare());
      if (!isMounted.current) return;
      setCopy(ready);
      setDoneId(null);
      // Dès la première piste, il ne reste rien de lisible de l'ancien contenu.
      useFsStore.getState().rewriteMedium(inserted.id, null);
      setJob({ ...ready, mediumId: inserted.id });
    } catch {
      if (isMounted.current) setMessage({ icon: 'error', text: t('noImage') });
    }
  };
  const start = () => {
    const count = medium?.root?.children.length ?? 0;
    if (count === 0) void write();
    else setMessage({ icon: 'warning', text: t('erase', { name: medium && mediumName(medium), interpolation: { escapeValue: false } }), onConfirm: () => void write() });
  };

  const isWriting = progress * (WRITE_MS + VERIFY_MS) < WRITE_MS;
  const sector = Math.min(FLOPPY_SECTORS - 1, Math.floor((isWriting ? (progress * (WRITE_MS + VERIFY_MS)) / WRITE_MS : (progress * (WRITE_MS + VERIFY_MS) - WRITE_MS) / VERIFY_MS) * FLOPPY_SECTORS));
  const isReady = medium !== null && isKolibriDisk(medium);
  const startsHere = bootOrder(loadCmos())[0] === 'Floppy';

  let status = medium ? t('inDrive', { name: mediumName(medium), interpolation: { escapeValue: false } }) : t('empty');
  if (job) status = t(isWriting ? 'writing' : 'verifying', { track: Math.floor(sector / SIDE_SECTORS / 2), side: Math.floor(sector / SIDE_SECTORS) % 2 });
  else if (isReady) status = t(startsHere ? 'ready' : 'readyLater');

  return (
    <div className={styles.writer}>
      <div className={styles.top}>
        <Disc owners={job || isReady ? (job ?? copy)?.owners ?? null : null} written={job && isWriting ? sector : FLOPPY_SECTORS} head={job ? sector : null} isMissing={!medium} />
        <div>
          <h2>{t('system')}</h2>
          <p>{t('about')}</p>
          <p className={styles.small}>{t('safe')}</p>
        </div>
      </div>
      <ProgressBar value={job ? progress : medium?.id === doneId ? 1 : 0} label={name} />
      <p className={styles.status} role="status">{status}</p>
      <p className={styles.file}>{job?.owners[sector] ?? ''}</p>
      <div className={styles.buttons}>
        <Button disabled={job !== null} onClick={() => askMedium('A:')}>{t(medium ? 'change' : 'insert')}</Button>
        <span />
        {isReady && !job && <Button data-autofocus="" onClick={() => useSystemStore.getState().requestRestart()}>{t('restart')}</Button>}
        <Button disabled={!medium || job !== null} onClick={start}>{t(isReady ? 'again' : 'write')}</Button>
        <Button onClick={job ? () => setJob(null) : onQuit}>{job ? tDialog('cancel') : t('close')}</Button>
      </div>
      {message && (
        <MessageBox
          windowId={windowId}
          title={name}
          icon={message.icon}
          message={message.text}
          confirmLabel={tDialog('ok')}
          onConfirm={() => {
            setMessage(null);
            message.onConfirm?.();
          }}
          cancelLabel={message.onConfirm && tDialog('cancel')}
          onCancel={() => setMessage(null)}
        />
      )}
    </div>
  );
};
