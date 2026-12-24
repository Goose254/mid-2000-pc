import React from 'react';
import { useTranslation } from 'react-i18next';

import type { ParallelPort } from '@/common/stores/portsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

const METHODS: [ParallelPort['interrupt'], y: number][] = [['try', 32], ['never', 65], ['any', 98]];
const PORT_NUMBERS = [1, 2, 3];

/** « Paramètres du port » d'un port imprimante, d'après `msports.dll`. */
export const ParallelPage: React.FC<{ port: ParallelPort; onChange: (port: ParallelPort) => void }> = ({ port, onChange }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.parallel' });
  return (
    <DialogPage size={[402, 354]}>
      <PageGroup box={[10, 6, 380, 130]} label={t('method')}>
        {METHODS.map(([method, y]) => (
          <At key={method} box={[22, y, 350, 16]}>
            <Radio name="interrupt" label={t(method)} checked={port.interrupt === method} onChange={() => onChange({ ...port, interrupt: method })} />
          </At>
        ))}
      </PageGroup>
      <At box={[10, 154, 380, 16]}><Checkbox label={t('legacy')} checked={port.isLegacy} onChange={({ target }) => onChange({ ...port, isLegacy: target.checked })} /></At>
      <At box={[10, 183, 120]}>{t('number')}</At>
      <At box={[135, 180, 123]}>
        <Select aria-label={t('number')} value={port.number} onChange={({ target }) => onChange({ ...port, number: Number(target.value) })}>
          {PORT_NUMBERS.map((number) => <option key={number} value={number}>{`LPT${number}`}</option>)}
        </Select>
      </At>
    </DialogPage>
  );
};
