import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { readMachine } from '@/apps/Performance/monitor';
import { TOTAL_PHYSICAL_MEMORY_KB } from '@/apps/TaskManager/utils/processMetrics';
import { useComputerStore } from '@/common/stores/computerStore';
import { useScreenStore } from '@/common/screen/screenStore';
import { useCurrentScreen } from '@/common/screen/useCurrentScreen';
import { DEVICES, driverOf, useDeviceProblems, useDevicesStore } from '@/common/stores/devicesStore';
import { systemDate } from '@/common/utils/systemClock';
import files from './files.json';
import type { Section } from './report';
import { isAccelerated, useDxDiagStore } from './settings';

/** Version de l'outil : celle de ses fichiers sur le CD. */
export const VERSION = '5.03.2600.5512';
const DIRECTX = 'DirectX 9.0c (4.09.0000.0904)';

const nameOf = (id: string): string => DEVICES.find((device) => device.id === id)?.name ?? '';

export interface InputDevice {
  name: string;
  bus: 'usb' | 'ps2' | 'gameport';
  vendor: string;
  product: string;
  matching: string;
  service: string;
}

/** Claviers et souris du Gestionnaire de périphériques, avec leurs numéros de fabricant. */
const INPUTS: InputDevice[] = [
  { name: nameOf('mouse'), bus: 'usb', vendor: '0x045E', product: '0x0095', matching: 'usb\\vid_045e&pid_0095', service: 'HidUsb' },
  { name: nameOf('keyboard'), bus: 'ps2', vendor: '', product: '', matching: '*pnp0303', service: 'i8042prt' },
];

/** Fournisseurs de DirectPlay 8, tous dans `dpnet.dll`. */
const PROVIDERS = ['modem', 'serial', 'ipx', 'tcp'] as const;
const PROVIDER_FILE = 'dpnet.dll';

