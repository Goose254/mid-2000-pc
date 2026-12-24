import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import styles from './PropertiesDialog.module.scss';

import { openPath } from '@/apps/openPath';
import { isDriveRoot, SPECIAL_PATHS } from '@/apps/Explorer/model';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import FolderIcon from '@/assets/icons/shared-folder.svg';
import NetworkIcon from '@/assets/icons/network-places.svg';
import InfoIcon from '@/assets/icons/message-info.svg';
import { isUsedByWindows, SharingDraft } from './sharing';

interface SharingPageProps {
  path: string;
  draft: SharingDraft;
  onChange: (draft: SharingDraft) => void;
}

/** Onglet « Partage » d'un dossier du disque dur, ou du disque lui-même. */
export const SharingPage: React.FC<SharingPageProps> = ({ path, draft, onChange }) => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'sharing' });
  const [isWarned, setIsWarned] = useState(draft.isShared);
  const isLocked = isUsedByWindows(path);

  return (
    <DialogPage size={[340, 367]}>
      {isDriveRoot(path) && !isWarned ? (
        <At box={[10, 6, 320, 133]}>
          <p>{t('rootWarning')}</p>
          <p><PageLink onClick={() => setIsWarned(true)}>{t('rootAnyway')}</PageLink>.</p>
        </At>
      ) : (
        <>
          <PageGroup box={[6, 6, 328, 133]} label={t('local')}>
            <At box={[17, 24, 32, 32]}><img src={FolderIcon} alt="" width={32} height={32} /></At>
            <At box={[56, 24, 272, 39]}>
              <Trans t={t} i18nKey="localText" components={{ documents: <PageLink onClick={() => openPath(SPECIAL_PATHS.sharedDocuments)}>{null}</PageLink> }} />
            </At>
            <At box={[56, 70, 272, 39]}>{t('privateText')}</At>
            <At box={[56, 117, 272, 16]}><Checkbox disabled label={t('private')} checked={false} onChange={() => undefined} /></At>
          </PageGroup>
          <PageGroup box={[6, 145, 328, 135]} label={t('network')}>
            <At box={[17, 161, 32, 32]}><img src={NetworkIcon} alt="" width={32} height={32} /></At>
            <At box={[52, 161, 276, 41]}>{t('networkText')}</At>
            <At box={[42, 208, 290, 16]}>
              <Checkbox label={t('share')} disabled={isLocked} checked={draft.isShared} onChange={({ target }) => onChange({ ...draft, isShared: target.checked })} />
            </At>
            <At box={[42, 232, 98, 13]}><span className={draft.isShared ? undefined : styles.disabledText}>{t('name')}</span></At>
            <At box={[142, 229, 184, 23]}>
              <Input aria-label={t('name')} disabled={!draft.isShared} maxLength={80} value={draft.name} onChange={({ target }) => onChange({ ...draft, name: target.value })} />
            </At>
            <At box={[42, 257, 290, 16]}>
              <Checkbox label={t('writable')} disabled={!draft.isShared} checked={draft.isShared && draft.isWritable} onChange={({ target }) => onChange({ ...draft, isWritable: target.checked })} />
            </At>
          </PageGroup>
          {isLocked && (
            <>
              <At box={[6, 286, 32, 32]}><img src={InfoIcon} alt="" width={32} height={32} /></At>
              <At box={[44, 286, 288, 60]}>{t('system')}</At>
            </>
          )}
        </>
      )}
    </DialogPage>
  );
};
