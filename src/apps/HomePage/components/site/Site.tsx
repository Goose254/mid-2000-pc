import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import siteStyle from './site.scss?inline';

import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { AddId, ADDS } from '../../engine/catalog';
import { countOf, tierOf } from '../../engine/game';
import type { Season } from '../../engine/seasons';
import { counterText, LINKS, serverDate, stageOf, tickerOf, tierClasses, writtenTitle } from '../../page';
import { reward, useHomePageStore } from '../../store';
import { amount, gameText } from '../../texts';
import { Bat, Cone, Fish, Medal, Pumpkin, Satellite, Star, WorksSign } from './art';
import {
  AboutBlock, AppletBlock, Block, Cable, ForumBlock, GarageBlock, GuestbookBlock, Internet2Block, LabBlock, MenuBlock, MusicBlock, PollBlock, RankingBlock, TagsBlock, TipsBlock,
} from './blocks';
import { ParticleKind, Particles } from './Particles';
import { PRESS } from './press';
import { useGlitter } from './useGlitter';
import { useSiteState, useVisits } from './useSiteState';

/** « 14^e^ » : l'exposant d'un texte. */
const withSuperscript = (text: string): React.ReactNode[] => text.split('^').map((part, index) => (index % 2 ? <sup key={index}>{part}</sup> : part));

const VisitorLine: React.FC = () => {
  const visits = useVisits();
  const { game } = useSiteState();
  if (visits < 2) return <p>{gameText('page.first')}</p>;
  // Un rang ne se lit plus passé le million.
  const key = visits >= 1e6 ? 'page.crowd' : stageOf(game) === 0 ? 'page.visitor' : 'page.visitors';
  return <p>{withSuperscript(gameText(key, { count: visits - 1, rank: amount(visits), others: amount(visits - 1) }))}</p>;
};

const Counter: React.FC = () => {
  const text = counterText(useVisits());
  return (
    <div className="counter" aria-label={gameText('workshop.counter')}>
      {/^\d+$/.test(text) ? [...text].map((digit, index) => <span key={text.length - index}>{digit}</span>) : <span className="long">{text}</span>}
    </div>
  );
};

/** Étoiles de part et d'autre du titre, puis semées un peu partout. */
const SIZES = [38, 30, 24];
const SCATTERED = [[3, 34], [94, 52], [8, 78], [90, 86], [48, 96], [30, 62]];

const Header: React.FC = () => {
  const { game } = useSiteState();
  const stars = countOf(game, 'star');
  const title = writtenTitle(game);
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  const side = (isRight: boolean) => SIZES.filter((_, index) => stars > index * 2 + Number(isRight)).map((size) => <Star key={size} size={size} />);
  return (
    <header className={tierClasses(tierOf(game, 'star'))} data-add="star" data-badge={gameText('page.beta')}>
      <span className="stars">{side(false)}</span>
      <h1 className={game.upgrades.includes('blinking') ? 'blink' : ''} style={{ '--longest': longest } as React.CSSProperties}>{title}</h1>
      <span className="stars">{side(true).reverse()}</span>
      <i key={stars} className="bump" />
    </header>
  );
};

const Banners: React.FC = () => {
  const { game } = useSiteState();
  const ids = ['kevin', 'toile', 'bidouille', 'notepad', 'size', 'tips', 'try', 'drivers', 'styles', 'duck'].slice(0, countOf(game, 'banners'));
  return (
    <div className={`banners ${tierClasses(tierOf(game, 'banners'))}`} data-add="banners">
      {ids.map((id) => {
        const content = (
          <>
            <b>{gameText(`banner.${id}.top`)}</b>
            {gameText(`banner.${id}.bottom`)}
          </>
        );
        const link = LINKS[id as keyof typeof LINKS];
        return link ? <a key={id} href={link} className={`banner ${id}`}>{content}</a> : <span key={id} className={`banner ${id}`}>{content}</span>;
      })}
    </div>
  );
};

