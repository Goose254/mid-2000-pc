/** Les vrais programmes livrés avec le simulateur, posés sur le disque virtuel. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useFsStore } from '@/common/fs';
import { programContent } from '../exe/binary';
import { ProgramHost } from '../runtime/ProgramHost';
import type { Call, FromWorker, ProgramEvent } from '../runtime/protocol';
import catalog from '../wasm/catalog.json';

const FOLDER = resolve(process.cwd(), 'src/apps/Programs/wasm');

export const programBytes = (id: string): Uint8Array => new Uint8Array(readFileSync(resolve(FOLDER, `${id}.wasm`)));

/** Télécharge le programme d'installation sur le Bureau, et rend son chemin. */
export const putSetup = (id: string): string => {
  const path = `C:\\WINDOWS\\Temp\\${catalog.programs.find((program) => program.id === id)!.file}`;
  const { content, dataUrl } = programContent(programBytes(id));
  useFsStore.getState().writeFile(path, content, dataUrl);
  return path;
};

/** Un programme lancé sans Worker : ses messages, et de quoi lui parler. */
export const startProgram = async (id: string, settings: Record<string, string> = {}, document = '') => {
  const messages: FromWorker[] = [];
  const host = new ProgramHost((message) => messages.push(message));
  await host.load({ bytes: programBytes(id), document, isFrench: true, settings });
  const calls = (): Call[] => messages.flatMap((message) => (message.type === 'calls' ? message.calls : []));
  let seq = 0;
  return {
    host,
    messages,
    calls,
    /** Envoie un événement et rend les appels qu'il a provoqués. */
    send: (event: ProgramEvent): Call[] => {
      const before = calls().length;
      host.event((seq += 1), event);
      return calls().slice(before);
    },
  };
};
