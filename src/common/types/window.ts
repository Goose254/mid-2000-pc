import { TitleBarButtonOptions } from "@/components/organisms/Window/Window";
import type { ReactElement, ReactNode } from "react";

export type WindowAnimationState = 'none' | 'minimizing' | 'restoring' | 'maximizing' | 'unmaximizing';

export interface WindowInfo {
  id: string;
  appPid: string;
  title: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  isMinimized: boolean;
  isMaximized: boolean;
  isActive: boolean;
  zIndex: number;
  icon?: ReactElement;
  content: ReactNode;
  fixedSize?: boolean;
  /** « Toujours visible » : reste au-dessus des fenêtres ordinaires. */
  alwaysOnTop?: boolean;
  /** Bouton dans la barre des tâches même sans pouvoir être réduite (feuille de propriétés). */
  taskbarButton?: boolean;
  /** Sans icône dans la barre de titre (feuille de propriétés) ; celle de la barre des tâches reste. */
  hideTitleIcon?: boolean;
  /**
   * Sans barre de titre ni bordures : le contenu dessine sa forme, et la
   * fenêtre se tire par ses éléments `data-drag-window`.
   */
  isFrameless?: boolean;
  /** Réduite, la fenêtre n'a pas de bouton dans la barre des tâches. */
  hideWhenMinimized?: boolean;
  /**
   * Demande l'accord de l'application avant la fermeture. Retourne `true` si la
   * fenêtre peut se fermer tout de suite ; sinon l'application affiche sa
   * question (« Voulez-vous enregistrer ? ») et appelle `proceed` si
   * l'utilisateur accepte.
   */
  beforeClose?: (proceed: () => void) => boolean;
  buttons?: {
    help?: TitleBarButtonOptions;
    minimize?: TitleBarButtonOptions;
    maximize?: TitleBarButtonOptions;
    close?: TitleBarButtonOptions;
  }
  // Animation state
  animationState?: WindowAnimationState;
  // Position and size before maximize (for restoration animation)
  preMaximizePosition?: { x: number; y: number };
  preMaximizeSize?: { width: number; height: number };
  // Taskbar button position (for minimize/restore animation)
  taskbarButtonRect?: DOMRect;
}