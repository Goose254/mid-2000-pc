/**
 * Les bruits de la machine elle-même : ventilateur, disque dur, lecteurs, et le
 * téléphone à côté des enceintes. `common/fs` et les stores, chargés avant tout
 * le reste, importent directement `activity.ts`.
 */
export { startWork } from './activity';
export { enterStage, setMachineProfile } from './engine';
export { crackleBefore } from './phone';
export type { MachineProfile } from './profile';
export { useMachineNoiseStore } from './settings';
export type { MachineNoiseSettings } from './settings';
