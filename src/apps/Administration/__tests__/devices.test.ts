import { beforeEach, describe, expect, it } from 'vitest';

import i18n from '@/i18n';
import { DEVICES, HIDDEN_DEVICES, USB_KEY } from '@/common/stores/deviceCatalog';
import { detectDevices, removeDevice, setDeviceEnabled, useDevicesStore } from '@/common/stores/devicesStore';
import { useNetworkStore } from '@/common/stores/networkStore';
import { hardwareIds, instanceId } from '../devices/deviceDetails';
import { classNode, deviceNode, deviceTree, DeviceView, findDevice, kindNode, nodeInfo, presentDevices, resourceLabel, ROOT } from '../devices/deviceTree';

const treeOf = (view: DeviceView, devices = DEVICES) =>
  deviceTree(view, devices, (a, b) => a.localeCompare(b), (a, b) => a.id.localeCompare(b.id));

beforeEach(() => {
  useDevicesStore.getState().change({ disabled: [], removed: [], power: {} });
  setDeviceEnabled('nic', true);
});

describe('catalogue du matériel', () => {
  it('relie chaque périphérique à un autre, et lui donne une catégorie nommée', () => {
    const all = [...DEVICES, ...HIDDEN_DEVICES];
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    all.forEach((device) => {
      if (device.id !== 'computer') expect(findDevice(device.parent!), device.id).toBeDefined();
      expect(i18n.exists(`Administration:devices.class.${device.class}`), device.class).toBe(true);
      expect(device.maker !== undefined || device.class === 'legacy' || i18n.exists(`Administration:devices.makers.${device.class}`), device.id).toBe(true);
    });
  });

  it('décrit une carte PCI du plus précis au plus général', () => {
    const nic = findDevice('nic')!;
    expect(hardwareIds(nic)).toHaveLength(4);
    expect(hardwareIds(nic)[3]).toBe('PCI\\VEN_10DE&DEV_0057');
    expect(instanceId(nic)).toBe(instanceId(nic));
    expect(instanceId(nic)).toMatch(/^PCI\\VEN_10DE&DEV_0057&SUBSYS_81411043&REV_A3\\3&[0-9A-F]+&0$/);
  });
});

describe('affichages du Gestionnaire de périphériques', () => {
  it('range tout par type', () => {
    const tree = treeOf('type');
    expect(tree[classNode('ide')]).toHaveLength(4);
    expect(Object.values(tree).flat().filter((node) => node.startsWith('device:'))).toHaveLength(DEVICES.length);
  });

  it('range tout par connexion, sous l’ordinateur', () => {
    const tree = treeOf('connection');
    expect(tree[ROOT]).toEqual([deviceNode('computer')]);
    expect(tree[deviceNode('pci')]).toContain(deviceNode('nic'));
    expect(tree[deviceNode('fdc')]).toEqual([deviceNode('floppy')]);
  });

  it('trie les ressources, et par connexion les range sous leur bus', () => {
    const irqs = treeOf('resources')[kindNode('irq')].map((node) => {
      const info = nodeInfo(node);
      return info.type === 'device' ? Number(info.resource!.value) : NaN;
    });
    expect(irqs).toEqual([...irqs].sort((a, b) => a - b));
    const byBus = treeOf('resourcesByConnection');
    expect(byBus['use:memory:pci:80000000 - FEBFFFFF']).toContain('use:memory:nic:D2002000 - D2002FFF');
    expect(byBus[kindNode('memory')]).not.toContain('use:memory:nic:D2002000 - D2002FFF');
    expect(resourceLabel(findDevice('com1')!, 'io', '03F8 - 03FF')).toBe('[000003F8 - 000003FF]');
    expect(resourceLabel(findDevice('nic')!, 'irq', '20')).toBe('(PCI) 20');
  });

  it('ne montre les pilotes non Plug-and-Play que sur demande', () => {
    expect(presentDevices([], []).some((device) => device.class === 'legacy')).toBe(false);
    expect(presentDevices([], [], true).some((device) => device.class === 'legacy')).toBe(true);
  });
});

describe('désinstallation', () => {
  it('retire le périphérique et ce qui en dépend, jusqu’à la prochaine recherche', () => {
    removeDevice('fdc');
    removeDevice('nic');
    const { disabled, removed } = useDevicesStore.getState().settings;
    const ids = presentDevices(disabled, removed).map(({ id }) => id);
    expect(ids).not.toContain('fdc');
    expect(ids).not.toContain('floppy');
    expect(ids).not.toContain('nic');
    expect(useNetworkStore.getState().settings.isLanEnabled).toBe(false);
    detectDevices();
    expect(useDevicesStore.getState().settings).toMatchObject({ disabled: [], removed: [] });
    expect(useNetworkStore.getState().settings.isLanEnabled).toBe(true);
  });

  it('ne voit la clé USB que branchée', () => {
    const ids = presentDevices([], [USB_KEY]).map(({ id }) => id);
    expect(ids).toContain('usb-hub2');
    expect(ids).not.toContain('usb-disk');
  });

  it('cache ce qui est branché sur un matériel désactivé, mais pas ce matériel', () => {
    const ids = presentDevices(['usb-ehci'], []).map(({ id }) => id);
    expect(ids).toContain('usb-ehci');
    expect(ids).not.toContain('usb-hub2');
  });
});
