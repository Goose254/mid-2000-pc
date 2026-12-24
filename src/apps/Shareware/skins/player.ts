/** Zicamp : la liste, la lecture et le son. Les habillages ne font que montrer et appuyer. */
import { create } from 'zustand';

import { describeTrack, listLibrary, loadTrack, Track } from '@/apps/MediaPlayer/tracks';
import { useFsStore } from '@/common/fs';
import { DURATION as GRATIN_SECONDS } from '../demo/script';
import { hasLicence } from '../licences';
import { useSharewareStore, ZicampSetting } from '../settings';
import { programOutput } from '../sound';
import { sharewareText } from '../texts';
import { MARMOT_SECONDS } from './marmot';
import { buildBands, buildRoom, fromDecibels, Link, PresetId, PRESETS } from './rooms';

export type Status = 'stopped' | 'loading' | 'playing' | 'paused' | 'failed';

/** Morceaux qui ne sont pas des fichiers : ils sont calculés. */
export const MARMOT = 'zicamp:marmotte';
const GRATIN = 'zicamp:gratin';

interface ZicampState {
  tracks: Track[];
  index: number;
  status: Status;
  /** La cassette est retournée : la musique va à reculons. */
  isReversed: boolean;
  /** La liste est allée jusqu'au bout. */
  hasEnded: boolean;
}

export const useZicamp = create<ZicampState>(() => ({ tracks: [], index: 0, status: 'stopped', isReversed: false, hasEnded: false }));

export const zicampSetting = (): ZicampSetting => useSharewareStore.getState().settings.zicamp;
export const useZicampSetting = <T,>(select: (setting: ZicampSetting) => T): T => useSharewareStore((state) => select(state.settings.zicamp));
export const changeZicamp = (more: Partial<ZicampSetting>): void => {
  useSharewareStore.getState().change({ zicamp: { ...zicampSetting(), ...more } });
  applySound();
};

// --- Ce que dit l'afficheur -------------------------------------------------------

const NOTICE_MS = 1300;
const notice = { text: '', until: 0 };
/** Remplace un instant le titre du morceau : « Volume : 75 % ». */
export const say = (text: string): void => void Object.assign(notice, { text, until: performance.now() + NOTICE_MS });
export const said = (): string | null => (performance.now() < notice.until ? notice.text : null);

// --- La chaîne du son ------------------------------------------------------------

interface Engine {
  audio: AudioContext;
  preamp: GainNode;
  bands: BiquadFilterNode[];
  room: Link;
  roomPreset: PresetId | null;
  analyser: AnalyserNode;
  volume: GainNode;
}
let engine: Engine | null = null;

const start = (): Engine | null => {
  const output = programOutput();
  if (!output) return null;
  if (!engine) {
    const { audio } = output;
    const [preamp, bands, analyser, volume] = [audio.createGain(), buildBands(audio), audio.createAnalyser(), audio.createGain()];
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.6;
    const room = buildRoom(audio, zicampSetting().preset);
    [preamp, ...bands, room.input].reduce((from: AudioNode, to: AudioNode) => from.connect(to));
    // L'image suit la musique, pas le bouton du volume.
    room.output.connect(analyser).connect(volume).connect(output.out);
    engine = { audio, preamp, bands, room, roomPreset: zicampSetting().preset, analyser, volume };
    applySound();
  }
  return engine;
};

const applySound = (): void => {
  if (!engine) return;
  const { audio, preamp, bands, analyser, volume } = engine;
  const setting = zicampSetting();
  const at = audio.currentTime + 0.02;
  preamp.gain.linearRampToValueAtTime(fromDecibels(setting.preamp), at);
  bands.forEach((band, index) => band.gain.linearRampToValueAtTime(setting.bands[index], at));
  volume.gain.linearRampToValueAtTime(setting.volume ** 1.6, at);
  if (engine.roomPreset === setting.preset) return;
  const last = bands[bands.length - 1];
  last.disconnect();
  engine.room.output.disconnect();
  engine.room.dispose?.();
  engine.room = buildRoom(audio, setting.preset);
  engine.roomPreset = setting.preset;
  last.connect(engine.room.input);
  engine.room.output.connect(analyser);
};

export const choosePreset = (preset: PresetId): void => changeZicamp({ preset, preamp: PRESETS[preset].preamp, bands: [...PRESETS[preset].bands] });

