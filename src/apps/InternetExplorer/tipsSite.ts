/**
 * « Astuces XP », `http://www.astuces-xp.pc/` : l'inventaire de ce qu'il y a à
 * essayer. Une case se coche dès que l'astuce est essayée, même page ouverte.
 */
import i18n from 'i18next';

import { Inventory, loadInventory, Tip } from '@/common/tips/inventory';
import { lastTried, useTriedStore } from '@/common/tips/triedStore';
import { escapeHtml } from '@/common/utils/escapeHtml';
import { systemDate } from '@/common/utils/systemClock';

const HOST = 'www.astuces-xp.pc';
const SITE = `http://${HOST}/`;

/** Rubriques de l'inventaire, dans son ordre : une page chacune. */
export const TIP_CATEGORIES = ['bureau', 'jeux', 'programmes', 'fichiers', 'internet', 'page-perso', 'essayez-moi', 'amis', 'reglages', 'pannes', 'coulisses', 'deux-pc'];

/** Adresses et leur page, comme dans `sites.ts`. */
export const TIPS_PAGES: Record<string, string> = {
  [`${HOST}/`]: 'tips',
  [`${HOST}/recherche`]: 'tips-search',
  ...Object.fromEntries(TIP_CATEGORIES.map((id) => [`${HOST}/${id}`, 'tips-list'])),
};

/** Dernières cases cochées montrées à l'accueil. */
const LAST = 5;

const text = (key: string, values: Record<string, unknown> = {}): string => i18n.t(`InternetExplorer:tips.${key}`, { ...values, interpolation: { escapeValue: false } });
const isTried = ({ id }: Pick<Tip, 'id'>): boolean => id in useTriedStore.getState().settings.tried;
const linkTo = ({ category, id }: Tip): string => `${SITE}${category}#${id}`;

/** Un nombre tiré d'un texte : le même texte donne toujours le même. */
const numberOf = (seed: string): number => [...seed].reduce((hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16_777_619) >>> 0, 2_166_136_261);

/** Tire quelques astuces, de rubriques différentes tant que c'est possible. */
export const pickTips = (tips: Tip[], seed: string, count: number): Tip[] => {
  const shuffled = tips.map((tip) => ({ tip, rank: numberOf(`${seed} ${tip.id}`) })).sort((one, other) => one.rank - other.rank);
  const seen = new Set<string>();
  const first = shuffled.filter(({ tip }) => !seen.has(tip.category) && seen.add(tip.category));
  return [...new Set([...first, ...shuffled])].slice(0, count).map(({ tip }) => tip);
};

/** Une adresse se suit, une touche se voit, et rien ne se coupe avant « : » ou « % ». */
export const richHtml = (plain: string): string =>
  escapeHtml(plain)
    .replace(/« | (?=[»:;?!%])/g, (space) => space.replace(' ', '&nbsp;'))
    .replace(/(\d) (?=\d{3}\b)/g, '$1&nbsp;')
    .replace(/(^|[^\w@.-])((?:[\w-]+\.)+pc(?:\/[\w-]+)*)/g, '$1<a href="http://$2">$2</a>')
    .replace(/\b(?:F(?:1[0-2]|[1-9])|(?:Ctrl|Alt)(?:\+[\wÀ-ÿ←-↓]+)+)(?!\w)/g, '<kbd>$&</kbd>');

const marksOf = (tip: Tip): string => `data-tip="${tip.id}"${isTried(tip) ? ' data-tried' : ''}`;
/** Nombre de cases cochées d'une rubrique, ou de toutes ; `followTips` le tient à jour. */
const countHtml = (tips: Tip[], category = ''): string => `<b data-count="${category}">${tips.filter(isTried).length}</b>`;
const shareOf = (tips: Tip[]): string => `${((100 * tips.filter(isTried).length) / Math.max(1, tips.length)).toFixed(1)}%`;

const menuHtml = ({ categories, tips }: Inventory, current: string): string =>
  categories
    .map(({ id, title }) => {
      const own = tips.filter(({ category }) => category === id);
      return `<li${id === current ? ' class="here"' : ''}><a href="${SITE}${id}">${escapeHtml(title)}</a> <small>${countHtml(own, id)}/${own.length}</small></li>`;
    })
    .join('');

const progressHtml = (tips: Tip[]): string => {
  const [surprise] = pickTips(tips.filter((tip) => !isTried(tip)), String(Math.random()), 1);
  return `<p>${text('progress', { done: countHtml(tips), total: tips.length })}</p><div class="bar"><i data-share style="width:${shareOf(tips)}"></i></div>${surprise ? `<p><a href="${linkTo(surprise)}">${text('surprise')}</a></p>` : ''}`;
};

/** « À essayer ce soir » : les mêmes toute la journée, à l'horloge de Windows, sauf à en demander d'autres. */
const tonightHtml = (tips: Tip[], draw: number): string => {
  const left = tips.filter((tip) => !isTried(tip));
  if (left.length === 0) return `<p class="note">${text('allTried', { total: tips.length })}</p>`;
  const ideas = pickTips(left, `${systemDate().toDateString()} ${draw}`, 3);
  return `<h2>${text('tonight')}</h2><div class="ideas">${ideas
    .map((tip) => `<div ${marksOf(tip)}><h3><i class="box"></i> <a href="${linkTo(tip)}">${escapeHtml(tip.title)}</a></h3><p>${richHtml(tip.where)}</p></div>`)
    .join('')}</div>${left.length > 3 ? `<p class="more"><a href="${SITE}?tirage=${draw + 1}">${text('others')}</a></p>` : ''}`;
};

