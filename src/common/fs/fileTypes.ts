/** Catégories de fichiers, d'après l'extension du nom. */

/** Extension en minuscules SANS le point, ou '' si aucune. */
export const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toLowerCase();
};

export type FileKind = 'text' | 'image' | 'audio' | 'program' | 'shortcut' | 'other';

export const TEXT_EXTENSIONS: readonly string[] = ['', 'txt', 'text', 'log', 'ini', 'inf', 'nfo', 'me', '1st', 'csv', 'bat', 'cmd', 'reg', 'htm', 'html', 'xml'];
export const IMAGE_EXTENSIONS: readonly string[] = ['bmp', 'jpg', 'jpeg', 'gif', 'png', 'tif', 'tiff', 'ico'];
export const AUDIO_EXTENSIONS: readonly string[] = ['mp3', 'wav', 'wma', 'mid', 'midi', 'cda'];

const EXTENSIONS: Record<Exclude<FileKind, 'other'>, readonly string[]> = {
  text: TEXT_EXTENSIONS,
  image: IMAGE_EXTENSIONS,
  audio: AUDIO_EXTENSIONS,
  program: ['exe', 'com', 'cpl', 'dll', 'msc'],
  shortcut: ['lnk'],
};

export const fileKind = (name: string): FileKind => {
  const extension = extensionOf(name);
  const kinds = Object.keys(EXTENSIONS) as Exclude<FileKind, 'other'>[];
  return kinds.find((kind) => EXTENSIONS[kind].includes(extension)) ?? 'other';
};
