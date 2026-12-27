/** Le Web de la simulation : quelques sites d'époque, rangés dans `pages/<langue>`. */
import { isOnline } from '@/common/stores/networkStore';
import i18n from 'i18next';

import { findPackage, setupContent } from '@/common/drivers/packages';
import { archiveFiles, PATCHER_CONTENT, STYLE_ARCHIVES } from '@/common/visualStyles/catalog';
import { createFileNode } from '@/common/fs/tree';
import type { FsNode } from '@/common/fs/types';
import { currentUserName, HOME_PAGE_HOST, homePagePath, homePageUrl, savedHomePage } from '@/apps/HomePage/address';
import { formatNumber } from '@/apps/HomePage/engine/numbers';
import { currentMachine } from '@/common/network/machine';
import { programDownload, programValues } from '@/apps/Programs/downloads';
import { getBaseName, useFsStore } from '@/common/fs';
import { useComputerStore } from '@/common/stores/computerStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';
import { escapeHtml } from '@/common/utils/escapeHtml';
import { readStored, writeStored } from '@/common/utils/storage';
import { systemDate, systemNow } from '@/common/utils/systemClock';
import { publishedPage } from '@/kevin/site';
import { BLANK_URL, pathOfUrl } from './address';
import type { LiveSite } from './liveSite';
import { framePage, inFrame, PORTFOLIO_FRAME, PORTFOLIO_GUESTBOOK, PORTFOLIO_PAGES, portfolioValues } from './portfolio';
import { findTips, TIPS_PAGES, tipsValues } from './tipsSite';
import { Absence, Copy, findCopy, Found, isOldAddress, nearestCopy, realWebValues } from './wayback';
import { useWebOptions } from './webOptions';
import { updateHtml } from './windowsUpdate';

const sources = import.meta.glob<string>('./pages/*/*.html', { query: '?raw', import: 'default' });

/** Adresses et leur page ; un site a plusieurs entrées. */
export const PAGES: Record<string, string> = {
  'www.toile2000.pc/': 'home',
  'www.toile2000.pc/recherche': 'search',
  'membres.toile2000.pc/kevin/': 'kevin',
  'www.bidouille.pc/': 'forum',
  'www.bidouille.pc/sujet/1': 'topic-reveal',
  'www.bidouille.pc/sujet/2': 'topic-blue',
  'www.bidouille.pc/sujet/3': 'topic-driver',
  'www.telecharge.pc/': 'downloads',
  'www.bidouille.pc/sujet/4': 'topic-styles',
  'www.bidouille.pc/sujet/5': 'topic-floppy',
  'www.habillage-xp.pc/': 'styles',
  'www.pilotes.pc/': 'drivers',
  ...TIPS_PAGES,
  'www.windowsupdate.pc/': 'update-home',
  'www.windowsupdate.pc/analyse': 'update-scan',
  'www.windowsupdate.pc/installer': 'update-install',
  'www.windowsupdate.pc/historique': 'update-history',
  'www.catalogue-windows.pc/': 'catalog',
  'www.cherche-tout.pc/': 'cherche-tout',
  'www.msn.pc/': 'msn',
  'www.essayez-moi.pc/': 'shareware',
  'www.essayez-moi.pc/rondepi': 'shareware-rondepi',
  'www.essayez-moi.pc/souffrepc': 'shareware-souffrepc',
  ...PORTFOLIO_PAGES,
  'www.essayez-moi.pc/doom': 'shareware-doom',
  'www.essayez-moi.pc/licences': 'shareware-licences',
  'www.essayez-moi.pc/pixel': 'shareware-pixel',
  'www.essayez-moi.pc/cassebureau': 'shareware-cassebureau',
  'www.essayez-moi.pc/aquarium': 'shareware-aquarium',
  'www.essayez-moi.pc/apesanteur': 'shareware-apesanteur',
  'www.essayez-moi.pc/cube': 'shareware-cube',
  'www.essayez-moi.pc/demo': 'shareware-demo',
  'www.essayez-moi.pc/skins': 'shareware-skins',
  'www.essayez-moi.pc/disquette': 'shareware-disquette',
};

