import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowsXPLogonScreen.module.scss';

import ErrorIcon from '@/assets/icons/message-error.svg';
import type { UserAccount } from '@/common/stores/usersStore';
import { Avatar } from '@/components/atoms/Avatar/Avatar';

interface LogonTileProps {
  user: UserAccount;
  isSelected: boolean;
  /** Un autre compte est choisi : celui-ci s'estompe. */
  isDimmed: boolean;
  /** Ligne sous le nom : programmes de la session ouverte, ou courrier non lu. */
  status?: string;
  onSelect: () => void;
  onLogin: () => void;
}

/** Compte de l'écran d'accueil ; choisi, un compte protégé demande son mot de passe. */
export const LogonTile: React.FC<LogonTileProps> = ({ user, isSelected, isDimmed, status, onSelect, onLogin }) => {
  const { t } = useTranslation('common', { keyPrefix: 'session.logon' });
  const [password, setPassword] = useState('');
  const [balloon, setBalloon] = useState<'wrong' | 'hint' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (password === user.password) {
      onLogin();
      return;
    }
    setPassword('');
    setBalloon('wrong');
    inputRef.current?.focus();
  };

  return (
    <div className={`${styles.accountTile} ${isSelected ? styles.selected : ''} ${isDimmed ? styles.dimmed : ''}`}>
      <button type="button" data-logon-account="" onClick={user.password ? onSelect : onLogin}>
        <Avatar avatar={user.avatar} name={user.name} size={48} framed />
        <span className={styles.accountName}>
          {user.name}
          {status && <span className={styles.accountStatus}>{status}</span>}
        </span>
      </button>

      {isSelected && user.password && (
        <form className={styles.passwordForm} onSubmit={submit}>
          <label htmlFor={`logon-${user.id}`}>{t('password')}</label>
          <div className={styles.passwordRow}>
            <input
              ref={inputRef}
              id={`logon-${user.id}`}
              type="password"
              value={password}
              autoFocus
              autoComplete="off"
              onChange={(event) => {
                setPassword(event.target.value);
                setBalloon(null);
              }}
            />
            <button type="submit" className={styles.goButton} aria-label={t('submit')} title={t('submit')} />
            {user.passwordHint && (
              <button
                type="button"
                className={styles.hintButton}
                aria-label={t('showHint')}
                title={t('showHint')}
                onClick={() => setBalloon('hint')}
              >
                ?
              </button>
            )}
            {balloon && (
              <div className={styles.balloon} role="alert" onClick={() => setBalloon(null)}>
                <strong>
                  {balloon === 'wrong' && <img src={ErrorIcon} alt="" />}
                  {t(balloon === 'hint' ? 'hintTitle' : 'wrongTitle')}
                </strong>
                {balloon === 'hint' ? user.passwordHint : t(user.passwordHint ? 'wrongWithHint' : 'wrongText')}
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
};
