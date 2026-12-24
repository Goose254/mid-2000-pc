import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { canRollBack, rollBackDriver } from '@/common/drivers/install';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { Device, DeviceClass } from '@/common/stores/deviceCatalog';
import { useDiskPolicyStore } from '@/common/stores/diskPolicyStore';
import { usePortsStore } from '@/common/stores/portsStore';
import { setDeviceEnabled, setDevicePower, useDeviceProblems, useDevicesStore } from '@/common/stores/devicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import ResourceIcon from '@/assets/icons/device-resources.svg';
import { driverPath, enumeratorOf, fileVersion, hardwareIds, instanceId, signerOf } from '../devices/deviceDetails';
import { CLASS_ICONS } from '../devices/deviceIcons';
import { useDeviceTexts, useInstalledDevice } from '../devices/useDeviceTexts';
import { ParallelPage } from './ParallelPage';
import { PolicyPage } from './PolicyPage';
import { RestartQuestion } from './RestartQuestion';
import { SerialPage } from './SerialPage';
import { UninstallDialog } from './UninstallDialog';

const PAGE: [number, number] = [402, 354];
const DETAILS = ['instance', 'hardware', 'service', 'enumerator'] as const;

/** Icône et nom, en haut de chaque page. */
const Heading: React.FC<{ name: DeviceClass; children: React.ReactNode }> = ({ name, children }) => (
  <>
    <At box={[10, 11, 32, 32]}><img src={CLASS_ICONS[name]} alt="" width={32} height={32} /></At>
    <At box={[56, 15, 330, 26]}>{children}</At>
  </>
);