/** `{{royaleStyle}}` : l'aperçu de chaque style. */
const styleShots = Object.fromEntries(
  Object.entries(import.meta.glob<string>('./styles/*.png', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [`${path.slice('./styles/'.length, -'.png'.length).replace('-', '_')}Style`, url])
);

export interface DownloadFile {
  name: string;
  content: string;
  /** Octets annoncés. */
  size: number;
  /** Site d'où il vient. */
  host?: string;
  /** Contenu d'une archive `.zip`. */
  files?: () => FsNode[];
  /** Contenu d'un programme, demandé au moment du transfert. */
  load?: () => Promise<{ content: string; dataUrl: string }>;
}

/** Fichiers de `www.telecharge.pc/fichiers/`. */
const DOWNLOADS: Record<string, () => DownloadFile> = {
  'rubans.jpg': () => ({ name: 'rubans.jpg', content: 'builtin:ribbons', size: 143_212 }),
  'carreaux.jpg': () => ({ name: 'carreaux.jpg', content: 'builtin:tiles', size: 98_304 }),
  'ode.mid': () => ({ name: 'Ode à la joie (Beethoven).mid', content: 'builtin:ode', size: 21_504 }),
  'salut.bat': () => ({ name: 'salut.bat', content: i18n.t('InternetExplorer:download.batch'), size: 312 }),
};

/** Fichiers de `www.pilotes.pc/fichiers/` : le programme d'installation de chaque pilote. */
const DRIVER_FILES: Record<string, string> = {
  '77.72_forceware_winxp_whql.exe': 'geforce-77.72',
  '81.98_forceware_winxp_whql.exe': 'geforce-81.98',
  '84.20_forceware_winxp_beta.exe': 'geforce-84.20',
  'wdm_a385.exe': 'ac97-6010',
  'nforce_ethernet_4.89.exe': 'nforce-lan-489',
};

/** Fichiers de `www.habillage-xp.pc/fichiers/` : des styles visuels, et de quoi les faire accepter. */
const findStyles = (name: string): DownloadFile | undefined => {
  if (name === 'uxtheme-multipatcher.exe') return { name: 'UXTheme Multi-Patcher.exe', content: PATCHER_CONTENT, size: 118_784 };
  const archive = STYLE_ARCHIVES[name];
  if (!archive) return undefined;
  const readme = () => (archive.hasReadme ? createFileNode(i18n.t('InternetExplorer:styles.readme'), i18n.t('InternetExplorer:styles.inspirat'), systemNow()) : null);
  return { name, content: '', size: archive.size, files: () => archiveFiles(archive, readme(), systemNow()) };
};

const findDownload = (host: string, name: string): DownloadFile | undefined => {
  if (host === 'www.habillage-xp.pc') return findStyles(name);
  if (host === 'www.telecharge.pc') return DOWNLOADS[name]?.();
  const driver = host === 'www.pilotes.pc' ? findPackage(DRIVER_FILES[name]) : undefined;
  return driver && { name, content: setupContent(driver), size: driver.size };
};

export type Page =
  | { kind: 'html'; html: string }
  | { kind: 'live'; site: LiveSite }
  | { kind: 'download'; file: DownloadFile }
  /** Dossier du disque : l'Explorateur s'en charge. */
  | { kind: 'folder'; path: string }
  | { kind: 'document'; path: string }
  /** Vraie page d'époque, montrée par archive.org ; ce qu'elle en sait arrive à part. */
  | { kind: 'archived'; copy: Copy; verdict: Promise<Found> }
  /** Vraie adresse : l'internaute n'a pas encore accepté qu'elle parte chez archive.org. */
  | { kind: 'question' }
  | { kind: 'unreachable'; absence?: Absence };

const STATE_KEY = 'mid-2000-pc-web-v1';

/** Pages qui ont un livre d'or. */
const GUESTBOOKS = ['kevin', PORTFOLIO_GUESTBOOK];

interface GuestbookEntry {
  /** Page signée ; celle de Kévin si rien n'est dit. */
  page?: string;
  name: string;
  message: string;
  time: number;
}

interface WebState {
  visits: Record<string, number>;
  guestbook: GuestbookEntry[];
}

const loadState = (): WebState => ({ visits: {}, guestbook: [], ...(readStored(STATE_KEY) as Partial<WebState> | null) });

const load = async (name: string): Promise<string> => {
  // Kévin a refait sa page, ou quelqu'un l'a fait pour lui.
  const own = name === 'kevin' ? publishedPage() : null;
  if (own !== null) return own;
  const language = i18n.language.startsWith('en') ? 'en' : 'fr';
  return sources[`./pages/${language}/${name}.html`]();
};

/** Sites dont toutes les pages, `nom` et `nom-...`, partagent le cadre `nom-cadre`. */
const FRAMED = ['shareware', 'tips'];

/** Page entière, dans le cadre de son site s'il en a un. */
const loadPage = async (name: string): Promise<string> => {
  const html = await load(name);
  const [site] = name.split('-');
  return FRAMED.includes(site) ? inFrame(html, await load(`${site}-cadre`)) : framePage(name, html, () => load(PORTFOLIO_FRAME));
};

/** Compteur à six chiffres, comme on en voyait en bas de chaque page. */
const countVisit = (name: string): string => {
  const state = loadState();
  const visits = (state.visits[name] ?? 0) + 1;
  writeStored(STATE_KEY, { ...state, visits: { ...state.visits, [name]: visits } });
  return String(4128 + visits).padStart(6, '0');
};

const titleOf = (html: string): string => html.match(/<title>([^<]*)/i)?.[1] ?? '';
const descriptionOf = (html: string): string => html.match(/<meta name="description" content="([^"]*)/i)?.[1] ?? '';
const fold = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const text = (key: string, values: Record<string, unknown> = {}): string => i18n.t(`InternetExplorer:${key}`, { ...values, interpolation: { escapeValue: false } });

