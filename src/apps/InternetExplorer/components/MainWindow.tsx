import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import FavoritesIcon from '@/assets/windows-icons/favoris-24.png';
import HistoryIcon from '@/assets/icons/browser-history.svg';
import HomeIcon from '@/assets/icons/browser-home.svg';
import ZoneIcon from '@/assets/icons/zone-internet.svg';
import MediaIcon from '@/assets/icons/web-media.svg';
import MailIcon from '@/assets/icons/web-mail.svg';
import PrintIcon from '@/assets/icons/web-print.svg';
import EditIcon from '@/assets/icons/web-edit.svg';
import RefreshIcon from '@/assets/icons/browser-refresh.svg';
import StopIcon from '@/assets/icons/browser-stop.svg';
import HtmlIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32529-8.png';
import BackIcon from '@/assets/explorer-icons/back.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import SearchIcon from '@/assets/explorer-icons/search.png';
import IEIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32528-6.png';
import { WEB_SITES } from '@/common/constants/webSites';
import { useFsStore } from '@/common/fs';
import { useFocusWhenActive } from '@/common/utils/useFocusWhenActive';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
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
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { HOME_URL, pathOfUrl, readShortcut, urlOfInput, urlOfPath } from '../address';
import { addFavorite, favoriteName } from '../favorites';
import type { InternetExplorerLaunchArgs } from '../main';
import { useBrowser } from '../useBrowser';
import { SECURITY_LEVELS, useWebOptions } from '../webOptions';
import { useWebStore } from '../webStore';
import { DownloadDialogs } from './DownloadDialogs';
import { ErrorPage } from './ErrorPage';
import { FavoriteItems } from './FavoriteItems';
import { PageView } from './PageView';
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
  const { t } = useTranslation('InternetExplorer');
  const { t: tCommon } = useTranslation();
  const [startUrl] = useState(() => initialUrl(args));
  const browser = useBrowser(startUrl);
  /** Au niveau de sécurité « Haute », rien ne se télécharge. */
  const isRefused = useWebOptions((state) => SECURITY_LEVELS[state.settings.security] === 'high');
  const { url, content, isLoading, back, forward, download, navigate, travel } = browser;
  const { homePage, typed } = useWebStore();
  const [panel, setPanel] = useState<'favorites' | 'history' | null>(null);
  const [dialog, setDialog] = useState<'about' | 'favorite' | 'open' | null>(null);
  const [newFavorite, setNewFavorite] = useState('');
  const [hovered, setHovered] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<TextSize>('medium');
  const [bars, setBars] = useState({ toolbar: true, address: true, status: true });
  const browserRef = useRef<HTMLDivElement>(null);
  useFocusWhenActive(windowId, browserRef, content);

  const program = 'Microsoft Internet Explorer';
  const title = content?.kind === 'page' ? content.page.title : content ? t('error.windowTitle') : '';
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: title ? `${title} - ${program}` : program, icon: <img src={HtmlIcon} alt="" /> });
  }, [windowId, title]);

  const localPath = pathOfUrl(url);
  const address = localPath ?? url;
  const { launchApp } = useAppsStore.getState();
  const search = () => navigate(`${HOME_URL}recherche?q=`);

  const openFavoriteDialog = () => {
    setNewFavorite(favoriteName(title) || url);
    setDialog('favorite');
  };

  /** « Source » : la page dans le Bloc-notes, comme un fichier temporaire. */
  const viewSource = () => {
    if (content?.kind !== 'page') return;
    let path = localPath;
    if (!path) {
      path = 'C:\\WINDOWS\\Temp\\source.txt';
      useFsStore.getState().writeFile(path, content.html);
    }
    launchApp('notepad.exe', { path } satisfies DocumentLaunchArgs);
  };

  const selectAll = () => {
    const page = browserRef.current?.querySelector('[data-page]')?.shadowRoot?.querySelector('.page-body');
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
      'ctrl+d': openFavoriteDialog,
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
    action();
  };

  const travelButton = (icon: string, label: string, entries: typeof back, direction: 1 | -1, showsLabel: boolean) => (
    <>
      <WindowToolbarButton
        icon={icon}
        label={showsLabel ? label : undefined}
        title={label}
        aria-label={label}
        disabled={entries.length === 0}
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
  else if (hovered) status = hovered;

  return (
    <div className={styles.browser} ref={browserRef} tabIndex={-1} onKeyDown={handleKeyDown}>
      <MenuBand isLoading={isLoading}>
        <WindowToolbarMenuButton label={t('menu.file')}>
          <FloatingMenu>
            <MenuItem label={t('menu.newWindow')} info="Ctrl+N" onClick={() => launchApp('iexplore.exe', { url } satisfies InternetExplorerLaunchArgs)} />
            <MenuItem label={t('menu.open')} info="Ctrl+O" onClick={() => setDialog('open')} />
            <MenuItem label={t('menu.saveAs')} disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.print')} info="Ctrl+P" disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.workOffline')} disabled />
            <MenuItem label={t('menu.close')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.edit')}>
          <FloatingMenu>
            <MenuItem label={t('menu.copy')} info="Ctrl+C" onClick={() => void document.execCommand('copy')} />
            <MenuItem label={t('menu.selectAll')} info="Ctrl+A" onClick={selectAll} />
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
            <MenuItem label={t('menu.source')} disabled={content?.kind !== 'page'} onClick={viewSource} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.favorites')}>
          <FloatingMenu>
            <MenuItem label={t('favorites.add')} onClick={openFavoriteDialog} />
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
            <MenuItem label="Windows Update" onClick={() => navigate(WEB_SITES.windowsUpdate)} />
            <MenuSeparator />
            <MenuItem label={t('menu.options')} onClick={() => launchApp('inetcpl.cpl')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </MenuBand>

      {bars.toolbar && (
        <WindowToolbar variant="gradient" className={styles.navToolbar}>
          {travelButton(BackIcon, t('toolbar.back'), back, -1, true)}
          {travelButton(ForwardIcon, t('toolbar.forward'), forward, 1, false)}
          <WindowToolbarButton icon={StopIcon} title={t('toolbar.stop')} aria-label={t('toolbar.stop')} onClick={browser.stop} />
          <WindowToolbarButton icon={RefreshIcon} title={t('toolbar.refresh')} aria-label={t('toolbar.refresh')} onClick={browser.refresh} />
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
            </FloatingMenu>
          </WindowToolbarButton>
          <WindowToolbarButton icon={PrintIcon} title={t('toolbar.print')} aria-label={t('toolbar.print')} disabled />
          <WindowToolbarButton icon={EditIcon} title={t('toolbar.edit')} aria-label={t('toolbar.edit')} disabled={content?.kind !== 'page'} onClick={viewSource} />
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

      <div className={styles.body}>
        {panel && <SidePanel kind={panel} onNavigate={navigate} onAddFavorite={openFavoriteDialog} onClose={() => setPanel(null)} />}
        {content?.kind === 'page' && (
          <PageView page={content.page} url={url} zoom={TEXT_SIZES[textSize]} onNavigate={navigate} onHover={setHovered} />
        )}
        {content?.kind === 'unreachable' && <ErrorPage url={url} onRefresh={browser.refresh} onBack={back.length > 0 ? () => travel(-1) : undefined} />}
        {content === null && <div className={styles.view} />}
      </div>

      {bars.status && (
        <WindowStatusBar>
          <StatusBarItem>
            <img src={HtmlIcon} alt="" />
            <span role="status">{status}</span>
          </StatusBarItem>
          <StatusBarItem className={styles.progress}>{isLoading && <span />}</StatusBarItem>
          <StatusBarItem className={styles.pane} />
          <StatusBarItem className={styles.pane} />
          <StatusBarItem className={styles.pane} />
          <StatusBarItem className={styles.zone}>
            <img src={localPath ? IEIcon : ZoneIcon} alt="" />
            <span>{localPath ? tCommon('places.myComputer') : 'Internet'}</span>
          </StatusBarItem>
        </WindowStatusBar>
      )}

      {download && isRefused && (
        <MessageBox windowId={windowId} title={t('securityAlert')} icon="warning" message={t('downloadRefused')} confirmLabel={tCommon('dialog.ok')} onConfirm={browser.closeDownload} />
      )}
      {download && !isRefused && <DownloadDialogs windowId={windowId} file={download} host="www.telecharge.pc" onClose={browser.closeDownload} />}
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
          onSubmit={() => addFavorite(newFavorite, url)}
          onClose={() => setDialog(null)}
        >
          <p>{t('favorites.explain')}</p>
          <label className={styles.favoriteName}>
            {t('favorites.name')}
            <Input value={newFavorite} autoFocus onFocus={(event) => event.target.select()} onChange={(event) => setNewFavorite(event.target.value)} />
          </label>
        </FormDialog>
      )}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program="Internet Explorer 6" icon={IEIcon} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};
