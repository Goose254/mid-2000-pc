import type { TFunction } from 'i18next';

import { getAudioContext } from '@/common/sound/playSound';
import { renderScore } from '@/common/sound/render';
import { masterVolume } from '@/common/sound/soundStore';
import { tried } from '@/common/tips/triedStore';
import TestMusic from '@/assets/dxdiag/test.mid?url';
import TestSound from '@/assets/dxdiag/test.wav?url';
import type { Stage } from './components/useStage';
import { parseMidi } from './midi';

type Translate = TFunction<'DxDiag'>;

/** Ce qu'un test écrit dans les remarques ; `null` s'il n'a pas commencé. */
export type TestResult = string | null;

const failure = (t: Translate, step: number, name: string) => t('test.failure', { step, name: t(`test.step.${name}`), code: t('test.code') });

/** « Tester DirectDraw » : sur le bureau, dans une fenêtre, puis en plein écran. */
export const testDirectDraw = async (stage: Stage, t: Translate): Promise<TestResult> => {
  if (!(await stage.ask(t('test.ask.draw')))) return null;
  // Numéros d'étape de dxdiag, tels qu'il les écrit dans ses rapports.
  for (const [scene, step, question] of [['rectangles', 5, 'sawRectangles'], ['bouncing', 6, 'sawBox'], ['fullscreen', 7, 'sawBox']] as const) {
    await stage.tell(t(`test.${scene}`));
    if (!(await stage.show(scene))) return t('test.pressedKey');
    if (!(await stage.ask(t(`test.${question}`)))) return failure(t, step, scene);
  }
  await stage.tell(t('test.end'));
  return t('test.passed');
};

export const DIRECT3D_VERSIONS = [7, 8, 9];

/** « Tester Direct3D » : le cube, une fois par version de l'interface. */
export const testDirect3D = async (stage: Stage, t: Translate): Promise<Record<number, string> | null> => {
  if (!(await stage.ask(t('test.ask.direct3d')))) return null;
  const results: Record<number, string> = {};
  for (const version of DIRECT3D_VERSIONS) {
    await stage.tell(t('test.cube', { version }));
    tried('dxdiag-cube');
    if (!(await stage.show('cube'))) results[version] = t('test.pressedKey');
    else results[version] = (await stage.ask(t('test.sawCube'))) ? t('test.passed') : failure(t, 32, 'cube');
  }
  return results;
};

/** Réduit un son à `bits` bits : la différence s'entend, comme sur une vraie carte. */
export const quantize = (samples: Float32Array, bits: number): Float32Array => {
  const levels = 2 ** (bits - 1);
  return samples.map((value) => Math.round(value * levels) / levels);
};

/** Joue un son et retourne de quoi l'arrêter. */
const play = (context: AudioContext, buffer: AudioBuffer): (() => void) => {
  const source = context.createBufferSource();
  const volume = context.createGain();
  source.buffer = buffer;
  volume.gain.value = masterVolume();
  source.connect(volume).connect(context.destination);
  source.start();
  return () => {
    source.stop();
    volume.disconnect();
  };
};

export const playTestSound = async (channels: number, bits: number): Promise<void> => {
  const context = getAudioContext();
  if (!context) return;
  const decoded = await context.decodeAudioData(await (await fetch(TestSound)).arrayBuffer());
  const buffer = context.createBuffer(channels, decoded.length, decoded.sampleRate);
  for (let channel = 0; channel < channels; channel += 1) buffer.getChannelData(channel).set(quantize(decoded.getChannelData(Math.min(channel, decoded.numberOfChannels - 1)), bits));
  play(context, buffer);
};

const FORMATS = [[1, 8], [2, 8], [1, 16], [2, 16]];

/** « Tester DirectSound » : le même son sous plusieurs formats, par le logiciel puis par la carte. */
export const testDirectSound = async (stage: Stage, t: Translate, level: number): Promise<TestResult> => {
  if (!(await stage.ask(t('test.ask.sound')))) return null;
  for (const kind of ['software', 'hardware'] as const) {
    // Sans accélération, la carte n'offre pas de tampon matériel.
    if (kind === 'hardware' && level < 2) {
      await stage.tell(t('test.noHardware'));
      break;
    }
    for (const [channels, bits] of FORMATS) {
      await playTestSound(channels, bits).catch(() => undefined);
      const heard = t('test.heard', { emulated: '', channels: t(channels === 1 ? 'test.mono' : 'test.stereo'), bits, rate: 22, buffer: t(`test.${kind}`) });
      if (!(await stage.ask(heard))) return failure(t, kind === 'software' ? 19 : 20, kind);
    }
  }
  return t('test.passed');
};

/** Assez pour entendre le morceau, sans calculer ses quatre-vingts secondes. */
const MUSIC_LENGTH = 40;

/** « Tester DirectMusic » : la musique du CD, jusqu'à « OK ». */
export const testDirectMusic = async (stage: Stage, t: Translate, port: string): Promise<TestResult> => {
  if (!(await stage.ask(t('test.ask.music', { port })))) return null;
  const context = getAudioContext();
  let stop: (() => void) | null = null;
  let isOver = false;
  if (context) {
    void fetch(TestMusic)
      .then(async (response) => renderScore(context, parseMidi(new Uint8Array(await response.arrayBuffer()), MUSIC_LENGTH)))
      .then((buffer) => {
        if (!isOver) stop = play(context, buffer);
      })
      .catch(() => undefined);
  }
  await stage.tell(t('test.music'));
  isOver = true;
  (stop as (() => void) | null)?.();
  return t('test.passed');
};
