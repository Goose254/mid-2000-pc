import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import { useAppsStore } from '@/common/stores/appsStore';
import type { Absence, Copy } from '../wayback';

interface ErrorPageProps {
  url: string;
  /** Ce que l'archive a dit d'une vraie adresse. */
  absence?: Absence;
  onRefresh: () => void;
  onBack?: () => void;
  onShowCopy: (copy: Copy) => void;
}

/** « Impossible d'afficher la page » : ni dans le Web de la simulation, ni dans les copies d'époque. */
export const ErrorPage: React.FC<ErrorPageProps> = ({ url, absence, onRefresh, onBack, onShowCopy }) => {
  const { t, i18n } = useTranslation('InternetExplorer', { keyPrefix: 'error' });
  const dated = (time: number) => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(time);
  const isRealAddress = /^https?:/.test(url);
  return (
    <div className={styles.error}>
      <h1>
        <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
          <defs>
            <linearGradient id="error-rim" x2="1" y2="1">
              <stop offset="0" stopColor="#f4f6fa" />
              <stop offset="1" stopColor="#8f9cb5" />
            </linearGradient>
            <radialGradient id="error-face" cx=".4" cy=".3" r=".8">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#d5e0f4" />
            </radialGradient>
          </defs>
          <circle cx="16" cy="16" r="14.500" fill="url(#error-rim)" stroke="#7683a0" />
          <circle cx="16" cy="16" r="11.500" fill="url(#error-face)" stroke="#a4b1ca" />
          <path d="M14 7.500h4L17.300 18h-2.600z" fill="#2f62c0" stroke="#1c4590" strokeWidth=".7" strokeLinejoin="round" />
          <circle cx="16" cy="22.500" r="2.100" fill="#2f62c0" stroke="#1c4590" strokeWidth=".7" />
        </svg>
        {t('title')}
      </h1>
      <p>{absence ? t(`absence.${absence.kind}`, absence.kind === 'unborn' ? { day: dated(absence.day) } : undefined) : t('description')}</p>
      <hr />
      <p>{t('try')}</p>
      <ul>
        <li>
          <Trans t={t} i18nKey="refresh" components={{ action: <button type="button" onClick={onRefresh} /> }} />
        </li>
        <li>{t('spelling')}</li>
        {onBack && (
          <li>
            <Trans t={t} i18nKey="back" components={{ action: <button type="button" onClick={onBack} /> }} />
          </li>
        )}
        {absence?.kind === 'unborn' && (
          <>
            <li>
              <Trans t={t} i18nKey="clock" components={{ action: <button type="button" onClick={() => void useAppsStore.getState().launchApp('timedate.cpl')} /> }} />
            </li>
            <li>
              <Trans t={t} i18nKey="nearest" values={{ date: dated(absence.copy.time!) }} components={{ action: <button type="button" onClick={() => onShowCopy(absence.copy)} /> }} />
            </li>
          </>
        )}
        {isRealAddress && (
          <li>
            <Trans
              t={t}
              i18nKey="real"
              components={{ action: <button type="button" onClick={() => window.open(url, '_blank', 'noopener,noreferrer')} /> }}
            />
          </li>
        )}
      </ul>
      <h2>{t('server')}</h2>
      <p>Internet Explorer</p>
    </div>
  );
};
