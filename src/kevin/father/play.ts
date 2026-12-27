/** Son père joue à DOOM. Il y jouait déjà en 94, et ça se voit un peu. */
import { openPath } from '@/apps/openPath';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { gameProgram } from './visit';
import type { Hand } from './hand';

const press = (type: 'keydown' | 'keyup', code: string): void =>
  void window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'ControlLeft' ? 'Control' : code === 'Space' ? ' ' : code, bubbles: true, cancelable: true }));

/** Ce qu'il fait le plus : avancer, puis se retourner parce qu'il a entendu quelque chose. */
const HABITS: [keys: string[], least: number, most: number][] = [
  [['ArrowUp'], 700, 1900],
  [['ArrowUp'], 700, 1900],
  [['ArrowUp', 'ArrowLeft'], 250, 600],
  [['ArrowUp', 'ArrowRight'], 250, 600],
  [['ArrowLeft'], 200, 700],
  [['ArrowRight'], 200, 700],
  [['ControlLeft'], 300, 900],
  [['Space'], 80, 140],
  [['ArrowDown'], 200, 500],
];

/** Lance le jeu et joue jusqu'à ce qu'on l'arrête (`wait` échoue alors). */
export const play = async ({ wait, until }: Hand): Promise<void> => {
  const path = gameProgram();
  if (!path) return;
  const before = useWindowsStore.getState().windows.map(({ id }) => id);
  openPath(path);
  const id = await until(() => useWindowsStore.getState().windows.find((candidate) => !before.includes(candidate.id))?.id, 20_000);
  if (!id) return;
  const held = new Set<string>();
  const hold = async (keys: string[], ms: number) => {
    // Un clic à côté de l'écran lui a pris la fenêtre des mains.
    if (!useWindowsStore.getState().windows.some((candidate) => candidate.id === id && candidate.isActive)) {
      useWindowsStore.getState().bringToFront(id);
      await wait(60);
    }
    keys.forEach((code) => {
      held.add(code);
      press('keydown', code);
    });
    await wait(ms);
    keys.forEach((code) => {
      held.delete(code);
      press('keyup', code);
    });
  };
  try {
    await wait(3500);
    for (const code of ['Escape', 'Enter', 'Enter', 'Enter']) {
      await hold([code], 90);
      await wait(900);
    }
    await wait(1200);
    // Pas trop vite : chaque geste est décidé après le précédent.
    for (;;) {
      const [keys, least, most] = HABITS[Math.floor(Math.random() * HABITS.length)];
      await hold(keys, least + Math.random() * (most - least));
      await wait(60 + Math.random() * 260);
    }
  } finally {
    held.forEach((code) => press('keyup', code));
  }
};
