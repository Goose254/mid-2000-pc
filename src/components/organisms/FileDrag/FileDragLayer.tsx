import React from 'react';
import styles from './FileDragLayer.module.scss';
import { useFileDragStore } from '@/common/stores/fileDragStore';

/** Icône translucide des fichiers glissés, au-dessus de tout le bureau. */
export const FileDragLayer: React.FC = () => {
  const drag = useFileDragStore((state) => state.drag);
  if (!drag) return null;
  return (
    <div className={styles.ghost} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
      <img src={drag.icon} alt="" />
      {drag.count > 1 && <span className={styles.count}>{drag.count}</span>}
      {drag.isCopy && <span className={styles.copy}>+</span>}
    </div>
  );
};
