import React, { useEffect, useState } from 'react';

import { lastTried, tried } from '@/common/tips/triedStore';
import { useInventory } from '@/common/tips/inventory';
import { systemDate } from '@/common/utils/systemClock';
import { AddId, ADDS } from '../../engine/catalog';
import { countOf, tierOf } from '../../engine/game';
import { PIECES, pieceTitle, playMusic, stopMusic, useMusicStore } from '../../music';
import { guestsOf, LINKS, rankingOf, tierClasses, writtenTitle } from '../../page';
import { reward } from '../../store';
import { amount, gameText } from '../../texts';
import { currentUserName } from '../../address';
import { addName } from '../../names';
import { Laundry, Monitor, ScreenKind, Shark, Tower } from './art';
import { useSiteState, useVisits } from './useSiteState';

const BADGES: Record<number, string> = { 9: 'N', 10: 'HD', 12: '2.0', 13: '3D' };

interface BlockProps {
  id: AddId | 'tips' | 'ranking' | 'menu' | 'applet' | 'press' | 'about' | 'tags';
  title: string;
  isWide?: boolean;
  children: React.ReactNode;
}

/** Un cadre de la page ; son titre porte l'effet du dernier palier. */
export const Block: React.FC<BlockProps> = ({ id, title, isWide = false, children }) => {
  const { game } = useSiteState();
  const count = game.adds[id as AddId] ?? 0;
  const tier = tierOf(game, id as AddId);
  return (
    <section className={`block ${isWide ? 'wide' : ''} ${tierClasses(tier)}`} data-add={id}>
      <h2 data-text={title}>
        <span>{title}</span>
        {tier >= 9 && <small className="badge">{tier === 11 ? gameText('page.beta') : BADGES[tier]}</small>}
      </h2>
      <div className="inside">{children}</div>
      <i key={count} className="bump" />
    </section>
  );
};

export const TipsBlock: React.FC = () => {
  const { tips } = useInventory();
  // Les astuces essayées changent avec `world.tips`, que la page surveille déjà.
  useSiteState();
  const written = lastTried().flatMap((id) => tips.find((tip) => tip.id === id) ?? []).slice(0, 8);
  return (
    <Block id="tips" title={gameText('page.tips')} isWide>
      {written.length === 0 && <p>{gameText('page.noTips')}</p>}
      {written.map(({ id, category, title }, index) => (
        <p key={id}>
          {index < 2 && <b className="new">{gameText('page.new')}</b>} <a href={`${LINKS.tips}${category}#${id}`}>{title}</a>
        </p>
      ))}
    </Block>
  );
};

/** Colonne de tout blog qui se respecte. */
export const AboutBlock: React.FC = () => (
  <Block id="about" title={gameText('page.about')}>
    <p>{gameText('page.aboutText')}</p>
  </Block>
);

/** Nuage de mots : ce que la page a le plus s'écrit le plus gros. */
export const TagsBlock: React.FC = () => {
  const { game } = useSiteState();
  const owned = ADDS.filter(({ id }) => countOf(game, id) > 0);
  const most = Math.max(...owned.map(({ id }) => countOf(game, id)));
  return (
    <Block id="tags" title={gameText('page.tags')}>
      <p className="tags">
        {owned.map(({ id }) => <span key={id} style={{ fontSize: `${(11 + (15 * countOf(game, id)) / most).toFixed(1)}px` }}>{addName(id).toLowerCase()} </span>)}
      </p>
    </Block>
  );
};

export const GuestbookBlock: React.FC = () => (
  <Block id="guestbook" title={gameText('page.guestbook')} isWide>
    {guestsOf(useSiteState()).map(({ id, who, text }) => (
      <p key={id} className="guest">
        <b>{gameText('page.says', { who })}</b> {text}
      </p>
    ))}
  </Block>
);

