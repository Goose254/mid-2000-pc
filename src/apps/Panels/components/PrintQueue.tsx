import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { togglePrinter, usePrintersStore } from '@/common/stores/printersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';

export interface PrintQueueLaunchArgs {
  printerId: string;
}

const COLUMNS = ['document', 'status', 'owner', 'pages', 'size', 'submitted'];

/** File d'attente d'une imprimante. Rien ne s'y imprime : elle reste vide. */
export const PrintQueueMainWindow: React.FC<SingleWindowProps<PrintQueueLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'queue' });
  const { settings, change } = usePrintersStore();
  const printer = settings.printers.find(({ id }) => id === args?.printerId) ?? settings.printers[0];
  const title = printer && `${printer.name}${printer.isPaused ? ` - ${t('paused')}` : ''}`;
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => {
    if (title) useWindowsStore.getState().updateWindow(windowId, { title });
  }, [title, windowId]);

  return (
    <div className={styles.viewer}>
      <MenuBar
        menus={[
          {
            label: t('printer'),
            items: [
              { label: t('setDefault'), mark: printer?.id === settings.defaultId && 'check', disabled: !printer, onClick: () => printer && change({ defaultId: printer.id }) },
              null,
              { label: t('pause'), mark: printer?.isPaused && 'check', disabled: !printer, onClick: () => printer && togglePrinter(printer.id) },
              { label: t('cancelAll'), disabled: true },
              null,
              { label: t('close'), onClick: close },
            ],
          },
        ]}
      />
      <div className={styles.queue}>
        <table>
          <thead>
            <tr>{COLUMNS.map((column) => <th key={column}>{t(column)}</th>)}</tr>
          </thead>
        </table>
      </div>
      <WindowStatusBar>
        <StatusBarItem>{t('documents')}</StatusBarItem>
      </WindowStatusBar>
    </div>
  );
};
