import { systemNow } from '../utils/systemClock';
import { createSettingsStore } from './settingsStore';

export type EventLog = 'application' | 'security' | 'system';
export type EventType = 'info' | 'warning' | 'error' | 'success';

export interface LoggedEvent {
  id: number;
  log: EventLog;
  type: EventType;
  source: string;
  /** Numéro d'événement, comme 6005. */
  code: number;
  /** Texte `Administration:event.<message>` et ce qui le complète. */
  message: string;
  values: Record<string, string>;
  time: number;
}

const MAX_EVENTS = 200;

/** Journal des événements, le plus récent en tête. */
export const useEventLogStore = createSettingsStore<{ events: LoggedEvent[]; lastId: number }>('mid-2000-pc-events-v1', { events: [], lastId: 0 });

export const logEvent = (log: EventLog, type: EventType, source: string, code: number, message: string, values: Record<string, string> = {}): void => {
  const { settings, change } = useEventLogStore.getState();
  const id = settings.lastId + 1;
  change({ lastId: id, events: [{ id, log, type, source, code, message, values, time: systemNow() }, ...settings.events].slice(0, MAX_EVENTS) });
};

export const clearLog = (log: EventLog): void => {
  const { settings, change } = useEventLogStore.getState();
  change({ events: settings.events.filter((event) => event.log !== log) });
};
