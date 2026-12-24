import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { TitleBar } from '../../molecules/TitleBar/TitleBar';
import { CaptionFlight } from './CaptionFlight';
import { CAPTION_FLIGHT_MS, flightOf } from './captionPath';
import styles from './Window.module.scss';
import { useEffectsStore } from '@/common/stores/effectsStore';
import { useTaskbarSettingsStore } from '@/common/stores/taskbarSettingsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { WindowInfo } from '@/common/types/window';
import { ResizePole, resizeGeometry } from '@/common/utils/windowGeometry';
import { getWindowRect, getWindowZIndex } from '@/common/utils/workArea';

export interface TitleBarButtonOptions {
  visible: boolean;
  enabled: boolean;
  action?: (e?: MouseEvent) => void;
}

interface WindowProps {
  id: string;
  children: React.ReactNode;
}

/** Redimensionnement en cours : le bord ou le coin tiré, ou `none`. */
type ResizeState = ResizePole | 'none';

/**
 * Complète un bouton de barre de titre par son action par défaut.
 *
 * Seul un bouton visible et actif, sans action fournie par l'application, la
 * reçoit. L'objet d'origine (lu dans le store) n'est jamais modifié : on en
 * renvoie une copie.
 */
const withDefaultAction = (
  button: TitleBarButtonOptions | undefined,
  defaultAction: () => void
): TitleBarButtonOptions | undefined => {
  if (!button?.visible || !button.enabled || button.action) return button;
  return { ...button, action: defaultAction };
};

