import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import SpeedDialIcon from '@/assets/phone-dialer/speed-dial.png';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { moveItem } from '../numbers';
import { saveSpeedDial, useDialerStore, type Entry, type SpeedDialEntry } from '../settings';
import { Page, PageButton } from './Page';

interface EntryDialogProps {
  windowId?: string;
  entry: Partial<SpeedDialEntry>;
  onClose: () => void;
}

/** « Numérotation rapide » : ajoute une entrée, ou en modifie une. */
export const SpeedDialEntryDialog: React.FC<EntryDialogProps> = ({ windowId, entry, onClose }) => {
  const { t } = useTranslation('PhoneDialer');
  const [name, setName] = useState(entry.name ?? '');
  const [address, setAddress] = useState(entry.address ?? '');
  const [kind, setKind] = useState(entry.kind ?? 'phone');
  const isValid = name.trim() !== '' && address.trim() !== '';
  const save = () => {
    if (!isValid) return;
    saveSpeedDial({ id: entry.id, name: name.trim(), address: address.trim(), kind });
    onClose();
  };
  return (
    <Page windowId={windowId} title={t('speedDial.title')} size={[280, 276]} onEnter={save} onClose={onClose}>
      <At box={[8, 8, 32, 32]}>
        <img src={SpeedDialIcon} alt="" />
      </At>
      <At box={[52, 8, 218]}>{t('speedDial.text')}</At>
      <At box={[15, 49, 200]}>{t('speedDial.name')}</At>
      <At box={[15, 67, 255, 21]}>
        <Input data-autofocus="" aria-label={t('speedDial.name')} value={name} onChange={({ target }) => setName(target.value)} />
      </At>
      <At box={[15, 96, 200]}>{t('speedDial.address')}</At>
      <At box={[15, 112, 255, 21]}>
        <Input aria-label={t('speedDial.address')} value={address} onChange={({ target }) => setAddress(target.value)} />
      </At>
      <PageGroup box={[15, 145, 255, 83]} label={t('dial.as')}>
        <At box={[38, 166, 188, 16]}>
          <Radio name="kind" label={t('kind.internet')} checked={kind === 'internet'} onChange={() => setKind('internet')} />
        </At>
        <At box={[38, 184, 188, 16]}>
          <Radio name="kind" label={t('kind.phone')} checked={kind === 'phone'} onChange={() => setKind('phone')} />
        </At>
        <At box={[38, 202, 188, 16]}>
          <Radio name="kind" label={t('kind.conference')} disabled />
        </At>
      </PageGroup>
      <PageButton box={[112, 244, 75, 23]} label="OK" disabled={!isValid} onClick={save} />
      <PageButton box={[195, 244, 75, 23]} label={t('cancel')} onClick={onClose} />
    </Page>
  );
};

const useColumns = (width: number) => {
  const { t } = useTranslation('PhoneDialer');
  return [{ label: t('column.name'), width: Math.floor(width / 2) }, { label: t('column.address') }];
};

/** « Modifier la liste de numérotation rapide ». OK enregistre l'ordre et les suppressions. */
export const SpeedDialListDialog: React.FC<{ windowId?: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('PhoneDialer');
  const { settings, change } = useDialerStore();
  const [initial] = useState(settings.speedDial);
  const [selected, setSelected] = useState<string | null>(settings.speedDial[0]?.id ?? null);
  const [edited, setEdited] = useState<Partial<SpeedDialEntry> | null>(null);
  const columns = useColumns(238);
  const { speedDial } = settings;
  const index = speedDial.findIndex(({ id }) => id === selected);
  const move = (step: 1 | -1) => change({ speedDial: moveItem(speedDial, index, step) });
  const cancel = () => {
    change({ speedDial: initial });
    onClose();
  };
  const remove = () => {
    change({ speedDial: speedDial.filter(({ id }) => id !== selected) });
    setSelected((speedDial[index + 1] ?? speedDial[index - 1])?.id ?? null);
  };
  return (
    <>
      <Page windowId={windowId} title={t('speedDialList.title')} size={[378, 223]} onEnter={onClose} onClose={cancel}>
        <PageGroup box={[8, 8, 270, 203]} label={t('speedDialList.entries')}>
          <At box={[18, 32, 250, 168]}>
            <DetailsList
              label={t('speedDialList.entries')}
              columns={columns}
              rows={speedDial.map(({ id, name, address }) => ({ id, cells: [name, address] }))}
              selected={selected}
              onSelect={setSelected}
              onOpen={() => setEdited(speedDial[index])}
            />
          </At>
        </PageGroup>
        <PageButton box={[292, 16, 75, 23]} label="OK" onClick={onClose} />
        <PageButton box={[292, 41, 75, 23]} label={t('cancel')} onClick={cancel} />
        <PageButton box={[292, 78, 75, 23]} label={t('speedDialList.up')} disabled={index <= 0} onClick={() => move(-1)} />
        <PageButton box={[292, 102, 75, 23]} label={t('speedDialList.down')} disabled={index < 0 || index === speedDial.length - 1} onClick={() => move(1)} />
        <PageButton box={[292, 140, 75, 23]} label={t('speedDialList.add')} onClick={() => setEdited({})} />
        <PageButton box={[292, 164, 75, 23]} label={t('speedDialList.edit')} disabled={index < 0} onClick={() => setEdited(speedDial[index])} />
        <PageButton box={[292, 188, 75, 23]} label={t('speedDialList.remove')} disabled={index < 0} onClick={remove} />
      </Page>
      {edited && <SpeedDialEntryDialog windowId={windowId} entry={edited} onClose={() => setEdited(null)} />}
    </>
  );
};

/** « Autres entrées de Numérotation rapide » : celles qui ne tiennent pas dans le menu. */
export const MoreEntriesDialog: React.FC<{ windowId?: string; onDial: (entry: Entry) => void; onEdit: () => void; onClose: () => void }> = ({ windowId, onDial, onEdit, onClose }) => {
  const { t } = useTranslation('PhoneDialer');
  const speedDial = useDialerStore((state) => state.settings.speedDial);
  const [selected, setSelected] = useState<string | null>(null);
  const columns = useColumns(283);
  const entry = speedDial.find(({ id }) => id === selected);
  const dial = () => entry && onDial(entry);
  return (
    <Page windowId={windowId} title={t('moreEntries.title')} size={[300, 219]} onEnter={dial} onClose={onClose}>
      <At box={[8, 8, 32, 32]}>
        <img src={SpeedDialIcon} alt="" />
      </At>
      <At box={[45, 8, 210]}>{t('moreEntries.text')}</At>
      <At box={[8, 49, 285, 122]}>
        <DetailsList
          label={t('moreEntries.title')}
          columns={columns}
          rows={speedDial.map(({ id, name, address }) => ({ id, cells: [name, address] }))}
          selected={selected}
          onSelect={setSelected}
          onOpen={dial}
        />
      </At>
      <PageButton box={[8, 187, 90, 23]} label={t('placeCall')} disabled={!entry} onClick={() => dial()} />
      <PageButton box={[105, 187, 90, 23]} label={t('moreEntries.edit')} onClick={onEdit} />
      <PageButton box={[202, 187, 90, 23]} label={t('cancel')} onClick={onClose} />
    </Page>
  );
};
