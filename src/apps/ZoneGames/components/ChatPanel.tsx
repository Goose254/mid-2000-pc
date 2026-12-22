import React, { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zone.module.scss';

import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Phrase, phrasesOf } from '../chat';
import type { ZoneGame } from '../zoneSettings';
import type { ZonePlayer } from './ZoneWindow';

/** Hauteur d'origine de la conversation. */
export const CHAT_HEIGHT = 100;

export interface ChatEntry {
  id: number;
  /** Absent pour un message du jeu, écrit en bleu. */
  who?: string;
  text: string;
}

interface ChatPanelProps {
  game: ZoneGame;
  entries: ChatEntry[];
  players: ZonePlayer[];
  isOn: boolean;
  isAtTable: boolean;
  onToggle: (isOn: boolean) => void;
  onSend: (phrase: Phrase) => void;
}

/** Conversation de la Zone : l'historique, les phrases à envoyer, et qui écoute. */
export const ChatPanel: React.FC<ChatPanelProps> = ({ game, entries, players, isOn, isAtTable, onToggle, onSend }) => {
  const { t } = useTranslation('ZoneGames');
  const historyRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState('');
  /** Les flèches font défiler les phrases sans les envoyer : Entrée le fait. */
  const isBrowsing = useRef(false);

  useLayoutEffect(() => {
    const history = historyRef.current;
    if (history) history.scrollTop = history.scrollHeight;
  }, [entries]);

  const send = (phrase: string) => {
    setPicked('');
    if (phrase !== '') onSend(phrase as Phrase);
  };

  return (
    <div className={styles.chat}>
      <div className={styles.chatText}>
        <div ref={historyRef} className={styles.history} role="log" aria-label={t('chat.history')} tabIndex={0}>
          {entries.map(({ id, who, text }) => (
            <p key={id} className={who === undefined ? styles.system : undefined}>
              {who === undefined ? text : `${who}> ${text}`}
            </p>
          ))}
        </div>
        <div
          onMouseDownCapture={() => (isBrowsing.current = false)}
          onKeyDownCapture={(event) => {
            const isOpen = (event.target as HTMLElement).getAttribute('aria-expanded') === 'true';
            isBrowsing.current = !isOpen;
            if (event.key === 'Enter' && !isOpen && picked !== '') send(picked);
          }}
        >
          <Select
            className={styles.phrases}
            aria-label={t('chat.pick')}
            disabled={!isOn || !isAtTable}
            value={picked}
            onChange={({ target }) => (isBrowsing.current ? setPicked(target.value) : send(target.value))}
          >
            <option value="">{t('chat.pick')}</option>
            {phrasesOf(game).map((phrase) => (
              <option key={phrase} value={phrase}>
                {t(`phrase.${phrase}`)}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className={styles.chatPanel}>
        <div role="radiogroup" aria-label={t('chat.title')}>
          <b>{t('chat.title')}</b>
          <Radio label={t('chat.on')} disabled={!isAtTable} checked={isOn} onChange={() => onToggle(true)} />
          <Radio label={t('chat.off')} disabled={!isAtTable} checked={!isOn} onChange={() => onToggle(false)} />
        </div>
        <ul>
          {players.map(({ name, chats }, index) => (
            <li key={index}>{t((index === 0 ? isOn : chats) ? 'chat.playerOn' : 'chat.playerOff', { name })}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
