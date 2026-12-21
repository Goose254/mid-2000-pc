import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './categories.module.scss';

import { AppletAction, APPLETS, appletName, CATEGORIES, categoryName, getCategory, isAvailable } from '../controlPanel';
import { ControlPanelIcon } from '../model';
import { useExplorer } from '../useExplorer';

/** Affichage par catégories du Panneau de configuration : l'accueil, ou l'une des catégories. */
export const CategoryView: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const { state, navigate, setDialog } = useExplorer();
  const category = state.location.kind === 'control' ? getCategory(state.location.category) : undefined;

  const run = (action: AppletAction) => () => {
    if (action === 'folderOptions') setDialog({ kind: 'folderOptions' });
    else action();
  };

  if (category) {
    return (
      <div className={styles.view}>
        <h2 className={styles.title}>
          <img src={category.icon} alt="" />
          {categoryName(category.id)}
        </h2>
        <h3>{t('controlPanel.pickTask')}</h3>
        <ul className={styles.tasks}>
          {category.tasks?.map((task) => (
            <li key={task.id}>
              <button type="button" onClick={run(task.action)}>
                {t(`controlTask.${task.id}`)}
              </button>
            </li>
          ))}
        </ul>
        <h3>{t('controlPanel.pickIcon')}</h3>
        <div className={styles.applets}>
          {APPLETS.filter(({ id }) => category.applets?.includes(id)).map((applet) => (
            <button key={applet.id} type="button" onClick={run(applet.action)}>
              <img src={applet.icon} alt="" />
              {appletName(applet.id)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.view}>
      <h2 className={styles.title}>
        <img src={ControlPanelIcon} alt="" />
        {t('controlPanel.pickCategory')}
      </h2>
      <div className={styles.categories} aria-label={tCommon('apps.controlPanel')}>
        {CATEGORIES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            disabled={!isAvailable(entry)}
            onClick={entry.opens ? run(entry.opens) : () => navigate({ kind: 'control', category: entry.id })}
          >
            <img src={entry.icon} alt="" />
            {categoryName(entry.id)}
          </button>
        ))}
      </div>
    </div>
  );
};