export const MusicBlock: React.FC = () => {
  const { game } = useSiteState();
  const piece = useMusicStore((state) => state.piece);
  const [chosen, setChosen] = useState(0);
  const pieces = PIECES.slice(0, countOf(game, 'midi'));
  const shown = piece ?? pieces[Math.min(chosen, pieces.length - 1)];
  const play = (index: number) => {
    setChosen(index);
    void playMusic(pieces[index]);
    reward('music');
    tried('page-perso-musique');
  };
  return (
    <Block id="midi" title={gameText('page.music')}>
      <p className="player">
        <button type="button" aria-label={gameText('page.play')} className={piece ? 'on' : ''} onClick={() => play(pieces.indexOf(shown))}>►</button>
        <button type="button" aria-label={gameText('page.stop')} onClick={stopMusic}>■</button>
        {pieces.length > 1 && (
          <button type="button" aria-label={gameText('page.nextPiece')} onClick={() => play((pieces.indexOf(shown) + 1) % pieces.length)}>►►</button>
        )}
        <span className={`bars ${piece ? 'on' : ''}`} aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</span>
      </p>
      <p>
        {shown}.mid <small>{pieceTitle(shown)}</small>
      </p>
      <p><small>{gameText('page.musicNote')}</small></p>
    </Block>
  );
};

export const PollBlock: React.FC = () => {
  const { game } = useSiteState();
  const [answer, setAnswer] = useState<'good' | 'great' | null>(null);
  const hasVoted = answer !== null || game.trophies.includes('vote');
  return (
    <Block id="poll" title={gameText('page.poll')}>
      <p>{gameText('page.question')}</p>
      {(['good', 'great'] as const).map((choice) =>
        hasVoted ? (
          <p key={choice} className="result">
            <span style={{ width: `${choice === (answer ?? 'great') ? 51 : 49}%` }} />
            {gameText(`page.${choice}`)} <b>{choice === (answer ?? 'great') ? 51 : 49} %</b>
          </p>
        ) : (
          <p key={choice}>
            <label>
              <input
                type="radio"
                name="poll"
                onChange={() => {
                  setAnswer(choice);
                  reward('vote');
                }}
              />{' '}
              {gameText(`page.${choice}`)}
            </label>
          </p>
        )
      )}
      {answer && <p><small>{gameText('page.voted', { answer: gameText(`page.${answer}`) })}</small></p>}
    </Block>
  );
};

