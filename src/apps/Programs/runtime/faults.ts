import type { Fault, FaultKind } from './protocol';

/** Codes d'exception de Windows. */
export const FAULT_CODES: Record<FaultKind, string> = {
  accessViolation: '0xc0000005',
  divideByZero: '0xc0000094',
  overflow: '0xc0000095',
  breakpoint: '0x80000003',
  stackOverflow: '0xc00000fd',
  missingImport: '0xc0000139',
};

/** Un programme est chargé à l'adresse 0x00400000. */
const IMAGE_BASE = 0x400000;

export const faultAddress = ({ address }: Fault): string => `0x${(IMAGE_BASE + address).toString(16).padStart(8, '0')}`;
