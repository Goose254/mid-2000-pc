/** Musique de fond de la page, à part du Lecteur Windows Media. */
import { create } from 'zustand';

import { getAudioContext } from '@/common/sound/playSound';
import { renderScore } from '@/common/sound/render';
import { COMPOSITIONS } from '@/common/sound/score';
import { masterBalance, masterVolume, useSoundStore } from '@/common/sound/soundStore';

/** Morceaux dans l'ordre où la page les reçoit. */
export const PIECES = ['ode', 'elise', 'gymnopedie', 'highway', 'hill'] as const;
export type Piece = (typeof PIECES)[number];
export const pieceTitle = (piece: Piece): string => COMPOSITIONS[piece].title;

/** Sous le volume de Windows : une musique de fond reste au fond. */
const LEVEL = 0.5;

export const useMusicStore = create<{ piece: Piece | null }>(() => ({ piece: null }));

const rendered = new Map<Piece, Promise<AudioBuffer>>();
let source: AudioBufferSourceNode | null = null;
let output: { gain: GainNode; panner: StereoPannerNode } | null = null;

const applyVolume = (): void => {
  if (!output) return;
  output.gain.gain.value = masterVolume() * LEVEL;
  output.panner.pan.value = masterBalance();
};
useSoundStore.subscribe(applyVolume);

const silence = (): void => {
  source?.stop();
  source?.disconnect();
  source = null;
};

export const stopMusic = (): void => {
  silence();
  useMusicStore.setState({ piece: null });
};

/** Joue le morceau en boucle, comme il se doit. */
export const playMusic = async (piece: Piece): Promise<void> => {
  const audio = getAudioContext();
  silence();
  useMusicStore.setState({ piece });
  if (!audio) return;
  if (!rendered.has(piece)) rendered.set(piece, renderScore(audio, COMPOSITIONS[piece].notes()));
  const buffer = await rendered.get(piece)!;
  if (useMusicStore.getState().piece !== piece || source) return;
  if (!output) {
    output = { gain: audio.createGain(), panner: audio.createStereoPanner() };
    output.gain.connect(output.panner).connect(audio.destination);
  }
  applyVolume();
  source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(output.gain);
  source.start();
};
