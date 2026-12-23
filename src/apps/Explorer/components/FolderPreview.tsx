import React from 'react';
import styles from './FolderPreview.module.scss';

/** Grande chemise jaune, et les images qu'elle contient. */
export const FolderPreview: React.FC<{ pictures: string[] }> = ({ pictures }) => (
  <span className={styles.folder}>
    <span className={pictures.length === 1 ? styles.single : styles.grid}>
      {pictures.map((source, index) => (
        <img key={index} src={source} alt="" draggable={false} />
      ))}
    </span>
  </span>
);
