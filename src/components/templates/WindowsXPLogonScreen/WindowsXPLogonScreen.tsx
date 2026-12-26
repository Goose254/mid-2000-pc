import React, { useState } from 'react';
import styles from './WindowsXPLogonScreen.module.scss';
import { useTranslation } from 'react-i18next';
import { unreadCount } from '@/apps/Mail/unread';
import { useUsersStore } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import ShutdownIcon from '@/assets/icons/shut-down.svg';
import { WelcomeBrand, WelcomeDivider, WelcomeFrame } from '../WelcomeFrame/WelcomeFrame';
import { LogonTile } from './LogonTile';

interface WindowsXPLogonScreenProps {
  /** Compte choisi, mot de passe vérifié. */
  onLogin: (userId: string) => void;
  /** Appelé quand l'utilisateur choisit d'arrêter l'ordinateur ; sans lui, pas de bouton. */
  onPowerOff?: () => void;
}

/**
 * Écran d'accueil de Windows XP : logo à gauche, comptes à droite, arrêt en bas.
 */
export const WindowsXPLogonScreen: React.FC<WindowsXPLogonScreenProps> = ({ onLogin, onPowerOff }) => {
  const { t } = useTranslation('common', { keyPrefix: 'session' });
  const users = useUsersStore((state) => state.users);
  // « Changer d'utilisateur » : la session du compte est ouverte derrière cet écran.
  const currentUserId = useUsersStore((state) => state.currentUserId);
  const programCount = useWindowsStore((state) => new Set(state.windows.map((window) => window.appPid)).size);

  const [unread] = useState(unreadCount);
  const statusOf = (id: string): string | undefined => {
    if (id === currentUserId && programCount > 0) return t('logon.programs', { count: programCount });
    // Le courrier est celui de l'ordinateur : le premier compte l'annonce.
    return id === users[0].id && unread > 0 ? t('logon.unread', { count: unread }) : undefined;
  };

  /** Compte protégé dont on tape le mot de passe. */
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') setSelectedId(null);
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const tiles = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-logon-account]')];
    const current = tiles.findIndex((tile) => tile.parentElement?.contains(document.activeElement));
    tiles[current + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
  };

  return (
    <WelcomeFrame
      className={styles.logon}
      data-popup=""
      onClick={(event) => {
        if (!(event.target as Element).closest('button, form')) setSelectedId(null);
      }}
      footer={
        <>
          {onPowerOff && (
            <button type="button" className={styles.powerButton} onClick={onPowerOff}>
              <img src={ShutdownIcon} alt="" />
              <span>{t('logon.turnOff')}</span>
            </button>
          )}
          <div className={styles.hint}>{t('logon.hint')}</div>
        </>
      }
    >
      <div className={styles.brandSide}>
        <WelcomeBrand message={t('logon.instruction')} />
      </div>
      <WelcomeDivider />
      <div className={styles.accounts} onKeyDown={handleKeyDown}>
        {users.map((user) => (
          <LogonTile
            key={user.id}
            user={user}
            isSelected={user.id === selectedId}
            isDimmed={selectedId !== null && user.id !== selectedId}
            onSelect={() => setSelectedId(user.id)}
            status={statusOf(user.id)}
            onLogin={() => onLogin(user.id)}
          />
        ))}
      </div>
    </WelcomeFrame>
  );
};
