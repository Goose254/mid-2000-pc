import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import zoneStyles from './zone.module.scss';
import styles from './backgammon.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import BoardArt from '@/assets/zone/backgammon-board.png';
import Brown from '@/assets/zone/backgammon-brown.png';
import BrownEdge from '@/assets/zone/backgammon-brown-edge.png';
import Cube from '@/assets/zone/backgammon-cube.png';
import Dice from '@/assets/zone/backgammon-dice.png';
import DiceMini from '@/assets/zone/backgammon-dice-mini.png';
import DiceSmall from '@/assets/zone/backgammon-dice-small.png';
import Frames from '@/assets/zone/backgammon-frames.png';
import Marks from '@/assets/zone/backgammon-marks.png';
import Numbers from '@/assets/zone/backgammon-numbers.png';
import RollArt from '@/assets/zone/backgammon-roll.png';
import StatusArt from '@/assets/zone/backgammon-status.png';
import TurnArt from '@/assets/zone/backgammon-turn.png';
import White from '@/assets/zone/backgammon-white.png';
import WhiteEdge from '@/assets/zone/backgammon-white-edge.png';
import { tried } from '@/common/tips/triedStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { BAR, OFF, other, pipCount, Player, reachable, Step } from '../backgammon';
import * as layout from '../backgammonLayout';
import { acceptsDouble, acceptsResign, chooseTurn, wantsDouble, wantsResign } from '../backgammonPlayer';
import {
  answerDouble, answerResign, canDouble, canResign, Match, MATCH_POINTS, newMatch, nextGame, offerDouble, offerResign, passTurn, playStep, rollDice, rollOpening, stepHits, stepsOf,
} from '../match';
import { useAltKeys } from '../useAltKeys';
import { useDelay } from '../useDelay';
import { faceStyle, place } from '../placement';
import { Sprite } from './Sprite';
import { AcceptResignDialog, DoubleDialog, GameOver, ResignDialog } from './BackgammonDialogs';
import { Zone, ZoneWindow } from './ZoneWindow';

const ROLL_MS = 850;
const THINK_MS = 900;
const STEP_MS = 650;
const STATUS_MS = 1900;
const RESULT_MS = 4500;
const NAG_MS = 45000;

type Roll = readonly [number, number];
const throwDice = (): Roll => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
const isIn = ([left, top, right, bottom]: readonly number[], x: number, y: number) => x >= left && x < right && y >= top && y < bottom;

