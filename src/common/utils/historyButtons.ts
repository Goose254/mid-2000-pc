/**
 * Boutons « précédent » et « suivant » de la souris et du clavier : ils agissent
 * sur les fenêtres simulées, jamais sur le navigateur, qui quitterait la page.
 * Chargé avant l'ouverture du disque : aucun store ici.
 */
export type HistoryStep = -1 | 1;

interface Traveller {
  travel: (step: HistoryStep) => void;
  activate: () => void;
  isActive: () => boolean;
}

/** Fenêtres qui ont un historique. */
export const travellers = new Map<string, Traveller>();

const MOUSE_STEPS: Record<number, HistoryStep> = { 3: -1, 4: 1 };
const KEY_STEPS: Record<string, HistoryStep> = { BrowserBack: -1, BrowserForward: 1 };

const activeTraveller = (): Traveller | undefined => [...travellers.values()].find(({ isActive }) => isActive());

/** Comme dans Windows, la fenêtre sous le pointeur. Une boîte de dialogue la bloque : elle vit hors d'elle. */
const travellerUnder = (target: EventTarget | null): Traveller | undefined => {
  const element = target instanceof Element ? target.closest<HTMLElement>('[data-window-id]:not([data-taskbar-button])') : null;
  return travellers.get(element?.dataset.windowId ?? '');
};

const handleMouse = (event: MouseEvent): void => {
  const step = MOUSE_STEPS[event.button];
  if (!step) return;
  // Annuler `pointerdown` ferait taire `mouseup`, où le navigateur change de page.
  if (!event.type.startsWith('pointer')) event.preventDefault();
  event.stopImmediatePropagation();
  if (event.type === 'mousedown') travellerUnder(event.target)?.activate();
  if (event.type === 'mouseup') travellerUnder(event.target)?.travel(step);
};

const handleKey = (event: KeyboardEvent): void => {
  // Alt+flèche : les fenêtres concernées s'en occupent déjà.
  if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) event.preventDefault();
  const step = KEY_STEPS[event.key];
  if (!step) return;
  event.preventDefault();
  activeTraveller()?.travel(step);
};

const GUARD = 'mid-2000-pc';

/**
 * Au-dessus d'une page d'un autre site, les boutons s'adressent au navigateur
 * sans passer par ici. Une étape de plus dans son historique l'arrête avant
 * qu'il quitte la simulation.
 */
export const guardHistory = (): void => {
  if (window.history.state !== GUARD) window.history.pushState(GUARD, '');
};

/** Le navigateur est remonté plus haut que la première page du cadre. */
const handlePop = ({ state }: PopStateEvent): void => {
  if (state === GUARD || !document.querySelector('iframe[data-foreign]')) return;
  guardHistory();
  (travellerUnder(document.querySelector('iframe[data-foreign]:hover')) ?? activeTraveller())?.travel(-1);
};

/** À appeler avant tout autre écouteur, dès l'ouverture de la page. */
export const keepHistoryButtons = (): void => {
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'auxclick'] as const) window.addEventListener(type, handleMouse, true);
  window.addEventListener('keydown', handleKey, true);
  window.addEventListener('popstate', handlePop);
};
