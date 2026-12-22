import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import { helpItems } from '@/apps/HelpCenter/helpItems';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { activeJob, cancelJobs, changeJob, PrintJob, usePrintJobs } from '@/common/printing/printJobs';
import { togglePrinter, usePrintersStore } from '@/common/stores/printersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { formatSize } from '@/apps/Explorer/model';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

export interface PrintQueueLaunchArgs {
  printerId: string;
}

const COLUMNS = ['document', 'status', 'owner', 'pages', 'size', 'submitted'];

/** File d'attente d'une imprimante : ses documents, et de quoi les suspendre ou les annuler. */
export const PrintQueueMainWindow: React.FC<SingleWindowProps<PrintQueueLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('Panels', { keyPrefix: 'queue' });
  const { t: tCommon } = useTranslation();
  const { settings, change } = usePrintersStore();
  const printer = settings.printers.find(({ id }) => id === args?.printerId) ?? settings.printers[0];
  const allJobs = usePrintJobs((state) => state.jobs);
  const jobs = allJobs.filter(({ printerId }) => printerId === printer?.id);
  const current = printer && !printer.isPaused ? activeJob(jobs, printer.id) : undefined;
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = jobs.find(({ id }) => id === selectedId);
  const [showsStatusBar, setShowsStatusBar] = useState(true);
  const [isConfirming, setIsConfirming] = useState(false);
  const title = printer && `${printer.name}${printer.isPaused ? ` - ${t('paused')}` : ''}`;
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => {
    if (title) useWindowsStore.getState().updateWindow(windowId, { title });
  }, [title, windowId]);

  const statusOf = (job: PrintJob) => (job.isPaused ? t('jobPaused') : job === current ? t('printing') : '');
  const cancelSelected = () => selected && cancelJobs(({ id }) => id === selected.id);
  return (
    <div className={styles.viewer} onKeyDown={(event) => event.key === 'Delete' && cancelSelected()}>
      <MenuBar
        menus={[
          {
            label: t('printer'),
            items: [
              { label: t('setDefault'), mark: printer?.id === settings.defaultId && 'check', disabled: !printer, onClick: () => printer && change({ defaultId: printer.id }) },
              null,
              { label: t('pause'), mark: printer?.isPaused && 'check', disabled: !printer, onClick: () => printer && togglePrinter(printer.id) },
              { label: t('cancelAll'), disabled: jobs.length === 0, onClick: () => setIsConfirming(true) },
              null,
              { label: t('close'), onClick: close },
            ],
          },
          {
            label: t('documentMenu'),
            items: [
              { label: t('pauseJob'), disabled: !selected || selected.isPaused, onClick: () => selected && changeJob(selected.id, { isPaused: true }) },
              { label: t('resumeJob'), disabled: !selected?.isPaused, onClick: () => selected && changeJob(selected.id, { isPaused: false }) },
              { label: t('restartJob'), disabled: !selected, onClick: () => selected && changeJob(selected.id, { isPaused: false, printed: 0 }) },
              null,
              { label: t('cancelJob'), info: t('cancelKey'), disabled: !selected, onClick: cancelSelected },
            ],
          },
          { label: t('view'), items: [{ label: t('statusBar'), mark: showsStatusBar && 'check', onClick: () => setShowsStatusBar(!showsStatusBar) }] },
          { label: tCommon('helpMenu'), items: helpItems(tCommon, 'printing').slice(0, 1) },
        ]}
      />
      <div className={styles.queue}>
        <table>
          <thead>
            <tr>{COLUMNS.map((column) => <th key={column}>{t(column)}</th>)}</tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id} aria-selected={job.id === selectedId} tabIndex={-1} onMouseDown={() => setSelectedId(job.id)}>
                <td>{job.document}</td>
                <td>{statusOf(job)}</td>
                <td>{job.owner}</td>
                <td>{job.printed > 0 ? t('progress', { printed: Math.min(job.printed, job.pages), pages: job.pages }) : job.pages}</td>
                <td>{formatSize('file', job.size)}</td>
                <td>{new Date(job.submitted).toLocaleString(i18n.language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showsStatusBar && (
        <WindowStatusBar>
          <StatusBarItem>{t('documents', { count: jobs.length })}</StatusBarItem>
        </WindowStatusBar>
      )}
      {isConfirming && printer && (
        <MessageBox
          windowId={windowId}
          title={t('cancelTitle')}
          icon="question"
          message={t('confirmCancel', { printer: printer.name })}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => {
            setIsConfirming(false);
            cancelJobs(({ printerId }) => printerId === printer.id);
          }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setIsConfirming(false)}
        />
      )}
    </div>
  );
};
