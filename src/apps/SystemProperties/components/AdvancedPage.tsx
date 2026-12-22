import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/atoms/Button/Button';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { ErrorReportingDialog } from './ErrorReportingDialog';
import { PerformanceDialog } from './PerformanceDialog';
import { StartupDialog } from './StartupDialog';
import { UserProfilesDialog } from './UserProfilesDialog';
import { VariablesDialog } from './VariablesDialog';

const DIALOGS = {
  performance: PerformanceDialog,
  profiles: UserProfilesDialog,
  startup: StartupDialog,
  variables: VariablesDialog,
  errors: ErrorReportingDialog,
};
type DialogKind = keyof typeof DIALOGS;

/** Hauts des trois cadres, de leur texte et de leur bouton. */
const GROUPS = [
  { kind: 'performance', top: 50, height: 98, text: 70, button: 117 },
  { kind: 'profiles', top: 161, height: 86, text: 180, button: 216 },
  { kind: 'startup', top: 265, height: 86, text: 284, button: 320 },
] as const;

/** Onglet « Avancé ». */
export const AdvancedPage: React.FC<{ windowId: string }> = ({ windowId }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'advancedPage' });
  const [kind, setKind] = useState<DialogKind | null>(null);
  const OpenDialog = kind && DIALOGS[kind];
  return (
    <DialogPage size={[384, 398]}>
      <At box={[15, 13, 364, 32]}>{t('note')}</At>
      {GROUPS.map(({ kind: group, top, height, text, button }) => (
        <PageGroup key={group} box={[10, top, 363, height]} label={t(group)}>
          <At box={[21, text, 339]}>{t(`${group}Note`)}</At>
          <At box={[290, button, 74, 23]}><Button aria-label={`${t('settings')} : ${t(group)}`} onClick={() => setKind(group)}>{t('settings')}</Button></At>
        </PageGroup>
      ))}
      <At box={[105, 364, 135, 23]}><Button onClick={() => setKind('variables')}>{t('variables')}</Button></At>
      <At box={[246, 364, 128, 23]}><Button onClick={() => setKind('errors')}>{t('errors')}</Button></At>
      {OpenDialog && <OpenDialog windowId={windowId} onClose={() => setKind(null)} />}
    </DialogPage>
  );
};
