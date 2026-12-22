import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { InternetOptionsWindow } from './InternetOptionsWindow';

/** « Options Internet » (`inetcpl.cpl`). */
export const InternetOptionsApp = singleWindowApp(InternetOptionsWindow, SHEET_WINDOW);
