import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './spider.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { playFile, playSound, soundFile } from '@/common/sound/playSound';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { helpItems } from '@/apps/HelpCenter/helpItems';
import { Button } from '@/components/atoms/Button/Button';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { CardTable, TableCard, TablePile } from '@/components/organisms/CardTable/CardTable';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import SpiderIcon from '@/assets/icons/spider.svg';
import { SPIDER_BACK } from '@/apps/Solitaire/cardArt';
import { canDeal, deal, dealRow, Hint, hints, isWon, move, runLength, SpiderGame, SuitCount } from '../game';
import { loadGame, loadOptions, loadRecords, NO_RECORDS, recordGame, saveGame, saveOptions, saveRecords } from '../records';
import { Fireworks } from './Fireworks';
import { LevelDialog, OptionsDialog, StatisticsDialog } from './SpiderDialogs';

const STORAGE_KEY = 'mid-2000-pc-spider-v1';
const TABLE_WIDTH = 830;
const MARGIN = 10;
const COLUMN_STEP = 82;
const HINT_MS = 450;

const isSuitCount = (value: unknown): value is SuitCount => value === 1 || value === 2 || value === 4;
const loadLevel = (): SuitCount => {
  const stored = readStored(STORAGE_KEY);
  return isSuitCount(stored) ? stored : 1;
};

type OpenDialog = 'about' | 'level' | 'options' | 'statistics' | 'emptyColumn' | 'won' | Question;

/** Question à poser avant d'agir. */
interface Question {
  key: 'new' | 'restart' | 'save' | 'open' | 'exit' | 'reset';
  onYes: () => void;
  onNo?: () => void;
}

