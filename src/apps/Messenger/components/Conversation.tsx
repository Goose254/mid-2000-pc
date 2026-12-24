import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './messenger.module.scss';

import type { MailLaunchArgs } from '@/apps/Mail/main';
import { openPath } from '@/apps/openPath';
import { useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { Friend, FRIENDS } from '@/common/stores/contactsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { PopupMenu } from '@/components/molecules/PopupMenu/PopupMenu';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import MailIcon from '@/assets/icons/mail-new.svg';
import { EMOTICONS, Emoticon as EmoticonName, parseMessage } from '../conversation';
import { nicknameOf, useMessengerSettings, useMessengerStore } from '../messengerStore';
import { Emoticon } from './Emoticon';
import { StatusIcon } from './StatusIcon';

const MAX_LENGTH = 400;

/** Texte d'un message : liens et émoticônes compris. */
const MessageText: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(https?:\/\/\S+)/).map((part, index) =>
      index % 2 === 1 ? (
        <button key={index} type="button" className={styles.link} onClick={() => openPath(part)}>
          {part}
        </button>
      ) : (
        parseMessage(part).map((piece, position) =>
          typeof piece === 'string' ? piece : <Emoticon key={`${index}-${position}`} name={piece.emoticon} code={piece.code} />
        )
      )
    )}
  </>
);

/** Fenêtre de conversation avec un ami. */
export const ConversationWindow: React.FC<{ windowId: string; friend: Friend }> = ({ windowId, friend }) => {
  const { t, i18n } = useTranslation('Messenger');
  const { t: tContact } = useTranslation('common', { keyPrefix: 'contacts' });
  const conversation = useMessengerStore((state) => state.conversations[friend]);
  const status = useMessengerStore((state) => state.presence[friend]);
  const session = useMessengerStore((state) => state.status);
  const { settings, change } = useMessengerSettings();
  const [text, setText] = useState('');
  const [showsPicker, setShowsPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pickerButtonRef = useRef<HTMLButtonElement>(null);
  const lines = conversation?.lines ?? [];
  const name = tContact(friend);
  const isBlocked = settings.blocked.includes(friend);
  const isConnected = session !== null && session !== 'connecting';

  useEffect(() => {
    logRef.current?.scrollTo(0, logRef.current.scrollHeight);
  }, [lines.length]);
  useEffect(() => inputRef.current?.focus(), []);

  const send = () => {
    if (text.trim() === '' || !isConnected) return;
    useMessengerStore.getState().send(friend, text.trim());
    setText('');
    inputRef.current?.focus();
  };
  /** Le panneau s'ouvre vers le haut, et peut dépasser de la fenêtre. */
  const abovePicker = () => {
    const { left = 0, top = 0 } = pickerButtonRef.current?.getBoundingClientRect() ?? {};
    return { left, top, bottom: window.innerHeight };
  };
  const insert = (name: EmoticonName) => {
    setText(`${text}${text && !text.endsWith(' ') ? ' ' : ''}${EMOTICONS[name][0]} `);
    setShowsPicker(false);
    inputRef.current?.focus();
  };
  const toggleBlock = () => change({ blocked: isBlocked ? settings.blocked.filter((other) => other !== friend) : [...settings.blocked, friend] });
  const says = (from: string) => t('says', { name: from === 'me' ? nicknameOf() : name });
  const save = (path: string) => {
    const content = lines.map((line) => (line.from === 'system' ? line.text : `${says(line.from)}\r\n  ${line.text}`)).join('\r\n');
    useFsStore.getState().writeFile(/\.\w+$/.test(path) ? path : `${path}.txt`, content);
    tried('messenger-emoticones');
    setIsSaving(false);
  };
  const last = [...lines].reverse().find(({ from }) => from === friend);
  const lastTime = last && new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' }).format(last.time);

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('menu.file'),
            items: [
              { label: t('menu.saveText'), disabled: lines.length === 0, onClick: () => setIsSaving(true) },
              null,
              { label: t('menu.close'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          { label: t('menu.actions'), items: [{ label: t(isBlocked ? 'menu.unblock' : 'menu.block'), onClick: toggleBlock }] },
        ]}
      />
      <div className={styles.talk}>
        <div className={styles.exchange}>
          <div className={styles.recipient}>
            {t('to')} <StatusIcon status={status} />
            <span>
              {name} &lt;{FRIENDS[friend]}&gt;
            </span>
          </div>
          <div ref={logRef} className={styles.log} role="log" tabIndex={0}>
            <p className={styles.notice}>{t('never')}</p>
            {status !== 'online' && <p className={styles.notice}>{t(`presence.${status}`, { name })}</p>}
            {lines.map((line, index) =>
              line.from === 'system' ? (
                <p key={index} className={styles.notice}>{line.text}</p>
              ) : (
                <div key={index}>
                  {lines[index - 1]?.from !== line.from && <span>{says(line.from)}</span>}
                  <p>
                    <MessageText text={line.text} />
                  </p>
                </div>
              )
            )}
          </div>
          <div className={styles.tools}>
            <button ref={pickerButtonRef} type="button" aria-expanded={showsPicker} onClick={() => setShowsPicker(!showsPicker)}>
              <Emoticon name="smile" code="" /> {t('emoticons')}
            </button>
            {showsPicker && (
              <PopupMenu anchor={abovePicker()} triggerRef={pickerButtonRef} onClose={() => setShowsPicker(false)}>
                <div className={styles.picker} role="menu" aria-label={t('emoticons')}>
                  {(Object.keys(EMOTICONS) as EmoticonName[]).map((emoticon) => (
                    <button key={emoticon} type="button" role="menuitem" title={EMOTICONS[emoticon][0]} onClick={() => insert(emoticon)}>
                      <Emoticon name={emoticon} code={EMOTICONS[emoticon][0]} />
                    </button>
                  ))}
                </div>
              </PopupMenu>
            )}
          </div>
          <div className={styles.entry}>
            <textarea
              ref={inputRef}
              aria-label={t('yourMessage')}
              value={text}
              maxLength={MAX_LENGTH}
              disabled={!isConnected}
              onChange={({ target }) => setText(target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.shiftKey) return;
                event.preventDefault();
                send();
              }}
            />
            <Button disabled={text.trim() === '' || !isConnected} onClick={send}>
              {t('send')}
            </Button>
          </div>
        </div>
        <div className={styles.wishes}>
          <strong>{t('wish.title')}</strong>
          <button type="button" onClick={() => useAppsStore.getState().launchApp('msimn.exe', { to: FRIENDS[friend] } satisfies MailLaunchArgs)}>
            <img src={MailIcon} alt="" />
            {t('wish.mail')}
          </button>
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem>{conversation?.isTyping ? t('typing', { name }) : last ? t('lastMessage', { time: lastTime }) : ''}</StatusBarItem>
      </WindowStatusBar>
      {isSaving && (
        <FileDialog windowId={windowId} mode="save" initialName={`${name}.txt`} filters={[{ label: t('textFiles'), extensions: ['txt'] }]} onSelect={save} onClose={() => setIsSaving(false)} />
      )}
    </div>
  );
};
