import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './drives.module.scss';

import FolderIcon from '@/assets/icons/folder.svg';
import ImageIcon from '@/assets/icons/image-file.svg';
import MediaPlayerIcon from '@/assets/icons/media-player.svg';
import NothingIcon from '@/assets/icons/message-error.svg';
import type { AutoPlayAction } from '../autoPlay';

const ACTION_ICONS: Record<AutoPlayAction, string> = {
  playDisc: MediaPlayerIcon, playFiles: MediaPlayerIcon, slideshow: ImageIcon, view: ImageIcon, open: FolderIcon, openBlank: FolderIcon, nothing: NothingIcon,
};

interface ActionListProps {
  label: string;
  actions: AutoPlayAction[];
  selected: AutoPlayAction;
  disabled?: boolean;
  onSelect: (action: AutoPlayAction) => void;
  onOpen?: () => void;
}

/** Actions de l'exécution automatique : ce qui se passera, puis le programme qui s'en charge. */
export const ActionList: React.FC<ActionListProps> = ({ label, actions, selected, disabled, onSelect, onOpen }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'autoPlay' });
  return (
    <div
      role="listbox"
      aria-label={label}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      className={styles.actions}
      onKeyDown={(event) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step || disabled) return;
        event.preventDefault();
        onSelect(actions[Math.max(0, Math.min(actions.length - 1, actions.indexOf(selected) + step))]);
      }}
    >
      {actions.map((action) => (
        <div
          key={action}
          role="option"
          aria-selected={action === selected}
          onClick={() => !disabled && onSelect(action)}
          onDoubleClick={() => !disabled && onOpen?.()}
        >
          <img src={ACTION_ICONS[action]} alt="" />
          <span>
            {t(`action.${action}`)}
            {action !== 'nothing' && <small>{t(`with.${action}`)}</small>}
          </span>
        </div>
      ))}
    </div>
  );
};
