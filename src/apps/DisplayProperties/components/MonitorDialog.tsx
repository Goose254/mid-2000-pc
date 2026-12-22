import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './display.module.scss';

import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import MonitorIcon from '@/assets/windows-icons/desk.cpl_14_40-6.png';
import AdapterIcon from '@/assets/icons/device-display.svg';

const ADAPTER = [
  ['chip', 'GeForce 7800 GTX'],
  ['dac', 'Integrated RAMDAC'],
  ['memory', '256 MB'],
  ['string', 'GeForce 7800 GTX'],
  ['bios', 'Version 5.70.2.16.0'],
] as const;

/** « Avancé » de l'onglet « Paramètres » : la carte graphique et le moniteur. */
export const MonitorDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'monitorDialog' });
  return (
    <SheetDialog
      windowId={windowId}
      title={t('title')}
      width={388}
      panelHeight={340}
      hasChanges={false}
      onApply={() => undefined}
      onClose={onClose}
      tabs={[
        {
          label: t('adapter'),
          content: (
            <>
              <fieldset>
                <legend>{t('adapterType')}</legend>
                <div className={styles.device}>
                  <img src={AdapterIcon} alt="" />
                  NVIDIA GeForce 7800 GTX
                </div>
              </fieldset>
              <fieldset>
                <legend>{t('adapterInfo')}</legend>
                <dl className={styles.facts}>
                  {ADAPTER.map(([key, value]) => (
                    <React.Fragment key={key}>
                      <dt>{t(key)}</dt>
                      <dd>{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </fieldset>
            </>
          ),
        },
        {
          label: t('monitor'),
          content: (
            <>
              <fieldset>
                <legend>{t('monitorType')}</legend>
                <div className={styles.device}>
                  <img src={MonitorIcon} alt="" />
                  {t('plugAndPlay')}
                </div>
              </fieldset>
              <fieldset>
                <legend>{t('monitorSettings')}</legend>
                {t('refreshRate')}
                <p className={styles.rate}>{t('hertz', { value: 60 })}</p>
              </fieldset>
            </>
          ),
        },
      ]}
    />
  );
};
