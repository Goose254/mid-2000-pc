import { singleWindowApp } from '@/apps/singleWindowApp';
import { CommandPromptMainWindow } from './components/MainWindow';

export interface CommandPromptLaunchArgs {
  /** Fichier de commandes à exécuter ; la fenêtre se ferme ensuite. */
  path?: string;
}

/** Invite de commandes (`cmd.exe`). */
export const CommandPromptApp = singleWindowApp<CommandPromptLaunchArgs>(CommandPromptMainWindow);
