/** Ce qu'un programme montre : l'état de sa fenêtre, tiré de ses appels. */
import type { FileFilter } from '@/components/organisms/FileDialog/FileDialog';
import { Call, ControlKind, MESSAGE_BUTTONS, MESSAGE_ICONS, MessageButtons } from './protocol';
import { radioGroup } from './radioGroup';

export interface ProgramControl {
  id: number;
  kind: ControlKind;
  box: [number, number, number, number];
  text: string;
  items: string[];
  value: number;
  min: number;
  max: number;
  isEnabled: boolean;
  isVisible: boolean;
}

export interface ProgramCommand {
  id: number;
  label: string;
  shortcut: string;
  isEnabled: boolean;
  isChecked: boolean;
}

export interface ProgramMenu {
  label: string;
  /** `null` : un séparateur. */
  items: (ProgramCommand | null)[];
}

export type ProgramDialog =
  | { type: 'message'; id: number; icon: (typeof MESSAGE_ICONS)[number]; buttons: MessageButtons; text: string }
  | { type: 'import'; id: number; extension: string; text: string; most: number }
  | { type: 'file'; id: number; isSave: boolean; name: string; filters: FileFilter[] };

export interface ProgramView {
  title: string;
  /** Taille de l'intérieur ; `null` tant que la fenêtre n'est pas ouverte. */
  size: [number, number] | null;
  menus: ProgramMenu[];
  controls: ProgramControl[];
  /** Cases de la barre d'état. */
  status: string[] | null;
  /** Boîtes en attente ; la première est à l'écran. */
  dialogs: ProgramDialog[];
  /** Contrôle à qui le programme vient de donner le clavier. */
  focus: { id: number } | null;
  /** Un jeu : il reçoit les touches enfoncées et relâchées, raccourcis compris. */
  hasGameKeys: boolean;
  /** Surface qui veut retenir la souris. */
  captures: number | null;
  /** Surface étendue à tout l'écran. */
  fullScreen: number | null;
}

export const EMPTY_VIEW: ProgramView = { title: '', size: null, menus: [], controls: [], status: null, dialogs: [], focus: null, hasGameKeys: false, captures: null, fullScreen: null };

const parseMenus = (text: string): ProgramMenu[] => {
  const menus: ProgramMenu[] = [];
  for (const line of text.split('\n')) {
    const [kind, ...parts] = line.split('\t');
    if (kind === 'm') menus.push({ label: parts[0], items: [] });
    else if (kind === '-') menus[menus.length - 1]?.items.push(null);
    else if (kind === 'i') menus[menus.length - 1]?.items.push({ id: Number(parts[0]), label: parts[1], shortcut: parts[2] ?? '', isEnabled: true, isChecked: false });
  }
  return menus;
};

/** `Champs (*.rde)|rde|Tout|*` */
export const parseFilters = (text: string): FileFilter[] => {
  const parts = text.split('|');
  const filters: FileFilter[] = [];
  for (let index = 0; index + 1 < parts.length; index += 2) {
    filters.push({ label: parts[index], ...(parts[index + 1] !== '*' && { extensions: parts[index + 1].split(';') }) });
  }
  return filters.length > 0 ? filters : [{ label: '*.*' }];
};

const changeControl = (view: ProgramView, id: number, changes: Partial<ProgramControl>): ProgramView => ({
  ...view,
  controls: view.controls.map((control) => (control.id === id ? { ...control, ...changes } : control)),
});

/** Donne sa valeur à un contrôle ; un bouton d'option relève ses voisins. */
export const withValue = (view: ProgramView, id: number, value: number): ProgramView => {
  if (!value || view.controls.find((control) => control.id === id)?.kind !== 'radio') return changeControl(view, id, { value });
  const group = radioGroup(view.controls, id);
  return { ...view, controls: view.controls.map((control) => (group.includes(control.id) ? { ...control, value: control.id === id ? 1 : 0 } : control)) };
};

export const withText = (view: ProgramView, id: number, text: string): ProgramView => changeControl(view, id, { text });

const defined = <T extends object>(values: T): Partial<T> =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as Partial<T>;

/** Applique un appel à l'écran ; ceux qui ne le changent pas rendent la même vue. */
export const applyCall = (view: ProgramView, call: Call): ProgramView => {
  switch (call.name) {
    case 'window':
      return { ...view, title: call.title, size: [call.width, call.height] };
    case 'title':
      return { ...view, title: call.title };
    case 'menu':
      return { ...view, menus: parseMenus(call.text) };
    case 'menuState':
      return {
        ...view,
        menus: view.menus.map((menu) => ({
          ...menu,
          items: menu.items.map((item) => (item?.id === call.id ? { ...item, ...defined({ isEnabled: call.isEnabled, isChecked: call.isChecked }) } : item)),
        })),
      };
    case 'control': {
      const control: ProgramControl = {
        id: call.id,
        kind: call.kind,
        box: call.box,
        text: call.text,
        items: [],
        value: call.kind === 'list' ? -1 : 0,
        min: 0,
        max: 100,
        isEnabled: true,
        isVisible: true,
      };
      return { ...view, controls: [...view.controls.filter(({ id }) => id !== call.id), control] };
    }
    case 'text':
      return withText(view, call.id, call.text);
    case 'items':
      return changeControl(view, call.id, { items: call.items });
    case 'value':
      return withValue(view, call.id, call.value);
    case 'range':
      return changeControl(view, call.id, { min: call.min, max: call.max });
    case 'state':
      return changeControl(view, call.id, defined({ isEnabled: call.isEnabled, isVisible: call.isVisible }));
    case 'focus':
      return { ...view, focus: { id: call.id } };
    case 'status':
      return { ...view, status: call.text.split('\t') };
    case 'message':
      return {
        ...view,
        dialogs: [...view.dialogs, { type: 'message', id: call.id, icon: MESSAGE_ICONS[call.icon] ?? 'info', buttons: MESSAGE_BUTTONS[call.buttons] ?? 'ok', text: call.text }],
      };
    case 'chooseFile':
      return { ...view, dialogs: [...view.dialogs, { type: 'file', id: call.id, isSave: call.isSave, name: call.fileName, filters: parseFilters(call.filter) }] };
    case 'importFile':
      return { ...view, dialogs: [...view.dialogs, { type: 'import', id: call.id, extension: call.extension, text: call.text, most: call.most }] };
    case 'gameKeys':
      return { ...view, hasGameKeys: call.isOn };
    case 'captureMouse':
      return { ...view, captures: call.isOn ? call.id : null };
    case 'fullScreen':
      return { ...view, fullScreen: call.isOn ? call.id : null };
    default:
      return view;
  }
};