export const RankingBlock: React.FC = () => {
  const visits = useVisits();
  return (
    <Block id="ranking" title={gameText('page.ranking')}>
      <table className="ranking">
        <tbody>
          {rankingOf(visits).map(({ rank, id, visits: count }) => (
            <tr key={id} className={id === 'me' ? 'me' : ''}>
              <td>{rank}.</td>
              <td>{id === 'me' ? currentUserName() : gameText(`rival.${id}`)}</td>
              <td>{amount(count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Block>
  );
};

/** « Julien, modérateur » : le nom seul. */
const moderatorName = (id: string): string => gameText(`upgrade.${id}.name`).split(',')[0];

export const ForumBlock: React.FC = () => {
  const { game } = useSiteState();
  const moderators = game.upgrades.filter((id) => id.startsWith('mod-')).map(moderatorName);
  return (
    <Block id="forum" title={gameText('page.forum')} isWide>
      {Array.from({ length: Math.min(8, 2 + countOf(game, 'forum')) }, (_, index) => (
        <p key={index} className="topic">{gameText(`topic.${index}`)}</p>
      ))}
      {moderators.length > 0 && <p><small>{gameText('page.moderators', { names: moderators.join(', ') })}</small></p>}
    </Block>
  );
};

/** Un écran bleu tous les cinq postes, et un élève qui joue au Solitaire tous les sept. */
const screenOf = (index: number): ScreenKind => (index % 5 === 3 ? 'blue' : index % 7 === 5 ? 'cards' : 'page');

export const LabBlock: React.FC = () => {
  const count = countOf(useSiteState().game, 'lab');
  return (
    <Block id="lab" title={gameText('page.lab')} isWide>
      <div className="row">
        {Array.from({ length: Math.min(14, count) }, (_, index) => <Monitor key={index} screen={screenOf(index)} />)}
      </div>
    </Block>
  );
};

export const GarageBlock: React.FC = () => {
  const count = countOf(useSiteState().game, 'garage');
  const temperature = Math.min(93, 27 + count * 2);
  return (
    <Block id="garage" title={gameText('page.garage')}>
      <Laundry />
      <div className="row">
        {Array.from({ length: Math.min(5, 1 + Math.floor(count / 4)) }, (_, index) => <Tower key={index} />)}
      </div>
      <p><small>{gameText('page.garageState', { temperature, state: gameText(`page.${count < 5 ? 'wet' : count < 20 ? 'dry' : 'crisp'}`) })}</small></p>
    </Block>
  );
};

export const Cable: React.FC = () => {
  const { game } = useSiteState();
  const [hits, setHits] = useState(0);
  useEffect(() => {
    if (hits === 0) return;
    const timer = setTimeout(() => setHits(0), 1600);
    return () => clearTimeout(timer);
  }, [hits]);
  return (
    <div className={`sea ${tierClasses(tierOf(game, 'cable'))}`} data-add="cable">
      <small>{gameText('page.cable')}</small>
      {Array.from({ length: Math.min(3, countOf(game, 'cable')) }, (_, index) => <i key={index} className="wire" style={{ bottom: 12 + index * 9 }}><b /><b /><b /></i>)}
      <button
        type="button"
        className={`shark ${hits > 0 ? 'hit' : ''}`}
        aria-label={gameText('page.shark')}
        onClick={() => {
          setHits(hits + 1);
          reward('shark');
        }}
      >
        <Shark />
        {hits > 0 && <em>{gameText('page.sharkHit')}</em>}
      </button>
      <i key={`bump-${countOf(game, 'cable')}`} className="bump" />
    </div>
  );
};

/** La page dans la page, dans la page. */
const Mirror: React.FC<{ depth: number; title: string }> = ({ depth, title }) => (
  <div className="mirror">
    <span className="mirror-bar">{title}</span>
    <span className="mirror-page">
      <b>{title}</b>
      {depth > 0 ? <Mirror depth={depth - 1} title={title} /> : <i />}
    </span>
  </div>
);

export const Internet2Block: React.FC = () => {
  const { game } = useSiteState();
  const [depth, setDepth] = useState(1);
  return (
    <Block id="internet2" title={gameText('page.internet2')}>
      <button
        type="button"
        className="plain"
        aria-label={gameText('page.enter')}
        onClick={() => {
          setDepth(depth === 4 ? 1 : depth + 1);
          reward('mirror');
        }}
      >
        <Mirror depth={depth} title={writtenTitle(game)} />
      </button>
      <p><small>{gameText('page.internet2Note')}</small></p>
    </Block>
  );
};

/** Quatre minutes de chargement, comme promis, puis l'heure. */
const LOADING = 240;

export const AppletBlock: React.FC = () => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds((Date.now() - start) / 1000), 1000);
    return () => clearInterval(timer);
  }, []);
  const loaded = Math.min(1, seconds / LOADING);
  const now = systemDate();
  const angle = (part: number) => ({ transform: `rotate(${part * 360}deg)` });
  return (
    <Block id="applet" title={gameText('page.applet')}>
      <div className="applet">
        {loaded < 1 ? (
          <>
            {gameText('page.loading')} {Math.floor(loaded * 100)} %
            <span><i style={{ width: `${loaded * 100}%` }} /></span>
          </>
        ) : (
          <div className="clock">
            <i style={angle(((now.getHours() % 12) + now.getMinutes() / 60) / 12)} />
            <i style={angle(now.getMinutes() / 60)} />
          </div>
        )}
      </div>
    </Block>
  );
};

/** Le menu s'ouvre dans le menu, qui s'ouvre dans le menu. */
export const MenuBlock: React.FC = () => {
  const [depth, setDepth] = useState(1);
  const frame = (left: number): React.ReactNode => (
    <div className="frame">
      <button type="button" className="link" onClick={() => setDepth(depth === 5 ? 1 : depth + 1)}>{gameText('page.menu')}</button>
      {left > 1 && frame(left - 1)}
    </div>
  );
  return <Block id="menu" title={gameText('page.menu')}>{frame(depth)}</Block>;
};
