/** Matériel de l'ordinateur : celui qu'annonce le BIOS, avec les pilotes et les ressources que Windows XP lui donne. */

export type DeviceClass =
  | 'network' | 'display' | 'keyboards' | 'optical' | 'disks' | 'monitors' | 'processors' | 'mice' | 'audio' | 'usb'
  | 'computer' | 'ide' | 'floppyControllers' | 'floppies' | 'ports' | 'system' | 'legacy' | 'unknown';

export type ResourceKind = 'dma' | 'io' | 'irq' | 'memory';

export interface Device {
  id: string;
  /** Nom d'un produit, ou nom anglais d'un matériel standard (traduit par `devices.names`). */
  name: string;
  /** Absent : matériel standard. */
  maker?: string;
  class: DeviceClass;
  /** Windows en a besoin : il ne se désactive pas. */
  isVital?: boolean;
  /** À quoi il est relié. */
  parent?: string;
  hardwareId: string;
  service?: string;
  /** Fichiers du pilote, dans `system32\\drivers` sauf chemin donné. */
  files: string[];
  driver: { provider: string; date: string; version: string; isSigned?: boolean };
  /** Emplacement PCI, ou texte déjà écrit. */
  location?: string;
  resources?: [kind: ResourceKind, value: string][];
}

const microsoft = (version = '5.1.2600.5512') => ({ provider: 'Microsoft', date: '2001-07-01', version });
const nvidia = (version: string, date: string) => ({ provider: 'NVIDIA', date, version });

type Vital = Omit<Device, 'driver' | 'files' | 'class' | 'isVital'> & Partial<Pick<Device, 'driver' | 'files'>>;
/** Matériel de la carte mère, sans fichier de pilote le plus souvent. */
const board = ({ files = [], driver = microsoft(), ...device }: Vital): Device => ({ ...device, class: 'system', isVital: true, files, driver });

/** Ce qui se branche et se débranche. */
export const USB_KEY = 'usb-key';

