import { tried } from '../tips/triedStore';
import { createSettingsStore } from './settingsStore';

export interface Printer {
  id: string;
  name: string;
  model: string;
  port: string;
  isPaused: boolean;
}

export const usePrintersStore = createSettingsStore<{ printers: Printer[]; defaultId: string | null }>('mid-2000-pc-printers-v1', {
  printers: [],
  defaultId: null,
});

const { getState } = usePrintersStore;

export const addPrinter = (printer: Omit<Printer, 'id' | 'isPaused'>, isDefault: boolean): void => {
  const { printers, defaultId } = getState().settings;
  const id = String(Date.now());
  tried('installer-imprimante');
  getState().change({ printers: [...printers, { ...printer, id, isPaused: false }], defaultId: isDefault ? id : defaultId ?? id });
};

export const removePrinter = (id: string): void => {
  const { printers, defaultId } = getState().settings;
  const left = printers.filter((printer) => printer.id !== id);
  getState().change({ printers: left, defaultId: defaultId === id ? left[0]?.id ?? null : defaultId });
};

export const togglePrinter = (id: string): void => {
  getState().change({
    printers: getState().settings.printers.map((printer) => (printer.id === id ? { ...printer, isPaused: !printer.isPaused } : printer)),
  });
  tried('imprimante-en-pause');
};
