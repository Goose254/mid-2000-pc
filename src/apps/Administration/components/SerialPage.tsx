import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import {
  BAUD_RATES, BUFFER_DEFAULTS, DATA_BITS, FlowControl, FLOWS, LINE_DEFAULTS, PARITIES, Parity, RECEIVE_LEVELS, SerialPort, STOP_BITS, TRANSMIT_LEVELS,
} from '@/common/stores/portsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

interface SerialProps {
  windowId: string;
  port: SerialPort;
  onChange: (port: SerialPort) => void;
}

const PORT_NUMBERS = Array.from({ length: 256 }, (_, index) => index + 1);

/** « Paramètres avancés pour COM1 » : les tampons du circuit série, et le numéro du port. */
const AdvancedDialog: React.FC<SerialProps & { onClose: () => void }> = ({ windowId, port, onChange, onClose }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.serial' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [draft, setDraft] = useState(port);
  const submit = () => {
    onChange(draft);
    onClose();
  };
  const buffers = [
    { key: 'receive', levels: RECEIVE_LEVELS, y: 107 },
    { key: 'transmit', levels: TRANSMIT_LEVELS, y: 151 },
  ] as const;
  return (
    <Dialog hasHelp windowId={windowId} title={t('advancedTitle', { number: port.number })} onClose={onClose} onEnter={submit}>
      <DialogPage isDialog size={[632, 260]}>
        <PageGroup box={[10, 24, 510, 179]} label="">
          <At box={[38, 24, 440, 16]} isFrameTitle>
            <Checkbox label={t('buffers')} checked={draft.hasBuffers} onChange={({ target }) => setDraft({ ...draft, hasBuffers: target.checked })} />
          </At>
          <At box={[52, 57, 440]}>{t('low')}</At>
          <At box={[52, 81, 440]}>{t('high')}</At>
          {buffers.map(({ key, levels, y }) => (
            <React.Fragment key={key}>
              <At box={[27, y, 68]}>{t(key)}</At>
              <At box={[100, y + 7, 56]}>{t('lowest', { value: levels[0] })}</At>
              <At box={[159, y, 254, 32]}>
                <input
                  type="range"
                  data-ticks=""
                  style={{ '--ticks': levels.length - 1 } as React.CSSProperties}
                  min={0}
                  max={levels.length - 1}
                  aria-label={t(key)}
                  aria-valuetext={String(draft[key])}
                  disabled={!draft.hasBuffers}
                  value={levels.indexOf(draft[key])}
                  onChange={({ target }) => setDraft({ ...draft, [key]: levels[Number(target.value)] })}
                />
              </At>
              <At box={[422, y + 7, 64]}>{t('highest', { value: levels[levels.length - 1] })}</At>
              <At box={[488, y + 7, 30]}>({draft[key]})</At>
            </React.Fragment>
          ))}
        </PageGroup>
        <At box={[12, 224, 110]}>{t('number')}</At>
        <At box={[124, 221, 162]}>
          <Select aria-label={t('number')} value={draft.number} onChange={({ target }) => setDraft({ ...draft, number: Number(target.value) })}>
            {PORT_NUMBERS.map((number) => <option key={number} value={number}>{`COM${number}`}</option>)}
          </Select>
        </At>
        <At box={[528, 31, 94, 23]}><Button data-autofocus="" onClick={submit}>{tDialog('ok')}</Button></At>
        <At box={[528, 62, 94, 23]}><Button onClick={onClose}>{tDialog('cancel')}</Button></At>
        <At box={[528, 93, 94, 23]}><Button onClick={() => setDraft({ ...draft, ...BUFFER_DEFAULTS })}>{t('defaults')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};

/** « Paramètres du port » d'un port série, d'après `msports.dll`. */
export const SerialPage: React.FC<SerialProps> = ({ windowId, port, onChange }) => {
  const { t, i18n } = useTranslation('Administration', { keyPrefix: 'devices.serial' });
  const [isAdvanced, setIsAdvanced] = useState(false);
  const decimal = (value: number) => value.toLocaleString(i18n.language, { useGrouping: false });
  const rows: { key: 'baud' | 'data' | 'parity' | 'stop' | 'flow'; y: number; options: [value: string | number, label: string][] }[] = [
    { key: 'baud', y: 28, options: BAUD_RATES.map((rate) => [rate, String(rate)]) },
    { key: 'data', y: 62, options: DATA_BITS.map((bits) => [bits, String(bits)]) },
    { key: 'parity', y: 96, options: PARITIES.map((parity) => [parity, t(`parities.${parity}`)]) },
    { key: 'stop', y: 130, options: STOP_BITS.map((bits) => [bits, decimal(bits)]) },
    { key: 'flow', y: 162, options: FLOWS.map((flow) => [flow, t(`flows.${flow}`)]) },
  ];
  const choose = (key: (typeof rows)[number]['key'], value: string) => {
    if (key === 'parity') onChange({ ...port, parity: value as Parity });
    else if (key === 'flow') onChange({ ...port, flow: value as FlowControl });
    else onChange({ ...port, [key]: Number(value) });
  };
  return (
    <DialogPage size={[402, 354]}>
      <PageGroup box={[10, 6, 380, 193]} label="">
        {rows.map(({ key, y, options }) => (
          <React.Fragment key={key}>
            <At box={[24, y + 3, 183]} className={styles.fieldName}>{t(key)}</At>
            <At box={[213, y, 148]}>
              <Select aria-label={t(key)} value={port[key]} onChange={({ target }) => choose(key, target.value)}>
                {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </At>
          </React.Fragment>
        ))}
      </PageGroup>
      <At box={[24, 211, 172, 23]}><Button onClick={() => setIsAdvanced(true)}>{t('advanced')}</Button></At>
      <At box={[202, 211, 172, 23]}><Button onClick={() => onChange({ ...port, ...LINE_DEFAULTS })}>{t('restore')}</Button></At>
      {isAdvanced && <AdvancedDialog windowId={windowId} port={port} onChange={onChange} onClose={() => setIsAdvanced(false)} />}
    </DialogPage>
  );
};