const Ring: React.FC = () => {
  const { game } = useSiteState();
  const [random] = useState(() => Object.values(LINKS)[Math.floor(Math.random() * Object.values(LINKS).length)]);
  return (
    <p className={`ring ${tierClasses(tierOf(game, 'ring'))}`} data-add="ring">
      <a href={LINKS.kevin}>{gameText('page.previous')}</a> <b>{gameText('page.ring')}</b>{' '}
      <a href={random} onClick={() => reward('random')}>{gameText('page.random')}</a> <a href={LINKS.styles}>{gameText('page.following')}</a>
    </p>
  );
};

/** Invisibles tant qu'on ne les sélectionne pas. */
const Keywords: React.FC = () => {
  const ref = useRef<HTMLParagraphElement>(null);
  const { game } = useSiteState();
  const words = gameText('page.keywords');
  useEffect(() => {
    const check = () => {
      const root = ref.current?.getRootNode() as (ShadowRoot & { getSelection?: () => Selection | null }) | undefined;
      const selected = `${root?.getSelection?.() ?? ''}${window.getSelection() ?? ''}`;
      if (!selected.includes(words.slice(0, 12))) return;
      reward('keywords');
      tried('page-perso-mots-cles');
    };
    document.addEventListener('selectionchange', check);
    return () => document.removeEventListener('selectionchange', check);
  }, [words]);
  return (
    <p ref={ref} className="keywords" data-add="keywords">
      {Array.from({ length: Math.min(5, countOf(game, 'keywords')) }, () => words).join(' ')}
    </p>
  );
};

const PARTICLES: Partial<Record<Season, ParticleKind>> = { newyear: 'confetti', valentine: 'heart', april: 'fish', music: 'note' };

const Decor: React.FC<{ season: Season | null }> = ({ season }) => {
  if (season === 'christmas') return <div className="garland" aria-hidden="true">{Array.from({ length: 26 }, (_, index) => <i key={index} />)}</div>;
  if (season === 'halloween')
    return (
      <div className="bats" aria-hidden="true">
        <Bat /><Bat /><Bat />
      </div>
    );
  return null;
};

const Sky: React.FC = () => {
  const { game } = useSiteState();
  const count = Math.min(4, countOf(game, 'satellite'));
  if (count === 0) return null;
  return (
    <div className="orbit" data-add="satellite" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => <span key={index}><Satellite /></span>)}
    </div>
  );
};

/** Une intro en Flash, que tout le monde passe. */
const FlashIntro: React.FC<{ title: string }> = ({ title }) => {
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsOver(true), 9000);
    return () => clearTimeout(timer);
  }, []);
  if (isOver) return null;
  return (
    <div className="intro">
      <i /><i /><i />
      <b>{title}</b>
      <button type="button" className="link" onClick={() => setIsOver(true)}>{gameText('page.skip')}</button>
    </div>
  );
};

/** Nombre de messages sous un billet, à la mode des blogs. */
const Comments: React.FC = () => {
  const count = useHomePageStore(({ game }) => Math.floor(game.visits / 97));
  return <small className="comments">{gameText('page.comments', { count: amount(count) })}</small>;
};

const Press: React.FC = () => {
  const { game } = useSiteState();
  const shown = Object.keys(PRESS).filter((id) => game.upgrades.includes(id));
  if (shown.length === 0) return null;
  return (
    <Block id="press" title={gameText('page.press')} isWide>
      <div className="row press">
        {shown.map((id) => (
          <figure key={id}>
            {PRESS[id]}
            <figcaption>{gameText(`upgrade.${id}.name`)}</figcaption>
          </figure>
        ))}
      </div>
    </Block>
  );
};

