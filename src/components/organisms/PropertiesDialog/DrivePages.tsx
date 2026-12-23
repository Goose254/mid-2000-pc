import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ActionList } from '@/apps/Drives/components/ActionList';
import { CONTENT_ICONS } from '@/apps/Drives/contentIcons';
import { ACTIONS, AutoPlayAction, Content, CONTENTS } from '@/apps/Drives/autoPlay';
import CdIcon from '@/assets/icons/cd-r.svg';
import DiskIcon from '@/assets/icons/local-disk.svg';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

export type AutoPlayDraft = Partial<Record<Content, AutoPlayAction>>;

/** Onglet « Exécution automatique » d'un lecteur amovible. */
export const AutoPlayPage: React.FC<{ draft: AutoPlayDraft; onChange: (draft: AutoPlayDraft) => void }> = ({ draft, onChange }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'autoPlay' });
  const [content, setContent] = useState<Content>('music');
  const chosen = draft[content];
  const set = (action: AutoPlayAction | undefined) => onChange({ ...draft, [content]: action });
  return (
    <DialogPage size={[340, 354]}>
      <At box={[10, 5, 320]}>{t('tabIntro')}</At>
      <At box={[10, 49, 318, 21]}>
        <Select aria-label={t('tabIntro')} value={content} onChange={({ target }) => setContent(target.value as Content)}>
          {CONTENTS.map((kind) => (
            <option key={kind} value={kind} data-icon={CONTENT_ICONS[kind]}>{t(`content.${kind}`)}</option>
          ))}
        </Select>
      </At>
      <PageGroup box={[10, 80, 318, 231]} label={t('actions')}>
        <At box={[16, 98, 306, 16]}><Radio name="autoplay" label={t('chooseAction')} checked={chosen !== undefined} onChange={() => set(ACTIONS[content][0])} /></At>
        <At box={[33, 120, 288, 134]}>
          <ActionList label={t('actions')} actions={ACTIONS[content]} selected={chosen ?? ACTIONS[content][0]} disabled={chosen === undefined} onSelect={set} />
        </At>
        <At box={[16, 270, 306, 16]}><Radio name="autoplay" label={t('askEachTime')} checked={chosen === undefined} onChange={() => set(undefined)} /></At>
      </PageGroup>
      <At box={[177, 320, 150, 23]}><Button disabled={chosen === undefined} onClick={() => set(undefined)}>{t('defaults')}</Button></At>
    </DialogPage>
  );
};

export interface RecordingDraft {
  isEnabled: boolean;
  speed: string;
  ejects: boolean;
}

/** Onglet « Enregistrement » du graveur. */
export const RecordingPage: React.FC<{ draft: RecordingDraft; onChange: (draft: RecordingDraft) => void }> = ({ draft, onChange }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'burn' });
  return (
    <DialogPage size={[340, 354]}>
      <At box={[10, 8, 32, 32]}><img src={CdIcon} width={32} height={32} alt="" /></At>
      <At box={[56, 8, 274]}>{t('tabIntro')}</At>
      <PageGroup box={[9, 55, 322, 285]} label={t('tabGroup')}>
        <At box={[20, 74, 302]}>{t('tabHelp')}</At>
        <At box={[20, 118, 285, 16]}><Checkbox label={t('tabEnable')} checked={draft.isEnabled} onChange={({ target }) => onChange({ ...draft, isEnabled: target.checked })} /></At>
        <At box={[20, 142, 302]}>{t('tabImage')}</At>
        <At box={[20, 190, 150, 21]}>
          <Select aria-label={t('tabImage')} disabled={!draft.isEnabled}><option data-icon={DiskIcon}>(C:)</option></Select>
        </At>
        <At box={[20, 220, 302]}>{t('tabSpeed')}</At>
        <At box={[20, 268, 150, 21]}>
          <Select aria-label={t('tabSpeed')} disabled={!draft.isEnabled} value={draft.speed} onChange={({ target }) => onChange({ ...draft, speed: target.value })}>
            {['max', '16', '4'].map((speed) => <option key={speed} value={speed}>{speed === 'max' ? t('fastest') : `${speed}x`}</option>)}
          </Select>
        </At>
        <At box={[20, 306, 302, 16]}><Checkbox label={t('tabEject')} disabled={!draft.isEnabled} checked={draft.ejects} onChange={({ target }) => onChange({ ...draft, ejects: target.checked })} /></At>
      </PageGroup>
    </DialogPage>
  );
};
