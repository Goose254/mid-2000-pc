import React from 'react';
import styles from './DesktopIcon.module.scss';
import { IconLabel } from '../IconLabel/IconLabel';
import { RenameInput } from '../RenameInput/RenameInput';
import ShareHand from '@/assets/icons/share-overlay.svg';
import ShortcutOverlayIcon from '@/assets/ui/shortcut-overlay-xp.png';

interface DesktopIconProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string;
  icon: string;
  label: string;
  shortcut?: boolean;
  /** Dossier partagé sur le réseau. */
  shared?: boolean;
  selected?: boolean;
  dragging?: boolean;
  /** Coupée : estompée jusqu'au collage. */
  cut?: boolean;
  renaming?: boolean;
  onRename?: (id: string, name: string) => void;
  onRenameCancel?: () => void;
}

/** Icône du bureau. La sélection et le déplacement sont gérés par le bureau. */
export const DesktopIcon: React.FC<DesktopIconProps> = ({
  id,
  icon,
  label,
  shortcut = false,
  shared = false,
  selected = false,
  dragging = false,
  cut = false,
  renaming = false,
  onRename = () => {},
  onRenameCancel = () => {},
  ...props
}) => (
  <div
    role="option"
    aria-selected={selected}
    data-icon-id={id}
    className={[
      styles.desktopIcon,
      selected ? styles.active : '',
      dragging ? styles.dragging : '',
      cut ? styles.cut : '',
    ].join(' ')}
    onDragStart={(event) => event.preventDefault()}
    {...props}
  >
    <div className={styles.desktopIconIconWrapper}>
      <img src={icon} alt="" className={styles.desktopIconIcon} />
      {selected && (
        <div
          className={styles.desktopIconIconOverlay}
          style={{ '--icon-image': `url(${icon})` } as React.CSSProperties}
        ></div>
      )}
      {shared && <img src={ShareHand} alt="" className={styles.desktopIconShare} />}
      {shortcut && (
        <div className={styles.desktopIconShortcutIndicator}>
          <img src={ShortcutOverlayIcon} alt="" className={styles.desktopIconShortcutImage} />
        </div>
      )}
    </div>
    <div className={styles.desktopIconLabelWrapper}>
      {renaming ? (
        <RenameInput
          itemKey={id}
          name={label}
          onCommit={onRename}
          onCancel={onRenameCancel}
          className={styles.renameInput}
        />
      ) : (
        <IconLabel width={84} isExpanded={selected} className={styles.desktopIconLabel}>
          {label}
        </IconLabel>
      )}
    </div>
  </div>
);
