/**
 * Rubriques du Setup « Award BIOS » : menu principal, sous-menus et valeurs
 * possibles. Des constantes : seul le choix de l'utilisateur est mémorisé, dans
 * `cmos.ts`.
 */

interface FieldBase {
  id: string;
  label: string;
  /** Colonne d'affichage dans le sous-menu (0 = gauche, 1 = droite). */
  col?: 0 | 1;
  /** Nombre de lignes vides à insérer avant le champ (dans sa colonne). */
  gap?: number;
}

/** Champ à choix multiples : la valeur cycle parmi `options`. */
export interface EnumField extends FieldBase {
  kind: 'enum';
  options: string[];
  /** Index appliqué par « Load Optimized Defaults ». */
  opt: number;
  /** Index appliqué par « Load Fail-Safe Defaults ». */
  fail: number;
}

/** Champ en lecture seule (valeur détectée / mesurée). */
interface DisplayField extends FieldBase {
  kind: 'display';
  value: string;
}

/** Champ date de l'horloge temps réel (ajustable). */
interface DateField extends FieldBase {
  kind: 'date';
}

/** Champ heure de l'horloge temps réel (ajustable). */
interface TimeField extends FieldBase {
  kind: 'time';
}

export type BiosField = EnumField | DisplayField | DateField | TimeField;

export interface SubMenu {
  id: string;
  title: string;
  fields: BiosField[];
  /** Abscisse de la valeur en colonne gauche. */
  leftValueX: number;
  /** Abscisse du libellé en colonne droite. */
  rightLabelX?: number;
  /** Abscisse de la valeur en colonne droite. */
  rightValueX?: number;
}

/** Nature d'une rubrique du menu principal. */
export type MenuKind =
  | 'submenu'
  | 'load-failsafe'
  | 'load-optimized'
  | 'set-supervisor-pw'
  | 'set-user-pw'
  | 'save-exit'
  | 'exit-nosave';

export interface MenuItem {
  label: string;
  description: string;
  kind: MenuKind;
  /** Identifiant du sous-menu associé (si kind === 'submenu'). */
  submenuId?: string;
}

// ---------------------------------------------------------------------------
// Fabriques de champs (réduisent le bruit dans les définitions de sous-menus)
// ---------------------------------------------------------------------------

type FieldExtra = Partial<Pick<FieldBase, 'col' | 'gap'>>;

const en = (
  id: string,
  label: string,
  options: string[],
  opt = 0,
  fail = opt,
  extra: FieldExtra = {},
): EnumField => ({ kind: 'enum', id, label, options, opt, fail, ...extra });

const disp = (
  id: string,
  label: string,
  value: string,
  extra: FieldExtra = {},
): DisplayField => ({ kind: 'display', id, label, value, ...extra });

// ---------------------------------------------------------------------------
// Données : sous-menus
// ---------------------------------------------------------------------------

const BOOT_DEVICES = ['Floppy', 'HDD-0', 'CD-ROM', 'LS120', 'ZIP100', 'USB-FDD', 'USB-HDD', 'LAN', 'Disabled'];

