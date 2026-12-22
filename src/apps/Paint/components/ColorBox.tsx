import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

interface ColorBoxProps {
  palette: string[];
  foreground: string;
  background: string;
  onForeground: (color: string) => void;
  onBackground: (color: string) => void;
  /** Double-clic : remplace une couleur de la palette. */
  onPaletteEdit: (index: number) => void;
}

/** Palette : clic gauche pour le premier plan, droit pour l'arrière-plan. */
export const ColorBox: React.FC<ColorBoxProps> = ({
  palette,
  foreground,
  background,
  onForeground,
  onBackground,
  onPaletteEdit,
}) => {
  const { t } = useTranslation('Paint');

  return (
    <div className={styles.colorBox}>
      <div className={styles.currentColors}>
        <span style={{ background }} title={t('color.background')} />
        <span style={{ background: foreground }} title={t('color.foreground')} />
      </div>
      <div className={styles.palette} role="toolbar" aria-label={t('color.palette')}>
        {palette.map((color, index) => (
          <button
            key={index}
            type="button"
            aria-label={color}
            style={{ background: color }}
            onClick={() => onForeground(color)}
            onContextMenu={(event) => {
              event.preventDefault();
              onBackground(color);
            }}
            onDoubleClick={() => onPaletteEdit(index)}
          />
        ))}
      </div>
    </div>
  );
};
