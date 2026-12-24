/** Garde ensemble les fenêtres de Zicamp : elles se collent, se suivent, se réduisent et passent devant d'un bloc. */
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { WindowInfo } from '@/common/types/window';
import { getWorkArea } from '@/common/utils/workArea';
import { Box, followers, pushed, snap } from './magnets';

const boxOf = ({ position, size }: WindowInfo): Box => ({ ...position, ...size });

export const holdTogether = (mainId: string, sideIds: string[]): (() => void) => {
  const ours = [mainId, ...sideIds];
  const find = () => new Map(useWindowsStore.getState().windows.filter(({ id }) => ours.includes(id)).map((window) => [window.id, window]));
  let before = find();
  let isBusy = false;

  const settle = (now: Map<string, WindowInfo>): void => {
    const { setWindowPosition, updateWindow, bringToFront } = useWindowsStore.getState();
    const [main, old] = [now.get(mainId), before.get(mainId)];
    const sides = sideIds.flatMap((id) => (before.has(id) && now.has(id) ? [id] : []));
    const oldSides = Object.fromEntries(sides.map((id) => [id, boxOf(before.get(id)!)]));

    if (main && old && (main.position !== old.position || main.size !== old.size)) {
      const [box, was] = [boxOf(main), boxOf(old)];
      const attached = followers(was, oldSides);
      if (box.width !== was.width || box.height !== was.height) {
        attached.forEach((id) => setWindowPosition(id, pushed(oldSides[id], was, main.size)));
      } else {
        const place = snap(box, [], getWorkArea());
        if (place.x !== box.x || place.y !== box.y) setWindowPosition(mainId, place);
        attached.forEach((id) => setWindowPosition(id, { x: oldSides[id].x + place.x - was.x, y: oldSides[id].y + place.y - was.y }));
      }
    } else {
      for (const id of sides) {
        const box = boxOf(now.get(id)!);
        if (box.x === oldSides[id].x && box.y === oldSides[id].y) continue;
        const place = snap(box, [...now.values()].filter((window) => window.id !== id && !window.isMinimized).map(boxOf), getWorkArea());
        if (place.x !== box.x || place.y !== box.y) setWindowPosition(id, place);
      }
    }

    if (main && old && main.isMinimized !== old.isMinimized) sides.forEach((id) => updateWindow(id, { isMinimized: main.isMinimized }));

    // Cliquer sur l'une les ramène toutes devant.
    const active = ours.find((id) => now.get(id)?.isActive);
    if (active && !ours.some((id) => before.get(id)?.isActive)) {
      ours.filter((id) => id !== active && now.has(id) && !now.get(id)!.isMinimized).forEach(bringToFront);
      bringToFront(active);
    }
  };

  return useWindowsStore.subscribe(() => {
    if (isBusy) return;
    isBusy = true;
    settle(find());
    before = find();
    isBusy = false;
  });
};
