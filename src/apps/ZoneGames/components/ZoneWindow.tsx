import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zone.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { playFile, soundFile } from '@/common/sound/playSound';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { getWorkArea } from '@/common/utils/workArea';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { ChatEvent, Phrase, reactTo, replyTo } from '../chat';
import { Level, LEVELS, useZoneSettings, ZoneGame } from '../zoneSettings';
import { useDelay } from '../useDelay';
import { openZoneSite } from '../zoneSite';
import { ChatEntry, ChatPanel, CHAT_HEIGHT } from './ChatPanel';
import { AboutZone, PlayAgain, Setup } from './ZoneDialogs';

export interface ZonePlayer {
  name: string;
  chats: boolean;
}

/** Ce que l'habillage offre au jeu posé dedans. */
export interface Zone {
  windowId: string;
  /** Force des adversaires de cette table : changer de niveau vaut pour la suivante. */
  level: Level;
  /** Place tirée au sort pour l'utilisateur. */
  seat: number;
  players: ZonePlayer[];
  /** Fenêtre réduite, ou question en cours : le jeu attend. */
  isPaused: boolean;
  isScoreOpen: boolean;
  openScore: (isOpen: boolean) => void;
  play: (sound: string) => void;
  /** Un adversaire réagit, peut-être. */
  react: (player: number, event: ChatEvent) => void;
  /** Un joueur s'en va ; `name` est celui de l'ordinateur qui le remplace. */
  replace: (player: number, name: string) => void;
  finish: () => void;
}

interface ZoneWindowProps {
  windowId: string;
  game: ZoneGame;
  size: readonly [width: number, height: number];
  /** Noms autour de la table, l'utilisateur d'abord, selon la place qu'il a tirée. */
  namesOf: (seat: number) => string[];
  hasScore?: boolean;
  /** Fond montré tant que personne n'est à table. */
  background: string;
  children: (zone: Zone, table: number) => React.ReactNode;
}

type Stage = 'intro' | 'searching' | 'playing' | 'again';
type Question = 'about' | 'leave' | 'level' | { proceed: () => void };

