import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowControl.module.scss';

interface WindowControlProps {
  type: 'minimize' | 'maximize' | 'restore' | 'help' | 'close';
  onClick: () => void;
  isActive: boolean;
  enabled: boolean;
}

export const WindowControl: React.FC<WindowControlProps> = ({ type, onClick, isActive, enabled }) => {
  const { t } = useTranslation('common', { keyPrefix: 'appContextMenu' });
  const baseClass = [
    styles.titleBarButton,
    styles[type],
    isActive ? "" : styles.inactive,
  ].join(" ").trim();

  return (
    <button
      type="button"
      aria-label={t(type)}
      // Windows ne s'y arrête pas avec Tab.
      tabIndex={-1}
      className={baseClass}
      onClick={() => enabled && onClick()}
      disabled={!enabled}
    ></button>
  );
};
