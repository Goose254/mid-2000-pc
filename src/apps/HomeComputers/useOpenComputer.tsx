import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Computer, openComputer, Opening } from './computers';

type Trouble = Exclude<Opening, 'opened' | 'shown'>;

/** Ouvre un ordinateur dans un onglet ; `notice` est la boîte à afficher quand le navigateur ne veut pas. */
export const useOpenComputer = (windowId: string): { open: (computer: Computer) => void; notice: React.ReactNode } => {
  const { t } = useTranslation('HomeComputers');
  const [trouble, setTrouble] = useState<{ kind: Trouble; name: string } | null>(null);
  const open = (computer: Computer) =>
    void openComputer(computer)
      .catch((error: unknown): Opening => {
        console.error("L'ordinateur n'a pas pu être ouvert", error);
        return 'failed';
      })
      .then((outcome) => outcome !== 'opened' && outcome !== 'shown' && setTrouble({ kind: outcome, name: computer.name }));
  const close = () => setTrouble(null);
  return {
    open,
    notice: trouble && (
      <MessageBox windowId={windowId} title={t('title')} icon={trouble.kind === 'elsewhere' ? 'info' : 'warning'} message={t(`trouble.${trouble.kind}`, { name: trouble.name })} confirmLabel="OK" onConfirm={close} />
    ),
  };
};