/** La page perso, telle que le portail en parle. */
const ownPage = () => {
  const saved = savedHomePage();
  return { saved, title: saved?.title ?? text('homePage.title', { user: currentUserName() }), visits: formatNumber(saved?.visits ?? 0, i18n.language) };
};
/** Chez Kévin, « ma page » est la sienne. */
const KEVIN_PAGE = `http://${HOME_PAGE_HOST}/kevin/`;
const ownPageUrl = (): string => (currentMachine() === 'kevin' ? KEVIN_PAGE : homePageUrl());
const homePageLine = (): string => {
  if (currentMachine() === 'kevin') return escapeHtml(text('homePage.known', { visits: formatNumber(4144, i18n.language), user: currentUserName() }));
  const { saved, visits } = ownPage();
  return escapeHtml(text(saved && saved.visits > 0 ? 'homePage.known' : 'homePage.new', { visits, user: currentUserName() }));
};
/** « Le site du jour », une fois qu'on s'est payé la une. */
const siteOfTheDay = (): string => {
  const { saved, title, visits } = ownPage();
  if (!saved?.adds.frontpage) return '';
  return `<p><b>${escapeHtml(text('homePage.today'))}</b> <a href="${homePageUrl()}">${escapeHtml(title)}</a>. ${escapeHtml(text('homePage.todayNote', { visits }))}</p>`;
};
/** La page perso sort quand on la cherche ; avec ses mots-clés blancs sur blanc, elle sort toujours, et en premier. */
const ownResult = (words: string[]) => {
  const { saved, title } = ownPage();
  if (!saved) return [];
  const description = text('homePage.description');
  const hasWords = words.every((word) => fold(`${title} ${text('homePage.title')} ${description}`).includes(word));
  return saved.adds.keywords || hasWords ? [{ url: homePageUrl(), title: escapeHtml(title), description: escapeHtml(description) }] : [];
};

