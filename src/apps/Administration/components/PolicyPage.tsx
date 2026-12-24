import React from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';

export interface PolicyDraft {
  isCached: boolean;
  hasDiskCache: boolean;
}

interface PolicyPageProps {
  /** Un disque amovible choisit entre rapidité et performance ; le disque dur, lui, ne se retire pas. */
  isRemovable: boolean;
  draft: PolicyDraft;
  onChange: (draft: PolicyDraft) => void;
}

/** « Stratégies » d'un lecteur de disque, d'après `storprop.dll`. */
export const PolicyPage: React.FC<PolicyPageProps> = ({ isRemovable, draft, onChange }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.policies' });
  const [before, link, after] = t('performanceNote').split(/<\/?a>/);
  const choose = (isCached: boolean) => () => onChange({ ...draft, isCached });
  return (
    <DialogPage size={[402, 375]}>
      <PageGroup box={[10, 11, 380, 351]} label={t('group')}>
        <At box={[39, 46, 340, 16]}><Radio name="policy" label={t('fast')} disabled={!isRemovable} checked={!draft.isCached} onChange={choose(false)} /></At>
        <At box={[56, 70, 322]}>{t('fastNote')}</At>
        <At box={[39, 115, 340, 16]}><Radio name="policy" label={t('performance')} disabled={!isRemovable} checked={draft.isCached} onChange={choose(true)} /></At>
        <At box={[56, 136, 322]}>
          {before}
          {isRemovable ? <PageLink onClick={() => void useAppsStore.getState().launchApp('hotplug.dll')}>{link}</PageLink> : link}
          {after}
        </At>
        <At box={[56, 218, 322, 16]}>
          <Checkbox label={t('cache')} disabled={isRemovable} checked={!isRemovable && draft.hasDiskCache} onChange={({ target }) => onChange({ ...draft, hasDiskCache: target.checked })} />
        </At>
        <At box={[72, 242, 306]}>{t('cacheNote')}</At>
      </PageGroup>
    </DialogPage>
  );
};
