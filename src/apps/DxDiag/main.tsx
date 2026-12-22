import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { DxDiagMainWindow } from './components/MainWindow';

/** Outil de diagnostic DirectX (`dxdiag.exe`). */
export const DxDiagApp = singleWindowApp(DxDiagMainWindow, FIXED_WINDOW);
