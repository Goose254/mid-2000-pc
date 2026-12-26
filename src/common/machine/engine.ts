/**
 * Fait entendre la machine : relie ce qui se passe (`activity.ts`, les écrans du
 * démarrage) aux bruits (`synth.ts`). Il ne tourne que si l'on peut l'entendre.
 */
import type { BootStage } from '@/App';
import { playDriveNoise } from '../sound/driveNoise';
import { usePowerStore } from '../stores/powerStore';
import { useProcessesStore } from '../stores/processesStore';
import { useSystemStore } from '../stores/systemStore';
import { tried } from '../tips/triedStore';
import { currentWork, forgetCache, listen, startWork } from './activity';
import { DiskHead, idleWait, shortBurst } from './disk';
import { IDLE, KICK, Spin, spinOn, STILL } from './fan';
import { MachineOutput, machineOutput, watchOutput } from './output';
import { MachineProfile, WEAR } from './profile';
import { noiseOf } from './stages';
import { Bed, playClunk, playMoves, startBed } from './synth';

const TICK_MS = 250;
/** Le grattement est programmé d'avance, en secondes : une page occupée ne l'interrompt pas. */
const AHEAD = 0.7;
/** Une horloge qui saute ne compte pas pour plus. */
const LONGEST_STEP = 1;
/** Le plateau tourne assez vite pour que la tête travaille. */
const READY = 0.9;
/** En dessous, plus rien ne tourne vraiment. */
const STOPPED = 0.02;
const SCREENSAVER_LOAD = 0.45;
/** Une disquette que l'on relit ne gratte pas à chaque coup d'œil. */
const FLOPPY_REST = 15;

let profile: MachineProfile = 'own';
let stage: BootStage = 'poweroff';
let wasOn = false;
let spin: Spin = STILL;
const head = new DiskHead();

/** Ce qui tourne en ce moment ; `null` quand on n'entendrait rien. */
let running: (MachineOutput & { bed: Bed }) | null = null;
let timer = 0;
// Heures du contexte audio.
let lastStep = 0;
let lastWork = 0;
let nextIdle = 0;
let nextClunk = 0;
let nextFloppy = 0;

const isPowered = (): boolean => stage !== 'poweroff' && !useSystemStore.getState().isStandby;

const loadNow = (): number => {
  const programs = Object.values(useProcessesStore.getState().processes).reduce((sum, { cpu }) => sum + cpu, 0) / 100;
  return Math.min(1, Math.max(currentWork().load, programs, useSystemStore.getState().isScreensaverRunning ? SCREENSAVER_LOAD : 0));
};

const clunkWait = (): number => {
  const { clunks } = WEAR[profile];
  return clunks ? clunks[0] + (clunks[1] - clunks[0]) * Math.random() : Infinity;
};

/** « Arrêt des disques durs », dans les Options d'alimentation. */
const isDiskAsleep = (now: number): boolean => {
  const { disksOff } = usePowerStore.getState().settings;
  return disksOff > 0 && noiseOf(stage).isWindows === true && now - lastWork > disksOff * 60;
};

/** Programme les mouvements de la tête des prochains instants. */
const scratch = (): void => {
  if (!running || !isPowered() || spin.platter < READY) return;
  const { audio, out } = running;
  const now = audio.currentTime + 0.03;
  playMoves(audio, out, head.moves(now, now + AHEAD, profile, currentWork().effort), profile);
};

