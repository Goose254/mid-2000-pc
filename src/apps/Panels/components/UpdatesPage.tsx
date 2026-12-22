import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './security.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import { WEB_SITES } from '@/common/constants/webSites';
import type { SecuritySettings, UpdateMode } from '@/common/stores/securityStore';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import UpdatesIcon from '@/assets/panels/updates.png';
import OnIcon from '@/assets/icons/shield-green.svg';
import OffIcon from '@/assets/icons/shield-red.svg';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const DAYS = Array.from({ length: 8 }, (_, day) => day);

interface UpdatesPageProps {
  settings: SecuritySettings;
  onEdit: (changes: Partial<SecuritySettings>) => void;
}

/** « Mises à jour automatiques » : la même page dans sa fenêtre et dans « Propriétés système ». */
export const UpdatesPage: React.FC<UpdatesPageProps> = ({ settings, onEdit }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'updates' });
  const isAutomatic = settings.updates === 'automatic';
  const mode = (value: UpdateMode) => (
    <Radio
      name="updates"
      label={value === 'automatic' || value === 'off' ? <strong>{t(value)}</strong> : t(value)}
      checked={settings.updates === value}
      onChange={() => onEdit({ updates: value })}
    />
  );
  return (
    <DialogPage size={[434, 388]}>
      <At box={[10, 6, 32, 32]}><img src={UpdatesIcon} alt="" /></At>
      <At box={[50, 16, 320]}><strong>{t('title')}</strong></At>
      <At box={[12, 46, 414, 52]}>{t('note')}</At>
      <At box={[12, 106, 414]}><PageLink onClick={() => openHelp('maintenance')}>{t('how')}</PageLink></At>
      <At box={[12, 132, 402, 15]}>{mode('automatic')}</At>
      <At box={[30, 151, 32, 32]}><img src={OnIcon} alt="" width={32} height={32} /></At>
      <At box={[74, 150, 340, 26]}>{t('automaticNote')}</At>
      <At box={[74, 182, 124]}>
        <Select aria-label={t('day')} disabled={!isAutomatic} value={settings.updatesDay} onChange={({ target }) => onEdit({ updatesDay: Number(target.value) })}>
          {DAYS.map((day) => <option key={day} value={day}>{t(`days.${day}`)}</option>)}
        </Select>
      </At>
      <At box={[206, 187, 12]} className={isAutomatic ? '' : styles.off}>{t('at')}</At>
      <At box={[222, 182, 70]}>
        <Select aria-label={t('hour')} disabled={!isAutomatic} value={settings.updatesHour} onChange={({ target }) => onEdit({ updatesHour: Number(target.value) })}>
          {HOURS.map((hour) => <option key={hour} value={hour}>{t('time', { hour: String(hour).padStart(2, '0') })}</option>)}
        </Select>
      </At>
      <At box={[12, 214, 402, 28]}>{mode('download')}</At>
      <At box={[12, 247, 402, 16]}>{mode('notify')}</At>
      <At box={[12, 271, 402, 15]}>{mode('off')}</At>
      <At box={[30, 291, 32, 32]}><img src={OffIcon} alt="" width={32} height={32} /></At>
      <At box={[74, 291, 330, 26]}>{t('offNote')}</At>
      <At box={[74, 320, 352]}>
        {t('site')} <PageLink onClick={() => openPath(WEB_SITES.windowsUpdate)}>{t('siteLink')}</PageLink>.
      </At>
      <At box={[14, 364, 410]} className={styles.off}>{t('hidden')}</At>
    </DialogPage>
  );
};
