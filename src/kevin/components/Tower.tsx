import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './kevin.module.scss';

import { useComputers } from '@/apps/HomeComputers/computers';
import { goHome } from '@/common/guests/leave';
import { ComputerCase } from '@/components/atoms/ComputerCase/ComputerCase';
import { readVisit } from '../visit';

/** Sa tour, éteinte : il ne reste qu'à rentrer chez soi. */
export const Tower: React.FC = () => {
  const { t } = useTranslation('kevin', { keyPrefix: 'tower' });
  const isOwnLit = useComputers().some(({ id, state }) => id === 'bureau' && state === 'open');
  const [mustCloseTab, setMustCloseTab] = useState(false);
  return (
    <aside className={styles.room} aria-label={t('label')}>
      <div className={styles.case}><ComputerCase model="tuned" isLit={false} /></div>
      <section>
        <h2>{t('title')}</h2>
        <p role={mustCloseTab ? 'alert' : undefined}>{t(mustCloseTab ? 'closeTab' : readVisit().isPrepared ? 'text' : 'over')}</p>
        {!mustCloseTab && <button type="button" onClick={() => void goHome(isOwnLit).then((trouble) => trouble && setMustCloseTab(true))}>{t('goBack')}</button>}
      </section>
    </aside>
  );
};
