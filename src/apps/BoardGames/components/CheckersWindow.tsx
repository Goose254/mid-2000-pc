import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './board.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { playSound } from '@/common/sound/playSound';
import CheckersIcon from '@/assets/program-icons/chkrzm.exe_14_IDI_ICON-6.png';
import { bestMove, Board, count, legalMoves, Move, play, Side, startBoard } from '../checkers';
import { LEVELS, squareName, THINK_MS } from '../board';
import { BoardGameWindow } from './BoardGameWindow';

interface State {
  board: Board;
  turn: Side;
  /** Prise multiple en cours. */
  chain?: number;
  last: number | null;
}

const START: State = { board: startBoard(), turn: 1, last: null };

const advance = ({ board, turn }: State, move: Move): State => {
  const next = play(board, move);
  return { board: next.board, chain: next.chain, turn: next.chain === undefined ? (-turn as Side) : turn, last: move.to };
};

const Crown = () => (
  <svg viewBox="0 0 20 16" aria-hidden="true">
    <path d="M2 14L1 4l5 4 4-7 4 7 5-4-1 10z" fill="#ffd83a" stroke="#6b4a00" strokeLinejoin="round" />
  </svg>
);

/** Dames : l'utilisateur a les rouges, en bas, et commence. */
export const CheckersMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('BoardGames');
  const { t: tCommon } = useTranslation();
  const [state, setState] = useState<State>(START);
  const [history, setHistory] = useState<State[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [level, setLevel] = useState<number>(LEVELS[1]);
  const [showsMoves, setShowsMoves] = useState(true);
  const { board, turn, chain, last } = state;
  const legal = legalMoves(board, turn, chain);
  const isOver = legal.length === 0;
  const origin = chain !== undefined && turn === 1 ? chain : selected;

  useEffect(() => {
    if (turn !== -1 || isOver) return;
    const timer = window.setTimeout(() => {
      const move = bestMove(board, -1, level + 1, chain);
      if (move) setState((current) => advance(current, move));
    }, THINK_MS);
    return () => window.clearTimeout(timer);
  }, [board, turn, chain, isOver, level]);

  const click = (square: number) => {
    if (turn !== 1 || isOver) return;
    const move = legal.find(({ from, to }) => from === origin && to === square);
    if (move) {
      if (chain === undefined) setHistory([...history, state]);
      setState(advance(state, move));
      setSelected(null);
    } else if (legal.some(({ from }) => from === square)) setSelected(square);
    else {
      setSelected(null);
      if (board[square] !== 0 || origin !== null) playSound('ding');
    }
  };

  const mustCapture = legal[0]?.captured !== undefined;
  const status = isOver ? t(turn === 1 ? 'lose' : 'win') : turn === -1 ? t('thinking') : t(chain !== undefined ? 'keepCapturing' : mustCapture ? 'mustCapture' : 'yourTurn');
  return (
    <BoardGameWindow
      windowId={windowId}
      name={tCommon('apps.checkers')}
      icon={CheckersIcon}
      theme="checkers"
      level={level}
      onLevel={setLevel}
      onNew={() => { setState(START); setHistory([]); setSelected(null); }}
      onUndo={history.length > 0 ? () => { setState(history[history.length - 1]); setHistory(history.slice(0, -1)); setSelected(null); } : undefined}
      options={[{ label: t('showMoves'), mark: showsMoves && 'check', onClick: () => setShowsMoves(!showsMoves) }]}
      status={status}
      score={t('checkersScore', { red: count(board, 1), white: count(board, -1) })}
      squares={board.map((piece, square) => {
        const isDark = (square + Math.floor(square / 8)) % 2 === 1;
        const isTarget = showsMoves && turn === 1 && legal.some(({ from, to }) => from === origin && to === square);
        return {
          label: `${squareName(square)}${piece ? `, ${t(piece > 0 ? 'red' : 'white')}${Math.abs(piece) === 2 ? `, ${t('king')}` : ''}` : ''}`,
          className: [isDark && styles.dark, square === origin && styles.selected, isTarget && styles.hint].filter(Boolean).join(' '),
          content: piece !== 0 && (
            <span className={`${styles.piece} ${piece > 0 ? styles.red : styles.white} ${square === last ? styles.last : ''}`}>{Math.abs(piece) === 2 && <Crown />}</span>
          ),
        };
      })}
      onSquare={click}
    />
  );
};
