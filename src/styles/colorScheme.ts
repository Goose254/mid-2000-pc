import type { ColorScheme } from '@/common/stores/displayStore';

/** Images et couleurs de chaque modèle ; le bleu est celui des feuilles de style. */
const loaders: Record<Exclude<ColorScheme, 'blue'>, () => Promise<unknown>> = {
  olive: () => import('./schemes/olive.css'),
  silver: () => import('./schemes/silver.css'),
  royale: () => import('./schemes/royale.css'),
  noir: () => import('./schemes/noir.css'),
  zune: () => import('./schemes/zune.css'),
  embedded: () => import('./schemes/embedded.css'),
  'inspirat-aqua': () => import('./schemes/inspirat-aqua.css'),
  'inspirat-graphite': () => import('./schemes/inspirat-graphite.css'),
  'inspirat-typha': () => import('./schemes/inspirat-typha.css'),
};

/** Charge un modèle sans l'appliquer ; un élément le porte avec `data-color-scheme`. */
export const loadColorScheme = async (scheme: ColorScheme): Promise<void> => {
  if (scheme !== 'blue') await loaders[scheme]();
};

let requested: ColorScheme = 'blue';

/** Habille fenêtres, barre des tâches et menu Démarrer ; le modèle est chargé au besoin. */
export const applyColorScheme = async (scheme: ColorScheme): Promise<void> => {
  requested = scheme;
  await loadColorScheme(scheme);
  if (requested === scheme) document.documentElement.dataset.colorScheme = scheme;
};
