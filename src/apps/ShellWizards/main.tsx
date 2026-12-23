import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { CleanupWindow } from './components/CleanupWindow';
import { ExtractWindow } from './components/ExtractWindow';
import { ShortcutWindow } from './components/ShortcutWindow';
import type { ExtractLaunchArgs, ShortcutLaunchArgs } from './launchArgs';

/** Assistants de l'Explorateur : extraction, raccourci, nettoyage du Bureau. */
export const ExtractApp = singleWindowApp<ExtractLaunchArgs>(ExtractWindow, SHEET_WINDOW);
export const ShortcutApp = singleWindowApp<ShortcutLaunchArgs>(ShortcutWindow, SHEET_WINDOW);
export const DesktopCleanupApp = singleWindowApp(CleanupWindow, SHEET_WINDOW);
