import { singleWindowApp } from '@/apps/singleWindowApp';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { PaintMainWindow } from './components/MainWindow';

/** Paint (`mspaint.exe`). */
export const PaintApp = singleWindowApp<DocumentLaunchArgs>(PaintMainWindow);
