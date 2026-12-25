import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import type { MailLaunchArgs } from '@/apps/Mail/main';
import { openPath } from '@/apps/openPath';
import { useAppsStore } from '@/common/stores/appsStore';
import { pageOpened } from '@/common/tips/detect';
import { tried } from '@/common/tips/triedStore';
import { BLANK_URL, urlOfInput } from './address';
import { preparePage, PreparedPage } from './sanitize';
import { DownloadFile, fetchPage, inspectAddress, Page } from './sites';
import type { LiveSite } from './liveSite';
import { Absence, Copy, isTimeTravel, oldAddress } from './wayback';
import { useWebOptions } from './webOptions';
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

export type Content =
  | { kind: 'page'; page: PreparedPage; html: string }
  | { kind: 'live'; site: LiveSite }
  /** `request` distingue deux affichages de la même copie ; `isSure` une fois que l'archive a dit l'avoir. */
  | { kind: 'archived'; copy: Copy; request: number; isSure: boolean; hasScripts?: boolean }
  | { kind: 'question' }
  | { kind: 'unreachable'; absence?: Absence };

/** Liens suivis dans une vraie page, que seul le navigateur connaît : où l'on en est, et le dernier. */
const FIRST_STEP = { at: 0, last: 0 };

export interface Browser {
  url: string;
  content: Content | null;
  isLoading: boolean;
  /** Pages avant et après, la plus proche en tête. */
  back: Travel['entries'];
  forward: Travel['entries'];
  canGoBack: boolean;
  canGoForward: boolean;
  download: DownloadFile | null;
  navigate: (url: string) => void;
  /** Ce que l'utilisateur a tapé dans la barre d'adresse. */
  submitAddress: (text: string) => void;
  travel: (steps: number) => void;
  refresh: () => void;
  /** Titre que se donne une page vivante. */
  setTitle: (title: string) => void;
  /** Vraie page affichée : elle vient d'arriver, ou un moment a passé. */
  follow: (isArrival: boolean) => void;
  /** Recharge une vraie page, cette fois avec ses scripts. */
  allowScripts: () => void;
  /** L'archive ne répond plus. */
  refuse: () => void;
  /** Montre une copie d'une autre époque que celle du PC. */
  showCopy: (copy: Copy) => void;
  /** Réponse à la question sur archive.org. */
  answer: (isYes: boolean) => void;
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
  const [step, setStep] = useState(FIRST_STEP);
  /** Le peu que le navigateur dit d'une vraie page : la longueur de son historique, et si la prochaine arrivée compte déjà dans `step`. */
  const seen = useRef({ hasArrived: false, length: 0, isCounted: true });
  const show = useCallback((next: Content) => {
    seen.current = { hasArrived: false, length: 0, isCounted: true };
    setStep(FIRST_STEP);
    setContent(next);
  }, []);

  useEffect(() => {
    const request = ++requestRef.current;
    setIsLoading(true);
    const wait = new Promise((resolve) => setTimeout(resolve, url === BLANK_URL ? 0 : LATENCY));
    void Promise.all([fetchPage(url).catch((): Page => ({ kind: 'unreachable' })), wait]).then(([page]) => {
      if (request !== requestRef.current) return;
      if (page.kind === 'archived') {
        const { copy } = page;
        show({ kind: 'archived', copy, request, isSure: false });
        useWebStore.getState().addVisit(url, url);
        void page.verdict.then((found) => {
          if (request !== requestRef.current) return;
          if (found.kind === 'archived') {
            setContent({ kind: 'archived', copy: { ...copy, time: found.copy.time }, request, isSure: true });
            tried('vrai-web');
            if (isTimeTravel()) tried('web-autre-annee');
            return;
          }
          setIsLoading(false);
          show(found);
          if (found.absence.kind === 'unborn') tried('site-pas-encore-ne');
        });
        return;
      }
      setIsLoading(false);
      pageOpened(url);
      if (page.kind === 'live') {
        show({ kind: 'live', site: page.site });
        useWebStore.getState().addVisit(url, page.site.title());
        return;
      }
      if (page.kind !== 'html') {
        show(page.kind === 'question' ? page : { kind: 'unreachable' });
        return;
      }
      const prepared = preparePage(page.html);
      show({ kind: 'page', page: prepared, html: page.html });
      const title = prepared.title || url;
      dispatch({ type: 'title', title });
      if (url !== BLANK_URL) useWebStore.getState().addVisit(url, title);
    });
  }, [url, version, show]);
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

  const showCopy = (copy: Copy, hasScripts?: boolean) => {
    const request = ++requestRef.current;
    setIsLoading(true);
    show({ kind: 'archived', copy, request, isSure: true, hasScripts });
  };

  const travel = (steps: number) => {
    const at = step.at + steps;
    // Dans une vraie page, c'est le navigateur qui revient au lien d'avant.
    if (Math.abs(steps) === 1 && at >= 0 && at <= step.last) {
      seen.current.isCounted = true;
      setStep({ ...step, at });
      window.history.go(steps);
    } else dispatch({ type: 'travel', steps });
  };

  return {
    url,
    content,
    isLoading: isLoading || (content?.kind === 'archived' && !content.isSure),
    back: history.entries.slice(0, history.index).reverse(),
    forward: history.entries.slice(history.index + 1),
    canGoBack: history.index > 0 || step.at > 0,
    canGoForward: history.index < history.entries.length - 1 || step.at < step.last,
    download,
    navigate,
    submitAddress: (text) => {
      const next = oldAddress(urlOfInput(text));
      useWebStore.getState().addTyped(next);
      if (next === url) refresh();
      else navigate(next);
    },
    travel,
    refresh,
    setTitle,
    follow: (isArrival) => {
      const { hasArrived, length, isCounted } = seen.current;
      // Un lien suivi dans un cadre de la page ne prévient pas : il allonge seulement l'historique.
      const grown = hasArrived ? Math.max(0, window.history.length - length) : 0;
      const added = grown || (isArrival && !isCounted ? 1 : 0);
      seen.current = { hasArrived: hasArrived || isArrival, length: window.history.length, isCounted: !isArrival && (grown > 0 || isCounted) };
      if (added > 0) setStep(({ at }) => ({ at: at + added, last: at + added }));
      if (isArrival) setIsLoading(false);
    },
    refuse: () => {
      requestRef.current++;
      setIsLoading(false);
      show({ kind: 'unreachable', absence: { kind: 'silent' } });
    },
    showCopy,
    allowScripts: () => content?.kind === 'archived' && showCopy(content.copy, true),
    answer: (isYes) => {
      if (!isYes) {
        show({ kind: 'unreachable' });
        return;
      }
      useWebOptions.getState().change({ usesArchive: true });
      setVersion((current) => current + 1);
    },
    stop: () => {
      requestRef.current++;
      setIsLoading(false);
      if (content?.kind === 'archived') setContent({ ...content, isSure: true });
    },
    closeDownload: () => setDownload(null),
  };
};
