import { Device, DEVICES, HIDDEN_DEVICES, ResourceKind } from '@/common/stores/deviceCatalog';

/** Les quatre affichages du menu « Affichage ». */
export type DeviceView = 'type' | 'connection' | 'resources' | 'resourcesByConnection';
export const DEVICE_VIEWS: DeviceView[] = ['type', 'connection', 'resources', 'resourcesByConnection'];
export const RESOURCE_KINDS: ResourceKind[] = ['dma', 'io', 'irq', 'memory'];

export const ROOT = 'root';
export const classNode = (name: string): string => `class:${name}`;
export const deviceNode = (id: string): string => `device:${id}`;
export const kindNode = (kind: ResourceKind): string => `kind:${kind}`;
const resourceNode = (kind: ResourceKind, id: string, value: string): string => `use:${kind}:${id}:${value}`;

const ALL = new Map([...DEVICES, ...HIDDEN_DEVICES].map((device) => [device.id, device]));
export const findDevice = (id: string): Device | undefined => ALL.get(id);

/** Ce que désigne un nœud de l'arbre. */
export type NodeInfo =
  | { type: 'root' }
  | { type: 'class'; class: Device['class'] }
  | { type: 'kind'; kind: ResourceKind }
  | { type: 'device'; device: Device; resource?: { kind: ResourceKind; value: string } };

export const nodeInfo = (node: string): NodeInfo => {
  const [type, name, id, value] = node.split(':');
  if (type === 'class') return { type, class: name as Device['class'] };
  if (type === 'kind') return { type, kind: name as ResourceKind };
  if (type === 'device') return { type, device: findDevice(name)! };
  if (type === 'use') return { type: 'device', device: findDevice(id)!, resource: { kind: name as ResourceKind, value } };
  return { type: 'root' };
};

/** Ce que Windows voit : ni ce qui est désinstallé, ni ce qui dépend d'un matériel absent ou arrêté. */
export const presentDevices = (disabled: string[], removed: string[], showsHidden = false): Device[] => {
  const isMissing = ({ id, parent }: Device): boolean =>
    removed.includes(id) || (parent !== undefined && (disabled.includes(parent) || isMissing(findDevice(parent)!)));
  return [...DEVICES, ...(showsHidden ? HIDDEN_DEVICES : [])].filter((device) => !isMissing(device));
};

const bounds = (value: string): [start: number, end: number] => {
  const [start, end = start] = value.split(' - ');
  return [parseInt(start, 16), parseInt(end, 16)];
};
const contains = (outer: string, inner: string): boolean => bounds(outer)[0] <= bounds(inner)[0] && bounds(outer)[1] >= bounds(inner)[1];

/** Enfants de chaque nœud, dans l'ordre d'affichage. */
export const deviceTree = (view: DeviceView, devices: Device[], compareClasses: (a: Device['class'], b: Device['class']) => number, compare: (a: Device, b: Device) => number): Record<string, string[]> => {
  const tree: Record<string, string[]> = { [ROOT]: [] };
  const add = (parent: string, node: string) => (tree[parent] ??= []).push(node);

  if (view === 'type') {
    [...new Set(devices.map((device) => device.class))].sort(compareClasses).forEach((name) => add(ROOT, classNode(name)));
    [...devices].sort(compare).forEach((device) => add(classNode(device.class), deviceNode(device.id)));
    return tree;
  }
  if (view === 'connection') {
    [...devices].sort(compare).forEach((device) => add(device.parent ? deviceNode(device.parent) : ROOT, deviceNode(device.id)));
    return tree;
  }

  RESOURCE_KINDS.forEach((kind) => {
    add(ROOT, kindNode(kind));
    const isNumber = kind === 'irq' || kind === 'dma';
    const start = (value: string) => (isNumber ? Number(value) : bounds(value)[0]);
    const uses = devices
      .flatMap((device) => (device.resources ?? []).filter(([other]) => other === kind).map(([, value]) => ({ device, value })))
      .sort((a, b) => start(a.value) - start(b.value));
    uses.forEach(({ device, value }) => {
      // Par connexion, une plage se range sous celle du bus qui la distribue.
      let bus: string | undefined;
      for (let parent = device.parent; view === 'resourcesByConnection' && !isNumber && parent && !bus; parent = findDevice(parent)?.parent) {
        const range = uses.find((use) => use.device.id === parent && contains(use.value, value));
        bus = range && resourceNode(kind, range.device.id, range.value);
      }
      add(bus ?? kindNode(kind), resourceNode(kind, device.id, value));
    });
  });
  return tree;
};

/** « (PCI) 20 » pour une interruption, « [03F8 - 03FF] » pour une plage. */
export const resourceLabel = (device: Device, kind: ResourceKind, value: string): string => {
  if (kind === 'irq') return `(${device.hardwareId.startsWith('PCI') ? 'PCI' : 'ISA'}) ${value.padStart(2, '\u2007')}`;
  if (kind === 'dma') return value;
  return `[${value.split(' - ').map((end) => end.padStart(8, '0')).join(' - ')}]`;
};
