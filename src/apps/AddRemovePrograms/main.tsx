import { singleWindowApp } from '@/apps/singleWindowApp';
import { AddRemoveLaunchArgs, AddRemoveMainWindow } from './components/MainWindow';

export type { AddRemoveLaunchArgs };

/** « Ajouter ou supprimer des programmes » (`appwiz.cpl`). */
export const AddRemoveApp = singleWindowApp<AddRemoveLaunchArgs>(AddRemoveMainWindow);