export const DEVICES: Device[] = [
  { id: 'nic', name: 'NVIDIA nForce Networking Controller', maker: 'NVIDIA', class: 'network', parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_0057&SUBSYS_81411043&REV_A3', service: 'NVENETFD', files: ['NVENETFD.sys'], driver: nvidia('4.8.2.0', '2005-06-14'), location: '0,10,0', resources: [['memory', 'D2002000 - D2002FFF'], ['io', 'B000 - B007'], ['irq', '20']] },
  { id: 'gpu', name: 'NVIDIA GeForce 7800 GTX', maker: 'NVIDIA', class: 'display', parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_0091&SUBSYS_C5141043&REV_A1', service: 'nv', files: ['nv4_mini.sys', '..\\nv4_disp.dll', '..\\nvcpl.dll'], driver: nvidia('7.7.7.2', '2005-06-24'), location: '1,0,0', resources: [['memory', 'D0000000 - D0FFFFFF'], ['memory', 'C0000000 - CFFFFFFF'], ['memory', 'D1000000 - D1FFFFFF'], ['irq', '18'], ['io', '03B0 - 03BB'], ['io', '03C0 - 03DF'], ['memory', '000A0000 - 000BFFFF']] },
  { id: 'keyboard', name: 'Microsoft Natural Keyboard', maker: 'Microsoft', class: 'keyboards', isVital: true, parent: 'isa', hardwareId: 'ACPI\\PNP0303', service: 'i8042prt', files: ['i8042prt.sys', 'kbdclass.sys'], driver: microsoft(), resources: [['io', '0060 - 0060'], ['io', '0064 - 0064'], ['irq', '1']] },
  { id: 'dvd', name: 'PLEXTOR DVDR PX-716A', class: 'optical', parent: 'ide-primary', hardwareId: 'IDE\\CdRomPLEXTOR_DVDR___PX-716A___________________1.08____', service: 'cdrom', files: ['cdrom.sys', 'imapi.sys', 'redbook.sys'], driver: microsoft('5.1.2535.0'), location: 'ide' },
  { id: 'disk', name: 'ST3120026AS', class: 'disks', isVital: true, parent: 'sata', hardwareId: 'IDE\\DiskST3120026AS_____________________________3.05____', service: 'disk', files: ['disk.sys', 'PartMgr.sys'], driver: microsoft('5.1.2535.0'), location: 'ide' },
  { id: 'monitor', name: 'Plug and Play Monitor', class: 'monitors', isVital: true, parent: 'gpu', hardwareId: 'Monitor\\GSM4AEB', files: [], driver: { provider: 'Microsoft', date: '2001-06-06', version: '5.1.2001.0' } },
  { id: 'cpu', name: 'AMD Athlon(tm) 64 Processor 4000+', maker: 'Advanced Micro Devices', class: 'processors', isVital: true, parent: 'acpi', hardwareId: 'ACPI\\AuthenticAMD_-_x86_Family_15_Model_55', service: 'AmdK8', files: ['AmdK8.sys'], driver: { provider: 'Advanced Micro Devices', date: '2005-05-02', version: '1.2.2.0' } },
  { id: 'mouse', name: 'Microsoft IntelliMouse Explorer', maker: 'Microsoft', class: 'mice', isVital: true, parent: 'usb-hub', hardwareId: 'HID\\Vid_045e&Pid_0095', service: 'mouhid', files: ['mouclass.sys', 'mouhid.sys'], driver: microsoft('5.1.2600.0') },
  { id: 'sound-card', name: "Realtek AC'97 Audio", maker: 'Realtek', class: 'audio', parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_0059&SUBSYS_812A1043&REV_A2', service: 'ALCXWDM', files: ['ALCXWDM.SYS', '..\\ALSNDMGR.CPL'], driver: { provider: 'Realtek Semiconductor Corp.', date: '2005-06-02', version: '5.10.0.5890' }, location: '0,4,0', resources: [['io', 'D000 - D0FF'], ['io', 'D400 - D4FF'], ['memory', 'D2001000 - D2001FFF'], ['irq', '22']] },
  { id: 'codecs-audio', name: 'Audio Codecs', class: 'audio', isVital: true, parent: 'swenum', hardwareId: 'MS_MMACM', files: ['..\\msacm32.drv'], driver: microsoft('5.1.2535.0') },
  { id: 'codecs-video', name: 'Video Codecs', class: 'audio', isVital: true, parent: 'swenum', hardwareId: 'MS_MMVCM', files: ['..\\msvfw32.dll'], driver: microsoft('5.1.2535.0') },
  { id: 'usb-ohci', name: 'Standard OpenHCD USB Host Controller', class: 'usb', parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_005A&SUBSYS_815A1043&REV_A2', service: 'usbohci', files: ['usbohci.sys', 'usbport.sys', 'usbhub.sys'], driver: microsoft(), location: '0,2,0', isVital: true, resources: [['memory', 'D2004000 - D2004FFF'], ['irq', '21']] },
  { id: 'usb-ehci', name: 'Standard Enhanced PCI to USB Host Controller', class: 'usb', parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_005B&SUBSYS_815A1043&REV_A3', service: 'usbehci', files: ['usbehci.sys', 'usbport.sys', 'usbhub.sys'], driver: microsoft(), location: '0,2,1', resources: [['memory', 'FEB00000 - FEB000FF'], ['irq', '23']] },
  { id: 'usb-hub', name: 'USB Root Hub', class: 'usb', isVital: true, parent: 'usb-ohci', hardwareId: 'USB\\ROOT_HUB&VID10DE&PID005A&REV00A2', service: 'usbhub', files: ['usbhub.sys'], driver: microsoft() },
  { id: 'usb-hub2', name: 'USB Root Hub', class: 'usb', parent: 'usb-ehci', hardwareId: 'USB\\ROOT_HUB20&VID10DE&PID005B&REV00A3', service: 'usbhub', files: ['usbhub.sys'], driver: microsoft() },
  { id: 'computer', name: 'ACPI Uniprocessor PC', class: 'computer', isVital: true, hardwareId: 'acpiapic_up', service: '\\Driver\\ACPI_HAL', files: ['..\\hal.dll', '..\\ntoskrnl.exe', '..\\ntkrnlpa.exe'], driver: microsoft('5.1.2600.0') },
  { id: 'ide', name: 'Standard Dual Channel PCI IDE Controller', class: 'ide', isVital: true, parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_0053&SUBSYS_815A1043&REV_F2', service: 'pciide', files: ['pciide.sys', 'pciidex.sys'], driver: microsoft(), location: '0,6,0', resources: [['io', 'F000 - F00F']] },
  { id: 'ide-primary', name: 'Primary IDE Channel', class: 'ide', isVital: true, parent: 'ide', hardwareId: 'Primary_IDE_Channel', service: 'atapi', files: ['atapi.sys'], driver: microsoft(), resources: [['io', '01F0 - 01F7'], ['io', '03F6 - 03F6'], ['irq', '14']] },
  { id: 'ide-secondary', name: 'Secondary IDE Channel', class: 'ide', parent: 'ide', hardwareId: 'Secondary_IDE_Channel', service: 'atapi', files: ['atapi.sys'], driver: microsoft(), resources: [['io', '0170 - 0177'], ['io', '0376 - 0376'], ['irq', '15']] },
  { id: 'sata', name: 'NVIDIA nForce4 Serial ATA Controller', maker: 'NVIDIA', class: 'ide', isVital: true, parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_0054&SUBSYS_815A1043&REV_F3', service: 'nvata', files: ['nvata.sys'], driver: nvidia('5.10.2600.518', '2005-05-17'), location: '0,7,0', resources: [['io', '09F0 - 09F7'], ['io', '0BF0 - 0BF3'], ['io', 'D800 - D80F'], ['memory', 'D2003000 - D2003FFF'], ['irq', '23']] },
  { id: 'fdc', name: 'Standard floppy disk controller', class: 'floppyControllers', parent: 'isa', hardwareId: 'ACPI\\PNP0700', service: 'fdc', files: ['fdc.sys'], driver: microsoft('5.1.2600.0'), resources: [['io', '03F0 - 03F5'], ['io', '03F7 - 03F7'], ['irq', '6'], ['dma', '2']] },
  { id: 'floppy', name: 'Floppy disk drive', class: 'floppies', parent: 'fdc', hardwareId: 'FDC\\GENERIC_FLOPPY_DRIVE', service: 'flpydisk', files: ['flpydisk.sys'], driver: microsoft('5.1.2600.0') },
  { id: 'com1', name: 'Communications Port (COM1)', class: 'ports', parent: 'isa', hardwareId: 'ACPI\\PNP0501', service: 'Serial', files: ['serial.sys', 'serenum.sys'], driver: microsoft('5.1.2600.0'), resources: [['io', '03F8 - 03FF'], ['irq', '4']] },
  { id: 'lpt1', name: 'Printer Port (LPT1)', class: 'ports', parent: 'isa', hardwareId: 'ACPI\\PNP0400', service: 'Parport', files: ['parport.sys'], driver: microsoft('5.1.2600.0'), resources: [['io', '0378 - 037F']] },
  board({ id: 'acpi', name: 'Microsoft ACPI-Compliant System', parent: 'computer', hardwareId: 'ACPI_HAL\\PNP0C08', service: 'ACPI', files: ['ACPI.sys'], resources: [['irq', '9']] }),
  board({ id: 'pci', name: 'PCI bus', parent: 'acpi', hardwareId: 'ACPI\\PNP0A03', service: 'pci', files: ['pci.sys'], resources: [['io', '0000 - 0CF7'], ['io', '0D00 - FFFF'], ['memory', '000A0000 - 000BFFFF'], ['memory', '80000000 - FEBFFFFF']] }),
  board({ id: 'isa', name: 'PCI standard ISA bridge', parent: 'pci', hardwareId: 'PCI\\VEN_10DE&DEV_0050&SUBSYS_815A1043&REV_A3', service: 'isapnp', files: ['isapnp.sys'], location: '0,1,0' }),
  board({ id: 'pic', name: 'Programmable interrupt controller', parent: 'isa', hardwareId: 'ACPI\\PNP0000', resources: [['io', '0020 - 0021'], ['io', '00A0 - 00A1']] }),
  board({ id: 'dma', name: 'Direct memory access controller', parent: 'isa', hardwareId: 'ACPI\\PNP0200', resources: [['io', '0081 - 0083'], ['io', '00C0 - 00DF'], ['dma', '4']] }),
  board({ id: 'timer', name: 'System timer', parent: 'isa', hardwareId: 'ACPI\\PNP0100', resources: [['io', '0040 - 0043'], ['irq', '0']] }),
  board({ id: 'cmos', name: 'System CMOS/real time clock', parent: 'isa', hardwareId: 'ACPI\\PNP0B00', resources: [['io', '0070 - 0073'], ['irq', '8']] }),
  board({ id: 'speaker', name: 'System speaker', parent: 'isa', hardwareId: 'ACPI\\PNP0800', resources: [['io', '0061 - 0061']] }),
  board({ id: 'fpu', name: 'Numeric data processor', parent: 'isa', hardwareId: 'ACPI\\PNP0C04', resources: [['io', '00F0 - 00FF'], ['irq', '13']] }),
  board({ id: 'motherboard', name: 'Motherboard resources', parent: 'isa', hardwareId: 'ACPI\\PNP0C02', resources: [['io', '0290 - 0297'], ['memory', 'E0000000 - EFFFFFFF']] }),
  board({ id: 'power-button', name: 'ACPI Power Button', parent: 'acpi', hardwareId: 'ACPI\\PNP0C0C' }),
  board({ id: 'swenum', name: 'Plug and Play Software Device Enumerator', parent: 'computer', hardwareId: 'ROOT\\SWENUM', service: 'swenum', files: ['swenum.sys'] }),
  board({ id: 'smbios', name: 'Microsoft System Management BIOS Driver', parent: 'computer', hardwareId: 'ROOT\\mssmbios', service: 'mssmbios', files: ['mssmbios.sys'] }),
  board({ id: 'microcode', name: 'Microcode Update Device', parent: 'computer', hardwareId: 'ROOT\\UPDATE', service: 'Update', files: ['update.sys'] }),
  // La clé USB, tant qu'elle est branchée ; à la fin, car les sauvegardes de pilotes suivent l'ordre de cette liste.
  { id: USB_KEY, name: 'USB Mass Storage Device', class: 'usb', parent: 'usb-hub2', hardwareId: 'USB\\Vid_058f&Pid_6387', service: 'USBSTOR', files: ['USBSTOR.SYS'], driver: microsoft('5.1.2600.0') },
  { id: 'usb-disk', name: 'Generic Flash Disk USB Device', class: 'disks', parent: USB_KEY, hardwareId: 'USBSTOR\\DiskGeneric_Flash_Disk______8.07', service: 'disk', files: ['disk.sys', 'PartMgr.sys'], driver: microsoft('5.1.2535.0') },
];

/** Pilotes sans matériel, montrés seulement par « Afficher les périphériques cachés ». */
export const HIDDEN_DEVICES: Device[] = ['AFD', 'Beep', 'Fips', 'HTTP', 'IpNat', 'IPSec', 'ksecdd', 'mnmdd', 'NDIS', 'NetBT', 'Null', 'Tcpip', 'VgaSave', 'VolSnap'].map((service) => ({
  id: `legacy-${service}`,
  name: service,
  class: 'legacy',
  isVital: true,
  parent: 'computer',
  hardwareId: `ROOT\\LEGACY_${service.toUpperCase()}`,
  service,
  files: [`${service.toLowerCase()}.sys`],
  driver: microsoft(),
}));
