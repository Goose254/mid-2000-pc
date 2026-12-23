import { singleWindowApp } from '@/apps/singleWindowApp';
import { CommandPromptMainWindow } from './components/MainWindow';

export interface CommandPromptLaunchArgs {
  /** Fichier de commandes à exécuter ; la fenêtre se ferme ensuite. */
  path?: string;
  /** Console d'une session reprise : son dossier et ce qu'elle affichait. */
  cwd?: string;
  output?: string;
}

/** Invite de commandes (`cmd.exe`). */
export const CommandPromptApp = singleWindowApp<CommandPromptLaunchArgs>(CommandPromptMainWindow);
