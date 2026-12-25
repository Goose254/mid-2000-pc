import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import { formatDiskSize, RECYCLE_ICONS } from '@/apps/Explorer/model';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { FsNode, useFsStore } from '@/common/fs';
import { emptyRecycleBin } from '@/common/fs/operations';
import { startWork } from '@/common/machine/activity';
import { useAppsStore } from '@/common/stores/appsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import CleanupIcon from '@/assets/icons/cleanup.svg';
import FileIcon from '@/assets/icons/file-blank.svg';
import InternetIcon from '@/assets/icons/internet-explorer.svg';
import panel from '@/apps/Panels/components/panels.module.scss';

/** Taille moyenne d'une page du Web de l'époque, images comprises. */
const PAGE_BYTES = 86_000;
/** Fichiers temporaires que Windows accumule en un jour. */
const DAILY_BYTES = 1_400_000;
const DAY = 86_400_000;
const WORK_MS = 2200;

const useCleanupStore = createSettingsStore<{ lastRun: number | null }>('mid-2000-pc-cleanup-v1', { lastRun: null });

const sizeOf = (node: FsNode): number => (node.type === 'file' ? node.size : node.children.reduce((sum, child) => sum + sizeOf(child), 0));

type Category = 'internet' | 'recycleBin' | 'temporary';

/** Nettoyage de disque (`cleanmgr.exe`). La Corbeille y est vraiment vidée. */
export const DiskCleanupMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'cleanup' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const trash = useFsStore((state) => state.trash);
  const visits = useWebStore((state) => state.visits);
  const [{ lastRun }] = useState(() => useCleanupStore.getState().settings);
  const [checked, setChecked] = useState<Category[]>(['internet', 'temporary']);
  const [selected, setSelected] = useState<Category>('internet');
  const [stage, setStage] = useState<'scanning' | 'choosing' | 'confirming' | 'cleaning'>('scanning');
  const [progress, setProgress] = useState(0);
  const isWorking = stage === 'scanning' || stage === 'cleaning';
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const sizes: Record<Category, number> = {
    internet: visits.filter(({ time }) => time > (lastRun ?? 0)).length * PAGE_BYTES,
    recycleBin: trash.reduce((sum, { node }) => sum + sizeOf(node), 0),
    temporary: Math.round(Math.min(40, lastRun === null ? 24 : (systemNow() - lastRun) / DAY) * DAILY_BYTES),
  };
  const icons: Record<Category, string> = { internet: InternetIcon, recycleBin: RECYCLE_ICONS[16], temporary: FileIcon };
  const freed = checked.reduce((sum, category) => sum + sizes[category], 0);

  // Le calcul tient dans une petite boîte, le choix des fichiers dans une grande.
  useLayoutEffect(() => {
    useWindowsStore.getState().setWindowSize(windowId, { width: 390, height: isWorking ? 125 : 470 });
  }, [windowId, isWorking]);

  useEffect(() => {
    if (!isWorking) return;
    const timer = window.setInterval(() => setProgress((current) => Math.min(1, current + 100 / WORK_MS)), 100);
    return () => window.clearInterval(timer);
  }, [isWorking]);
  useEffect(() => (isWorking ? startWork('analysis') : undefined), [isWorking]);

  useEffect(() => {
    if (progress < 1) return;
    setProgress(0);
    if (stage === 'scanning') {
      setStage('choosing');
      return;
    }
    if (checked.includes('recycleBin') && trash.length > 0) emptyRecycleBin();
    tried('nettoyage-de-disque');
    if (checked.includes('internet') || checked.includes('temporary')) useCleanupStore.getState().change({ lastRun: systemNow() });
    useWindowsStore.getState().closeWindow(windowId);
  }, [progress, stage, checked, trash, windowId]);

  if (isWorking) {
    return (
      <div className={styles.body}>
        <div className={styles.row}>
          <img src={CleanupIcon} width={32} height={32} alt="" />
          <p>{t(stage)}</p>
        </div>
        <div className={styles.row}>
          <div className={styles.progress} style={{ flex: 1 }} role="progressbar" aria-valuenow={Math.round(progress * 100)}>
            <div style={{ width: `${progress * 100}%` }} />
          </div>
          <Button onClick={close}>{tDialog('cancel')}</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SheetWindow
        windowId={windowId}
        hasChanges={false}
        onApply={() => {
          setStage('confirming');
          // La feuille reste ouverte derrière la question.
          return false;
        }}
        tabs={[
          {
            label: t('tab'),
            content: (
              <div className={panel.panel}>
                <div className={panel.intro}>
                  <img src={CleanupIcon} alt="" />
                  <p>{t('intro', { size: formatDiskSize(sizes.internet + sizes.recycleBin + sizes.temporary) })}</p>
                </div>
                <div>{t('toDelete')}</div>
                <div className={`${panel.list} ${panel.short}`} role="listbox">
                  {(Object.keys(sizes) as Category[]).map((category) => (
                    <div key={category} role="option" aria-selected={category === selected} onPointerDown={() => setSelected(category)}>
                      <Checkbox
                        label={
                          <>
                            <img src={icons[category]} width={16} height={16} alt="" style={{ display: 'inline', verticalAlign: -4, marginRight: 4 }} />
                            {t(`${category}.name`)}
                          </>
                        }
                        checked={checked.includes(category)}
                        onChange={({ target }) => setChecked(target.checked ? [...checked, category] : checked.filter((other) => other !== category))}
                      />
                      <span>{formatDiskSize(sizes[category])}</span>
                    </div>
                  ))}
                </div>
                <div className={panel.row}>
                  <span>{t('total')}</span>
                  <span>{formatDiskSize(freed)}</span>
                </div>
                <fieldset>
                  <legend>{t('description')}</legend>
                  <p>{t(`${selected}.note`)}</p>
                  <Button
                    style={{ alignSelf: 'flex-end' }}
                    disabled={selected !== 'recycleBin'}
                    onClick={() => void useAppsStore.getState().launchApp('explorer.exe', { location: { kind: 'trash' } } satisfies ExplorerLaunchArgs)}
                  >
                    {t('view')}
                  </Button>
                </fieldset>
              </div>
            ),
          },
        ]}
      />
      {stage === 'confirming' && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="question"
          message={t('confirm')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => setStage('cleaning')}
          cancelLabel={tDialog('no')}
          onCancel={() => setStage('choosing')}
        />
      )}
    </>
  );
};
