import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { RemoteDesktopMainWindow } from './components/MainWindow';

/** Connexion Bureau à distance (`mstsc.exe`) ; reçoit un fichier .rdp à ouvrir. */
export const RemoteDesktopApp = singleWindowApp<DocumentLaunchArgs>(RemoteDesktopMainWindow, FIXED_WINDOW);
