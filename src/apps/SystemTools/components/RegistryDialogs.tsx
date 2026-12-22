import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { fromBytes, toBytes } from '../regFile';
import type { FindOptions, RegistryValue } from '../registry';
import { HexEditor } from './HexEditor';

const useText = () => useTranslation('SystemTools', { keyPrefix: 'regedit' });

interface DialogProps {
  windowId: string;
  onClose: () => void;
}

interface ValueDialogProps extends DialogProps {
  value: RegistryValue;
  /** « Modifier données binaires » : les octets, quel que soit le type. */
  isBinary?: boolean;
  onSubmit: (data: string | number) => void;
}

/** Modification d'une valeur : chaîne, chaînes multiples, DWORD ou octets, chacune avec sa boîte. */
export const ValueDialog: React.FC<ValueDialogProps> = ({ windowId, value, isBinary, onSubmit, onClose }) => {
  const { t } = useText();
  const kind = isBinary || value.type === 'REG_BINARY' ? 'binary' : value.type === 'REG_DWORD' ? 'number' : value.type === 'REG_MULTI_SZ' ? 'multi' : 'text';
  const [base, setBase] = useState(16);
  const [text, setText] = useState(kind === 'number' ? Number(value.data).toString(16) : String(value.data));
  const [bytes, setBytes] = useState(() => toBytes(value));

  const isValid = kind !== 'number' || ((base === 16 ? /^[0-9a-f]{1,8}$/i : /^\d{1,10}$/).test(text) && parseInt(text, base) <= 0xffffffff);
  const changeBase = (next: number) => () => {
    if (isValid) setText(parseInt(text, base).toString(next));
    setBase(next);
  };
  const data = () => (kind === 'binary' ? fromBytes(value.type, bytes) : kind === 'number' ? parseInt(text, base) : kind === 'multi' ? text.split('\n').filter(Boolean).join('\n') : text);

  const [title, size, ok, cancel, width] = {
    text: [t('editText'), [378, 136], [213, 104], [294, 104], 360] as const,
    number: [t('editNumber'), [318, 167], [150, 132], [234, 132], 300] as const,
    multi: [t('editMulti'), [348, 289], [180, 257], [264, 257], 330] as const,
    binary: [t('editBinary'), [348, 289], [180, 257], [264, 257], 330] as const,
  }[kind];
  const dataTop = kind === 'text' || kind === 'number' ? 57 : 54;
  return (
    <PageDialog
      windowId={windowId}
      title={title}
      size={[...size]}
      ok={[...ok]}
      cancel={[...cancel]}
      isValid={isValid}
      // Après la fermeture de cette boîte : un refus en ouvre une autre.
      onSubmit={() => void window.setTimeout(() => onSubmit(data()))}
      onClose={onClose}
    >
      <At box={[9, 10, 200, 13]}>{t('valueName')}</At>
      <At box={[9, 28, width, 20]}>
        <Input aria-label={t('valueName')} value={value.name || t('defaultValue')} readOnly />
      </At>
      <At box={[9, dataTop, 200, 13]}>{t('valueData')}</At>
      {kind === 'binary' ? (
        <At box={[9, 72, 330, 179]}>
          <HexEditor bytes={bytes} label={t('valueData')} onChange={setBytes} />
        </At>
      ) : kind === 'multi' ? (
        <At box={[9, 72, 330, 179]}>
          <textarea
            autoFocus
            aria-label={t('valueData')}
            value={text}
            // Entrée passe à la chaîne suivante, au lieu de valider.
            onKeyDown={(event) => event.key === 'Enter' && event.stopPropagation()}
            onChange={({ target }) => setText(target.value)}
          />
        </At>
      ) : (
        <At box={[9, 75, kind === 'number' ? 123 : 360, 20]}>
          <Input aria-label={t('valueData')} value={text} autoFocus onFocus={({ target }) => target.select()} onChange={({ target }) => setText(target.value)} />
        </At>
      )}
      {kind === 'number' && (
        <PageGroup box={[147, 57, 162, 63]} label={t('base')}>
          <At box={[164, 75, 110, 16]}>
            <Radio name="base" label={t('hexadecimal')} checked={base === 16} onChange={changeBase(16)} />
          </At>
          <At box={[164, 96, 110, 16]}>
            <Radio name="base" label={t('decimal')} checked={base === 10} onChange={changeBase(10)} />
          </At>
        </PageGroup>
      )}
    </PageDialog>
  );
};

