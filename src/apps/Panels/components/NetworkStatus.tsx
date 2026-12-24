import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { ROUTER_ADDRESS } from '@/common/network/hosts';
import { localAddress } from '@/common/network/machine';
import { useLanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import NetworkIcon from '@/assets/icons/lan.svg';

export interface NetworkStatusLaunchArgs {
  /** Ouvre tout de suite « Propriétés ». */
  showsProperties: boolean;
}

/** Taille d'une trame Ethernet, pour compter des paquets à partir d'octets. */
const PACKET_BYTES = 1460;

/** Paquets réellement échangés par la page. */
const readTraffic = () => {
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const received = entries.reduce((sum, { transferSize }) => sum + Math.max(1, Math.ceil(transferSize / PACKET_BYTES)), 0);
  return { received, sent: Math.ceil(received / 2) + entries.length };
};

/** « Statut de Connexion au réseau local ». */
export const NetworkStatusMainWindow: React.FC<SingleWindowProps<NetworkStatusLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('Panels', { keyPrefix: 'network' });
  const status = useLanStatus();
  const { settings, change } = useNetworkStore();
  const [showsProperties, setShowsProperties] = useState(args?.showsProperties ?? false);
  const [showsIcon, setShowsIcon] = useState(settings.showTrayIcon);
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isConnected = status === 'connected';
  const seconds = Math.floor(now / 1000);
  const duration = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  const { sent, received } = readTraffic();
  const count = (value: number) => (isConnected ? value.toLocaleString(i18n.language) : '-');

  return (
    <>
      <SheetWindow
        windowId={windowId}
        hasChanges={false}
        onApply={() => {}}
        tabs={[
          {
            label: t('general'),
            content: (
              <div className={styles.panel}>
                <fieldset>
                  <legend>{t('connection')}</legend>
                  <dl className={styles.facts}>
                    <dt>{t('status')}</dt>
                    <dd>{t(`state.${status}`)}</dd>
                    <dt>{t('duration')}</dt>
                    <dd>{isConnected ? duration : '-'}</dd>
                    <dt>{t('speed')}</dt>
                    <dd>{isConnected ? t('speedValue') : '-'}</dd>
                  </dl>
                </fieldset>
                <fieldset>
                  <legend>{t('activity')}</legend>
                  <div className={styles.activity}>
                    <span>{t('sent')}</span>
                    <img src={NetworkIcon} alt="" />
                    <span style={{ textAlign: 'left' }}>{t('received')}</span>
                    <span>{count(sent)}</span>
                    <b>{t('packets')}</b>
                    <span style={{ textAlign: 'left' }}>{count(received)}</span>
                  </div>
                </fieldset>
                <div className={styles.row} style={{ justifyContent: 'flex-start' }}>
                  <Button onClick={() => setShowsProperties(true)}>{t('properties')}</Button>
                  <Button
                    onClick={() => {
                      change({ isLanEnabled: !settings.isLanEnabled });
                      if (!settings.isLanEnabled) return;
                      tried('desactiver-le-reseau');
                      useWindowsStore.getState().closeWindow(windowId);
                    }}
                  >
                    {t(settings.isLanEnabled ? 'disable' : 'enable')}
                  </Button>
                </div>
              </div>
            ),
          },
          {
            label: t('support'),
            content: (
              <div className={styles.panel}>
                <fieldset>
                  <legend>{t('support')}</legend>
                  <dl className={styles.facts}>
                    <dt>{t('addressType')}</dt>
                    <dd>{t('dhcp')}</dd>
                    <dt>{t('address')}</dt>
                    <dd>{isConnected ? localAddress() : '0.0.0.0'}</dd>
                    <dt>{t('mask')}</dt>
                    <dd>{isConnected ? '255.255.255.0' : '0.0.0.0'}</dd>
                    <dt>{t('gateway')}</dt>
                    <dd>{isConnected ? ROUTER_ADDRESS : ''}</dd>
                  </dl>
                </fieldset>
              </div>
            ),
          },
        ]}
      />
      {showsProperties && (
        <FormDialog windowId={windowId} title={t('propertiesTitle')} onSubmit={() => change({ showTrayIcon: showsIcon })} onClose={() => setShowsProperties(false)}>
          <div className={styles.panel}>
            <div>{t('using')}</div>
            <div className={styles.intro}>
              <img src={NetworkIcon} alt="" />
              NVIDIA nForce Networking Controller
            </div>
            <div>{t('components')}</div>
            <div className={`${styles.list} ${styles.checks} ${styles.short}`}>
              {['client', 'sharing', 'qos', 'tcp'].map((name) => (
                <Checkbox key={name} label={t(`component.${name}`)} checked disabled readOnly />
              ))}
            </div>
            <Checkbox label={t('showIcon')} checked={showsIcon} onChange={({ target }) => setShowsIcon(target.checked)} />
          </div>
        </FormDialog>
      )}
    </>
  );
};
