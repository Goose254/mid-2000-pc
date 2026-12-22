/**
 * État par-instance de l'Explorateur (navigation, sélection, affichage).
 *
 * Chaque fenêtre d'Explorateur possède SON état (l'app est multi-instances) :
 * on utilise donc un `useReducer` local (via un Context), et surtout PAS un
 * store Zustand global qui serait partagé entre toutes les fenêtres.
 */
import type { SortDir, SortKey } from './items';
import { defaultViewMode, Location, sameLocation, ViewMode } from './model';

/** Volet gauche : tâches habituelles, arborescence ou Assistant Recherche. */
export type ExplorerPane = 'tasks' | 'folders' | 'search';

export interface ExplorerState {
  /** Emplacement courant. */
  location: Location;
  /** Pile « Précédente » (le plus récent en fin). */
  back: Location[];
  /** Pile « Suivante » (le plus proche en tête). */
  forward: Location[];
  viewMode: ViewMode;
  pane: ExplorerPane;
  showStatusBar: boolean;
  showGroups: boolean;
  /** Clés des éléments sélectionnés. */
  selection: string[];
  /** Ancre de sélection pour Maj+clic (sélection par plage). */
  selectionAnchor: string | null;
  sortKey: SortKey;
  sortDir: SortDir;
  /** Clé de l'élément en cours de renommage, ou null. */
  renaming: string | null;
}

export const initialExplorerState = (location: Location, showTree: boolean): ExplorerState => ({
  location,
  back: [],
  forward: [],
  viewMode: defaultViewMode(location),
  pane: location.kind === 'search' ? 'search' : showTree ? 'folders' : 'tasks',
  // Masquée d'origine, comme sous Windows XP.
  showStatusBar: false,
  showGroups: false,
  selection: [],
  selectionAnchor: null,
  sortKey: 'name',
  sortDir: 'asc',
  renaming: null,
});

export type ExplorerAction =
  | { type: 'navigate'; location: Location }
  /** Change d'emplacement sans historique : le dossier affiché n'existe plus. */
  | { type: 'replace'; location: Location }
  /** Avance (positif) ou recule (négatif) dans l'historique. */
  | { type: 'travel'; steps: number }
  | { type: 'setView'; mode: ViewMode }
  | { type: 'toggle'; option: 'showStatusBar' | 'showGroups' }
  /** Montre un volet, ou revient aux tâches s'il est déjà là. */
  | { type: 'togglePane'; pane: ExplorerPane }
  | { type: 'select'; keys: string[]; anchor?: string | null }
  | { type: 'setSort'; key: SortKey }
  | { type: 'beginRename'; key: string }
  | { type: 'endRename' };

/** État commun à toute arrivée dans un emplacement. */
const arriveAt = (state: ExplorerState, location: Location): ExplorerState => ({
  ...state,
  location,
  // La vue choisie suit l'utilisateur, sauf en entrant dans un dossier d'images ou en en sortant.
  viewMode:
    defaultViewMode(location) === defaultViewMode(state.location) ? state.viewMode : defaultViewMode(location),
  sortKey: location.kind === state.location.kind ? state.sortKey : 'name',
  selection: [],
  selectionAnchor: null,
  renaming: null,
});

export const explorerReducer = (state: ExplorerState, action: ExplorerAction): ExplorerState => {
  switch (action.type) {
    case 'navigate':
      if (sameLocation(state.location, action.location)) return { ...state, selection: [], renaming: null };
      return { ...arriveAt(state, action.location), back: [...state.back, state.location], forward: [] };
    case 'replace':
      return arriveAt(state, action.location);
    case 'travel': {
      const history = [...state.back, state.location, ...state.forward];
      const index = state.back.length + action.steps;
      if (index < 0 || index >= history.length) return state;
      return {
        ...arriveAt(state, history[index]),
        back: history.slice(0, index),
        forward: history.slice(index + 1),
      };
    }
    case 'setView':
      return { ...state, viewMode: action.mode };
    case 'toggle':
      return { ...state, [action.option]: !state[action.option] };
    case 'togglePane':
      return { ...state, pane: state.pane === action.pane ? 'tasks' : action.pane };
    case 'select':
      return {
        ...state,
        selection: action.keys,
        selectionAnchor: action.anchor !== undefined ? action.anchor : action.keys[action.keys.length - 1] ?? null,
      };
    case 'setSort':
      // Même colonne → inverse la direction ; sinon tri ascendant sur la nouvelle.
      if (state.sortKey === action.key) return { ...state, sortDir: state.sortDir === 'asc' ? 'desc' : 'asc' };
      return { ...state, sortKey: action.key, sortDir: 'asc' };
    case 'beginRename':
      return { ...state, renaming: action.key, selection: [action.key] };
    case 'endRename':
      return { ...state, renaming: null };
  }
};