export const SpiderMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Spider');
  const { t: tCommon } = useTranslation();
  const [options, setOptions] = useState(loadOptions);
  const [records, setRecords] = useState(loadRecords);
  const [opened] = useState(() => (options.opensLast ? loadGame() : null));
  const [level, setLevel] = useState<SuitCount>(() => opened?.game.suits ?? loadLevel());
  const [game, setGame] = useState<SpiderGame>(() => opened?.game ?? deal(level));
  /** La partie telle que distribuée. */
  const [first, setFirst] = useState<SpiderGame>(() => opened?.first ?? game);
  const [history, setHistory] = useState<SpiderGame[]>([]);
  const [dialog, setDialog] = useState<OpenDialog | null>(opened ? null : 'level');
  const [size, setSize] = useState({ width: TABLE_WIDTH, height: 480 });
  const [shownHint, setShownHint] = useState<{ hint: Hint; step: 'from' | 'to' } | null>(null);
  const hintIndex = useRef(0);
  const hasWon = isWon(game);

  useEffect(() => {
    if (!shownHint) return;
    const timer = window.setTimeout(() => setShownHint(shownHint.step === 'from' ? { ...shownHint, step: 'to' } : null), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [shownHint]);

  const isPlaying = !hasWon && (game.moves > 0 || game.stock.length < first.stock.length);
  const sound = (name: string) => {
    const file = options.hasSound && soundFile(name);
    if (file) playFile(file);
  };
  const close = () => setDialog(null);
  const ask = (question: Question) => setDialog(question);
  const record = (hasWonIt: boolean, score: number) => {
    const next = { ...records, [game.suits]: recordGame(records[game.suits], hasWonIt, score) };
    setRecords(next);
    saveRecords(next);
  };

  const show = (next: SpiderGame, dealt: SpiderGame) => {
    setLevel(next.suits);
    setFirst(dealt);
    setGame(next);
    setHistory([]);
    close();
    hintIndex.current = 0;
  };
  const start = (suits: SuitCount) => {
    // Abandonnée en cours de route, une partie compte pour perdue.
    if (isPlaying) record(false, game.score);
    writeStored(STORAGE_KEY, suits);
    const next = deal(suits);
    sound('spider-deal');
    show(next, next);
  };
  const askStart = (suits: SuitCount) => (isPlaying ? ask({ key: 'new', onYes: () => start(suits) }) : start(suits));
  const askRestart = () => isPlaying && ask({ key: 'restart', onYes: () => show(first, first) });

  const save = () => {
    saveGame({ game, first });
    tried('spider-enregistrer-partie');
    close();
  };
  const askSave = () => {
    if (!isPlaying) return;
    if (options.confirmsSave && loadGame()) ask({ key: 'save', onYes: save });
    else save();
  };
  const askOpen = () => {
    const saved = loadGame();
    if (!saved) return;
    const open = () => show(saved.game, saved.first);
    if (options.confirmsOpen && isPlaying) ask({ key: 'open', onYes: open });
    else open();
  };

  // Quitter en pleine partie : elle s'enregistre d'elle-même, ou Windows le propose.
  const latest = useRef({ isPlaying, options, save });
  latest.current = { isPlaying, options, save };
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      beforeClose: (proceed) => {
        const { isPlaying, options, save } = latest.current;
        if (!isPlaying) return true;
        if (options.savesOnExit) {
          save();
          return true;
        }
        setDialog({ key: 'exit', onYes: () => { latest.current.save(); proceed(); }, onNo: proceed });
        return false;
      },
    });
  }, [windowId]);

  const play = (next: SpiderGame | null) => {
    if (!next) return;
    // Une donne ou une suite retirée ne s'annulent pas.
    const hasDealt = next.stock.length !== game.stock.length;
    const hasCompleted = next.completed.length !== game.completed.length;
    setHistory(hasDealt || hasCompleted ? [] : [...history, game]);
    setGame(next);
    hintIndex.current = 0;
    if (isWon(next)) {
      record(true, next.score);
      setDialog('won');
      sound('tada');
    } else sound(hasCompleted ? 'spider-run' : hasDealt ? 'spider-deal' : 'spider-move');
  };

  const dealNext = () => {
    if (canDeal(game)) play(dealRow(game));
    else if (game.stock.length > 0) setDialog('emptyColumn');
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setGame({ ...last, score: Math.max(0, game.score - 1), moves: game.moves + 1 });
    setHistory(history.slice(0, -1));
  };

  const showHint = () => {
    const found = hints(game);
    if (found.length === 0) {
      playSound('ding');
      return;
    }
    setShownHint({ hint: found[hintIndex.current++ % found.length], step: 'from' });
    tried('spider-indice');
  };

  useWindowKeys(
    windowId,
    {
      F2: () => askStart(level), F3: () => setDialog('level'), F4: () => setDialog('statistics'), F5: () => setDialog('options'),
      D: dealNext, A: showHint, M: showHint, 'Ctrl+Z': undo, 'Ctrl+S': askSave, 'Ctrl+O': askOpen,
    },
    dialog === null
  );

  const bottom = size.height - 96 - MARGIN;
  const cards: TableCard[] = [];
  const piles: TablePile[] = game.columns.map((_, index) => ({ id: String(index), x: MARGIN + index * COLUMN_STEP, y: MARGIN, height: bottom - 20, hasOutline: true }));

  game.columns.forEach((column, index) => {
    const run = runLength(column);
    // Une longue colonne se resserre pour rester au-dessus de la pioche.
    const natural = column.slice(0, -1).reduce((sum, card) => sum + (card.isUp ? 24 : 9), 0);
    const squeeze = Math.min(1, Math.max(0.2, (bottom - 96 - MARGIN - 8) / Math.max(1, natural)));
    let y = MARGIN;
    column.forEach((card, order) => {
      const above = column.length - order;
      const isHinted =
        shownHint !== null &&
        (shownHint.step === 'from' ? shownHint.hint.from === index && above <= shownHint.hint.count : shownHint.hint.to === index && above === 1);
      cards.push({ ...card, x: MARGIN + index * COLUMN_STEP, y, pile: String(index), grab: card.isUp && above <= run ? above : 0, isSelected: isHinted });
      y += (card.isUp ? 24 : 9) * squeeze;
    });
  });
  // Pioche : un dos par donne restante. Suites finies : leur roi.
  for (let row = 0; row < game.stock.length / 10; row++) {
    cards.push({ ...game.stock[row * 10], x: TABLE_WIDTH - MARGIN - 71 - row * 12, y: bottom, pile: 'stock', grab: 0 });
  }
  game.completed.forEach((suit, order) => cards.push({ id: 200 + order, face: suit * 13 + 12, isUp: true, x: MARGIN + order * 14, y: bottom, pile: 'done', grab: 0 }));

  return (
    <div className={styles.spider}>
      <MenuBar
        menus={[
          {
            label: t('menu.game'),
            items: [
              { label: t('menu.new'), info: 'F2', onClick: () => askStart(level) },
              { label: t('menu.restart'), disabled: !isPlaying, onClick: askRestart },
              null,
              { label: t('menu.undo'), info: 'Ctrl+Z', disabled: history.length === 0, onClick: undo },
              { label: t('menu.deal'), info: 'D', disabled: game.stock.length === 0, onClick: dealNext },
              { label: t('menu.hint'), info: 'A', disabled: hasWon, onClick: showHint },
              null,
              { label: t('menu.level'), info: 'F3', onClick: () => setDialog('level') },
              { label: t('menu.statistics'), info: 'F4', onClick: () => setDialog('statistics') },
              { label: t('menu.options'), info: 'F5', onClick: () => setDialog('options') },
              null,
              { label: t('menu.save'), info: 'Ctrl+S', disabled: !isPlaying, onClick: askSave },
              { label: t('menu.open'), info: 'Ctrl+O', disabled: loadGame() === null, onClick: askOpen },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          { label: t('menu.dealBar'), disabled: game.stock.length === 0, onClick: dealNext },
          { label: tCommon('helpMenu'), items: [helpItems(tCommon, 'games')[0], null, { label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <CardTable
        cards={cards}
        piles={piles}
        width={TABLE_WIDTH}
        back={SPIDER_BACK}
        isAnimated={options.isAnimated}
        onResize={setSize}
        onMove={(from, count, to) => play(move(game, Number(from), count, Number(to)))}
        onPileClick={(pile) => pile === 'stock' && dealNext()}
      >
        <button type="button" className={styles.score} style={{ left: (TABLE_WIDTH - 200) / 2, top: bottom }} title={t('hintTip')} onClick={showHint}>
          <span>{t('score', { score: game.score })}</span>
          <span>{t('moves', { moves: game.moves })}</span>
        </button>
        {hasWon && <Fireworks width={TABLE_WIDTH} height={Math.round(size.height)} />}
      </CardTable>

      {dialog === 'level' && <LevelDialog windowId={windowId} level={level} onSubmit={(suits) => window.setTimeout(() => askStart(suits))} onClose={close} />}
      {dialog === 'options' && <OptionsDialog windowId={windowId} options={options} onSubmit={(next) => { setOptions(next); saveOptions(next); }} onClose={close} />}
      {dialog === 'statistics' && (
        <StatisticsDialog
          windowId={windowId}
          records={records}
          level={level}
          onReset={() => ask({ key: 'reset', onYes: () => { setRecords(NO_RECORDS); saveRecords(NO_RECORDS); setDialog('statistics'); }, onNo: () => setDialog('statistics') })}
          onClose={close}
        />
      )}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program="Spider Solitaire" icon={SpiderIcon} onClose={() => setDialog(null)} />
      )}
      {dialog === 'emptyColumn' && (
        <MessageBox windowId={windowId} title="Spider Solitaire" icon="warning" message={t('emptyColumn')} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setDialog(null)} />
      )}
      {dialog === 'won' && (
        <Dialog hasHelp windowId={windowId} title={t('wonTitle')} onClose={close} onEnter={() => start(level)}>
          <DialogPage size={[249, 112]}>
            <At box={[10, 11, 228]}>{t('won')}</At>
            <At box={[10, 37, 228]}>{t('again')}</At>
            <At box={[38, 78, 75, 23]}><Button autoFocus onClick={() => start(level)}>{tCommon('dialog.yes')}</Button></At>
            <At box={[136, 78, 75, 23]}><Button onClick={close}>{tCommon('dialog.no')}</Button></At>
          </DialogPage>
        </Dialog>
      )}
      {dialog !== null && typeof dialog === 'object' && (
        <MessageBox
          windowId={windowId}
          title="Spider"
          icon="question"
          message={t(`confirm.${dialog.key}`)}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={dialog.onYes}
          denyLabel={dialog.key === 'exit' ? tCommon('dialog.no') : undefined}
          onDeny={dialog.onNo}
          cancelLabel={tCommon(dialog.key === 'exit' ? 'dialog.cancel' : 'dialog.no')}
          onCancel={dialog.key === 'exit' ? close : (dialog.onNo ?? close)}
        />
      )}
    </div>
  );
};
