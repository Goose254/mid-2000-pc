import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './addRemove.module.scss';

import { APP_REGISTRY, AppDefinition, getAppName } from '@/apps/registry';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useComponentsStore } from '@/common/stores/componentsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppIdFromPid } from '@/common/utils/windowId';
import { useUpdatesStore } from '@/common/stores/updatesStore';
import { updateRow } from '@/apps/InternetExplorer/windowsUpdate';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import UpdateIcon from '@/assets/windows-icons/shell32.dll_14_47-8.png';
import RemoveIcon from '@/assets/windows-icons/appwiz.cpl_14_1503.png';
import DefaultsIcon from '@/assets/windows-icons/moricons.dll_14_114-10.png';
import AddIcon from '@/assets/icons/program.svg';
import ComponentsIcon from '@/assets/icons/system-file.svg';
import { ACCESS_APPS } from '../accessApps';
import { Defaults } from './Defaults';

type Pane = 'remove' | 'add' | 'components' | 'defaults';

export interface AddRemoveLaunchArgs {
  pane: Pane;
}

const PANES: { id: Pane; icon: string }[] = [
  { id: 'remove', icon: RemoveIcon },
  { id: 'add', icon: AddIcon },
  { id: 'components', icon: ComponentsIcon },
  { id: 'defaults', icon: DefaultsIcon },
];

const REMOVABLE = APP_REGISTRY.filter((app) => app.installedSize !== undefined);
/** Programmes de Windows que l'on peut masquer : « 0,00 Mo », comme sous Windows XP. */
const COMPONENTS = [...REMOVABLE, ...APP_REGISTRY.filter((app) => ACCESS_APPS.includes(app.id))];

