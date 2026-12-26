import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './junk.module.scss';

import { useFsStore } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { THREATS, threatsOn } from './scan';

const TICK_MS = 140;

/** L'analyse, et le bouton pour payer. */
export const TitanWindow: React.FC<{ windowId: string; icon: string }> = ({ windowId, icon }) => {
  const { t } = useTranslation('Junk', { keyPrefix: 'titan' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [threats] = useState(() => threatsOn(useFsStore.getState().root));
  const [count, setCount] = useState(0);
  const [asksMoney, setAsksMoney] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const total = threats.length;
  const isDone = count >= total;

  useEffect(() => {
    if (isDone) return;
    const timer = window.setInterval(() => setCount((before) => Math.min(total, before + 1)), TICK_MS);
    return () => window.clearInterval(timer);
  }, [isDone, total]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [count]);

  const found = isDone ? THREATS : Math.round((THREATS * count) / Math.max(1, total));
  return (
    <div className={styles.titan}>
      <header>
        <img src={icon} alt="" width={48} height={48} />
        <div>
          <h1>{t('head')}</h1>
          <p>{t('slogan')}</p>
        </div>
      </header>
      <p role="status">{isDone ? t('done', { count: THREATS }) : t('scanning', { path: threats[count]?.path ?? '' })}</p>
      <div className={styles.advance}>
        <ProgressBar value={count / Math.max(1, total)} label={t('head')} />
      </div>
      <ul ref={list} aria-label={t('list')}>
        {threats.slice(0, count).map(({ path, name }) => (
          <li key={path}>
            <span>{path}</span>
            <b>{name}</b>
          </li>
        ))}
      </ul>
      <footer>
        <strong>{t('found', { count: found })}</strong>
        <button type="button" className={styles.buy} onClick={() => setAsksMoney(true)}>{t('clean')}</button>
        <button type="button" onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)}>{t('later')}</button>
      </footer>
      {asksMoney && <MessageBox windowId={windowId} title={t('money.title')} icon="warning" message={t('money.text')} confirmLabel={tDialog('ok')} onConfirm={() => setAsksMoney(false)} />}
    </div>
  );
};
