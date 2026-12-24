import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { useComputerStore } from '@/common/stores/computerStore';
import { clearLog, EventLog, EventType, LoggedEvent, useEventLogStore } from '@/common/stores/eventLogStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import ErrorIcon from '@/assets/icons/event-error.png';
import InfoIcon from '@/assets/icons/event-info.png';
import SuccessIcon from '@/assets/icons/event-success.png';
import WarningIcon from '@/assets/icons/event-warning.png';
import PropertiesIcon from '@/assets/console/properties.png';
import { ConsoleFrame, SnapInProps } from './ConsoleFrame';

const ICONS: Record<EventType, string> = { info: InfoIcon, warning: WarningIcon, error: ErrorIcon, success: SuccessIcon };
const COLUMNS = ['type', 'date', 'time', 'source', 'category', 'event', 'user', 'computer'];

/** Un journal de l'Observateur d'événements (`eventvwr.msc`). */
export const EventViewer: React.FC<SnapInProps & { log: EventLog }> = ({ windowId, tree, log }) => {
  const { t, i18n } = useTranslation('Administration');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const events = useEventLogStore((state) => state.settings.events).filter((event) => event.log === log);
  const computer = useComputerStore((state) => state.name);
  const user = useCurrentUser()?.name ?? '';
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const index = events.findIndex(({ id }) => id === selectedId);
  const selected = events[index] as LoggedEvent | undefined;

  // « System Error » : la trace d'un écran bleu.
  useEffect(() => {
    if (isOpen && selected?.source === 'System Error') tried('observateur-trace-ecran-bleu');
  }, [isOpen, selected]);

  const dateOf = ({ time }: LoggedEvent) => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(time);
  const timeOf = ({ time }: LoggedEvent) => new Intl.DateTimeFormat(i18n.language, { timeStyle: 'medium' }).format(time);
  const userOf = (event: LoggedEvent) => (event.log === 'security' ? user : t('events.none'));
  const messageOf = ({ message, values }: LoggedEvent) =>
    t(`event.${message}`, { ...values, service: values.service && t(`service.${values.service}.name`), computer, interpolation: { escapeValue: false } });

  const actions = [
    { label: t('events.clear'), disabled: events.length === 0, onClick: () => clearLog(log) },
    null,
    { label: t('console.properties'), icon: PropertiesIcon, isStandard: true, disabled: !selected, onClick: () => setIsOpen(true) },
  ];
  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === 'Enter' && selected) setIsOpen(true);
    if (!step || events.length === 0) return;
    event.preventDefault();
    setSelectedId(events[Math.min(events.length - 1, Math.max(0, index + step))].id);
  };

  return (
    <ConsoleFrame windowId={windowId} tree={tree} actions={actions}>
      <div className={styles.eventsHeader}>
        <b>{t(`events.log.${log}`)}</b> {t('events.count', { count: events.length })}
      </div>
      <div className={styles.list} tabIndex={0} onKeyDown={move}>
        <table>
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column}>{t(`events.column.${column}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} aria-selected={event.id === selectedId} onMouseDown={() => setSelectedId(event.id)} onDoubleClick={() => setIsOpen(true)}>
                <td>
                  <img src={ICONS[event.type]} alt="" />
                  {t(`events.type.${event.type}`)}
                </td>
                <td>{dateOf(event)}</td>
                <td>{timeOf(event)}</td>
                <td>{event.source}</td>
                <td>{t('events.noCategory')}</td>
                <td>{event.code}</td>
                <td>{userOf(event)}</td>
                <td>{computer}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && <p className={styles.empty}>{t('events.empty')}</p>}
      </div>

      {isOpen && selected && (
        <Dialog windowId={windowId} title={t('events.propertiesTitle')} onClose={() => setIsOpen(false)}>
          <div className={styles.event}>
            <div>
              <dl className={styles.properties}>
                <dt>{t('events.column.date')} :</dt>
                <dd>{dateOf(selected)}</dd>
                <dt>{t('events.column.time')} :</dt>
                <dd>{timeOf(selected)}</dd>
                <dt>{t('events.column.type')} :</dt>
                <dd>{t(`events.type.${selected.type}`)}</dd>
                <dt>{t('events.column.source')} :</dt>
                <dd>{selected.source}</dd>
                <dt>{t('events.column.event')} :</dt>
                <dd>{selected.code}</dd>
                <dt>{t('events.column.user')} :</dt>
                <dd>{userOf(selected)}</dd>
                <dt>{t('events.column.computer')} :</dt>
                <dd>{computer}</dd>
              </dl>
              <div className={styles.eventMoves}>
                <Button aria-label={t('events.previous')} disabled={index <= 0} onClick={() => setSelectedId(events[index - 1].id)}>▲</Button>
                <Button aria-label={t('events.next')} disabled={index >= events.length - 1} onClick={() => setSelectedId(events[index + 1].id)}>▼</Button>
              </div>
            </div>
            <span>{t('services.description')}</span>
            <div className={styles.eventText} tabIndex={0}>{messageOf(selected)}</div>
            <div className={styles.buttons}>
              <Button autoFocus onClick={() => setIsOpen(false)}>{tDialog('ok')}</Button>
            </div>
          </div>
        </Dialog>
      )}
    </ConsoleFrame>
  );
};
