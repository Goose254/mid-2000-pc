import React from 'react';
import { useTranslation } from 'react-i18next';

import RecorderIcon from '@/assets/icons/recorder.svg';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import { SAMPLE_RATE } from '../wave';

interface RecorderPropertiesProps {
  windowId: string;
  name: string;
  /** Durée, déjà écrite. */
  seconds: string;
  /** Taille des données, en octets. */
  size: number;
  onClose: () => void;
}

/** « Propriétés pour… » : le format du son. */
export const RecorderProperties: React.FC<RecorderPropertiesProps> = ({ windowId, name, seconds, size, onClose }) => {
  const { t, i18n } = useTranslation('SystemTools', { keyPrefix: 'recorder' });
  const rows = [
    [68, 'copyright', t('noCopyright')],
    [91, 'length', seconds],
    [114, 'dataSize', t('bytes', { size: size.toLocaleString(i18n.language) })],
    [136, 'format', t('formatValue', { rate: (SAMPLE_RATE / 1000).toLocaleString(i18n.language, { minimumFractionDigits: 3 }) })],
  ] as const;
  const content = (
    <DialogPage size={[345, 300]}>
      <At box={[10, 11, 32, 32]}><img src={RecorderIcon} width={32} height={32} alt="" /></At>
      <At box={[116, 18, 216, 20]}><Input value={name} readOnly aria-label={t('properties')} /></At>
      {rows.map(([y, key, value]) => (
        <React.Fragment key={key}>
          <At box={[10, y, 104]}>{t(key)}</At>
          <At box={[116, y, 222]}>{value}</At>
        </React.Fragment>
      ))}
      <PageGroup box={[10, 169, 324, 115]} label={t('conversion')}>
        <At box={[21, 188, 32, 32]}><img src={RecorderIcon} width={32} height={32} alt="" /></At>
        <At box={[60, 188, 260]}>{t('conversionNote')}</At>
        <At box={[60, 234, 120]}>{t('chooseFrom')}</At>
        <At box={[60, 250, 135, 21]}><Select value="all" aria-label={t('chooseFrom')} onChange={() => undefined}><option value="all">{t('allFormats')}</option></Select></At>
        {/* Un seul format d'enregistrement : il n'y a rien à convertir. */}
        <At box={[204, 249, 122, 23]}><Button disabled>{t('convert')}</Button></At>
      </PageGroup>
    </DialogPage>
  );
  return <SheetDialog windowId={windowId} title={t('propertiesFor', { name })} width={349} panelHeight={300} tabs={[{ label: t('details'), content }]} hasChanges={false} onApply={() => undefined} onClose={onClose} />;
};
