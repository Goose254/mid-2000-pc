import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './storage.module.scss';

import type { StoredItem } from '../inventory';

/** Au-delà, l'affichage ralentirait le programme : l'export, lui, est complet. */
const MAX_SHOWN = 100_000;

/** Le JSON mis en forme ; un texte simple reste tel quel. */
const readable = (item: StoredItem): string => {
  if (item.kind === 'tree') return JSON.stringify(item.disk.tree, null, 2);
  try {
    return JSON.stringify(JSON.parse(item.text), null, 2);
  } catch {
    return item.text;
  }
};

/** Contenu d'un élément, en lecture seule : une image se montre, le reste se lit. */
export const ItemContent: React.FC<{ item: StoredItem }> = ({ item }) => {
  const { t, i18n } = useTranslation('StorageManager');
  const text = useMemo(() => readable(item), [item]);
  if (item.text.startsWith('data:image/')) {
    return (
      <div className={styles.picture}>
        <img src={item.text} alt={t('picture')} />
      </div>
    );
  }
  return (
    <pre className={styles.content} tabIndex={0} aria-label={t('content')}>
      {text.slice(0, MAX_SHOWN)}
      {text.length > MAX_SHOWN && <i>{`\n\n${t('truncated', { shown: MAX_SHOWN.toLocaleString(i18n.language), total: text.length.toLocaleString(i18n.language) })}`}</i>}
    </pre>
  );
};
