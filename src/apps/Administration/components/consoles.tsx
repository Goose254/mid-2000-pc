import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { Tree } from '@/apps/SystemTools/components/Tree';
import type { EventLog } from '@/common/stores/eventLogStore';
import { useAppsStore } from '@/common/stores/appsStore';
import DefragIcon from '@/assets/icons/defrag.svg';
import DevicesIcon from '@/assets/icons/device-manager.svg';
import DisksIcon from '@/assets/icons/disk-management.svg';
import EventsIcon from '@/assets/icons/event-viewer.svg';
import ManagementIcon from '@/assets/icons/computer-management.svg';
import ServicesIcon from '@/assets/icons/services.svg';
import ToolsIcon from '@/assets/icons/admin-tools.svg';
import LogIcon from '@/assets/windows-icons/file-text-16.png';
import { ConsoleFrame } from './ConsoleFrame';
import { DeviceManager } from './DeviceManager';
import { DiskManagement } from './DiskManagement';
import { EventViewer } from './EventViewer';
import { Services } from './Services';

const LOGS: EventLog[] = ['application', 'security', 'system'];
const CHILDREN: Record<string, string[]> = {
  management: ['tools', 'storage', 'applications'],
  tools: ['events', 'devices'],
  storage: ['defrag', 'disks'],
  applications: ['services'],
  events: LOGS,
};
const ICONS: Record<string, string> = {
  management: ManagementIcon,
  tools: ToolsIcon,
  storage: DisksIcon,
  applications: ToolsIcon,
  events: EventsIcon,
  devices: DevicesIcon,
  disks: DisksIcon,
  defrag: DefragIcon,
  services: ServicesIcon,
};

/** Console à arborescence : ce qui est choisi à gauche s'affiche à droite. */
const TreeConsole: React.FC<SingleWindowProps & { root: string; initial: string; initialOpen: string[] }> = ({ windowId, root, initial, initialOpen }) => {
  const { t } = useTranslation('Administration');
  const [selected, setSelected] = useState(initial);
  const [open, setOpen] = useState(initialOpen);
  const labelOf = (id: string) => (LOGS.includes(id as EventLog) ? t(`events.log.${id}`) : t(`tree.${id}`));
  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id]);
  const tree = (
    <Tree
      nodes={[root]}
      childrenOf={(id) => CHILDREN[id] ?? []}
      labelOf={labelOf}
      iconOf={(id) => ICONS[id] ?? LogIcon}
      open={open}
      selected={selected}
      onSelect={setSelected}
      onToggle={toggle}
    />
  );

  if (LOGS.includes(selected as EventLog)) return <EventViewer key={selected} windowId={windowId} tree={tree} log={selected as EventLog} />;
  if (selected === 'services') return <Services windowId={windowId} tree={tree} />;
  if (selected === 'devices') return <DeviceManager windowId={windowId} tree={tree} />;
  if (selected === 'disks') return <DiskManagement windowId={windowId} tree={tree} />;
  return (
    <ConsoleFrame windowId={windowId} tree={tree}>
      <div className={styles.list}>
        <table>
          <thead>
            <tr>
              <th>{t('console.name')}</th>
            </tr>
          </thead>
          <tbody>
            {(CHILDREN[selected] ?? []).map((id) => (
              <tr
                key={id}
                onDoubleClick={() => {
                  setOpen([...new Set([...open, selected])]);
                  setSelected(id);
                }}
              >
                <td>
                  <img src={ICONS[id] ?? LogIcon} alt="" />
                  {labelOf(id)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {selected === 'defrag' && (
          <p className={styles.empty}>
            <button type="button" onClick={() => useAppsStore.getState().launchApp('dfrg.msc')}>{t('console.openDefrag')}</button>
          </p>
        )}
      </div>
    </ConsoleFrame>
  );
};

/** Gestion de l'ordinateur (`compmgmt.msc`). */
export const ComputerManagementWindow: React.FC<SingleWindowProps> = (props) => (
  <TreeConsole {...props} root="management" initial="management" initialOpen={['management', 'tools', 'storage', 'applications']} />
);
export const EventViewerWindow: React.FC<SingleWindowProps> = (props) => <TreeConsole {...props} root="events" initial="system" initialOpen={['events']} />;
export const ServicesWindow: React.FC<SingleWindowProps> = ({ windowId }) => <Services windowId={windowId} />;
export const DeviceManagerWindow: React.FC<SingleWindowProps> = ({ windowId }) => <DeviceManager windowId={windowId} />;
