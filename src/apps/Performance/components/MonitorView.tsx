import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './performance.module.scss';

import { fontStyle } from '@/apps/Notepad/font';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { scaleOf } from '../monitor';
import { perfIcon } from '../nodes';
import { byObject } from '../report';
import { formatDuration, formatScale, formatValue } from '../samples';
import type { Monitor } from '../useMonitor';
import { Chart, LineSample } from './Chart';
import { ListBox } from './ListBox';

export interface ToolButton {
  id: string;
  onClick: () => void;
  isPressed?: boolean;
  disabled?: boolean;
}

/** Rapport : les valeurs en toutes lettres, un tableau par objet. */
const Report: React.FC<{ monitor: Monitor; onOpen: () => void }> = ({ monitor, onOpen }) => {
  const { i18n } = useTranslation();
  const { counters, computer, nameOf, valueOf, selected, setSelected } = monitor;
  return (
    <div className={styles.report}>
      {counters.length > 0 && <strong>{`\\\\${computer}`}</strong>}
      {byObject(counters).map(({ objectId, instances, counterIds }) => (
        <table key={objectId}>
          <thead>
            <tr>
              <th>{nameOf(objectId)}</th>
              {instances.map((instance) => <th key={instance}>{instance}</th>)}
            </tr>
          </thead>
          <tbody>
            {counterIds.map((counterId) => (
              <tr key={counterId}>
                <td>{nameOf(counterId)}</td>
                {instances.map((instance) => {
                  const tracked = counters.find((other) => other.objectId === objectId && other.counterId === counterId && other.instance === instance);
                  const value = tracked ? valueOf(tracked.key) : null;
                  return (
                    <td key={instance} data-selected={tracked && tracked.key === selected ? '' : undefined} onMouseDown={() => tracked && setSelected(tracked.key)} onDoubleClick={onOpen}>
                      {value !== null && formatValue(value, i18n.language)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
};

interface MonitorViewProps {
  monitor: Monitor;
  /** Boutons, `null` pour un séparateur. */
  buttons: (ToolButton | null)[];
  /** Ouvre les propriétés sur les données. */
  onOpen: () => void;
  onMenu: (event: React.MouseEvent) => void;
}

/** Contrôle du Moniteur système : barre d'outils, dessin, valeurs et légende. */
export const MonitorView: React.FC<MonitorViewProps> = ({ monitor, buttons, onOpen, onMenu }) => {
  const { t, i18n } = useTranslation('Performance');
  const { settings, counters, samples, selected, setSelected, valueOf, statistics, isHighlighted, duration, nameOf, computer } = monitor;
  const { colors, font } = settings;
  const values = selected ? statistics(selected) : null;
  const shown = values && {
    last: formatValue(values.last, i18n.language),
    average: formatValue(values.average, i18n.language),
    minimum: formatValue(values.minimum, i18n.language),
    maximum: formatValue(values.maximum, i18n.language),
  };

  return (
    <div
      className={styles.monitor}
      data-flat={!settings.is3d || undefined}
      data-border={settings.hasBorder || undefined}
      style={{ background: colors.control, color: colors.text, ...(font ? fontStyle(font) : {}) }}
      onContextMenu={onMenu}
    >
      {settings.showsToolbar && (
        <WindowToolbar className={styles.tools} role="toolbar" aria-label={t('toolbar.label')}>
          {buttons.map((button, index) =>
            button === null ? (
              <i key={index} />
            ) : (
              <WindowToolbarButton
                key={button.id}
                icon={perfIcon(button.id)}
                title={t(`toolbar.${button.id}`)}
                aria-label={t(`toolbar.${button.id}`)}
                aria-pressed={button.isPressed}
                disabled={button.disabled}
                onClick={button.onClick}
              />
            )
          )}
        </WindowToolbar>
      )}
      {settings.display === 'report' ? (
        <Report monitor={monitor} onOpen={onOpen} />
      ) : (
        <Chart settings={settings} counters={counters} samples={samples} valueOf={valueOf} selected={selected} isHighlighted={isHighlighted} label={t('tree.monitor')} onSelect={setSelected} onOpen={onOpen} />
      )}
      {settings.display !== 'report' && settings.showsValueBar && (
        <dl className={styles.values}>
          {(['last', 'average', 'minimum', 'maximum'] as const).map((key) => (
            <div key={key}>
              <dt>{t(`stats.${key}`)}</dt>
              <dd>{shown?.[key] ?? '0'}</dd>
            </div>
          ))}
          {settings.display === 'graph' && (
            <div>
              <dt>{t('stats.duration')}</dt>
              <dd>{formatDuration(duration)}</dd>
            </div>
          )}
        </dl>
      )}
      {settings.display !== 'report' && settings.showsLegend && (
        <div className={styles.legend}>
          <div className={styles.legendRow} aria-hidden="true">
            {(['color', 'scale', 'counter', 'instance', 'parent', 'object', 'computer'] as const).map((key) => <span key={key}>{t(`legend.${key}`)}</span>)}
          </div>
          <ListBox
            label={t('properties.legend')}
            items={counters.map((tracked) => ({
              id: tracked.key,
              label: (
                <span className={styles.legendRow}>
                  <span><LineSample tracked={tracked} /></span>
                  <span>{formatScale(scaleOf(tracked), i18n.language)}</span>
                  <span>{nameOf(tracked.counterId)}</span>
                  <span>{tracked.instance || '---'}</span>
                  <span>---</span>
                  <span>{nameOf(tracked.objectId)}</span>
                  <span>{`\\\\${computer}`}</span>
                </span>
              ),
            }))}
            selected={selected ? [selected] : []}
            onSelect={([key]) => setSelected(key)}
            onOpen={onOpen}
          />
        </div>
      )}
    </div>
  );
};
