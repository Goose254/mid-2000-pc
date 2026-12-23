import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AwayScreen.module.css';

import { hostInfo } from '@/common/network/hosts';
import { readRemote } from '@/common/network/link';
import { currentMachine } from '@/common/network/machine';
import { WindowsXPLogonScreen } from '@/components/templates/WindowsXPLogonScreen/WindowsXPLogonScreen';

/** L'écran d'un ordinateur dont on se sert d'ailleurs : l'accueil, où reprendre la main. */
export const AwayScreen: React.FC<{ onLogin: (userId: string) => void }> = ({ onLogin }) => {
  const { t } = useTranslation('common', { keyPrefix: 'network' });
  const [remote] = useState(readRemote);
  if (!remote) return <p className={styles.elsewhere}>{t('elsewhere', { name: hostInfo(currentMachine()).name })}</p>;
  return <WindowsXPLogonScreen onLogin={onLogin} />;
};
