import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { DEVICES } from '@/common/stores/devicesStore';
import AudioVideoIcon from '@/assets/phone-dialer/audio-video.png';
import LinesIcon from '@/assets/phone-dialer/lines.png';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import { useDialerStore } from '../settings';
import { PageButton } from './Page';

const SIZE: [number, number] = [438, 275];
/** Noms des lignes que Windows installe avec les services de téléphonie. */
const LINES = { phone: 'Modem 56K V.92', internet: 'H323 Line', conference: 'IPCONF LINE' };

const Choice: React.FC<{ label: string; at: [x: number, y: number]; field: [x: number, width: number]; value: string }> = ({ label, at: [x, y], field: [left, width], value }) => (
  <>
    <At box={[x, y + 3, left - x - 4]}>{label}</At>
    <At box={[left, y, width, 21]}>
      <Select aria-label={label}>
        <option>{value}</option>
      </Select>
    </At>
  </>
);

/** « Options » : lignes et périphériques, d'après `avtapi.dll`. La machine n'a qu'un choix pour chacun. */
export const OptionsDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('PhoneDialer', { keyPrefix: 'options' });
  const { settings, change } = useDialerStore();
  const [defaultKind, setDefaultKind] = useState(settings.defaultKind);
  const [cancelsEcho, setCancelsEcho] = useState(settings.cancelsEcho);
  const sound = DEVICES.find((device) => device.class === 'audio')!.name;

  const lines = (
    <DialogPage size={SIZE}>
      <At box={[8, 8, 32, 32]}>
        <img src={LinesIcon} alt="" />
      </At>
      <PageButton box={[50, 10, 200, 23]} label={t('telephony')} disabled onClick={() => {}} />
      <PageGroup box={[8, 49, 270, 47]} label={t('defaultLine')}>
        <At box={[52, 70, 100, 16]}>
          <Radio name="line" label={t('phone')} checked={defaultKind === 'phone'} onChange={() => setDefaultKind('phone')} />
        </At>
        <At box={[170, 70, 100, 16]}>
          <Radio name="line" label={t('internet')} checked={defaultKind === 'internet'} onChange={() => setDefaultKind('internet')} />
        </At>
      </PageGroup>
      <PageGroup box={[8, 106, 416, 114]} label={t('lines')}>
        <Choice label={t('phoneLine')} at={[48, 133]} field={[183, 232]} value={LINES.phone} />
        <Choice label={t('internetLine')} at={[48, 159]} field={[183, 232]} value={LINES.internet} />
        <Choice label={t('conferenceLine')} at={[48, 185]} field={[183, 232]} value={LINES.conference} />
      </PageGroup>
    </DialogPage>
  );

  const devices = (
    <DialogPage size={SIZE}>
      <At box={[10, 8, 32, 32]}>
        <img src={AudioVideoIcon} alt="" />
      </At>
      <PageButton box={[50, 10, 141, 23]} label={t('audioSettings')} onClick={() => useAppsStore.getState().launchApp('mmsys.cpl')} />
      <At box={[33, 49, 390, 16]}>
        <Checkbox label={t('usbPhone')} disabled />
      </At>
      <At box={[33, 72, 390, 16]}>
        <Checkbox label={t('echo')} checked={cancelsEcho} onChange={({ target }) => setCancelsEcho(target.checked)} />
      </At>
      <PageGroup box={[6, 98, 422, 166]} label={t('devices')}>
        <Choice label={t('line')} at={[33, 120]} field={[76, 158]} value={LINES.phone} />
        <Choice label={t('recording')} at={[51, 153]} field={[159, 256]} value={sound} />
        <Choice label={t('playback')} at={[51, 179]} field={[159, 256]} value={sound} />
        <Choice label={t('camera')} at={[51, 205]} field={[159, 256]} value={t('noDevice')} />
        <At box={[51, 236, 110, 16]}>
          <Checkbox label={t('video')} disabled />
        </At>
        <At box={[171, 237, 184]}>{t('windows')}</At>
        <At box={[356, 233, 60, 21]}>
          <Input aria-label={t('windows')} value="6" disabled readOnly />
        </At>
      </PageGroup>
    </DialogPage>
  );

  return (
    <SheetDialog
      windowId={windowId}
      title={t('title')}
      width={460}
      panelHeight={SIZE[1]}
      tabs={[
        { label: t('linesTab'), content: lines },
        { label: t('devicesTab'), content: devices },
      ]}
      hasChanges={defaultKind !== settings.defaultKind || cancelsEcho !== settings.cancelsEcho}
      onApply={() => change({ defaultKind, cancelsEcho })}
      onClose={onClose}
    />
  );
};
