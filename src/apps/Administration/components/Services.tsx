import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { changeService, serviceState, ServiceId, SERVICES, StartupType, useServicesStore } from '@/common/stores/servicesStore';
import { Button } from '@/components/atoms/Button/Button';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { Select } from '@/components/atoms/Select/Select';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import PropertiesIcon from '@/assets/console/properties.png';
import ServiceIcon from '@/assets/icons/services.svg';
import PauseIcon from '@/assets/icons/service-stop.png';
import RestartIcon from '@/assets/icons/service-restart.png';
import StartIcon from '@/assets/icons/service-start.png';
import { ConsoleFrame, SnapInProps } from './ConsoleFrame';

const STARTUP_TYPES: StartupType[] = ['auto', 'manual', 'disabled'];
/** Le temps que met un service à partir ou à s'arrêter. */
const CONTROL_MS = 1100;

type Work = { id: ServiceId; kind: 'start' | 'stop'; restarts?: boolean };

/** Services (`services.msc`), en vue étendue : la description du service choisi à gauche. */
export const Services: React.FC<SnapInProps> = ({ windowId, tree }) => {
  const { t, i18n } = useTranslation('Administration');
  const states = useServicesStore((store) => store.settings.states);
  const [selected, setSelected] = useState<ServiceId | null>(null);
  const [work, setWork] = useState<Work | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [startup, setStartup] = useState<StartupType | null>(null);

  useEffect(() => {
    if (!work) return;
    const timer = window.setTimeout(() => {
      changeService(work.id, { isRunning: work.kind === 'start' });
      setWork(work.restarts ? { id: work.id, kind: 'start' } : null);
    }, CONTROL_MS);
    return () => window.clearTimeout(timer);
  }, [work]);

  const nameOf = (id: ServiceId) => t(`service.${id}.name`);
  const ids = (Object.keys(SERVICES) as ServiceId[]).sort((a, b) => nameOf(a).localeCompare(nameOf(b), i18n.language));
  const state = selected && serviceState(selected, states);
  const isVital = selected ? 'isVital' in SERVICES[selected] : false;
  const canStart = Boolean(state && !state.isRunning && state.startup !== 'disabled');
  const canStop = Boolean(state?.isRunning && !isVital);
  const control = (kind: Work['kind'], restarts = false) => () => selected && setWork({ id: selected, kind, restarts });
  const openProperties = () => state && setStartup(state.startup);

  const actions = [
    { label: t('services.start'), icon: StartIcon, disabled: !canStart, onClick: control('start') },
    { label: t('services.stop'), icon: PauseIcon, disabled: !canStop, onClick: control('stop') },
    { label: t('services.restart'), icon: RestartIcon, disabled: !canStop, onClick: control('stop', true) },
    null,
    { label: t('console.properties'), icon: PropertiesIcon, isStandard: true, disabled: !selected, onClick: openProperties },
  ];

  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === 'Enter') openProperties();
    if (!step) return;
    event.preventDefault();
    setSelected(ids[Math.min(ids.length - 1, Math.max(0, (selected ? ids.indexOf(selected) : -1) + step))]);
  };

  return (
    <ConsoleFrame windowId={windowId} tree={tree} actions={actions}>
      <div className={styles.servicesHeader}>
        <img src={ServiceIcon} alt="" />
        {t('services.title')}
      </div>
      <div className={styles.extended}>
        <div className={styles.description}>
          {selected && state ? (
            <>
              <strong>{nameOf(selected)}</strong>
              {canStart && <p><button type="button" onClick={control('start')}>{t('services.startLink')}</button> {t('services.theService')}</p>}
              {canStop && <p><button type="button" onClick={control('stop')}>{t('services.stopLink')}</button> {t('services.theService')}</p>}
              {canStop && <p><button type="button" onClick={control('stop', true)}>{t('services.restartLink')}</button> {t('services.theService')}</p>}
              <p>
                {t('services.description')}
                <br />
                {t(`service.${selected}.text`)}
              </p>
            </>
          ) : (
            <p>{t('services.choose')}</p>
          )}
        </div>
        <div className={styles.list} tabIndex={0} onKeyDown={move}>
          <table>
            <thead>
              <tr>
                {['name', 'description', 'state', 'startup', 'account'].map((column) => (
                  <th key={column}>{t(`services.column.${column}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => {
                const { isRunning, startup: type } = serviceState(id, states);
                const definition = SERVICES[id];
                return (
                  <tr
                    key={id}
                    aria-selected={id === selected}
                    onMouseDown={() => setSelected(id)}
                    onDoubleClick={openProperties}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setMenu({ x: event.clientX, y: event.clientY });
                    }}
                  >
                    <td>
                      <img src={ServiceIcon} alt="" />
                      {nameOf(id)}
                    </td>
                    <td title={t(`service.${id}.text`)}>{t(`service.${id}.text`)}</td>
                    <td>{isRunning && t('services.running')}</td>
                    <td>{t(`services.type.${type}`)}</td>
                    <td>{t(`services.account.${'account' in definition ? definition.account : 'system'}`)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {actions.map((action, index) =>
            action ? <MenuItem key={action.label} label={action.label} disabled={action.disabled} primary={index === actions.length - 1} onClick={action.onClick} /> : <MenuSeparator key={index} />
          )}
        </ContextMenu>
      )}
      {work && (
        <Dialog windowId={windowId} title={t('services.control')} onClose={() => setWork(null)}>
          <div className={styles.working}>
            <p>{t(work.kind === 'start' ? 'services.starting' : 'services.stopping')}</p>
            <p>{nameOf(work.id)}</p>
            <div key={work.kind} className={styles.progress}>
              <i style={{ animationDuration: `${CONTROL_MS}ms` }} />
            </div>
            <Button onClick={() => setWork(null)}>{t('services.close')}</Button>
          </div>
        </Dialog>
      )}
      {selected && state && startup && !work && (
        <FormDialog
          windowId={windowId}
          title={t('services.propertiesTitle', { name: nameOf(selected) })}
          onSubmit={() => changeService(selected, { startup })}
          onClose={() => setStartup(null)}
        >
          <dl className={styles.properties}>
            <dt>{t('services.internalName')}</dt>
            <dd>{selected}</dd>
            <dt>{t('services.displayName')}</dt>
            <dd>{nameOf(selected)}</dd>
            <dt>{t('services.description')}</dt>
            <dd>{t(`service.${selected}.text`)}</dd>
            <dt>{t('services.path')}</dt>
            <dd>C:\WINDOWS\system32\svchost.exe -k netsvcs</dd>
            <dt>{t('services.startupType')}</dt>
            <dd>
              <Select aria-label={t('services.startupType')} value={startup} disabled={isVital} onChange={({ target }) => setStartup(target.value as StartupType)}>
                {STARTUP_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`services.type.${type}`)}
                  </option>
                ))}
              </Select>
            </dd>
            <dt>{t('services.status')}</dt>
            <dd>{t(state.isRunning ? 'services.running' : 'services.stopped')}</dd>
          </dl>
          <div className={styles.buttons}>
            <Button type="button" disabled={!canStart} onClick={() => changeService(selected, { isRunning: true })}>{t('services.start')}</Button>
            <Button type="button" disabled={!canStop} onClick={() => changeService(selected, { isRunning: false })}>{t('services.stop')}</Button>
          </div>
        </FormDialog>
      )}
    </ConsoleFrame>
  );
};