const step = (): void => {
  if (!running) return;
  const { audio, out, bed } = running;
  const now = audio.currentTime;
  const isOn = isPowered();
  if (currentWork().effort > 0 || head.isBusy(now)) lastWork = now;
  const isPlatterOn = isOn && !isDiskAsleep(now);
  const wasReady = spin.platter >= READY;
  spin = spinOn(spin, { isOn, isPlatterOn, load: loadNow() }, Math.min(LONGEST_STEP, Math.max(0, now - lastStep)));
  lastStep = now;
  bed.follow(spin.fan, spin.platter, now);
  const isReady = spin.platter >= READY;
  // Le disque atteint sa vitesse : la tête cherche ses repères. Il ralentit : elle se range.
  if (isReady && !wasReady) head.ask(now, 0.5, profile);
  if (wasReady && !isReady) playClunk(audio, out, 0.45, now + 0.02);
  if (!isOn && spin.fan < STOPPED && spin.platter < STOPPED) {
    halt();
    return;
  }
  if (!isPlatterOn || !isReady) return;
  if (now >= nextIdle) {
    // Windows range ses affaires sans rien demander ; cela n'empêche pas les disques de s'arrêter.
    if (noiseOf(stage).isWindows) playMoves(audio, out, shortBurst(now + 0.03, 0.1 + 0.5 * Math.random(), profile), profile);
    nextIdle = now + idleWait();
  }
  if (now >= nextClunk) {
    playClunk(audio, out, 1, now + 0.02);
    nextClunk = now + clunkWait();
  }
  scratch();
};

const halt = (): void => {
  if (!running) return;
  window.clearInterval(timer);
  running.bed.stop(running.audio.currentTime);
  running = null;
};

/** Met en route ou arrête ce qui tourne, d'après le courant et ce que l'on peut entendre. */
const refresh = (): void => {
  const isOn = isPowered();
  const isSwitched = isOn !== wasOn;
  if (isSwitched) {
    wasOn = isOn;
    if (isOn) spin = { ...spin, kick: KICK };
    else head.rest();
  }
  const output = machineOutput();
  if (!output) {
    halt();
    if (!isOn) spin = STILL;
    return;
  }
  if (isOn && stage === 'bios' && spin.kick > 0) tried('ecouter-le-demarrage');
  if (running || !isOn) return;
  const now = output.audio.currentTime;
  // On n'entend la mise en marche que si l'on arrive à temps ; sinon, la machine tourne depuis longtemps.
  if (!isSwitched && (stage !== 'bios' || spin.platter >= READY)) spin = { ...IDLE, heat: spin.heat };
  running = { ...output, bed: startBed(output.audio, output.out, profile) };
  lastStep = now;
  lastWork = now;
  nextIdle = now + idleWait();
  nextClunk = now + clunkWait();
  timer = window.setInterval(step, TICK_MS);
  step();
};

/** Le disque a tant de secondes de travail en plus. */
const busyDisk = (seconds: number): void => {
  if (!running) return;
  head.ask(running.audio.currentTime + 0.03, seconds, profile);
  scratch();
};

let isInstalled = false;
const install = (): void => {
  if (isInstalled) return;
  isInstalled = true;
  listen({
    disk: busyDisk,
    floppy: () => {
      const now = running?.audio.currentTime;
      if (now === undefined || now < nextFloppy) return;
      nextFloppy = now + FLOPPY_REST;
      playDriveNoise('floppy');
    },
    work: scratch,
  });
  useSystemStore.subscribe(({ isStandby }, before) => isStandby !== before.isStandby && refresh());
  watchOutput(refresh);
};

let endStageWork: (() => void) | null = null;

/** L'ordinateur passe à un autre écran, du BIOS à l'arrêt : à appeler à chaque changement. */
export const enterStage = (next: BootStage): void => {
  stage = next;
  install();
  // La mémoire se vide avec le redémarrage : tout est de nouveau à lire sur le disque.
  if (next === 'bios') forgetCache();
  refresh();
  const { work, burst } = noiseOf(next);
  endStageWork?.();
  endStageWork = work ? startWork(work) : null;
  if (burst) busyDisk(burst);
};

/** Change de machine : `worn` a un ventilateur qui cliquette, un disque lent et une tête qui claque. À appeler avant de l'allumer. */
export const setMachineProfile = (next: MachineProfile): void => {
  if (next === profile) return;
  profile = next;
  halt();
  spin = STILL;
  wasOn = false;
  head.rest();
  if (isInstalled) refresh();
};
