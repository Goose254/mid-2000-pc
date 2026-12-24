import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { ComputerManagementWindow, DeviceManagerWindow, EventViewerWindow, ServicesWindow } from './components/consoles';
import { SystemConfigurationWindow } from './components/SystemConfiguration';
import { UpdateDriverWindow } from './components/UpdateDriverWindow';
import type { UpdateDriverLaunchArgs } from './devices/launchArgs';

/** Outils d'administration : les consoles (`.msc`) et l'Utilitaire de configuration système. */
export const ComputerManagementApp = singleWindowApp(ComputerManagementWindow);
export const DeviceManagerApp = singleWindowApp(DeviceManagerWindow);
export const UpdateDriverApp = singleWindowApp<UpdateDriverLaunchArgs>(UpdateDriverWindow, SHEET_WINDOW);
export const EventViewerApp = singleWindowApp(EventViewerWindow);
export const ServicesApp = singleWindowApp(ServicesWindow);
export const SystemConfigurationApp = singleWindowApp(SystemConfigurationWindow, SHEET_WINDOW);
