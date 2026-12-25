import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './internetOptions.module.scss';

import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { BLANK_URL, HOME_URL, urlOfInput } from '@/apps/InternetExplorer/address';
import { PopupSettings } from '@/apps/InternetExplorer/components/PopupSettings';
import { DEFAULT_WEB_OPTIONS, PRIVACY_LEVELS, SECURITY_LEVELS, Underline, useWebOptions, WebOptions } from '@/apps/InternetExplorer/webOptions';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { tried } from '@/common/tips/triedStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import HomeIcon from '@/assets/icons/inet-home.png';
import HistoryIcon from '@/assets/icons/inet-history.svg';
import ConnectionIcon from '@/assets/icons/inet-connection.png';
import GlobeIcon from '@/assets/icons/inet-zone.svg';
import LanIcon from '@/assets/icons/lan.svg';
import PrivacyIcon from '@/assets/icons/inet-privacy.png';
import AddressesIcon from '@/assets/icons/inet-personal.png';
import ProgramsIcon from '@/assets/icons/inet-programs.png';
import PopupsIcon from '@/assets/icons/popups-blocked-32.png';

const UNDERLINES: Underline[] = ['always', 'hover', 'never'];

/** Curseur vertical de niveau, le plus strict en haut. */
const Level: React.FC<{ label: string; levels: readonly string[]; prefix: string; value: number; onChange: (value: number) => void }> = ({ label, levels, prefix, value, onChange }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'options' });
  return (
    <div className={styles.level}>
      <input type="range" aria-label={label} aria-valuetext={t(`${prefix}.${levels[value]}.name`)} min={0} max={levels.length - 1} value={value} onChange={({ target }) => onChange(Number(target.value))} />
      <div>
        <strong>{t(`${prefix}.${levels[value]}.name`)}</strong>
        <p>{t(`${prefix}.${levels[value]}.note`)}</p>
      </div>
    </div>
  );
};

