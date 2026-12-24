import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './board.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { playSound } from '@/common/sound/playSound';
import { tried } from '@/common/tips/triedStore';
import ReversiIcon from '@/assets/icons/reversi.svg';
import { bestMove, Board, count, flips, legalSquares, play, Side, startBoard } from '../reversi';
import { LEVELS, squareName, THINK_MS } from '../board';
import { BoardGameWindow } from './BoardGameWindow';

interface State {
  board: Board;
  turn: Side;
  last: number | null;
  /** Un joueur sans coup possible vient de passer. */
  passed: Side | null;
}

const START: State = { board: startBoard(), turn: 1, last: null, passed: null };

/** Joue une case, puis rend la main à qui peut jouer. */
const advance = ({ board, turn }: State, square: number): State => {
  const next = play(board, square, turn);
  const other = -turn as Side;
  const canOther = legalSquares(next, other).length > 0;
  return { board: next, turn: canOther ? other : turn, last: square, passed: canOther ? null : other };
};

/** Reversi : l'utilisateur a les noirs et commence. */
export const ReversiMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('BoardGames');
  const { t: tCommon } = useTranslation();
  const [state, setState] = useState<State>(START);
  const [history, setHistory] = useState<State[]>([]);
  const [level, setLevel] = useState<number>(LEVELS[1]);
  const [showsMoves, setShowsMoves] = useState(true);
  const { board, turn, last, passed } = state;
  const legal = legalSquares(board, turn);
  const isOver = legal.length === 0;
  const [black, white] = [count(board, 1), count(board, -1)];

  useEffect(() => {
    if (turn !== -1 || isOver) return;
    const timer = window.setTimeout(() => {
      const move = bestMove(board, -1, level);
      if (move !== null) setState((current) => advance(current, move));
    }, THINK_MS);
    return () => window.clearTimeout(timer);
  }, [board, turn, isOver, level]);

  const click = (square: number) => {
    if (turn !== 1 || isOver) return;
    if (flips(board, square, 1).length === 0) {
      playSound('ding');
      return;
    }
    setHistory([...history, state]);
    setState(advance(state, square));
  };

  const result = black === white ? 'draw' : black > white ? 'win' : 'lose';
  const hasBeatenExpert = isOver && result === 'win' && level === LEVELS[2];
  useEffect(() => {
    if (hasBeatenExpert) tried('reversi-expert');
  }, [hasBeatenExpert]);

  return (
    <BoardGameWindow
      windowId={windowId}
      name={tCommon('apps.reversi')}
      icon={ReversiIcon}
      theme="reversi"
      level={level}
      onLevel={setLevel}
      onNew={() => { setState(START); setHistory([]); }}
      onUndo={history.length > 0 ? () => { setState(history[history.length - 1]); setHistory(history.slice(0, -1)); } : undefined}
      options={[{ label: t('showMoves'), mark: showsMoves && 'check', onClick: () => setShowsMoves(!showsMoves) }]}
      status={isOver ? t(result) : passed ? t(passed === 1 ? 'youPass' : 'computerPasses') : t(turn === 1 ? 'yourTurn' : 'thinking')}
      score={t('reversiScore', { black, white })}
      squares={board.map((piece, square) => ({
        label: `${squareName(square)}${piece ? `, ${t(piece === 1 ? 'black' : 'white')}` : ''}`,
        className: showsMoves && turn === 1 && legal.includes(square) ? styles.hint : '',
        content: piece !== 0 && <span className={`${styles.piece} ${piece === 1 ? styles.blackDisc : styles.whiteDisc} ${square === last ? styles.last : ''}`} />,
      }))}
      onSquare={click}
    />
  );
};
