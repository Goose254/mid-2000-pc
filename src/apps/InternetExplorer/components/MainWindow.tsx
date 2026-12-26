import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { ToolBars } from '@/apps/Junk/ToolBars';
import type { MailLaunchArgs } from '@/apps/Mail/main';
import { SearchDialog } from '@/apps/Notepad/components/SearchDialog';
import type { SearchOptions } from '@/apps/Notepad/textSearch';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import FavoritesIcon from '@/assets/icons/favorites.svg';
import HistoryIcon from '@/assets/icons/browser-history.svg';
import HomeIcon from '@/assets/icons/browser-home.svg';
import ZoneIcon from '@/assets/icons/zone-internet.png';
import MediaIcon from '@/assets/icons/web-media.svg';
import MailIcon from '@/assets/icons/web-mail.svg';
import PrintIcon from '@/assets/icons/web-print.svg';
import EditIcon from '@/assets/icons/web-edit.svg';
import RefreshIcon from '@/assets/icons/browser-refresh.svg';
import StopIcon from '@/assets/icons/browser-stop.svg';
import HtmlIcon from '@/assets/icons/html-file.svg';
import BackIcon from '@/assets/explorer-icons/back.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import SearchIcon from '@/assets/explorer-icons/search.png';
import IEIcon from '@/assets/icons/internet-explorer.svg';
import { WEB_SITES } from '@/common/constants/webSites';
import { childPath, useFsStore } from '@/common/fs';
import { useFocusWhenActive } from '@/common/utils/useFocusWhenActive';
import { useHistoryButtons } from '@/common/utils/useHistoryButtons';
import { useAppsStore } from '@/common/stores/appsStore';
import { useResumeArgs } from '@/common/utils/useResumeArgs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { Input } from '@/components/atoms/Input/Input';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { AddressBar } from '@/components/molecules/AddressBar/AddressBar';
import { MenuBand } from '@/components/molecules/MenuBand/MenuBand';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { usePrinting } from '@/components/organisms/Printing/usePrinting';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { HOME_URL, pathOfUrl, readShortcut, shortcutContent, urlOfInput, urlOfPath } from '../address';
import { addFavorite, favoriteName } from '../favorites';
import type { InternetExplorerLaunchArgs } from '../main';
import { findInPage, printableHtml } from '../pageText';
import { useBrowser } from '../useBrowser';
import { usePopups } from '../usePopups';
import { SECURITY_LEVELS, useWebOptions } from '../webOptions';
import { useWebStore } from '../webStore';
import { ArchivedPage } from './ArchivedPage';
import { DownloadDialogs } from './DownloadDialogs';
import { ErrorPage } from './ErrorPage';
import { FavoriteItems } from './FavoriteItems';
import { PageProperties } from './PageDialogs';
import { PageView } from './PageView';
import { BlockedPane, BlockerDialogs, BlockerItem, BlockerMenu, InformationBar } from './PopupBlocker';
import { SidePanel } from './SidePanel';

const MAX_HISTORY = 9;
/** « Taille du texte », de la plus grande à la plus petite. */
const TEXT_SIZES = { largest: 1.4, larger: 1.2, medium: 1, smaller: 0.85, smallest: 0.72 };
type TextSize = keyof typeof TEXT_SIZES;

const initialUrl = (args?: InternetExplorerLaunchArgs): string => {
  if (args?.url) return urlOfInput(args.url);
  if (args?.path) return readShortcut(args.path) ?? urlOfPath(args.path);
  return useWebStore.getState().homePage;
};

