import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import chrome from '@/apps/Explorer/components/chrome.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { FolderOptionsDialog } from '@/apps/Explorer/components/FolderOptionsDialog';
import { TreeView } from '@/apps/Explorer/components/TreeView';
import { COMPUTER, CONTROL_PANEL, ExplorerLaunchArgs, Location, NETWORK_PLACES, SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { folderLocation, locationIcon, locationTitle, MyComputerIcon, objectCount } from '@/apps/Explorer/model';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import { useAppsStore } from '@/common/stores/appsStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { useServicesStore } from '@/common/stores/servicesStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { systemNow } from '@/common/utils/systemClock';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { PaneHeader } from '@/components/atoms/PaneHeader/PaneHeader';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { AddressBar } from '@/components/molecules/AddressBar/AddressBar';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import BackIcon from '@/assets/explorer-icons/back.png';
import FoldersIcon from '@/assets/explorer-icons/folders.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import SearchIcon from '@/assets/explorer-icons/search.png';
import UpIcon from '@/assets/explorer-icons/up.png';
import ViewsIcon from '@/assets/explorer-icons/views.png';
import TasksIcon from '@/assets/icons/scheduled-tasks.svg';

import { Column, COLUMNS, NEW_TASK, newItem, sortItems, toItem, View, VIEWS } from '../items';
import { LOG_PATH } from '../log';
import { endTask, runTask, setPaused, setServiceRunning } from '../scheduler';
import { addTask, DEFAULT_OPTIONS, findTask, freeName, isServiceRunning, isSameName, isValidTaskName, removeTask, ScheduledTask, tasks, updateTask, useTasksStore, useTaskSessionStore } from '../taskStore';
import { PropertiesDialog } from './PropertiesDialog';
import { TaskList } from './TaskList';
import { TaskWizard } from './TaskWizard';

type Question = { kind: 'delete' } | { kind: 'stopped' | 'paused'; action: () => void } | { kind: 'replace'; id: string; name: string } | { kind: 'badName' | 'about' | 'folderOptions' };

const PLACES: Location[] = [CONTROL_PANEL, folderLocation(SPECIAL_PATHS.myDocuments), folderLocation(SPECIAL_PATHS.sharedDocuments), COMPUTER, NETWORK_PLACES];

/** Section repliable du volet bleu. */
const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <section className={chrome.taskSection}>
      <button type="button" className={chrome.taskSectionHeader} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span>{title}</span>
        <span className={`${chrome.collapseButton} ${isOpen ? '' : chrome.collapsed}`} />
      </button>
      {isOpen && children}
    </section>
  );
};

