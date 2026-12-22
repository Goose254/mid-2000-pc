import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './FontDialog.module.scss';

import { FONT_FAMILIES, FONT_SIZES, fontStyle, NotepadFont } from '@/apps/Notepad/font';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

/** Effets du cadre de gauche, pour un éditeur de texte mis en forme. */
export interface FontEffects {
  isUnderlined: boolean;
  color: string;
  colors: { label: string; value: string }[];
}

interface FontDialogProps {
  windowId: string;
  font: NotepadFont;
  effects?: FontEffects;
  onSubmit: (font: NotepadFont, effects?: FontEffects) => void;
  onClose: () => void;
}

const STYLES = [
  { key: 'regular', bold: false, italic: false },
  { key: 'italic', bold: false, italic: true },
  { key: 'bold', bold: true, italic: false },
  { key: 'boldItalic', bold: true, italic: true },
];

interface PickListProps {
  label: string;
  items: string[];
  index: number;
  isFont?: boolean;
  isFocused?: boolean;
  onPick: (index: number) => void;
}

/** Champ et liste en dessous : on tape un nom, ou on le choisit. */
const PickList: React.FC<PickListProps> = ({ label, items, index, isFont, isFocused, onPick }) => {
  const [text, setText] = useState(items[index] ?? '');
  const listRef = useRef<HTMLUListElement>(null);
  const selected = items[index];

  useEffect(() => {
    if (selected !== undefined) setText(selected);
    const list = listRef.current;
    const row = list?.children[index] as HTMLElement | undefined;
    if (!list || !row) return;
    if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop - 1;
  }, [selected, index]);

  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    onPick(Math.max(0, Math.min(items.length - 1, index + step)));
  };

  return (
    <div className={styles.pickList}>
      <label>
        {label}
        <Input
          value={text}
          data-autofocus={isFocused ? '' : undefined}
          onFocus={(event) => event.target.select()}
          onKeyDown={move}
          onChange={({ target }) => {
            setText(target.value);
            const match = items.findIndex((item) => item.toLowerCase() === target.value.trim().toLowerCase());
            if (match >= 0) onPick(match);
          }}
        />
      </label>
      <ul ref={listRef} role="listbox" aria-label={label} tabIndex={0} onKeyDown={move}>
        {items.map((item, position) => (
          <li key={item} role="option" aria-selected={position === index} className={isFont ? styles.openType : ''} onMouseDown={() => onPick(position)}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** « Police » : commune au Bloc-notes et à WordPad. */
export const FontDialog: React.FC<FontDialogProps> = ({ windowId, font, effects, onSubmit, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'fontDialog' });
  const { t: tCommon } = useTranslation();
  const [draft, setDraft] = useState(font);
  const [draftEffects, setDraftEffects] = useState(effects);
  const styleIndex = STYLES.findIndex((style) => style.bold === draft.bold && style.italic === draft.italic);
  const submit = () => onSubmit(draft, draftEffects);

  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={submit}>
      <div className={styles.fontDialog}>
        <div className={styles.lists}>
          <PickList label={t('family')} items={FONT_FAMILIES} index={FONT_FAMILIES.indexOf(draft.family)} isFont isFocused onPick={(index) => setDraft({ ...draft, family: FONT_FAMILIES[index] })} />
          <PickList
            label={t('style')}
            items={STYLES.map(({ key }) => t(key))}
            index={styleIndex}
            onPick={(index) => setDraft({ ...draft, bold: STYLES[index].bold, italic: STYLES[index].italic })}
          />
          <PickList label={t('size')} items={FONT_SIZES.map(String)} index={FONT_SIZES.indexOf(draft.size)} onPick={(index) => setDraft({ ...draft, size: FONT_SIZES[index] })} />
        </div>

        {draftEffects && (
          <fieldset className={styles.effects}>
            <legend>{t('effects')}</legend>
            <Checkbox label={t('strikeout')} disabled />
            <Checkbox label={t('underline')} checked={draftEffects.isUnderlined} onChange={({ target }) => setDraftEffects({ ...draftEffects, isUnderlined: target.checked })} />
            <label>
              {t('color')}
              <span className={styles.colorSelect}>
                <Select value={draftEffects.color} onChange={({ target }) => setDraftEffects({ ...draftEffects, color: target.value })}>
                  {draftEffects.colors.map(({ label, value }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <i style={{ background: draftEffects.color }} />
              </span>
            </label>
          </fieldset>
        )}
        <fieldset className={styles.sample}>
          <legend>{t('sample')}</legend>
          <div>
            <span
              style={{
                ...fontStyle(draft),
                color: draftEffects?.color,
                textDecoration: draftEffects?.isUnderlined ? 'underline' : undefined,
              }}
            >
              AaBbYyZz
            </span>
          </div>
        </fieldset>
        <label className={styles.script}>
          {t('script')}
          <Select>
            <option>{t('western')}</option>
          </Select>
        </label>
        <p>{t('openType')}</p>

        <div className={styles.buttons}>
          <Button onClick={submit}>{tCommon('dialog.ok')}</Button>
          <Button onClick={onClose}>{tCommon('dialog.cancel')}</Button>
        </div>
      </div>
    </Dialog>
  );
};