/** Ce que l'on entend, pour les dessins ; `null` avant le premier morceau. */
export const analyserOf = (): AnalyserNode | null => engine?.analyser ?? null;

// --- La lecture ------------------------------------------------------------------

/** Le morceau à l'endroit, celui qui joue (à l'envers, c'est une copie), et où il en est. */
const tape = { buffer: null as AudioBuffer | null, source: null as AudioBufferSourceNode | null, offset: 0, startedAt: 0, request: 0 };

export const duration = (): number => tape.buffer?.duration ?? useZicamp.getState().tracks[useZicamp.getState().index]?.duration ?? 0;

/** Secondes depuis le début du morceau ; à reculons, elles diminuent. */
export const position = (): number => {
  if (!tape.source || !engine) return tape.offset;
  const played = Math.max(0, engine.audio.currentTime - tape.startedAt);
  return Math.min(duration(), Math.max(0, tape.offset + (useZicamp.getState().isReversed ? -played : played)));
};

/** La même bande, lue dans l'autre sens. */
const backwards = (audio: AudioContext, buffer: AudioBuffer): AudioBuffer => {
  const copy = audio.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) copy.getChannelData(channel).set(buffer.getChannelData(channel).slice().reverse());
  return copy;
};

const silence = (slowing = 0): void => {
  const { source } = tape;
  if (!source || !engine) return;
  tape.source = null;
  source.onended = null;
  const { currentTime } = engine.audio;
  if (slowing > 0) {
    source.playbackRate.setValueAtTime(1, currentTime);
    source.playbackRate.linearRampToValueAtTime(0.05, currentTime + slowing);
  }
  source.stop(currentTime + slowing);
};

/** Secondes qu'une bande met à prendre sa vitesse. */
const RUN_UP = 0.28;

const playFrom = (seconds: number, runsUp = false): void => {
  const chain = start();
  if (!chain || !tape.buffer) return;
  silence();
  const { isReversed } = useZicamp.getState();
  const { audio } = chain;
  const source = audio.createBufferSource();
  source.buffer = isReversed ? backwards(audio, tape.buffer) : tape.buffer;
  source.connect(chain.preamp);
  source.onended = () => {
    tape.source = null;
    tape.offset = 0;
    finish();
  };
  tape.offset = Math.min(Math.max(0, seconds), tape.buffer.duration);
  tape.startedAt = audio.currentTime;
  tape.source = source;
  if (runsUp) {
    source.playbackRate.setValueAtTime(0.35, audio.currentTime);
    source.playbackRate.linearRampToValueAtTime(1, audio.currentTime + RUN_UP);
    tape.startedAt += RUN_UP * 0.325;
  }
  source.start(0, isReversed ? tape.buffer.duration - tape.offset : tape.offset);
  useZicamp.setState({ status: 'playing' });
};

/** Le morceau est fini : le suivant, ou le précédent si tout va à l'envers. */
const finish = (): void => {
  const { tracks, index, isReversed } = useZicamp.getState();
  const { isShuffled, isRepeated } = zicampSetting();
  const isLast = index === (isReversed ? 0 : tracks.length - 1);
  if (isLast && !isShuffled && !isRepeated) useZicamp.setState({ status: 'stopped', hasEnded: true });
  else step(1);
};

const loadSound = async (audio: AudioContext, path: string): Promise<AudioBuffer> => {
  if (path === MARMOT) return (await import('./marmot')).marmot(audio);
  if (path === GRATIN) return (await import('./gratin')).gratin(audio);
  return loadTrack(audio, path);
};

export const play = (index = useZicamp.getState().index, runsUp = false): void => {
  const { tracks, status, index: current } = useZicamp.getState();
  const track = tracks[index];
  const audio = start()?.audio;
  if (!track || !audio) return;
  if (index === current && status === 'paused') {
    playFrom(tape.offset, runsUp);
    return;
  }
  stop();
  const { request } = tape;
  useZicamp.setState({ index, status: 'loading', hasEnded: false });
  // La musique de Gratin se calcule sur place : l'afficheur le dit, tant que ça dure.
  const waiting = setInterval(() => (request === tape.request ? say(sharewareText('skins.loading')) : clearInterval(waiting)), 400);
  loadSound(audio, track.path)
    .then((buffer) => {
      if (request !== tape.request) return;
      notice.until = 0;
      tape.buffer = buffer;
      useZicamp.setState((state) => ({ tracks: state.tracks.map((other) => (other.path === track.path ? { ...other, duration: buffer.duration } : other)) }));
      playFrom(useZicamp.getState().isReversed ? buffer.duration : 0, runsUp);
    })
    .catch(() => {
      if (request === tape.request) useZicamp.setState({ status: 'failed' });
    })
    .finally(() => clearInterval(waiting));
};

