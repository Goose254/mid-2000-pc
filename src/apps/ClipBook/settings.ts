import { createSettingsStore } from '@/common/stores/settingsStore';
import type { Page } from './album';

export type View = 'contents' | 'thumbnails' | 'page';

export const useAlbumStore = createSettingsStore<{ pages: Page[]; view: View; showsToolbar: boolean; showsStatusBar: boolean }>('mid-2000-pc-clipbook-v1', {
  pages: [],
  view: 'contents',
  showsToolbar: true,
  showsStatusBar: true,
});
