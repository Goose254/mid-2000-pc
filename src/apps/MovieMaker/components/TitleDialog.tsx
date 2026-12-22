import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './movie.module.scss';

import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { Clip, TITLE_SECONDS } from '../movie';
import { ClipView } from './MovieScreen';

const BACKGROUNDS = ['#0a246a', '#000000', '#7a0d06', '#14560a', '#5a2a82', '#c86a10'];

export type TitlePlace = 'start' | 'before' | 'end';

interface TitleDialogProps {
  windowId: string;
  /** Titre à modifier ; absent, on en crée un. */
  clip?: Clip;
  canInsertBefore: boolean;
  onSubmit: (clip: Omit<Clip, 'id'>, place: TitlePlace) => void;
  onClose: () => void;
}

/** « Entrez le texte du titre » : texte, couleur et emplacement. */
export const TitleDialog: React.FC<TitleDialogProps> = ({ windowId, clip, canInsertBefore, onSubmit, onClose }) => {
  const { t } = useTranslation('MovieMaker', { keyPrefix: 'title' });
  const [text, setText] = useState(clip?.text ?? '');
  const [subtitle, setSubtitle] = useState(clip?.subtitle ?? '');
  const [background, setBackground] = useState(clip?.background ?? BACKGROUNDS[0]);
  const [place, setPlace] = useState<TitlePlace>('start');
  const draft: Omit<Clip, 'id'> = {
    seconds: TITLE_SECONDS,
    effect: 'none',
    transition: 'none',
    ...clip,
    kind: 'title',
    text: text.trim(),
    subtitle: subtitle.trim() || undefined,
    background,
  };
  return (
    <FormDialog windowId={windowId} title={t(clip ? 'edit' : 'add')} isValid={text.trim() !== ''} onSubmit={() => onSubmit(draft, place)} onClose={onClose}>
      <div className={styles.titleForm}>
        <label>
          {t('text')}
          <Input value={text} maxLength={60} autoFocus onChange={({ target }) => setText(target.value)} />
        </label>
        <label>
          {t('subtitle')}
          <Input value={subtitle} maxLength={80} onChange={({ target }) => setSubtitle(target.value)} />
        </label>
        {!clip && (
          <label>
            {t('place')}
            <Select value={place} onChange={({ target }) => setPlace(target.value as TitlePlace)}>
              <option value="start">{t('atStart')}</option>
              {canInsertBefore && <option value="before">{t('beforeSelected')}</option>}
              <option value="end">{t('atEnd')}</option>
            </Select>
          </label>
        )}
        <div role="radiogroup" aria-label={t('background')} className={styles.swatches}>
          {BACKGROUNDS.map((color, index) => (
            <button key={color} type="button" role="radio" aria-checked={color === background} aria-label={t('color', { number: index + 1 })} style={{ background: color }} onClick={() => setBackground(color)} />
          ))}
        </div>
        <div className={`${styles.screen} ${styles.titlePreview}`}>
          <div className={styles.layer}>
            <ClipView clip={{ ...draft, id: 0, text: draft.text || t('sample') }} />
          </div>
        </div>
      </div>
    </FormDialog>
  );
};