/** « Propriétés de Internet » : ce qu'on y règle change bien les pages. */
export const InternetOptionsWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'options' });
  const { homePage, visits, typed, setHomePage, clearHistory } = useWebStore();
  const [home, setHome] = useState(homePage);
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useWebOptions);
  const [hasPopupSettings, setHasPopupSettings] = useState(false);
  /** Le bloqueur garde ses sites et ses réglages quand on rétablit le reste. */
  const restoreDefaults = () => {
    const { popupSites, knowsPopupBar } = draft;
    edit({ ...DEFAULT_WEB_OPTIONS, popupSites, knowsPopupBar });
  };
  /** La boîte du bloqueur s'applique aussitôt, sans attendre « OK ». */
  const changePopups = (changes: Partial<WebOptions>) => {
    useWebOptions.getState().change(changes);
    edit(changes);
  };
  const launch = (appId: string, args?: unknown) => () => void useAppsStore.getState().launchApp(appId, args);
  const openConnections = launch('explorer.exe', { location: { kind: 'system', place: 'network' } } satisfies ExplorerLaunchArgs);

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={home !== homePage || hasChanges}
      onApply={() => {
        const url = urlOfInput(home);
        if (url !== homePage) tried('page-demarrage');
        if (draft.security === 2) tried('securite-haute');
        setHomePage(url);
        setHome(url);
        apply();
      }}
      tabs={[
        {
          label: t('general'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('homePage')}</legend>
                <div className={styles.row}>
                  <img src={HomeIcon} alt="" />
                  <p>{t('homePageHint')}</p>
                </div>
                <Input value={home} aria-label={t('address')} onChange={(event) => setHome(event.target.value)} />
                <div className={styles.buttons}>
                  <Button disabled={visits.length === 0} onClick={() => setHome(visits[0].url)}>
                    {t('current')}
                  </Button>
                  <Button onClick={() => setHome(HOME_URL)}>{t('default')}</Button>
                  <Button onClick={() => setHome(BLANK_URL)}>{t('blank')}</Button>
                </div>
              </fieldset>
              <fieldset>
                <legend>{t('history')}</legend>
                <div className={styles.row}>
                  <img src={HistoryIcon} alt="" />
                  <p>{t('historyHint', { count: visits.length })}</p>
                </div>
                <div className={styles.buttons}>
                  <Button disabled={visits.length + typed.length === 0} onClick={clearHistory}>
                    {t('clearHistory')}
                  </Button>
                </div>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('security'),
          content: (
            <div className={styles.panel}>
              <div className={styles.zone}>
                <img src={GlobeIcon} alt="" />
                <div>
                  <strong>{t('zone')}</strong>
                  <p>{t('zoneNote')}</p>
                </div>
              </div>
              <fieldset>
                <legend>{t('zoneLevel')}</legend>
                <Level label={t('zoneLevel')} levels={SECURITY_LEVELS} prefix="securityLevel" value={draft.security} onChange={(security) => edit({ security })} />
                <div className={styles.buttons}>
                  <Button disabled={draft.security === DEFAULT_WEB_OPTIONS.security} onClick={() => edit({ security: DEFAULT_WEB_OPTIONS.security })}>
                    {t('defaultLevel')}
                  </Button>
                </div>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('privacy'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('settings')}</legend>
                <div className={styles.row}>
                  <img src={PrivacyIcon} alt="" />
                  <p>{t('privacyNote')}</p>
                </div>
                <Level label={t('privacy')} levels={PRIVACY_LEVELS} prefix="privacyLevel" value={draft.privacy} onChange={(privacy) => edit({ privacy })} />
              </fieldset>
              <fieldset>
                <legend>{t('popups')}</legend>
                <div className={styles.row}>
                  <img src={PopupsIcon} alt="" />
                  <p>{t('popupsNote')}</p>
                </div>
                <div className={styles.popups}>
                  <Checkbox label={t('blockPopups')} checked={draft.blocksPopups} onChange={({ target }) => edit({ blocksPopups: target.checked })} />
                  <Button disabled={!draft.blocksPopups} onClick={() => setHasPopupSettings(true)}>
                    {t('popupSettings')}
                  </Button>
                </div>
              </fieldset>
              {hasPopupSettings && <PopupSettings windowId={windowId} options={draft} onChange={changePopups} onClose={() => setHasPopupSettings(false)} />}
            </div>
          ),
        },
        {
          label: t('content'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('personal')}</legend>
                <div className={styles.row}>
                  <img src={AddressesIcon} alt="" />
                  <p>{t('personalNote')}</p>
                </div>
                <div className={styles.buttons}>
                  <Button disabled={typed.length === 0} onClick={() => useWebStore.getState().clearTyped()}>
                    {t('clearTyped')}
                  </Button>
                  <Button onClick={launch('wab.exe')}>{t('addressBook')}</Button>
                </div>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('connections'),
          content: (
            <div className={styles.panel}>
              <div className={styles.row}>
                <img src={ConnectionIcon} alt="" />
                <p>{t('connectionsNote')}</p>
              </div>
              <fieldset>
                <legend>{t('lan')}</legend>
                <div className={styles.row}>
                  <img src={LanIcon} alt="" />
                  <p>{t('lanNote')}</p>
                </div>
                <div className={styles.buttons}>
                  <Button onClick={openConnections}>{t('lanSettings')}</Button>
                </div>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('programs'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('internetPrograms')}</legend>
                <div className={styles.row}>
                  <img src={ProgramsIcon} alt="" />
                  <p>{t('programsNote')}</p>
                </div>
                <dl className={styles.programs}>
                  {['editor', 'mail', 'calls', 'contacts'].map((kind) => (
                    <React.Fragment key={kind}>
                      <dt>{t(`program.${kind}`)}</dt>
                      <dd>{t(`program.${kind}Name`)}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </fieldset>
              <div className={styles.row}>
                <Button
                  onClick={() => {
                    setHome(HOME_URL);
                    restoreDefaults();
                  }}
                >
                  {t('reset')}
                </Button>
                <p>{t('resetNote')}</p>
              </div>
            </div>
          ),
        },
        {
          label: t('advanced'),
          content: (
            <div className={styles.panel}>
              <span>{t('settings')}</span>
              <div className={styles.advanced}>
                <strong>{t('multimedia')}</strong>
                <Checkbox label={t('showPictures')} checked={draft.showsPictures} onChange={({ target }) => edit({ showsPictures: target.checked })} />
                <strong>{t('browsing')}</strong>
                <Checkbox label={t('useArchive')} checked={draft.usesArchive} onChange={({ target }) => edit({ usesArchive: target.checked })} />
                <span>{t('underline')}</span>
                {UNDERLINES.map((underline) => (
                  <Radio key={underline} name="underline" label={t(`underlined.${underline}`)} checked={draft.underline === underline} onChange={() => edit({ underline })} />
                ))}
              </div>
              <div className={styles.buttons}>
                <Button onClick={restoreDefaults}>{t('restoreDefaults')}</Button>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
};
