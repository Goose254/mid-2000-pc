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
  const [open, setOpen] = useState<Configuration | null>(null);
  const names = ACCESS_APPS.map((id) => getAppById(id)).flatMap((app) => (app ? [getAppName(app)] : []));

  const confirm = () => {
    const chosen = { microsoft: [], other: ACCESS_APPS, custom: hidden }[configuration];
    if (onApply([...removed.filter((id) => !ACCESS_APPS.includes(id)), ...chosen])) onClose();
  };

  return (
    <>
      <div className={styles.intro}>
        <p>{t('intro')}</p>
        <p>{t('choose')}</p>
      </div>
      <div className={styles.configurations}>
        {CONFIGURATIONS.map((id) => (
          <section key={id} data-chosen={configuration === id || undefined}>
            <div>
              <Radio
                name="configuration"
                label={t(id)}
                checked={configuration === id}
                onChange={() => {
                  setConfiguration(id);
                  setOpen(id);
                }}
              />
              <button type="button" aria-label={t(open === id ? 'collapse' : 'expand', { name: t(id) })} aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)} />
            </div>
            {open === id && id !== 'custom' && (
              <div>
                <p>{t(`${id}Text`)}</p>
                <dl>
                  <dt>{t(id === 'microsoft' ? 'show' : 'hide')}</dt>
                  <dd>{names.join(', ')}</dd>
                </dl>
              </div>
            )}
            {open === 'custom' && id === 'custom' && (
              <div>
                {ACCESS_APPS.map((appId) => {
                  const app = getAppById(appId);
                  if (!app) return null;
                  const name = getAppName(app);
                  return (
                    <div key={appId} className={styles.access}>
                      <b>{t(`use.${appId.replace('.exe', '')}`)}</b>
                      <Radio name={`use-${appId}`} label={t(`keep.${appId.replace('.exe', '')}`)} checked={hidden.includes(appId)} onChange={() => setHidden([...hidden.filter((other) => other !== appId), appId])} />
                      <span>
                        <Radio name={`use-${appId}`} label={name} checked={!hidden.includes(appId)} onChange={() => setHidden(hidden.filter((other) => other !== appId))} />
                        <Checkbox
                          label={t('access')}
                          aria-label={`${t('access')} : ${name}`}
                          checked={!hidden.includes(appId)}
                          onChange={({ target }) => setHidden(target.checked ? hidden.filter((other) => other !== appId) : [...hidden, appId])}
                        />
                      </span>
                    </div>
                  );
                })}
                <p>{t('customNote')}</p>
              </div>
            )}
          </section>
        ))}
      </div>
      <div className={styles.confirm}>
        <Button onClick={confirm}>{tDialog('ok')}</Button>
        <Button onClick={onClose}>{tDialog('cancel')}</Button>
      </div>
    </>
  );
};
