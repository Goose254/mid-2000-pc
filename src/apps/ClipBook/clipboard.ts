/**
 * Presse-papiers vu par l'Album.
 *
 * Le navigateur ne laisse lire le sien qu'avec une autorisation, jamais demandée
 * à l'ouverture : l'Album retient donc ce que les programmes d'ici y mettent, et
 * ne lit le vrai que s'il en a déjà le droit, ou quand on colle.
 */
import { create } from 'zustand';

import { onSessionReset } from '@/common/session';
import { useFileClipboardStore } from '@/common/stores/fileClipboardStore';
import type { Content } from './album';

export const useClipboardStore = create<{ content: Content | null }>(() => ({ content: null }));

const note = (content: Content | null) => useClipboardStore.setState({ content });
const noteText = (text: string) => note(text ? { kind: 'text', text: text.replace(/\r\n/g, '\n') } : null);

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Image illisible'));
    reader.readAsDataURL(blob);
  });

const noteImage = async (blob: Blob) => note({ kind: 'image', url: await toDataUrl(blob) });

/** Texte que le navigateur s'apprête à copier de lui-même (Ctrl+C dans un champ ou une page). */
const copiedText = (event: ClipboardEvent): string => {
  if (event.defaultPrevented) return event.clipboardData?.getData('text/plain') ?? '';
  const field = event.target;
  if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
    return field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0);
  }
  return document.getSelection()?.toString() ?? '';
};

let isWatching = false;

/** Suit les copies faites dans la simulation. Sans effet au second appel. */
export const watchClipboard = (): void => {
  if (isWatching || typeof window === 'undefined') return;
  isWatching = true;

  const handleCopy = (event: ClipboardEvent) => {
    const text = copiedText(event);
    if (text) noteText(text);
  };
  window.addEventListener('copy', handleCopy);
  window.addEventListener('cut', handleCopy);
  useFileClipboardStore.subscribe(({ clipboard }) => clipboard && note({ kind: 'files', paths: clipboard.paths }));
  onSessionReset(() => note(null));

  // Les programmes écrivent aussi directement dans le Presse-papiers : ces deux
  // méthodes préviennent l'Album, puis font leur travail.
  const { clipboard } = navigator;
  if (!clipboard) return;
  const writeText = clipboard.writeText.bind(clipboard);
  clipboard.writeText = (text) => {
    noteText(text);
    return writeText(text);
  };
  if (!clipboard.write) return;
  const write = clipboard.write.bind(clipboard);
  clipboard.write = (items) => {
    const [item] = items;
    const type = item?.types.find((name) => name.startsWith('image/'));
    if (type) void item.getType(type).then(noteImage).catch(() => undefined);
    return write(items);
  };
};

/** Lit le Presse-papiers du navigateur, qui peut demander l'autorisation. */
const read = async (): Promise<void> => {
  const [item] = await navigator.clipboard.read();
  const image = item?.types.find((type) => type.startsWith('image/'));
  if (image) await noteImage(await item.getType(image));
  else if (item?.types.includes('text/plain')) noteText(await (await item.getType('text/plain')).text());
};

/** Lit le Presse-papiers du navigateur seulement si c'est déjà permis : aucune question n'est posée. */
export const peekClipboard = async (): Promise<void> => {
  // Des fichiers copiés dans l'Explorateur ne passent pas par le navigateur.
  if (useClipboardStore.getState().content?.kind === 'files') return;
  try {
    const { state } = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
    if (state === 'granted') await read();
  } catch {
    // Permission inconnue de ce navigateur, ou page sans le focus.
  }
};

/** Contenu à coller à la demande de l'utilisateur ; s'il est inconnu, le navigateur est interrogé. */
export const requestContent = async (): Promise<Content | null> => {
  if (!useClipboardStore.getState().content) await read().catch(() => undefined);
  return useClipboardStore.getState().content;
};

/** Contenu d'un Ctrl+V, que le navigateur donne sans autorisation. */
export const receivePaste = async ({ clipboardData }: ClipboardEvent): Promise<Content | null> => {
  if (useClipboardStore.getState().content?.kind !== 'files') {
    const image = [...(clipboardData?.files ?? [])].find(({ type }) => type.startsWith('image/'));
    const text = clipboardData?.getData('text/plain');
    if (image) await noteImage(image);
    else if (text) noteText(text);
  }
  return useClipboardStore.getState().content;
};

/** Met un contenu dans le Presse-papiers, celui du navigateur compris ; `null` le vide. */
export const putInClipboard = (content: Content | null): void => {
  note(content);
  const { setClipboard } = useFileClipboardStore.getState();
  if (content?.kind === 'files') return setClipboard({ paths: content.paths, op: 'copy' });
  setClipboard(null);
  if (content?.kind === 'image') {
    const { url } = content;
    // Une promesse, et non l'image : Safari exige que l'écriture parte pendant le clic.
    const blob = fetch(url).then((response) => response.blob());
    if (typeof ClipboardItem !== 'undefined') navigator.clipboard?.write([new ClipboardItem({ 'image/png': blob })]).catch(() => undefined);
  } else {
    navigator.clipboard?.writeText(content?.text ?? '').catch(() => undefined);
  }
};

watchClipboard();
