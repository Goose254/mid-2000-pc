import React from 'react';
import styles from './clipbook.module.scss';

import { textOf, type Content } from '../album';

/** Contenu d'une page ou du Presse-papiers. `isOem` : la police de l'invite de commandes. */
export const ContentView: React.FC<{ content: Content; isOem?: boolean; label?: string }> = ({ content, isOem, label }) =>
  content.kind === 'image' ? (
    <img src={content.url} alt={label ?? ''} draggable={false} />
  ) : (
    <pre className={styles.text} data-oem={isOem ? '' : undefined}>
      {textOf(content)}
    </pre>
  );
