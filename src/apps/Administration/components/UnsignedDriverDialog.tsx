import React from 'react';
import { useTranslation } from 'react-i18next';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { Button } from '@/components/atoms/Button/Button';
import { At, DialogPage, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import ErrorIcon from '@/assets/icons/message-error.svg';
import WarningIcon from '@/assets/icons/message-warning.svg';

interface UnsignedDriverDialogProps {
  windowId: string;
  /** Nom du produit que le pilote annonce. */
  name: string;
  /** Options de signature sur « Bloquer » : il n'y a rien à décider. */
  isBlocked: boolean;
  onContinue: () => void;
  onStop: () => void;
}

/** « Installation matérielle » : ce pilote n'a pas le logo de Windows XP. */
export const UnsignedDriverDialog: React.FC<UnsignedDriverDialogProps> = ({ windowId, name, isBlocked, onContinue, onStop }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.unsigned' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  return (
    <Dialog windowId={windowId} title={t('title')} hasClose={false} onClose={onStop} onEnter={onStop}>
      <DialogPage isDialog size={isBlocked ? [390, 283] : [390, 341]}>
        <At box={[11, 11, 32, 32]}><img src={isBlocked ? ErrorIcon : WarningIcon} alt="" width={32} height={32} /></At>
        <At box={[64, 14, 316]}>{t('intro')}</At>
        <At box={[64, 49, 316]}>{name}</At>
        <At box={[64, 86, 316]}>{t('text')} <PageLink onClick={() => openHelp('hardware')}>{t('why')}</PageLink></At>
        {isBlocked ? (
          <>
            <At box={[64, 150, 316]}><strong>{t('blocked')}</strong></At>
            <At box={[305, 249, 75, 23]}><Button data-autofocus="" onClick={onStop}>{tDialog('ok')}</Button></At>
          </>
        ) : (
          <>
            <At box={[64, 150, 316]}><strong>{t('advice')}</strong></At>
            <At box={[64, 276, 316]}>{t('question')}</At>
            <At box={[164, 309, 105, 23]}><Button onClick={onContinue}>{t('continue')}</Button></At>
            <At box={[274, 309, 105, 23]}><Button data-autofocus="" onClick={onStop}>{t('stop')}</Button></At>
          </>
        )}
      </DialogPage>
    </Dialog>
  );
};
