import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import { formatDiskSize, drives, fileSystemOf } from '@/apps/Explorer/model';
import { getAppById, getAppName } from '@/apps/registry';
import { TOTAL_PHYSICAL_MEMORY_KB } from '@/apps/TaskManager/utils/processMetrics';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { useFsStore } from '@/common/fs';
import { localAddress } from '@/common/network/machine';
import { useCurrentScreen } from '@/common/screen/useCurrentScreen';
import { useAppsStore } from '@/common/stores/appsStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { DEVICES, driverOf, useDeviceProblems, useDevicesStore } from '@/common/stores/devicesStore';
import { useLanStatus } from '@/common/stores/networkStore';
import { usePrintersStore } from '@/common/stores/printersStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import InfoIcon from '@/assets/icons/system-information.svg';
import FolderIcon from '@/assets/icons/folder.svg';
import { Tree } from './Tree';

const CHILDREN: Record<string, string[]> = {
  summary: ['components', 'software'],
  components: ['display', 'sound', 'network', 'disks', 'printing'],
  software: ['tasks', 'startup', 'variables'],
};
const ORDER = ['summary', ...Object.values(CHILDREN).flat()];

/** Lignes d'une catégorie : un tableau de cellules par ligne, l'en-tête d'abord. */
type Report = Record<string, string[][]>;

