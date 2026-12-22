import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './system.module.scss';

import { LocalDiskIcon } from '@/apps/Explorer/model';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { WEB_SITES } from '@/common/constants/webSites';
import { useAppsStore } from '@/common/stores/appsStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { changeService, serviceState, useServicesStore } from '@/common/stores/servicesStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import DevicesIcon from '@/assets/icons/device-manager.svg';
import UpdatesIcon from '@/assets/icons/shield-green.svg';
import DriversIcon from '@/assets/icons/device-network.svg';
import XPLogo from '@/assets/xp-boot-logo.png';
import ComputerIcon from '@/assets/windows-icons/mycomputer-48.png';
import { AdvancedDialog, AdvancedKind } from './AdvancedDialog';

const useRemoteStore = createSettingsStore<{ allowsRemote: boolean }>('mid-2000-pc-remote-v1', { allowsRemote: true });

interface GroupProps {
  icon?: string;
  title: string;
  text: string;
  button: string;
  onClick: () => void;
}

/** Cadre avec son explication et son bouton. */
const Group: React.FC<GroupProps> = ({ icon, title, text, button, onClick }) => (
  <fieldset className={styles.group}>
    <legend>{title}</legend>
    <div>
      {icon && <img src={icon} alt="" />}
      <p>{text}</p>
    </div>
    <Button onClick={onClick}>{button}</Button>
  </fieldset>
);

/** « Propriétés système ». */
export const SystemPropertiesMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('SystemProperties');
  const user = useCurrentUser();
  const computer = useComputerStore();
  const [name, setName] = useState(computer.name);
  const [description, setDescription] = useState(computer.description);
  const { settings, change } = useRemoteStore();
  const [remote, setRemote] = useState(settings.allowsRemote);
  const restores = useServicesStore((state) => serviceState('srservice', state.settings.states).startup !== 'disabled');
  const [restoreOff, setRestoreOff] = useState(!restores);
  const [dialog, setDialog] = useState<AdvancedKind | null>(null);
  const launch = (appId: string) => () => void useAppsStore.getState().launchApp(appId);
  const cleanName = name.trim().toUpperCase();

  return (
    <>
    <SheetWindow
      windowId={windowId}
      hasChanges={cleanName !== computer.name || description !== computer.description || restoreOff === restores || remote !== settings.allowsRemote}
      onApply={() => {
        if (!/^[A-Z0-9-]{1,15}$/.test(cleanName)) return false;
        computer.change({ name: cleanName, description });
        setName(cleanName);
        change({ allowsRemote: remote });
        if (restoreOff === restores) changeService('srservice', { startup: restoreOff ? 'disabled' : 'auto', isRunning: !restoreOff });
      }}
      firstRow={4}
      tabs={[
        {
          label: t('general'),
          content: (
            <div className={styles.general}>
              <div className={styles.picture}>
                <img src={XPLogo} alt="Windows XP" />
                <img src={ComputerIcon} alt="" />
              </div>
              <div>
                <strong>{t('system')}</strong>
                <p>
                  Microsoft Windows XP
                  <br />
                  {t('edition')}
                  <br />
                  Version 2002
                  <br />
                  Service Pack 3
                </p>
                <strong>{t('registeredTo')}</strong>
                <p>
                  {user?.name}
                  <br />
                  55274-640-1011873-23081
                </p>
                <strong>{t('computer')}</strong>
                <p>
                  AMD Athlon(tm) 64
                  <br />
                  Processor 4000+
                  <br />
                  {t('speed')}
                  <br />
                  {t('memory')}
                </p>
              </div>
            </div>
          ),
        },
        {
          label: t('computerName'),
          content: (
            <div className={styles.name}>
              <p>{t('nameDescription')}</p>
              <label>
                <span>{t('description')}</span>
                <Input value={description} maxLength={60} onChange={(event) => setDescription(event.target.value)} />
              </label>
              <p className={styles.example}>{t('example')}</p>
              <label>
                <span>{t('fullName')}</span>
                <Input value={name} maxLength={15} onChange={(event) => setName(event.target.value)} />
              </label>
              <p className={styles.example}>{t('nameRules')}</p>
              <label>
                <span>{t('workgroup')}</span>
                <Input value="MSHOME" readOnly />
              </label>
            </div>
          ),
        },
        {
          label: t('hardware'),
          content: (
            <div className={styles.groups}>
              <Group icon={DevicesIcon} title={t('deviceManager')} text={t('devicesDescription')} button={t('deviceManager')} onClick={launch('devmgmt.msc')} />
              <Group icon={DriversIcon} title={t('drivers')} text={t('driversDescription')} button={t('updates')} onClick={() => openPath(WEB_SITES.windowsUpdate)} />
            </div>
          ),
        },
        {
          label: t('advanced'),
          content: (
            <div className={styles.groups}>
              <p>{t('advancedNote')}</p>
              <Group title={t('performance')} text={t('performanceText')} button={t('settings')} onClick={() => setDialog('performance')} />
              <Group title={t('startup')} text={t('startupText')} button={t('settings')} onClick={() => setDialog('startup')} />
              <div className={styles.end}>
                <Button onClick={() => setDialog('variables')}>{t('variables')}</Button>
              </div>
            </div>
          ),
        },
        {
          label: t('restore'),
          content: (
            <div className={styles.groups}>
              <p>{t('restoreNote')}</p>
              <Checkbox label={t('restoreOff')} checked={restoreOff} onChange={({ target }) => setRestoreOff(target.checked)} />
              <fieldset>
                <legend>{t('drives')}</legend>
                <div className={styles.drive}>
                  <img src={LocalDiskIcon} alt="" />
                  <span>(C:)</span>
                  <span>{t(restoreOff ? 'notMonitored' : 'monitored')}</span>
                </div>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('automaticUpdates'),
          content: (
            <div className={styles.groups}>
              <Group icon={UpdatesIcon} title={t('automaticUpdates')} text={t('automaticNote')} button={t('settings')} onClick={launch('wuaucpl.cpl')} />
            </div>
          ),
        },
        {
          label: t('remote'),
          content: (
            <div className={styles.groups}>
              <p>{t('remoteNote')}</p>
              <fieldset>
                <legend>{t('assistance')}</legend>
                <Checkbox label={t('allowRemote')} checked={remote} onChange={({ target }) => setRemote(target.checked)} />
              </fieldset>
            </div>
          ),
        },
      ]}
    />
    {dialog && <AdvancedDialog windowId={windowId} kind={dialog} onClose={() => setDialog(null)} />}
    </>
  );
};
