import { createSettingsStore } from './settingsStore';

/** « Paramètres du port » d'un port série, et sa boîte « Avancé ». */
export interface SerialPort {
  number: number;
  baud: number;
  data: number;
  parity: Parity;
  stop: number;
  flow: FlowControl;
  hasBuffers: boolean;
  /** Octets reçus avant de prévenir le processeur, et envoyés d'un coup. */
  receive: number;
  transmit: number;
}

export interface ParallelPort {
  number: number;
  interrupt: 'try' | 'never' | 'any';
  /** « Détection Plug-and-Play héritée ». */
  isLegacy: boolean;
}

export type Parity = 'even' | 'odd' | 'none' | 'mark' | 'space';
export type FlowControl = 'software' | 'hardware' | 'none';

export const BAUD_RATES = [75, 110, 134, 150, 300, 600, 1200, 1800, 2400, 4800, 7200, 9600, 14400, 19200, 38400, 57600, 115200, 128000];
export const DATA_BITS = [4, 5, 6, 7, 8];
export const STOP_BITS = [1, 1.5, 2];
export const PARITIES: Parity[] = ['even', 'odd', 'none', 'mark', 'space'];
export const FLOWS: FlowControl[] = ['software', 'hardware', 'none'];
/** Seuils du circuit 16550. */
export const RECEIVE_LEVELS = [1, 4, 8, 14];
export const TRANSMIT_LEVELS = [1, 6, 11, 16];

export const LINE_DEFAULTS = { baud: 9600, data: 8, parity: 'none', stop: 1, flow: 'none' } as const satisfies Partial<SerialPort>;
export const BUFFER_DEFAULTS = { hasBuffers: true, receive: 14, transmit: 16 } as const satisfies Partial<SerialPort>;

export const usePortsStore = createSettingsStore<{ com1: SerialPort; lpt1: ParallelPort }>('mid-2000-pc-ports-v1', {
  com1: { number: 1, ...LINE_DEFAULTS, ...BUFFER_DEFAULTS },
  lpt1: { number: 1, interrupt: 'never', isLegacy: false },
});
