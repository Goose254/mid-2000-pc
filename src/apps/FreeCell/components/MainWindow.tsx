import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './freecell.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { CardTable, TableCard, TablePile } from '@/components/organisms/CardTable/CardTable';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { helpItems } from '@/apps/HelpCenter/helpItems';
import FreeCellIcon from '@/assets/icons/freecell.svg';
import KingLeft from '@/assets/games/king-left.png';
import KingRight from '@/assets/games/king-right.png';
import KingSmile from '@/assets/games/king-smile.png';
import { cardsLeft, dealNumber, FreeCellGame, isStuck, isWon, LAST_GAME, movable, move, runLength, sendHome, shortage, Spot } from '../game';

const STORAGE_KEY = 'mid-2000-pc-freecell-v1';
const OPTIONS_KEY = 'mid-2000-pc-freecell-options-v1';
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

interface Options {
  /** Dit pourquoi un déplacement est refusé. */
  warns: boolean;
  isQuick: boolean;
  /** Double-clic : la carte part dans une cellule libre. */
  parks: boolean;
}
const DEFAULT_OPTIONS: Options = { warns: true, isQuick: false, parks: true };

const parseSpot = (pile: string): Spot => {
  const [kind, index] = pile.split('-');
  return { kind: kind as Spot['kind'], index: Number(index) };
};
const randomNumber = () => 1 + Math.floor(Math.random() * 32_000);

type OpenDialog = 'about' | 'select' | 'statistics' | 'clear' | 'options' | 'won' | 'stuck' | 'resign' | { refusal: string } | { from: Spot; to: Spot; count: number };

