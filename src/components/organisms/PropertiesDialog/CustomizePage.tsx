import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './PropertiesDialog.module.scss';

import { FOLDER_ICON_CHOICES } from '@/apps/Explorer/folderIcons';
import { FolderPreview } from '@/apps/Explorer/components/FolderPreview';
import { folderPictures } from '@/apps/Explorer/folderPictures';
import { FOLDER_ICONS } from '@/apps/Explorer/model';
import { FolderLook, FolderTemplate, IMAGE_EXTENSIONS } from '@/common/fs';
import { imageSource } from '@/common/wallpapers';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';

const TEMPLATES: FolderTemplate[] = ['documents', 'pictures', 'photoAlbum', 'music', 'musicArtist', 'musicAlbum', 'videos'];

interface IconPickerProps {
  windowId: string;
  icon?: string;
  onSelect: (icon: string | undefined) => void;
  onClose: () => void;
}

/** « Changer d'icône ». */
const IconPicker: React.FC<IconPickerProps> = ({ windowId, icon, onSelect, onClose }) => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'customize' });
  const [chosen, setChosen] = useState(icon ?? 'folder');
  const accept = (id = chosen) => onSelect(id === 'folder' ? undefined : id);
  return (
    <PageDialog windowId={windowId} title={t('iconTitle')} size={[290, 325]} ok={[122, 291]} cancel={[202, 291]} onSubmit={() => accept()} onClose={onClose}>
      <At box={[10, 11, 268]}>{t('iconFile')}</At>
      <At box={[10, 34, 184, 23]}><Input readOnly aria-label={t('iconFile')} value="%SystemRoot%\system32\SHELL32.dll" /></At>
      <At box={[202, 34, 75, 23]}><Button disabled>{t('browse')}</Button></At>
      <At box={[10, 65, 268]}>{t('iconList')}</At>
      <At box={[10, 88, 270, 190]}>
        <div role="listbox" aria-label={t('iconList')} tabIndex={0} data-autofocus="" className={styles.iconList}>
          {Object.entries(FOLDER_ICON_CHOICES).map(([id, source]) => (
            <img
              key={id}
              role="option"
              aria-selected={id === chosen}
              src={source}
              alt={id}
              draggable={false}
              onClick={() => setChosen(id)}
              onDoubleClick={() => {
                accept(id);
                onClose();
              }}
            />
          ))}
        </div>
      </At>
      <At box={[2, 291, 117, 23]}><Button onClick={() => setChosen('folder')}>{t('defaults')}</Button></At>
    </PageDialog>
  );
};

interface CustomizePageProps {
  windowId?: string;
  path: string;
  look: FolderLook;
  isRecursive: boolean;
  onChange: (look: FolderLook) => void;
  onRecursiveChange: (isRecursive: boolean) => void;
}

/** Onglet « Personnaliser » : modèle, image et icône d'un dossier. */
export const CustomizePage: React.FC<CustomizePageProps> = ({ windowId, path, look, isRecursive, onChange, onRecursiveChange }) => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'customize' });
  const [dialog, setDialog] = useState<'picture' | 'icon' | null>(null);
  const chosenPicture = look.picture && imageSource(look.picture);
  // Sans choix, la miniature montre les premières images du dossier.
  const pictures = chosenPicture ? [chosenPicture] : folderPictures(path);
  return (
    <DialogPage size={[340, 406]}>
      <PageGroup box={[10, 11, 320, 101]} label={t('kind')}>
        <At box={[21, 31, 298]}>{t('template')}</At>
        <At box={[21, 52, 298, 21]}>
          <Select aria-label={t('template')} value={look.template ?? 'documents'} onChange={({ target }) => onChange({ ...look, template: target.value as FolderTemplate })}>
            {TEMPLATES.map((template) => (
              <option key={template} value={template}>{t(`templates.${template}`)}</option>
            ))}
          </Select>
        </At>
        <At box={[21, 82, 298, 16]}>
          <Checkbox label={t('recursive')} checked={isRecursive} onChange={({ target }) => onRecursiveChange(target.checked)} />
        </At>
      </PageGroup>
      <PageGroup box={[10, 122, 320, 166]} label={t('pictures')}>
        <At box={[21, 141, 180]}>{t('picturesHelp')}</At>
        <At box={[214, 140, 105]}>{t('preview')}</At>
        <At box={[214, 163, 98, 106]} className={styles.preview}>
          {pictures.length > 0 ? <FolderPreview pictures={pictures} /> : <img src={FOLDER_ICONS[48]} width={48} height={48} alt="" />}
        </At>
        <At box={[21, 211, 111, 23]}><Button onClick={() => setDialog('picture')}>{t('choosePicture')}</Button></At>
        <At box={[21, 244, 111, 23]}><Button disabled={!look.picture} onClick={() => onChange({ ...look, picture: undefined })}>{t('defaults')}</Button></At>
      </PageGroup>
      <PageGroup box={[10, 297, 320, 96]} label={t('icons')}>
        <At box={[21, 317, 298]}>{t('iconsHelp')}</At>
        <At box={[240, 349, 32, 32]}><img src={FOLDER_ICON_CHOICES[look.icon ?? ''] ?? FOLDER_ICONS[32]} width={32} height={32} alt="" /></At>
        <At box={[21, 358, 111, 23]}><Button onClick={() => setDialog('icon')}>{t('changeIcon')}</Button></At>
      </PageGroup>
      {dialog === 'picture' && (
        <FileDialog
          windowId={windowId ?? ''}
          mode="open"
          isBrowse
          initialDirectory={path}
          filters={[{ label: t('imageFiles'), extensions: [...IMAGE_EXTENSIONS] }]}
          onSelect={(picture) => {
            onChange({ ...look, picture });
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'icon' && <IconPicker windowId={windowId ?? ''} icon={look.icon} onSelect={(icon) => onChange({ ...look, icon })} onClose={() => setDialog(null)} />}
    </DialogPage>
  );
};