/** Fenêtre d'Internet Explorer 6. */
export const InternetExplorerMainWindow: React.FC<SingleWindowProps<InternetExplorerLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('InternetExplorer');
  const { t: tCommon } = useTranslation();
  const [startUrl] = useState(() => initialUrl(args));
  const browser = useBrowser(startUrl);
  /** Au niveau de sécurité « Haute », rien ne se télécharge. */
  const isRefused = useWebOptions((state) => SECURITY_LEVELS[state.settings.security] === 'high');
  const { url, content, isLoading, back, forward, download, navigate, travel, setTitle } = browser;
  const popups = usePopups(url);
  const { homePage, typed } = useWebStore();
  const [panel, setPanel] = useState<'favorites' | 'history' | null>(null);
  const [dialog, setDialog] = useState<'about' | 'favorite' | 'open' | 'save' | 'find' | 'notFound' | 'properties' | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; link: string | null } | null>(null);
  /** Lien dont on demande les propriétés ou qu'on ajoute aux Favoris, au lieu de la page. */
  const [target, setTarget] = useState<string | null>(null);
  const [searchOptions, setSearchOptions] = useState<SearchOptions>({ query: '', matchCase: false, direction: 'down' });
  const foundRef = useRef<Range | null>(null);
  const [newFavorite, setNewFavorite] = useState('');
  const [hovered, setHovered] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<TextSize>('medium');
  const [bars, setBars] = useState({ toolbar: true, address: true, status: true });
  const browserRef = useRef<HTMLDivElement>(null);
  useFocusWhenActive(windowId, browserRef, content);
  useHistoryButtons(windowId, travel);

  useResumeArgs(windowId, () => ({ url }) satisfies InternetExplorerLaunchArgs);

  const program = 'Microsoft Internet Explorer';
  const [live, setLive] = useState<{ title: string; icon?: React.ReactElement }>({ title: '' });
  const titles = { page: content?.kind === 'page' ? content.page.title : '', live: live.title, archived: url, question: url, unreachable: t('error.windowTitle') };
  const title = content ? titles[content.kind] : '';
  const pageIcon = content?.kind === 'live' ? live.icon : undefined;
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: title ? `${title} - ${program}` : program, icon: pageIcon ?? <img src={HtmlIcon} alt="" /> });
  }, [windowId, title, pageIcon]);

  const rename = useCallback(
    (next: string, icon?: React.ReactElement) => {
      setLive({ title: next, icon });
      setTitle(next);
    },
    [setTitle]
  );

  const localPath = pathOfUrl(url);
  const address = localPath ?? url;
  const { launchApp } = useAppsStore.getState();
  const search = () => navigate(`${HOME_URL}recherche?q=`);

  const openFavoriteDialog = (link: string | null = null) => {
    setTarget(link);
    setNewFavorite(link ? favoriteName(link) : favoriteName(title) || url);
    setDialog('favorite');
  };

  const pageBody = () => browserRef.current?.querySelector('[data-page]')?.shadowRoot?.querySelector<HTMLElement>('.page-body') ?? null;
  const isPage = content?.kind === 'page' || content?.kind === 'live';
  const pageHtml = () => {
    if (content?.kind === 'page') return content.html;
    const page = pageBody();
    return page && content?.kind === 'live' ? content.site.source(page) : '';
  };

  /** « Source » : la page dans le Bloc-notes, comme un fichier temporaire. */
  const viewSource = () => {
    if (!isPage) return;
    let path = localPath;
    if (!path) {
      path = 'C:\\WINDOWS\\Temp\\source.txt';
      useFsStore.getState().writeFile(path, pageHtml());
    }
    launchApp('notepad.exe', { path } satisfies DocumentLaunchArgs);
    tried('source-page');
  };

  const printing = usePrinting({
    windowId,
    name: title || url,
    getHtml: () => {
      const page = content?.kind === 'page' ? content.page.root : pageBody();
      return page ? printableHtml(page) : '';
    },
  });

  const find = () => {
    const page = pageBody();
    if (!page) return;
    const range = findInPage(page, searchOptions, foundRef.current);
    foundRef.current = range;
    if (!range) setDialog('notFound');
  };
  const openFind = () => {
    if (!isPage) return;
    foundRef.current = null;
    setDialog('find');
  };
  const sendMail = (args: MailLaunchArgs) => launchApp('msimn.exe', args);
  const sendLink = () => sendMail({ subject: title, body: url });
  const sendPage = () => sendMail({ subject: title, body: `${pageBody()?.innerText.trim() ?? ''}\n\n${url}` });
  const createShortcut = () =>
    useFsStore.getState().writeFile(childPath(SPECIAL_PATHS.desktop, `${favoriteName(title) || 'Internet'}.url`), shortcutContent(url));
  const openProperties = (link: string | null = null) => {
    setTarget(link);
    setDialog('properties');
  };

  const selectAll = () => {
    const page = pageBody();
    if (page) window.getSelection()?.selectAllChildren(page);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const target = event.nativeEvent.composedPath()[0] as HTMLElement;
    if (target.closest('[role="dialog"]')) return;
    const isTyping = target.matches('input, textarea');
    const isControl = event.ctrlKey || event.metaKey;
    const shortcut = `${isControl ? 'ctrl+' : ''}${event.altKey ? 'alt+' : ''}${event.key.toLowerCase()}`;
    const actions: Record<string, () => void> = {
      f5: browser.refresh,
      'ctrl+o': () => setDialog('open'),
      'ctrl+d': () => openFavoriteDialog(),
      'ctrl+f': openFind,
      ...(isPage && { 'ctrl+p': printing.print }),
      f1: () => openHelp('internet'),
      'ctrl+i': () => setPanel(panel === 'favorites' ? null : 'favorites'),
      'ctrl+h': () => setPanel(panel === 'history' ? null : 'history'),
      'alt+arrowleft': () => travel(-1),
      'alt+arrowright': () => travel(1),
      'alt+home': () => navigate(homePage),
      'ctrl+n': () => launchApp('iexplore.exe', { url } satisfies InternetExplorerLaunchArgs),
      ...(!isTyping && { backspace: () => travel(-1), escape: browser.stop }),
    };
    const action = actions[shortcut];
    if (!action) return;
    event.preventDefault();
    // F5 maintenu n'actualise pas la page perso dix fois par seconde.
    if (!event.repeat || content?.kind !== 'live') action();
  };

  const travelButton = (icon: string, label: string, entries: typeof back, isEnabled: boolean, direction: 1 | -1, showsLabel: boolean) => (
    <>
      <WindowToolbarButton
        icon={icon}
        label={showsLabel ? label : undefined}
        title={label}
        aria-label={label}
        disabled={!isEnabled}
        onClick={() => travel(direction)}
      />
      <WindowToolbarButton className={styles.historyArrow} aria-label={`${label} ▾`} disabled={entries.length === 0}>
        <FloatingMenu>
          {entries.slice(0, MAX_HISTORY).map((entry, index) => (
            <MenuItem key={index} label={entry.title} onClick={() => travel(direction * (index + 1))} />
          ))}
        </FloatingMenu>
      </WindowToolbarButton>
    </>
  );

  const toggleBar = (bar: keyof typeof bars) => (
    <MenuItem label={t(`menu.${bar}`)} mark={bars[bar] && 'check'} onClick={() => setBars({ ...bars, [bar]: !bars[bar] })} />
  );
  const togglePanel = (kind: 'favorites' | 'history') => setPanel(panel === kind ? null : kind);

  let status = t('status.done');
  if (isLoading) status = t('status.opening', { url: address });
  // Le lien suivi reste sous le pointeur, mais plus dans la page.
  else if (hovered && isPage) status = hovered;
  else if (content?.kind === 'archived') {
    const { time } = content.copy;
    status = time === null ? t('status.copy') : t('status.datedCopy', { date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(time) });
  }

  return (
    <div className={styles.browser} ref={browserRef} tabIndex={-1} onKeyDown={handleKeyDown}>
      {printing.view}
      <MenuBand isLoading={isLoading}>
        <WindowToolbarMenuButton label={t('menu.file')}>
          <FloatingMenu>
            <MenuItem label={t('menu.newWindow')} info="Ctrl+N" onClick={() => launchApp('iexplore.exe', { url } satisfies InternetExplorerLaunchArgs)} />
            <MenuItem label={t('menu.open')} info="Ctrl+O" onClick={() => setDialog('open')} />
            <MenuItem label={t('menu.saveAs')} disabled={!isPage} onClick={() => setDialog('save')} />
            <MenuSeparator />
            <MenuItem label={t('menu.pageSetup')} onClick={printing.setup} />
            <MenuItem label={t('menu.print')} info="Ctrl+P" disabled={!isPage} onClick={printing.print} />
            <MenuItem label={t('menu.preview')} disabled={!isPage} onClick={printing.preview} />
            <MenuSeparator />
            <MenuItem label={t('menu.send')}>
              <FloatingMenu>
                <MenuItem label={t('menu.sendPage')} disabled={!isPage} onClick={sendPage} />
                <MenuItem label={t('menu.sendLink')} onClick={sendLink} />
                <MenuItem label={t('menu.sendShortcut')} onClick={createShortcut} />
              </FloatingMenu>
            </MenuItem>
            <MenuSeparator />
            <MenuItem label={t('menu.properties')} disabled={!isPage} onClick={() => openProperties()} />
            <MenuItem label={t('menu.workOffline')} disabled />
            <MenuItem label={t('menu.close')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.edit')}>
          <FloatingMenu>
            <MenuItem label={t('menu.cut')} info="Ctrl+X" disabled />
            <MenuItem label={t('menu.copy')} info="Ctrl+C" onClick={() => void document.execCommand('copy')} />
            <MenuSeparator />
            <MenuItem label={t('menu.selectAll')} info="Ctrl+A" onClick={selectAll} />
            <MenuSeparator />
            <MenuItem label={t('menu.find')} info="Ctrl+F" disabled={!isPage} onClick={openFind} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view')}>
          <FloatingMenu>
            {toggleBar('toolbar')}
            {toggleBar('address')}
            {toggleBar('status')}
            <MenuItem label={t('menu.explorerBar')}>
              <FloatingMenu>
                <MenuItem label={t('toolbar.favorites')} info="Ctrl+I" mark={panel === 'favorites' && 'check'} onClick={() => togglePanel('favorites')} />
                <MenuItem label={t('toolbar.history')} info="Ctrl+H" mark={panel === 'history' && 'check'} onClick={() => togglePanel('history')} />
              </FloatingMenu>
            </MenuItem>
            <MenuSeparator />
            <MenuItem label={t('menu.goTo')}>
              <FloatingMenu>
                <MenuItem label={t('toolbar.back')} info={t('menu.altLeft')} disabled={!browser.canGoBack} onClick={() => travel(-1)} />
                <MenuItem label={t('toolbar.forward')} info={t('menu.altRight')} disabled={!browser.canGoForward} onClick={() => travel(1)} />
                <MenuSeparator />
                <MenuItem label={t('menu.homePage')} info={t('menu.altHome')} onClick={() => navigate(homePage)} />
                {back.length + forward.length > 0 && <MenuSeparator />}
                {[...forward.map((entry, index) => ({ ...entry, steps: index + 1 })).reverse(), ...back.map((entry, index) => ({ ...entry, steps: -index - 1 }))]
                  .slice(0, MAX_HISTORY)
                  .map((entry) => (
                    <MenuItem key={entry.steps} label={entry.title} onClick={() => travel(entry.steps)} />
                  ))}
              </FloatingMenu>
            </MenuItem>
            <MenuItem label={t('toolbar.stop')} info={t('menu.escape')} disabled={!isLoading} onClick={browser.stop} />
            <MenuItem label={t('toolbar.refresh')} info="F5" onClick={browser.refresh} />
            <MenuSeparator />
            <MenuItem label={t('menu.textSize')}>
              <FloatingMenu>
                {(Object.keys(TEXT_SIZES) as TextSize[]).map((size) => (
                  <MenuItem key={size} label={t(`textSize.${size}`)} mark={size === textSize && 'bullet'} onClick={() => setTextSize(size)} />
                ))}
              </FloatingMenu>
            </MenuItem>
            <MenuItem label={t('menu.source')} disabled={!isPage} onClick={viewSource} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.favorites')}>
          <FloatingMenu>
            <MenuItem label={t('favorites.add')} onClick={() => openFavoriteDialog()} />
            <MenuItem
              label={t('favorites.organize')}
              onClick={() =>
                launchApp('explorer.exe', { location: { kind: 'folder', path: SPECIAL_PATHS.favoris } } satisfies ExplorerLaunchArgs)
              }
            />
            <FavoriteItems onOpen={navigate} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.tools')}>
          <FloatingMenu>
            <MenuItem label={t('menu.mailAndNews')}>
              <FloatingMenu>
                <MenuItem label={t('toolbar.readMail')} onClick={() => launchApp('msimn.exe')} />
                <MenuItem label={t('menu.sendLinkTo')} onClick={sendLink} />
                <MenuItem label={t('menu.sendPageTo')} disabled={!isPage} onClick={sendPage} />
              </FloatingMenu>
            </MenuItem>
            <BlockerItem onSettings={() => popups.setDialog('settings')} />
            <MenuItem label={t('menu.synchronize')} disabled />
            <MenuItem label="Windows Update" onClick={() => navigate(WEB_SITES.windowsUpdate)} />
            <MenuSeparator />
            <MenuItem label={t('menu.options')} onClick={() => launchApp('inetcpl.cpl')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.contents')} info="F1" onClick={() => openHelp('internet')} />
            <MenuSeparator />
            <MenuItem label={t('menu.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </MenuBand>

      {bars.toolbar && (
        <WindowToolbar variant="gradient" className={styles.navToolbar}>
          {travelButton(BackIcon, t('toolbar.back'), back, browser.canGoBack, -1, true)}
          {travelButton(ForwardIcon, t('toolbar.forward'), forward, browser.canGoForward, 1, false)}
          <WindowToolbarButton icon={StopIcon} title={t('toolbar.stop')} aria-label={t('toolbar.stop')} onClick={browser.stop} />
          <WindowToolbarButton icon={RefreshIcon} title={t('toolbar.refresh')} aria-label={t('toolbar.refresh')} onClickCapture={popups.override} onClick={browser.refresh} />
          <WindowToolbarButton icon={HomeIcon} title={t('toolbar.home')} aria-label={t('toolbar.home')} onClick={() => navigate(homePage)} />
          <MenuSeparator direction="vertical" />
          <WindowToolbarButton icon={SearchIcon} label={t('toolbar.search')} onClick={search} />
          <WindowToolbarButton
            icon={FavoritesIcon}
            label={t('toolbar.favorites')}
            aria-pressed={panel === 'favorites'}
            onClick={() => togglePanel('favorites')}
          />
          <WindowToolbarButton icon={MediaIcon} label={t('toolbar.media')} onClick={() => launchApp('wmplayer.exe')} />
          <WindowToolbarButton
            icon={HistoryIcon}
            title={t('toolbar.history')}
            aria-label={t('toolbar.history')}
            aria-pressed={panel === 'history'}
            onClick={() => togglePanel('history')}
          />
          <MenuSeparator direction="vertical" />
          <WindowToolbarButton icon={MailIcon} title={t('toolbar.mail')} aria-label={t('toolbar.mail')}>
            <FloatingMenu>
              <MenuItem label={t('toolbar.readMail')} onClick={() => launchApp('msimn.exe')} />
              <MenuItem label={t('menu.sendLinkTo')} onClick={sendLink} />
              <MenuItem label={t('menu.sendPageTo')} disabled={!isPage} onClick={sendPage} />
            </FloatingMenu>
          </WindowToolbarButton>
          <WindowToolbarButton icon={PrintIcon} title={t('toolbar.print')} aria-label={t('toolbar.print')} disabled={!isPage} onClick={printing.print} />
          <WindowToolbarButton icon={EditIcon} title={t('toolbar.edit')} aria-label={t('toolbar.edit')} disabled={!isPage} onClick={viewSource} />
        </WindowToolbar>
      )}
      {bars.address && (
        <AddressBar label={t('address')} icon={HtmlIcon} address={address} suggestions={typed} onNavigate={browser.submitAddress}>
          <button type="button" className={styles.links} onClick={() => togglePanel('favorites')}>
            {t('links')}
            <span>»</span>
          </button>
        </AddressBar>
      )}

      <ToolBars onNavigate={navigate} />
      <InformationBar popups={popups} />
      <div className={styles.body} onClickCapture={popups.override}>
        {panel && <SidePanel kind={panel} onNavigate={navigate} onAddFavorite={() => openFavoriteDialog()} onClose={() => setPanel(null)} />}
        {content?.kind === 'page' && (
          <PageView root={content.page.root} url={url} zoom={TEXT_SIZES[textSize]} onNavigate={navigate} onHover={setHovered} onMenu={setMenu} />
        )}
        {content?.kind === 'live' && (
          <content.site.Page windowId={windowId} url={url} zoom={TEXT_SIZES[textSize]} onNavigate={navigate} onHover={setHovered} onMenu={setMenu} onTitle={rename} onPopup={popups.request} />
        )}
        {content?.kind === 'archived' && (
          <ArchivedPage
            key={content.request}
            copy={content.copy}
            title={url}
            isShown={content.isSure}
            hasScripts={content.hasScripts}
            onScripts={browser.allowScripts}
            onFollow={browser.follow}
            onRefusal={browser.refuse}
          />
        )}
        {content?.kind === 'unreachable' && (
          <ErrorPage url={url} absence={content.absence} onRefresh={browser.refresh} onBack={back.length > 0 ? () => travel(-1) : undefined} onShowCopy={browser.showCopy} />
        )}
        {(content === null || content.kind === 'question') && <div className={styles.view} />}
      </div>

      {bars.status && (
        <WindowStatusBar>
          <StatusBarItem>
            <img src={HtmlIcon} alt="" />
            <span role="status">{status}</span>
          </StatusBarItem>
          <StatusBarItem className={styles.progress}>{isLoading && <span data-slow={content?.kind === 'archived' ? '' : undefined} />}</StatusBarItem>
          <StatusBarItem className={styles.pane} />
          <StatusBarItem className={styles.pane} />
          <BlockedPane popups={popups} />
          <StatusBarItem className={styles.zone}>
            <img src={localPath ? IEIcon : ZoneIcon} alt="" />
            <span>{localPath ? tCommon('places.myComputer') : 'Internet'}</span>
          </StatusBarItem>
        </WindowStatusBar>
      )}

      {content?.kind === 'question' && (
        <MessageBox
          windowId={windowId}
          title={t('securityAlert')}
          icon="question"
          message={t('archive.question')}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => browser.answer(true)}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => browser.answer(false)}
        />
      )}
      {download && isRefused && (
        <MessageBox windowId={windowId} title={t('securityAlert')} icon="warning" message={t('downloadRefused')} confirmLabel={tCommon('dialog.ok')} onConfirm={browser.closeDownload} />
      )}
      {download && !isRefused && <DownloadDialogs windowId={windowId} file={download} host={download.host ?? ''} onClose={browser.closeDownload} />}
      {dialog === 'open' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          filters={[{ label: t('filter.html'), extensions: ['htm', 'html'] }, { label: t('download.allFiles') }]}
          onSelect={(path) => {
            setDialog(null);
            navigate(urlOfPath(path));
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'favorite' && (
        <FormDialog
          windowId={windowId}
          title={t('favorites.title')}
          isValid={favoriteName(newFavorite) !== ''}
          onSubmit={() => addFavorite(newFavorite, target ?? url)}
          onClose={() => setDialog(null)}
        >
          <p>{t('favorites.explain')}</p>
          <label className={styles.favoriteName}>
            {t('favorites.name')}
            <Input value={newFavorite} autoFocus onFocus={(event) => event.target.select()} onChange={(event) => setNewFavorite(event.target.value)} />
          </label>
        </FormDialog>
      )}
      {printing.dialogs}
      <BlockerMenu popups={popups} />
      <BlockerDialogs windowId={windowId} popups={popups} />
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          {menu.link ? (
            <>
              <MenuItem label={t('context.open')} primary onClick={() => navigate(menu.link!)} />
              <MenuItem label={t('context.openNew')} onClick={() => launchApp('iexplore.exe', { url: menu.link! } satisfies InternetExplorerLaunchArgs)} />
              <MenuSeparator />
              <MenuItem label={t('context.copyLink')} onClick={() => void navigator.clipboard.writeText(menu.link!).catch(() => undefined)} />
              <MenuSeparator />
              <MenuItem label={t('favorites.add')} onClick={() => openFavoriteDialog(menu.link)} />
              <MenuSeparator />
              <MenuItem label={t('menu.properties')} onClick={() => openProperties(menu.link)} />
            </>
          ) : (
            <>
              <MenuItem label={t('toolbar.back')} disabled={back.length === 0} onClick={() => travel(-1)} />
              <MenuItem label={t('toolbar.forward')} disabled={forward.length === 0} onClick={() => travel(1)} />
              <MenuSeparator />
              <MenuItem label={t('menu.copy')} onClick={() => void document.execCommand('copy')} />
              <MenuItem label={t('menu.selectAll')} onClick={selectAll} />
              <MenuSeparator />
              <MenuItem label={t('context.shortcut')} onClick={createShortcut} />
              <MenuItem label={t('favorites.add')} onClick={() => openFavoriteDialog()} />
              <MenuItem label={t('context.source')} onClick={viewSource} />
              <MenuSeparator />
              <MenuItem label={t('menu.print')} onClick={printing.print} />
              <MenuItem label={t('toolbar.refresh')} onClick={browser.refresh} />
              <MenuSeparator />
              <MenuItem label={t('menu.properties')} onClick={() => openProperties()} />
            </>
          )}
        </ContextMenu>
      )}
      {dialog === 'save' && isPage && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName={`${favoriteName(title) || 'page'}.htm`}
          filters={[{ label: t('filter.html'), extensions: ['htm', 'html'] }]}
          onSelect={(path) => {
            setDialog(null);
            useFsStore.getState().writeFile(path, pageHtml());
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {(dialog === 'find' || dialog === 'notFound') && (
        <SearchDialog
          windowId={windowId}
          mode="find"
          options={searchOptions}
          replacement=""
          onChange={setSearchOptions}
          onReplacementChange={() => undefined}
          onFindNext={find}
          onReplace={() => undefined}
          onReplaceAll={() => undefined}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'notFound' && (
        <MessageBox windowId={windowId} title={program} icon="info" message={t('findDone')} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setDialog('find')} />
      )}
      {dialog === 'properties' && (
        <PageProperties
          windowId={windowId}
          title={target ?? title}
          url={target ?? address}
          size={target === null && isPage ? new Blob([pageHtml()]).size : undefined}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program="Internet Explorer 6" icon={IEIcon} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};
