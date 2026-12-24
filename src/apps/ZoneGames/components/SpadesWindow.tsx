import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import zoneStyles from './zone.module.scss';
import styles from './spades.module.scss';

import { Card } from '@/apps/Solitaire/game';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import Cards from '@/assets/zone/cards.png';
import Back from '@/assets/zone/spades-back.png';
import Bidding from '@/assets/zone/spades-bidding.png';
import Pieces from '@/assets/zone/spades-pieces.png';
import Table from '@/assets/zone/spades-table.png';
import { tried } from '@/common/tips/triedStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Bid, collect, dealHand, DOUBLE_NIL, isNil, placeBid, playCard, SpadesGame, teamOf, trickWinner, whyIllegal } from '../spades';
import * as layout from '../spadesLayout';
import { chooseBid, chooseCard } from '../spadesPlayer';
import { useAltKeys } from '../useAltKeys';
import { useDelay } from '../useDelay';
import { faceStyle, place } from '../placement';
import { Sprite } from './Sprite';
import { GamePanel, HandPanel, ScoreHistory } from './SpadesScores';
import { Zone, ZoneWindow } from './ZoneWindow';

const BID_MS = 900;
const PLAY_MS = 600;
const TRICK_MS = 1300;
/** Au-delà, un adversaire s'impatiente. */
const NAG_MS = 45000;
/** Chances, à chaque levée, qu'un joueur quitte la table. */
const LEAVE_ODDS = 0.03;