/** Dossier « Tâches planifiées », à l'allure de l'Explorateur. */
export const ScheduledTasksMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('ScheduledTasks');
  const { t: tExplorer } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const user = useCurrentUser();
  const computer = useComputerStore((state) => state.name);
  const { tasks: list, notifiesMissed } = useTasksStore((state) => state.settings);
  const { running, isPaused } = useTaskSessionStore();
  useServicesStore((state) => state.settings.states.Schedule);
  const isRunning = isServiceRunning();

  const [now, setNow] = useState(systemNow);
  const [view, setView] = useState<View>('details');
  const [pane, setPane] = useState<'tasks' | 'folders'>('tasks');
  const [showsStatusBar, setShowsStatusBar] = useState(false);
  const [sort, setSort] = useState<{ column: Column; isReversed: boolean }>({ column: 'name', isReversed: false });
  const [selection, setSelection] = useState<string[]>([]);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [copied, setCopied] = useState<{ tasks: ScheduledTask[]; isCut: boolean } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  // La prochaine heure change sans que rien ne bouge dans la liste.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(systemNow()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const items = [newItem(), ...sortItems(list.map((task) => toItem(task, running[task.id], now)), sort.column, sort.isReversed)];
  void i18n.language; // les textes des lignes suivent la langue
  const picked = list.filter(({ id }) => selection.includes(id));
  const single = picked.length === 1 ? picked[0] : null;
  const openedTask = opened === null ? undefined : findTask(opened);

  const goTo = (location: Location) => {
    useAppsStore.getState().launchApp('explorer.exe', { location } satisfies ExplorerLaunchArgs);
    useWindowsStore.getState().closeWindow(windowId);
  };
  /** Sans son service, rien ne partirait : Windows propose de le démarrer. */
  const withService = (action: () => void) => {
    if (isRunning && !isPaused) action();
    else setQuestion({ kind: isRunning ? 'paused' : 'stopped', action });
  };
  const create = () => {
    setIsCreating(true);
    withService(() => {});
  };
  const open = (key: string) => {
    if (key === NEW_TASK) create();
    else setOpened(key);
  };
  const createEmpty = () => {
    const name = freeName(t('newTask'), tasks().map((task) => task.name));
    const task = addTask({
      name,
      command: '',
      directory: '',
      comments: '',
      accountId: user?.id ?? '',
      hasPassword: !user?.password,
      creator: user?.name ?? '',
      isEnabled: true,
      triggers: [],
      options: DEFAULT_OPTIONS,
    });
    setSelection([task.id]);
    setRenaming(task.id);
  };
  const paste = () => {
    if (!copied) return;
    if (copied.isCut) {
      setCopied(null);
      return;
    }
    // Comme les fichiers : la copie d'une tâche de ce dossier change de nom.
    const added = copied.tasks.map((task) => {
      const names = tasks().map(({ name }) => name);
      return addTask({ ...task, name: names.some((name) => isSameName(name, task.name)) ? freeName(`${t('copyOf')}${task.name}`, names) : task.name });
    });
    setSelection(added.map(({ id }) => id));
  };
  const rename = (id: string, typed: string) => {
    setRenaming(null);
    const name = typed.trim();
    const other = tasks().find((task) => task.id !== id && isSameName(task.name, name));
    if (name === '' || name === findTask(id)?.name) return;
    if (!isValidTaskName(name)) setQuestion({ kind: 'badName' });
    else if (other) setQuestion({ kind: 'replace', id, name });
    else updateTask(id, { name });
  };
  const run = () => withService(() => picked.forEach(({ id }) => runTask(id)));
  const askDelete = () => picked.length > 0 && setQuestion({ kind: 'delete' });

  useWindowKeys(
    windowId,
    {
      F2: () => single && setRenaming(single.id),
      F5: () => setNow(systemNow()),
      Delete: askDelete,
      Backspace: () => goTo(CONTROL_PANEL),
      'Ctrl+A': () => setSelection(items.map(({ key }) => key)),
      'Ctrl+C': () => picked.length > 0 && setCopied({ tasks: picked, isCut: false }),
      'Ctrl+X': () => picked.length > 0 && setCopied({ tasks: picked, isCut: true }),
      'Ctrl+V': paste,
    },
    !renaming && !isCreating && !opened && !question && !menu
  );

  const hasNone = picked.length === 0;
  const runItems: (MenuEntry | null)[] = [
    { label: t('menu.run'), disabled: hasNone, onClick: run },
    { label: t('menu.end'), disabled: !picked.some(({ id }) => running[id]), onClick: () => picked.forEach(({ id }) => endTask(id)) },
  ];
  const editItems: MenuEntry[] = [
    { label: tExplorer('menu.edit.cut'), info: 'Ctrl+X', disabled: hasNone, onClick: () => setCopied({ tasks: picked, isCut: true }) },
    { label: tExplorer('menu.edit.copy'), info: 'Ctrl+C', disabled: hasNone, onClick: () => setCopied({ tasks: picked, isCut: false }) },
  ];
  const pasteItem: MenuEntry = { label: tExplorer('menu.edit.paste'), info: 'Ctrl+V', disabled: !copied, onClick: paste };
  const deleteItem: MenuEntry = { label: tExplorer('menu.file.delete'), disabled: hasNone, onClick: askDelete };
  const renameItem: MenuEntry = { label: tExplorer('menu.file.rename'), disabled: !single, onClick: () => single && setRenaming(single.id) };
  const propertiesItem: MenuEntry = { label: tExplorer('menu.file.properties'), disabled: !single, onClick: () => single && setOpened(single.id) };
  const newMenu: MenuEntry = { label: t('menu.new'), items: [{ label: t('menu.newTask'), onClick: createEmpty }] };
  const viewItems: MenuEntry[] = VIEWS.map((mode) => ({ label: tExplorer(`view.${mode}`), mark: view === mode && 'bullet', onClick: () => setView(mode) }));
  const sortBy = (column: Column) => setSort({ column, isReversed: sort.column === column && !sort.isReversed });
  const arrangeItem: MenuEntry = {
    label: tExplorer('menu.view.arrange'),
    items: COLUMNS.map((column) => ({ label: t(`arrange.${column}`), mark: sort.column === column && 'bullet', onClick: () => sortBy(column) })),
  };
  const refreshItem: MenuEntry = { label: tExplorer('menu.view.refresh'), info: 'F5', onClick: () => setNow(systemNow()) };

  const contextEntries: (MenuEntry | null)[] = selection.includes(NEW_TASK)
    ? [{ label: tExplorer('menu.file.open'), onClick: create }]
    : hasNone
      ? [{ label: tExplorer('menu.view.label'), items: viewItems }, null, arrangeItem, refreshItem, null, pasteItem, null, newMenu]
      : [...runItems, null, ...editItems, null, deleteItem, renameItem, null, propertiesItem];
  const entries = (list: (MenuEntry | null)[]) =>
    list.map((entry, index) =>
      entry === null ? (
        <MenuSeparator key={index} />
      ) : (
        <MenuItem key={index} label={entry.label} mark={entry.mark} disabled={entry.disabled} onClick={entry.onClick}>
          {entry.items && <FloatingMenu>{entries(entry.items)}</FloatingMenu>}
        </MenuItem>
      )
    );

  const box = (message: React.ReactNode, onYes: () => void, icon: 'question' | 'warning' = 'question', onNo = () => setQuestion(null)) => (
    <MessageBox
      windowId={windowId}
      title={t('service')}
      icon={icon}
      message={message}
      confirmLabel={tCommon('dialog.yes')}
      onConfirm={() => {
        setQuestion(null);
        onYes();
      }}
      cancelLabel={tCommon('dialog.no')}
      onCancel={onNo}
    />
  );
  const questionBox = () => {
    switch (question?.kind) {
      case 'delete':
        return (
          <MessageBox
            windowId={windowId}
            title={tCommon(single ? 'files.deleteTitle' : 'files.deleteManyTitle')}
            icon="warning"
            message={tCommon(single ? 'files.deleteOne' : 'files.deleteMany', { name: single?.name, total: picked.length })}
            confirmLabel={tCommon('dialog.yes')}
            onConfirm={() => {
              picked.forEach(({ id }) => removeTask(id));
              setSelection([]);
              setQuestion(null);
            }}
            cancelLabel={tCommon('dialog.no')}
            onCancel={() => setQuestion(null)}
          />
        );
      case 'stopped':
      case 'paused':
        return box(t(`ask.${question.kind}`), () => {
          if (question.kind === 'stopped') setServiceRunning(true);
          else setPaused(false);
          question.action();
        });
      case 'replace':
        return box(t('replace', { name: question.name }), () => {
          tasks().filter((task) => task.id !== question.id && isSameName(task.name, question.name)).forEach(({ id }) => removeTask(id));
          updateTask(question.id, { name: question.name });
        }, 'warning');
      case 'badName':
        return <MessageBox windowId={windowId} title={t('service')} icon="error" message={t('error.badName')} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setQuestion(null)} />;
      case 'about':
        return <AboutDialog windowId={windowId} title={tExplorer('menu.help.about')} program="Windows" icon={TasksIcon} onClose={() => setQuestion(null)} />;
      case 'folderOptions':
        return <FolderOptionsDialog windowId={windowId} onClose={() => setQuestion(null)} />;
      default:
        return null;
    }
  };

  const title = tCommon('apps.scheduledTasks');
  const suggestions = [...PLACES.map(locationTitle), title];
  return (
    <div className={chrome.explorer}>
      <MenuBar
        isBand
        menus={[
          {
            label: tExplorer('menu.file.label'),
            items: [
              ...(hasNone ? [] : [...runItems, null]),
              newMenu,
              null,
              deleteItem,
              renameItem,
              propertiesItem,
              null,
              { label: tExplorer('menu.file.close'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          {
            label: tExplorer('menu.edit.label'),
            items: [
              ...editItems,
              pasteItem,
              null,
              { label: tExplorer('menu.edit.selectAll'), info: 'Ctrl+A', onClick: () => setSelection(items.map(({ key }) => key)) },
              { label: tExplorer('menu.edit.invert'), onClick: () => setSelection(items.map(({ key }) => key).filter((key) => !selection.includes(key))) },
            ],
          },
          {
            label: tExplorer('menu.view.label'),
            items: [
              { label: tExplorer('menu.view.statusBar'), mark: showsStatusBar && 'check', onClick: () => setShowsStatusBar(!showsStatusBar) },
              {
                label: tExplorer('menu.view.explorerBar'),
                items: [{ label: tExplorer('toolbar.folders'), mark: pane === 'folders' && 'check', onClick: () => setPane(pane === 'folders' ? 'tasks' : 'folders') }],
              },
              null,
              ...viewItems,
              null,
              arrangeItem,
              null,
              { label: tExplorer('menu.view.goTo'), items: [{ label: tExplorer('toolbar.up'), onClick: () => goTo(CONTROL_PANEL) }] },
              refreshItem,
            ],
          },
          {
            label: tExplorer('menu.favorites.label'),
            items: [
              { label: tExplorer('menu.favorites.add'), disabled: true },
              { label: tExplorer('menu.favorites.organize'), onClick: () => goTo(folderLocation(SPECIAL_PATHS.favoris)) },
            ],
          },
          {
            label: tExplorer('menu.tools.label'),
            items: [
              { label: tExplorer('menu.tools.mapDrive'), disabled: true },
              { label: tExplorer('menu.tools.unmapDrive'), disabled: true },
              { label: tExplorer('menu.tools.synchronize'), disabled: true },
              null,
              { label: tExplorer('menu.tools.folderOptions'), onClick: () => setQuestion({ kind: 'folderOptions' }) },
            ],
          },
          {
            label: t('menu.advanced'),
            items: [
              { label: t(isRunning ? 'menu.stop' : 'menu.start'), onClick: () => setServiceRunning(!isRunning) },
              { label: t(isPaused ? 'menu.continue' : 'menu.pause'), disabled: !isRunning, onClick: () => setPaused(!isPaused) },
              { label: t('menu.notify'), mark: notifiesMissed && 'check', onClick: () => useTasksStore.getState().change({ notifiesMissed: !notifiesMissed }) },
              { label: t('menu.at'), disabled: true },
              null,
              { label: t('menu.log'), onClick: () => void openPath(LOG_PATH) },
            ],
          },
          {
            label: tCommon('helpMenu'),
            items: [{ label: tExplorer('menu.help.center'), onClick: () => openHelp() }, null, { label: tExplorer('menu.help.about'), onClick: () => setQuestion({ kind: 'about' }) }],
          },
        ]}
      />
      <WindowToolbar variant="gradient" className={chrome.navToolbar}>
        <WindowToolbarButton icon={BackIcon} label={tExplorer('toolbar.back')} disabled />
        <WindowToolbarButton icon={ForwardIcon} title={tExplorer('toolbar.forward')} aria-label={tExplorer('toolbar.forward')} disabled />
        <WindowToolbarButton icon={UpIcon} title={tExplorer('toolbar.up')} aria-label={tExplorer('toolbar.up')} onClick={() => goTo(CONTROL_PANEL)} />
        <MenuSeparator direction="vertical" className={chrome.separator} />
        <WindowToolbarButton icon={SearchIcon} label={tExplorer('toolbar.search')} onClick={() => goTo({ kind: 'search' })} />
        <WindowToolbarButton
          icon={FoldersIcon}
          label={tExplorer('toolbar.folders')}
          aria-pressed={pane === 'folders'}
          className={`${chrome.folders} ${pane === 'folders' ? chrome.toolbarActive : ''}`}
          onClick={() => setPane(pane === 'folders' ? 'tasks' : 'folders')}
        />
        <MenuSeparator direction="vertical" className={chrome.separator} />
        <WindowToolbarButton icon={ViewsIcon} title={tExplorer('toolbar.views')} aria-label={tExplorer('toolbar.views')}>
          <FloatingMenu>{entries(viewItems)}</FloatingMenu>
        </WindowToolbarButton>
      </WindowToolbar>
      <AddressBar
        label={tExplorer('address.label')}
        icon={TasksIcon}
        address={title}
        suggestions={suggestions}
        onNavigate={(address) => {
          const place = PLACES.find((candidate) => isSameName(locationTitle(candidate), address.trim()));
          if (place) goTo(place);
          else if (!isSameName(address.trim(), title)) openPath(address.trim());
        }}
      />
      <div className={chrome.body}>
        {pane === 'folders' ? (
          <div className={chrome.treePane}>
            <PaneHeader title={tExplorer('toolbar.folders')} closeLabel={tExplorer('closePane')} onClose={() => setPane('tasks')} />
            <OverlayScrollbarsComponent className={`overlayscrollbars-react ${chrome.treeBody}`} options={{ scrollbars: { autoHide: 'never', clickScroll: true } }} defer>
              <TreeView label={tExplorer('toolbar.folders')} location={CONTROL_PANEL} showHidden={false} onSelect={(node) => node.location && goTo(node.location)} />
            </OverlayScrollbarsComponent>
          </div>
        ) : (
          <OverlayScrollbarsComponent className={`overlayscrollbars-react ${chrome.taskScroll}`} options={{ scrollbars: { autoHide: 'never', clickScroll: true } }} defer>
            <div className={chrome.taskPane}>
              <Section title={tExplorer('task.otherPlaces')}>
                <ul className={chrome.taskList}>
                  {PLACES.map((place) => (
                    <li key={locationTitle(place)}>
                      <button type="button" className={chrome.taskButton} onClick={() => goTo(place)}>
                        <img src={locationIcon(place)} alt="" />
                        <span>{locationTitle(place)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title={tExplorer('task.details')}>
                <div className={chrome.detailsBlock}>
                  <div className={chrome.detailsTitle}>{picked.length > 1 ? tExplorer('status.selected', { count: picked.length }) : (single?.name ?? title)}</div>
                  {picked.length < 2 && <div className={chrome.detailsText}>{single ? t('taskObject') : tExplorer('type.system')}</div>}
                </div>
              </Section>
            </div>
          </OverlayScrollbarsComponent>
        )}
        <TaskList
          items={items}
          view={view}
          sort={sort.column}
          isReversed={sort.isReversed}
          selection={selection}
          cut={copied?.isCut ? copied.tasks.map(({ id }) => id) : []}
          renaming={renaming}
          onSort={sortBy}
          onSelect={setSelection}
          onOpen={open}
          onRename={rename}
          onStartRename={setRenaming}
          onMenu={(x, y) => setMenu({ x, y })}
        />
      </div>
      {showsStatusBar && (
        <WindowStatusBar>
          <StatusBarItem>{selection.length > 0 ? tExplorer('status.selected', { count: selection.length }) : objectCount(items.length)}</StatusBarItem>
          <StatusBarItem className={chrome.statusZone}>
            <img src={MyComputerIcon} alt="" width={16} height={16} />
            <span>{tCommon('places.myComputer')}</span>
          </StatusBarItem>
        </WindowStatusBar>
      )}
      {menu && <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>{entries(contextEntries)}</ContextMenu>}
      {isCreating && !question && (
        <TaskWizard
          windowId={windowId}
          computer={computer}
          onClose={() => setIsCreating(false)}
          onCreated={(task, opensProperties) => {
            setIsCreating(false);
            setSelection([task.id]);
            if (opensProperties) setOpened(task.id);
          }}
        />
      )}
      {openedTask && <PropertiesDialog key={openedTask.id} windowId={windowId} computer={computer} task={openedTask} onClose={() => setOpened(null)} />}
      {questionBox()}
    </div>
  );
};
