import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dateTime.module.scss';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import WorldMap from '@/assets/pictures/world-map.png';
import { TIME_ZONES, zonePrefix } from '../timeZones';

/** « Fuseau horaire » : la liste, et la carte du monde. */
export const TimeZoneTab: React.FC<{ value: string; year: number; onChange: (zone: string) => void }> = ({ value, year, onChange }) => {
  const { t } = useTranslation('DateTime');
  return (
    <div className={styles.zonePanel}>
      <Select aria-label={t('timeZone')} value={value} onChange={({ target }) => onChange(target.value)}>
        {TIME_ZONES.map(({ id, key }) => (
          <option key={id} value={id}>
            {zonePrefix(id, year)} {t(`zones.${key}`)}
          </option>
        ))}
      </Select>
      <img src={WorldMap} alt="" />
      <Checkbox label={t('daylightSaving')} defaultChecked disabled />
    </div>
  );
};
