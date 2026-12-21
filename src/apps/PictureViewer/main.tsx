import { singleWindowApp } from '@/apps/singleWindowApp';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { PictureViewerMainWindow } from './components/MainWindow';

export interface PictureViewerLaunchArgs extends DocumentLaunchArgs {
  /** Commence par le diaporama (« Voir en diaporama »). */
  slideshow?: boolean;
}

/** Aperçu des images et des télécopies Windows (`shimgvw.dll`). */
export const PictureViewerApp = singleWindowApp<PictureViewerLaunchArgs>(PictureViewerMainWindow);
