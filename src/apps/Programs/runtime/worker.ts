/** Fil d'un programme : il peut calculer, ou tourner en rond, sans figer Windows. */
import { ProgramHost } from './ProgramHost';
import type { FromWorker, ToWorker } from './protocol';

const host = new ProgramHost((message: FromWorker) => postMessage(message));

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === 'load') void host.load(data);
  else if (data.type === 'event') host.event(data.seq, data.event);
  else host.ping();
};