/** « Ajouter ou supprimer des programmes » : retire et remet les accessoires et les jeux. */
export const AddRemoveMainWindow: React.FC<SingleWindowProps<AddRemoveLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('AddRemovePrograms');
  const { t: tCommon } = useTranslation();
  const { removed, setRemoved } = useComponentsStore();
  const [pane, setPane] = useState<Pane>(args?.pane ?? 'remove');
  // Relancé par « Configurer les programmes par défaut » alors qu'il est déjà ouvert.
  useEffect(() => {
    if (args) setPane(args.pane);
  }, [args]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<'name' | 'size'>('name');
  const [draft, setDraft] = useState(removed);
  const [confirming, setConfirming] = useState<AppDefinition | null>(null);
  const [runningApp, setRunningApp] = useState<AppDefinition | null>(null);

  const sizeText = (app: AppDefinition) =>
    `${(app.installedSize ?? 0).toLocaleString(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${t('megabytes')}`;
  const sorted = [...REMOVABLE].sort((a, b) =>
    sortKey === 'size' ? (b.installedSize ?? 0) - (a.installedSize ?? 0) : getAppName(a).localeCompare(getAppName(b))
  );
  const components = [...COMPONENTS].sort((a, b) => getAppName(a).localeCompare(getAppName(b)));
  const updates = useUpdatesStore((state) => state.settings.installed);
  const [showsUpdates, setShowsUpdates] = useState(false);
  const listed = sorted.filter((app) => removed.includes(app.id) === (pane === 'add'));

  const isRunning = (app: AppDefinition) =>
    useWindowsStore.getState().windows.some((window) => getAppIdFromPid(window.appPid) === app.id);

  const update = (ids: string[]) => {
    // Un programme ouvert ne peut pas être retiré.
    const running = COMPONENTS.find((app) => ids.includes(app.id) && !removed.includes(app.id) && isRunning(app));
    if (running) {
      setRunningApp(running);
      return false;
    }
    setRemoved(ids);
    setDraft(ids);
    setSelectedId(null);
    return true;
  };

  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const showPane = (id: Pane) => {
    setPane(id);
    setSelectedId(null);
    setDraft(removed);
  };

  return (
    <div className={styles.window}>
      <nav className={styles.sidebar}>
        {PANES.map(({ id, icon }) => (
          <button key={id} type="button" aria-pressed={pane === id} onClick={() => showPane(id)}>
            <img src={icon} alt="" />
            {t(`pane.${id}`)}
          </button>
        ))}
      </nav>

      <div className={styles.main}>
        <div className={styles.header}>
          <span>{t(`title.${pane}`)}</span>
          {pane === 'remove' && <Checkbox label={t('showUpdates')} checked={showsUpdates} onChange={({ target }) => setShowsUpdates(target.checked)} />}
          {(pane === 'remove' || pane === 'add') && (
            <label>
              {t('sortBy')}
              <Select value={sortKey} onChange={(event) => setSortKey(event.target.value as 'name' | 'size')}>
                <option value="name">{t('name')}</option>
                <option value="size">{t('size')}</option>
              </Select>
            </label>
          )}
        </div>

        {pane === 'defaults' && <Defaults removed={removed} onApply={update} onClose={close} />}
        <div className={styles.list} hidden={pane === 'defaults'}>
          {pane === 'components'
            ? components.map((app) => (
                <div key={app.id} className={styles.component}>
                  <Checkbox
                    label={
                      <>
                        <img src={app.icons.xsmall} alt="" /> {getAppName(app)}
                      </>
                    }
                    checked={!draft.includes(app.id)}
                    onChange={(event) =>
                      setDraft(event.target.checked ? draft.filter((id) => id !== app.id) : [...draft, app.id])
                    }
                  />
                  <span>{sizeText(app)}</span>
                </div>
              ))
            : listed.map((app) => {
                const isSelected = selectedId === app.id;
                return (
                  <div
                    key={app.id}
                    className={`${styles.program} ${isSelected ? styles.selected : ''}`}
                    onClick={() => setSelectedId(app.id)}
                  >
                    <button type="button" className={styles.programName} aria-expanded={isSelected}>
                      <img src={app.icons.xsmall} alt="" />
                      {getAppName(app)}
                    </button>
                    <span className={styles.programSize}>
                      {t('size')} <u>{sizeText(app)}</u>
                    </span>
                    {isSelected && (
                      <>
                        <span className={styles.programHint}>{t(`hint.${pane}`)}</span>
                        <Button
                          onClick={(event) => {
                            event.stopPropagation();
                            if (pane === 'add') update(removed.filter((id) => id !== app.id));
                            else setConfirming(app);
                          }}
                        >
                          {t(pane === 'add' ? 'add' : 'remove')}
                        </Button>
                      </>
                    )}
                  </div>
                );
              })}
          {pane === 'remove' &&
            showsUpdates &&
            updates.map(updateRow).map(({ name, date }) => (
              <div key={name} className={styles.program}>
                <span className={styles.programName}>
                  <img src={UpdateIcon} alt="" />
                  {name}
                </span>
                <span>
                  {t('installedOn')} {date}
                </span>
              </div>
            ))}
          {(pane === 'remove' || pane === 'add') && listed.length === 0 && <div className={styles.empty}>{t(`empty.${pane}`)}</div>}
        </div>

        <div className={styles.buttons} hidden={pane === 'defaults'}>
          {pane === 'components' && (
            <Button
              disabled={draft.length === removed.length && draft.every((id) => removed.includes(id))}
              onClick={() => update(draft)}
            >
              {tCommon('dialog.apply')}
            </Button>
          )}
          <Button onClick={close}>{t('close')}</Button>
        </div>
      </div>

      {confirming && (
        <MessageBox
          windowId={windowId}
          title={t('windowTitle')}
          icon="warning"
          message={t('confirmRemove', { name: getAppName(confirming) })}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => {
            setConfirming(null);
            update([...removed, confirming.id]);
          }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setConfirming(null)}
        />
      )}
      {runningApp && (
        <MessageBox
          windowId={windowId}
          title={t('windowTitle')}
          icon="error"
          message={t('running', { name: getAppName(runningApp) })}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setRunningApp(null)}
        />
      )}
    </div>
  );
};
