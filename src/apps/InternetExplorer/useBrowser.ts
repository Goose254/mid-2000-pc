import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import type { MailLaunchArgs } from '@/apps/Mail/main';
import { openPath } from '@/apps/openPath';
import { useAppsStore } from '@/common/stores/appsStore';
import { pageOpened } from '@/common/tips/detect';
import { tried } from '@/common/tips/triedStore';
import { BLANK_URL, urlOfInput } from './address';
import { preparePage, PreparedPage } from './sanitize';
import { DownloadFile, fetchPage, inspectAddress } from './sites';
import type { LiveSite } from './liveSite';
import { useWebStore } from './webStore';

/** Le temps d'un aller-retour sur le réseau de l'époque, en accéléré. */
const LATENCY = 450;
/** Temps pendant lequel le drapeau de Windows s'agite quand une page vivante s'actualise. */
const LIVE_REFRESH = 300;

interface Travel {
  entries: { url: string; title: string }[];
  index: number;
}

type TravelAction = { type: 'visit'; url: string } | { type: 'travel'; steps: number } | { type: 'title'; title: string };

export const travelReducer = (state: Travel, action: TravelAction): Travel => {
  const { entries, index } = state;
  switch (action.type) {
    case 'visit':
      if (entries[index]?.url === action.url) return state;
      return { entries: [...entries.slice(0, index + 1), { url: action.url, title: action.url }], index: index + 1 };
    case 'travel':
      return { entries, index: Math.min(entries.length - 1, Math.max(0, index + action.steps)) };
    case 'title':
      return { entries: entries.map((entry, position) => (position === index ? { ...entry, title: action.title } : entry)), index };
  }
};

export type Content = { kind: 'page'; page: PreparedPage; html: string } | { kind: 'live'; site: LiveSite } | { kind: 'unreachable' };

export interface Browser {
  url: string;
  content: Content | null;
  isLoading: boolean;
  /** Pages avant et après, la plus proche en tête. */
  back: Travel['entries'];
  forward: Travel['entries'];
  download: DownloadFile | null;
  navigate: (url: string) => void;
  /** Ce que l'utilisateur a tapé dans la barre d'adresse. */
  submitAddress: (text: string) => void;
  travel: (steps: number) => void;
  refresh: () => void;
  /** Titre que se donne une page vivante. */
  setTitle: (title: string) => void;
  stop: () => void;
  closeDownload: () => void;
}

/** Navigation d'une fenêtre : historique, chargement, téléchargements. */
export const useBrowser = (initialUrl: string): Browser => {
  const [history, dispatch] = useReducer(travelReducer, { entries: [{ url: initialUrl, title: initialUrl }], index: 0 });
  const { url } = history.entries[history.index];
  const [content, setContent] = useState<Content | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [download, setDownload] = useState<DownloadFile | null>(null);
  /** Rechargement demandé, à adresse égale. */
  const [version, setVersion] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    const request = ++requestRef.current;
    setIsLoading(true);
    const wait = new Promise((resolve) => setTimeout(resolve, url === BLANK_URL ? 0 : LATENCY));
    void Promise.all([fetchPage(url).catch(() => ({ kind: 'unreachable' }) as const), wait]).then(([page]) => {
      if (request !== requestRef.current) return;
      setIsLoading(false);
      pageOpened(url);
      if (page.kind === 'live') {
        setContent({ kind: 'live', site: page.site });
        useWebStore.getState().addVisit(url, page.site.title());
        return;
      }
      if (page.kind !== 'html') {
        setContent({ kind: 'unreachable' });
        return;
      }
      const prepared = preparePage(page.html);
      setContent({ kind: 'page', page: prepared, html: page.html });
      const title = prepared.title || url;
      dispatch({ type: 'title', title });
      if (url !== BLANK_URL) useWebStore.getState().addVisit(url, title);
    });
  }, [url, version]);
  useEffect(() => () => void requestRef.current++, []);

  const setTitle = useCallback((title: string) => dispatch({ type: 'title', title }), []);
  const refresh = () => {
    if (content?.kind !== 'live') {
      setVersion((current) => current + 1);
      return;
    }
    const request = ++requestRef.current;
    content.site.refresh();
    setIsLoading(true);
    window.setTimeout(() => request === requestRef.current && setIsLoading(false), LIVE_REFRESH);
  };

  /** Un fichier à télécharger ou un dossier du disque ne remplacent pas la page. */
  const navigate = useCallback((next: string) => {
    if (next.startsWith('mailto:')) {
      const to = decodeURIComponent(next.slice('mailto:'.length).replace(/\?.*$/, ''));
      void useAppsStore.getState().launchApp('msimn.exe', { to } satisfies MailLaunchArgs);
      tried('lien-mailto');
      return;
    }
    void inspectAddress(next)
      .catch(() => ({ kind: 'unreachable' }) as const)
      .then((page) => {
        if (page.kind === 'download') setDownload(page.file);
        else if (page.kind === 'folder' || page.kind === 'document') openPath(page.path);
        else dispatch({ type: 'visit', url: next });
      });
  }, []);

  return {
    url,
    content,
    isLoading,
    back: history.entries.slice(0, history.index).reverse(),
    forward: history.entries.slice(history.index + 1),
    download,
    navigate,
    submitAddress: (text) => {
      const next = urlOfInput(text);
      useWebStore.getState().addTyped(next);
      if (next === url) refresh();
      else navigate(next);
    },
    travel: (steps) => dispatch({ type: 'travel', steps }),
    refresh,
    setTitle,
    stop: () => {
      requestRef.current++;
      setIsLoading(false);
    },
    closeDownload: () => setDownload(null),
  };
};
