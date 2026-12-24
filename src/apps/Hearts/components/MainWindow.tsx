import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './hearts.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { backUrl, faceUrl } from '@/apps/Solitaire/cardArt';
import { Card, suitOf } from '@/apps/Solitaire/game';
import { playFile, playSound, soundFile } from '@/common/sound/playSound';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { Button } from '@/components/atoms/Button/Button';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import HeartsIcon from '@/assets/icons/hearts.svg';
import { chooseCard, collect, dealRound, HeartsGame, legalCards, pass, PASS_OFFSETS, PASSED, play, QUEEN_OF_SPADES, trickWinner } from '../game';
import { DELAYS, useHeartsOptions } from '../options';
import { OptionsDialog, QuoteDialog } from './HeartsDialogs';

const WIDTH = 540;
const HEIGHT = 440;

/** Où chaque joueur pose sa carte, et d'où elle vient : bas, gauche, haut, droite. */
const TRICK_AT = [[234, 218], [178, 170], [234, 122], [290, 170]];
const NAME_AT = [[238, 418], [10, 72], [238, 4], [455, 72]];

export const HeartsMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Hearts');
  const { t: tCommon } = useTranslation();
  const { t: tCards } = useTranslation('Solitaire');
  const user = useCurrentUser();
  const [game, setGame] = useState<HeartsGame>(() => dealRound());
  const [chosen, setChosen] = useState<Card[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'about' | 'score' | 'options' | 'quote' | null>(null);
  const [scale, setScale] = useState(1);
  const tableRef = useRef<HTMLDivElement>(null);
  const { settings: options, change } = useHeartsOptions();
  /** Les trois cartes qu'on vient de recevoir, encore sorties du jeu. */
  const [received, setReceived] = useState<Card[]>([]);
  const opponents = [1, 2, 3].map((player) => options.names[player - 1] || t(`opponents.${player}`));
  const names = [user?.name ?? tCommon('defaultUser'), ...opponents];
  const isMyTurn = game.phase === 'playing' && game.turn === 0 && game.trick.length < 4;
  const isMinimized = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isMinimized));

  useEffect(() => {
    const element = tableRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => element.clientWidth > 0 && setScale(Math.min(1, element.clientWidth / WIDTH, element.clientHeight / HEIGHT)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const playCard = useCallback(
    (card: Card): HeartsGame => {
      const next = play(game, card);
      // Le premier cœur se brise ; la dame de pique a son coup de tonnerre.
      const name = card === QUEEN_OF_SPADES ? 'hearts-queen' : next.areHeartsBroken && !game.areHeartsBroken ? 'hearts-broken' : null;
      const file = name && options.hasSound && soundFile(name);
      if (file) playFile(file);
      if (file && card === QUEEN_OF_SPADES) tried('dame-de-pique-tonnerre');
      return next;
    },
    [game, options.hasSound]
  );

  // Les adversaires jouent, puis le pli est ramassé.
  useEffect(() => {
    if (game.phase !== 'playing' || isMinimized || dialog !== null || received.length > 0) return;
    const isFull = game.trick.length === 4;
    if (!isFull && game.turn === 0) return;
    const timer = window.setTimeout(
      () => {
        const next = isFull ? collect(game) : playCard(chooseCard(game));
        setGame(next);
        if (next.phase !== 'playing') setDialog('score');
      },
      DELAYS[options.speed][Number(isFull)]
    );
    return () => window.clearTimeout(timer);
  }, [game, isMinimized, dialog, received, options.speed, playCard]);

  const hand = game.hands[0];
  const newGame = () => {
    setGame(dealRound());
    setChosen([]);
    setReceived([]);
    setMessage(null);
    setDialog(null);
  };
  const closeScore = () => {
    setDialog(null);
    if (game.phase === 'roundOver') {
      setGame(dealRound(game.round + 1, game.totals));
      setChosen([]);
    } else if (game.phase === 'gameOver') newGame();
  };
  useWindowKeys(windowId, { F2: newGame, F7: () => setDialog('options'), F8: () => change({ hasSound: !options.hasSound }), F9: () => setDialog('score') }, dialog === null);

  /** Pourquoi cette carte ne peut pas être jouée. */
  const refusal = (card: Card): string => {
    if (game.trick.length === 0) return t(game.tricksPlayed === 0 ? 'illegal.first' : 'illegal.hearts');
    const led = suitOf(game.trick[0].card);
    if (suitOf(card) !== led && hand.some((other) => suitOf(other) === led)) return t('illegal.follow', { suit: tCards(`card.suit.${led}`) });
    return t('illegal.points');
  };

  const click = (card: Card) => {
    if (game.phase === 'passing') {
      if (chosen.includes(card)) setChosen(chosen.filter((other) => other !== card));
      else if (chosen.length < PASSED) setChosen([...chosen, card]);
      return;
    }
    if (!isMyTurn || received.length > 0) return;
    if (!legalCards(game, 0).includes(card)) {
      playSound('ding');
      setMessage(refusal(card));
      return;
    }
    setMessage(null);
    setGame(playCard(card));
  };

  const cardName = (card: Card) => tCards('card.name', { rank: tCards(`card.rank.${(card % 13) + 1}`), suit: tCards(`card.suit.${Math.floor(card / 13)}`) });
  const offset = PASS_OFFSETS[game.round % 4];
  const target = names[offset];
  const status =
    message ??
    (game.phase === 'passing'
      ? t('status.pass', { name: target })
      : received.length > 0
        ? t('status.accept')
        : game.trick.length === 4
        ? t('status.trick', { name: names[trickWinner(game.trick)] })
        : isMyTurn
          ? t('status.play')
          : game.phase === 'playing'
            ? t('status.wait', { name: names[game.turn] })
            : '');

  const handStep = Math.min(28, 330 / Math.max(1, hand.length - 1));
  const handLeft = (WIDTH - 71 - (hand.length - 1) * handStep) / 2;
  const totals = game.totals.at(-1) ?? [0, 0, 0, 0];
  const lowest = Math.min(...totals);

  return (
    <div className={styles.hearts}>
      <MenuBar
        menus={[
          {
            label: t('menu.game'),
            items: [
              { label: t('menu.new'), info: 'F2', onClick: newGame },
              null,
              { label: t('menu.options'), info: 'F7', onClick: () => setDialog('options') },
              { label: t('menu.sound'), info: 'F8', mark: options.hasSound && 'check', onClick: () => change({ hasSound: !options.hasSound }) },
              { label: t('menu.score'), info: 'F9', onClick: () => setDialog('score') },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.help'), onClick: () => openHelp('games') }, null, { label: t('menu.quote'), onClick: () => setDialog('quote') }, { label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div ref={tableRef} className={styles.table}>
        <div className={styles.felt} style={{ transform: `scale(${scale})` }}>
          {NAME_AT.map(([left, top], player) => (
            <span key={player} className={`${styles.name} ${game.phase === 'playing' && game.turn === player ? styles.active : ''}`} style={{ left, top }}>
              {names[player]}
            </span>
          ))}
          {[1, 2, 3].map((player) =>
            game.hands[player].map((card, order) => (
              <img
                key={card}
                src={backUrl(0)}
                alt=""
                draggable={false}
                className={styles.card}
                style={player === 2 ? { left: 145 + order * 14, top: 20 } : { left: player === 1 ? 10 : WIDTH - 81, top: 90 + order * 9 }}
              />
            ))
          )}
          {hand.map((card, order) => (
            <button
              key={card}
              type="button"
              data-card={card}
              className={styles.card}
              aria-pressed={game.phase === 'passing' ? chosen.includes(card) : undefined}
              style={{ left: handLeft + order * handStep, top: received.includes(card) || (chosen.includes(card) && game.phase === 'passing') ? 300 : 318, zIndex: order }}
              onClick={() => click(card)}
            >
              <img src={faceUrl(card)} alt={cardName(card)} draggable={false} />
            </button>
          ))}
          {game.trick.map(({ player, card }) => (
            <img
              key={card}
              src={faceUrl(card)}
              alt={cardName(card)}
              data-trick={player}
              draggable={false}
              className={styles.card}
              style={{ left: TRICK_AT[player][0], top: TRICK_AT[player][1], zIndex: 50 }}
            />
          ))}
          {game.phase === 'passing' && (
            <Button
              className={styles.pass}
              disabled={chosen.length < PASSED}
              onClick={() => {
                const next = pass(game, chosen);
                setGame(next);
                setReceived(next.hands[0].filter((card) => !hand.includes(card)));
                setChosen([]);
              }}
            >
              {t(`pass.${offset}`)}
            </Button>
          )}
          {received.length > 0 && (
            <Button className={styles.pass} autoFocus onClick={() => setReceived([])}>
              OK
            </Button>
          )}
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem role="status">{status}</StatusBarItem>
      </WindowStatusBar>

      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('menu.about')} program={tCommon('apps.hearts')} icon={HeartsIcon} onClose={() => setDialog(null)} />}
      {dialog === 'options' && <OptionsDialog windowId={windowId} options={options} names={opponents} onSubmit={change} onClose={() => setDialog(null)} />}
      {dialog === 'quote' && <QuoteDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'score' && (
        <Dialog windowId={windowId} title={t(game.phase === 'gameOver' ? 'score.over' : 'score.title')} onClose={closeScore} onEnter={closeScore}>
          <table className={styles.scores}>
            <thead>
              <tr>
                {names.map((name) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(game.totals.length > 0 ? game.totals : [totals]).map((row, index) => (
                <tr key={index}>
                  {row.map((score, player) => (
                    <td key={player}>{score}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {game.phase === 'gameOver' && (
            <div className={styles.ranking}>
              {totals[0] === lowest && <p>{t('score.won')}</p>}
              {[0, 1, 2, 3]
                .sort((a, b) => totals[a] - totals[b])
                .map((player, place) => (
                  <div key={player}>
                    <span>{t(`score.place.${place}`)}</span>
                    <b>{names[player]}</b>
                  </div>
                ))}
            </div>
          )}
          <div style={{ marginTop: 10, textAlign: 'center' }}>
            <Button autoFocus onClick={closeScore}>
              OK
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
};
