import type { ColorScheme } from '@/common/stores/displayStore';

/** Images et couleurs de chaque modèle ; le bleu est celui des feuilles de style. */
const loaders: Record<Exclude<ColorScheme, 'blue'>, () => Promise<unknown>> = {
  olive: () => import('./schemes/olive.css'),
  silver: () => import('./schemes/silver.css'),
};

let requested: ColorScheme = 'blue';

/** Habille fenêtres, barre des tâches et menu Démarrer ; le modèle est chargé au besoin. */
export const applyColorScheme = async (scheme: ColorScheme): Promise<void> => {
  requested = scheme;
  if (scheme !== 'blue') await loaders[scheme]();
  if (requested === scheme) document.documentElement.dataset.colorScheme = scheme;
};
