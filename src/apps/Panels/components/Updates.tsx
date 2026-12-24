import React from 'react';
import { useTranslation } from 'react-i18next';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useSecurityStore } from '@/common/stores/securityStore';
import { tried } from '@/common/tips/triedStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { UpdatesPage } from './UpdatesPage';

/** « Mises à jour automatiques » (`wuaucpl.cpl`). */
export const UpdatesMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'updates' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useSecurityStore);
  const submit = () => {
    apply();
    if (draft.updates === 'off') tried('couper-les-mises-a-jour');
  };
  return <SheetWindow windowId={windowId} hasChanges={hasChanges} onApply={submit} tabs={[{ label: t('tab'), content: <UpdatesPage settings={draft} onEdit={edit} /> }]} />;
};