/** Pages faites sur demande : leur modèle ne contient rien à trouver. */
const NOT_SEARCHED = ['search', 'update-scan', 'update-install', 'tips-list', 'tips-search'];
/** Astuces montrées par la recherche du portail ; leur site a la sienne. */
const TIPS_FOUND = 5;

/** Pages qui contiennent tous les mots cherchés. */
export const searchPages = async (query: string): Promise<{ url: string; title: string; description: string }[]> => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const pages = await Promise.all(
    Object.entries(PAGES)
      .filter(([, name]) => !NOT_SEARCHED.includes(name))
      .map(async ([address, name]) => ({ url: `http://${address}`, html: await load(name) }))
  );
  const found = pages
    .filter(({ html }) => {
      const content = fold(html.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ') + descriptionOf(html));
      return words.every((word) => content.includes(word));
    })
    .map(({ url, html }) => ({ url, title: titleOf(html), description: descriptionOf(html) }));
  const tips = (await findTips(words)).slice(0, TIPS_FOUND).map(({ url, tip }) => ({ url, title: `${text('tips.name')} - ${escapeHtml(tip.title)}`, description: escapeHtml(tip.where) }));
  return [...ownResult(words), ...found, ...tips];
};

const resultsHtml = async (query: string): Promise<string> => {
  if (query.trim() === '') return '';
  const results = await searchPages(query);
  tried('recherche-barre-adresse');
  if (results.length === 0) return `<p>${escapeHtml(i18n.t('InternetExplorer:search.none', { query, interpolation: { escapeValue: false } }))}</p>`;
  const title = i18n.t('InternetExplorer:search.results', { query, interpolation: { escapeValue: false } });
  return `<p>${escapeHtml(title)}</p><ol>${results
    .map(({ url, title, description }) => `<li><a href="${url}">${title}</a><br>${description}<br><small>${url}</small></li>`)
    .join('')}</ol>`;
};

const isSignedOn = (page: string) => (entry: GuestbookEntry): boolean => (entry.page ?? 'kevin') === page;

const guestbookHtml = (page: string): string =>
  loadState()
    .guestbook.filter(isSignedOn(page))
    .map(({ name, message, time }) => {
      const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' }).format(time);
      return `<div class="entry"><b>${escapeHtml(name)}</b> <small>${date}</small><br>${escapeHtml(message)}</div>`;
    })
    .join('');

const sign = (page: string, parameters: URLSearchParams): void => {
  const message = parameters.get('message')?.trim().slice(0, 300);
  if (!message) return;
  const state = loadState();
  const name = parameters.get('pseudo')?.trim().slice(0, 30) || '???';
  // Actualiser la page renvoie le formulaire : un même message ne s'inscrit qu'une fois.
  const last = state.guestbook.find(isSignedOn(page));
  if (last?.name === name && last.message === message) return;
  writeStored(STATE_KEY, { ...state, guestbook: [{ page, name, message, time: systemNow() }, ...state.guestbook].slice(0, 20) });
  if (page === 'kevin') tried('livre-or-kevin');
};

