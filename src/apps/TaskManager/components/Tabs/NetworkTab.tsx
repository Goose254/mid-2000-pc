import React, { useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './NetworkTab.module.scss';

import { useTaskManagerStore } from '../../stores/taskManagerStore';
import { GraphCanvas } from './PerfCanvas';
import { TabTable } from './TabTable';

interface Adapter {
  id: string;
  /** Utilisation du réseau, en pourcentage. */
  usage: number;
}

const columnHelper = createColumnHelper<Adapter>();

export const TaskManagerNetworkTab: React.FC = () => {
  const { t } = useTranslation('TaskManager');
  const netHistory = useTaskManagerStore((state) => state.netHistory);
  const tick = useTaskManagerStore((state) => state.tickCount);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const usage = netHistory[netHistory.length - 1] ?? 0;
  const adapters = useMemo<Adapter[]>(() => [{ id: 'lan', usage }], [usage]);

  const columns = useMemo(
    () => [
      columnHelper.display({ id: 'adapter', header: t('network.adapter'), cell: () => t('network.lan'), size: 142 }),
      columnHelper.accessor('usage', {
        header: t('network.usage'),
        cell: (info) => t('units.percent', { value: info.getValue() }),
        size: 115,
      }),
      columnHelper.display({ id: 'speed', header: t('network.speed'), cell: () => t('network.linkSpeed'), size: 112 }),
      columnHelper.display({ id: 'state', header: t('network.state'), cell: () => t('network.operational'), size: 80 }),
    ],
    [t]
  );

  return (
    <div className={styles.netContent}>
      <fieldset className={styles.box}>
        <legend>{t('network.lan')}</legend>
        <GraphCanvas history={netHistory} tick={tick} color="#ffff00" className={styles.graphCanvas} />
      </fieldset>
      <TabTable
        data={adapters}
        columns={columns}
        getRowId={(adapter) => adapter.id}
        selectedId={selectedId}
        onSelect={setSelectedId}
        className={styles.tableContainer}
      />
    </div>
  );
};
