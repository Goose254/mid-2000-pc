import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wizards.module.scss';

import { entryToItem } from '@/apps/Explorer/items';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import CleanupPicture from '@/assets/drives/wizard-cleanup.png';
import CleanupIcon from '@/assets/icons/desktop-place.svg';
import { childPath, extensionOf, useFsStore } from '@/common/fs';
import { conflictsIn, transferFiles } from '@/common/fs/operations';
import { tried } from '@/common/tips/triedStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { CheckList } from '@/components/organisms/DialogPage/lists';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';

/** « Assistant Nettoyage du Bureau » : range les raccourcis dont on ne se sert plus. */
export const CleanupWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('ShellWizards', { keyPrefix: 'cleanup' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [shortcuts] = useState(() =>
    useFsStore.getState().readDir(SPECIAL_PATHS.desktop).filter(({ name, type }) => type === 'file' && extensionOf(name) === 'lnk').map(entryToItem)
  );
  const [kept, setKept] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const moved = shortcuts.filter(({ key }) => !kept.includes(key));

  const clean = (): boolean => {
    if (moved.length === 0) return true;
    const fs = useFsStore.getState();
    const folder = childPath(SPECIAL_PATHS.desktop, t('folder'));
    if (!fs.exists(folder)) fs.mkdir(folder);
    const paths = moved.map(({ key }) => key);
    const failure = transferFiles(paths, folder, 'move', conflictsIn(paths, folder));
    setError(failure);
    if (failure === null) tried('nettoyage-bureau');
    return failure === null;
  };

  const nothing: WizardPage = {
    title: t('title'),
    isCover: true,
    isDone: true,
    content: (
      <>
        <p>{t('nothing')}</p>
        <p className={styles.bottom}>{t('finish')}</p>
      </>
    ),
  };
  const pages: WizardPage[] = [
    {
      title: t('title'),
      isCover: true,
      content: (
        <>
          <p>{t('intro')}</p>
          <p>{t('safe')}</p>
          <p className={styles.bottom}>{t('next')}</p>
        </>
      ),
    },
    {
      title: t('listTitle'),
      subtitle: t('listHelp'),
      content: (
        <>
          <p>{t('keep')}</p>
          <p>{t('shortcuts')}</p>
          <div className={styles.list}>
            <CheckList
              label={t('shortcuts')}
              items={shortcuts.map(({ key, label, icons }) => ({ id: key, label, icon: icons[16], isChecked: !kept.includes(key) }))}
              selected={selected}
              onSelect={setSelected}
              onToggle={(id, isChecked) => setKept(isChecked ? kept.filter((other) => other !== id) : [...kept, id])}
            />
          </div>
        </>
      ),
    },
    {
      title: t('endTitle'),
      isCover: true,
      onNext: clean,
      content: (
        <>
          <p>{t(moved.length === 0 ? 'moveNone' : 'move', { count: moved.length })}</p>
          <p>{t('shortcuts')}</p>
          <div className={styles.list}>
            <CheckList label={t('shortcuts')} items={moved.map(({ key, label, icons }) => ({ id: key, label, icon: icons[16], isChecked: true }))} onToggle={() => {}} disabled />
          </div>
          <p>{t('change')}</p>
          <p>{t('finish')}</p>
        </>
      ),
    },
  ];

  return (
    <>
      <Wizard windowId={windowId} icon={CleanupIcon} picture={CleanupPicture} pages={shortcuts.length === 0 ? [nothing] : pages} onFinish={() => {}} />
      {error && <MessageBox windowId={windowId} title={t('title')} icon="error" message={error} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </>
  );
};
