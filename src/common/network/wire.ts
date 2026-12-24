/** Le câble entre les deux ordinateurs, quand tous deux sont ouverts : ce qui ne souffre pas d'attendre, ou ne se garde pas. */
import type { ChatText } from '@/apps/WinChat/conversation';
import type { FsChange } from '../fs/shares';
import { currentMachine, MachineId, otherMachine } from './machine';

export type WireMessage =
  /** Le disque de l'expéditeur vient d'être écrit. */
  | { kind: 'saved' }
  /** Changements dans un dossier partagé du destinataire, puis son accord. */
  | { kind: 'write'; id: string; share: string; changes: FsChange[] }
  | { kind: 'written'; id: string }
  /** « Conversation » (`winchat.exe`). */
  | { kind: 'chat'; action: 'ring' | 'answer' | 'hangUp' }
  | { kind: 'chat'; action: 'text'; content: ChatText };

type Sent = WireMessage & { to: MachineId };

let channel: BroadcastChannel | null = null;
const open = (): BroadcastChannel | null => {
  if (!channel && typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel('mid-2000-pc');
  return channel;
};

/** Envoie à l'autre ordinateur ; personne ne l'entend s'il n'est pas ouvert. */
export const send = (message: WireMessage): void => open()?.postMessage({ ...message, to: otherMachine() } satisfies Sent);

export const receive = <Kind extends WireMessage['kind']>(kind: Kind, listener: (message: Extract<WireMessage, { kind: Kind }>) => void): (() => void) => {
  const handle = ({ data }: MessageEvent<Sent>) => {
    if (data.to === currentMachine() && data.kind === kind) listener(data as unknown as Extract<WireMessage, { kind: Kind }>);
  };
  const wire = open();
  wire?.addEventListener('message', handle);
  return () => wire?.removeEventListener('message', handle);
};
