import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './PerformanceTab.module.scss';

import { useTaskManagerStore } from '../../stores/taskManagerStore';
import { formatNumber, formatMo } from '../../utils/processMetrics';
import { GaugeCanvas, GraphCanvas, KERNEL_COLOR } from './PerfCanvas';

/** Ligne « libellé : valeur » d'un encadré de compteurs. */
const CounterLine: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className={styles.counterLine}>
    <span>{label}</span>
    <span className={styles.counterValue}>{value}</span>
  </div>
);

export const TaskManagerPerformanceTab: React.FC = () => {
  const { t } = useTranslation('TaskManager');
  const metrics = useTaskManagerStore((state) => state.metrics);
  const cpuHistory = useTaskManagerStore((state) => state.cpuHistory);
  const pfHistory = useTaskManagerStore((state) => state.pfHistory);
  const tick = useTaskManagerStore((state) => state.tickCount);
  const commitPeakKo = useTaskManagerStore((state) => state.commitPeakKo);

  const kernelTimes = useTaskManagerStore((state) => state.options.kernelTimes);
  // Le noyau prend à peu près le tiers du temps d'une machine au repos.
  const kernel = (usage: number) => Math.round(usage * 0.35);

  const pfUsage = (metrics.commitTotalKo / metrics.commitLimitKo) * 100;
  const kernelTotalKo = metrics.kernelPagedKo + metrics.kernelNonPagedKo;

  return (
    <div className={styles.perfContent}>
      <div className={styles.graphRow}>
        <fieldset className={`${styles.box} ${styles.gaugeBox}`}>
          <legend>{t('performance.cpuUsage')}</legend>
          <GaugeCanvas value={metrics.cpuUsage} kernel={kernelTimes ? kernel(metrics.cpuUsage) : 0} label={t('units.percent', { value: metrics.cpuUsage })} className={styles.gaugeCanvas} />
        </fieldset>
        <fieldset className={`${styles.box} ${styles.graphBox}`}>
          <legend>{t('performance.cpuHistory')}</legend>
          <GraphCanvas
            traces={[
              { history: cpuHistory, color: '#00ff00' },
              ...(kernelTimes ? [{ history: cpuHistory.map(kernel), color: KERNEL_COLOR }] : []),
            ]}
            tick={tick}
            className={styles.graphCanvas} />
        </fieldset>
      </div>

      <div className={styles.graphRow}>
        <fieldset className={`${styles.box} ${styles.gaugeBox}`}>
          <legend>{t('performance.pageFile')}</legend>
          <GaugeCanvas value={pfUsage} label={formatMo(metrics.commitTotalKo)} className={styles.gaugeCanvas} />
        </fieldset>
        <fieldset className={`${styles.box} ${styles.graphBox}`}>
          <legend>{t('performance.pageFileHistory')}</legend>
          <GraphCanvas traces={[{ history: pfHistory, color: '#ffff00' }]} tick={tick} className={styles.graphCanvas} />
        </fieldset>
      </div>

      <div className={styles.countersRow}>
        <fieldset className={`${styles.box} ${styles.counterBox}`}>
          <legend>{t('performance.totals')}</legend>
          <CounterLine label={t('performance.handles')} value={formatNumber(metrics.totalHandles)} />
          <CounterLine label={t('performance.threads')} value={formatNumber(metrics.totalThreads)} />
          <CounterLine label={t('performance.processes')} value={formatNumber(metrics.processCount)} />
        </fieldset>
        <fieldset className={`${styles.box} ${styles.counterBox}`}>
          <legend>{t('performance.physicalMemory')}</legend>
          <CounterLine label={t('performance.total')} value={formatNumber(metrics.physicalTotalKo)} />
          <CounterLine label={t('performance.available')} value={formatNumber(metrics.physicalAvailableKo)} />
          <CounterLine label={t('performance.systemCache')} value={formatNumber(metrics.systemCacheKo)} />
        </fieldset>
      </div>

      <div className={styles.countersRow}>
        <fieldset className={`${styles.box} ${styles.counterBox}`}>
          <legend>{t('performance.commitCharge')}</legend>
          <CounterLine label={t('performance.total')} value={formatNumber(metrics.commitTotalKo)} />
          <CounterLine label={t('performance.limit')} value={formatNumber(metrics.commitLimitKo)} />
          <CounterLine label={t('performance.peak')} value={formatNumber(commitPeakKo)} />
        </fieldset>
        <fieldset className={`${styles.box} ${styles.counterBox}`}>
          <legend>{t('performance.kernelMemory')}</legend>
          <CounterLine label={t('performance.total')} value={formatNumber(kernelTotalKo)} />
          <CounterLine label={t('performance.paged')} value={formatNumber(metrics.kernelPagedKo)} />
          <CounterLine label={t('performance.nonpaged')} value={formatNumber(metrics.kernelNonPagedKo)} />
        </fieldset>
      </div>
    </div>
  );
};
