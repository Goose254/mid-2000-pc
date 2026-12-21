import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

interface ErrorPageProps {
  url: string;
  onRefresh: () => void;
  onBack?: () => void;
}

/** « Impossible d'afficher la page » : tout ce qui n'est pas du Web de la simulation. */
export const ErrorPage: React.FC<ErrorPageProps> = ({ url, onRefresh, onBack }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'error' });
  const isRealAddress = /^https?:/.test(url);
  return (
    <div className={styles.error}>
      <h1>
        <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="#fff" stroke="#b0b0b0" strokeWidth="2" />
          <rect x="14" y="7" width="4" height="11" fill="#4a78c8" />
          <rect x="14" y="21" width="4" height="4" fill="#4a78c8" />
        </svg>
        {t('title')}
      </h1>
      <p>{t('description')}</p>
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