export const Window: React.FC<WindowProps> = ({
  id,
  children,
}) => {
  // État local pour la position et la taille
  const {
    title,
    icon,
    zIndex,
    alwaysOnTop,
    fixedSize,
    hideTitleIcon,
    isFrameless,
    isFullScreen,
    size,
    position,
    buttons,
    isActive,
    isMaximized,
    isMinimized,
    isElsewhere,
    animationState,
    preMaximizePosition,
    preMaximizeSize,
  } = useWindowsStore((state) => state.windows.find((w) => id === w.id) || {} as WindowInfo)

  // Une fenêtre agrandie suit la barre des tâches quand elle se masque.
  useTaskbarSettingsStore((state) => state.settings.autoHide);

  // État pour le déplacement / redimensionnement
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState<ResizeState>('none');

  const setWindowPosition = useWindowsStore((state) => state.setWindowPosition);
  const setWindowSize = useWindowsStore((state) => state.setWindowSize);

  /** Sans « Afficher le contenu des fenêtres pendant leur déplacement » : seul un cadre bouge. */
  const [outline, setOutline] = useState<{ x: number; y: number } | null>(null);
  const showsContents = useEffectsStore((state) => !state.settings.off.includes('dragContents'));

  const dragStart = useRef({ x: 0, y: 0 });
  const resizeStart = useRef({ x: 0, y: 0 });
  // Géométrie de la fenêtre au moment où le redimensionnement démarre :
  // le calcul se fait en delta absolu depuis le début du geste, il doit donc
  // toujours partir de la taille/position initiales et non des valeurs courantes.
  const resizeStartGeometry = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const windowRef = useRef<HTMLDivElement>(null);
  /** Dernier élément de la fenêtre à avoir eu le focus. */
  const lastFocused = useRef<HTMLElement | null>(null);

  /** Réduite, en chemin (seule sa barre de titre se voit) ou sur un autre bureau. */
  const isHidden = isMinimized || isElsewhere || animationState === 'minimizing' || animationState === 'restoring';

  const setWindowActive = () => {
    useWindowsStore.getState().bringToFront(id);
  };

  // Boutons de la barre de titre, complétés par les actions par défaut du
  // gestionnaire de fenêtres. Ils sont DÉRIVÉS de l'état du store à chaque
  // changement, sans jamais écrire dans celui-ci pendant le rendu.
  const titleBarButtons = useMemo(() => {
    if (!buttons) return buttons;

    return {
      help: buttons.help,
      minimize: withDefaultAction(buttons.minimize, () => {
        useWindowsStore.getState().toggleMinimizeWindow(id);
      }),
      maximize: withDefaultAction(buttons.maximize, () => {
        // Empêche la maximisation si la fenêtre est de taille fixe
        if (fixedSize) return;

        useWindowsStore.getState().toggleMaximizeWindow(id);
      }),
      close: withDefaultAction(buttons.close, () => {
        useWindowsStore.getState().requestCloseWindow(id);
      }),
    };
  }, [buttons, fixedSize, id]);

  // Gestion du déplacement
  const handleDragging = (e: React.PointerEvent) => {
    // Une fenêtre agrandie ne se déplace pas ; seul le bouton principal (ou le
    // doigt) déplace, et jamais depuis un bouton de la barre de titre.
    if (isMaximized || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;

    setIsDragging(true);
    dragStart.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  // Gestion du redimensionnement
  const handleResizing = (e: React.PointerEvent, pole: ResizePole) => {
    // Empêche le redimensionnement si la fenêtre est fixe ou déjà maximisée
    if (fixedSize || isMaximized || e.button !== 0) return;

    e.stopPropagation();
    setWindowActive();
    setIsResizing(pole);
    resizeStart.current = {
      x: e.clientX,
      y: e.clientY,
    };
    resizeStartGeometry.current = {
      x: position.x,
      y: position.y,
      width: size.width,
      height: size.height,
    };
  };

  // Suivi des mouvements souris quand on est en train de bouger/redimensionner.
  // Le redimensionnement est calculé à partir de la géométrie capturée au début
  // du geste (resizeStartGeometry) : le handler reste ainsi stable pendant tout
  // le drag/resize et peut être une vraie dépendance du useEffect ci-dessous.
  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (isDragging) {
      const target = { x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y };
      if (showsContents) setWindowPosition(id, target);
      else setOutline(target);
    }

    if (isResizing !== 'none') {
      // Taille bornée et bord opposé fixe : voir `resizeGeometry`.
      const { x, y, width, height } = resizeGeometry(
        resizeStartGeometry.current,
        isResizing,
        e.clientX - resizeStart.current.x,
        e.clientY - resizeStart.current.y
      );

      setWindowSize(id, { width, height });
      setWindowPosition(id, { x, y });
    }
  }, [id, isDragging, isResizing, showsContents, setWindowPosition, setWindowSize]);

  // Libération du clic souris (fin déplacement/redimensionnement)
  const handlePointerUp = useCallback(() => {
    if (outline) setWindowPosition(id, outline);
    setOutline(null);
    setIsDragging(false);
    setIsResizing('none');
  }, [id, outline, setWindowPosition]);

  // Attache/détache les events globaux pour suivre le déplacement/redimensionnement
  useEffect(() => {
    if (isDragging || isResizing !== 'none') {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
      return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
      };
    }
  }, [isDragging, isResizing, handlePointerMove, handlePointerUp]);

  // La fenêtre qui devient active reçoit le clavier, là où il était. La liste
  // des fenêtres étant modifiée pendant un clic, celui-ci garde le dernier mot.
  useEffect(() => {
    const element = windowRef.current;
    const focused = document.activeElement;
    if (!isActive || isHidden || !element) return;
    if (element.contains(focused) || focused?.closest('[data-popup]')) return;

    const target = lastFocused.current && element.contains(lastFocused.current) ? lastFocused.current : element;
    target.focus({ preventScroll: true });
  }, [isActive, isHidden]);

  // Gestion du clic en dehors de la fenêtre pour la rendre inactive
  useEffect(() => {
    const handleClickOutsideWindow = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const targetWindowId = target.getAttribute('data-window-id');
      if (
        // Menus et boîtes de dialogue vivent hors du DOM de leur fenêtre.
        !target.closest('[data-popup]') &&
        windowRef.current &&
        !windowRef.current.contains(target) &&
        targetWindowId !== id
      ) {
        useWindowsStore.getState().setWindowInactive(id);
      }
    };
    document.addEventListener('mousedown', handleClickOutsideWindow);

    return () => {
      document.removeEventListener('mousedown', handleClickOutsideWindow);
    };
  }, [id]);

  // Une fenêtre agrandie occupe tout l'écran au-dessus de la barre des tâches.
  const rect = getWindowRect({ isMaximized, position, size, isFullScreen });
  const isMoving = Boolean(animationState && animationState !== 'none');
  const isAnimated = useEffectsStore((state) => !state.settings.off.includes('animations'));
  const flight =
    isMoving && isAnimated
      ? flightOf(
          id,
          animationState,
          rect,
          getWindowRect({ isMaximized: !isMaximized, position: preMaximizePosition ?? position, size: preMaximizeSize ?? size })
        )
      : null;
  const flightTime = flight ? CAPTION_FLIGHT_MS : 0;

  // La fenêtre change d'un coup, une fois sa barre de titre arrivée.
  useLayoutEffect(() => {
    const store = useWindowsStore.getState();
    const complete = {
      minimizing: store.completeMinimizeAnimation,
      restoring: store.completeRestoreAnimation,
      maximizing: store.completeMaximizeAnimation,
      unmaximizing: store.completeUnmaximizeAnimation,
      none: undefined,
    }[animationState ?? 'none'];
    if (!complete) return;

    if (flightTime === 0) {
      complete(id);
      return;
    }
    const timeout = setTimeout(() => complete(id), flightTime);
    return () => clearTimeout(timeout);
    // La durée est celle du départ : un changement de réglage attend la prochaine animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, animationState]);

  // Style inline pour positionner la fenêtre
  const style = {
    top: `${rect.y}px`,
    left: `${rect.x}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    zIndex: getWindowZIndex({ zIndex, alwaysOnTop, isFullScreen }),
    // Réduite, la fenêtre reste montée mais masquée : son contenu (texte non
    // enregistré, partie en cours, dossier affiché) est retrouvé tel quel.
    display: isHidden ? 'none' : 'flex',
  };

  // Affiche-t-on les poignées de redimensionnement ?
  const showResizeHandles = !fixedSize && !isMaximized && !isFullScreen;
  const showsBorders = !isMaximized && !isFrameless && !isFullScreen;

  return (
    <div
      ref={windowRef}
      className={`
        ${styles.window}
        ${isMaximized ? styles.maximized : ''}
        ${fixedSize ? styles.fixed : ''}
        ${isFrameless ? styles.frameless : ''}
        ${isFullScreen ? styles.fullScreen : ''}
        ${!isActive ? styles.inactive + " inactive" : ''}
      `}
      style={style}
      tabIndex={-1}
      onMouseDown={setWindowActive}
      onFocus={(event) => {
        // Les boîtes de dialogue sont des enfants React, mais hors de l'élément.
        if (event.target !== event.currentTarget && event.currentTarget.contains(event.target)) {
          lastFocused.current = event.target as HTMLElement;
        }
      }}
      data-window-id={id} // pour distinguer le clic "outside"
    >
      {showResizeHandles && !isFrameless && (
        <>
          <div className={styles["window-top-resize"]} onPointerDown={(e) => handleResizing(e, 'n')} />
          <div className={`${styles["window-corner-resize"]} ${styles.nw}`} onPointerDown={(e) => handleResizing(e, 'nw')} />
          <div className={`${styles["window-corner-resize"]} ${styles.ne}`} onPointerDown={(e) => handleResizing(e, 'ne')} />
        </>
      )}

      {flight && <CaptionFlight key={animationState} title={title} icon={hideTitleIcon ? undefined : icon} {...flight} />}

      {outline && <div className={styles.outline} style={{ left: outline.x, top: outline.y, width: size.width, height: size.height }} />}

      {/* Barre de titre */}
      {isFrameless ? (
        <span className={styles.titleBarTitleLabel}>{title}</span>
      ) : (
      <div
        className={styles["window-title-bar"]}
        onPointerDown={handleDragging}
        // Le texte en cours de saisie garde le curseur.
        onMouseDown={(event) => event.preventDefault()}
      >
        <TitleBar
          // On passe toutes les informations nécessaires via un objet `options`
          options={{
            title,
            icon: hideTitleIcon ? undefined : icon,
            isMaximized,
            isActive,
            buttons: titleBarButtons,
          }}
        />
      </div>
      )}

      {/* Contenu principal */}
      <div
        className={styles["window-content-wrapper"]}
        onPointerDown={(event) => isFrameless && (event.target as Element).closest('[data-drag-window]') && handleDragging(event)}
      >
        {showsBorders && (
          <div
            className={`${styles["window-left-border"]} ${!showResizeHandles ? styles["no-resize-cursor"] : ""}`}
            onPointerDown={(e) => handleResizing(e, 'w')}
          ></div>
        )}

        <div className={styles["window-content"]}>
          {children}
        </div>

        {showsBorders && (
          <div
            className={`${styles["window-right-border"]} ${!showResizeHandles ? styles["no-resize-cursor"] : ""}`}
            onPointerDown={(e) => handleResizing(e, 'e')}
          ></div>
        )}
      </div>

      {showsBorders && (
        <div
          className={`${styles["window-bottom-border"]} ${!showResizeHandles ? styles["no-resize-cursor"] : ""}`}
          onPointerDown={(e) => handleResizing(e, 's')}
        />
      )}

      {showResizeHandles && (
        <>
          <div
            className={`${styles["window-corner-resize"]} ${styles.sw}`}
            onPointerDown={(e) => handleResizing(e, 'sw')}
          />
          <div
            className={`${styles["window-corner-resize"]} ${styles.se}`}
            onPointerDown={(e) => handleResizing(e, 'se')}
          />
        </>
      )}
    </div>
  );
};
