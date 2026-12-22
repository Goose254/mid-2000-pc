import { singleWindowApp } from '@/apps/singleWindowApp';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { WordPadMainWindow } from './components/MainWindow';

/** WordPad (`wordpad.exe`) : textes mis en forme, au format RTF. */
export const WordPadApp = singleWindowApp<DocumentLaunchArgs>(WordPadMainWindow);
