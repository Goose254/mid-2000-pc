import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './FirstRun.module.scss';

import { endFirstRun } from '@/common/boot/install';
import { useComputerStore } from '@/common/stores/computerStore';
import { useSecurityStore } from '@/common/stores/securityStore';
import { useUsersStore, validateUserName } from '@/common/stores/usersStore';
import type { UserAccount } from '@/common/stores/usersStore';
import Logo from '@/assets/xp-logon-logo.png';

const PAGES = ['welcome', 'protect', 'users', 'done'] as const;
const NAMES = ['user', 'second', 'third', 'fourth', 'fifth'] as const;

/** Premier démarrage d'un Windows neuf : « Qui va utiliser cet ordinateur ? ». */
export const FirstRun: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const { t } = useTranslation('FirstRun');
  const [index, setIndex] = useState(0);
  const [isUpdating, setIsUpdating] = useState(true);
  const [names, setNames] = useState<string[]>(() => NAMES.map((_, position) => (position === 0 ? useComputerStore.getState().owner : '')));
  const [error, setError] = useState<string | null>(null);
  const page = PAGES[index];

  const checkNames = (): string | null => {
    const typed = names.map((name) => name.trim()).filter((name) => name !== '');
    if (typed.length === 0) return 'empty';
    const accepted: UserAccount[] = [];
    for (const name of typed) {
      const failure = validateUserName(accepted, name);
      if (failure) return failure;
      accepted.push({ id: name, name, avatar: '' });
    }
    return null;
  };

  const goOn = () => {
    if (page === 'users') {
      const failure = checkNames();
      setError(failure);
      if (failure) return;
    }
    if (page !== 'done') {
      setIndex(index + 1);
      return;
    }
    if (!isUpdating) useSecurityStore.getState().change({ updates: 'off' });
    useUsersStore.getState().replaceUsers(names);
    endFirstRun();
    onComplete();
  };

  return (
    <form
      className={styles.screen}
      aria-label={t('label')}
      onSubmit={(event) => {
        event.preventDefault();
        goOn();
      }}
    >
      <header>
        <img src={Logo} alt="Microsoft Windows XP" />
      </header>
      <main key={page}>
        <h1>{t(`${page}.title`)}</h1>
        <p className={styles.lead}>{t(`${page}.text`)}</p>
        {page === 'protect' && (
          <div className={styles.choices}>
            {[true, false].map((isOn) => (
              <label key={String(isOn)}>
                <input type="radio" name="updates" checked={isUpdating === isOn} onChange={() => setIsUpdating(isOn)} />
                {t(isOn ? 'protect.on' : 'protect.off')}
              </label>
            ))}
          </div>
        )}
        {page === 'users' && (
          <div className={styles.names}>
            {NAMES.map((field, position) => (
              <label key={field}>
                <span>{t(`users.${field}`)}</span>
                <input autoFocus={position === 0} maxLength={20} value={names[position]} onChange={({ target }) => setNames(names.map((name, place) => (place === position ? target.value : name)))} />
              </label>
            ))}
            {error && <p role="alert">{t(`users.${error}`)}</p>}
          </div>
        )}
        <p>{t(page === 'protect' || page === 'users' ? `${page}.note` : `${page}.more`)}</p>
        {(page === 'welcome' || page === 'done') && <p>{t(`${page}.hint`)}</p>}
      </main>
      <footer>
        {index > 0 ? (
          <button type="button" className={styles.back} onClick={() => setIndex(index - 1)}>
            <i aria-hidden="true">←</i>
            {t('back')}
          </button>
        ) : <span />}
        <button key={page} type="submit" className={styles.next}>
          {t(page === 'done' ? 'finish' : 'next')}
          <i aria-hidden="true">→</i>
        </button>
      </footer>
    </form>
  );
};
