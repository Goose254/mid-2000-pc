import { singleWindowApp } from '@/apps/singleWindowApp';
import { PerformanceMainWindow } from './components/MainWindow';

/** Performances (`perfmon.msc`). */
export const PerformanceApp = singleWindowApp(PerformanceMainWindow);