/** Fenêtre commune aux jeux sur Internet : menus, table, conversation, recherche d'adversaires et fin de partie. */
export const ZoneWindow: React.FC<ZoneWindowProps> = ({ windowId, game, size: [width, height], namesOf, hasScore, background, children }) => {
  const { t } = useTranslation('ZoneGames');
  const { t: tCommon } = useTranslation();
  const { settings, change } = useZoneSettings[game]();
  const [stage, setStage] = useState<Stage>(settings.showsIntro ? 'intro' : 'searching');
  const [table, setTable] = useState({ number: 0, seat: 0, level: settings.level, players: [] as ZonePlayer[] });
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [isChatOn, setChatOn] = useState(settings.chatsAtStart);
  const [question, setQuestion] = useState<Question | null>(null);
  const [isScoreOpen, openScore] = useState(false);
  const [scale, setScale] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const chatTimers = useRef<number[]>([]);
  const isMinimized = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isMinimized));
  const name = t(`game.${game}`);
  const isPair = game === 'backgammon';
  const { players } = table;

  // La fenêtre prend la taille du jeu et de la conversation, une fois, puis reste libre.
  const isSized = useRef(false);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (isSized.current) return;
    isSized.current = true;
    const { windows, setWindowSize } = useWindowsStore.getState();
    const current = windows.find((window) => window.id === windowId);
    if (!root || !current || current.isMaximized) return;
    const menu = root.firstElementChild?.clientHeight ?? 0;
    const area = getWorkArea();
    setWindowSize(windowId, {
      width: Math.min(area.width, current.size.width + width - root.clientWidth),
      height: Math.min(area.height, current.size.height + menu + height + CHAT_HEIGHT - root.clientHeight),
    });
  }, [windowId, width, height]);

  // Un écran plus étroit que la table la réduit.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(() => root.clientWidth > 0 && setScale(Math.min(1, root.clientWidth / width)));
    observer.observe(root);
    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      beforeClose: (proceed) => {
        if (stage !== 'playing') return true;
        setQuestion({ proceed });
        return false;
      },
    });
  }, [windowId, stage]);

  const forgetChat = () => {
    chatTimers.current.forEach((timer) => window.clearTimeout(timer));
    chatTimers.current = [];
  };
  useEffect(() => forgetChat, []);

  const add = useCallback((entry: Omit<ChatEntry, 'id'>) => setEntries((previous) => [...previous.slice(-200), { ...entry, id: (previous.at(-1)?.id ?? 0) + 1 }]), []);

  /** Un joueur écrit : il lui faut le temps d'ouvrir la liste. */
  const writeSoon = (player: number, phrase: Phrase | null) => {
    if (!phrase || !players[player]?.chats || !isChatOn) return;
    chatTimers.current.push(window.setTimeout(() => add({ who: players[player].name, text: t(`phrase.${phrase}`) }), 1200 + Math.random() * 2200));
  };

  // Quelqu'un salue la table.
  useDelay(table.number, stage === 'playing' ? 800 : null, () => writeSoon(1 + Math.floor(Math.random() * (players.length - 1)), reactTo('start')));

  const send = (phrase: Phrase) => {
    add({ who: players[0].name, text: t(`phrase.${phrase}`) });
    tried('zone-conversation');
    const readers = players.slice(1).flatMap((player, index) => (player.chats ? [index + 1] : []));
    if (readers.length === 0) add({ text: t(isPair ? 'chat.unseenOne' : 'chat.unseenMany') });
    else writeSoon(readers[Math.floor(Math.random() * readers.length)], replyTo(phrase));
  };

  const sit = (seat: number, others?: ZonePlayer[]) => {
    forgetChat();
    const names = namesOf(seat);
    const next = others ?? names.map((player, index) => ({ name: player, chats: index === 0 || Math.random() < 0.85 }));
    setTable({ number: table.number + 1, seat, level: settings.level, players: next });
    if (!others) {
      setEntries([]);
      setChatOn(settings.chatsAtStart);
      for (const player of next.slice(1)) add({ text: t(player.chats ? 'chat.ready' : 'chat.isOff', { name: player.name, language: t('chat.language') }) });
    }
    add({ text: t('chat.playingAs', { name: next[0].name }) });
    tried(isPair ? 'backgammon-zone' : 'atout-pique-zone');
    setStage('playing');
  };

  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const quit = () => useWindowsStore.getState().requestCloseWindow(windowId);
  const search = () => {
    setQuestion(null);
    openScore(false);
    setStage('searching');
  };

  const zone: Zone = {
    windowId,
    level: table.level,
    seat: table.seat,
    players,
    isPaused: isMinimized || question !== null,
    isScoreOpen,
    openScore,
    play: (sound) => {
      const file = settings.hasSound && soundFile(`zone-${sound}`);
      if (file) playFile(file);
    },
    react: (player, event) => writeSoon(player, reactTo(event)),
    replace: (player, substitute) => {
      add({ text: t('chat.replaced', { name: players[player].name }) });
      setTable({ ...table, players: players.map((other, index) => (index === player ? { name: substitute, chats: false } : other)) });
    },
    finish: () => setStage('again'),
  };

  const setLevel = (level: Level) => {
    if (level === settings.level) return;
    change({ level });
    if (stage === 'playing') setQuestion('level');
  };

  return (
    <div ref={rootRef} className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('menu.game'),
            items: [
              { label: t(isPair ? 'menu.findOne' : 'menu.findMany'), disabled: stage !== 'playing', onClick: () => setQuestion('leave') },
              ...(hasScore ? [{ label: t('menu.score'), disabled: stage !== 'playing', onClick: () => openScore(true) }] : []),
              null,
              { label: t('menu.level'), items: LEVELS.map((level) => ({ label: t(`level.${level}`), mark: settings.level === level && ('bullet' as const), onClick: () => setLevel(level) })) },
              { label: t('menu.chat'), mark: settings.chatsAtStart && 'check', onClick: () => change({ chatsAtStart: !settings.chatsAtStart }) },
              // Atout Pique n'a pas de sons, ni donc cette commande.
              ...(isPair ? [{ label: t('menu.sounds'), mark: settings.hasSound && ('check' as const), onClick: () => change({ hasSound: !settings.hasSound }) }] : []),
              null,
              { label: t('menu.exit'), onClick: quit },
            ],
          },
          {
            label: tCommon('helpMenu'),
            items: [
              { label: t('menu.topics', { name }), onClick: () => openHelp('games') },
              null,
              { label: t('menu.web', { name }), onClick: openZoneSite },
              null,
              { label: t('menu.about', { name }), onClick: () => setQuestion('about') },
            ],
          },
        ]}
      />
      <div className={styles.tableArea} style={{ height: height * scale }}>
        <div className={styles.table} style={{ width, height, backgroundImage: `url(${background})`, transform: scale < 1 ? `scale(${scale})` : undefined }}>
          {(stage === 'playing' || stage === 'again') && <React.Fragment key={table.number}>{children(zone, table.number)}</React.Fragment>}
        </div>
      </div>
      <ChatPanel game={game} entries={entries} players={players} isOn={isChatOn} isAtTable={stage === 'playing' || stage === 'again'} onToggle={setChatOn} onSend={send} />

      {stage === 'intro' && (
        <Setup key="intro" windowId={windowId} game={game} level={settings.level} isIntro onPlay={(showsIntro) => { change({ showsIntro }); search(); }} onReady={() => undefined} onQuit={close} />
      )}
      {stage === 'searching' && (
        <Setup key="search" windowId={windowId} game={game} level={settings.level} onReady={() => sit(Math.floor(Math.random() * (isPair ? 2 : 4)))} onQuit={close} />
      )}
      {stage === 'again' && <PlayAgain windowId={windowId} game={game} players={players} onAgain={() => sit(table.seat, players)} onNew={search} onQuit={close} />}
      {question === 'about' && <AboutZone windowId={windowId} name={name} onClose={() => setQuestion(null)} />}
      {question === 'level' && (
        <MessageBox windowId={windowId} icon="info" title={t('tip.title')} message={t('tip.level', { name, level: t(`level.${settings.level}`).trim() })} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setQuestion(null)} />
      )}
      {question === 'leave' && (
        <MessageBox windowId={windowId} icon="warning" title={t(isPair ? 'menu.findOne' : 'menu.findMany')} message={t(isPair ? 'leaveOne' : 'leaveMany')} confirmLabel={t('yes')} onConfirm={search} cancelLabel={t('no')} onCancel={() => setQuestion(null)} />
      )}
      {question !== null && typeof question === 'object' && (
        <MessageBox windowId={windowId} icon="warning" title={name} message={t('quit')} confirmLabel={t('yes')} onConfirm={question.proceed} cancelLabel={t('no')} onCancel={() => setQuestion(null)} />
      )}
    </div>
  );
};
