import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './solitaire.module.scss';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { BACK_COUNT, backUrl } from '../cardArt';
import type { SolitaireSettings } from '../settings';

interface SettingsDialogProps {
  windowId: string;
  settings: SolitaireSettings;
  onSubmit: (settings: SolitaireSettings) => void;
  onClose: () => void;
}

/** « Options » : tirage, comptage des points, chronomètre. */
export const OptionsDialog: React.FC<SettingsDialogProps> = ({ windowId, settings, onSubmit, onClose }) => {
  const { t } = useTranslation('Solitaire', { keyPrefix: 'options' });
  const [draft, setDraft] = useState(settings);
  const change = (values: Partial<SolitaireSettings>) => setDraft({ ...draft, ...values });
  const checkbox = (key: 'isTimed' | 'showStatusBar' | 'outlineDragging' | 'keepScore', disabled = false) => (
    <Checkbox label={t(key)} checked={draft[key]} disabled={disabled} onChange={(event) => change({ [key]: event.target.checked })} />
  );
  return (
    <FormDialog windowId={windowId} title={t('title')} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <div className={styles.optionGroups}>
        <fieldset>
          <legend>{t('draw')}</legend>
          {([1, 3] as const).map((count) => (
            <Radio key={count} name="draw" label={t(`draw${count}`)} checked={draft.drawCount === count} onChange={() => change({ drawCount: count })} />
          ))}
        </fieldset>
        <fieldset>
          <legend>{t('scoring')}</legend>
          {(['standard', 'vegas', 'none'] as const).map((scoring) => (
            <Radio key={scoring} name="scoring" label={t(scoring)} checked={draft.scoring === scoring} onChange={() => change({ scoring })} />
          ))}
        </fieldset>
      </div>
      {checkbox('isTimed')}
      {checkbox('showStatusBar')}
      {checkbox('outlineDragging')}
      {checkbox('keepScore', draft.scoring !== 'vegas')}
    </FormDialog>
  );
};

/** « Choix du dos des cartes ». */
export const DeckDialog: React.FC<SettingsDialogProps> = ({ windowId, settings, onSubmit, onClose }) => {
  const { t } = useTranslation('Solitaire');
  const [back, setBack] = useState(settings.back);
  return (
    <FormDialog windowId={windowId} title={t('deck.title')} onSubmit={() => onSubmit({ ...settings, back })} onClose={onClose}>
      <div className={styles.backs}>
        {Array.from({ length: BACK_COUNT }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-label={t('deck.back', { number: index + 1 })}
            aria-pressed={back === index}
            onClick={() => setBack(index)}
            onDoubleClick={() => {
              onSubmit({ ...settings, back: index });
              onClose();
            }}
          >
            <img src={backUrl(index)} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </FormDialog>
  );
};
