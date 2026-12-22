import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './addRemove.module.scss';

import { getAppById, getAppName } from '@/apps/registry';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { ACCESS_APPS } from '../accessApps';

type Configuration = 'microsoft' | 'other' | 'custom';
const CONFIGURATIONS: Configuration[] = ['microsoft', 'other', 'custom'];

interface DefaultsProps {
  removed: string[];
  /** Renvoie faux si un programme ouvert empêche le changement. */
  onApply: (removed: string[]) => boolean;
  onClose: () => void;
}

const configurationOf = (hidden: string[]): Configuration =>
  hidden.length === 0 ? 'microsoft' : hidden.length === ACCESS_APPS.length ? 'other' : 'custom';

/** « Configurer les programmes par défaut » : trois configurations, dont une à la carte. */
export const Defaults: React.FC<DefaultsProps> = ({ removed, onApply, onClose }) => {
  const { t } = useTranslation('AddRemovePrograms', { keyPrefix: 'defaults' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [hidden, setHidden] = useState(() => ACCESS_APPS.filter((id) => removed.includes(id)));
  const [configuration, setConfiguration] = useState(() => configurationOf(hidden));

  const confirm = () => {
    const chosen = { microsoft: [], other: ACCESS_APPS, custom: hidden }[configuration];
    if (onApply([...removed.filter((id) => !ACCESS_APPS.includes(id)), ...chosen])) onClose();
  };

  return (
    <>
      <div className={`${styles.list} ${styles.defaults}`}>
        <p>{t('intro')}</p>
        {CONFIGURATIONS.map((id) => (
          <div key={id} className={styles.configuration}>
            <Radio name="configuration" label={<b>{t(id)}</b>} checked={configuration === id} onChange={() => setConfiguration(id)} />
            {configuration === id && (
              <div>
                <p>{t(`${id}Text`)}</p>
                {ACCESS_APPS.map((appId) => {
                  const app = getAppById(appId);
                  if (!app) return null;
                  const isHidden = { microsoft: false, other: true, custom: hidden.includes(appId) }[id];
                  return (
                    <div key={appId} className={styles.access}>
                      {id === 'custom' && <span>{t(`use.${appId.replace('.exe', '')}`)}</span>}
                      <span>
                        <img src={app.icons.xsmall} alt="" /> {getAppName(app)}
                      </span>
                      <Checkbox
                        label={t('access')}
                        checked={!isHidden}
                        disabled={id !== 'custom'}
                        onChange={({ target }) => setHidden(target.checked ? hidden.filter((other) => other !== appId) : [...hidden, appId])}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className={styles.buttons}>
        <Button onClick={confirm}>{tDialog('ok')}</Button>
        <Button onClick={onClose}>{tDialog('cancel')}</Button>
      </div>
    </>
  );
};
