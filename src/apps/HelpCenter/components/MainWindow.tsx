import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './help.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFocusWhenActive } from '@/common/utils/useFocusWhenActive';
import { Input } from '@/components/atoms/Input/Input';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { runCommand } from '@/components/organisms/RunDialog/runCommand';
import BackIcon from '@/assets/explorer-icons/back.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import HomeIcon from '@/assets/icons/browser-home.svg';
import HistoryIcon from '@/assets/icons/browser-history.svg';
import HelpIcon from '@/assets/windows-icons/shell32.dll_14_263-10.png';

import { HelpLaunchArgs } from '../openHelp';
import { HELP_GROUPS, HelpGroup, HelpTopic, helpTopics, searchHelp } from '../topics';

type Page =
  | { kind: 'home' }
  | { kind: 'group'; group: HelpGroup }
  | { kind: 'topic'; id: string; group?: HelpGroup; query?: string }
  | { kind: 'results'; query: string }
  | { kind: 'history' };

interface Travel {
  pages: Page[];
  index: number;
}

const travel = ({ pages, index }: Travel, action: Page | { steps: number }): Travel =>
  'steps' in action
    ? { pages, index: Math.max(0, Math.min(pages.length - 1, index + action.steps)) }
    : { pages: [...pages.slice(0, index + 1), action], index: index + 1 };

/** Ce que la page d'accueil propose de faire tout de suite. */
const TASKS = [
  { key: 'programs', command: 'appwiz.cpl' },
  { key: 'system', command: 'sysdm.cpl' },
  { key: 'taskManager', command: 'taskmgr.exe' },
  { key: 'about', command: 'winver' },
];
const TIPS = ['paint', 'cmd', 'rename', 'solitaire'];

const pageOf = (args?: HelpLaunchArgs): Page => (args?.topic ? { kind: 'topic', id: args.topic } : { kind: 'home' });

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
  const [failed, setFailed] = useState<string | null>(null);
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const rootRef = useRef<HTMLDivElement>(null);
  const page = pages[index];
  useFocusWhenActive(windowId, rootRef, page);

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
    page.kind === 'history'
      ? visited.flatMap((id) => topics.find((known) => known.id === id) ?? [])
      : searched !== undefined
        ? results
        : topics.filter((candidate) => candidate.group === group);

  const sideTitle =
    page.kind === 'history' ? t('history') : searched !== undefined ? t('results', { count: results.length }) : group && t(`group.${group}`);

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
      <WindowToolbar variant="gradient" lastToolbar>
        <WindowToolbarButton icon={BackIcon} label={t('back')} disabled={index === 0} onClick={() => dispatch({ steps: -1 })} />
        <WindowToolbarButton
          icon={ForwardIcon}
          title={t('forward')}
          aria-label={t('forward')}
          disabled={index === pages.length - 1}
          onClick={() => dispatch({ steps: 1 })}
        />
        <WindowToolbarButton icon={HomeIcon} label={t('home')} onClick={() => dispatch({ kind: 'home' })} />
        <WindowToolbarButton icon={HistoryIcon} label={t('history')} onClick={() => dispatch({ kind: 'history' })} />
      </WindowToolbar>

      <header className={styles.banner}>
        <form onSubmit={submit}>
          <label>
            {t('search')}
            <Input value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <button type="submit" className={styles.go} aria-label={t('go')} title={t('go')} />
        </form>
        <h1>
          <img src={HelpIcon} alt="" />
          {t('title')}
        </h1>
      </header>

      {page.kind === 'home' ? (
        <div className={styles.home}>
          <section>
            <h2>{t('pickTopic')}</h2>
            <ul className={styles.groups}>
              {HELP_GROUPS.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => dispatch({ kind: 'group', group: id })}>
                    {t(`group.${id}`)}
                  </button>
                  <p>{t(`groupHint.${id}`)}</p>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2>{t('pickTask')}</h2>
            <ul className={styles.tasks}>
              {TASKS.map(({ key, command }) => (
                <li key={key}>
                  <button type="button" onClick={() => run(command)}>
                    {t(`task.${key}`)}
                  </button>
                </li>
              ))}
            </ul>
            <h2>{t('didYouKnow')}</h2>
            <p className={styles.tip}>{t(`tip.${tip}`)}</p>
          </section>
        </div>
      ) : (
        <div className={styles.columns}>
          <nav aria-label={sideTitle}>
            <h2>{sideTitle}</h2>
            <TopicList
              topics={sideTopics}
              selectedId={topic?.id}
              onOpen={({ id }) => dispatch({ kind: 'topic', id, query: searched })}
            />
            {searched !== undefined && results.length === 0 && <p>{t('noResult', { query: searched })}</p>}
            {page.kind === 'history' && visited.length === 0 && <p>{t('noHistory')}</p>}
          </nav>
          <main>
            {topic ? (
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
