import type { Device } from '@/common/stores/deviceCatalog';

const MICROSOFT = 'Microsoft';

/** Chemin complet d'un fichier du pilote : dans `DRIVERS`, ou au-dessus quand il commence par `..\`. */
export const driverPath = (file: string): string => `C:\\WINDOWS\\system32\\${file.startsWith('..\\') ? file.slice(3) : `DRIVERS\\${file}`}`;

/** Signé par Microsoft s'il vient du CD, par le laboratoire de certification sinon ; `null` sans signature. */
export const signerOf = ({ driver }: Device): string | null =>
  driver.isSigned === false ? null : `Microsoft Windows ${driver.provider === MICROSOFT ? 'XP' : 'Hardware Compatibility'} Publisher`;

export const fileVersion = ({ driver }: Device): string => (driver.provider === MICROSOFT && driver.version === '5.1.2600.5512' ? '5.1.2600.5512 (xpsp.080413-2108)' : driver.version);

export const enumeratorOf = ({ hardwareId }: Device): string => (hardwareId.includes('\\') ? hardwareId.split('\\')[0] : 'ROOT');

/** Instance : l'identifiant du matériel, puis un numéro tiré de son nom, le même à chaque fois. */
export const instanceId = (device: Device): string => {
  if (enumeratorOf(device) === 'ROOT') return `${device.hardwareId.includes('\\') ? device.hardwareId : `ROOT\\${device.hardwareId}`}\\0000`;
  const hash = [...device.id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  return `${device.hardwareId}\\${device.parent === 'pci' ? 3 : 4}&${hash.toString(16).toUpperCase()}&0`.toUpperCase();
};

/** Du plus précis au plus général : c'est ainsi que Windows cherche un pilote. */
export const hardwareIds = ({ hardwareId }: Device): string[] => {
  const [vendor, model, ...others] = hardwareId.split('&');
  if (!hardwareId.startsWith('PCI') || others.length < 2) return [hardwareId];
  return [hardwareId, [vendor, model, others[0]].join('&'), [vendor, model, others[1]].join('&'), [vendor, model].join('&')];
};
