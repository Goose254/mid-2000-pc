import { singleWindowApp } from '@/apps/singleWindowApp';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { PictureViewerMainWindow } from './components/MainWindow';

/** Aperçu des images et des télécopies Windows (`shimgvw.dll`). */
export const PictureViewerApp = singleWindowApp<DocumentLaunchArgs>(PictureViewerMainWindow);
