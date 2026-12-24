import { create } from 'zustand';

import { useSharewareStore } from '../settings';

/** Ce que demande le menu de Pixel ; la scène s'en occupe à l'image suivante. */
export type Order = 'call' | 'ball' | 'bowl' | 'sleep' | 'wake';

interface PixelState {
  order: Order | null;
  /** Elle dort parce qu'on le lui a dit. */
  isAsleep: boolean;
  /** En visite sur le Bureau. */
  isHere: boolean;
}

export const usePixelStore = create<PixelState>(() => ({ order: null, isAsleep: false, isHere: false }));

export const give = (order: Order): void => usePixelStore.setState({ order });

/** L'ordre en attente, une seule fois. */
export const takeOrder = (): Order | null => {
  const { order } = usePixelStore.getState();
  if (order) usePixelStore.setState({ order: null });
  return order;
};

export const isMute = (): boolean => useSharewareStore.getState().settings.isPixelMute;
