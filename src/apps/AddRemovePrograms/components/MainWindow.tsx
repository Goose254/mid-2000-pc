import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './addRemove.module.scss';

import { updateRow } from '@/apps/InternetExplorer/windowsUpdate';
import { openPath } from '@/apps/openPath';
import { APP_REGISTRY, AppDefinition, getAppName } from '@/apps/registry';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { WEB_SITES } from '@/common/constants/webSites';
import { useComponentsStore } from '@/common/stores/componentsStore';
import { programUse, useProgramUseStore } from '@/common/stores/programUseStore';
import { useUpdatesStore } from '@/common/stores/updatesStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppIdFromPid } from '@/common/utils/windowId';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import AddIcon from '@/assets/panels/programs-add.png';
import ChangeIcon from '@/assets/panels/programs-change.png';
import ComponentsIcon from '@/assets/panels/programs-components.png';
import DefaultsIcon from '@/assets/panels/programs-defaults.png';
import ItemIcon from '@/assets/panels/programs-item.png';
import WindowsUpdateIcon from '@/assets/panels/programs-windows-update.png';
import { ACCESS_APPS } from '../accessApps';
import { useDriverPrograms } from '../useDriverPrograms';
import { ComponentsWizard } from './ComponentsWizard';
import { Defaults } from './Defaults';
import { ListedProgram, ProgramList } from './ProgramList';

type Pane = 'remove' | 'add' | 'components' | 'defaults';
type SortKey = 'name' | 'size' | 'frequency' | 'last';

export interface AddRemoveLaunchArgs {
  pane: Pane;
}

const PANES: { id: Pane; icon: string }[] = [
  { id: 'remove', icon: ChangeIcon },
  { id: 'add', icon: AddIcon },
  { id: 'components', icon: ComponentsIcon },
  { id: 'defaults', icon: DefaultsIcon },
];
const SORT_KEYS: SortKey[] = ['name', 'size', 'frequency', 'last'];
const FREQUENCIES = ['rarely', 'occasionally', 'frequently'];

const REMOVABLE = APP_REGISTRY.filter((app) => app.installedSize !== undefined);
/** Programmes de Windows que l'on peut masquer : « 0,0 Mo », comme sous Windows XP. */
const COMPONENTS = [...REMOVABLE, ...APP_REGISTRY.filter((app) => ACCESS_APPS.includes(app.id))];

/** Définitions qui s'ouvrent sur « Taille », « Utilisé » ou le support technique. */
type Popup = { kind: 'size' | 'frequency' } | { kind: 'support'; app: AppDefinition };