export const FreeCellMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('FreeCell');
  const { t: tCommon } = useTranslation();
  const [game, setGame] = useState<FreeCellGame>(() => dealNumber(randomNumber()));
  const [previous, setPrevious] = useState<FreeCellGame | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [looksLeft, setLooksLeft] = useState(true);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [number, setNumber] = useState('');
  const [height, setHeight] = useState(360);
  const [statistics, setStatistics] = useState<Statistics>(() => ({ ...NO_STATISTICS, ...(readStored(STORAGE_KEY) as Partial<Statistics> | null) }));
  const [session, setSession] = useState({ won: 0, lost: 0 });
  const [options, setOptions] = useState<Options>(() => ({ ...DEFAULT_OPTIONS, ...(readStored(OPTIONS_KEY) as Partial<Options> | null) }));
  /** Case cochée dans « Partie terminée » : choisir la suivante, ou refaire la même. */
  const [isChecked, setIsChecked] = useState(false);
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
    setSession(({ won, lost }) => ({ won: won + Number(hasWon), lost: lost + Number(!hasWon) }));
    setStatistics(next);
    writeStored(STORAGE_KEY, next);
  };

  const start = (gameNumber: number) => {
    setGame(dealNumber(gameNumber));
    if (gameNumber === 11982) tried('freecell-partie-11982');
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
      setIsChecked(false);
      setDialog('won');
    } else if (isStuck(settled)) {
      setIsChecked(false);
      setDialog('stuck');
    } else setDialog(null);
  };

  const tryMove = (fromPile: string, toPile: string, count?: number) => {
    const [from, to] = [parseSpot(fromPile), parseSpot(toPile)];
    if (to.kind !== 'cell') setLooksLeft(to.kind !== 'home');
    const most = movable(game, from, to);
    if (most === 0 && fromPile !== toPile) {
      setSelected(null);
      const lack = shortage(game, from, to);
      if (options.warns) setDialog({ refusal: lack ? t('tooMany', lack) : t('illegal') });
      return;
    }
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
    if (options.parks && parseSpot(pile).kind === 'column' && free >= 0) tryMove(pile, `cell-${free}`);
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
    { F2: () => askStart(randomNumber()), F3: openSelect, F4: () => setDialog('statistics'), F5: () => setDialog('options'), F10: undo, 'Ctrl+Z': undo, Escape: () => setSelected(null) },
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
  const isNumberValid = Number.isInteger(chosen) && chosen >= 1 && chosen <= LAST_GAME;
  const submitNumber = () => {
    if (!isNumberValid) return;
    setDialog(null);
    askStart(chosen);
  };
  const playAgain = () => {
    if (dialog === 'stuck') record(false);
    if (dialog === 'won' && isChecked) {
      setPrevious(null);
      openSelect();
    } else start(dialog === 'stuck' && isChecked ? game.number : randomNumber());
  };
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
                { label: t('menu.options'), info: 'F5', onClick: () => setDialog('options') },
                null,
                { label: t('menu.undo'), info: 'F10', disabled: !previous || isOver, onClick: undo },
                null,
                { label: t('menu.exit'), onClick: exit },
              ],
            },
            { label: tCommon('helpMenu'), items: [...helpItems(tCommon, 'games'), { label: t('menu.about'), onClick: () => setDialog('about') }] },
          ]}
        />
        <span className={styles.count}>{t('left', { cards: cardsLeft(game) })}</span>
      </div>

      <CardTable
        key={game.number}
        isAnimated={!options.isQuick}
        cards={cards}
        piles={piles}
        width={TABLE_WIDTH}
        onResize={(size) => setHeight(size.height)}
        onMove={(from, count, to) => tryMove(from, to, parseSpot(to).kind === 'column' && game.columns[parseSpot(to).index].length > 0 ? undefined : count)}
        onPileClick={click}
        onPileDoubleClick={park}
      >
        {isOver ? <img src={KingSmile} alt="" className={styles.smile} /> : <img src={looksLeft ? KingLeft : KingRight} alt="" className={styles.king} />}
      </CardTable>

      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program="FreeCell" icon={FreeCellIcon} credit={t('credit')} onClose={() => setDialog(null)} />
      )}
      {dialog === 'select' && (
        <Dialog hasHelp windowId={windowId} title={t('select.title')} onClose={() => setDialog(null)} onEnter={submitNumber}>
          <DialogPage size={[180, 122]}>
            <At box={[0, 11, 180]} className={styles.centered}>{t('select.label')}</At>
            <At box={[0, 28, 180]} className={styles.centered}>{t('select.range', { last: LAST_GAME.toLocaleString(i18n.language) })}</At>
            <At box={[60, 52, 60, 20]}>
              <Input value={number} autoFocus inputMode="numeric" aria-label={t('select.title')} onFocus={(event) => event.target.select()} onChange={(event) => setNumber(event.target.value.replace(/\D/g, ''))} />
            </At>
            <At box={[53, 88, 75, 23]}><Button disabled={!isNumberValid} onClick={submitNumber}>{tCommon('dialog.ok')}</Button></At>
          </DialogPage>
        </Dialog>
      )}
      {dialog === 'options' && (
        <OptionsDialog
          windowId={windowId}
          options={options}
          onSubmit={(next) => { setOptions(next); writeStored(OPTIONS_KEY, next); }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'statistics' && (
        <Dialog hasHelp windowId={windowId} title={t('statistics.title')} onClose={() => setDialog(null)} onEnter={() => setDialog(null)}>
          <DialogPage size={[225, 219]}>
            {([['session', session, 16], ['total', statistics, 68]] as const).map(([key, { won, lost }, top]) => (
              <At key={key} box={[16, top, 190, 49]}>
                <Figures title={t(`statistics.${key}`)} value={t('statistics.percent', { percent: won + lost ? Math.round((won / (won + lost)) * 100) : 0 })} rows={[[t('statistics.won'), won], [t('statistics.lost'), lost]]} />
              </At>
            ))}
            <At box={[16, 120, 190, 65]}>
              <Figures
                title={t('statistics.streaks')}
                rows={[
                  [t('statistics.wins'), statistics.bestWins],
                  [t('statistics.losses'), statistics.bestLosses],
                  [t('statistics.current'), statistics.streak === 0 ? 0 : t(statistics.streak > 0 ? 'statistics.streakWon' : 'statistics.streakLost', { count: Math.abs(statistics.streak) })],
                ]}
              />
            </At>
            <At box={[30, 187, 75, 23]}><Button autoFocus onClick={() => setDialog(null)}>{tCommon('dialog.ok')}</Button></At>
            <At box={[120, 187, 75, 23]}><Button onClick={() => setDialog('clear')}>{t('statistics.clear')}</Button></At>
          </DialogPage>
        </Dialog>
      )}
      {dialog === 'clear' && (
        <MessageBox
          windowId={windowId}
          title="FreeCell"
          icon="question"
          message={t('statistics.confirmClear')}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => { setStatistics(NO_STATISTICS); setSession({ won: 0, lost: 0 }); writeStored(STORAGE_KEY, NO_STATISTICS); setDialog('statistics'); }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setDialog('statistics')}
        />
      )}
      {dialog !== null && typeof dialog === 'object' && 'refusal' in dialog && (
        <MessageBox windowId={windowId} title="FreeCell" icon="info" message={dialog.refusal} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setDialog(null)} />
      )}
      {dialog !== null && typeof dialog === 'object' && 'from' in dialog && (
        <Dialog windowId={windowId} title={t('column.title')} onClose={() => setDialog(null)}>
          <DialogPage size={[302, 130]}>
            <At box={[76, 24, 150, 23]}><Button autoFocus onClick={() => play(move(game, dialog.from, dialog.to, dialog.count))}>{t('column.all')}</Button></At>
            <At box={[76, 57, 150, 23]}><Button onClick={() => play(move(game, dialog.from, dialog.to, 1))}>{t('column.one')}</Button></At>
            <At box={[114, 93, 75, 23]}><Button onClick={() => { setSelected(null); setDialog(null); }}>{tCommon('dialog.cancel')}</Button></At>
          </DialogPage>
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
        <Dialog hasHelp windowId={windowId} title={t(`${dialog}.title`)} onClose={() => setDialog(null)} onEnter={playAgain}>
          <DialogPage size={[202, 146]}>
            <At box={[22, 10, 172, 70]}>{t(`${dialog}.message`)}</At>
            <At box={[22, 88, 150, 16]}>
              <Checkbox label={t(dialog === 'won' ? 'won.select' : 'stuck.same')} checked={isChecked} onChange={(event) => setIsChecked(event.target.checked)} />
            </At>
            <At box={[14, 114, 75, 23]}><Button autoFocus onClick={playAgain}>{tCommon('dialog.yes')}</Button></At>
            <At box={[112, 114, 75, 23]}><Button onClick={() => { if (dialog === 'stuck') { record(false); setPrevious(null); } setDialog(null); }}>{tCommon('dialog.no')}</Button></At>
          </DialogPage>
        </Dialog>
      )}
    </div>
  );
};

