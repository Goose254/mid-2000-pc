import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useContactsStore } from '@/common/stores/contactsStore';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { useDialerStore } from '../settings';
import { Page, PageButton } from './Page';

interface DirectoryDialogProps {
  windowId: string;
  onClose: () => void;
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** « Ajouter un utilisateur » : faute de domaine, la recherche porte sur le Carnet d'adresses. */
export const AddUserDialog: React.FC<DirectoryDialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('PhoneDialer', { keyPrefix: 'addUser' });
  const { settings, change } = useDialerStore();
  const contacts = useContactsStore((state) => state.settings.contacts);
  const [text, setText] = useState('');
  const [results, setResults] = useState<string[] | null>(null);
  const [selected, setSelected] = useState('');
  const [duplicate, setDuplicate] = useState<string | null>(null);

  const search = () => {
    const found = contacts.filter(({ name }) => fold(name).includes(fold(text.trim()))).map(({ id }) => id);
    setResults(found);
    setSelected(found[0] ?? '');
  };
  const options = results?.length === 0 ? [{ id: '', name: t('none') }] : contacts.filter(({ id }) => results?.includes(id));
  const add = () => {
    if (!selected) return;
    if (settings.users.includes(selected)) {
      setDuplicate(contacts.find(({ id }) => id === selected)?.name ?? '');
      return;
    }
    change({ users: [...settings.users, selected] });
    onClose();
  };

  return (
    <>
      <Page windowId={windowId} title={t('title')} size={[370, 250]} onEnter={selected ? add : search} onClose={onClose}>
        <At box={[10, 6, 350]}>{t('text')}</At>
        <At box={[10, 39, 266]}>{t('user')}</At>
        <At box={[10, 55, 266, 20]}>
          <Input
            data-autofocus=""
            aria-label={t('user')}
            value={text}
            onChange={({ target }) => {
              setText(target.value);
              setSelected('');
            }}
          />
        </At>
        <PageButton box={[285, 54, 75, 23]} label={t('search')} disabled={text.trim() === ''} onClick={search} />
        <At box={[10, 84, 266]}>{t('results')}</At>
        <At box={[10, 101, 350, 106]}>
          <Select size={7} aria-label={t('results')} value={selected} onChange={({ target }) => setSelected(target.value)}>
            {options.map(({ id, name }) => (
              <option key={id} value={id} disabled={!id}>
                {name}
              </option>
            ))}
          </Select>
        </At>
        <PageButton box={[204, 218, 75, 23]} label={t('add')} disabled={!selected} onClick={add} />
        <PageButton box={[285, 218, 75, 23]} label={t('cancel')} onClick={onClose} />
      </Page>
      {duplicate !== null && (
        <MessageBox windowId={windowId} title={t('title')} icon="warning" message={t('duplicate', { name: duplicate })} confirmLabel="OK" onConfirm={() => setDuplicate(null)} />
      )}
    </>
  );
};

/** « Ajouter un serveur d'annuaire ». */
export const AddServerDialog: React.FC<DirectoryDialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('PhoneDialer', { keyPrefix: 'addServer' });
  const { settings, change } = useDialerStore();
  const [name, setName] = useState('');
  const [isKnown, setIsKnown] = useState(false);
  const server = name.trim();
  const add = () => {
    if (!server) return;
    if (settings.servers.includes(server)) return setIsKnown(true);
    change({ servers: [...settings.servers, server] });
    onClose();
  };
  return (
    <>
      <Page windowId={windowId} title={t('title')} size={[339, 93]} onEnter={add} onClose={onClose}>
        <At box={[8, 11, 325]}>{t('text')}</At>
        <At box={[6, 31, 320, 21]}>
          <Input data-autofocus="" aria-label={t('text')} value={name} onChange={({ target }) => setName(target.value)} />
        </At>
        <PageButton box={[170, 60, 75, 23]} label={t('add')} disabled={!server} onClick={add} />
        <PageButton box={[252, 60, 75, 23]} label={t('cancel')} onClick={onClose} />
      </Page>
      {isKnown && <MessageBox windowId={windowId} title={t('title')} icon="warning" message={t('duplicate', { name: server })} confirmLabel="OK" onConfirm={() => setIsKnown(false)} />}
    </>
  );
};
