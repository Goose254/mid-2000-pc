import { create } from 'zustand';

import { readStored, writeStored } from '@/common/utils/storage';
import { systemNow } from '@/common/utils/systemClock';
import { HOME_URL } from './address';

const STORAGE_KEY = 'mid-2000-pc-browser-v1';
const MAX_VISITS = 100;
const MAX_TYPED = 12;

interface Visit {
  url: string;
  title: string;
  time: number;
}

interface BrowserData {
  homePage: string;
  /** Pages vues, la plus récente en tête ; une adresse n'y figure qu'une fois. */
  visits: Visit[];
  /** Adresses saisies au clavier, pour la liste de la barre d'adresse. */
  typed: string[];
}

interface WebState extends BrowserData {
  addVisit: (url: string, title: string) => void;
  addTyped: (address: string) => void;
  setHomePage: (url: string) => void;
  /** Oublie des pages de l'historique. */
  removeVisits: (urls: string[]) => void;
  clearTyped: () => void;
  clearHistory: () => void;
}

/** Page de démarrage et historique, communs à toutes les fenêtres d'Internet Explorer. */
export const useWebStore = create<WebState>((set, get) => {
  const change = (data: Partial<BrowserData>) => {
    set(data);
    const { homePage, visits, typed } = get();
    writeStored(STORAGE_KEY, { homePage, visits, typed });
  };
  return {
    homePage: HOME_URL,
    visits: [],
    typed: [],
    ...(readStored(STORAGE_KEY) as Partial<BrowserData> | null),
    addVisit: (url, title) =>
      change({ visits: [{ url, title, time: systemNow() }, ...get().visits.filter((visit) => visit.url !== url)].slice(0, MAX_VISITS) }),
    addTyped: (address) =>
      change({ typed: [address, ...get().typed.filter((typed) => typed !== address)].slice(0, MAX_TYPED) }),
    setHomePage: (homePage) => change({ homePage }),
    removeVisits: (urls) => change({ visits: get().visits.filter(({ url }) => !urls.includes(url)) }),
    clearTyped: () => change({ typed: [] }),
    clearHistory: () => change({ visits: [], typed: [] }),
  };
});
