import { singleWindowApp } from '@/apps/singleWindowApp';
import { ScheduledTasksMainWindow } from './components/MainWindow';

/** Tâches planifiées (`mstask.exe`). */
export const ScheduledTasksApp = singleWindowApp(ScheduledTasksMainWindow);
