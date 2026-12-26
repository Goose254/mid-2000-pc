import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './FileJobs.module.scss';

import { entryToItem } from '@/apps/Explorer/items';
import { folderDisplayName, formatDiskSize, formatLongDateTime, pickIcon } from '@/apps/Explorer/model';
import CopyClip from '@/assets/drives/copy.png';
import MoveClip from '@/assets/drives/move.png';
import ReplaceIcon from '@/assets/drives/replace.png';
import { childPath, getBaseName, getParentPath, useFsStore } from '@/common/fs';
import { createShortcuts } from '@/common/fs/operations';
import { FileJob, startTransfer, useFileJobsStore } from '@/common/stores/fileJobsStore';
import { useProgress } from '@/common/utils/useProgress';
import { Button } from '@/components/atoms/Button/Button';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { startWork } from '@/common/machine/activity';
import { playSound } from '@/common/sound/playSound';

/** Un des deux fichiers comparés : icône, taille et date. */
const FileFacts: React.FC<{ path: string; y: number }> = ({ path, y }) => {
  const { t } = useTranslation('common', { keyPrefix: 'fileJobs' });
  const stat = useFsStore.getState().stat(path);
  if (!stat) return null;
  return (
    <>
      <At box={[76, y - 3, 32, 32]}><img src={pickIcon(entryToItem(stat).icons, 32)} width={32} height={32} alt="" /></At>
      <At box={[118, y, 291]}>
        {formatDiskSize(stat.size)}
        <br />
        {t('modified', { date: formatLongDateTime(stat.modifiedAt) })}
      </At>
    </>
  );
};

/** « Confirmer le remplacement du fichier ». */
const ReplaceDialog: React.FC<{ job: FileJob }> = ({ job }) => {
  const { t } = useTranslation('common', { keyPrefix: 'fileJobs' });
  const { answer } = useFileJobsStore.getState();
  const source = job.conflicts[0];
  const name = getBaseName(source);
  const existing = childPath(job.dir, name);
  const isFolder = useFsStore.getState().node(source)?.type === 'folder';
  const isReadOnly = useFsStore.getState().node(existing)?.readOnly;
  useEffect(() => playSound('exclamation'), [source]);
  const height = isFolder ? 151 : 229;
  return (
    <Dialog title={t(isFolder ? 'replaceFolderTitle' : 'replaceTitle')} onClose={() => answer(job.id, 'cancel')} onEnter={() => answer(job.id, 'yes')}>
      <div data-page="">
        <DialogPage isDialog size={[420, height]}>
          <At box={[15, 16, 32, 32]}><img src={ReplaceIcon} width={32} height={32} alt="" /></At>
          {isFolder ? (
            <At box={[62, 16, 343]} className={styles.lines}>{t('folderExists', { name })}</At>
          ) : (
            <>
              <At box={[62, 16, 333]}>{t(isReadOnly ? 'existsReadOnly' : 'exists', { name })}</At>
              <At box={[62, 57, 270]}>{t('replace')}</At>
              <FileFacts path={existing} y={83} />
              <At box={[62, 122, 270]}>{t('with')}</At>
              <FileFacts path={source} y={148} />
            </>
          )}
          <At box={[69, height - 34, 80, 23]}><Button data-autofocus="" onClick={() => answer(job.id, 'yes')}>{t('yes')}</Button></At>
          <At box={[156, height - 34, 80, 23]}><Button disabled={job.conflicts.length < 2} onClick={() => answer(job.id, 'all')}>{t('yesToAll')}</Button></At>
          <At box={[242, height - 34, 80, 23]}><Button onClick={() => answer(job.id, 'no')}>{t('no')}</Button></At>
          <At box={[328, height - 34, 80, 23]}><Button onClick={() => answer(job.id, 'cancel')}>{t('cancel')}</Button></At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

/** Fenêtre « Copie... », avec le papier qui passe d'un dossier à l'autre. */
const ProgressDialog: React.FC<{ job: FileJob; duration: number }> = ({ job, duration }) => {
  const { t } = useTranslation('common', { keyPrefix: 'fileJobs' });
  const { answer, finish } = useFileJobsStore.getState();
  const progress = useProgress(true, duration, () => finish(job.id));
  const current = job.paths[Math.min(job.paths.length - 1, Math.floor(progress * job.paths.length))];
  useEffect(() => startWork('copy'), []);
  const cancel = () => answer(job.id, 'cancel');
  const isMoving = job.op === 'move';
  return (
    <Dialog title={t(isMoving ? 'moving' : 'copying')} onClose={cancel}>
      <div data-page="">
        <DialogPage isDialog size={[375, 136]}>
          <At box={[10, 0, 354, 60]}>
            <div className={isMoving ? styles.move : styles.copy} style={{ backgroundImage: `url("${isMoving ? MoveClip : CopyClip}")` }} />
          </At>
          <At box={[10, 62, 354]} className={styles.name}>{getBaseName(current)}</At>
          <At box={[10, 78, 354]} className={styles.name}>
            {t('fromTo', { from: folderDisplayName(getParentPath(current) ?? current), to: folderDisplayName(job.dir) })}
          </At>
          <At box={[10, 102, 285, 15]}><ProgressBar value={progress} /></At>
          <At box={[10, 120, 288]}>{t('secondsLeft', { count: Math.ceil((duration * (1 - progress)) / 1000) })}</At>
          <At box={[303, 100, 62, 23]}><Button data-autofocus="" onClick={cancel}>{t('cancel')}</Button></At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

/** Copies en cours, questions de remplacement et menu du glissement au bouton droit. */
export const FileJobsLayer: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'fileJobs' });
  const { jobs, dropMenu, setDropMenu } = useFileJobsStore();
  return (
    <>
      {jobs.map((job) => (job.duration === null ? <ReplaceDialog key={job.id} job={job} /> : <ProgressDialog key={job.id} job={job} duration={job.duration} />))}
      {dropMenu && (
        <ContextMenu x={dropMenu.x} y={dropMenu.y} onClose={() => setDropMenu(null)}>
          <MenuItem label={t('copyHere')} onClick={() => startTransfer(dropMenu.paths, dropMenu.dir, 'copy', dropMenu.onDone)} />
          <MenuItem label={t('moveHere')} primary onClick={() => startTransfer(dropMenu.paths, dropMenu.dir, 'move', dropMenu.onDone)} />
          <MenuItem label={t('shortcutHere')} onClick={() => dropMenu.onDone(createShortcuts(dropMenu.paths, dropMenu.dir))} />
          <MenuSeparator />
          <MenuItem label={t('cancel')} />
        </ContextMenu>
      )}
    </>
  );
};
