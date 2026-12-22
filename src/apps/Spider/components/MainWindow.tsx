import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './spider.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { playSound } from '@/common/sound/playSound';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { CardTable, TableCard, TablePile } from '@/components/organisms/CardTable/CardTable';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import SpiderIcon from '@/assets/icons/spider.svg';
import { SPIDER_BACK } from '@/apps/Solitaire/cardArt';
import { canDeal, deal, dealRow, Hint, hints, isWon, move, runLength, SpiderGame, SuitCount } from '../game';
import { Fireworks } from './Fireworks';

const STORAGE_KEY = 'mid-2000-pc-spider-v1';
const TABLE_WIDTH = 830;
const MARGIN = 10;
const COLUMN_STEP = 82;
/** Dos rouge, comme dans le jeu d'origine. */
const HINT_MS = 450;

const isSuitCount = (value: unknown): value is SuitCount => value === 1 || value === 2 || value === 4;
const loadLevel = (): SuitCount => {
  const stored = readStored(STORAGE_KEY);
  return isSuitCount(stored) ? stored : 1;
};

type OpenDialog = 'about' | 'level' | 'emptyColumn' | 'won' | 'noHint';

export const SpiderMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Spider');
  const { t: tCommon } = useTranslation();
  const [level, setLevel] = useState<SuitCount>(loadLevel);
  const [game, setGame] = useState<SpiderGame>(() => deal(level));
  const [history, setHistory] = useState<SpiderGame[]>([]);
  const [dialog, setDialog] = useState<OpenDialog | null>('level');
  const [size, setSize] = useState({ width: TABLE_WIDTH, height: 480 });
  const [shownHint, setShownHint] = useState<{ hint: Hint; step: 'from' | 'to' } | null>(null);
  const hintIndex = useRef(0);
  const hasWon = isWon(game);

  useEffect(() => {
    if (!shownHint) return;
    const timer = window.setTimeout(() => setShownHint(shownHint.step === 'from' ? { ...shownHint, step: 'to' } : null), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [shownHint]);

  const start = (suits: SuitCount) => {
    setLevel(suits);
    writeStored(STORAGE_KEY, suits);
    setGame(deal(suits));
    setHistory([]);
    setDialog(null);
    hintIndex.current = 0;
  };

  const play = (next: SpiderGame | null) => {
    if (!next) return;
    // Une donne ou une suite retirée ne s'annulent pas.
    const isFinal = next.stock.length !== game.stock.length || next.completed.length !== game.completed.length;
    setHistory(isFinal ? [] : [...history, game]);
    setGame(next);
    hintIndex.current = 0;
    if (isWon(next)) setDialog('won');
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
  };

  useWindowKeys(windowId, { F2: () => start(level), F3: () => setDialog('level'), D: dealNext, M: showHint, 'Ctrl+Z': undo }, dialog === null);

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
              { label: t('menu.new'), info: 'F2', onClick: () => start(level) },
              null,
              { label: t('menu.undo'), info: 'Ctrl+Z', disabled: history.length === 0, onClick: undo },
              { label: t('menu.deal'), info: 'D', disabled: game.stock.length === 0, onClick: dealNext },
              { label: t('menu.hint'), info: 'M', disabled: hasWon, onClick: showHint },
              null,
              { label: t('menu.level'), info: 'F3', onClick: () => setDialog('level') },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          { label: t('menu.dealBar'), items: [{ label: t('menu.deal'), info: 'D', disabled: game.stock.length === 0, onClick: dealNext }] },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <CardTable
        cards={cards}
        piles={piles}
        width={TABLE_WIDTH}
        back={SPIDER_BACK}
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

      {dialog === 'level' && <LevelDialog windowId={windowId} level={level} onSubmit={start} onClose={() => setDialog(null)} />}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program="Spider Solitaire" icon={SpiderIcon} onClose={() => setDialog(null)} />
      )}
      {dialog === 'emptyColumn' && (
        <MessageBox windowId={windowId} title="Spider Solitaire" icon="warning" message={t('emptyColumn')} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setDialog(null)} />
      )}
      {dialog === 'won' && (
        <MessageBox
          windowId={windowId}
          title="Spider Solitaire"
          icon="info"
          message={t('won')}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => start(level)}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
};

/** « Difficulté » : une, deux ou quatre couleurs. */
const LevelDialog: React.FC<{ windowId: string; level: SuitCount; onSubmit: (level: SuitCount) => void; onClose: () => void }> = ({ windowId, level, onSubmit, onClose }) => {
  const { t } = useTranslation('Spider');
  const [draft, setDraft] = useState(level);
  return (
    <FormDialog windowId={windowId} title={t('level.title')} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <fieldset className={styles.levels}>
        <legend>{t('level.question')}</legend>
        {([1, 2, 4] as const).map((suits) => (
          <Radio key={suits} name="level" label={t(`level.${suits}`)} checked={draft === suits} onChange={() => setDraft(suits)} />
        ))}
      </fieldset>
    </FormDialog>
  );
};
