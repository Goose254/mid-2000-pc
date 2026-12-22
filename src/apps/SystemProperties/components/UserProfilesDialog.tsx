import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { useCurrentUser, useUsersStore } from '@/common/stores/usersStore';
import { systemNow } from '@/common/utils/systemClock';
import { Button } from '@/components/atoms/Button/Button';
import { At, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import UsersIcon from '@/assets/panels/system-users.png';

/** « Profil des utilisateurs » : celui qui est ouvert ne peut être ni copié ni supprimé. */
export const UserProfilesDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t, i18n } = useTranslation('SystemProperties', { keyPrefix: 'users' });
  const users = useUsersStore((state) => state.users);
  const current = useCurrentUser();
  const computer = useComputerStore((state) => state.name);
  const [selected, setSelected] = useState(current?.id ?? null);
  const today = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(systemNow());
  /** Taille vraisemblable, toujours la même pour un compte. */
  const sizeOf = (name: string) => (1.4 + ([...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 300) / 100).toLocaleString(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <PageDialog windowId={windowId} title={t('title')} size={[384, 382]} ok={[218, 348]} cancel={[298, 348]} onSubmit={() => undefined} onClose={onClose}>
      <At box={[12, 18, 32, 32]}><img src={UsersIcon} alt="" /></At>
      <At box={[56, 15, 315, 65]}>{t('note')}</At>
      <At box={[12, 89, 315]}>{t('stored')}</At>
      <At box={[12, 107, 360, 141]}>
        <DetailsList
          label={t('stored')}
          columns={[{ label: t('name'), width: 138 }, { label: t('size'), width: 56 }, { label: t('type'), width: 45 }, { label: t('status'), width: 45 }, { label: t('modified') }]}
          rows={users.map(({ id, name }) => ({ id, cells: [`${computer}\\${name}`, t('megabytes', { size: sizeOf(name) }), t('local'), t('local'), today] }))}
          selected={selected}
          onSelect={setSelected}
        />
      </At>
      <At box={[122, 260, 90, 23]}><Button disabled>{t('changeType')}</Button></At>
      <At box={[218, 260, 75, 23]}><Button disabled>{t('delete')}</Button></At>
      <At box={[298, 260, 75, 23]}><Button disabled>{t('copyTo')}</Button></At>
      <At box={[12, 301, 360, 31]}>
        {t('create')} <PageLink onClick={() => void useAppsStore.getState().launchApp('nusrmgr.cpl')}>{t('createLink')}</PageLink>.
      </At>
    </PageDialog>
  );
};
