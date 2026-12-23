import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './networkNotices.module.scss';

import type { PendingShutdown } from '@/common/network/power';
import { executeShutdown, useShutdownStore } from '@/common/network/shutdown';
import WarningIcon from '@/assets/icons/message-warning.svg';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

const two = (value: number): string => String(value).padStart(2, '0');

const Countdown: React.FC<{ shutdown: PendingShutdown }> = ({ shutdown }) => {
  const { t } = useTranslation('common', { keyPrefix: 'network.shutdown' });
  const [left, setLeft] = useState(() => shutdown.deadline - Date.now());

  useEffect(() => {
    const tick = () => {
      const next = shutdown.deadline - Date.now();
      if (next <= 0) executeShutdown(shutdown);
      else setLeft(next);
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [shutdown]);

  const seconds = Math.max(0, Math.ceil(left / 1000));
  // Un arrêt immédiat n'a pas le temps de prévenir.
  if (seconds === 0) return null;
  return (
    <Dialog title={t('title')} isNotice hasClose={false} onClose={() => undefined}>
      <div data-page="" className={styles.page}>
        <DialogPage isDialog size={[354, 211]}>
          <At box={[8, 20, 32, 32]}><img src={WarningIcon} alt="" width={32} height={32} /></At>
          <At box={[48, 18, 297, 72]}>{t('text', { by: shutdown.by })}</At>
          <At box={[48, 96, 196]}>{t('left')}</At>
          <At box={[250, 96, 76]}><span role="timer">{[seconds / 3600, (seconds / 60) % 60, seconds % 60].map((part) => two(Math.floor(part))).join(':')}</span></At>
          <PageGroup box={[48, 119, 293, 81]} label={t('message')}>
            <At box={[55, 135, 280, 58]} className={styles.comment}>{shutdown.comment}</At>
          </PageGroup>
        </DialogPage>
      </div>
    </Dialog>
  );
};

/** « Arrêt du système » : le compte à rebours lancé par `shutdown`, que l'on ne peut pas fermer. */
export const ShutdownNotice: React.FC = () => {
  const pending = useShutdownStore((state) => state.pending);
  return pending && <Countdown key={pending.deadline} shutdown={pending} />;
};
