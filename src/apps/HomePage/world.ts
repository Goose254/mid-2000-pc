/** Ce que Windows apporte à la page : astuces essayées, coups de pouce, fêtes. */
import { POPUP_WINDOW } from '@/apps/InternetExplorer/popupWindow';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { usePlayerStore } from '@/apps/MediaPlayer/playerStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Moment, triedCount, useTriedStore } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { homePageUrl } from './address';
import { Game, hasSkill, World } from './engine/game';
import { Season, seasonOf } from './engine/seasons';

export const BOOSTS = ['start', 'defrag', 'mail', 'tasks', 'music', 'saver', 'home'] as const;
export type BoostId = (typeof BOOSTS)[number];

export interface Boost {
  id: BoostId;
  /** 0,5 pour +50 %. */
  bonus: number;
  /** Fin, en millisecondes réelles ; aucune pour ce qui dure tant que Windows reste ainsi. */
  until?: number;
}

const MINUTE = 60_000;
/** Gestes qui aident un moment. */
const MOMENTS: Record<Moment, { bonus: number; minutes: number }> = {
  start: { bonus: 0.5, minutes: 10 },
  defrag: { bonus: 0.3, minutes: 30 },
  mail: { bonus: 0.2, minutes: 5 },
};
const TASK_BONUS = 0.02;
const MAX_TASKS = 25;

export const isMoment = (id: BoostId): id is Moment => id in MOMENTS;
export const minutesOf = (game: Game, moment: Moment): number => MOMENTS[moment].minutes * (hasSkill(game, 'maintenance') ? 2 : 1);

/** Fenêtres ouvertes, hors celle de la page et ses publicités : elles ne sont pas du travail. */
const tasks = (): number => Math.min(MAX_TASKS, Math.max(0, useWindowsStore.getState().windows.filter(({ id }) => !id.includes(POPUP_WINDOW)).length - 1));

export const boostsNow = (game: Game, now: number): Boost[] => {
  const { moments } = useTriedStore.getState().settings;
  const boosts = (Object.keys(MOMENTS) as Moment[]).flatMap((id): Boost[] => {
    const since = moments[id];
    if (since === undefined || since > now) return [];
    const until = since + minutesOf(game, id) * MINUTE;
    return now < until ? [{ id, bonus: MOMENTS[id].bonus, until }] : [];
  });
  const open = tasks();
  if (open > 0) boosts.push({ id: 'tasks', bonus: open * TASK_BONUS });
  if (usePlayerStore.getState().status === 'playing') boosts.push({ id: 'music', bonus: 0.1 });
  if (useSystemStore.getState().isScreensaverRunning) boosts.push({ id: 'saver', bonus: 0.25 });
  if (useWebStore.getState().homePage === homePageUrl()) boosts.push({ id: 'home', bonus: 0.1 });
  return boosts;
};

export interface Weather {
  world: World;
  boosts: Boost[];
  season: Season | null;
}

export const weatherOf = (game: Game, now: number): Weather => {
  const boosts = boostsNow(game, now);
  const season = seasonOf(systemDate());
  return {
    boosts,
    season,
    world: { tips: triedCount(), boosts: boosts.reduce((total, { bonus }) => total + bonus, 0), isSeason: season !== null },
  };
};
