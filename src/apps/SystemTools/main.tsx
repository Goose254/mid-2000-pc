import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { FIXED_WINDOW, SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { CharacterMapMainWindow } from './components/CharacterMap';
import { DefragmenterMainWindow } from './components/Defragmenter';
import { DiskCleanupMainWindow } from './components/DiskCleanup';
import { RegistryEditorMainWindow } from './components/RegistryEditor';
import { SoundRecorderMainWindow } from './components/SoundRecorder';
import { SystemInformationMainWindow } from './components/SystemInformation';
import { VolumeMixerMainWindow } from './components/VolumeMixer';

/** Outils système et accessoires de divertissement. */
export const CharacterMapApp = singleWindowApp(CharacterMapMainWindow, FIXED_WINDOW);
export const DefragmenterApp = singleWindowApp(DefragmenterMainWindow);
export const DiskCleanupApp = singleWindowApp(DiskCleanupMainWindow, SHEET_WINDOW);
export const RegistryEditorApp = singleWindowApp<DocumentLaunchArgs>(RegistryEditorMainWindow);
export const SoundRecorderApp = singleWindowApp(SoundRecorderMainWindow, FIXED_WINDOW);
export const SystemInformationApp = singleWindowApp(SystemInformationMainWindow);
export const VolumeMixerApp = singleWindowApp(VolumeMixerMainWindow, FIXED_WINDOW);
