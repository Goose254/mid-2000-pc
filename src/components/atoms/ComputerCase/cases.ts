import type { MachineId } from '@/common/network/machine';
import type { CaseModel } from './ComputerCase';

/** Tour de chaque ordinateur. */
export const CASES: Record<MachineId, CaseModel> = { bureau: 'black', salon: 'silver', josette: 'beige', kevin: 'tuned' };
