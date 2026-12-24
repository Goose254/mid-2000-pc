import type { LiveSite } from '@/apps/InternetExplorer/liveSite';
import { HomePage } from './components/HomePage';
import { windowTitle } from './page';
import { pageSource } from './source';
import { refreshPage, useHomePageStore } from './store';

/** La page perso, telle que le navigateur la charge. */
export const homePageSite: LiveSite = {
  title: () => windowTitle(useHomePageStore.getState().game),
  refresh: refreshPage,
  source: pageSource,
  Page: HomePage,
};
