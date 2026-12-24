import React from 'react';
import { useTranslation } from 'react-i18next';

import { AddressBar as AddressField } from '@/components/molecules/AddressBar/AddressBar';

import { COMPUTER, CONTROL_PANEL, drives, folderLocation, locationIcon, locationTitle, SPECIAL_PATHS, TRASH } from '../model';
import { useExplorer } from '../useExplorer';

/** Emplacements proposés dans la liste déroulante. */
const places = () => [
  folderLocation(SPECIAL_PATHS.desktop),
  folderLocation(SPECIAL_PATHS.myDocuments),
  COMPUTER,
  ...drives().flatMap(({ location }) => location ?? []),
  CONTROL_PANEL,
  folderLocation(SPECIAL_PATHS.sharedDocuments),
  TRASH,
];

/** Barre d'adresse : emplacement en cours, ou saisi au clavier. */
export const AddressBar: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, options, navigatePath } = useExplorer();
  const { location } = state;
  return (
    <AddressField
      label={t('address.label')}
      icon={locationIcon(location)}
      address={location.kind === 'folder' && options.pathInAddressBar ? location.path : location.kind === 'host' ? `\\\\${location.name}` : locationTitle(location)}
      suggestions={places().map(locationTitle)}
      onNavigate={navigatePath}
    />
  );
};
