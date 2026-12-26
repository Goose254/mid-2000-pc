import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { hostInfo } from '@/common/network/hosts';
import { neighbours } from '@/common/network/machine';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { dial, useChatSettingsStore } from '../conversation';

interface DialogProps {
  windowId: string;
  onClose: () => void;
}

/** « Sélectionner un ordinateur » : à qui parler. */
export const DialDialog: React.FC<DialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('WinChat');
  const [name, setName] = useState('');
  return (
    <PageDialog windowId={windowId} title={t('dialTitle')} size={[375, 78]} ok={[292, 8]} cancel={[292, 37]} isValid={name.trim() !== ''} onSubmit={() => dial(name)} onClose={onClose}>
      <At box={[4, 23, 108, 13]}>{t('computer')}</At>
      <At box={[112, 20, 172, 21]}>
        <Input
          data-autofocus=""
          aria-label={t('computer')}
          value={name}
          dropdownOptions={neighbours().slice(1).map((machine) => hostInfo(machine).name)}
          onDropdownValueSelect={setName}
          onChange={({ target }) => setName(target.value)}
        />
      </At>
    </PageDialog>
  );
};

/** « Préférences » : disposition des deux textes, police du correspondant. */
export const PreferencesDialog: React.FC<DialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('WinChat', { keyPrefix: 'preferences' });
  const { settings, change } = useChatSettingsStore();
  const [isStacked, setIsStacked] = useState(settings.isStacked);
  const [usesLocalFont, setUsesLocalFont] = useState(settings.usesLocalFont);
  return (
    <PageDialog windowId={windowId} title={t('title')} size={[288, 159]} ok={[208, 8]} cancel={[208, 36]} onSubmit={() => change({ isStacked, usesLocalFont })} onClose={onClose}>
      <PageGroup box={[6, 3, 195, 80]} label={t('style')}>
        <At box={[14, 26, 180, 16]}><Radio name="chat-style" label={t('stacked')} checked={isStacked} onChange={() => setIsStacked(true)} /></At>
        <At box={[14, 54, 180, 16]}><Radio name="chat-style" label={t('sideBySide')} checked={!isStacked} onChange={() => setIsStacked(false)} /></At>
      </PageGroup>
      <PageGroup box={[6, 86, 195, 67]} label={t('partner')}>
        <At box={[14, 104, 180, 16]}><Radio name="chat-font" label={t('partnerFont')} checked={!usesLocalFont} onChange={() => setUsesLocalFont(false)} /></At>
        <At box={[14, 127, 180, 16]}><Radio name="chat-font" label={t('localFont')} checked={usesLocalFont} onChange={() => setUsesLocalFont(true)} /></At>
      </PageGroup>
    </PageDialog>
  );
};
