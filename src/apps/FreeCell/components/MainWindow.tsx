import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './freecell.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { CardTable, TableCard, TablePile } from '@/components/organisms/CardTable/CardTable';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import FreeCellIcon from '@/assets/icons/freecell.svg';
import KingLeft from '@/assets/games/king-left.png';
import KingRight from '@/assets/games/king-right.png';
import { cardsLeft, dealNumber, FreeCellGame, isStuck, isWon, LAST_GAME, movable, move, runLength, sendHome, Spot } from '../game';

const STORAGE_KEY = 'mid-2000-pc-freecell-v1';
const TABLE_WIDTH = 632;
const COLUMNS_TOP = 108;

interface Statistics {
  won: number;
  lost: number;
  /** Série en cours : positive pour des victoires, négative pour des défaites. */
  streak: number;
  bestWins: number;
  bestLosses: number;
}
const NO_STATISTICS: Statistics = { won: 0, lost: 0, streak: 0, bestWins: 0, bestLosses: 0 };

const parseSpot = (pile: string): Spot => {
  const [kind, index] = pile.split('-');
  return { kind: kind as Spot['kind'], index: Number(index) };
};
const randomNumber = () => 1 + Math.floor(Math.random() * 32_000);

type OpenDialog = 'about' | 'select' | 'statistics' | 'won' | 'stuck' | 'resign' | { from: Spot; to: Spot; count: number };

