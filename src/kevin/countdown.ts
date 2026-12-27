/** Les vingt minutes avant que son père ne rentre. Elles ne passent que devant l'écran, et fermer le chrono n'arrête personne. */
import i18n from 'i18next';
import { create } from 'zustand';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { JUNK } from '@/apps/Junk/catalog';
import { getParentPath, useFsStore } from '@/common/fs';
import { hostInfo } from '@/common/network/hosts';
import { currentMachine } from '@/common/network/machine';
import { sendMessage } from '@/common/network/messages';
import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { tried } from '@/common/tips/triedStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { systemNow } from '@/common/utils/systemClock';
import { inspect, Report } from './verdict';
import { finish, readVisit } from './visit';

const KEY = 'mid-2000-pc-kevin-countdown-v1';
export const TWENTY_MINUTES = 1200;
/** Le temps de monter l'escalier, quand on dit qu'il peut venir. */
const STAIRS = 20;
/** Un onglet endormi se réveille en retard : ce temps-là ne compte pas. */
const LONGEST_TICK = 2;

/** Le temps que son père peut passer devant l'écran. */
const LONGEST_LOOK_MS = 60_000;

/** Ce que Kévin envoie depuis la fenêtre de sa sœur, et quand. */
const LOOKOUT: [at: number, key: string][] = [
  [TWENTY_MINUTES - 5, 'start'],
  [720, 'work'],
  [360, 'bread'],
  [120, 'car'],
  [45, 'stairs'],
];

interface CountdownState {
  /** Secondes restantes. */
  left: number;
  /** Ce que son père en a tiré, dès qu'il est devant l'écran. */
  report: Report | null;
}

const stored = (): number => {
  const left = readStored(KEY);
  return typeof left === 'number' && left >= 0 && left <= TWENTY_MINUTES ? left : TWENTY_MINUTES;
};

export const useCountdownStore = create<CountdownState>(() => ({ left: stored(), report: null }));

/** Un message de Kévin, assis devant l'ordinateur de sa sœur. */
export const whisper = (key: string): void => {
  const host = hostInfo(currentMachine());
  sendMessage(host, { from: 'SOPHIE', to: host.name, text: i18n.t(`kevin:lookout.${key}`), time: systemNow() });
};

/** Le chrono s'efface, comme promis. */
const erasePapa = (): void => {
  const { getInstancesByAppId, killInstance } = useAppsStore.getState();
  getInstancesByAppId('papa.exe').forEach(({ pid }) => killInstance(pid));
  const fs = useFsStore.getState();
  for (const path of [getParentPath(JUNK.papa.exe)!, `${SPECIAL_PATHS.startup}\\PAPA.lnk`]) {
    if (fs.exists(path)) fs.deletePermanently(path);
  }
};

/** Il entre : tout se joue sur ce que l'ordinateur montre à cet instant. */
const arrive = (): void => {
  useStartMenuStore.setState({ isStartMenuVisible: false, dialog: null });
  useOverlaysStore.getState().setPowerDialog(null);
  try {
    erasePapa();
  } catch (error) {
    console.error("PAPA.EXE ne s'est pas effacé", error);
  }
  const report = inspect();
  // Kévin n'écrit qu'une fois son père reparti.
  finish(report, Date.now() + LONGEST_LOOK_MS);
  if (report.outcome === 'fooled') tried('pc-kevin-tromper');
  if (report.outcome === 'honest') tried('pc-kevin-honnete');
  // Le vrai bulletin sous les yeux, une conclusion, et plus rien à redire.
  if (report.outcome === 'fooled' && report.findings.every((finding) => finding === 'real')) tried('pc-kevin-parfait');
  useCountdownStore.setState({ left: 0, report });
};

/** Le temps passe, d'une seconde ou deux. */
export const pass = (seconds: number): void => {
  const { left, report } = useCountdownStore.getState();
  if (report || !readVisit().isPrepared) return;
  const next = Math.max(0, left - Math.min(seconds, LONGEST_TICK));
  useCountdownStore.setState({ left: next });
  writeStored(KEY, next);
  LOOKOUT.filter(([at]) => left > at && next <= at).forEach(([, key]) => whisper(key));
  if (next === 0) arrive();
};

/** « C'est bon, il peut venir ». */
export const letHimIn = (): void => {
  const { left } = useCountdownStore.getState();
  if (left <= STAIRS) return;
  useCountdownStore.setState({ left: STAIRS });
  writeStored(KEY, STAIRS);
  whisper('early');
};

/** Fait tourner le chrono tant que la session est ouverte. */
export const watchClock = (): (() => void) => {
  let last = Date.now();
  const timer = window.setInterval(() => {
    const now = Date.now();
    if (!document.hidden) pass((now - last) / 1000);
    last = now;
  }, 1000);
  return () => window.clearInterval(timer);
};
