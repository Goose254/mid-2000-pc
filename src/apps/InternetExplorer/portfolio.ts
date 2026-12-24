/**
 * Site personnel de Vincent Douay, `http://vincent.douay.pc/`. Ses pages
 * partagent un cadre, `vincent-cadre.html` : styles, bandeau, menu et pied.
 */
const images = import.meta.glob<string>('/src/assets/portfolio/*.png', { eager: true, query: '?url', import: 'default' });

const HOST = 'vincent.douay.pc';

/** Rubriques, dans l'ordre du menu : le point jaune du bandeau avance de l'une à l'autre. */
const SECTIONS = ['', 'parcours', 'etudes', 'realisations', 'competences', 'methode', 'liens', 'contact'];
const SUBPAGES = ['etudes/reprise', 'etudes/migration', 'etudes/lizee', 'etudes/sncf', 'realisations/jalon', 'realisations/retro'];

/** Pose une page dans le cadre de son site ; ses deux premières lignes sont son titre et sa description. */
export const inFrame = (html: string, frame: string): string => {
  const [title, description, ...body] = html.split('\n');
  return [title, description, frame.replace('{{page}}', () => body.join('\n'))].join('\n');
};

const pageName = (path: string): string => (path ? `vincent-${path.replace('/', '-')}` : 'vincent');

/** Adresses et leur page, comme dans `sites.ts`. */
export const PORTFOLIO_PAGES: Record<string, string> = Object.fromEntries([...SECTIONS, ...SUBPAGES].map((path) => [`${HOST}/${path}`, pageName(path)]));

export const PORTFOLIO_FRAME = 'vincent-cadre';
export const PORTFOLIO_GUESTBOOK = pageName('contact');

/** Page dans le cadre du site ; toute autre page revient telle quelle. */
export const framePage = async (name: string, html: string, loadFrame: () => Promise<string>): Promise<string> => {
  const path = Object.entries(PORTFOLIO_PAGES).find(([, page]) => page === name)?.[0].slice(HOST.length + 1);
  if (path === undefined) return html;
  const section = path.split('/')[0];
  const frame = (await loadFrame())
    .replace(`href="http://${HOST}/${section}"`, (link) => `class="here" ${link}`)
    .replace('{{vincent_bandeau}}', `{{vincent_bandeau_${SECTIONS.indexOf(section)}}}`);
  return inFrame(html, frame);
};

/** `{{vincent_puce}}` et les autres images du site. */
export const portfolioValues = (): Record<string, string> =>
  Object.fromEntries(Object.entries(images).map(([path, url]) => [`vincent_${path.split('/').pop()!.replace('.png', '').replace(/-/g, '_')}`, url]));
