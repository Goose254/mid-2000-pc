import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './display.module.scss';

import { useEffectsStore, VisualEffect } from '@/common/stores/effectsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';

/** « Effets », depuis l'onglet « Apparence ». */
export const EffectsDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'effects' });
  const { settings, change } = useEffectsStore();
  const [draft, setDraft] = useState(settings);

  /** Case à cocher d'un effet que « Options de performances » règle aussi. */
  const toggle = (effect: VisualEffect, label: string) => (
    <Checkbox
      label={label}
      checked={!draft.off.includes(effect)}
      onChange={({ target }) => setDraft({ ...draft, off: target.checked ? draft.off.filter((other) => other !== effect) : [...draft.off, effect] })}
    />
  );

  return (
    <FormDialog windowId={windowId} title={t('title')} buttonsBelow onSubmit={() => change(draft)} onClose={onClose}>
      <div className={styles.effects}>
        {toggle('animations', t('transition'))}
        <Select disabled={draft.off.includes('animations')}>
          <option>{t('fade')}</option>
        </Select>
        <span>{t('smooth')}</span>
        <Select aria-label={t('smooth')} value={draft.clearType ? 'clearType' : 'standard'} onChange={({ target }) => setDraft({ ...draft, clearType: target.value === 'clearType' })}>
          <option value="standard">{t('standard')}</option>
          <option value="clearType">{t('clearType')}</option>
        </Select>
        <Checkbox label={t('largeIcons')} disabled />
        {toggle('menuShadows', t('menuShadows'))}
        {toggle('dragContents', t('dragContents'))}
        <Checkbox label={t('hideUnderline')} defaultChecked disabled />
      </div>
    </FormDialog>
  );
};