const DriverFilesDialog: React.FC<{ windowId: string; device: Device; onClose: () => void }> = ({ windowId, device, onClose }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.files' });
  const { t: tDriver } = useTranslation('Administration', { keyPrefix: 'devices.driver' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { nameOf } = useDeviceTexts();
  const [selected, setSelected] = useState(device.files[0]);
  const { provider } = device.driver;
  const facts = [
    ['provider', provider === 'Microsoft' ? 'Microsoft Corporation' : provider],
    ['version', fileVersion(device)],
    ['copyright', provider === 'Microsoft' ? t('microsoftCopyright') : `© ${provider}`],
  ] as const;
  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={onClose}>
      <DialogPage isDialog size={[375, 406]}>
        <Heading name={device.class}>{nameOf(device)}</Heading>
        <At box={[10, 62, 340]}>{t('list')}</At>
        <At box={[10, 80, 352, 130]}>
          <DetailsList label={t('list')} columns={[{}]} rows={device.files.map((file) => ({ id: file, cells: [driverPath(file)] }))} selected={selected} onSelect={setSelected} />
        </At>
        {facts.map(([key, value], index) => (
          <React.Fragment key={key}>
            <At box={[10, 218 + index * 26, 110]}>{t(key)}</At>
            <At box={[123, 218 + index * 26, 240]}>{value}</At>
          </React.Fragment>
        ))}
        <At box={[10, 296, 112]}>{tDriver('signer')}</At>
        <At box={[123, 296, 240]}>{signerOf(device) ?? tDriver('unsigned')}</At>
        <At box={[288, 370, 75, 23]}><Button data-autofocus="" onClick={onClose}>{tDialog('ok')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};

interface DeviceSheetProps {
  windowId: string;
  device: Device;
  onUpdate: () => void;
  onRemoved: () => void;
  onClose: () => void;
}

/** Propriétés d'un périphérique : les pages de `devmgr.dll`, et « Ressources » de `setupapi.dll`. */
export const DeviceSheet: React.FC<DeviceSheetProps> = ({ windowId, device: product, onUpdate, onRemoved, onClose }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { nameOf, classOf, makerOf, dateOf, locationOf } = useDeviceTexts();
  const device = useInstalledDevice(product);
  const problem = useDeviceProblems()[device.id];
  const isDisabled = problem === 22;
  const isSafeMode = useSystemStore((state) => state.isSafeMode);
  const power = useDevicesStore((state) => state.settings.power[device.id]) ?? { off: true, wake: device.class === 'network' };
  const [usage, setUsage] = useState(isDisabled ? 'off' : 'on');
  const [saving, setSaving] = useState(power);
  const ports = usePortsStore();
  const [serial, setSerial] = useState(ports.settings.com1);
  const [parallel, setParallel] = useState(ports.settings.lpt1);
  const policies = useDiskPolicyStore();
  const isKey = device.id === 'usb-disk';
  const [policy, setPolicy] = useState({ isCached: !isKey || policies.settings.isKeyCached, hasDiskCache: policies.settings.hasDiskCache });
  const [detail, setDetail] = useState<(typeof DETAILS)[number]>('instance');
  const [chosen, setChosen] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'files' | 'noFiles' | 'noBackup' | 'rollback' | 'uninstall' | 'restart' | null>(null);
  const close = () => setDialog(null);
  const troubleshoot = () => openHelp('hardware');

  const driver = [
    ['provider', device.driver.provider || t('unknown')],
    ['date', dateOf(device)],
    ['version', device.driver.version || t('driver.unavailable')],
    ['signer', signerOf(device) ?? t('driver.unsigned')],
  ] as const;
  const commands = [
    { key: 'details', y: 172, label: t('driver.details'), onClick: () => setDialog(device.files.length > 0 ? 'files' : 'noFiles') },
    { key: 'update', y: 218, label: t('update'), onClick: onUpdate },
    { key: 'rollback', y: 263, label: t('driver.rollback'), onClick: () => setDialog(canRollBack(device) ? 'rollback' : 'noBackup') },
    { key: 'uninstall', y: 309, label: t('uninstall'), disabled: device.isVital, onClick: () => setDialog('uninstall') },
  ];
  const values: Record<(typeof DETAILS)[number], string[]> = {
    instance: [instanceId(device)],
    hardware: hardwareIds(device),
    service: device.service ? [device.service] : [],
    enumerator: [enumeratorOf(device)],
  };
  const hasPower = !isDisabled && (['network', 'keyboards', 'mice'].includes(device.class) || device.id.startsWith('usb-hub'));

  return (
    <>
      <SheetDialog
        windowId={windowId}
        title={t('propertiesTitle', { name: nameOf(device), interpolation: { escapeValue: false } })}
        width={405}
        panelHeight={device.class === 'disks' ? 378 : 357}
        hasNoApply
        hasChanges
        onApply={() => {
          if (!device.isVital && (usage === 'on') === isDisabled) setDeviceEnabled(device.id, usage === 'on');
          if (hasPower) setDevicePower(device.id, saving);
          if (device.id === 'com1') ports.change({ com1: serial });
          if (device.id === 'lpt1') ports.change({ lpt1: parallel });
          if (device.class === 'disks') policies.change(isKey ? { isKeyCached: policy.isCached } : { hasDiskCache: policy.hasDiskCache });
        }}
        onClose={onClose}
        tabs={[
          {
            label: t('general'),
            content: (
              <DialogPage size={PAGE}>
                <Heading name={device.class}>{nameOf(device)}</Heading>
                <At box={[10, 63, 114]}>{t('type')}</At>
                <At box={[126, 63, 264]}>{classOf(device.class)}</At>
                <At box={[10, 86, 114]}>{t('maker')}</At>
                <At box={[126, 86, 264]}>{makerOf(device)}</At>
                <At box={[10, 109, 114]}>{t('location.label')}</At>
                <At box={[126, 109, 264]}>{locationOf(device)}</At>
                <PageGroup box={[10, 135, 380, 162]} label={t('status')}>
                  <At box={[21, 156, 358, 99]} className={styles.readOnly}>
                    <textarea readOnly aria-label={t('status')} value={isSafeMode ? t('safeMode') : problem ? t(`problems.${problem}`) : t('works')} />
                  </At>
                  <At box={[229, 265, 150, 24]}>
                    <Button
                      onClick={() => {
                        if (!problem) troubleshoot();
                        else if (problem === 14) setDialog('restart');
                        else if (problem !== 22) onUpdate();
                        else {
                          setDeviceEnabled(device.id, true);
                          setUsage('on');
                        }
                      }}
                    >
                      {t(problem ? `solutions.${problem}` : 'troubleshoot')}
                    </Button>
                  </At>
                </PageGroup>
                <At box={[10, 306, 380]}>{t('usage')}</At>
                <At box={[10, 322, 380]}>
                  <Select aria-label={t('usage')} value={usage} disabled={device.isVital} onChange={({ target }) => setUsage(target.value)}>
                    <option value="on">{t('useOn')}</option>
                    <option value="off">{t('useOff')}</option>
                  </Select>
                </At>
              </DialogPage>
            ),
          },
          ...(device.id === 'com1' ? [{ label: t('serial.tab'), content: <SerialPage windowId={windowId} port={serial} onChange={setSerial} /> }] : []),
          ...(device.id === 'lpt1' ? [{ label: t('serial.tab'), content: <ParallelPage port={parallel} onChange={setParallel} /> }] : []),
          ...(device.class === 'disks' ? [{ label: t('policies.tab'), content: <PolicyPage isRemovable={isKey} draft={policy} onChange={setPolicy} /> }] : []),
          {
            label: t('driver.tab'),
            content: (
              <DialogPage size={PAGE}>
                <Heading name={device.class}>{nameOf(device)}</Heading>
                {driver.map(([key, value], index) => (
                  <React.Fragment key={key}>
                    <At box={[56, 63 + index * 23, 112]}>{t(`driver.${key}`)}</At>
                    <At box={[172, 63 + index * 23, 222]}>{value}</At>
                  </React.Fragment>
                ))}
                {commands.map(({ key, y, label, disabled, onClick }) => (
                  <React.Fragment key={key}>
                    <At box={[10, y, 164, 24]}><Button disabled={disabled} onClick={onClick}>{label}</Button></At>
                    <At box={[183, y - 1, 210]}>{t(`driver.${key}Note`)}</At>
                  </React.Fragment>
                ))}
              </DialogPage>
            ),
          },
          {
            label: t('details.tab'),
            content: (
              <DialogPage size={PAGE}>
                <Heading name={device.class}>{nameOf(device)}</Heading>
                <At box={[10, 58, 380]}>
                  <Select aria-label={t('details.tab')} value={detail} onChange={({ target }) => setDetail(target.value as typeof detail)}>
                    {DETAILS.filter((key) => values[key].length > 0).map((key) => <option key={key} value={key}>{t(`details.${key}`)}</option>)}
                  </Select>
                </At>
                <At box={[10, 94, 380, 248]}>
                  <DetailsList label={t(`details.${detail}`)} columns={[{}]} rows={values[detail].map((value) => ({ id: value, cells: [value] }))} selected={chosen} onSelect={setChosen} />
                </At>
              </DialogPage>
            ),
          },
          ...(device.resources
            ? [{
                label: t('resources.tab'),
                content: (
                  <DialogPage size={PAGE}>
                    <Heading name={device.class}>{nameOf(device)}</Heading>
                    {isDisabled ? (
                      <At box={[10, 75, 380]}>{t('resources.noneUsed')}</At>
                    ) : (
                      <>
                        <At box={[10, 57, 380]}>{t('resources.settings')}</At>
                        <At box={[10, 75, 380, 82]}>
                          <DetailsList
                            label={t('resources.settings')}
                            columns={[{ label: t('resources.type'), width: 190 }, { label: t('resources.value') }]}
                            rows={device.resources.map(([kind, value]) => ({
                              id: `${kind}:${value}`,
                              icon: ResourceIcon,
                              cells: [t(`ranges.${kind}`), kind === 'irq' || kind === 'dma' ? value.padStart(2, '0') : value],
                            }))}
                            selected={chosen}
                            onSelect={setChosen}
                          />
                        </At>
                        <At box={[10, 167, 118]}>{t('resources.basedOn')}</At>
                        <At box={[130, 164, 260]}><Select disabled aria-label={t('resources.basedOn')}><option>{t('resources.current')}</option></Select></At>
                        <At box={[132, 194, 258]}><Checkbox disabled readOnly checked label={t('resources.automatic')} /></At>
                        <At box={[240, 219, 150, 23]}><Button disabled>{t('resources.change')}</Button></At>
                        <At box={[10, 250, 380]}>{t('resources.conflicts')}</At>
                        <At box={[10, 268, 380, 75]} className={styles.readOnly}><textarea readOnly aria-label={t('resources.conflicts')} value={t('resources.noConflict')} /></At>
                      </>
                    )}
                  </DialogPage>
                ),
              }]
            : []),
          ...(hasPower
            ? [{
                label: t('power.tab'),
                content: (
                  <DialogPage size={PAGE}>
                    <Heading name={device.class}>{nameOf(device)}</Heading>
                    <At box={[10, 62, 385]}><Checkbox label={t('power.off')} checked={saving.off} onChange={({ target }) => setSaving({ ...saving, off: target.checked })} /></At>
                    <At box={[10, 88, 385]}><Checkbox label={t('power.wake')} checked={saving.wake} onChange={({ target }) => setSaving({ ...saving, wake: target.checked })} /></At>
                  </DialogPage>
                ),
              }]
            : []),
        ]}
      />
      {dialog === 'files' && <DriverFilesDialog windowId={windowId} device={device} onClose={close} />}
      {dialog === 'uninstall' && <UninstallDialog windowId={windowId} device={device} onRemoved={onRemoved} onClose={close} />}
      {dialog === 'noFiles' && <MessageBox windowId={windowId} title={nameOf(device)} icon="info" message={t('driver.noFiles')} confirmLabel={tDialog('ok')} onConfirm={close} />}
      {dialog === 'restart' && <RestartQuestion windowId={windowId} onClose={close} />}
      {dialog === 'rollback' && (
        <MessageBox
          windowId={windowId}
          title={t('driver.rollback')}
          icon="question"
          message={t('driver.confirmRollback')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => setDialog(rollBackDriver(device) ? 'restart' : null)}
          cancelLabel={tDialog('no')}
          onCancel={close}
        />
      )}
      {dialog === 'noBackup' && (
        <MessageBox
          windowId={windowId}
          title={t('driver.rollback')}
          icon="question"
          message={t('driver.noBackup')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            close();
            troubleshoot();
          }}
          cancelLabel={tDialog('no')}
          onCancel={close}
        />
      )}
    </>
  );
};

/** Propriétés d'une catégorie : son nom, rien de plus. */
export const ClassSheet: React.FC<{ windowId: string; name: DeviceClass; onClose: () => void }> = ({ windowId, name, onClose }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices' });
  const { classOf } = useDeviceTexts();
  return (
    <SheetDialog
      windowId={windowId}
      title={t('propertiesTitle', { name: classOf(name), interpolation: { escapeValue: false } })}
      width={405}
      panelHeight={357}
      hasNoApply
      hasChanges={false}
      onApply={() => undefined}
      onClose={onClose}
      tabs={[{ label: t('general'), content: <DialogPage size={PAGE}><Heading name={name}>{classOf(name)}</Heading></DialogPage> }]}
    />
  );
};
