import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { CalculatorMainWindow } from './components/MainWindow';

/** Calculatrice (`calc.exe`), standard et scientifique. */
export const CalculatorApp = singleWindowApp(CalculatorMainWindow, FIXED_WINDOW);
