import { create } from 'zustand';
import { WindowInfo, WindowAnimationState } from '../types/window';
import { bringToFrontPreservingZOrder } from '../utils/bringWindowToFront';
import { Arrangement, arrangeWindows } from '../utils/arrangeWindows';
import { clampWindowPosition, fitWindow } from '../utils/windowGeometry';
import { getWorkArea } from '../utils/workArea';
import { getWindowKind } from '../utils/windowId';
import { tried } from '../tips/triedStore';
import { useAppsStore } from './appsStore';

const DEFAULT_WINDOW_POSITION: WindowInfo['position'] = { x: 100, y: 100 };
const DEFAULT_WINDOW_SIZE: WindowInfo['size'] = { width: 600, height: 400 };
const WINDOW_CASCADE_OFFSET = 30;

const windowPlacementMemory: Record<string, { position: WindowInfo['position']; size: WindowInfo['size'] }> = {};

const hasPositionCollision = (windows: WindowInfo[], position: WindowInfo['position']): boolean =>
  windows.some(
    (window) =>
      !window.isElsewhere &&
      !window.isMinimized &&
      !window.isMaximized &&
      window.position.x === position.x &&
      window.position.y === position.y
  );

/**
 * Décale la fenêtre tant qu'une autre occupe exactement la même position. Quand
 * la cascade atteint le bord de l'écran, elle repart de l'autre bord au lieu
 * d'en sortir.
 */
const getCascadedPosition = (
  windows: WindowInfo[],
  initialPosition: WindowInfo['position'],
  size: WindowInfo['size']
): WindowInfo['position'] => {
  const area = getWorkArea();
  const wrap = (value: number, limit: number) =>
    Number.isFinite(limit) && value > limit ? value % (Math.max(0, limit) + 1) : value;

  let nextPosition = { ...initialPosition };
  // Autant d'essais que de fenêtres suffisent, sauf écran minuscule.
  for (let attempt = 0; attempt <= windows.length && hasPositionCollision(windows, nextPosition); attempt += 1) {
    nextPosition = {
      x: wrap(nextPosition.x + WINDOW_CASCADE_OFFSET, area.width - size.width),
      y: wrap(nextPosition.y + WINDOW_CASCADE_OFFSET, area.height - size.height),
    };
  }

  return nextPosition;
};

/**
 * Passe le focus à la fenêtre visible la plus haute, comme le fait Windows XP
 * quand la fenêtre active disparaît (fermée ou réduite). `leavingId` désigne
 * cette fenêtre sur le départ, qui ne peut pas le recevoir. S'il ne reste
 * aucune fenêtre visible, plus aucune n'est active. L'empilement ne change pas.
 */
const focusTopWindow = (windows: WindowInfo[], leavingId?: string): WindowInfo[] => {
  const top = windows
    .filter((window) => window.id !== leavingId && !window.isElsewhere && !window.isMinimized && window.animationState !== 'minimizing')
    .reduce<WindowInfo | undefined>(
      (highest, window) => (!highest || window.zIndex > highest.zIndex ? window : highest),
      undefined
    );

  return windows.map((window) => {
    const isActive = window.id === top?.id;
    return window.isActive === isActive ? window : { ...window, isActive };
  });
};

/**
 * Fenêtres qui ont un bouton dans la barre des tâches : celles que l'on peut
 * réduire, et les feuilles de propriétés. Les boîtes de dialogue comme
 * « Exécuter » n'en ont pas. L'ordre est celui d'ouverture, indépendant de
 * l'empilement.
 */
export const selectTaskbarWindows = (windows: WindowInfo[]): WindowInfo[] =>
  windows.filter(
    (window) =>
      !window.isElsewhere &&
      Boolean(window.taskbarButton || (window.buttons?.minimize?.visible && window.buttons.minimize.enabled)) &&
      !(window.isMinimized && window.hideWhenMinimized)
  );

export interface WindowsState {
  windows: WindowInfo[];