interface FindDialogProps extends DialogProps {
  initialQuery: string;
  initialOptions: FindOptions;
  onFind: (query: string, options: FindOptions) => void;
}

export const FindDialog: React.FC<FindDialogProps> = ({ windowId, initialQuery, initialOptions, onFind, onClose }) => {
  const { t } = useText();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [query, setQuery] = useState(initialQuery);
  const [options, setOptions] = useState(initialOptions);
  const isValid = query.trim() !== '' && (options.keys || options.values || options.data);
  const submit = () => {
    if (!isValid) return;
    onClose();
    window.setTimeout(() => onFind(query, options));
  };
  const check = (key: keyof FindOptions, label: string) => (
    <Checkbox label={label} checked={options[key]} onChange={({ target }) => setOptions({ ...options, [key]: target.checked })} />
  );
  return (
    <Dialog hasHelp windowId={windowId} title={t('findTitle')} onClose={onClose} onEnter={submit}>
      <DialogPage size={[396, 154]}>
        <At box={[9, 13, 68, 13]}>{t('findWhat')}</At>
        <At box={[78, 10, 225, 23]}>
          <Input aria-label={t('findWhat')} value={query} autoFocus onFocus={({ target }) => target.select()} onChange={({ target }) => setQuery(target.value)} />
        </At>
        <PageGroup box={[9, 42, 294, 81]} label={t('lookIn')}>
          <At box={[18, 62, 120, 16]}>{check('keys', t('findKeys'))}</At>
          <At box={[18, 81, 120, 16]}>{check('values', t('findValues'))}</At>
          <At box={[18, 101, 120, 16]}>{check('data', t('findData'))}</At>
        </PageGroup>
        <At box={[9, 130, 200, 16]}>{check('whole', t('findWhole'))}</At>
        <At box={[312, 10, 75, 23]}>
          <Button disabled={!isValid} onClick={submit}>
            {t('next')}
          </Button>
        </At>
        <At box={[312, 39, 75, 23]}>
          <Button onClick={onClose}>{tDialog('cancel')}</Button>
        </At>
      </DialogPage>
    </Dialog>
  );
};

/** « Ajouter aux Favoris » : un nom, celui de la clé pour commencer. */
export const FavoriteDialog: React.FC<DialogProps & { initialName: string; onSubmit: (name: string) => void }> = ({ windowId, initialName, onSubmit, onClose }) => {
  const { t } = useText();
  const [name, setName] = useState(initialName);
  return (
    <PageDialog
      windowId={windowId}
      title={t('addFavorite')}
      size={[286, 106]}
      ok={[200, 11]}
      cancel={[200, 39]}
      isValid={name.trim() !== ''}
      onSubmit={() => void window.setTimeout(() => onSubmit(name.trim()))}
      onClose={onClose}
    >
      <At box={[10, 24, 150, 13]}>{t('favoriteName')}</At>
      <At box={[10, 44, 180, 20]}>
        <Input aria-label={t('favoriteName')} value={name} autoFocus onFocus={({ target }) => target.select()} onChange={({ target }) => setName(target.value)} />
      </At>
    </PageDialog>
  );
};