export const SUBMENUS: SubMenu[] = [
  // -- Standard CMOS Features -------------------------------------------------
  {
    id: 'standard',
    title: 'Standard CMOS Features',
    leftValueX: 216,
    rightLabelX: 372,
    rightValueX: 516,
    fields: [
      { kind: 'date', id: 'date', label: 'Date (mm:dd:yy)' },
      { kind: 'time', id: 'time', label: 'Time (hh:mm:ss)' },
      disp('ide-pm', 'IDE Primary Master', 'ST3120026AS', { gap: 1 }),
      disp('ide-ps', 'IDE Primary Slave', 'None'),
      disp('ide-sm', 'IDE Secondary Master', 'PLEXTOR DVDR PX-716A'),
      disp('ide-ss', 'IDE Secondary Slave', 'None'),
      en('drive-a', 'Drive A', ['1.44M, 3.5 in.', '720K, 3.5 in.', '1.2M, 5.25 in.', '360K, 5.25 in.', 'None'], 0, 0, { gap: 1 }),
      en('drive-b', 'Drive B', ['None', '1.44M, 3.5 in.', '720K, 3.5 in.'], 0),
      en('video', 'Video', ['EGA/VGA', 'CGA 40', 'CGA 80', 'Mono'], 0, 0, { gap: 1 }),
      en('halt-on', 'Halt On', ['All Errors', 'No Errors', 'All, But Keyboard', 'All, But Diskette', 'All, But Disk/Key'], 2, 0),
      disp('base-mem', 'Base Memory', '640K', { col: 1 }),
      disp('ext-mem', 'Extended Memory', '2096128K', { col: 1 }),
      disp('total-mem', 'Total Memory', '2097152K', { col: 1 }),
    ],
  },

  // -- Advanced BIOS Features -------------------------------------------------
  {
    id: 'advbios',
    title: 'Advanced BIOS Features',
    leftValueX: 242,
    rightLabelX: 336,
    rightValueX: 536,
    fields: [
      en('virus', 'Virus Warning', ['Disabled', 'Enabled'], 0),
      en('l1', 'CPU Internal Cache', ['Enabled', 'Disabled'], 0, 1),
      en('l2', 'External Cache', ['Enabled', 'Disabled'], 0, 1),
      en('quickpost', 'Quick Power On Self Test', ['Enabled', 'Disabled'], 0, 1),
      en('boot1', 'First Boot Device', BOOT_DEVICES, 0, 1, { gap: 1 }),
      en('boot2', 'Second Boot Device', BOOT_DEVICES, 1, 8),
      en('boot3', 'Third Boot Device', BOOT_DEVICES, 2, 8),
      en('bootother', 'Boot Other Device', ['Enabled', 'Disabled'], 0, 1),
      en('swapfloppy', 'Swap Floppy Drive', ['Disabled', 'Enabled'], 0, 0, { gap: 1 }),
      en('floppyseek', 'Boot Up Floppy Seek', ['Enabled', 'Disabled'], 0, 0),
      en('numlock', 'Boot Up NumLock Status', ['On', 'Off'], 0, 0, { col: 1 }),
      en('gatea20', 'Gate A20 Option', ['Fast', 'Normal'], 0, 1, { col: 1 }),
      en('typematic', 'Typematic Rate Setting', ['Disabled', 'Enabled'], 0, 0, { col: 1 }),
      en('security', 'Security Option', ['Setup', 'System'], 0, 0, { col: 1, gap: 1 }),
      en('apic', 'APIC Mode', ['Enabled', 'Disabled'], 0, 1, { col: 1 }),
      en('mps', 'MPS Version Control', ['1.4', '1.1'], 0, 0, { col: 1 }),
      en('os2', 'OS Select DRAM > 64MB', ['Non-OS2', 'OS2'], 0, 0, { col: 1, gap: 1 }),
      en('smart', 'HDD S.M.A.R.T. Cap.', ['Disabled', 'Enabled'], 0, 0, { col: 1 }),
      en('logo', 'Full Screen LOGO Show', ['Enabled', 'Disabled'], 0, 1, { col: 1 }),
    ],
  },

  // -- Advanced Chipset Features ----------------------------------------------
  {
    id: 'chipset',
    title: 'Advanced Chipset Features',
    leftValueX: 300,
    fields: [
      en('dramtiming', 'DRAM Timing Selectable', ['By SPD', 'Manual'], 0),
      en('cas', 'CAS Latency Time', ['Auto', '2', '2.5', '3'], 0),
      en('rascas', 'RAS# to CAS# Delay', ['Auto', '2', '3', '4'], 0),
      en('rasprecharge', 'RAS# Precharge', ['Auto', '2', '3', '4'], 0),
      en('tras', 'Precharge Delay (tRAS)', ['Auto', '5', '6', '7', '8'], 0),
      en('bioscache', 'System BIOS Cacheable', ['Enabled', 'Disabled'], 0, 1, { gap: 1 }),
      en('vgacache', 'Video RAM Cacheable', ['Disabled', 'Enabled'], 0),
      en('agpaperture', 'AGP Aperture Size', ['128MB', '64MB', '256MB', '512MB'], 0, 1, { gap: 1 }),
      en('initdisplay', 'Init Display First', ['PCI Slot', 'PCIEx', 'AGP'], 1),
    ],
  },

  // -- Integrated Peripherals -------------------------------------------------
  {
    id: 'peripherals',
    title: 'Integrated Peripherals',
    leftValueX: 300,
    fields: [
      en('ide0', 'On-Chip IDE Channel0', ['Enabled', 'Disabled'], 0),
      en('ide1', 'On-Chip IDE Channel1', ['Enabled', 'Disabled'], 0),
      en('usb', 'USB Controller', ['Enabled', 'Disabled'], 0),
      en('usb2', 'USB 2.0 Controller', ['Enabled', 'Disabled'], 0),
      en('usbkb', 'USB Keyboard Support', ['Disabled', 'Enabled'], 0),
      en('ac97', 'AC97 Audio', ['Auto', 'Disabled'], 0, 0, { gap: 1 }),
      en('lan', 'Onboard LAN', ['Enabled', 'Disabled'], 0),
      en('serial1', 'Onboard Serial Port 1', ['3F8/IRQ4', '2F8/IRQ3', '3E8/IRQ4', '2E8/IRQ3', 'Disabled'], 0, 0, { gap: 1 }),
      en('parallel', 'Onboard Parallel Port', ['378/IRQ7', '278/IRQ5', '3BC/IRQ7', 'Disabled'], 0),
      en('parmode', 'Parallel Port Mode', ['ECP+EPP', 'SPP', 'EPP', 'ECP'], 0),
    ],
  },

  // -- Power Management Setup -------------------------------------------------
  {
    id: 'power',
    title: 'Power Management Setup',
    leftValueX: 300,
    fields: [
      en('acpi', 'ACPI Function', ['Enabled', 'Disabled'], 0),
      en('suspend', 'ACPI Suspend Type', ['S1(POS)', 'S3(STR)', 'S1&S3'], 0),
      en('pm', 'Power Management', ['User Define', 'Min Saving', 'Max Saving'], 0),
      en('videooff', 'Video Off Method', ['DPMS', 'Blank Screen', 'V/H SYNC+Blank'], 0),
      en('hddpower', 'HDD Power Down', ['Disabled', '1 Min', '5 Min', '10 Min', '15 Min'], 0),
      en('softoff', 'Soft-Off by PWR-BTTN', ['Instant-Off', 'Delay 4 Sec'], 0),
      en('wakepci', 'Wake-Up by PCI card', ['Disabled', 'Enabled'], 0, 0, { gap: 1 }),
      en('poweronring', 'Power On by Ring', ['Disabled', 'Enabled'], 0),
      en('acloss', 'Restore On AC Power Loss', ['Power Off', 'Power On', 'Last State'], 0),
    ],
  },

  // -- PnP/PCI Configurations -------------------------------------------------
  {
    id: 'pnp',
    title: 'PnP/PCI Configurations',
    leftValueX: 300,
    fields: [
      en('resetescd', 'Reset Configuration Data', ['Disabled', 'Enabled'], 0),
      en('resources', 'Resources Controlled By', ['Auto(ESCD)', 'Manual'], 0),
      disp('irqres', 'IRQ Resources', 'Press Enter'),
      en('palettesnoop', 'PCI/VGA Palette Snoop', ['Disabled', 'Enabled'], 0, 0, { gap: 1 }),
      en('intpin1', 'INT Pin 1 Assignment', ['Auto', '3', '4', '5', '7', '9', '10', '11'], 0),
      en('intpin2', 'INT Pin 2 Assignment', ['Auto', '3', '4', '5', '7', '9', '10', '11'], 0),
      en('payload', 'Maximum Payload Size', ['4096', '128', '256', '512', '1024', '2048'], 0, 0, { gap: 1 }),
    ],
  },

  // -- PC Health Status -------------------------------------------------------
  {
    id: 'health',
    title: 'PC Health Status',
    leftValueX: 220,
    rightLabelX: 352,
    rightValueX: 504,
    fields: [
      en('shutdowntemp', 'Shutdown Temperature', ['Disabled', '60C/140F', '65C/149F', '70C/158F'], 0),
      en('cpuwarn', 'CPU Warning Temp.', ['Disabled', '60C/140F', '70C/158F'], 0),
      en('smartfan', 'Smart FAN Control', ['Enabled', 'Disabled'], 0, 0, { gap: 1 }),
      disp('systemp', 'Current System Temp', '32C / 89F', { gap: 1 }),
      disp('cputemp', 'Current CPU Temp', '45C / 113F'),
      disp('cpufan', 'CPU FAN Speed', '3245 RPM'),
      disp('chassisfan', 'Chassis FAN Speed', '2100 RPM'),
      disp('vcore', 'Vcore', '1.42 V', { col: 1 }),
      disp('v33', '+3.3 V', '3.31 V', { col: 1 }),
      disp('v5', '+5 V', '5.05 V', { col: 1 }),
      disp('v12', '+12 V', '12.03 V', { col: 1 }),
      disp('vbat', 'Voltage Battery', '3.14 V', { col: 1 }),
    ],
  },

  // -- Frequency/Voltage Control ----------------------------------------------
  {
    id: 'freq',
    title: 'Frequency/Voltage Control',
    leftValueX: 280,
    fields: [
      en('cpuratio', 'CPU Clock Ratio', ['Auto', 'x10', 'x11', 'x12'], 0),
      disp('fsb', 'CPU Host Frequency', '200 MHz'),
      en('memfreq', 'Memory Frequency', ['Auto', 'DDR400', 'DDR333', 'DDR266'], 0, 0, { gap: 1 }),
      en('cpuvolt', 'CPU Voltage', ['Auto', '1.400V', '1.425V', '1.450V'], 0),
      en('memvolt', 'Memory Voltage', ['Auto', '2.6V', '2.7V', '2.8V'], 0),
      en('chipvolt', 'Chipset Voltage', ['Auto', '1.5V', '1.6V'], 0),
      en('spread', 'Spread Spectrum', ['Disabled', 'Enabled'], 0, 0, { gap: 1 }),
    ],
  },
];