/** Remplit les `{{...}}` d'une page. */
const fill = async (name: string, html: string, url: URL): Promise<string> => {
  const { searchParams: parameters } = url;
  const { users, currentUserId } = useUsersStore.getState();
  const query = parameters.get('q') ?? '';
  const date = systemDate();
  const values: Record<string, string> = {
    query: escapeHtml(query),
    results: name === 'search' ? await resultsHtml(query) : '',
    guestbook: GUESTBOOKS.includes(name) ? guestbookHtml(name) : '',
    visits: html.includes('{{visits}}') ? countVisit(name) : '',
    update: updateHtml(name, parameters),
    user: escapeHtml(users.find(({ id }) => id === currentUserId)?.name ?? ''),
    computer: escapeHtml(useComputerStore.getState().name),
    date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(date),
    year: String(date.getFullYear()),
    homePage: ownPageUrl(),
    homePageLine: homePageLine(),
    siteOfTheDay: siteOfTheDay(),
    ...(name.startsWith('tips') && (await tipsValues(name, url))),
    ...(name === 'shareware-licences' && (await import('@/apps/Shareware/page')).licenceValues(parameters)),
    ...programValues(),
    ...portfolioValues(),
    ...realWebValues(i18n.language),
    ...styleShots,
  };
  return html.replace(/\{\{(\w+)\}\}/g, (whole, key: string) => values[key] ?? whole);
};

/** Nature d'une adresse, sans charger la page : `web` si elle se montre dans la fenêtre. */
type Target = { kind: 'web'; name: string } | { kind: 'homePage' } | { kind: 'local'; path: string } | { kind: 'old' } | Exclude<Page, { kind: 'html' | 'live' | 'archived' | 'question' }>;

const findTarget = (url: string): Target => {
  const path = pathOfUrl(url);
  if (path !== null) {
    const fs = useFsStore.getState();
    const stat = fs.exists(path) ? fs.stat(path) : null;
    if (!stat) return { kind: 'unreachable' };
    if (stat.type === 'folder') return { kind: 'folder', path };
    return { kind: /\.html?$/i.test(path) ? 'local' : 'document', path };
  }
  if (!/^https?:/.test(url)) return { kind: 'unreachable' };
  // Ni câble ni connexion : seules les pages du disque s'affichent.
  if (!isOnline()) {
    tried('couper-le-reseau');
    return { kind: 'unreachable' };
  }
  if (isOldAddress(url)) return { kind: 'old' };
  const { hostname, pathname } = new URL(url);
  const host = /^[\w-]+\.pc$/.test(hostname) ? `www.${hostname}` : hostname;
  const download = findDownload(host, pathname.replace('/fichiers/', ''));
  if (download) return { kind: 'download', file: { ...download, host } };
  const program = programDownload(host, pathname);
  if (program) return { kind: 'download', file: program };
  if (host === HOME_PAGE_HOST && `${pathname.replace(/\/$/, '')}/` === homePagePath()) return { kind: 'homePage' };
  const name = PAGES[host + pathname] ?? PAGES[`${host}${pathname}/`];
  return name ? { kind: 'web', name } : { kind: 'unreachable' };
};

/** Ce qu'un lien demande de faire, avant de quitter la page en cours. */
export const inspectAddress = async (url: string): Promise<Target> => findTarget(url);

/** Page d'une adresse complète. */
export const fetchPage = async (url: string): Promise<Page> => {
  if (url === BLANK_URL) return { kind: 'html', html: '' };
  const target = findTarget(url);
  if (target.kind === 'local') {
    const html = useFsStore.getState().readFile(target.path);
    tried('page-web-bloc-notes');
    return { kind: 'html', html: /<title/i.test(html) ? html : `<title>${escapeHtml(getBaseName(target.path))}</title>${html}` };
  }
  if (target.kind === 'homePage') return { kind: 'live', site: (await import('@/apps/HomePage/main')).homePageSite };
  if (target.kind === 'old') return useWebOptions.getState().settings.usesArchive ? { kind: 'archived', copy: nearestCopy(url), verdict: findCopy(url) } : { kind: 'question' };
  if (target.kind !== 'web') return target;
  const address = new URL(url);
  if (GUESTBOOKS.includes(target.name)) sign(target.name, address.searchParams);
  return { kind: 'html', html: await fill(target.name, await loadPage(target.name), address) };
};
