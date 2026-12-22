import { singleWindowApp } from '@/apps/singleWindowApp';
import { FreeCellMainWindow } from './components/MainWindow';

/** FreeCell (`freecell.exe`). */
export const FreeCellApp = singleWindowApp(FreeCellMainWindow);