  openWindow: (
    id: string,
    appPid: string,
    title: string,
    content: React.ReactNode,
    icon?: React.ReactElement,
    options?: Partial<Pick<
      WindowInfo,
      | 'position'
      | 'size'
      | 'fixedSize'
      | 'taskbarButton'
      | 'hideTitleIcon'
      | 'isFrameless'
      | 'buttons'
    >>
  ) => void;
  /** Ferme la fenêtre sans rien demander à l'application. */
  closeWindow: (id: string) => void;
  /**
   * Ferme la fenêtre comme le ferait l'utilisateur : l'application peut d'abord
   * poser une question (voir `WindowInfo.beforeClose`). `onClosed` est appelé
   * une fois la fenêtre fermée, jamais si l'utilisateur annule.
   */
  requestCloseWindow: (id: string, onClosed?: () => void) => void;
  /**
   * Demande leur accord, une par une, aux fenêtres qui ont une question à poser
   * (fin de session, arrêt), puis appelle `onReady`. Une annulation arrête tout.
   */
  confirmCloseAll: (onReady: () => void) => void;
  /** Oublie toutes les fenêtres (fin de session). */
  resetWindows: () => void;
  bringToFront: (id: string) => void;
  setWindowInactive: (id: string) => void;
  setWindowPosition: (id: string, position: WindowInfo["position"]) => void;
  setWindowSize: (id: string, size: WindowInfo["size"]) => void;
  toggleMinimizeWindow: (id: string, force?: boolean) => void;
  /** Rend la fenêtre visible (même réduite) et la met au premier plan. */
  restoreWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;

  // Animation completion methods (called from Window component once its caption has arrived)
  completeMinimizeAnimation: (id: string) => void;
  completeRestoreAnimation: (id: string) => void;
  completeMaximizeAnimation: (id: string) => void;
  completeUnmaximizeAnimation: (id: string) => void;

  updateWindow: (id: string, newConfig: Partial<WindowInfo>) => void;
  /** Ramène les fenêtres dans l'écran quand celui-ci change de taille. */
  keepWindowsInWorkArea: () => void;
  /** Cascade ou mosaïque des fenêtres visibles (menu de la barre des tâches). */
  arrange: (arrangement: Arrangement) => void;
  /** Réduit toutes les fenêtres ; si elles le sont déjà, remet celles de la dernière fois. */
  toggleDesktop: () => void;
  /** Ne garde à l'écran que les fenêtres d'un bureau ; la plus haute devient active. */
  showOnly: (isHere: (id: string) => boolean) => void;
}

/** Fenêtres réduites par « Afficher le Bureau », pour les remettre ensuite. */
let hiddenByShowDesktop = new Set<string>();

