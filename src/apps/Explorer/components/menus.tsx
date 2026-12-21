/** Entrées communes à la barre de menus, à la barre d'outils et au menu contextuel. */
import React from 'react';
import { useTranslation } from 'react-i18next';

import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { columnLabelKey, columnsFor } from '../items';
import { VIEW_MODES } from '../model';
import { useExplorer } from '../useExplorer';

export const ViewModeItems: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, dispatch } = useExplorer();
  return VIEW_MODES.map((mode) => (
    <MenuItem
      key={mode}
      label={t(`view.${mode}`)}
      mark={state.viewMode === mode && 'bullet'}
      onClick={() => dispatch({ type: 'setView', mode })}
    />
  ));
};

export const ArrangeMenu: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, dispatch } = useExplorer();
  const { location, sortKey, showGroups } = state;
  return (
    <MenuItem label={t('menu.view.arrange')}>
      <FloatingMenu>
        {columnsFor(location).map((column) => (
          <MenuItem
            key={column}
            label={t(columnLabelKey(column, location))}
            mark={sortKey === column && 'bullet'}
            onClick={() => dispatch({ type: 'setSort', key: column })}
          />
        ))}
        <MenuSeparator />
        <MenuItem
          label={t('menu.view.groups')}
          // Le Poste de travail est toujours groupé.
          mark={(showGroups || location.kind === 'computer') && 'check'}
          disabled={location.kind === 'computer'}
          onClick={() => dispatch({ type: 'toggle', option: 'showGroups' })}
        />
      </FloatingMenu>
    </MenuItem>
  );
};

export const NewMenu: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { create, currentFolderPath } = useExplorer();
  return (
    <MenuItem label={t('menu.file.new')} disabled={currentFolderPath === null}>
      <FloatingMenu>
        <MenuItem label={t('menu.file.newFolder')} onClick={() => create('folder')} />
        <MenuSeparator />
        <MenuItem label={t('menu.file.newText')} onClick={() => create('text')} />
      </FloatingMenu>
    </MenuItem>
  );
};

export const SendToMenu: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const { sendTo } = useExplorer();
  return (
    <MenuItem label={t('menu.file.sendTo')}>
      <FloatingMenu>
        <MenuItem label={t('menu.file.sendToDesktop')} onClick={() => sendTo('desktop')} />
        <MenuItem label={t('menu.file.sendToMail')} disabled />
        <MenuItem label={t('menu.file.sendToZip')} disabled />
        <MenuItem label={tCommon('places.myDocuments')} onClick={() => sendTo('myDocuments')} />
      </FloatingMenu>
    </MenuItem>
  );
};
