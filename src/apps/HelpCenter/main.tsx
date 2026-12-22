import { singleWindowApp } from '@/apps/singleWindowApp';
import { HelpMainWindow } from './components/MainWindow';
import type { HelpLaunchArgs } from './openHelp';

/** Centre d'aide et de support (`helpctr.exe`). */
export const HelpCenterApp = singleWindowApp<HelpLaunchArgs>(HelpMainWindow);