const BackgammonTable: React.FC<{ zone: Zone }> = ({ zone }) => {
  const { t } = useTranslation('ZoneGames');
  const { windowId, level, players } = zone;
  const [match, setMatch] = useState<Match>(newMatch);
  const [checkers, setCheckers] = useState(() => layout.placeCheckers(match.boards));
  /** Dés en l'air : à qui, et ce que devient la partie quand ils retombent. */
  const [rolling, setRolling] = useState<{ who: Player[]; next: Match } | null>(null);
  const [frame, setFrame] = useState(0);
  /** Message du panneau brun ; `then` : ce qui suit quand il s'efface. */
  const [status, setStatus] = useState<{ text: string; then?: () => void } | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [held, setHeld] = useState<{ at: number; x: number; y: number; isMoved: boolean } | null>(null);
  const [asksResign, setAsksResign] = useState(false);
  const [showsMatch, setShowsMatch] = useState(false);
  /** Le tour de l'adversaire, décidé d'un coup et joué pas à pas. */
  const plan = useRef<Step[] | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  /** 0 : marron, 1 : blanc. L'utilisateur a la couleur de sa place. */
  const colorOf = (player: Player) => (player === 0 ? zone.seat : 1 - zone.seat);
  const { phase, turn, left } = match;
  const isPaused = zone.isPaused || rolling !== null || status !== null || asksResign;
  const isMyMove = phase === 'move' && turn === 0 && !isPaused;
  const canRoll = !isPaused && (phase === 'opening' || (phase === 'roll' && turn === 0));
  const steps = useMemo(() => stepsOf(match), [match]);
  const from = held?.at ?? hovered;
  const targets = useMemo(
    () => (isMyMove && from !== null && from !== OFF && match.boards[0][from] > 0 ? reachable(match.boards, 0, left, from) : new Map<number, Step[]>()),
    [isMyMove, from, match.boards, left]
  );

  const update = (next: Match) => {
    // Une nouvelle partie remet tous les pions en place, sans glisser.
    setCheckers((current) => (next.phase === 'opening' ? layout.placeCheckers(next.boards) : layout.followCheckers(current, next.boards)));
    setMatch(next);
    setHeld(null);
  };

  const roll = (who: Player[], next: Match) => {
    zone.play('dice');
    setRolling({ who, next });
  };
  useEffect(() => {
    if (!rolling) return;
    const timer = window.setInterval(() => setFrame((previous) => previous + 1), 70);
    return () => window.clearInterval(timer);
  }, [rolling]);
  useDelay(rolling, rolling && !zone.isPaused ? ROLL_MS : null, () => {
    if (!rolling) return;
    const { next } = rolling;
    plan.current = null;
    setRolling(null);
    update(next);
    if (phase === 'opening') {
      setStatus({ text: t(next.phase === 'opening' ? 'backgammon.tie' : next.turn === 0 ? 'backgammon.first' : 'backgammon.second') });
    } else if (stepsOf(next).length === 0) {
      setStatus({
        text: next.turn === 0 ? t('backgammon.stuck') : t('backgammon.opponentStuck', { name: players[1].name }),
        then: () => update(passTurn(next)),
      });
    } else if (next.turn === 0 && next.roll && next.roll[0] === next.roll[1]) zone.react(1, 'luckyRoll');
  });

  const startRoll = () => {
    if (!canRoll) return;
    if (phase === 'opening') roll([0, 1], rollOpening(match, throwDice()));
    else roll([0], rollDice(match, throwDice()));
  };

  useDelay(status, status && !zone.isPaused ? STATUS_MS : null, () => {
    setStatus(null);
    status?.then?.();
  });

  const settle = (next: Match) => {
    update(next);
    if (next.result) zone.play(`${next.result.winner === 0 ? 'win' : 'lose'}-${next.phase === 'matchOver' ? 'match' : 'game'}`);
  };

  const step = (current: Match, move: Step): Match => {
    const isHit = stepHits(current, move);
    zone.play(isHit ? 'hit' : 'checker');
    if (isHit && current.turn === 0) zone.react(1, 'hit');
    const next = playStep(current, move);
    if (next.result) settle(next);
    else update(next);
    return next;
  };

  // L'adversaire double, abandonne ou lance.
  useDelay(match, phase === 'roll' && turn === 1 && !isPaused ? THINK_MS : null, () => {
    if (wantsResign(match, 1)) update(offerResign(match, 1));
    else if (wantsDouble(match, 1)) {
      zone.play('double');
      update(offerDouble(match));
    } else roll([1], rollDice(match, throwDice()));
  });

  // Il joue ses pions un par un.
  useDelay(match, phase === 'move' && turn === 1 && !isPaused ? STEP_MS : null, () => {
    if (left.length === 0 || steps.length === 0) {
      zone.play('turn');
      update(passTurn(match));
      return;
    }
    plan.current ??= chooseTurn(match.boards, 1, left, level).steps;
    const [next, ...rest] = plan.current;
    plan.current = rest;
    step(match, next);
  });

  // Notre tour finit de lui-même, dés joués ou bloqués.
  useDelay(match, isMyMove && steps.length === 0 ? 500 : null, () => {
    if (left.length > 0) setStatus({ text: t('backgammon.stuck'), then: () => update(passTurn(match)) });
    else update(passTurn(match));
  });

  // Il répond à un double ou à un abandon.
  const isAsked = turn === 0 && (phase === 'double' || phase === 'resign');
  useDelay(match, isAsked && !zone.isPaused ? 1600 : null, () => {
    if (phase === 'double') {
      const next = answerDouble(match, acceptsDouble(match, 1));
      if (next.result) setStatus({ text: t('backgammon.opponentResigned', { points: next.result.points }), then: () => settle(next) });
      else {
        zone.play('accept');
        update(next);
        setStatus({ text: t('backgammon.doubleAccepted') });
      }
    } else {
      const next = answerResign(match, acceptsResign(match, 1));
      if (next.result) settle(next);
      else {
        update(next);
        setStatus({ text: t('backgammon.resignRejected') });
      }
    }
  });

  const isOver = phase === 'over' || phase === 'matchOver';
  useEffect(() => {
    if (phase === 'matchOver') zone.react(1, match.result?.winner === 1 ? 'won' : 'lost');
    // La conversation ne suit que la fin du match.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  const goOn = () => {
    if (phase === 'over') update(nextGame(match));
    else if (!showsMatch) setShowsMatch(true);
    else zone.finish();
  };
  useDelay(`${phase}${showsMatch}`, isOver && !zone.isPaused ? RESULT_MS : null, goOn);
  useWindowKeys(windowId, { Escape: isOver ? goOn : () => setHeld(null) }, !zone.isPaused && (isOver || held !== null));

  useDelay(match, isMyMove || canRoll ? NAG_MS : null, () => zone.react(1, 'waiting'));

  const double = () => {
    zone.play('double');
    update(offerDouble(match));
    tried('backgammon-doubler');
  };
  const canOffer = !isPaused && canDouble(match, 0);
  const canGiveUp = !isPaused && canResign(match, 0);
  useAltKeys(windowId, {
    [t('backgammon.key.roll')]: canRoll && startRoll,
    [t('backgammon.key.double')]: canOffer && double,
    [t('backgammon.key.resign')]: canGiveUp && (() => setAsksResign(true)),
  });

  /** Position de la souris dans le plateau, même réduit. */
  const locate = (event: React.PointerEvent): [number, number] => {
    const box = boardRef.current!.getBoundingClientRect();
    const scale = box.width / layout.SIZE[0] || 1;
    return [(event.clientX - box.left) / scale, (event.clientY - box.top) / scale];
  };
  const zoneUnder = (x: number, y: number): number | null => layout.ZONES.find((at) => isIn(layout.zoneRect(at), x, y)) ?? null;

  const drop = (at: number | null) => {
    const path = at === null ? undefined : targets.get(at);
    setHeld(null);
    if (!path) return;
    path.reduce(step, match);
  };
  const pick = (at: number, x: number, y: number) => {
    if (steps.some((move) => move.from === at)) setHeld({ at, x, y, isMoved: false });
  };

  const handleDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || !isMyMove) return;
    const [x, y] = locate(event);
    const at = zoneUnder(x, y);
    if (held) drop(at);
    else if (at !== null) pick(at, x, y);
  };
  const handleMove = (event: React.PointerEvent) => {
    if (!isMyMove) return;
    const [x, y] = locate(event);
    const at = zoneUnder(x, y);
    if (at !== hovered) setHovered(at);
    if (held) setHeld({ ...held, x, y, isMoved: held.isMoved || at !== held.at });
  };
  /** Pion tiré jusqu'à sa flèche : le lâcher suffit. Cliqué, il suit la souris. */
  const handleUp = (event: React.PointerEvent) => {
    if (!held?.isMoved || (event.target as HTMLElement).closest('[data-over]')) return;
    drop(zoneUnder(...locate(event)));
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const at = Number((event.target as HTMLElement).dataset.place ?? NaN);
    if (Number.isNaN(at)) return;
    const focus = (next: number) => boardRef.current?.querySelector<HTMLElement>(`[data-place="${next}"]`)?.focus();
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!isMyMove) return;
      const [x0, y0, x1, y1] = layout.zoneRect(at);
      if (held) drop(at);
      else pick(at, (x0 + x1) / 2, (y0 + y1) / 2);
      return;
    }
    const row = layout.KEY_ROWS[0].some((other) => other === at) ? 0 : 1;
    const column = (layout.KEY_ROWS[row] as readonly number[]).indexOf(at);
    const next = {
      ArrowLeft: layout.KEY_ROWS[row][column - 1],
      ArrowRight: layout.KEY_ROWS[row][column + 1],
      ArrowUp: layout.KEY_ROWS[0][column],
      ArrowDown: layout.KEY_ROWS[1][column],
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setHovered(next);
    focus(next);
  };

  const zoneLabel = (at: number) => {
    const name = at === BAR ? t('backgammon.place.bar') : at === OFF ? t('backgammon.place.off') : at <= 12 ? t('backgammon.place.own', { number: at }) : t('backgammon.place.theirs', { number: 25 - at });
    const counts = ([0, 1] as const).map((player) => match.boards[player][player === 0 || at === BAR || at === OFF ? at : 25 - at]);
    const owner = counts[0] > 0 ? 0 : 1;
    return counts[owner] > 0 ? t('backgammon.count', { place: name, color: players[owner].name, count: counts[owner] }) : name;
  };

  /** Dés posés : ceux qui sont joués rapetissent, et ceux d'un double en deux fois. */
  const renderDice = (player: Player) => {
    const row = colorOf(player);
    if (rolling?.who.includes(player)) {
      const places = phase === 'opening' ? [layout.OPENING_AT[player]] : layout.DICE_AT[player];
      return places.map((at, index) => {
        const face = 1 + ((frame * 5 + index * 3 + player) % 6);
        return <Sprite key={index} sheet={Dice} from={layout.largeDie(row + (frame % 2) * 2, face)} at={at} />;
      });
    }
    if (phase === 'opening') return <Sprite sheet={Dice} from={layout.largeDie(row, match.opening?.[player] ?? 0)} at={layout.OPENING_AT[player]} />;
    if (turn !== player || isOver) return null;
    const { roll: faces } = match;
    if (!faces) return player === 0 ? layout.DICE_AT[0].map((at) => <Sprite key={at[0]} sheet={Dice} from={layout.largeDie(row, 0)} at={at} />) : null;
    const isDouble = faces[0] === faces[1];
    const played = isDouble ? 4 - left.length : 0;
    return faces.map((face, index) => {
      const at = layout.DICE_AT[player][index];
      const shrink = isDouble ? Math.max(0, Math.min(2, played - index * 2)) : left.includes(face) ? 0 : 1;
      if (shrink === 0) return <Sprite key={index} sheet={Dice} from={layout.largeDie(row, face)} at={at} />;
      const [sheet, sprite, size] = shrink === 1 ? ([DiceSmall, layout.smallDie(row, face), 24] as const) : ([DiceMini, layout.miniDie(row, face), 17] as const);
      const inset = Math.floor((43 - size) / 2);
      return <Sprite key={index} sheet={sheet} from={sprite} at={[at[0] + inset, at[1] + inset]} />;
    });
  };

  const diceText = match.roll && t('backgammon.diceOf', { name: players[turn].name, first: match.roll[0], second: match.roll[1] });
  const message = status?.text ?? (isAsked ? t(phase === 'double' ? 'backgammon.waitDouble' : 'backgammon.waitResign') : null);
  const totals = new Map<string, number>();
  for (const { player, at } of checkers) totals.set(`${player}-${at}`, (totals.get(`${player}-${at}`) ?? 0) + 1);
  const orders = new Map<string, number>();
  const topOfHeld = held && [...checkers].reverse().find(({ player, at }) => player === 0 && at === held.at);
  const faces = [[Brown, BrownEdge], [White, WhiteEdge]];

  return (
    <div
      ref={boardRef}
      role="group"
      aria-label={t('game.backgammon')}
      className={styles.board}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerLeave={() => setHovered(null)}
      onKeyDown={handleKeyDown}
    >
      {layout.NUMBERS.map(({ from: strip, at }) => (
        <Sprite key={at.join()} sheet={Numbers} from={strip} at={at} />
      ))}
      {([0, 1] as const).map((player) => (
        <React.Fragment key={player}>
          <b className={styles.name} style={place(layout.TEXTS[player].name)}>
            {players[player].name}
          </b>
          <b className={styles.text} style={place(layout.TEXTS[player].pips)}>
            {t('backgammon.pips', { count: pipCount(match.boards[player]) })}
          </b>
          <b className={styles.text} style={place(layout.TEXTS[player].score)}>
            {t('backgammon.score', { count: match.scores[player] })}
          </b>
          <Sprite sheet={TurnArt} from={layout.TURN_SPRITES[phase !== 'opening' && turn === player ? 0 : 1]} at={layout.TURN_AT[player]} />
          {renderDice(player)}
        </React.Fragment>
      ))}
      <b className={`${styles.text} ${styles.match}`} style={place(layout.MATCH_TEXT)}>
        {t('backgammon.match', { count: MATCH_POINTS })}
      </b>
      <span role="status" className={styles.spoken}>
        {diceText}
      </span>
      {match.cubeOwner !== null && <Sprite sheet={Cube} from={layout.cubeSprite(match.cube)} at={layout.CUBE_AT[match.cubeOwner]} role="img" aria-label={String(match.cube)} />}

      {layout.ZONES.map((at) => (
        <button key={at} type="button" data-place={at} aria-label={zoneLabel(at)} aria-pressed={held?.at === at} tabIndex={at === (match.boards[0][BAR] > 0 ? BAR : 13) ? 0 : -1} className={styles.zone} style={place(layout.zoneRect(at))} />
      ))}

      {checkers.map(({ id, player, at }, index) => {
        const key = `${player}-${at}`;
        const order = orders.get(key) ?? 0;
        orders.set(key, order + 1);
        const isHeld = topOfHeld?.id === id;
        const [x, y] = isHeld && held ? [held.x - 13, held.y - 14] : layout.checkerAt(player, at, order, totals.get(key)!);
        return <img key={id} src={faces[colorOf(player)][at === OFF ? 1 : 0]} alt="" draggable={false} data-checker={player} className={`${styles.checker} ${isHeld ? styles.held : ''}`} style={{ transform: `translate(${x}px, ${y}px)`, zIndex: isHeld ? 40 : 1 + index }} />;
      })}

      {targets.size > 0 && from !== null && (
        <>
          <Sprite sheet={Marks} from={from === BAR ? layout.MARK_BAR : layout.MARK_ORIGIN} at={layout.markAt(from)} className={styles.mark} />
          {[...targets.keys()].map((at) => (
            <Sprite key={at} sheet={Marks} from={layout.MARK_TARGET} at={layout.markAt(at)} data-target={at} className={styles.mark} />
          ))}
        </>
      )}

      {/* Les boutons du plateau ne ramassent pas de pion. */}
      <div data-over="" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" disabled={!canOffer} className={`${zoneStyles.face} ${styles.frame}`} style={faceStyle(Frames, layout.FRAME_FACES, layout.DOUBLE_AT)} onClick={double}>
          {t('backgammon.double')}
        </button>
        <button type="button" disabled={!canGiveUp} className={`${zoneStyles.face} ${styles.frame}`} style={faceStyle(Frames, layout.FRAME_FACES, layout.RESIGN_AT)} onClick={() => setAsksResign(true)}>
          {t('backgammon.resign')}
        </button>
        {canRoll && (
          <button type="button" autoFocus className={`${zoneStyles.face} ${styles.roll}`} style={faceStyle(RollArt, layout.ROLL_FACES, layout.ROLL_AT)} onClick={startRoll}>
            {t('backgammon.roll')}
          </button>
        )}
        {message !== null && (
          <Sprite sheet={StatusArt} from={[0, 0, 207, 51]} at={layout.STATUS_AT} role="status" className={styles.status}>
            {message}
          </Sprite>
        )}
        {isOver && match.result && <GameOver isMatch={showsMatch} isWon={match.result.winner === 0} points={match.result.points} onClose={goOn} />}
      </div>

      {asksResign && (
        <ResignDialog
          windowId={windowId}
          cube={match.cube}
          onChoose={(kind) => {
            setAsksResign(false);
            update(offerResign(match, kind));
          }}
          onClose={() => setAsksResign(false)}
        />
      )}
      {phase === 'double' && turn === 1 && <DoubleDialog windowId={windowId} points={match.cube * 2} onAnswer={(accepts) => { if (accepts) zone.play('accept'); settle(answerDouble(match, accepts)); }} />}
      {phase === 'resign' && turn === 1 && match.resigned && <AcceptResignDialog windowId={windowId} points={match.cube * match.resigned.kind} onAnswer={(accepts) => settle(answerResign(match, accepts))} />}
    </div>
  );
};

/** Backgammon sur Internet (`bckgzm.exe`). */
export const BackgammonMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('ZoneGames');
  const colors = [t('backgammon.color.brown'), t('backgammon.color.white')];
  return (
    <ZoneWindow windowId={windowId} game="backgammon" size={layout.SIZE} background={BoardArt} namesOf={(seat) => [colors[seat], colors[other(seat as Player)]]}>
      {(zone) => <BackgammonTable zone={zone} />}
    </ZoneWindow>
  );
};
