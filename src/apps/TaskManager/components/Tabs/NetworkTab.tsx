import React, { useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './NetworkTab.module.scss';

import { LINK_BYTES, NetworkColumn, SENT_SHARE, useTaskManagerStore } from '../../stores/taskManagerStore';
import { formatNumber } from '../../utils/processMetrics';
import { GraphCanvas, Trace } from './PerfCanvas';
import { TabTable } from './TabTable';

interface Adapter {
  id: string;
  /** Utilisation du réseau, en pourcentage. */
  usage: number;
}

/** Échelles du graphe : la plus petite qui contient la courbe. */
const SCALES = [1, 5, 10, 25, 50, 100];

const columnHelper = createColumnHelper<Adapter>();

export const TaskManagerNetworkTab: React.FC = () => {
  const { t, i18n } = useTranslation('TaskManager');
  const netHistory = useTaskManagerStore((state) => state.netHistory);
  const tick = useTaskManagerStore((state) => state.tickCount);
  const { autoScale, showScale, cumulative, bytesSent, bytesReceived, bytesTotal } = useTaskManagerStore((state) => state.options);
  const visibleColumns = useTaskManagerStore((state) => state.networkColumns);
  const sent = useTaskManagerStore((state) => state.netSent);
  const received = useTaskManagerStore((state) => state.netReceived);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const usage = netHistory[netHistory.length - 1] ?? 0;
  const adapters = useMemo<Adapter[]>(() => [{ id: 'lan', usage }], [usage]);

  const share = (part: number) => netHistory.map((value) => value * part);
  const traces: Trace[] = [
    ...(bytesTotal ? [{ history: netHistory, color: '#00ff00' }] : []),
    ...(bytesReceived ? [{ history: share(1 - SENT_SHARE), color: '#ffff00' }] : []),
    ...(bytesSent ? [{ history: share(SENT_SHARE), color: '#ff0000' }] : []),
  ];
  const peak = Math.max(0, ...traces.flatMap(({ history }) => history));
  const max = (autoScale && SCALES.find((scale) => scale >= peak)) || 100;

  const columns = useMemo(() => {
    const perInterval = Math.round((usage / 100) * LINK_BYTES);
    const percent = (value: number) => t('units.percent', { value: formatNumber(value) });
    const values: Record<NetworkColumn, [value: string, size: number]> = {
      description: [t('network.card'), 170],
      usage: [percent(usage), 115],
      speed: [t('network.linkSpeed'), 100],
      state: [t('network.operational'), 80],
      sentThroughput: [percent(usage * SENT_SHARE), 140],
      receivedThroughput: [percent(usage * (1 - SENT_SHARE)), 135],
      throughput: [percent(usage), 105],
      sent: [formatNumber(cumulative ? sent : perInterval * SENT_SHARE), 95],
      received: [formatNumber(cumulative ? received : perInterval * (1 - SENT_SHARE)), 85],
      bytes: [formatNumber(cumulative ? sent + received : perInterval), 80],
      sentDelta: [formatNumber(perInterval * SENT_SHARE), 165],
      receivedDelta: [formatNumber(perInterval * (1 - SENT_SHARE)), 155],
      bytesDelta: [formatNumber(perInterval), 115],
    };
    return [
      columnHelper.display({ id: 'adapter', header: t('network.adapter'), cell: () => t('network.lan'), size: 142 }),
      ...visibleColumns.map((column) =>
        columnHelper.display({ id: column, header: t(`network.${column}`), cell: () => values[column][0], size: values[column][1] })
      ),
    ];
  }, [t, visibleColumns, usage, cumulative, sent, received]);

  return (
    <div className={styles.netContent}>
      <fieldset className={styles.box}>
        <legend>{t('network.lan')}</legend>
        <div className={styles.graph}>
          {showScale && (
            <div className={styles.scale} aria-hidden="true">
              {[max, max / 2, 0].map((value) => (
                <span key={value}>{t('units.percent', { value: value.toLocaleString(i18n.language) })}</span>
              ))}
            </div>
          )}
          <GraphCanvas traces={traces} max={max} tick={tick} className={styles.graphCanvas} />
        </div>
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