/** Tout ce que l'outil sait de l'ordinateur, prêt à être affiché ou enregistré. */
export const useMachine = () => {
  const { t, i18n } = useTranslation('DxDiag');
  const computer = useComputerStore((state) => state.name);
  const drivers = useDevicesStore((state) => state.settings.drivers);
  const problems = useDeviceProblems();
  const screen = useCurrentScreen();
  const rate = useScreenStore((store) => store.settings.refresh);
  const { settings } = useDxDiagStore();
  const { disabled, refresh, soundLevel, checksWhql } = settings;
  const [commit] = useState(() => readMachine().metrics);
  const { language } = i18n;

  const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(language);
  const version = (id: string) => files.find(({ name }) => name === id)?.version ?? '';
  const whql = checksWhql ? t('yes') : t('na');
  const state = (id: Parameters<typeof isAccelerated>[0]) => (isAccelerated(id, disabled) ? t('state.on') : id !== 'draw' && id !== 'music' && disabled.includes('draw') ? t('state.none') : t('state.off'));
  const usedMegabytes = Math.round(commit.commitTotalKo / 1024);

  const gpu = driverOf(DEVICES.find(({ id }) => id === 'gpu')!, drivers);
  const card = driverOf(DEVICES.find(({ id }) => id === 'sound-card')!, drivers);
  /** « 5.10.0.5890 » devient « 5.10.0000.5890 ». */
  const padded = (number: string) => number.split('.').map((part, index) => (index < 2 ? part : part.padStart(4, '0'))).join('.');

  const system = {
    date: systemDate().toLocaleString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    computer,
    os: t('system.osBuild', { name: t('system.osValue'), pack: ' Service Pack 3', major: '5', minor: '1', build: '2600' }),
    language: t('system.languageValue', { name: t('system.languageName'), region: t('system.languageName') }),
    maker: 'ASUSTeK Computer INC.',
    model: 'A8N-SLI Premium',
    bios: 'Award Software International, Inc. F9',
    processor: 'AMD Athlon(tm) 64 Processor 4000+, MMX, 3DNow, ~2.4GHz',
    memory: `${TOTAL_PHYSICAL_MEMORY_KB / 1024}MB RAM`,
    pageFile: t('system.pageFileValue', { used: usedMegabytes, free: Math.round(commit.commitLimitKo / 1024) - usedMegabytes }),
    directx: DIRECTX,
  };
  const display = {
    name: screen.isBasic || !gpu ? 'VgaSave' : nameOf('gpu'),
    maker: screen.isBasic ? t('na') : 'NVIDIA',
    chip: screen.isBasic ? t('na') : 'GeForce 7800 GTX',
    dac: t('display.dacValue'),
    memory: '256.0 MB',
    mode: `${window.innerWidth} x ${window.innerHeight} (${screen.bits} bit) (${refresh ?? rate}Hz)`,
    monitor: t('display.monitorValue'),
    driver: screen.isBasic || !gpu ? 'vga.dll' : 'nv4_disp.dll',
    version: screen.isBasic || !gpu ? `5.01.2600.0000 (${t('files.en')})` : `6.14.0010.${gpu.version.replace(/\./g, '')} (${t('files.en')})`,
    date: day(gpu && !screen.isBasic ? gpu.date : '2001-08-23'),
    whql: checksWhql && gpu && !gpu.isSigned ? t('no') : whql,
    miniVdd: screen.isBasic ? 'vga.sys' : 'nv4_mini.sys',
    vdd: t('na'),
    ddi: t('display.orHigher', { value: 9 }),
  };
  const sound = !card || problems['sound-card']
    ? null
    : {
        name: nameOf('sound-card'),
        deviceId: 'PCI\\VEN_10DE&DEV_0059&SUBSYS_812A1043&REV_A2',
        makerId: '1',
        productId: '100',
        type: 'WDM',
        default: t('yes'),
        driverName: 'ALCXWDM.SYS',
        driverVersion: `${padded(card.version)} (${t('files.en')})`,
        driverDate: day(card.date),
        whql,
        otherFiles: 'ALSNDMGR.CPL, SOUNDMAN.EXE',
        provider: 'Realtek Semiconductor Corp.',
      };
  const ports = [
    ...(sound ? [{ id: 'mapper', kind: 'software', kernel: false, dls: false }, { id: 'wavetable', kind: 'software', kernel: true, dls: false }] : []),
    { id: 'synthesizer', kind: 'software', kernel: false, dls: true },
  ].map(({ id, kind, kernel, dls }) => ({
    id,
    name: t(`music.${id}`),
    cells: [t(`music.${id}`), t(`music.${kind}`), t(kernel ? 'yes' : 'no'), t('music.output'), t(dls ? 'yes' : 'no'), t('no'), t(id === 'synthesizer' ? 'yes' : 'no')],
  }));
  const inputs = [
    { id: 'mouse', cells: [t('input.mouse'), t('input.attached'), '0', t('na'), t('na'), t('na')] },
    { id: 'keyboard', cells: [t('input.keyboard'), t('input.attached'), '0', t('na'), t('na'), t('na')] },
  ];
  const providers = PROVIDERS.map((id) => ({ id, cells: [t(`network.${id}`), t('network.ok'), PROVIDER_FILE, version(PROVIDER_FILE)] }));
  const rows = files.map(({ name, version: number, language: code, date, size }) => ({
    id: name,
    cells: [name, number, `${t('files.final')} ${t('files.retail')}`, t(`files.${code}`), day(date), size.toLocaleString(language).replace(/\u202f/g, '\u00a0')],
  }));

  /** Rapport enregistré : ses titres restent en anglais dans toutes les langues de Windows. */
  const sections = (notes: Record<string, string>): Section[] => [
    {
      title: 'System Information',
      tag: 'SystemInformation',
      items: [[
        ['Time of this report', systemDate().toLocaleString(language)], ['Machine name', system.computer], ['Operating System', system.os], ['Language', system.language],
        ['System Manufacturer', system.maker], ['System Model', system.model], ['BIOS', system.bios], ['Processor', system.processor], ['Memory', system.memory],
        ['Page File', system.pageFile], ['Windows Dir', 'C:\\WINDOWS'], ['DirectX Version', system.directx], ['DxDiag Version', `${VERSION} 32bit Unicode`],
      ]],
    },
    { title: 'DxDiag Notes', tag: 'DxDiagNotes', items: [[['DirectX Files Tab', notes.files], ['Display Tab', notes.display], ['Sound Tab', notes.sound], ['Music Tab', notes.music], ['Input Tab', notes.input], ['Network Tab', notes.network]]] },
    {
      title: 'Display Devices',
      tag: 'DisplayDevices',
      items: [[
        ['Card name', display.name], ['Manufacturer', display.maker], ['Chip type', display.chip], ['DAC type', display.dac], ['Display Memory', display.memory], ['Current Mode', display.mode],
        ['Monitor', display.monitor], ['Driver Name', display.driver], ['Driver Version', display.version], ['DDI Version', display.ddi], ['Driver Date', display.date], ['WHQL Logo\'d', display.whql],
        ['VDD', display.vdd], ['Mini VDD', display.miniVdd], ['DDraw Status', state('draw')], ['D3D Status', state('direct3d')], ['AGP Status', state('agp')],
      ]],
    },
    {
      title: 'Sound Devices',
      tag: 'SoundDevices',
      items: sound
        ? [[
            ['Description', sound.name], ['Default Sound Playback', sound.default], ['Hardware ID', sound.deviceId], ['Manufacturer ID', sound.makerId], ['Product ID', sound.productId], ['Type', sound.type],
            ['Driver Name', sound.driverName], ['Driver Version', sound.driverVersion], ['Date and Size', sound.driverDate], ['Other Files', sound.otherFiles], ['Driver Provider', sound.provider],
            ['HW Accel Level', t(`sound.levels.${soundLevel}`)],
          ]]
        : [],
    },
    {
      title: 'DirectMusic',
      tag: 'DirectMusic',
      items: [[['DLS Path', DLS_PATH], ['Acceleration', state('music')], ['Ports', ports.map(({ name }) => name).join(', ')]]],
    },
    { title: 'DirectInput Devices', tag: 'DirectInputDevices', items: [...inputs.map(({ cells }): [string, string][] => [['Device Name', cells[0]], ['Attached', '1'], ['Controller ID', cells[2]]]), ...INPUTS.map((device): [string, string][] => [['Related Device', device.name], ['Matching Device ID', device.matching], ['Service', device.service]])] },
    { title: 'DirectPlay Service Providers', tag: 'DirectPlay', items: [providers.map(({ cells: [name, registry, file, number] }): [string, string] => [name, `Registry: ${registry}, File: ${file} (${number})`])] },
    { title: 'DirectX Components', tag: 'DirectXComponents', items: [rows.map(({ cells: [name, ...others] }): [string, string] => [name, others.join(' ')])] },
  ];

  return { system, display, sound, ports, inputs, related: INPUTS, providers, files: rows, state, sections };
};

export type Machine = ReturnType<typeof useMachine>;

export const DLS_PATH = 'C:\\WINDOWS\\system32\\drivers\\gm.dls';