const wallHtml = ({ categories, tips }: Inventory): string =>
  categories
    .map(({ id, title }) => {
      const own = tips.filter(({ category }) => category === id);
      const boxes = own.map((tip) => `<a class="box" ${marksOf(tip)} href="${linkTo(tip)}" title="${escapeHtml(tip.title)}" aria-label="${escapeHtml(tip.title)}"></a>`).join('');
      return `<tr><th><a href="${SITE}${id}">${escapeHtml(title)}</a></th><td>${boxes}</td><td>${countHtml(own, id)}/${own.length}</td></tr>`;
    })
    .join('');

const lastHtml = (tips: Tip[]): string => {
  const last = lastTried().flatMap((id) => tips.find((tip) => tip.id === id) ?? []).slice(0, LAST);
  return last.length === 0 ? '' : `<h2>${text('last')}</h2><ul class="last">${last.map((tip) => `<li><a href="${linkTo(tip)}">${escapeHtml(tip.title)}</a></li>`).join('')}</ul>`;
};

const articleHtml = (tip: Tip, isOpen: boolean): string => `<article id="${tip.id}" ${marksOf(tip)}${isOpen ? ' data-open' : ''}>
<h3><i class="box"></i> ${escapeHtml(tip.title)}</h3>
<p><b>${text('where')}</b> ${richHtml(tip.where)}</p>
<p><b>${text('how')}</b> ${richHtml(tip.how)}</p>
<p class="what"><b>${text('what')}</b> <span${isOpen || isTried(tip) ? '' : ' tabindex="0"'}>${richHtml(tip.what)}</span></p>
</article>`;

const fold = (words: string): string => words.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Astuces qui contiennent tous les mots, déjà sans accents ni majuscules. */
export const findTips = async (words: string[]): Promise<{ url: string; tip: Tip }[]> => {
  if (words.length === 0) return [];
  const { tips } = await loadInventory();
  return tips
    .filter(({ title, where, how, what }) => {
      const content = fold(`${title} ${where} ${how} ${what}`);
      return words.every((word) => content.includes(word));
    })
    .map((tip) => ({ url: linkTo(tip), tip }));
};

const foundHtml = async (query: string, isOpen: boolean): Promise<string> => {
  if (!query.trim()) return `<p>${text('ask')}</p>`;
  const found = await findTips(fold(query).split(/\s+/).filter(Boolean));
  if (found.length === 0) return `<p>${text('none', { query: escapeHtml(query) })} <a href="http://www.bidouille.pc/">${text('forum')}</a></p>`;
  return `<p>${text('found', { count: found.length, query: escapeHtml(query) })}</p>${found.map(({ tip }) => articleHtml(tip, isOpen)).join('')}`;
};

/** Ce que chaque page du site a de variable. */
export const tipsValues = async (page: string, { pathname, searchParams }: URL): Promise<Record<string, string>> => {
  const inventory = await loadInventory();
  const { categories, tips } = inventory;
  const isOpen = searchParams.get('resultats') === '1';
  const index = categories.findIndex(({ id }) => id === pathname.slice(1));
  const values: Record<string, string> = { tipsMenu: menuHtml(inventory, categories[index]?.id ?? ''), tipsProgress: progressHtml(tips) };
  if (page === 'tips') {
    const draw = Math.max(0, Number.parseInt(searchParams.get('tirage') ?? '', 10) || 0);
    return { ...values, tipsTonight: tonightHtml(tips, draw), tipsWall: wallHtml(inventory), tipsLast: lastHtml(tips) };
  }
  if (page === 'tips-search') return { ...values, tipsFound: await foundHtml(searchParams.get('q') ?? '', isOpen) };
  const { id, title } = categories[index];
  const own = tips.filter(({ category }) => category === id);
  const next = categories[(index + 1) % categories.length];
  return {
    ...values,
    tipsCategory: escapeHtml(title),
    tipsCount: `${countHtml(own, id)}/${own.length}`,
    tipsReveal: `<a href="${SITE}${id}${isOpen ? '' : '?resultats=1'}">${text(isOpen ? 'hide' : 'reveal')}</a>`,
    tipsList: own.map((tip) => articleHtml(tip, isOpen)).join('\n'),
    tipsNext: `<a href="${SITE}${next.id}">${text('next', { title: escapeHtml(next.title) })}</a>`,
  };
};

/** Coche les cases de la page affichée à mesure qu'on essaie, à côté, ce qu'elle raconte. */
export const followTips = (page: HTMLElement): (() => void) | undefined => {
  if (!page.querySelector('[data-count]')) return undefined;
  return useTriedStore.subscribe(({ settings }, previous) => {
    if (settings.tried === previous.settings.tried) return;
    page.querySelectorAll<HTMLElement>('[data-tip]').forEach((element) => element.toggleAttribute('data-tried', isTried({ id: element.dataset.tip! })));
    void loadInventory().then(({ tips }) => {
      page.querySelectorAll<HTMLElement>('[data-count]').forEach((element) => {
        const { count: category } = element.dataset;
        element.textContent = String(tips.filter((tip) => (!category || tip.category === category) && isTried(tip)).length);
      });
      page.querySelectorAll<HTMLElement>('[data-share]').forEach((bar) => (bar.style.width = shareOf(tips)));
    });
  });
};
