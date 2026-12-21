import React, { useState } from 'react';
import styles from './WindowsXPLogonScreen.module.scss';
import { useTranslation } from 'react-i18next';
import { useUsersStore } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import ShutdownIcon from '@/assets/windows-icons/shell32.dll_14_28-9.png';
import XPLogo from '@/assets/xp-logon-logo.png';
import { LogonTile } from './LogonTile';

interface WindowsXPLogonScreenProps {
  /** Compte choisi, mot de passe vérifié. */
  onLogin: (userId: string) => void;
  /** Appelé quand l'utilisateur choisit d'arrêter l'ordinateur. */
  onPowerOff: () => void;
}

/**
 * Écran d'accueil (Welcome screen) de Windows XP : liste des comptes en tuiles.
 * Fidélité : fond dégradé bleu, séparateurs horizontaux, branding à gauche,
 * comptes à droite, bouton d'arrêt en bas.
 */
export const WindowsXPLogonScreen: React.FC<WindowsXPLogonScreenProps> = ({ onLogin, onPowerOff }) => {
  const { t } = useTranslation('common', { keyPrefix: 'session' });
  const users = useUsersStore((state) => state.users);
  // « Changer d'utilisateur » : la session du compte est ouverte derrière cet écran.
  const currentUserId = useUsersStore((state) => state.currentUserId);
  const programCount = useWindowsStore((state) => new Set(state.windows.map((window) => window.appPid)).size);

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
    <div className={styles.logon} data-popup="" onClick={(event) => {
      if (!(event.target as Element).closest('button, form')) setSelectedId(null);
    }}>
      <div className={styles.topSeparator} />

      <div className={styles.body}>
        <div className={styles.brand}>
          <img
            className={styles.brandLogo}
            src={XPLogo}
            alt={`${t('logon.brandLine1')} ${t('logon.brandLine2')} ${t('logon.edition')}`}
            draggable={false}
          />
          <div className={styles.brandInstruction}>{t('logon.instruction')}</div>
        </div>

        <div className={styles.divider} />

        <div className={styles.accounts} onKeyDown={handleKeyDown}>
          {users.map((user) => (
            <LogonTile
              key={user.id}
              user={user}
              isSelected={user.id === selectedId}
              isDimmed={selectedId !== null && user.id !== selectedId}
              onSelect={() => setSelectedId(user.id)}
              status={user.id === currentUserId && programCount > 0 ? t('logon.programs', { count: programCount }) : undefined}
              onLogin={() => onLogin(user.id)}
            />
          ))}
        </div>
      </div>

      <div className={styles.bottomSeparator} />

      <div className={styles.footer}>
        <button type="button" className={styles.powerButton} onClick={onPowerOff}>
          <img src={ShutdownIcon} alt="" />
          <span>{t('logon.turnOff')}</span>
        </button>
        <div className={styles.hint}>{t('logon.hint')}</div>
      </div>
    </div>
  );
};
