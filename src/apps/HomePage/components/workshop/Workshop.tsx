import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './workshop.module.scss';

import { formatDelay } from '../../engine/numbers';
import type { Effect } from '../../engine/game';
import { addName } from '../../names';
import { counterText, pageTitle } from '../../page';
import { useHomePageStore } from '../../store';
import { amount, gameText, linkOf } from '../../texts';
import { HonoursTab } from './HonoursTab';
import { Shop } from './Shop';
import { TipsTab } from './TipsTab';

const TABS = ['shop', 'tips', 'honours'] as const;

const effectName = ({ type, factor, add }: Effect): string =>
  gameText(`running.${type}`, { factor: Math.round(factor * 10) / 10, add: add ? addName(add) : '' });

/** Compteur, points et production : la seule partie qui bouge sans arrêt. */
const Figures: React.FC = () => {
  const visits = useHomePageStore(({ game }) => Math.floor(game.visits));
  const points = useHomePageStore(({ game }) => Math.floor(game.points));
  const rate = useHomePageStore(({ rates }) => rates.perSecond + rates.auto);
  const [owned, speed] = [amount(points), amount(rate, 1)];
  return (
    <>
      <div className={styles.counter} data-long={visits >= 1e12 || undefined} aria-label={gameText('workshop.counter')}>{counterText(visits)}</div>
      <p className={styles.figures}>
        <span><b data-points="">{owned}</b>{linkOf(owned)} {gameText('workshop.points', { count: Math.min(points, 2) })}</span>
        <span><b>{speed}</b>{linkOf(speed)} {gameText('workshop.rate')}</span>
      </p>
    </>
  );
};

/** Ce qui multiplie les visites en ce moment ; la ligne garde sa place quand il n'y a rien. */
const Running: React.FC = () => {
  const effects = useHomePageStore(({ game }) => game.effects);
  const boosts = useHomePageStore(({ world }) => Math.round(world.boosts * 100));
  const list = useHomePageStore((state) => state.boosts);
  const season = useHomePageStore((state) => state.season);
  // Le compte à rebours suit les pas du jeu.
  useHomePageStore(({ game }) => (game.effects.length > 0 ? Math.floor(Date.now() / 1000) : 0));
  const now = Date.now();
  return (
    <p className={styles.running}>
      {effects.filter(({ until }) => until > now).map((effect) => (
        <span key={`${effect.type}${effect.add ?? ''}`} data-effect={effect.type} title={effectName(effect)}>
          {effectName(effect)} <b>{formatDelay(effect.until - now)}</b>
        </span>
      ))}
      {boosts > 0 && (
        <span data-effect="boost" title={list.map(({ id, bonus }) => `${gameText(`boost.${id}.name`)} : ${gameText('workshop.running', { bonus: Math.round(bonus * 100) })}`).join('\n')}>
          Windows <b>{gameText('workshop.running', { bonus: boosts })}</b>
        </span>
      )}
      {season && <span data-effect="season">{gameText(`season.${season}`)} <b>{gameText('workshop.running', { bonus: 15 })}</b></span>}
    </p>
  );
};

const News: React.FC = () => {
  const news = useHomePageStore((state) => state.news);
  return (
    <div role="status" className={styles.news}>
      {news.map(({ id, text }) => <p key={id}>{text}</p>)}
    </div>
  );
};

/** « Actualiser » : chaque clic laisse s'envoler ce qu'il a rapporté. */
const RefreshButton: React.FC<{ onRefresh: () => void }> = ({ onRefresh }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const isAutomatic = useHomePageStore(({ rates }) => rates.auto > 0);

  useEffect(
    () =>
      useHomePageStore.subscribe(({ game, rates }, previous) => {
        const button = buttonRef.current;
        if (!button || game.clicks <= previous.game.clicks) return;
        const gain = document.createElement('i');
        gain.textContent = `+${amount(rates.perClick)}`;
        gain.ariaHidden = 'true';
        gain.style.left = `${(pointer.current?.x ?? button.offsetWidth / 2) + Math.random() * 16 - 8}px`;
        gain.style.top = `${pointer.current?.y ?? 14}px`;
        gain.addEventListener('animationend', () => gain.remove());
        button.append(gain);
      }),
    []
  );
  return (
    <button
      ref={buttonRef}
      type="button"
      className={`${styles.refresh} ${isAutomatic ? styles.automatic : ''}`}
      onClick={onRefresh}
      onPointerMove={(event) => {
        const { left, top } = event.currentTarget.getBoundingClientRect();
        pointer.current = { x: event.clientX - left, y: event.clientY - top };
      }}
      onPointerLeave={() => (pointer.current = null)}
      // Entrée maintenue ne compte qu'une fois.
      onKeyDown={(event) => event.repeat && event.preventDefault()}
    >
      <svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true">
        <path d="M2 1h14l6 6v18H2z" fill="#fff" stroke="#6b7fb0" />
        <path d="M16 1v6h6z" fill="#cfdcf5" stroke="#6b7fb0" />
        <path d="M7 14a5 5 0 0 1 8.5-3.5M17 14a5 5 0 0 1-8.5 3.5" fill="none" stroke="#1a9a2a" strokeWidth="2.6" />
        <path d="M17.5 7.5v5h-5zM6.5 20.5v-5h5z" fill="#1a9a2a" />
      </svg>
      {gameText('workshop.refresh')}
    </button>
  );
};

interface WorkshopProps {
  onRefresh: () => void;
  onNavigate: (url: string) => void;
  onRename: () => void;
  onRebuild: () => void;
  onErase: () => void;
}

/** « Mon atelier » : le cadre de gauche, où l'on fait la page. */
export const Workshop: React.FC<WorkshopProps> = ({ onRefresh, onNavigate, onRename, onRebuild, onErase }) => {
  useTranslation();
  const [tab, setTab] = useState<(typeof TABS)[number]>('shop');
  const title = useHomePageStore(({ game }) => pageTitle(game));
  const rebuilds = useHomePageStore(({ game }) => game.rebuilds);
  return (
    <aside className={styles.workshop} aria-label={gameText('workshop.title')}>
      <div className={styles.head}>
        <b>{gameText('workshop.host')}<i>2000</i></b>
        <span>{gameText('workshop.title')}</span>
        <button type="button" title={gameText('workshop.rename')} onClick={onRename}>{title}</button>
      </div>
      <RefreshButton onRefresh={onRefresh} />
      <Figures />
      <Running />
      <div role="tablist" className={styles.tabs}>
        {TABS.map((name) => (
          <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)}>
            {gameText(`workshop.${name}`)}
          </button>
        ))}
      </div>
      <div key={`${tab}${rebuilds}`} role="tabpanel" className={styles.panel}>
        {tab === 'shop' && <Shop onNavigate={onNavigate} onRebuild={onRebuild} />}
        {tab === 'tips' && <TipsTab onNavigate={onNavigate} />}
        {tab === 'honours' && <HonoursTab onErase={onErase} />}
      </div>
      <News />
    </aside>
  );
};