export const SUBMENU_BY_ID: Record<string, SubMenu> = Object.fromEntries(
  SUBMENUS.map((s) => [s.id, s]),
);

// ---------------------------------------------------------------------------
// Données : menu principal (deux colonnes)
// ---------------------------------------------------------------------------

export const MAIN_MENU: MenuItem[][] = [
  [
    { label: 'Standard CMOS Features', description: 'Time, Date, Hard Disk Type...', kind: 'submenu', submenuId: 'standard' },
    { label: 'Advanced BIOS Features', description: 'Virus Protection, Boot Sequence...', kind: 'submenu', submenuId: 'advbios' },
    { label: 'Advanced Chipset Features', description: 'AT clock, DRAM timings...', kind: 'submenu', submenuId: 'chipset' },
    { label: 'Integrated Peripherals', description: 'Onboard I/O, IRQ, DMA Assignment...', kind: 'submenu', submenuId: 'peripherals' },
    { label: 'Power Management Setup', description: 'Sleep timer, Suspend timer...', kind: 'submenu', submenuId: 'power' },
    { label: 'PnP/PCI Configurations', description: 'IRQ Settings, Latency Timers...', kind: 'submenu', submenuId: 'pnp' },
    { label: 'PC Health Status', description: 'Temperatures, Fan Speeds, Voltages...', kind: 'submenu', submenuId: 'health' },
  ],
  [
    { label: 'Frequency/Voltage Control', description: 'Bus/CPU Clocks, Operating Voltages...', kind: 'submenu', submenuId: 'freq' },
    { label: 'Load Fail-Safe Defaults', description: 'Load BIOS Defaults except Standard CMOS SETUP', kind: 'load-failsafe' },
    { label: 'Load Optimized Defaults', description: 'Load Setup Defaults except Standard CMOS SETUP', kind: 'load-optimized' },
    { label: 'Set Supervisor Password', description: 'Change/Set/Disable Password', kind: 'set-supervisor-pw' },
    { label: 'Set User Password', description: 'Change/Set/Disable Password', kind: 'set-user-pw' },
    { label: 'Save & Exit Setup', description: 'Save Data to CMOS & Exit SETUP', kind: 'save-exit' },
    { label: 'Exit Without Saving', description: 'Abandon all Data & Exit SETUP', kind: 'exit-nosave' },
  ],
];
