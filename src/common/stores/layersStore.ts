import type React from 'react';
import { create } from 'zustand';

interface LayersState {
  /** Ce que des programmes dessinent sur le Bureau, hors de toute fenêtre ; chacun choisit son `z-index`. */
  layers: { id: string; content: React.ReactNode }[];
  /** Ajoute, ou remplace, un calque. */
  show: (id: string, content: React.ReactNode) => void;
  hide: (id: string) => void;
}

export const useLayersStore = create<LayersState>((set) => ({
  layers: [],
  show: (id, content) =>
    set(({ layers }) => ({ layers: layers.some((layer) => layer.id === id) ? layers.map((layer) => (layer.id === id ? { id, content } : layer)) : [...layers, { id, content }] })),
  hide: (id) => set(({ layers }) => (layers.some((layer) => layer.id === id) ? { layers: layers.filter((layer) => layer.id !== id) } : { layers })),
}));