/** Un paragraphe des statistiques : titre, chiffre à droite, puis ses lignes. */
const Figures: React.FC<{ title: string; value?: string; rows: [label: string, value: React.ReactNode][] }> = ({ title, value, rows }) => (
  <table className={styles.stats}>
    <tbody>
      <tr><td colSpan={2}>{title}</td><td>{value}</td></tr>
      {rows.map(([label, figure]) => <tr key={label}><td /><td>{label}</td><td>{figure}</td></tr>)}
    </tbody>
  </table>
);

/** « Options de FreeCell ». */
const OptionsDialog: React.FC<{ windowId: string; options: Options; onSubmit: (options: Options) => void; onClose: () => void }> = ({ windowId, options, onSubmit, onClose }) => {
  const { t } = useTranslation('FreeCell', { keyPrefix: 'options' });
  const [draft, setDraft] = useState(options);
  return (
    <PageDialog windowId={windowId} title={t('title')} size={[374, 102]} ok={[282, 15]} cancel={[282, 42]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      {(['warns', 'isQuick', 'parks'] as const).map((key, index) => (
        <At key={key} box={[9, 15 + index * 27, 270, 16]}>
          <Checkbox label={t(key)} checked={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })} />
        </At>
      ))}
    </PageDialog>
  );
};
