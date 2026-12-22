import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './solitaire.module.scss';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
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
    <PageDialog windowId={windowId} title={t('title')} size={[276, 166]} ok={[67, 136]} cancel={[149, 136]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <PageGroup box={[6, 6, 122, 58]} label={t('draw')}>
        {([1, 3] as const).map((count, index) => (
          <At key={count} box={[12, 21 + index * 20, 112, 16]}>
            <Radio name="draw" label={t(`draw${count}`)} checked={draft.drawCount === count} onChange={() => change({ drawCount: count })} />
          </At>
        ))}
      </PageGroup>
      <PageGroup box={[184, 6, 82, 78]} label={t('scoring')}>
        {(['standard', 'vegas', 'none'] as const).map((scoring, index) => (
          <At key={scoring} box={[190, 23 + index * 19, 72, 16]}>
            <Radio name="scoring" label={t(scoring)} checked={draft.scoring === scoring} onChange={() => change({ scoring })} />
          </At>
        ))}
      </PageGroup>
      <At box={[12, 72, 160, 16]}>{checkbox('isTimed')}</At>
      <At box={[12, 91, 160, 16]}>{checkbox('showStatusBar')}</At>
      <At box={[12, 110, 171, 16]}>{checkbox('outlineDragging')}</At>
      <At box={[190, 91, 80, 16]}>{checkbox('keepScore', draft.scoring !== 'vegas')}</At>
      <At box={[207, 110, 60, 13]} className={draft.scoring === 'vegas' ? '' : styles.off}>{t('keepScoreMore')}</At>
    </PageDialog>
  );
};

/** « Choix du dos des cartes ». */
export const DeckDialog: React.FC<SettingsDialogProps> = ({ windowId, settings, onSubmit, onClose }) => {
  const { t } = useTranslation('Solitaire');
  const [back, setBack] = useState(settings.back);
  return (
    <PageDialog windowId={windowId} title={t('deck.title')} size={[267, 182]} ok={[59, 153]} cancel={[141, 153]} onSubmit={() => onSubmit({ ...settings, back })} onClose={onClose}>
      {Array.from({ length: BACK_COUNT }, (_, index) => (
        <At key={index} box={[12 + (index % 6) * 42, 6 + Math.floor(index / 6) * 72, 39, 68]} className={styles.back}>
          <button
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
        </At>
      ))}
    </PageDialog>
  );
};