/** Informations système (`msinfo32.exe`). */
export const SystemInformationMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('SystemTools', { keyPrefix: 'info' });
  const [selected, setSelected] = useState('summary');
  const [open, setOpen] = useState(['summary']);
  const [dialog, setDialog] = useState<'about' | 'export' | null>(null);
  const instances = useAppsStore((state) => state.instances);
  const computer = useComputerStore((state) => state.name);
  const user = useCurrentUser()?.name ?? '';
  const network = useLanStatus();
  const { printers, defaultId } = usePrintersStore((state) => state.settings);

  const screen = useCurrentScreen();
  const problems = useDeviceProblems();
  const drivers = useDevicesStore((state) => state.settings.drivers);

  const ITEM = [t('item'), t('value')];
  const driverRows = (id: string): string[][] => {
    const driver = driverOf(DEVICES.find((device) => device.id === id)!, drivers);
    return driver ? [[t('driverVersion'), driver.version], [t('driverDate'), new Date(`${driver.date}T00:00:00`).toLocaleDateString(i18n.language)]] : [[t('driverVersion'), t('noDriver')]];
  };
  const megabytes = (value: number) => t('megabytes', { value: value.toLocaleString(i18n.language, { maximumFractionDigits: 2 }) });
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const report: Report = {
    summary: [
      ITEM,
      [t('os'), t('osValue')],
      ['Version', '5.1.2600 Service Pack 3 Build 2600'],
      [t('osMaker'), 'Microsoft Corporation'],
      [t('computer'), computer],
      [t('type'), 'X86-based PC'],
      [t('processor'), 'x86 Family 15 Model 55 Stepping 2 AuthenticAMD ~2400 MHz'],
      ['BIOS', 'Award Software International, Inc. F9, 21/06/2005'],
      [t('windowsFolder'), 'C:\\WINDOWS'],
      [t('systemFolder'), 'C:\\WINDOWS\\system32'],
      [t('boot'), '\\Device\\HarddiskVolume1'],
      [t('language'), i18n.language.startsWith('en') ? 'United States' : 'France'],
      [t('user'), `${computer}\\${user}`],
      [t('zone'), zone],
      [t('memory'), megabytes(TOTAL_PHYSICAL_MEMORY_KB / 1024)],
      [t('virtualMemory'), megabytes(2048)],
    ],
    components: [ITEM],
    display: [
      ITEM,
      [t('name'), screen.isBasic ? 'VgaSave' : 'NVIDIA GeForce 7800 GTX'],
      [t('adapterMemory'), megabytes(256)],
      [t('resolution'), t('resolutionValue', { width: window.innerWidth, height: window.innerHeight, depth: screen.bits })],
      ...driverRows('gpu'),
    ],
    sound: [ITEM, [t('name'), "Realtek AC'97 Audio"], [t('maker'), 'Realtek'], [t('state'), problems['sound-card'] ? t('error', { code: problems['sound-card'] }) : 'OK'], ...driverRows('sound-card')],
    network: [
      ITEM,
      [t('name'), 'NVIDIA nForce Networking Controller'],
      [t('state'), t(`lan.${network}`)],
      [t('address'), network === 'connected' ? localAddress() : '0.0.0.0'],
      ['DHCP', t('yes')],
      ...driverRows('nic'),
    ],
    disks: [
      ITEM,
      ...drives().flatMap((drive) => {
        const { id, totalBytes, freeBytes } = drive;
        return [
        [t('drive'), `${id}:`],
        ...(totalBytes ? [[t('fileSystem'), fileSystemOf(drive)], [t('size'), formatDiskSize(totalBytes)], [t('free'), formatDiskSize(freeBytes ?? 0)]] : [[t('state'), t('notReady')]]),
        ];
      }),
    ],
    printing: [[t('name'), t('driver'), t('port'), t('default')], ...printers.map(({ id, name, model, port }) => [name, model, port, t(id === defaultId ? 'yes' : 'no')])],
    software: [ITEM],
    tasks: [
      [t('name'), t('path'), 'PID'],
      ...instances.map(({ appId, pid }, index) => {
        const app = getAppById(appId);
        return [app ? `${appId} (${getAppName(app)})` : appId, `c:\\windows\\system32\\${appId}`, String(1200 + index * 84 + (pid.length % 4) * 4)];
      }),
    ],
    startup: [[t('program'), t('command'), t('user')], ['ctfmon.exe', 'c:\\windows\\system32\\ctfmon.exe', `${computer}\\${user}`]],
    variables: [
      [t('variable'), t('value')],
      ['ComSpec', '%SystemRoot%\\system32\\cmd.exe'],
      ['OS', 'Windows_NT'],
      ['Path', '%SystemRoot%\\system32;%SystemRoot%;%SystemRoot%\\System32\\Wbem'],
      ['PATHEXT', '.COM;.EXE;.BAT;.CMD;.VBS;.JS'],
      ['PROCESSOR_ARCHITECTURE', 'x86'],
      ['TEMP', '%USERPROFILE%\\Local Settings\\Temp'],
      ['windir', '%SystemRoot%'],
    ],
  };
  const [columns, ...rows] = report[selected];

  const exportReport = (path: string) => {
    const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' }).format(systemNow());
    const sections = ORDER.map((id) => `[${t(`category.${id}`)}]\n\n${report[id].map((cells) => cells.join('\t')).join('\n')}`);
    useFsStore.getState().writeFile(path, `${t('reportTitle', { date })}\n\n${sections.join('\n\n')}\n`);
    tried('informations-systeme-export');
  };

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('export'), onClick: () => setDialog('export') },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          { label: t('edit'), items: [{ label: t('copy'), info: 'Ctrl+C', onClick: () => void navigator.clipboard?.writeText(report[selected].map((cells) => cells.join('\t')).join('\n')).catch(() => undefined) }] },
          { label: t('helpMenu'), items: [{ label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div className={styles.panes}>
        <Tree
          nodes={['summary']}
          childrenOf={(id) => CHILDREN[id] ?? []}
          labelOf={(id) => t(`category.${id}`)}
          iconOf={(id) => (CHILDREN[id] ? InfoIcon : FolderIcon)}
          open={open}
          selected={selected}
          onSelect={setSelected}
          onToggle={(id) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id])}
        />
        <div className={styles.table}>
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, index) => (
                <tr key={index}>
                  {cells.map((cell, position) => (
                    <td key={position}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={InfoIcon} onClose={() => setDialog(null)} />}
      {dialog === 'export' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialDirectory={SPECIAL_PATHS.myDocuments}
          filters={[{ label: t('textFiles'), extensions: ['txt'] }]}
          onSelect={(path) => {
            exportReport(/\.\w+$/.test(path) ? path : `${path}.txt`);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};
