import React, { useEffect, useId, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './help.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { WEB_SITES } from '@/common/constants/webSites';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useFocusWhenActive } from '@/common/utils/useFocusWhenActive';
import { useHistoryButtons } from '@/common/utils/useHistoryButtons';
import { Input } from '@/components/atoms/Input/Input';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { Radio } from '@/components/atoms/Radio/Radio';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { runCommand } from '@/components/organisms/RunDialog/runCommand';
import BackIcon from '@/assets/explorer-icons/back.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import HomeIcon from '@/assets/icons/browser-home.svg';
import HistoryIcon from '@/assets/icons/browser-history.svg';
import FavoritesIcon from '@/assets/icons/favorites.svg';
import GoIcon from '@/assets/icons/address-go.png';
import IndexIcon from '@/assets/icons/help-index.svg';
import SupportIcon from '@/assets/icons/help-support.svg';
import OptionsIcon from '@/assets/icons/help-options.svg';
import PeopleImage from '@/assets/pictures/help-people.png';
import GlobeImage from '@/assets/pictures/help-globe.png';
import ArtistImage from '@/assets/pictures/help-artist.png';
import ComputerImage from '@/assets/pictures/help-computer.png';
import HelpIcon from '@/assets/icons/help.svg';

import { HelpLaunchArgs } from '../openHelp';
import { HELP_AREAS, HelpGroup, HelpTopic, helpTopics, searchHelp } from '../topics';

type Page =
  | { kind: 'home' }
  | { kind: 'group'; group: HelpGroup }
  | { kind: 'topic'; id: string; group?: HelpGroup; query?: string }
  | { kind: 'results'; query: string }
  | { kind: 'history' }
  | { kind: 'index' }
  | { kind: 'favorites' }
  | { kind: 'options' };

interface Travel {
  pages: Page[];
  index: number;
}

const travel = ({ pages, index }: Travel, action: Page | { steps: number }): Travel =>
  'steps' in action
    ? { pages, index: Math.max(0, Math.min(pages.length - 1, index + action.steps)) }
    : { pages: [...pages.slice(0, index + 1), action], index: index + 1 };

/** Images des paquets de thèmes de l'accueil. */
const AREA_IMAGES = [PeopleImage, GlobeImage, ArtistImage, ComputerImage];

/** Ce que la page d'accueil propose de faire tout de suite. */
const TASKS = [
  { key: 'update', command: 'wupdmgr' },
  { key: 'hardware', command: 'devmgmt.msc' },
  { key: 'msconfig', command: 'msconfig' },
  { key: 'tools', command: 'msinfo32' },
];
const TIPS = ['paint', 'cmd', 'rename', 'solitaire'];

const FONT_SIZES = ['small', 'medium', 'large'] as const;

const useHelpStore = createSettingsStore<{ favorites: string[]; fontSize: (typeof FONT_SIZES)[number] }>('mid-2000-pc-help-v1', {
  favorites: [],
  fontSize: 'medium',
});

/** Texte dont les mots entre astérisques sont en gras. */
const Emphasized: React.FC<{ text: string }> = ({ text }) => (
  <span>{text.split('*').map((part, index) => (index % 2 ? <b key={index}>{part}</b> : part))}</span>
);

/** Flèche verte et phrase : une action de l'accueil. */
const TaskLink: React.FC<{ text: string; onClick: () => void }> = ({ text, onClick }) => (
  <li>
    <button type="button" onClick={onClick}>
      <img src={GoIcon} alt="" />
      <Emphasized text={text} />
    </button>
  </li>
);

const pageOf = (args?: HelpLaunchArgs): Page =>
  args?.topic ? { kind: 'topic', id: args.topic } : { kind: args?.index ? 'index' : 'home' };

const TopicList: React.FC<{ topics: HelpTopic[]; selectedId?: string; onOpen: (topic: HelpTopic) => void }> = ({
  topics,
  selectedId,
  onOpen,
}) => (
  <ul className={styles.topicList}>
    {topics.map((topic) => (
      <li key={topic.id}>
        <button type="button" aria-current={topic.id === selectedId || undefined} onClick={() => onOpen(topic)}>
          {topic.title}
        </button>
      </li>
    ))}
  </ul>
);

/** Centre d'aide et de support : accueil, rubriques par thème, recherche et historique. */
export const HelpMainWindow: React.FC<SingleWindowProps<HelpLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('HelpCenter');
  const [{ pages, index }, dispatch] = useReducer(travel, { pages: [pageOf(args)], index: 0 });
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const { settings, change } = useHelpStore();
  const [failed, setFailed] = useState<string | null>(null);
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const searchId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const page = pages[index];
  useFocusWhenActive(windowId, rootRef, page);
  useHistoryButtons(windowId, (steps) => dispatch({ steps }));

  // Une autre fenêtre demande une rubrique alors que l'aide est déjà ouverte.
  const lastArgs = useRef(args);
  useEffect(() => {
    if (args === lastArgs.current) return;
    lastArgs.current = args;
    dispatch(pageOf(args));
  }, [args]);

  const topics = helpTopics(i18n.language);
  const topic = page.kind === 'topic' ? topics.find(({ id }) => id === page.id) : undefined;
  const searched = page.kind === 'results' || page.kind === 'topic' ? page.query : undefined;
  const results = useMemo(() => (searched ? searchHelp(searched, i18n.language) : []), [searched, i18n.language]);
  const group = page.kind === 'group' ? page.group : topic?.group;
  const visited = [...new Set(pages.flatMap((past) => (past.kind === 'topic' ? past.id : [])))].reverse();

  const isFavorite = topic !== undefined && settings.favorites.includes(topic.id);
  const toggleFavorite = () =>
    topic && change({ favorites: isFavorite ? settings.favorites.filter((id) => id !== topic.id) : [...settings.favorites, topic.id] });

  const run = (command: string) => {
    if (runCommand(command) !== 'opened') setFailed(command);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim() !== '') dispatch({ kind: 'results', query: query.trim() });
  };

  /** Liens d'une rubrique : `run:` lance un programme. */
  const handleArticleClick = (event: React.MouseEvent) => {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    if (!href) return;
    event.preventDefault();
    run(href.replace(/^run:/, ''));
  };

  const sideTopics =
    page.kind === 'index'
      ? topics.filter(({ title }) => title.toLowerCase().includes(keyword.toLowerCase())).sort((a, b) => a.title.localeCompare(b.title))
      : page.kind === 'favorites'
        ? topics.filter(({ id }) => settings.favorites.includes(id))
        : page.kind === 'history'
      ? visited.flatMap((id) => topics.find((known) => known.id === id) ?? [])
      : searched !== undefined
        ? results
        : topics.filter((candidate) => candidate.group === group);

  const sideTitle =
    page.kind !== 'home' && page.kind !== 'group' && page.kind !== 'topic' && page.kind !== 'results' ? t(page.kind) : searched !== undefined ? t('results', { count: results.length }) : group && t(`group.${group}`);

  return (
    <div
      ref={rootRef}
      className={styles.help}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (!event.altKey) return;
        if (event.key === 'ArrowLeft') dispatch({ steps: -1 });
        else if (event.key === 'ArrowRight') dispatch({ steps: 1 });
        else if (event.key === 'Home') dispatch({ kind: 'home' });
        else return;
        event.preventDefault();
      }}
    >
      <WindowToolbar variant="gradient" className={styles.toolbar}>
        <WindowToolbarButton icon={BackIcon} label={t('back')} disabled={index === 0} onClick={() => dispatch({ steps: -1 })} />
        <WindowToolbarButton
          icon={ForwardIcon}
          title={t('forward')}
          aria-label={t('forward')}
          disabled={index === pages.length - 1}
          onClick={() => dispatch({ steps: 1 })}
        />
        <WindowToolbarButton icon={HomeIcon} title={t('home')} aria-label={t('home')} onClick={() => dispatch({ kind: 'home' })} />
        <MenuSeparator direction="vertical" />
        <WindowToolbarButton icon={IndexIcon} label={t('index')} onClick={() => dispatch({ kind: 'index' })} />
        <WindowToolbarButton icon={FavoritesIcon} label={t('favorites')} onClick={() => dispatch({ kind: 'favorites' })} />
        <WindowToolbarButton icon={HistoryIcon} label={t('history')} onClick={() => dispatch({ kind: 'history' })} />
        <MenuSeparator direction="vertical" />
        <WindowToolbarButton icon={SupportIcon} label={t('support')} onClick={() => dispatch({ kind: 'group', group: 'fix' })} />
        <WindowToolbarButton icon={OptionsIcon} label={t('options')} onClick={() => dispatch({ kind: 'options' })} />
      </WindowToolbar>

      <header className={styles.banner}>
        <form onSubmit={submit}>
          <label htmlFor={searchId}>{t('search')}</label>
          <input id={searchId} value={query} onChange={(event) => setQuery(event.target.value)} />
          <button type="submit" className={styles.go} aria-label={t('go')} title={t('go')}>
            <img src={GoIcon} alt="" />
          </button>
          <button type="button" className={styles.searchOptions} onClick={() => dispatch({ kind: 'options' })}>
            {t('searchOptions')}
          </button>
        </form>
        <div>
          <h1>
            <img src={HelpIcon} alt="" />
            {t('title')}
          </h1>
          <p>{t('edition')}</p>
        </div>
      </header>

      {page.kind === 'home' ? (
        <div className={styles.home}>
          <section>
            <h2>{t('pickTopic')}</h2>
            {HELP_AREAS.map((groups, area) => (
              <div key={area} className={styles.area}>
                <img src={AREA_IMAGES[area]} alt="" />
                <ul>
                  {groups.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => dispatch({ kind: 'group', group: id })}>
                        {t(`group.${id}`)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
          <section>
            <h2>{t('askAssistance')}</h2>
            <ul className={styles.tasks}>
              <TaskLink text={t('assistance.remote')} onClick={() => dispatch({ kind: 'topic', id: 'remote' })} />
              <TaskLink text={t('assistance.support')} onClick={() => run(WEB_SITES.forum)} />
            </ul>
            <h2>{t('pickTask')}</h2>
            <ul className={styles.tasks}>
              {TASKS.map(({ key, command }) => (
                <TaskLink key={key} text={t(`task.${key}`)} onClick={() => run(command)} />
              ))}
            </ul>
            <h2>{t('didYouKnow')}</h2>
            <p className={styles.tip}>{t(`tip.${tip}`)}</p>
          </section>
        </div>
      ) : (
        <div className={styles.columns} data-font-size={settings.fontSize}>
          <nav aria-label={sideTitle}>
            <h2>{sideTitle}</h2>
            {page.kind === 'index' && (
              <label className={styles.keyword}>
                {t('filterIndex')}
                <Input value={keyword} onChange={({ target }) => setKeyword(target.value)} />
              </label>
            )}
            {page.kind === 'options' ? (
              <p>{t('optionsHint')}</p>
            ) : (
              <TopicList
                topics={sideTopics}
                selectedId={topic?.id}
                onOpen={({ id }) => dispatch({ kind: 'topic', id, query: searched })}
              />
            )}
            {searched !== undefined && results.length === 0 && <p>{t('noResult', { query: searched })}</p>}
            {page.kind === 'history' && visited.length === 0 && <p>{t('noHistory')}</p>}
            {page.kind === 'favorites' && settings.favorites.length === 0 && <p>{t('noFavorites')}</p>}
          </nav>
          <main>
            {topic && (
              <div className={styles.topicBar}>
                <button type="button" onClick={toggleFavorite}>
                  <img src={FavoritesIcon} alt="" />
                  {t(isFavorite ? 'removeFavorite' : 'addFavorite')}
                </button>
              </div>
            )}
            {page.kind === 'options' ? (
              <fieldset className={styles.options}>
                <legend>{t('fontSize')}</legend>
                {FONT_SIZES.map((size) => (
                  <Radio key={size} name={`${searchId}-font`} label={t(`font.${size}`)} checked={settings.fontSize === size} onChange={() => change({ fontSize: size })} />
                ))}
              </fieldset>
            ) : topic ? (
              <article key={topic.id} onClick={handleArticleClick}>
                <h2>{topic.title}</h2>
                {/* Texte livré avec l'application, jamais saisi par l'utilisateur. */}
                <div dangerouslySetInnerHTML={{ __html: topic.html }} />
              </article>
            ) : (
              <p className={styles.placeholder}>{t('pickInList')}</p>
            )}
          </main>
        </div>
      )}

      {failed !== null && (
        <MessageBox windowId={windowId} title={t('title')} icon="error" message={t('cannotRun', { name: failed })} confirmLabel="OK" onConfirm={() => setFailed(null)} />
      )}
    </div>
  );
};
