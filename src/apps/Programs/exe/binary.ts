/** Octets d'un fichier du disque virtuel, qui range textes et données à part. */
import { AUDIO_EXTENSIONS, extensionOf, IMAGE_EXTENSIONS, useFsStore } from '@/common/fs';
import type { FsFileNode } from '@/common/fs';
import type { ProgramBytes } from './format';

export const toBase64 = (bytes: Uint8Array): string => {
  let text = '';
  for (let start = 0; start < bytes.length; start += 0x8000) text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return btoa(text);
};

export const bytesOf = ({ content, dataUrl }: Pick<FsFileNode, 'content' | 'dataUrl'>): ProgramBytes => {
  if (dataUrl === undefined) return new TextEncoder().encode(content);
  const [head, data] = dataUrl.split(/,(.*)/s);
  if (!head.endsWith(';base64')) return new TextEncoder().encode(decodeURIComponent(data));
  const text = atob(data);
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
};

/** Ce que le Bloc-notes montre d'un programme. L'enregistrer de là l'abîme, comme sous Windows. */
const DOS_STUB = 'MZ\u0090\u0000\u0003\u0000\u0000\u0000\u0004\u0000\u0000\u0000ÿÿ\u0000\u0000¸\u0000\u0000\u0000\u0000\u0000\u0000\u0000@\u0000\u0000º\u000e\u0000´\tÍ!¸\u0001LÍ!This program cannot be run in DOS mode.\r\r\n$\u0000\u0000PE\u0000\u0000L\u0001';

/** Contenu d'un fichier programme, prêt pour `writeFile` ; `size` compte aussi les données qu'il apporte. */
export const programContent = (bytes: Uint8Array, size?: number): { content: string; dataUrl: string } => ({
  content: DOS_STUB,
  dataUrl: `data:application/x-msdownload${size === undefined ? '' : `;size=${size}`};base64,${toBase64(bytes)}`,
});

const MIME_TYPES: Record<string, string> = { jpg: 'image/jpeg', tif: 'image/tiff', ico: 'image/x-icon', mp3: 'audio/mpeg', mid: 'audio/midi' };

/** Contenu d'un fichier d'après ses octets : un texte reste lisible dans le Bloc-notes, une image ou un son s'ouvrent. */
export const contentOf = (name: string, bytes: Uint8Array): Pick<FsFileNode, 'content' | 'dataUrl'> => {
  const extension = extensionOf(name);
  const kind = IMAGE_EXTENSIONS.includes(extension) ? 'image' : AUDIO_EXTENSIONS.includes(extension) ? 'audio' : null;
  if (kind) return { content: '', dataUrl: `data:${MIME_TYPES[extension] ?? `${kind}/${extension}`};base64,${toBase64(bytes)}` };
  try {
    return { content: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) };
  } catch {
    return { content: '', dataUrl: `data:application/octet-stream;base64,${toBase64(bytes)}` };
  }
};

/** Enregistre ce qu'un programme écrit. */
export const writeBytes = (path: string, bytes: Uint8Array): void => {
  const { content, dataUrl } = contentOf(path, bytes);
  useFsStore.getState().writeFile(path, content, dataUrl);
};
