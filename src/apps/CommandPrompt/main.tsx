import { singleWindowApp } from '@/apps/singleWindowApp';
import { CommandPromptMainWindow } from './components/MainWindow';

/** Invite de commandes (`cmd.exe`). */
export const CommandPromptApp = singleWindowApp(CommandPromptMainWindow);
