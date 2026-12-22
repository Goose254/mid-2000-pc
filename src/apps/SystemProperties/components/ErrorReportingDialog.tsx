import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import ErrorsIcon from '@/assets/panels/system-errors.png';

/** « Rapport d'erreurs ». */
export const ErrorReportingDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'errors' });
  const { settings, change } = useSystemSettingsStore();
  const [draft, setDraft] = useState({
    reportsErrors: settings.reportsErrors,
    warnsCritical: settings.warnsCritical,
    reportsWindows: settings.reportsWindows,
    reportsPrograms: settings.reportsPrograms,
  });
  const check = (key: 'warnsCritical' | 'reportsWindows' | 'reportsPrograms', disabled: boolean) => (
    <Checkbox label={t(key)} disabled={disabled} checked={draft[key]} onChange={({ target }) => setDraft({ ...draft, [key]: target.checked })} />
  );
  return (
    <PageDialog windowId={windowId} title={t('title')} size={[316, 281]} ok={[152, 250]} cancel={[232, 250]} onSubmit={() => change(draft)} onClose={onClose}>
      <At box={[16, 13, 32, 32]}><img src={ErrorsIcon} alt="" /></At>
      <At box={[62, 15, 240, 52]}>{t('note')}</At>
      <At box={[44, 81, 243, 15]}><Radio name="errors" label={t('off')} checked={!draft.reportsErrors} onChange={() => setDraft({ ...draft, reportsErrors: false })} /></At>
      <At box={[63, 101, 234, 26]}>{check('warnsCritical', draft.reportsErrors)}</At>
      <At box={[44, 140, 243, 15]}><Radio name="errors" label={t('on')} checked={draft.reportsErrors} onChange={() => setDraft({ ...draft, reportsErrors: true })} /></At>
      <At box={[63, 158, 225, 26]}>{check('reportsWindows', !draft.reportsErrors)}</At>
      <At box={[63, 187, 200, 26]}>{check('reportsPrograms', !draft.reportsErrors)}</At>
    </PageDialog>
  );
};
