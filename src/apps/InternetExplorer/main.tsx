import { singleWindowApp } from '@/apps/singleWindowApp';
import { InternetExplorerMainWindow } from './components/MainWindow';

export interface InternetExplorerLaunchArgs {
  /** Page Web ou raccourci Internet du disque. */
  path?: string;
  url?: string;
}

/** Internet Explorer 6 (`iexplore.exe`). */
export const InternetExplorerApp = singleWindowApp<InternetExplorerLaunchArgs>(InternetExplorerMainWindow);