const SpadesTable: React.FC<{ zone: Zone }> = ({ zone }) => {
  const { t } = useTranslation('ZoneGames');
  const { t: tCards } = useTranslation('Solitaire');
  const { windowId, players, level } = zone;
  const [game, setGame] = useState<SpadesGame>(() => dealHand());
  const [isRevealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<Card | null>(null);
  const [showsLast, setShowsLast] = useState(false);
  const [isAuto, setAuto] = useState(false);
  const [illegal, setIllegal] = useState<'follow' | 'spades' | null>(null);
  /** Après la dernière levée : son compte, puis celui de la partie. */
  const [showsGame, setShowsGame] = useState(false);
  const [focused, setFocused] = useState(0);
  const handRef = useRef<HTMLDivElement>(null);
  const digits = useRef({ text: '', at: 0 });

  /** L'équipe de l'utilisateur est jaune ou bleue selon la place tirée. */
  const colorOf = (seat: number): 0 | 1 => teamOf(seat + zone.seat);
  const isPaused = zone.isPaused || zone.isScoreOpen || illegal !== null || showsLast;
  const isFull = game.trick.length === 4;
  const isMyBid = game.phase === 'bidding' && game.turn === 0;
  const isMyTurn = game.phase === 'playing' && game.turn === 0 && !isFull;
  const winner = isFull ? trickWinner(game.trick) : null;
  const hand = game.hands[0];
  const hidden = game.phase === 'bidding' && !isRevealed && game.bids[0] === null;

  const deal = (next: SpadesGame) => {
    setGame(next);
    setRevealed(false);
    setSelected(null);
    setFocused(0);
    if (Math.random() < LEAVE_ODDS) {
      const leaver = 1 + Math.floor(Math.random() * 3);
      if (players[leaver].chats) zone.replace(leaver, t('spades.computer', { number: ((zone.seat + leaver) % 4) + 1 }));
    }
  };

  const bid = (value: Bid) => {
    if (!isMyBid) return;
    setGame(placeBid(game, value));
    if (value === DOUBLE_NIL) tried('atout-pique-zero-aveugle');
    // Le zéro en aveugle se joue ensuite cartes en main.
    setRevealed(true);
  };

  const play = (card: Card | null) => {
    if (!isMyTurn || isPaused || card === null) return;
    const reason = whyIllegal(game, card);
    setSelected(null);
    if (reason) setIllegal(reason);
    else setGame(playCard(game, card));
  };

  // Les autres annoncent, chacun à son tour.
  useDelay(game, game.phase === 'bidding' && game.turn !== 0 && !isPaused ? BID_MS : null, () => setGame(placeBid(game, chooseBid(game, level))));

  // Ils jouent, et l'ordinateur à notre place en jeu automatique.
  useDelay(game, game.phase === 'playing' && !isFull && (game.turn !== 0 || isAuto) && !isPaused ? PLAY_MS : null, () => {
    setSelected(null);
    setGame(playCard(game, chooseCard(game, game.turn === 0 ? 2 : level)));
  });

  // Le pli est ramassé ; au dernier, chacun commente.
  useDelay(game, isFull && !isPaused ? TRICK_MS : null, () => {
    const next = collect(game);
    setGame(next);
    const record = next.history.at(-1);
    if (next.phase === 'playing' || !record) return;
    setAuto(false);
    if (isNil(record.bids[0]) && record.taken[0] === 0) zone.react(2, 'nil');
    else zone.react(2, record.teams[0].contract >= 0 ? 'made' : 'failed');
  });

  useDelay(game, (isMyTurn || isMyBid) && !isAuto && !isPaused ? NAG_MS : null, () => zone.react(1 + Math.floor(Math.random() * 3), 'waiting'));

  const closeHand = () => {
    if (game.phase === 'gameOver') setShowsGame(true);
    else deal(dealHand(game));
  };

  const buttons = {
    score: { label: t('spades.score'), key: t('spades.key.score'), isOff: false, run: () => zone.openScore(true) },
    auto: { label: t(isAuto ? 'spades.stop' : 'spades.auto'), key: t(isAuto ? 'spades.key.stop' : 'spades.key.auto'), isOff: game.phase !== 'playing', run: () => setAuto(!isAuto) },
    play: { label: t('spades.play'), key: t('spades.key.play'), isOff: !isMyTurn || selected === null || showsLast, run: () => play(selected) },
    last: { label: t(showsLast ? 'spades.done' : 'spades.last'), key: t(showsLast ? 'spades.key.done' : 'spades.key.last'), isOff: game.lastTrick.length === 0, run: () => setShowsLast(!showsLast) },
  };
  const blind = [
    { label: t('spades.show'), key: t('spades.key.show'), run: () => setRevealed(true) },
    { label: t('spades.doubleNil'), key: t('spades.key.doubleNil'), run: () => bid(DOUBLE_NIL) },
  ];
  useAltKeys(windowId, {
    ...Object.fromEntries(Object.values(buttons).map(({ key, isOff, run }) => [key, !isOff && run])),
    ...(isMyBid && !isRevealed ? Object.fromEntries(blind.map(({ key, run }) => [key, run])) : {}),
  });

  const handleHandKeys = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = Math.max(0, Math.min(hand.length - 1, focused + step));
      setFocused(next);
      handRef.current?.querySelectorAll('button')[next]?.focus();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      play(selected ?? hand[focused]);
    }
  };

  /** Le nombre se tape, sur un ou deux chiffres ; les flèches vont d'une annonce à l'autre. */
  const handleBidKeys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const bids = [...event.currentTarget.querySelectorAll('button')];
    const current = bids.indexOf(event.target as HTMLButtonElement);
    let next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: bids.length - 1 }[event.key];
    if (/^\d$/.test(event.key)) {
      const now = Date.now();
      const text = now - digits.current.at < 1000 ? digits.current.text + event.key : event.key;
      next = Number(text) <= 13 ? Number(text) : Number(event.key);
      digits.current = { text: String(next), at: now };
    }
    if (next === undefined) return;
    event.preventDefault();
    bids[Math.max(0, Math.min(bids.length - 1, next))].focus();
  };

  const cardName = (card: Card) => tCards('card.name', { rank: tCards(`card.rank.${(card % 13) + 1}`), suit: tCards(`card.suit.${Math.floor(card / 13)}`) });
  const handLeft = Math.round((layout.HAND[0] + layout.HAND[2] - layout.CARD_WIDTH - (hand.length - 1) * layout.CARD_OFFSET) / 2);
  const bidText = (value: Bid | null) => (value === DOUBLE_NIL ? '00' : value === null ? '' : String(value));
  const trick = showsLast ? game.lastTrick : game.trick;
  const best = showsLast && trick.length > 0 ? trickWinner(trick) : winner;

  return (
    <div className={styles.table}>
      {([0, 1] as const).map((color) => {
        const team = colorOf(0) === color ? 0 : 1;
        return (
          <div key={color} role="group" aria-label={t(`spades.team.${color}`)}>
            <Sprite sheet={Pieces} from={layout.SCORE_PLATES[color]} at={layout.SCORE_PLATES_AT[color]} />
            <Sprite sheet={Pieces} from={layout.bagSprite(game.bags[team])} at={layout.BAGS_AT[color]} role="img" aria-label={`${t('spades.row.bags')} : ${game.bags[team]}`} />
            <span className={styles.score} style={place(layout.SCORES[color])}>
              {game.scores[team]}
            </span>
          </div>
        );
      })}

      {players.map(({ name }, seat) => (
        <React.Fragment key={seat}>
          <span className={`${styles.name} ${colorOf(seat) === 0 ? styles.yellow : styles.blue}`} style={place(layout.NAMES[seat])}>
            {seat === 0 ? t('spades.you') : name}
          </span>
          {game.phase === 'bidding' ? (
            (game.bids[seat] !== null || (game.turn === seat && seat !== 0)) && (
              <Sprite
                sheet={Pieces}
                from={layout.largeBidSprite(game.bids[seat])}
                at={[layout.LARGE_BIDS_AT[seat][0] + 7, layout.LARGE_BIDS_AT[seat][1] + 21]}
                role="img"
                aria-label={`${name} : ${bidText(game.bids[seat]) || '?'}`}
              />
            )
          ) : (
            <Sprite sheet={Pieces} from={layout.BID_PLATES[colorOf(seat)]} at={layout.BIDS_AT[seat]} className={styles.bid} data-bid={seat}>
              {game.taken[seat]} / {bidText(game.bids[seat])}
            </Sprite>
          )}
        </React.Fragment>
      ))}

      {trick.map(({ seat, card }) => (
        <Sprite
          key={card}
          sheet={Cards}
          from={layout.cardSprite(card)}
          at={layout.TRICK_AT[seat]}
          role="img"
          aria-label={cardName(card)}
          data-trick={seat}
          className={`${styles.played} ${styles[`from${seat}`]} ${best?.seat === seat ? styles.winner : ''}`}
        />
      ))}

      <div ref={handRef} role="group" aria-label={t('spades.you')} onKeyDown={handleHandKeys}>
        {hand.map((card, order) => (
          <button
            key={card}
            type="button"
            data-card={card}
            tabIndex={order === Math.min(focused, hand.length - 1) ? 0 : -1}
            aria-label={hidden ? t('spades.faceDown') : cardName(card)}
            aria-pressed={selected === card}
            className={styles.card}
            style={{
              left: handLeft + order * layout.CARD_OFFSET,
              top: layout.HAND[1] + (selected === card ? 0 : layout.CARD_POPUP),
              background: hidden ? `url(${Back})` : `url(${Cards}) ${-layout.cardSprite(card)[0]}px ${-layout.cardSprite(card)[1]}px`,
            }}
            onFocus={() => setFocused(order)}
            onClick={() => isMyTurn && !isAuto && !showsLast && setSelected(selected === card ? null : card)}
            onDoubleClick={() => !isAuto && play(card)}
          />
        ))}
      </div>

      {(Object.keys(buttons) as (keyof typeof buttons)[]).map((id) => {
        const { label, isOff, run } = buttons[id];
        return (
          <button key={id} type="button" disabled={isOff} className={`${zoneStyles.face} ${styles.button}`} style={faceStyle(Pieces, layout.TABLE_BUTTON, layout.BUTTONS_AT[id])} onClick={run}>
            {label}
          </button>
        );
      })}

      {isMyBid && (
        <div className={styles.bidding} style={{ ...place(layout.BIDDING), background: `url(${Bidding}) -1px -1px` }} onKeyDown={handleBidKeys}>
          <p style={place(layout.BIDDING_TEXT)}>{t(isRevealed ? 'spades.bid' : 'spades.bidBlind')}</p>
          {isRevealed
            ? Array.from({ length: 14 }, (_, value) => (
                <button
                  key={value}
                  type="button"
                  autoFocus={value === 0}
                  className={`${zoneStyles.face} ${styles.bidButton} ${value === 0 ? styles.first : value === 13 ? styles.last : ''}`}
                  style={faceStyle(Bidding, layout.bidFaces(value), layout.bidAt(value))}
                  onClick={() => bid(value)}
                >
                  {value}
                </button>
              ))
            : blind.map(({ label, run }, side) => (
                <button
                  key={label}
                  type="button"
                  autoFocus={side === 0}
                  className={`${zoneStyles.face} ${styles.bidButton} ${side === 0 ? styles.first : styles.last}`}
                  style={faceStyle(Bidding, layout.BLIND_FACES[side], layout.BLIND_AT[side])}
                  onClick={run}
                >
                  {label}
                </button>
              ))}
        </div>
      )}

      {(game.phase === 'handOver' || game.phase === 'gameOver') && !showsGame && (
        <HandPanel windowId={windowId} record={game.history[game.history.length - 1]} colorOf={colorOf} isPaused={zone.isPaused || zone.isScoreOpen} onClose={closeHand} />
      )}
      {showsGame && <GamePanel windowId={windowId} game={game} players={players} colorOf={colorOf} isPaused={zone.isPaused || zone.isScoreOpen} onClose={zone.finish} />}
      {zone.isScoreOpen && <ScoreHistory windowId={windowId} game={game} players={players} colorOf={colorOf} onClose={() => zone.openScore(false)} />}
      {illegal && <MessageBox windowId={windowId} icon="warning" title={t('game.spades')} message={t(`spades.${illegal}`)} confirmLabel="OK" onConfirm={() => setIllegal(null)} />}
    </div>
  );
};

/** Atout Pique sur Internet (`shvlzm.exe`). */
export const SpadesMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('ZoneGames');
  return (
    <ZoneWindow windowId={windowId} game="spades" size={layout.SIZE} background={Table} hasScore namesOf={(seat) => [0, 1, 2, 3].map((offset) => t(`spades.seats.${(seat + offset) % 4}`))}>
      {(zone) => <SpadesTable zone={zone} />}
    </ZoneWindow>
  );
};
