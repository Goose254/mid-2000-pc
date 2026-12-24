import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { fileIconSet, pickIcon } from '@/apps/Explorer/model';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { changeService, serviceState, ServiceId, SERVICES, useServicesStore } from '@/common/stores/servicesStore';
import { useStartupStore } from '@/common/stores/startupStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { BOOT_FLAGS, BOOT_INI_PATH, bootTimeout, hasBootFlag, setBootFlag, setBootTimeout } from '@/common/bootIni';
import { tried } from '@/common/tips/triedStore';

const SERVICE_IDS = Object.keys(SERVICES) as ServiceId[];
const isVital = (id: ServiceId): boolean => 'isVital' in SERVICES[id];
/** Coché dans l'Utilitaire : le service n'est pas désactivé. */
const enabledServices = (): ServiceId[] => SERVICE_IDS.filter((id) => serviceState(id).startup !== 'disabled');
const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((item) => b.includes(item));

/** Utilitaire de configuration système (`msconfig.exe`). */
export const SystemConfigurationWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Administration');
  const fs = useFsStore.getState();
  useServicesStore((state) => state.settings.states);
  const startupSettings = useStartupStore();
  const savedServices = enabledServices();
  const savedBoot = fs.exists(BOOT_INI_PATH) ? fs.readFile(BOOT_INI_PATH) : '';
  const [services, setServices] = useState(savedServices);
  const [boot, setBoot] = useState(savedBoot);
  const [disabled, setDisabled] = useState(startupSettings.settings.disabled);
  const [asksRestart, setAsksRestart] = useState(false);

  const items = fs.exists(SPECIAL_PATHS.startup) ? fs.readDir(SPECIAL_PATHS.startup) : [];
  const nameOf = (id: ServiceId) => t(`service.${id}.name`);
  const sorted = [...SERVICE_IDS].sort((a, b) => nameOf(a).localeCompare(nameOf(b), i18n.language));
  const normal = SERVICE_IDS.filter((id) => (SERVICES[id].startup as string) !== 'disabled');
  const vital = SERVICE_IDS.filter(isVital);
  const mode = same(services, normal) && disabled.length === 0 ? 'normal' : same(services, vital) && items.every(({ name }) => disabled.includes(name)) ? 'diagnostic' : 'selective';
  const hasChanges = !same(services, savedServices) || boot !== savedBoot || !same(disabled, startupSettings.settings.disabled);

  const choose = (next: 'normal' | 'diagnostic') => () => {
    setServices(next === 'normal' ? normal : vital);
    setDisabled(next === 'normal' ? [] : items.map(({ name }) => name));
  };
  const save = () => {
    for (const id of SERVICE_IDS) {
      const isOn = services.includes(id);
      if (isOn === savedServices.includes(id)) continue;
      const { startup } = SERVICES[id] as { startup: 'auto' | 'manual' | 'disabled' };
      changeService(id, { startup: isOn ? (startup === 'disabled' ? 'manual' : startup) : 'disabled' });
    }
    if (boot !== savedBoot) fs.writeFile(BOOT_INI_PATH, boot);
    if (/\/sos/i.test(boot)) tried('msconfig-sos');
    startupSettings.change({ disabled });
  };
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  return (
    <>
      <SheetWindow
        windowId={windowId}
        hasChanges={hasChanges}
        onApply={() => {
          if (!hasChanges) return;
          save();
          setAsksRestart(true);
          return false;
        }}
        tabs={[
          {
            label: t('config.general'),
            content: (
              <fieldset className={styles.selection}>
                <legend>{t('config.selection')}</legend>
                <Radio name="startup" label={t('config.normal')} checked={mode === 'normal'} onChange={choose('normal')} />
                <Radio name="startup" label={t('config.diagnostic')} checked={mode === 'diagnostic'} onChange={choose('diagnostic')} />
                <Radio name="startup" label={t('config.selective')} checked={mode === 'selective'} onChange={() => setServices(savedServices)} />
                <div>
                  <Checkbox label={t('config.loadServices')} checked={services.length > vital.length} onChange={({ target }) => setServices(target.checked ? normal : vital)} />
                  <Checkbox
                    label={t('config.loadStartup')}
                    checked={items.some(({ name }) => !disabled.includes(name))}
                    disabled={items.length === 0}
                    onChange={({ target }) => setDisabled(target.checked ? [] : items.map(({ name }) => name))}
                  />
                  <Radio label={t('config.originalBoot')} checked={boot === savedBoot} onChange={() => setBoot(savedBoot)} />
                </div>
              </fieldset>
            ),
          },
          {
            label: 'BOOT.INI',
            content: (
              <div className={styles.boot}>
                <pre tabIndex={0}>{boot || t('config.noBoot')}</pre>
                <div>
                  <fieldset>
                    <legend>{t('config.bootOptions')}</legend>
                    {BOOT_FLAGS.map((flag) => (
                      <Checkbox key={flag} label={flag} disabled={!boot} checked={hasBootFlag(boot, flag)} onChange={({ target }) => setBoot(setBootFlag(boot, flag, target.checked))} />
                    ))}
                  </fieldset>
                  <label>
                    {t('config.timeout')}
                    <Input type="number" min={3} max={999} disabled={!boot} value={bootTimeout(boot)} onChange={({ target }) => setBoot(setBootTimeout(boot, Number(target.value)))} />
                    {t('config.seconds')}
                  </label>
                </div>
              </div>
            ),
          },
          {
            label: t('config.services'),
            content: (
              <div className={styles.checklist}>
                <div className={styles.list}>
                  <table>
                    <thead>
                      <tr>
                        <th>{t('config.service')}</th>
                        <th>{t('config.essential')}</th>
                        <th>{t('config.maker')}</th>
                        <th>{t('services.column.state')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((id) => (
                        <tr key={id}>
                          <td>
                            <Checkbox
                              label={nameOf(id)}
                              checked={services.includes(id)}
                              disabled={isVital(id)}
                              onChange={({ target }) => setServices(target.checked ? [...services, id] : services.filter((other) => other !== id))}
                            />
                          </td>
                          <td>{isVital(id) && t('config.yes')}</td>
                          <td>Microsoft Corporation</td>
                          <td>{t(serviceState(id).isRunning ? 'services.running' : 'services.stopped')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className={styles.buttons}>
                  <Button onClick={() => setServices(SERVICE_IDS)}>{t('config.enableAll')}</Button>
                  <Button onClick={() => setServices(vital)}>{t('config.disableAll')}</Button>
                </div>
              </div>
            ),
          },
          {
            label: t('config.startup'),
            content: (
              <div className={styles.checklist}>
                <div className={styles.list}>
                  <table>
                    <thead>
                      <tr>
                        <th>{t('config.item')}</th>
                        <th>{t('config.command')}</th>
                        <th>{t('config.location')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(({ name, path, type }) => (
                        <tr key={path}>
                          <td>
                            <Checkbox
                              label={
                                <>
                                  {type === 'file' && <img src={pickIcon(fileIconSet(path), 16)} alt="" />}
                                  {name.replace(/\.lnk$/i, '')}
                                </>
                              }
                              checked={!disabled.includes(name)}
                              onChange={({ target }) => setDisabled(target.checked ? disabled.filter((other) => other !== name) : [...disabled, name])}
                            />
                          </td>
                          <td>{/\.lnk$/i.test(name) ? fs.readFile(path) : path}</td>
                          <td>Startup</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {items.length === 0 && <p className={styles.empty}>{t('config.noItem')}</p>}
                </div>
                <div className={styles.buttons}>
                  <Button disabled={items.length === 0} onClick={() => setDisabled([])}>{t('config.enableAll')}</Button>
                  <Button disabled={items.length === 0} onClick={() => setDisabled(items.map(({ name }) => name))}>{t('config.disableAll')}</Button>
                </div>
              </div>
            ),
          },
        ]}
      />
      {asksRestart && (
        <MessageBox
          windowId={windowId}
          title={t('config.title')}
          icon="info"
          message={t('config.mustRestart')}
          confirmLabel={t('config.restart')}
          onConfirm={() => {
            close();
            useSystemStore.getState().requestRestart();
          }}
          cancelLabel={t('config.exitOnly')}
          onCancel={close}
        />
      )}
    </>
  );
};
