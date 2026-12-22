import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wordpad.module.scss';

import { FONT_FAMILIES, FONT_SIZES } from '@/apps/Notepad/font';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { Select } from '@/components/atoms/Select/Select';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuButton } from '@/components/molecules/PopupMenu/MenuButton';
import type { Editor } from '../useEditor';
import { ToolIcon, ToolName } from './ToolIcon';

/** Les seize couleurs de WordPad ; leur nom est dans `color.<id>`. */
const COLORS: Record<string, string> = {
  black: '#000000', maroon: '#800000', green: '#008000', olive: '#808000',
  navy: '#000080', purple: '#800080', teal: '#008080', gray: '#808080',
  silver: '#c0c0c0', red: '#ff0000', lime: '#00ff00', yellow: '#ffff00',
  blue: '#0000ff', fuchsia: '#ff00ff', aqua: '#00ffff', white: '#ffffff',
};

const swatch = (color: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M1.5 2.5h13v11h-13z" fill="${color}" stroke="#000"/></svg>`)}`;

interface ToolButtonProps {
  name: ToolName;
  label: string;
  isPressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** Bouton d'une barre d'outils ; il laisse la sélection à la page. */
export const ToolButton: React.FC<ToolButtonProps> = ({ name, label, isPressed, disabled, onClick }) => (
  <button
    type="button"
    className={styles.tool}
    title={label}
    aria-label={label}
    aria-pressed={isPressed}
    disabled={disabled}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    <ToolIcon name={name} disabled={disabled} />
  </button>
);

/** Barre de format : police, taille, style, couleur, alignement, puces. */
export const FormatBar: React.FC<{ editor: Editor }> = ({ editor }) => {
  const { t } = useTranslation('WordPad');
  const { format, run } = editor;
  const withCurrent = <Value,>(values: Value[], current: Value) => (values.includes(current) ? values : [current, ...values]);

  return (
    <WindowToolbar className={styles.bar} role="toolbar" aria-label={t('menu.view.formatBar')}>
      <Select className={styles.font} aria-label={t('font')} value={format.font} onChange={(event) => run('fontName', event.target.value)}>
        {withCurrent(FONT_FAMILIES, format.font).map((font) => (
          <option key={font}>{font}</option>
        ))}
      </Select>
      <Select className={styles.size} aria-label={t('size')} value={format.size} onChange={(event) => editor.setSize(Number(event.target.value))}>
        {withCurrent(FONT_SIZES, format.size).map((size) => (
          <option key={size}>{size}</option>
        ))}
      </Select>
      <Select className={styles.script} aria-label={t('script')} defaultValue={0}>
        <option value={0}>{t('western')}</option>
      </Select>
      <span className={styles.separator} />
      <ToolButton name="bold" label={t('bold')} isPressed={format.bold} onClick={() => run('bold')} />
      <ToolButton name="italic" label={t('italic')} isPressed={format.italic} onClick={() => run('italic')} />
      <ToolButton name="underline" label={t('underline')} isPressed={format.underline} onClick={() => run('underline')} />
      <MenuButton
        className={styles.tool}
        openClassName={styles.pressed}
        title={t('textColor')}
        aria-label={t('textColor')}
        face={<ToolIcon name="color" />}
        menu={
          <FloatingMenu>
            {Object.entries(COLORS).map(([id, color]) => (
              <MenuItem
                key={id}
                label={t(`color.${id}`)}
                icon={swatch(color)}
                onClick={() => run('foreColor', color)}
              />
            ))}
          </FloatingMenu>
        }
      />
      <span className={styles.separator} />
      <ToolButton name="left" label={t('alignLeft')} isPressed={format.align === 'left'} onClick={() => run('justifyLeft')} />
      <ToolButton name="center" label={t('alignCenter')} isPressed={format.align === 'center'} onClick={() => run('justifyCenter')} />
      <ToolButton name="right" label={t('alignRight')} isPressed={format.align === 'right'} onClick={() => run('justifyRight')} />
      <span className={styles.separator} />
      <ToolButton name="bullets" label={t('bullets')} isPressed={format.bullet} onClick={() => run('insertUnorderedList')} />
      <span className={styles.end} />
    </WindowToolbar>
  );
};
