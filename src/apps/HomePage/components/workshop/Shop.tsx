import React, { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import styles from './workshop.module.scss';

import { SHAREWARE, SharewareId, sharewareName } from '@/apps/Shareware/catalog';
import { ProgramIcon } from '@/apps/Shareware/ProgramIcon';
import { grantLicence, useLicence } from '@/apps/Shareware/licences';
import { playSound } from '@/common/sound/playSound';
import { tried } from '@/common/tips/triedStore';
import { AddId, ADDS, UPGRADE_BY_ID, Upgrade } from '../../engine/catalog';
import { addPrice, affordable, buyAdd, buyUpgrade, countOf, Game, openUpgrades, upgradePrice, visitsForXp, xpOf, xpToGain, XP_UNIT } from '../../engine/game';
import { addName, upgradeName, upgradeNote } from '../../names';
import { change, useHomePageStore } from '../../store';
import { gameText, quantity } from '../../texts';
import { AddIcon, UpgradeIcon } from './icons';

/** Améliorations montrées sans tout déplier. */
const SHORT_LIST = 4;
const AMOUNTS = [1, 10, 100, 'max'] as const;
type Amount = (typeof AMOUNTS)[number];

/** Un article se dévoile au quart de son prix. */
const isRevealed = (price: number, visits: number): boolean => visits >= price / 4;

interface RowProps {
  icon: React.ReactNode;
  name: string;
  price: React.ReactNode;
  /** Exemplaires déjà là. */
  count?: number;
  note?: string;
  isOpen: boolean;
  onClick: () => void;
}

/** Un article : grisé tant qu'il manque des points, mais son info-bulle reste lisible. */
const Row: React.FC<RowProps> = ({ icon, name, price, count = 0, note, isOpen, onClick }) => (
  <button type="button" className={styles.row} aria-disabled={!isOpen} title={note} onClick={() => isOpen && onClick()}>
    {icon}
    <span>{name}</span>
    {count > 0 && <em key={count}>{count}</em>}
    <small>{price}</small>
  </button>
);

const priceText = (price: number): string => gameText('workshop.price', { price: quantity(price) });
const buy = (update: Parameters<typeof change>[0]): void => {
  if (!change(update)) return;
  playSound('navigate');
  tried('page-perso-ouvrir');
};

const UpgradeRow: React.FC<{ upgrade: Upgrade }> = ({ upgrade }) => {
  const price = useHomePageStore(({ game }) => upgradePrice(game, upgrade));
  const isOpen = useHomePageStore(({ game }) => game.points >= price);
  return (
    <Row
      icon={<UpgradeIcon upgrade={upgrade} />}
      name={upgradeName(upgrade)}
      note={upgradeNote(upgrade)}
      price={priceText(price)}
      isOpen={isOpen}
      onClick={() => buy((game, world) => buyUpgrade(game, world, upgrade.id))}
    />
  );
};

const Upgrades: React.FC = () => {
  const open = useHomePageStore(useShallow(({ game, world }) => openUpgrades(game, world).map(({ id }) => id)));
  const [showsAll, setShowsAll] = useState(false);
  if (open.length === 0) return null;
  const hidden = open.length - SHORT_LIST;
  return (
    <section>
      <h3>{gameText('workshop.upgrades')}</h3>
      {open.slice(0, showsAll ? undefined : SHORT_LIST).map((id) => <UpgradeRow key={id} upgrade={UPGRADE_BY_ID.get(id)!} />)}
      {hidden > 0 && (
        <button type="button" className={styles.more} onClick={() => setShowsAll(!showsAll)}>
          {gameText(showsAll ? 'workshop.less' : 'workshop.more', { count: hidden })}
        </button>
      )}
    </section>
  );
};

const countFor = (game: Game, id: AddId, chosen: Amount): number => (chosen === 'max' ? Math.max(1, affordable(game, id)) : chosen);

const AddRow: React.FC<{ id: AddId; rate: number; chosen: Amount }> = ({ id, rate, chosen }) => {
  const count = useHomePageStore(({ game }) => countOf(game, id));
  const wanted = useHomePageStore(({ game }) => countFor(game, id, chosen));
  const price = useHomePageStore(({ game }) => addPrice(game, id, wanted));
  const isOpen = useHomePageStore(({ game }) => game.points >= price);
  const { rates } = useHomePageStore.getState();
  const each = count > 0 ? rates.adds[id] / count : rate;
  const note = gameText(count > 0 ? 'workshop.addNote' : 'workshop.addNoteNone', {
    note: gameText(`add.${id}.note`),
    rate: quantity(each, 1),
    share: rates.perSecond > 0 ? Math.round((100 * rates.adds[id]) / rates.perSecond) : 0,
  });
  return (
    <Row
      icon={<AddIcon id={id} />}
      name={addName(id)}
      count={count}
      note={note}
      price={wanted > 1 ? `× ${wanted} : ${priceText(price)}` : priceText(price)}
      isOpen={isOpen}
      onClick={() => buy((game) => buyAdd(game, id, countFor(game, id, chosen)))}
    />
  );
};

const Adds: React.FC = () => {
  const [chosen, setChosen] = useState<Amount>(1);
  const shown = useHomePageStore(({ game }) => ADDS.filter(({ id, price }, index) => index === 0 || countOf(game, id) > 0 || isRevealed(price, game.visits)).length);
  const hasBought = useHomePageStore(({ game }) => Object.values(game.adds).some((count) => count >= 5));
  const next = ADDS[shown];
  return (
    <section>
      <h3>
        {gameText('workshop.adds')}
        {hasBought && (
          <span role="group" aria-label={gameText('workshop.amount')}>
            {AMOUNTS.map((value) => (
              <button key={value} type="button" aria-pressed={value === chosen} onClick={() => setChosen(value)}>
                {value === 'max' ? gameText('workshop.max') : value}
              </button>
            ))}
          </span>
        )}
      </h3>
      {ADDS.slice(0, shown).map(({ id, rate }) => <AddRow key={id} id={id} rate={rate} chosen={chosen} />)}
      {next && <Mystery price={next.price} />}
    </section>
  );
};

/** Le suivant ne dit que son prix. */
const Mystery: React.FC<{ price: number }> = ({ price }) => (
  <Row icon={<b className={styles.unknown}>?</b>} name="???" note={gameText('workshop.next')} price={priceText(price)} isOpen={false} onClick={() => undefined} />
);

const ProgramRow: React.FC<{ id: SharewareId; price: number; onNavigate: (url: string) => void }> = ({ id, price, onNavigate }) => {
  const isOwned = useLicence(id);
  const canBuy = useHomePageStore(({ game }) => game.points >= price);
  const buyLicence = () =>
    buy((game) => {
      if (game.points < price) return null;
      grantLicence(id);
      return { ...game, points: game.points - price };
    });
  return (
    <Row
      icon={<ProgramIcon id={id} />}
      name={sharewareName(id)}
      note={gameText(isOwned ? 'workshop.getNote' : 'workshop.licenceNote')}
      price={isOwned ? <b className={styles.owned}>{gameText('workshop.get')}</b> : priceText(price)}
      isOpen={isOwned || canBuy}
      onClick={() => (isOwned ? onNavigate(`http://www.essayez-moi.pc/${id}`) : buyLicence())}
    />
  );
};

const Programs: React.FC<{ onNavigate: (url: string) => void }> = ({ onNavigate }) => {
  const shown = useHomePageStore(({ game }) => SHAREWARE.filter(({ price }, index) => index === 0 || isRevealed(price, game.allTime)).length);
  const next = SHAREWARE[shown];
  return (
    <section>
      <h3>{gameText('workshop.programs')}</h3>
      {SHAREWARE.slice(0, shown).map(({ id, price }) => <ProgramRow key={id} id={id} price={price} onNavigate={onNavigate} />)}
      {next && <Mystery price={next.price} />}
    </section>
  );
};

/** Refaire le site : annoncé d'avance, proposé dès le premier point d'expérience. */
const Rebuild: React.FC<{ onRebuild: () => void }> = ({ onRebuild }) => {
  const isKnown = useHomePageStore(({ game }) => game.rebuilds > 0 || game.allTime >= XP_UNIT / 20);
  const gain = useHomePageStore(({ game }) => xpToGain(game));
  const hasRebuilt = useHomePageStore(({ game }) => game.rebuilds > 0);
  const visits = useHomePageStore(({ game }) => quantity(visitsForXp(xpOf(game.allTime) + 1) - game.allTime));
  if (!isKnown) return null;
  const text = gain > 0 ? gameText('rebuild.gain', { count: gain }) : gameText(hasRebuilt ? 'rebuild.next' : 'rebuild.locked', { visits });
  return (
    <section>
      <h3>{gameText('rebuild.title')}</h3>
      <p>{text}</p>
      {(gain > 0 || hasRebuilt) && <button type="button" className={styles.action} onClick={onRebuild}>{gameText('rebuild.button')}</button>}
    </section>
  );
};

export const Shop: React.FC<{ onNavigate: (url: string) => void; onRebuild: () => void }> = ({ onNavigate, onRebuild }) => (
  <>
    <Upgrades />
    <Adds />
    <Programs onNavigate={onNavigate} />
    <Rebuild onRebuild={onRebuild} />
  </>
);