export const RemoveFavoritesDialog: React.FC<DialogProps & { names: string[]; onSubmit: (names: string[]) => void }> = ({ windowId, names, onSubmit, onClose }) => {
  const { t } = useText();
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <PageDialog windowId={windowId} title={t('removeTitle')} size={[291, 167]} ok={[206, 11]} cancel={[206, 46]} onSubmit={() => onSubmit(chosen)} onClose={onClose}>
      <At box={[10, 11, 190, 26]}>{t('removePrompt')}</At>
      <At box={[10, 37, 182, 117]}>
        <ul className={styles.choices} role="listbox" aria-multiselectable="true" aria-label={t('removePrompt')} tabIndex={0}>
          {names.map((name) => (
            <li
              key={name}
              role="option"
              aria-selected={chosen.includes(name)}
              onClick={() => setChosen(chosen.includes(name) ? chosen.filter((other) => other !== name) : [...chosen, name])}
            >
              {name}
            </li>
          ))}
        </ul>
      </At>
    </PageDialog>
  );
};

/** « Connexion au Registre réseau » : le nom de l'autre ordinateur. */
export const NetworkDialog: React.FC<DialogProps & { onSubmit: (name: string) => void }> = ({ windowId, onSubmit, onClose }) => {
  const { t } = useText();
  const [name, setName] = useState('');
  return (
    <PageDialog
      windowId={windowId}
      title={t('networkTitle')}
      size={[378, 86]}
      ok={[213, 57]}
      cancel={[294, 57]}
      isValid={name.trim() !== ''}
      onSubmit={() => void window.setTimeout(() => onSubmit(name.trim()))}
      onClose={onClose}
    >
      <At box={[9, 10, 300, 13]}>{t('networkPrompt')}</At>
      <At box={[9, 28, 360, 20]}>
        <Input aria-label={t('networkPrompt')} value={name} autoFocus onChange={({ target }) => setName(target.value)} />
      </At>
    </PageDialog>
  );
};

const UNITS = { byte: 1, word: 2, dword: 4 };

/** « Données binaires » : une valeur en octets, en mots ou en doubles mots, sans la modifier. */
export const BinaryDataDialog: React.FC<DialogProps & { value: RegistryValue }> = ({ windowId, value, onClose }) => {
  const { t } = useText();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [unit, setUnit] = useState<keyof typeof UNITS>('byte');
  const bytes = toBytes(value);
  const lines = Array.from({ length: Math.ceil(bytes.length / 16) }, (_, index) => {
    const line = bytes.slice(index * 16, index * 16 + 16);
    const cells: string[] = [];
    // Petit-boutiste : l'octet de poids faible vient en premier dans la mémoire, en dernier à l'écran.
    for (let start = 0; start < line.length; start += UNITS[unit]) {
      cells.push(line.slice(start, start + UNITS[unit]).reverse().map((byte) => byte.toString(16).padStart(2, '0')).join(''));
    }
    const characters = line.map((byte) => (byte >= 32 && byte < 127 ? String.fromCharCode(byte) : '.')).join('');
    return `${(index * 16).toString(16).padStart(8, '0')}   ${cells.join(' ').padEnd(47)}   ${characters}`;
  });
  return (
    <Dialog windowId={windowId} title={t('binaryTitle')} onClose={onClose} onEnter={onClose}>
      <DialogPage size={[540, 262]}>
        <At box={[6, 10, 135, 13]}>{t('dataLabel')}</At>
        <At box={[6, 24, 528, 115]}>
          <pre className={styles.dump}>{lines.join('\n')}</pre>
        </At>
        <PageGroup box={[6, 150, 244, 57]} label={t('format')}>
          {(Object.keys(UNITS) as (keyof typeof UNITS)[]).map((other, index) => (
            <At key={other} box={[36 + index * 64, 171, 62, 16]}>
              <Radio name="unit" label={t(other)} checked={unit === other} onChange={() => setUnit(other)} />
            </At>
          ))}
        </PageGroup>
        <At box={[292, 159, 100, 13]}>{t('valueType')}</At>
        <At box={[396, 159, 110, 13]}>{value.type}</At>
        <At box={[242, 223, 60, 23]}>
          <Button onClick={onClose}>{tDialog('ok')}</Button>
        </At>
      </DialogPage>
    </Dialog>
  );
};
