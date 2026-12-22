import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import DialIcon from '@/assets/phone-dialer/dial.png';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { saveSpeedDial, useDialerStore, type CallKind, type Entry } from '../settings';
import { Keypad } from './Keypad';
import { Page, PageButton } from './Page';

interface DialDialogProps {
  windowId?: string;
  initial?: string;
  onDial: (entry: Entry) => void;
  onClose: () => void;
}

/** « Numéroter ». Les touches occupent la place libre au-dessus du numéro ; Windows ne les montrait que pendant l'appel. */
export const DialDialog: React.FC<DialDialogProps> = ({ windowId, initial = '', onDial, onClose }) => {
  const { t } = useTranslation('PhoneDialer');
  const { redial, defaultKind } = useDialerStore((state) => state.settings);
  const [address, setAddress] = useState(initial);
  const [kind, setKind] = useState<CallKind>(defaultKind);
  const [isKept, setIsKept] = useState(false);
  const isValid = address.trim() !== '';

  const dial = () => {
    if (!isValid) return;
    const entry = { name: address.trim(), address: address.trim(), kind };
    if (isKept) saveSpeedDial(entry);
    onDial(entry);
  };

  return (
    <Page windowId={windowId} title={t('dial.title')} size={[327, 237]} onEnter={dial} onClose={onClose}>
      <At box={[8, 2, 32, 32]}>
        <img src={DialIcon} alt="" />
      </At>
      <At box={[46, 5, 270]}>{t('dial.text')}</At>
      <At box={[15, 60, 80]}>{t('dial.address')}</At>
      {kind === 'phone' && (
        <At box={[97, 54, 216, 21]}>
          <Keypad onKey={(key) => setAddress((text) => text + key)} />
        </At>
      )}
      <At box={[15, 78, 298, 21]}>
        <Input
          data-autofocus=""
          aria-label={t('dial.address')}
          value={address}
          dropdownOptions={redial.map((entry) => entry.address)}
          onChange={({ target }) => setAddress(target.value)}
        />
      </At>
      <PageGroup box={[15, 109, 300, 50]} label={t('dial.as')}>
        <At box={[50, 130, 130, 16]}>
          <Radio name="kind" label={t('kind.phone')} checked={kind === 'phone'} onChange={() => setKind('phone')} />
        </At>
        <At box={[200, 130, 110, 16]}>
          <Radio name="kind" label={t('kind.internet')} checked={kind === 'internet'} onChange={() => setKind('internet')} />
        </At>
      </PageGroup>
      <At box={[15, 167, 300, 16]}>
        <Checkbox label={t('dial.keep')} checked={isKept} onChange={({ target }) => setIsKept(target.checked)} />
      </At>
      <PageButton box={[132, 200, 88, 23]} label={t('placeCall')} disabled={!isValid} onClick={dial} />
      <PageButton box={[226, 200, 88, 23]} label={t('cancel')} onClick={onClose} />
    </Page>
  );
};
