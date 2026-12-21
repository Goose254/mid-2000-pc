import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './system.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useComputerStore } from '@/common/stores/computerStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { Input } from '@/components/atoms/Input/Input';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import XPLogo from '@/assets/xp-boot-logo.png';
import ComputerIcon from '@/assets/windows-icons/mycomputer-48.png';

/** Périphériques de la machine, les mêmes que ceux qu'annonce le BIOS. */
const DEVICES: { id: string; names: string[] }[] = [
  { id: 'processors', names: ['AMD Athlon(tm) 64 Processor 4000+'] },
  { id: 'display', names: ['NVIDIA GeForce 7800 GTX'] },
  { id: 'disks', names: ['ST3120026AS', 'PLEXTOR DVDR PX-716A'] },
  { id: 'audio', names: ["Realtek AC'97 Audio"] },
  { id: 'network', names: ['NVIDIA nForce Networking Controller'] },
  { id: 'inputs', names: ['Microsoft Natural Keyboard', 'Microsoft IntelliMouse Explorer'] },
];

/** « Propriétés système ». */
export const SystemPropertiesMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('SystemProperties');
  const user = useCurrentUser();
  const computer = useComputerStore();
  const [name, setName] = useState(computer.name);
  const [description, setDescription] = useState(computer.description);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const cleanName = name.trim().toUpperCase();

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={cleanName !== computer.name || description !== computer.description}
      onApply={() => {
        if (!/^[A-Z0-9-]{1,15}$/.test(cleanName)) return false;
        computer.change({ name: cleanName, description });
        setName(cleanName);
      }}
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
                {t('description')}
                <Input value={description} maxLength={60} onChange={(event) => setDescription(event.target.value)} />
              </label>
              <p className={styles.example}>{t('example')}</p>
              <label>
                {t('fullName')}
                <Input value={name} maxLength={15} onChange={(event) => setName(event.target.value)} />
              </label>
              <p className={styles.example}>{t('nameRules')}</p>
              <label>
                {t('workgroup')}
                <Input value="MSHOME" readOnly />
              </label>
            </div>
          ),
        },
        {
          label: t('hardware'),
          content: (
            <div className={styles.name}>
              <p>{t('devicesDescription')}</p>
              <div className={styles.devices} role="tree" aria-label={t('hardware')}>
                {DEVICES.map(({ id, names }) => {
                  const isOpen = openGroups.includes(id);
                  return (
                    <div key={id} role="treeitem" aria-expanded={isOpen} aria-selected={false}>
                      <button
                        type="button"
                        onClick={() => setOpenGroups(isOpen ? openGroups.filter((other) => other !== id) : [...openGroups, id])}
                      >
                        <span className={styles.toggle}>{isOpen ? '−' : '+'}</span>
                        {t(`device.${id}`)}
                      </button>
                      {isOpen && names.map((device) => <div key={device} className={styles.device}>{device}</div>)}
                    </div>
                  );
                })}
              </div>
            </div>
          ),
        },
      ]}
    />
  );
};
