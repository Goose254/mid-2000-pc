/** Morceaux du disque : leur fiche et leur son. */
import { extensionOf, fileKind, FsFolderNode, getBaseName, ROOT_PATH, SEPARATOR, useFsStore } from '@/common/fs';
import { renderNotes, SoundName, SOUND_NAMES, STARTUP_SOUND } from '@/common/sound/playSound';
import { renderScore, scoreLength } from '@/common/sound/render';
import { COMPOSITIONS } from '@/common/sound/score';

export interface Track {
  /** Chemin sur le disque virtuel, ou adresse `blob:` d'un fichier de l'ordinateur. */
  path: string;
  title: string;
  artist: string;
  album: string;
  /** Secondes ; inconnue tant que le fichier n'a pas été décodé. */
  duration?: number;
}

export const describeTrack = (path: string, name = getBaseName(path)): Track => {
  const composition = COMPOSITIONS[builtInName(path) ?? ''];
  if (composition) {
    const { title, artist, album } = composition;
    return { path, title, artist, album, duration: scoreLength(composition.notes()) };
  }
  const extension = extensionOf(name);
  return { path, title: extension ? name.slice(0, -extension.length - 1) : name, artist: '', album: '' };
};

const builtInName = (path: string): string | null => {
  if (path.startsWith('blob:')) return null;
  const fs = useFsStore.getState();
  const content = fs.exists(path) ? fs.readImage(path) : null;
  return content?.startsWith('builtin:') ? content.slice('builtin:'.length) : null;
};

const isSound = (name: string): name is Exclude<SoundName, 'startup'> =>
  name !== 'startup' && (SOUND_NAMES as string[]).includes(name);

const decode = async (context: BaseAudioContext, source: string): Promise<AudioBuffer> => {
  const response = await fetch(source);
  return context.decodeAudioData(await response.arrayBuffer());
};

/** Les derniers morceaux préparés : revenir en arrière ne les recalcule pas. */
const cache = new Map<string, Promise<AudioBuffer>>();
const CACHE_SIZE = 6;

/** Son d'un fichier ; rejetée si le fichier n'est pas lisible. */
export const loadTrack = (context: BaseAudioContext, path: string): Promise<AudioBuffer> => {
  const known = cache.get(path);
  if (known) return known;
  const load = async (): Promise<AudioBuffer> => {
    const name = builtInName(path);
    if (name && COMPOSITIONS[name]) return renderScore(context, COMPOSITIONS[name].notes());
    if (name === 'startup') return decode(context, STARTUP_SOUND);
    if (name && isSound(name)) return renderNotes(name);
    if (path.startsWith('blob:')) return decode(context, path);
    const source = useFsStore.getState().readImage(path);
    if (!source?.startsWith('data:')) throw new Error(`Fichier audio illisible : ${path}`);
    return decode(context, source);
  };
  const loading = load();
  cache.set(path, loading);
  loading.catch(() => cache.delete(path));
  if (cache.size > CACHE_SIZE) cache.delete([...cache.keys()][0]);
  return loading;
};

/** Tous les fichiers audio du disque, dossiers de Windows exceptés (« Bibliothèque multimédia »). */
export const listLibrary = (root: FsFolderNode): string[] => {
  const walk = (folder: FsFolderNode, path: string): string[] =>
    folder.children.flatMap((node) => {
      const child = path + (path.endsWith(SEPARATOR) ? '' : SEPARATOR) + node.name;
      if (node.type === 'folder') return child.toLowerCase() === 'c:\\windows' ? [] : walk(node, child);
      return fileKind(node.name) === 'audio' ? [child] : [];
    });
  return walk(root, ROOT_PATH);
};

export const formatDuration = (seconds: number | undefined): string => {
  if (seconds === undefined) return '';
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};
