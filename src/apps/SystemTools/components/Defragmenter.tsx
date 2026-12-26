import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import { formatDiskSize, LocalDiskIcon, systemFileSystem, VIRTUAL_DRIVES } from '@/apps/Explorer/model';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { startWork } from '@/common/machine/activity';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { noteMoment, tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Cluster, defragmentedMap, diskMap, fragmentation, tidyMap } from '../defrag';

const DAY = 86_400_000;
/** Part des fichiers fragmentés, qui remonte un peu chaque jour après une défragmentation. */
const WORST = 0.42;
const ANALYSIS_MS = 3500;
const DEFRAGMENT_MS = 45_000;
const TICK_MS = 150;
const LEGEND: Cluster[] = ['fragmented', 'contiguous', 'system', 'free'];

const useDefragStore = createSettingsStore<{ lastRun: number | null }>('mid-2000-pc-defrag-v1', { lastRun: null });

type Work = { kind: 'analyze' | 'defragment'; progress: number; isPaused: boolean };

const DiskMap: React.FC<{ map: Cluster[] | null; label: string }> = ({ map, label }) => (
  <>
    <div>{label}</div>
    <div className={styles.map} role="img" aria-label={label}>
      {map?.map((cluster, index) => (
        <span key={index} className={styles[cluster]} />
      ))}
    </div>
  </>
);

/** Défragmenteur de disque (`dfrg.msc`). */
export const DefragmenterMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('SystemTools', { keyPrefix: 'defrag' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { settings, change } = useDefragStore();
  const drive = VIRTUAL_DRIVES.find(({ totalBytes }) => totalBytes)!;
  const { totalBytes = 1, freeBytes = 0 } = drive;
  const { lastRun } = settings;
  const before = useMemo(() => {
    const age = lastRun === null ? 1 : Math.min(1, (systemNow() - lastRun) / (DAY * 30));
    const map = diskMap(7, 1 - freeBytes / totalBytes, WORST * Math.max(0, age));
    return age < 0.02 ? tidyMap(map) : map;
  }, [lastRun, freeBytes, totalBytes]);
  const [isAnalyzed, setIsAnalyzed] = useState(false);
  const [after, setAfter] = useState<Cluster[] | null>(null);
  const [work, setWork] = useState<Work | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isRunning = work !== null && !work.isPaused;
  const kind = work?.kind;
  useEffect(() => {
    if (!isRunning) return;
    const step = TICK_MS / (kind === 'analyze' ? ANALYSIS_MS : DEFRAGMENT_MS);
    const timer = window.setInterval(() => setWork((current) => current && { ...current, progress: Math.min(1, current.progress + step) }), TICK_MS);
    return () => window.clearInterval(timer);
  }, [isRunning, kind]);
  useEffect(() => (isRunning ? startWork(kind === 'analyze' ? 'analysis' : 'defrag') : undefined), [isRunning, kind]);

  useEffect(() => {
    if (!work || work.progress < 1) return;
    setWork(null);
    setIsAnalyzed(true);
    if (work.kind === 'analyze') {
      setMessage(t(fragmentation(before) > 0.1 ? 'shouldDefragment' : 'noNeed'));
      return;
    }
    setAfter(tidyMap(before));
    setMessage(t('done'));
    noteMoment('defrag');
    tried('defragmenter');
  }, [work, before, t]);

  const start = (next: Work['kind']) => () => {
    setAfter(null);
    if (next === 'analyze') setIsAnalyzed(false);
    setWork({ kind: next, progress: 0, isPaused: false });
  };
  const analyzed = work?.kind === 'analyze' ? before.map((cluster, index) => (index < work.progress * before.length ? cluster : 'free')) : null;
  const status = work ? t(work.isPaused ? 'paused' : work.kind === 'analyze' ? 'analyzing' : 'defragmenting') : after ? t('defragmented') : isAnalyzed ? t('analyzed') : '';
  const percent = work && Math.floor(work.progress * 100);

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          { label: t('file'), items: [{ label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) }] },
          {
            label: t('action'),
            items: [
              { label: t('analyze'), disabled: work !== null, onClick: start('analyze') },
              { label: t('defragment'), disabled: work !== null, onClick: start('defragment') },
            ],
          },
        ]}
      />
      <div className={styles.body}>
        <div className={`${styles.table} ${styles.volumes}`}>
          <table>
            <thead>
              <tr>
                {['volume', 'session', 'fileSystem', 'capacity', 'free', 'freePercent'].map((column) => (
                  <th key={column}>{t(column)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr aria-selected="true">
                <td>
                  <img src={LocalDiskIcon} alt="" />
                  (C:)
                </td>
                <td>{status}</td>
                <td>{systemFileSystem()}</td>
                <td>{formatDiskSize(totalBytes)}</td>
                <td>{formatDiskSize(freeBytes)}</td>
                <td>{(freeBytes / totalBytes).toLocaleString(i18n.language, { style: 'percent' })}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <DiskMap label={t('before')} map={analyzed ?? (isAnalyzed || work ? before : null)} />
        <DiskMap label={t('after')} map={work?.kind === 'defragment' ? defragmentedMap(before, work.progress) : after} />
        <div className={styles.row}>
          <Button disabled={work !== null} onClick={start('analyze')}>{t('analyze')}</Button>
          <Button disabled={work !== null} onClick={start('defragment')}>{t('defragment')}</Button>
          <Button disabled={!work} onClick={() => setWork((current) => current && { ...current, isPaused: !current.isPaused })}>
            {t(work?.isPaused ? 'resume' : 'pause')}
          </Button>
          <Button disabled={!work} onClick={() => setWork(null)}>{t('stop')}</Button>
        </div>
        <div className={styles.legend}>
          {LEGEND.map((cluster) => (
            <span key={cluster}>
              <i className={styles[cluster]} />
              {t(`cluster.${cluster}`)}
            </span>
          ))}
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem>{work ? t('progress', { status, percent }) : status}</StatusBarItem>
      </WindowStatusBar>
      {message && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="info"
          message={message}
          confirmLabel={tDialog('ok')}
          onConfirm={() => {
            // Le disque n'est « rangé » qu'une fois le résultat lu : la carte d'avant reste visible jusque-là.
            if (after) change({ lastRun: systemNow() });
            setMessage(null);
          }}
        />
      )}
    </div>
  );
};