export const FreeCellMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('FreeCell');
  const { t: tCommon } = useTranslation();
  const [game, setGame] = useState<FreeCellGame>(() => dealNumber(randomNumber()));
  const [previous, setPrevious] = useState<FreeCellGame | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [looksLeft, setLooksLeft] = useState(true);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [number, setNumber] = useState('');
  const [height, setHeight] = useState(360);
  const [statistics, setStatistics] = useState<Statistics>(() => ({ ...NO_STATISTICS, ...(readStored(STORAGE_KEY) as Partial<Statistics> | null) }));
  /** Partie à lancer une fois l'abandon confirmé. */
  const pending = useRef<number>(0);
  const isOver = isWon(game);
  const hasPlayed = previous !== null && !isOver;

  const record = (hasWon: boolean) => {
    const streak = hasWon ? Math.max(0, statistics.streak) + 1 : Math.min(0, statistics.streak) - 1;
    const next: Statistics = {
      won: statistics.won + Number(hasWon),
      lost: statistics.lost + Number(!hasWon),
      streak,
      bestWins: Math.max(statistics.bestWins, streak),
      bestLosses: Math.max(statistics.bestLosses, -streak),
    };
    setStatistics(next);
    writeStored(STORAGE_KEY, next);
  };

  const start = (gameNumber: number) => {
    setGame(dealNumber(gameNumber));
    setPrevious(null);
    setSelected(null);
    setDialog(null);
    useWindowsStore.getState().updateWindow(windowId, { title: t('title', { number: gameNumber }) });
  };
  const askStart = (gameNumber: number) => {
    pending.current = gameNumber;
    if (hasPlayed) setDialog('resign');
    else start(gameNumber);
  };

  const play = (next: FreeCellGame | null) => {
    setSelected(null);
    if (!next) return;
    const settled = sendHome(next);
    setPrevious(game);
    setGame(settled);
    if (isWon(settled)) {
      record(true);
      setDialog('won');
    } else if (isStuck(settled)) setDialog('stuck');
    else setDialog(null);
  };

  const tryMove = (fromPile: string, toPile: string, count?: number) => {
    const [from, to] = [parseSpot(fromPile), parseSpot(toPile)];
    if (to.kind !== 'cell') setLooksLeft(to.kind !== 'home');
    const most = movable(game, from, to);
    // Vers une colonne vide, Windows demande s'il faut déplacer toute la suite.
    if (count === undefined && to.kind === 'column' && game.columns[to.index].length === 0 && most > 1) setDialog({ from, to, count: most });
    else play(move(game, from, to, count === undefined ? most : Math.min(count, most)));
  };

  const click = (pile: string) => {
    if (isOver) return;
    const spot = parseSpot(pile);
    const isEmpty = spot.kind === 'cell' ? game.cells[spot.index] === null : spot.kind === 'column' && game.columns[spot.index].length === 0;
    if (selected === pile) setSelected(null);
    else if (selected) tryMove(selected, pile);
    else if (spot.kind !== 'home' && !isEmpty) setSelected(pile);
  };

  /** Double-clic : la carte part dans la première cellule libre. */
  const park = (pile: string) => {
    const free = game.cells.indexOf(null);
    if (parseSpot(pile).kind === 'column' && free >= 0) tryMove(pile, `cell-${free}`);
  };

  const undo = () => {
    if (!previous || isOver) return;
    setGame(previous);
    setPrevious(null);
    setSelected(null);
  };

  const openSelect = () => {
    setNumber(String(randomNumber()));
    setDialog('select');
  };
  useWindowKeys(
    windowId,
    { F2: () => askStart(randomNumber()), F3: openSelect, F4: () => setDialog('statistics'), F10: undo, 'Ctrl+Z': undo, Escape: () => setSelected(null) },
    dialog === null
  );

  // --- Tapis ------------------------------------------------------------------

  const cards: TableCard[] = [];
  const piles: TablePile[] = [
    ...game.cells.map((_, index) => ({ id: `cell-${index}`, x: index * 71, y: 0, hasOutline: true })),
    ...game.homes.map((_, index) => ({ id: `home-${index}`, x: TABLE_WIDTH - (4 - index) * 71, y: 0, hasOutline: true })),
    ...game.columns.map((_, index) => ({ id: `column-${index}`, x: 7 + index * 78, y: COLUMNS_TOP, height: Math.max(96, height - COLUMNS_TOP) })),
  ];
  game.cells.forEach((card, index) => {
    if (card !== null) cards.push({ id: card, face: card, isUp: true, x: index * 71, y: 0, pile: `cell-${index}`, grab: 1, isSelected: selected === `cell-${index}` });
  });
  game.homes.forEach((top, suit) => {
    for (let rank = Math.max(0, top - 2); rank < top; rank++) {
      const card = suit * 13 + rank;
      cards.push({ id: card, face: card, isUp: true, x: TABLE_WIDTH - (4 - suit) * 71, y: 0, pile: `home-${suit}`, grab: 0 });
    }
  });
  game.columns.forEach((column, index) => {
    const step = Math.min(18, (height - COLUMNS_TOP - 96) / Math.max(1, column.length - 1));
    const run = runLength(column);
    column.forEach((card, order) => {
      const above = column.length - order;
      cards.push({
        id: card,
        face: card,
        isUp: true,
        x: 7 + index * 78,
        y: COLUMNS_TOP + order * step,
        pile: `column-${index}`,
        grab: above <= run ? above : 0,
        isSelected: selected === `column-${index}` && above === 1,
      });
    });
  });

  const chosen = Number(number);
  const total = statistics.won + statistics.lost;
  const exit = () => useWindowsStore.getState().requestCloseWindow(windowId);

  return (
    <div className={styles.freecell}>
      <div className={styles.bar}>
        <MenuBar
          menus={[
            {
              label: t('menu.game'),
              items: [
                { label: t('menu.new'), info: 'F2', onClick: () => askStart(randomNumber()) },
                { label: t('menu.select'), info: 'F3', onClick: openSelect },
                { label: t('menu.restart'), disabled: !previous && !isOver, onClick: () => askStart(game.number) },
                null,
                { label: t('menu.statistics'), info: 'F4', onClick: () => setDialog('statistics') },
                null,
                { label: t('menu.undo'), info: 'F10', disabled: !previous || isOver, onClick: undo },
                null,
                { label: t('menu.exit'), onClick: exit },
              ],
            },
            { label: tCommon('helpMenu'), items: [{ label: t('menu.about'), onClick: () => setDialog('about') }] },
          ]}
        />
        <span className={styles.count}>{t('left', { cards: cardsLeft(game) })}</span>
      </div>

      <CardTable
        cards={cards}
        piles={piles}
        width={TABLE_WIDTH}
        onResize={(size) => setHeight(size.height)}
        onMove={(from, count, to) => tryMove(from, to, parseSpot(to).kind === 'column' && game.columns[parseSpot(to).index].length > 0 ? undefined : count)}
        onPileClick={click}
        onPileDoubleClick={park}
      >
        <img src={looksLeft ? KingLeft : KingRight} alt="" className={styles.king} />
      </CardTable>

      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program="FreeCell" icon={FreeCellIcon} onClose={() => setDialog(null)} />
      )}
      {dialog === 'select' && (
        <FormDialog
          windowId={windowId}
          title={t('select.title')}
          isValid={Number.isInteger(chosen) && chosen >= 1 && chosen <= LAST_GAME}
          onSubmit={() => window.setTimeout(() => askStart(chosen))}
          onClose={() => setDialog(null)}
        >
          <label>{t('select.label', { last: LAST_GAME })}</label>
          <Input value={number} autoFocus inputMode="numeric" aria-label={t('select.title')} onFocus={(event) => event.target.select()} onChange={(event) => setNumber(event.target.value.replace(/\D/g, ''))} />
        </FormDialog>
      )}
      {dialog === 'statistics' && (
        <FormDialog
          windowId={windowId}
          title={t('statistics.title')}
          onSubmit={() => {}}
          onClose={() => setDialog(null)}
        >
          <table className={styles.stats} tabIndex={-1} data-autofocus="">
            <tbody>
              <tr><th colSpan={2}>{t('statistics.total', { percent: total ? Math.round((statistics.won / total) * 100) : 0 })}</th></tr>
              <tr><td>{t('statistics.won')}</td><td>{statistics.won}</td></tr>
              <tr><td>{t('statistics.lost')}</td><td>{statistics.lost}</td></tr>
              <tr><th colSpan={2}>{t('statistics.streaks')}</th></tr>
              <tr><td>{t('statistics.won')}</td><td>{statistics.bestWins}</td></tr>
              <tr><td>{t('statistics.lost')}</td><td>{statistics.bestLosses}</td></tr>
              <tr><td>{t('statistics.current')}</td><td>{Math.abs(statistics.streak)} {statistics.streak !== 0 && t(statistics.streak > 0 ? 'statistics.wins' : 'statistics.losses')}</td></tr>
            </tbody>
          </table>
          <Button onClick={() => { setStatistics(NO_STATISTICS); writeStored(STORAGE_KEY, NO_STATISTICS); }}>{t('statistics.clear')}</Button>
        </FormDialog>
      )}
      {dialog !== null && typeof dialog === 'object' && (
        <Dialog windowId={windowId} title={t('column.title')} onClose={() => setDialog(null)}>
          <div className={styles.choices}>
            <Button autoFocus onClick={() => play(move(game, dialog.from, dialog.to, dialog.count))}>{t('column.all')}</Button>
            <Button onClick={() => play(move(game, dialog.from, dialog.to, 1))}>{t('column.one')}</Button>
            <Button onClick={() => { setSelected(null); setDialog(null); }}>{tCommon('dialog.cancel')}</Button>
          </div>
        </Dialog>
      )}
      {dialog === 'resign' && (
        <MessageBox
          windowId={windowId}
          title="FreeCell"
          icon="question"
          message={t('resign')}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => { record(false); start(pending.current); }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setDialog(null)}
        />
      )}
      {(dialog === 'won' || dialog === 'stuck') && (
        <MessageBox
          windowId={windowId}
          title={t(dialog === 'won' ? 'won.title' : 'stuck.title')}
          icon={dialog === 'won' ? 'info' : 'question'}
          message={t(dialog === 'won' ? 'won.message' : 'stuck.message')}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => { if (dialog === 'stuck') record(false); start(randomNumber()); }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
};
