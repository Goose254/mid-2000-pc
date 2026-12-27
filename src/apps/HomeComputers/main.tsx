import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { HomeComputersMainWindow } from './components/MainWindow';

/** « Ordinateurs de la maison » : ouvre chacun d'eux dans son onglet du navigateur. */
export const HomeComputersApp = singleWindowApp(HomeComputersMainWindow, FIXED_WINDOW);