/** La page perso, telle que les visiteurs la voient. */
export const Site: React.FC = () => {
  useTranslation();
  const siteRef = useRef<HTMLDivElement>(null);
  const state = useSiteState();
  const { game, season, world } = state;
  const stage = stageOf(game);
  const has = (id: AddId): boolean => countOf(game, id) > 0;
  const knows = (id: string): boolean => game.upgrades.includes(id);
  useGlitter(siteRef, countOf(game, 'glitter'), season === 'april' ? '🐟' : undefined);

  // Le premier exemplaire d'un ajout se montre : la page défile jusqu'à lui.
  const known = useRef<Set<string>>();
  useEffect(() => {
    const present = ADDS.filter(({ id }) => countOf(game, id) > 0).map(({ id }) => id as string);
    const added = known.current && present.find((id) => !known.current!.has(id));
    known.current = new Set(present);
    if (added) siteRef.current?.querySelector(`[data-add="${added}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [game, game.adds]);

  const particles = season ? PARTICLES[season] : undefined;
  return (
    <>
      <style>{siteStyle}</style>
      <div ref={siteRef} className={`site ${game.look} s${stage} ${season ? `in-${season}` : ''}`}>
        {(has('snow') || particles) && <Particles kind={particles ?? 'snow'} count={30 + countOf(game, 'snow') * 6} />}
        <Decor season={season} />
        <Sky />
        {game.look === 'flash' && <FlashIntro title={writtenTitle(game)} />}
        {stage >= 2 && (
          <div className="ticker">
            <span style={{ animationDuration: `${tickerOf(state).join('').length / 6 + 8}s` }}>*** {tickerOf(state).join(' *** ')} ***</span>
          </div>
        )}
        <Header />
        {stage >= 1 && <div className="rule" />}
        {has('star') && SCATTERED.slice(0, Math.max(0, countOf(game, 'star') - 6)).map(([x, y]) => <span key={x} className="loose" style={{ left: `${x}%`, top: `${y}%` }}><Star size={22} /></span>)}
        {season === 'april' && <span className="hooked" aria-hidden="true"><Fish /></span>}

        {stage === 0 && (
          <>
            <p>{gameText('page.welcome')}</p>
            <p>{gameText('page.nothing')}</p>
            <VisitorLine />
          </>
        )}
        {has('frontpage') && (
          <div className={`medal ${tierClasses(tierOf(game, 'frontpage'))}`} data-add="frontpage">
            <Medal />
            <p><b>{gameText('page.frontpage')}</b>{gameText('page.frontpageNote')}</p>
          </div>
        )}
        {(has('y2k') || season === 'y2k') && <p className="date" data-add="y2k">{gameText('page.y2k', { date: serverDate(systemDate()) })}</p>}
        {has('construction') && (
          <div className={`works ${tierClasses(tierOf(game, 'construction'))}`} data-add="construction">
            {Array.from({ length: Math.min(3, Math.floor(countOf(game, 'construction') / 5)) }, (_, index) => <Cone key={index} />)}
            <WorksSign />
            <p><b>{gameText('page.construction')}</b>{gameText('page.constructionNote')}</p>
            {Array.from({ length: Math.min(3, Math.floor(countOf(game, 'construction') / 5)) }, (_, index) => <Cone key={index} />)}
            <i key={`bump-${countOf(game, 'construction')}`} className="bump" />
          </div>
        )}
        {stage >= 1 && (
          <>
            <div className="cols">
              <TipsBlock />
              {has('guestbook') && <GuestbookBlock />}
            </div>
            <Counter />
            <VisitorLine />
          </>
        )}
        {has('ring') && <Ring />}
        {stage >= 1 && (
          <div className="cols">
            {game.look === 'blog' && <AboutBlock />}
            {game.look === 'web2' && <TagsBlock />}
            {has('midi') && <MusicBlock />}
            {has('poll') && <PollBlock />}
            {game.visits > 300 && <RankingBlock />}
            {has('forum') && <ForumBlock />}
            {has('lab') && <LabBlock />}
            {has('garage') && <GarageBlock />}
            {has('internet2') && <Internet2Block />}
            {knows('frames') && <MenuBlock />}
            {knows('applet') && <AppletBlock />}
            <Press />
          </div>
        )}
        {has('banners') && <Banners />}
        {has('cable') && <Cable />}
        {has('keywords') && <Keywords />}
        {stage >= 1 && (
          <footer>
            {game.look === 'blog' && <Comments />}
            <span>{gameText('page.made')}</span>
            {knows('resolution') && <span>{gameText('page.bestViewed')}</span>}
            {knows('sitemap') && <span>{gameText('page.sitemap')}</span>}
            {knows('rss') && <b className="xml">XML</b>}
            {world.tips > 0 && <a href={LINKS.tips}>{gameText('page.tipsLink')}</a>}
          </footer>
        )}
        {season === 'halloween' && <div className="pumpkins" aria-hidden="true"><Pumpkin /><Pumpkin /></div>}
      </div>
    </>
  );
};
