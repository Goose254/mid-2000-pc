import { describe, expect, it } from 'vitest';
import type { WindowInfo } from '@/common/types/window';
import { groupTaskbarWindows } from '../taskbarGroups';

const windows = ['a1', 'b1', 'a2', 'a3', 'b2'].map((id) => ({ id }) as WindowInfo);
const group = (width: number) =>
  groupTaskbarWindows(windows, (window) => window.id[0], width).map((entry) => entry.windows.map(({ id }) => id).join('+'));

describe('groupTaskbarWindows', () => {
  it('laisse un bouton par fenêtre tant que la place suffit', () => {
    expect(group(Infinity)).toEqual(['a1', 'b1', 'a2', 'a3', 'b2']);
    expect(group(450)).toEqual(['a1', 'b1', 'a2', 'a3', 'b2']);
  });

  it("groupe d'abord l'application qui a le plus de fenêtres", () => {
    expect(group(300)).toEqual(['a1+a2+a3', 'b1', 'b2']);
  });

  it('groupe tout quand la place manque vraiment', () => {
    expect(group(50)).toEqual(['a1+a2+a3', 'b1+b2']);
  });
});