/** « Ajouter ou supprimer des programmes », d'après la mise en page de `appwiz.cpl` (Service Pack 2). */
export const AddRemoveMainWindow: React.FC<SingleWindowProps<AddRemoveLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('AddRemovePrograms');
  const { t: tCommon } = useTranslation();
  const { removed, setRemoved } = useComponentsStore();
  const launches = useProgramUseStore((state) => state.settings.launches);
  const updates = useUpdatesStore((state) => state.settings.installed);
  const [pane, setPane] = useState<Pane>(args?.pane ?? 'remove');
  const [selected, setSelected] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [showsUpdates, setShowsUpdates] = useState(false);
  const [hasWizard, setHasWizard] = useState(args?.pane === 'components');
  const [confirming, setConfirming] = useState<AppDefinition | null>(null);
  const [runningApp, setRunningApp] = useState<AppDefinition | null>(null);
  /** Recherche d'un programme d'installation : aucun disque ne peut être inséré. */
  const [disc, setDisc] = useState<'insert' | 'missing' | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const drivers = useDriverPrograms(windowId);

  const showPane = (id: Pane) => {
    setPane(id);
    setSelected(null);
    // Les composants de Windows ont leur assistant, qui s'ouvre aussitôt.
    setHasWizard(id === 'components');
  };
  // Relancé par « Configurer les programmes par défaut » alors qu'il est déjà ouvert.
  useEffect(() => {
    if (args) showPane(args.pane);
  }, [args]);

  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const dateText = (time: number) => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(time);
  const sizeText = (app: AppDefinition) =>
    `${(app.installedSize ?? 0).toLocaleString(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${t('megabytes')}`;

  const usageOf = (app: AppDefinition) => programUse(launches[app.id]);
  const byName = (a: AppDefinition, b: AppDefinition) => getAppName(a).localeCompare(getAppName(b));
  const COMPARE: Record<SortKey, (a: AppDefinition, b: AppDefinition) => number> = {
    name: byName,
    size: (a, b) => (b.installedSize ?? 0) - (a.installedSize ?? 0),
    frequency: (a, b) => FREQUENCIES.indexOf(usageOf(b).frequency) - FREQUENCIES.indexOf(usageOf(a).frequency),
    last: (a, b) => (usageOf(b).last ?? 0) - (usageOf(a).last ?? 0),
  };
  const installed = REMOVABLE.filter((app) => !removed.includes(app.id)).sort((a, b) => COMPARE[sortKey](a, b) || byName(a, b));
  const available = REMOVABLE.filter((app) => removed.includes(app.id)).sort(byName);

  const update = (ids: string[]) => {
    // Un programme ouvert ne peut pas être retiré.
    const isRunning = (app: AppDefinition) => useWindowsStore.getState().windows.some((window) => getAppIdFromPid(window.appPid) === app.id);
    const running = COMPONENTS.find((app) => ids.includes(app.id) && !removed.includes(app.id) && isRunning(app));
    if (running) {
      setRunningApp(running);
      return false;
    }
    setRemoved(ids);
    setSelected(null);
    return true;
  };

  const installedRows: ListedProgram[] = installed.map((app) => {
    const { frequency, last } = usageOf(app);
    return {
      id: app.id,
      name: getAppName(app),
      icon: app.icons.xsmall || ItemIcon,
      facts: [
        { label: t('size'), value: sizeText(app), onClick: () => setPopup({ kind: 'size' }) },
        { label: t('used'), value: t(frequency), onClick: () => setPopup({ kind: 'frequency' }) },
        ...(last === undefined ? [] : [{ label: t('lastUsed'), value: dateText(last) }]),
      ],
      detail: <button type="button" onClick={() => setPopup({ kind: 'support', app })}>{t('supportLink')}</button>,
      hint: t('removeHint'),
      action: <Button onClick={() => setConfirming(app)}>{t('remove')}</Button>,
    };
  });
  const updateRows: ListedProgram[] = showsUpdates
    ? updates.map((row) => ({ id: `update:${row.id}`, name: updateRow(row).name, icon: ItemIcon, facts: [{ label: t('installedOn'), value: updateRow(row).date }], hint: t('updateHint') }))
    : [];
  const programs = [...installedRows, ...drivers.rows];
  if (sortKey === 'name') programs.sort((a, b) => a.name.localeCompare(b.name));
  const listed = [...programs, ...updateRows];

  return (
    <div className={styles.window} onKeyDown={(event) => event.key === 'Escape' && setPopup(null)}>
      <div className={styles.columns}>
        <nav className={styles.sidebar}>
          {PANES.map(({ id, icon }) => (
            <button key={id} type="button" aria-pressed={pane === id} onClick={() => showPane(id)}>
              <img src={icon} alt="" />
              {/* Chaque ligne à part : centrée, elle se cale sur ses propres pixels. */}
              <span>
                {t(`pane.${id}`)
                  .split('\n')
                  .map((line) => (
                    <span key={line}>{line}</span>
                  ))}
              </span>
            </button>
          ))}
        </nav>

        <div className={styles.main}>
          {pane === 'remove' && (
            <>
              <div className={styles.header}>
                <span>{t(showsUpdates ? 'installedWithUpdates' : 'installed')}</span>
                <Checkbox label={t('showUpdates')} checked={showsUpdates} onChange={({ target }) => setShowsUpdates(target.checked)} />
                <label>
                  {t('sortBy')}
                  <Select value={sortKey} aria-label={t('sortBy')} onChange={({ target }) => setSortKey(target.value as SortKey)}>
                    {SORT_KEYS.map((key) => <option key={key} value={key}>{t(`sort.${key}`)}</option>)}
                  </Select>
                </label>
              </div>
              <ProgramList
                label={t('installed')}
                programs={listed}
                selected={listed.some(({ id }) => id === selected) ? selected : (listed[0]?.id ?? null)}
                onSelect={setSelected}
                empty={t('noneInstalled')}
              />
            </>
          )}

          {pane === 'add' && (
            <>
              <Source title={t('fromDisc')} icon={ChangeIcon} text={t('fromDiscText')} button={t('disc')} onClick={() => setDisc('insert')} />
              <Source title={t('fromMicrosoft')} icon={WindowsUpdateIcon} text={t('fromMicrosoftText')} button="Windows Update" onClick={() => openPath(WEB_SITES.windowsUpdate)} />
              <div className={styles.header}>
                <span>{t('fromNetwork')}</span>
                <label>
                  {t('category')}
                  <Select value="all" aria-label={t('category')}><option value="all">{t('allCategories')}</option></Select>
                </label>
              </div>
              <ProgramList
                label={t('fromNetwork')}
                programs={available.map((app) => ({
                  id: app.id,
                  name: getAppName(app),
                  icon: app.icons.xsmall || ItemIcon,
                  facts: [],
                  hint: t('addHint'),
                  action: <Button onClick={() => update(removed.filter((id) => id !== app.id))}>{t('add')}</Button>,
                }))}
                selected={selected ?? available[0]?.id ?? null}
                onSelect={setSelected}
                empty={t('noneAvailable')}
              />
            </>
          )}

          {pane === 'components' && (
            <Source title={t('componentsTitle')} icon={ComponentsIcon} text={t('componentsText')} button={t('components')} onClick={() => setHasWizard(true)} />
          )}

          {pane === 'defaults' && <Defaults removed={removed} onApply={update} onClose={close} />}
        </div>
      </div>

      {pane !== 'defaults' && (
        <div className={styles.buttons}>
          <Button onClick={close}>{t('close')}</Button>
        </div>
      )}

      {popup && (
        <div className={styles.popupLayer} onClick={() => setPopup(null)}>
          <div role="dialog" aria-label={t(`popup.${popup.kind}Title`)} className={styles.popup}>
            <strong>{t(`popup.${popup.kind}Title`)}</strong>
            {popup.kind === 'support' ? (
              <>
                <p>{t('popup.supportText')} <b>{getAppName(popup.app)}</b>.</p>
                <p>{t('popup.publisher')} Microsoft Corporation<br />{t('popup.version')} 5.1.2600.5512</p>
              </>
            ) : (
              <p>{t(`popup.${popup.kind}Text`)}</p>
            )}
            <Button autoFocus onClick={() => setPopup(null)}>{t('close')}</Button>
          </div>
        </div>
      )}
      {hasWizard && (
        <ComponentsWizard
          windowId={windowId}
          apps={COMPONENTS}
          singleIds={ACCESS_APPS}
          removed={removed}
          onApply={update}
          onClose={() => {
            setHasWizard(false);
            setPane('remove');
          }}
        />
      )}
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
      {drivers.dialogs}
      {disc && (
        <MessageBox
          windowId={windowId}
          title={t('windowTitle')}
          icon={disc === 'insert' ? 'info' : 'error'}
          message={t(disc === 'insert' ? 'insertDisc' : 'discMissing')}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setDisc(disc === 'insert' ? 'missing' : null)}
          cancelLabel={disc === 'insert' ? tCommon('dialog.cancel') : undefined}
          onCancel={() => setDisc(null)}
        />
      )}
      {runningApp && (
        <MessageBox windowId={windowId} title={t('windowTitle')} icon="error" message={t('running', { name: getAppName(runningApp) })} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setRunningApp(null)} />
      )}
    </div>
  );
};

/** D'où vient un programme : une image, une phrase, un bouton. */
const Source: React.FC<{ title: string; icon: string; text: string; button: string; onClick: () => void }> = ({ title, icon, text, button, onClick }) => (
  <section className={styles.source}>
    <span>{title}</span>
    <div>
      <img src={icon} alt="" />
      <p>{text}</p>
      <Button onClick={onClick}>{button}</Button>
    </div>
  </section>
);
