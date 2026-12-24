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
  /** Couvre tout l'écran, barre des tâches comprise, sans cadre ni titre. */
  isFullScreen?: boolean;
  /** Réduite, la fenêtre n'a pas de bouton dans la barre des tâches. */
  hideWhenMinimized?: boolean;
  /** Sur un autre bureau (Cube) : ouverte, mais ni à l'écran ni dans la barre des tâches. */
  isElsewhere?: boolean;
  /**
   * Demande l'accord de l'application avant la fermeture. Retourne `true` si la
   * fenêtre peut se fermer tout de suite ; sinon l'application affiche sa
   * question (« Voulez-vous enregistrer ? ») et appelle `proceed` si
   * l'utilisateur accepte.
   */
  beforeClose?: (proceed: () => void) => boolean;
  /**
   * Arguments qui rouvriraient l'application où elle en est, texte non enregistré
   * compris : la session passe d'un écran à l'autre avec le Bureau à distance.
   */
  resumeArgs?: () => unknown;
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
}