export const useWindowsStore = create<WindowsState>((set, get) => ({
  windows: [],

  // --------------------------------------
  // Récupérer les informations d'une fenêtre
  // --------------------------------------
  getWindowById: (id: string) => get().windows.filter((w) => id === w.id),

  // --------------------------------------
  // Ouvrir ou restaurer une fenêtre
  // --------------------------------------
  openWindow: (
    id,
    appPid,
    title,
    content,
    icon,
    options = {}
  ) => {
    set((prev) => {
      const existing = prev.windows.find((w) => w.id === id && w.appPid === appPid);
      if (existing) {
        // Si elle existe déjà : si elle est minimisée, on la restaure.
        // Puis on la "bringToFront".
        const updated = prev.windows.map((w) =>
          w.id === id
            ? { ...w, isMinimized: false, animationState: w.isMinimized ? ('restoring' as WindowAnimationState) : w.animationState }
            : w
        );

        return {
          ...prev,
          windows: bringToFrontPreservingZOrder(updated, id),
        };
      } else {
        // Nouvelle fenêtre
        const currentMaxZ = prev.windows.reduce(
          (acc, w) => Math.max(acc, w.zIndex),
          0
        );

        const rememberedPlacement = windowPlacementMemory[getWindowKind(id, appPid)];

        const basePosition = rememberedPlacement?.position ?? options.position ?? DEFAULT_WINDOW_POSITION;
        const baseSize = rememberedPlacement?.size ?? options.size ?? DEFAULT_WINDOW_SIZE;
        const fixedSize = options.fixedSize ?? false;
        const { x, y, width, height } = fitWindow({ ...basePosition, ...baseSize }, getWorkArea(), fixedSize);
        const cascadedPosition = getCascadedPosition(prev.windows, { x, y }, { width, height });
  
        const newWindow: WindowInfo = {
          id,
          appPid,
          title,
          icon,
          content,
          position: cascadedPosition,
          size: { width, height },
          isMinimized: false,
          isMaximized: false,
          isActive: true,
          zIndex: currentMaxZ + 1,

          // Les nouvelles options, avec une valeur par défaut si non fourni
          fixedSize,
          taskbarButton: options.taskbarButton,
          hideTitleIcon: options.hideTitleIcon,
          isFrameless: options.isFrameless,
          buttons: {
            help: {
              visible: options.buttons?.help?.visible ?? false,
              enabled: options.buttons?.help?.enabled ?? false,
              action: options.buttons?.help?.action,
            },
            minimize: {
              visible: options.buttons?.minimize?.visible ?? true,
              enabled: options.buttons?.minimize?.enabled ?? true,
              action: options.buttons?.minimize?.action,
            },
            maximize: {
              visible: options.buttons?.maximize?.visible ?? true,
              enabled: options.buttons?.maximize?.enabled ?? true,
              action: options.buttons?.maximize?.action,
            },
            close: {
              visible: options.buttons?.close?.visible ?? true,
              enabled: options.buttons?.close?.enabled ?? true,
              action: options.buttons?.close?.action,
            },
          },

          // Animation state
          animationState: 'none',
        };
  
        // Une seule fenêtre active à la fois : la nouvelle prend le focus aux
        // autres (une application peut en ouvrir une autre sans clic sur le
        // bureau, par exemple l'Explorateur qui lance le Bloc-notes).
        const others = prev.windows.map((w) => (w.isActive ? { ...w, isActive: false } : w));

        return {
          ...prev,
          windows: [...others, newWindow],
        };
      }
    });
  },

  // --------------------------------------
  // Fermer une fenêtre
  // --------------------------------------
  closeWindow: (id) => {
    const closing = get().windows.find((w) => w.id === id);

    set((prev) => {
      // Récupérer la fenêtre à fermer
      const windowToClose = prev.windows.find((w) => w.id === id);

      if (windowToClose) {
        const rememberedPosition =
          windowToClose.isMaximized && windowToClose.preMaximizePosition
            ? windowToClose.preMaximizePosition
            : windowToClose.position;
        const rememberedSize =
          windowToClose.isMaximized && windowToClose.preMaximizeSize
            ? windowToClose.preMaximizeSize
            : windowToClose.size;

        windowPlacementMemory[getWindowKind(id, windowToClose.appPid)] = {
          position: { ...rememberedPosition },
          size: { ...rememberedSize },
        };
      }

      // Filtrer la liste pour exclure la fenêtre fermée
      const updatedWindows = prev.windows.filter((w) => w.id !== id);

      return {
        ...prev,
        // La fenêtre active vient de disparaître : le focus passe à celle du dessus.
        windows: windowToClose?.isActive ? focusTopWindow(updatedWindows) : updatedWindows,
      };
    });

    // Dernière fenêtre de l'instance : l'application se termine avec elle, sauf si elle reste près de l'horloge.
    const instance = useAppsStore.getState().instances.find(({ pid }) => pid === closing?.appPid);
    if (closing && !instance?.control.staysInTray && !get().windows.some((w) => w.appPid === closing.appPid)) {
      useAppsStore.getState().killInstance(closing.appPid);
    }
  },

  requestCloseWindow: (id, onClosed) => {
    const target = get().windows.find((w) => w.id === id);
    if (!target) {
      onClosed?.();
      return;
    }

    const proceed = () => {
      get().closeWindow(id);
      onClosed?.();
    };

    if (target.beforeClose && !target.beforeClose(proceed)) {
      // L'application pose sa question : il faut voir la fenêtre pour répondre.
      get().restoreWindow(id);
      return;
    }
    proceed();
  },

  confirmCloseAll: (onReady) => {
    const next = () => {
      const guarded = get().windows.find((w) => w.beforeClose);
      if (guarded) get().requestCloseWindow(guarded.id, next);
      else onReady();
    };
    next();
  },

  resetWindows: () => set({ windows: [] }),

  // --------------------------------------
  // Mettre la fenêtre en avant
  // --------------------------------------
  bringToFront: (id) => {
    set((prev) => ({
      ...prev,
      windows: bringToFrontPreservingZOrder(prev.windows, id),
    }));
  },

  // --------------------------------------
  // Rendre une fenêtre inActive
  // --------------------------------------
  setWindowInactive: (id) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, isActive: false } : w
      ),
    }));
  },

  // --------------------------------------
  // Déplacer la fenêtre
  // --------------------------------------
  setWindowPosition: (id, position) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, position: clampWindowPosition(position, w.size, getWorkArea()) } : w
      ),
    }));
  },

  // --------------------------------------
  // Redimensionner la fenêtre
  // --------------------------------------
  setWindowSize: (id, size) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, size } : w
      ),
    }));
  },

  // --------------------------------------
  // Minimize / Restore
  // --------------------------------------
  toggleMinimizeWindow: (id, force = false) => {
    set((prev) => {
      const target = prev.windows.find((w) => w.id === id);
      if (!target) return prev;

      const isMinimisable = target.buttons?.minimize?.visible && target.buttons?.minimize?.enabled;
      // En chemin vers la barre des tâches, elle compte déjà comme réduite.
      const isMinimized = target.isMinimized || target.animationState === 'minimizing';
      const isActive = target.isActive;

      // Règles d'exemple :
      // 1. si minimisée => restaurer (et bring to front)
      // 2. si active => minimiser
      // 3. sinon => ramener devant
      const updated = prev.windows.map((w) => {
        if (w.id === id) {
          if (isMinimized) {
            // Start restore animation - set isMinimized to false immediately so window renders
            return { ...w, isMinimized: false, animationState: 'restoring' as WindowAnimationState };
          } else if ((isActive || force) && isMinimisable) {
            // Start minimize animation
            return { ...w, animationState: 'minimizing' as WindowAnimationState, isActive: false };
          } else {
            return { ...w, isMinimized: false };
          }
        }
        // Les autres restent telles qu'elles sont
        return w;
      });

      const willMinimize = !isMinimized && (isActive || force) && Boolean(isMinimisable);

      if (willMinimize) {
        // La fenêtre active part dans la barre des tâches : le focus passe à
        // celle du dessus. Réduire une fenêtre inactive ne change pas le focus.
        return {
          ...prev,
          windows: isActive ? focusTopWindow(updated, id) : updated,
        };
      }

      // Si on restaure (était minimisée) ou si on la ramène devant (n'était pas active),
      // on applique bringToFrontPreservingZOrder
      const needsFront = isMinimized || (!isMinimized && !isActive);

      return {
        ...prev,
        windows: needsFront
          ? bringToFrontPreservingZOrder(updated, id)
          : updated,
      };
    });
  },

  restoreWindow: (id) => {
    set((prev) => ({
      ...prev,
      windows: bringToFrontPreservingZOrder(
        prev.windows.map((w) =>
          w.id === id && (w.isMinimized || w.animationState === 'minimizing')
            ? { ...w, isMinimized: false, animationState: 'restoring' as WindowAnimationState }
            : w
        ),
        id
      ),
    }));
  },

  // Complete minimize animation (called from Window component once its caption has arrived)
  completeMinimizeAnimation: (id: string) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id
          ? { ...w, isMinimized: true, animationState: 'none' as WindowAnimationState }
          : w
      ),
    }));
  },

  // Complete restore animation (called from Window component once its caption has arrived)
  completeRestoreAnimation: (id: string) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id
          ? { ...w, animationState: 'none' as WindowAnimationState }
          : w
      ),
    }));
  },

  // --------------------------------------
  // Maximize / Restore
  // --------------------------------------
  toggleMaximizeWindow: (id) => {
    set((prev) => {
      const target = prev.windows.find((w) => w.id === id);
      // Une fenêtre de taille fixe ne s'agrandit jamais, d'où que vienne l'ordre.
      if (!target || target.fixedSize) return prev;

      const willMaximize = !target.isMaximized;

      const updated = prev.windows.map((w) => {
        if (w.id === id) {
          if (willMaximize) {
            // Save current position and size before maximizing
            return {
              ...w,
              animationState: 'maximizing' as WindowAnimationState,
              preMaximizePosition: { ...w.position },
              preMaximizeSize: { ...w.size },
            };
          } else {
            // Start unmaximize animation
            return { ...w, animationState: 'unmaximizing' as WindowAnimationState };
          }
        }
        return w;
      });

      return { ...prev, windows: updated };
    });
  },

  // Complete maximize animation (called from Window component once its caption has arrived)
  completeMaximizeAnimation: (id: string) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id
          ? { ...w, isMaximized: true, animationState: 'none' as WindowAnimationState }
          : w
      ),
    }));
  },

  // Complete unmaximize animation (called from Window component once its caption has arrived)
  completeUnmaximizeAnimation: (id: string) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id
          ? { ...w, isMaximized: false, animationState: 'none' as WindowAnimationState }
          : w
      ),
    }));
  },

  // --------------------------------------
  // Update générique d'une fenêtre
  // --------------------------------------
  updateWindow: (id, newConfig) => {
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, ...newConfig } : w
      ),
    }));
  },

  keepWindowsInWorkArea: () => {
    const area = getWorkArea();
    set((prev) => ({
      ...prev,
      windows: prev.windows.map((w) => ({ ...w, position: clampWindowPosition(w.position, w.size, area) })),
    }));
  },

  arrange: (arrangement) => {
    tried('fenetres-mosaique');
    set((prev) => {
      const area = getWorkArea();
      const visible = prev.windows.filter((w) => !w.isElsewhere && !w.isMinimized && !w.fixedSize).sort((a, b) => a.zIndex - b.zIndex);
      const placements = new Map(arrangeWindows(visible.length, area, arrangement).map((place, index) => [visible[index].id, place]));
      return {
        ...prev,
        windows: prev.windows.map((w) => {
          const place = placements.get(w.id);
          return place ? { ...w, ...place, isMaximized: false } : w;
        }),
      };
    });
  },

  toggleDesktop: () => {
    set((prev) => {
      const visible = prev.windows.filter((w) => !w.isElsewhere && !w.isMinimized);
      if (visible.length === 0) {
        return {
          ...prev,
          windows: focusTopWindow(
            prev.windows.map((w) => (hiddenByShowDesktop.has(w.id) && !w.isElsewhere ? { ...w, isMinimized: false, animationState: 'none' } : w))
          ),
        };
      }
      hiddenByShowDesktop = new Set(visible.map((w) => w.id));
      return {
        ...prev,
        windows: prev.windows.map((w) => (w.isElsewhere ? w : { ...w, isMinimized: true, isActive: false, animationState: 'none' })),
      };
    });
  },

  showOnly: (isHere) => {
    set((prev) => ({
      windows: focusTopWindow(prev.windows.map((w) => (Boolean(w.isElsewhere) === !isHere(w.id) ? w : { ...w, isElsewhere: !isHere(w.id) }))),
    }));
  },
}));
