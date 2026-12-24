import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import HeartsIcon from '@/assets/icons/hearts.svg';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { HeartsOptions, SPEEDS } from '../options';

interface OptionsDialogProps {
  windowId: string;
  options: HeartsOptions;
  /** Noms actuels des adversaires. */
  names: string[];
  onSubmit: (options: Partial<HeartsOptions>) => void;
  onClose: () => void;
}

export const OptionsDialog: React.FC<OptionsDialogProps> = ({ windowId, options, names, onSubmit, onClose }) => {
  const { t } = useTranslation('Hearts', { keyPrefix: 'options' });
  const [speed, setSpeed] = useState(options.speed);
  const [draft, setDraft] = useState(names);
  // Un nom effacé redevient celui d'origine.
  const submit = () => {
    onSubmit({ speed, names: draft.map((name, index) => (name.trim() === names[index] ? options.names[index] : name.trim())) });
    if (draft.some((name, index) => name.trim() !== names[index])) tried('dame-de-pique-noms');
  };
  return (
    <PageDialog windowId={windowId} title={t('title')} size={[270, 240]} ok={[186, 15]} cancel={[186, 42]} onSubmit={submit} onClose={onClose}>
      <PageGroup box={[8, 8, 150, 93]} label={t('speed')}>
        {SPEEDS.map((name, index) => (
          <At key={name} box={[15, 29 + index * 23, 128, 16]}>
            <Radio name="speed" label={t(name)} checked={speed === name} onChange={() => setSpeed(name)} />
          </At>
        ))}
      </PageGroup>
      <PageGroup box={[8, 112, 150, 115]} label={t('names')}>
        {draft.map((name, index) => (
          <At key={index} box={[15, 136 + index * 28, 75, 23]}>
            <Input
              value={name}
              maxLength={14}
              aria-label={`${t('names')} ${index + 1}`}
              onChange={(event) => setDraft(draft.map((other, player) => (player === index ? event.target.value : other)))}
            />
          </At>
        ))}
      </PageGroup>
    </PageDialog>
  );
};

/** « Citation... » : celle que Windows donne dans chaque langue. */
export const QuoteDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Hearts', { keyPrefix: 'quote' });
  return (
    <Dialog windowId={windowId} title={t('title')} onClose={onClose} onEnter={onClose}>
      <DialogPage size={[248, 119]}>
        <At box={[22, 12, 32, 32]}><img src={HeartsIcon} alt="" width={32} height={32} /></At>
        <At box={[75, 8, 160]}>{t('text')}</At>
        <At box={[75, 49, 156]}>{t('author')}</At>
        <At box={[86, 84, 75, 23]}><Button autoFocus onClick={onClose}>OK</Button></At>
      </DialogPage>
    </Dialog>
  );
};
