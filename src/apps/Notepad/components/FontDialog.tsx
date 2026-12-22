import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './notepad.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { FONT_FAMILIES, FONT_SIZES, fontStyle, NotepadFont } from '../font';

interface FontDialogProps {
  windowId: string;
  font: NotepadFont;
  onSubmit: (font: NotepadFont) => void;
  onClose: () => void;
}

const STYLES = [
  { key: 'regular', bold: false, italic: false },
  { key: 'italic', bold: false, italic: true },
  { key: 'bold', bold: true, italic: false },
  { key: 'boldItalic', bold: true, italic: true },
];

/** « Police ». */
export const FontDialog: React.FC<FontDialogProps> = ({ windowId, font, onSubmit, onClose }) => {
  const { t } = useTranslation('Notepad', { keyPrefix: 'font' });
  const { t: tCommon } = useTranslation();
  const [draft, setDraft] = useState(font);
  const styleIndex = STYLES.findIndex((style) => style.bold === draft.bold && style.italic === draft.italic);

  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={() => onSubmit(draft)}>
      <div className={styles.fontLists}>
        <label>
          <span>{t('family')}</span>
          <Select size={6} value={draft.family} onChange={(event) => setDraft({ ...draft, family: event.target.value })}>
            {FONT_FAMILIES.map((family) => (
              <option key={family}>{family}</option>
            ))}
          </Select>
        </label>
        <label>
          <span>{t('style')}</span>
          <Select
            size={6}
            value={styleIndex}
            onChange={(event) => {
              const { bold, italic } = STYLES[Number(event.target.value)];
              setDraft({ ...draft, bold, italic });
            }}
          >
            {STYLES.map((style, index) => (
              <option key={style.key} value={index}>
                {t(style.key)}
              </option>
            ))}
          </Select>
        </label>
        <label>
          <span>{t('size')}</span>
          <Select
            size={6}
            value={draft.size}
            onChange={(event) => setDraft({ ...draft, size: Number(event.target.value) })}
          >
            {FONT_SIZES.map((size) => (
              <option key={size}>{size}</option>
            ))}
          </Select>
        </label>
      </div>
      <fieldset className={styles.fontSample}>
        <legend>{t('sample')}</legend>
        <span style={fontStyle(draft)}>AaBbYyZz</span>
      </fieldset>
      <div className={styles.dialogButtonsRow}>
        <Button onClick={() => onSubmit(draft)}>{tCommon('dialog.ok')}</Button>
        <Button onClick={onClose}>{tCommon('dialog.cancel')}</Button>
      </div>
    </Dialog>
  );
};
