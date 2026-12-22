import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './hearts.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { backUrl, faceUrl } from '@/apps/Solitaire/cardArt';
import { Card } from '@/apps/Solitaire/game';
import { playSound } from '@/common/sound/playSound';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { Button } from '@/components/atoms/Button/Button';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import HeartsIcon from '@/assets/program-icons/hrtzzm.exe_14_IDI_ICON-6.png';
import { chooseCard, collect, dealRound, HeartsGame, legalCards, pass, PASS_OFFSETS, PASSED, play, trickWinner } from '../game';

const WIDTH = 540;
const HEIGHT = 440;
const PLAY_MS = 420;
const TRICK_MS = 1000;
/** Les trois adversaires de Windows XP. */
const OPPONENTS = ['Pauline', 'Michele', 'Ben'];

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
  const [dialog, setDialog] = useState<'about' | 'score' | null>(null);
  const [scale, setScale] = useState(1);
  const tableRef = useRef<HTMLDivElement>(null);
  const names = [user?.name ?? tCommon('defaultUser'), ...OPPONENTS];
  const isMyTurn = game.phase === 'playing' && game.turn === 0 && game.trick.length < 4;
  const isMinimized = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isMinimized));

  useEffect(() => {
    const element = tableRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => element.clientWidth > 0 && setScale(Math.min(1, element.clientWidth / WIDTH, element.clientHeight / HEIGHT)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Les adversaires jouent, puis le pli est ramassé.
  useEffect(() => {
    if (game.phase !== 'playing' || isMinimized || dialog !== null) return;
    const isFull = game.trick.length === 4;
    if (!isFull && game.turn === 0) return;
    const timer = window.setTimeout(
      () => {
        const next = isFull ? collect(game) : play(game, chooseCard(game));
        setGame(next);
        if (next.phase !== 'playing') setDialog('score');
      },
      isFull ? TRICK_MS : PLAY_MS
    );
    return () => window.clearTimeout(timer);
  }, [game, isMinimized, dialog]);

  const newGame = () => {
    setGame(dealRound());
    setChosen([]);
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
  useWindowKeys(windowId, { F2: newGame, F9: () => setDialog('score') }, dialog === null);

  const click = (card: Card) => {
    if (game.phase === 'passing') {
      if (chosen.includes(card)) setChosen(chosen.filter((other) => other !== card));
      else if (chosen.length < PASSED) setChosen([...chosen, card]);
      return;
    }
    if (!isMyTurn) return;
    if (!legalCards(game, 0).includes(card)) {
      playSound('ding');
      setMessage(game.tricksPlayed === 0 && game.trick.length === 0 ? t('illegal.first') : game.trick.length > 0 ? t('illegal.follow') : t('illegal.hearts'));
      return;
    }
    setMessage(null);
    setGame(play(game, card));
  };

  const cardName = (card: Card) => tCards('card.name', { rank: tCards(`card.rank.${(card % 13) + 1}`), suit: tCards(`card.suit.${Math.floor(card / 13)}`) });
  const offset = PASS_OFFSETS[game.round % 4];
  const target = names[offset];
  const status =
    message ??
    (game.phase === 'passing'
      ? t('status.pass', { name: target })
      : game.trick.length === 4
        ? t('status.trick', { name: names[trickWinner(game.trick)] })
        : isMyTurn
          ? t('status.play')
          : t('status.wait', { name: names[game.turn] }));

  const hand = game.hands[0];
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
              { label: t('menu.score'), info: 'F9', onClick: () => setDialog('score') },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.about'), onClick: () => setDialog('about') }] },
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
              style={{ left: handLeft + order * handStep, top: chosen.includes(card) && game.phase === 'passing' ? 300 : 318, zIndex: order }}
              onClick={() => click(card)}
            >
              <img src={faceUrl(card, tCards('letters'))} alt={cardName(card)} draggable={false} />
            </button>
          ))}
          {game.trick.map(({ player, card }) => (
            <img
              key={card}
              src={faceUrl(card, tCards('letters'))}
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
                setGame(pass(game, chosen));
                setChosen([]);
              }}
            >
              {t(`pass.${offset}`)}
            </Button>
          )}
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem role="status">{status}</StatusBarItem>
      </WindowStatusBar>

      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('menu.about')} program={tCommon('apps.hearts')} icon={HeartsIcon} onClose={() => setDialog(null)} />}
      {dialog === 'score' && (
        <Dialog windowId={windowId} title={t('score.title')} onClose={closeScore} onEnter={closeScore}>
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
          {game.phase === 'gameOver' && <p>{t('score.winner', { name: names[totals.indexOf(lowest)] })}</p>}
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