export const pause = (slowing = 0): void => {
  const { status } = useZicamp.getState();
  // Pas encore prêt : autant ne pas partir.
  if (status === 'loading') stop();
  if (status !== 'playing') return;
  tape.offset = position();
  silence(slowing);
  useZicamp.setState({ status: 'paused' });
};

/** La musique joue, ou va le faire. */
export const isRunning = (): boolean => ['playing', 'loading'].includes(useZicamp.getState().status);
export const toggle = (): void => (isRunning() ? pause() : play());

export const stop = (slowing = 0): void => {
  tape.request += 1;
  silence(slowing);
  tape.offset = 0;
  tape.buffer = null;
  useZicamp.setState({ status: 'stopped' });
};

/** Morceau suivant (1) ou précédent (-1) ; à reculons, c'est l'inverse. */
export const step = (offset: 1 | -1): void => {
  const { tracks, index, isReversed } = useZicamp.getState();
  if (tracks.length === 0) return;
  if (zicampSetting().isShuffled && tracks.length > 1) {
    const others = tracks.map((_, other) => other).filter((other) => other !== index);
    play(others[Math.floor(Math.random() * others.length)]);
  } else play((index + (isReversed ? -offset : offset) + tracks.length) % tracks.length);
};

export const seek = (seconds: number): void => {
  const { status } = useZicamp.getState();
  const target = Math.min(Math.max(0, seconds), duration());
  if (status === 'playing') playFrom(target);
  else if (status === 'paused') {
    tape.offset = target;
    useZicamp.setState({});
  }
};

/** Retourne la cassette là où elle en est. */
export const flip = (): void => {
  const at = position();
  useZicamp.setState((state) => ({ isReversed: !state.isReversed }));
  if (useZicamp.getState().status === 'playing') playFrom(at);
};

// --- La liste --------------------------------------------------------------------

/** Ajoute des fichiers du disque, sans doublon ; rend la place du premier. */
export const addFiles = (paths: string[]): number => {
  const { tracks } = useZicamp.getState();
  const known = new Set(tracks.map(({ path }) => path));
  const added = paths.filter((path) => !known.has(path)).map((path) => describeTrack(path));
  useZicamp.setState({ tracks: [...tracks, ...added] });
  const first = useZicamp.getState().tracks.findIndex(({ path }) => path === paths[0]);
  return Math.max(0, first);
};

export const removeTrack = (removed: number): void => {
  const { tracks, index } = useZicamp.getState();
  if (removed === index) stop();
  const left = tracks.filter((_, other) => other !== removed);
  useZicamp.setState({ tracks: left, index: Math.max(0, Math.min(removed < index ? index - 1 : index, left.length - 1)) });
};

/** Tous les morceaux du disque. */
export const wholeDisk = (): string[] => listLibrary(useFsStore.getState().root);

/** Remplit la liste au premier lancement ; la musique de Gratin y entre avec sa licence. */
export const fillList = (): void => {
  const { tracks } = useZicamp.getState();
  const extras: Track[] = [
    { path: MARMOT, title: 'Zicamp', artist: 'La marmotte', album: '', duration: MARMOT_SECONDS },
    ...(hasLicence('demo') ? [{ path: GRATIN, title: 'gratin.xm', artist: 'Les Noyaux', album: '', duration: GRATIN_SECONDS }] : []),
  ].filter(({ path }) => !tracks.some((track) => track.path === path));
  if (tracks.length === 0) useZicamp.setState({ tracks: [...extras, ...wholeDisk().map((path) => describeTrack(path))], index: 0 });
  else if (extras.length > 0) useZicamp.setState({ tracks: [...tracks, ...extras] });
};

export const captionOf = (track: Track | undefined): string => (!track ? '' : track.artist ? `${track.artist} - ${track.title}` : track.title);
