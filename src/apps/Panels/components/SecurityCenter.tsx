import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './security.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { WEB_SITES } from '@/common/constants/webSites';
import { useAppsStore } from '@/common/stores/appsStore';
import { SecuritySettings, useSecurityStore } from '@/common/stores/securityStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { At, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import UpdatesIcon from '@/assets/icons/automatic-updates.svg';
import FirewallIcon from '@/assets/icons/firewall.svg';
import InternetIcon from '@/assets/icons/internet-explorer.svg';
import AntivirusSmallIcon from '@/assets/panels/security-antivirus.png';
import CollapseIcon from '@/assets/panels/security-collapse.png';
import EssentialsIcon from '@/assets/panels/security-essentials.png';
import ExpandIcon from '@/assets/panels/security-expand.png';
import FirewallSmallIcon from '@/assets/panels/security-firewall.png';
import HelpIcon from '@/assets/panels/security-help.png';
import BadLight from '@/assets/panels/security-light-bad.png';
import GoodLight from '@/assets/panels/security-light-good.png';
import NoticeLight from '@/assets/panels/security-light-notice.png';
import ShieldIcon from '@/assets/panels/security-shield.png';
import UpdatesSmallIcon from '@/assets/panels/security-updates.png';

type Level = 'good' | 'notice' | 'bad';
type Essential = 'firewall' | 'updates' | 'virus';
const LIGHTS: Record<Level, string> = { good: GoodLight, notice: NoticeLight, bad: BadLight };
const ICONS: Record<Essential, string> = { firewall: FirewallSmallIcon, updates: UpdatesSmallIcon, virus: AntivirusSmallIcon };
const ESSENTIALS: Essential[] = ['firewall', 'updates', 'virus'];

interface EssentialState {
  level: Level;
  /** Clé du mot affiché à côté du voyant. */
  status: string;
  note: string;
  /** Windows ne reconnaît pas tous les programmes de sécurité. */
  hasRemark?: boolean;
}

/** Voyant, mot et explication de chacun des trois éléments. */
const stateOf = (id: Essential, settings: SecuritySettings): EssentialState => {
  if (id === 'updates') {
    const { updates } = settings;
    if (updates === 'automatic') return { level: 'good', status: 'on', note: 'updatesNote.automatic' };
    return updates === 'off' ? { level: 'bad', status: 'off', note: 'updatesNote.off' } : { level: 'notice', status: 'check', note: `updatesNote.${updates}` };
  }
  if (id === 'firewall') {
    if (settings.isFirewallOn) return { level: 'good', status: 'on', note: 'firewallNote.on' };
    if (settings.hasOwnFirewall) return { level: 'notice', status: 'notMonitored', note: 'firewallNote.own' };
    return { level: 'bad', status: 'off', note: 'firewallNote.off', hasRemark: true };
  }
  if (settings.hasOwnAntivirus) return { level: 'notice', status: 'notMonitored', note: 'virusNote.own' };
  return { level: 'bad', status: 'notFound', note: 'virusNote.none', hasRemark: true };
};

/** Barre d'un élément : son icône, son nom et son voyant. */
const StatusBar: React.FC<{ id: Essential; state: EssentialState; isOpen?: boolean; onToggle?: () => void }> = ({ id, state, isOpen, onToggle }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const content = (
    <>
      <img src={ICONS[id]} alt="" />
      <strong>{t(id)}</strong>
      <img src={LIGHTS[state.level]} alt="" />
      <span className={styles.status}>{t(state.status)}</span>
      {onToggle && <img src={isOpen ? CollapseIcon : ExpandIcon} alt="" />}
    </>
  );
  return onToggle ? (
    <button type="button" className={styles.bar} data-level={state.level} aria-expanded={isOpen} onClick={onToggle}>
      {content}
    </button>
  ) : (
    <div className={styles.bar} data-level={state.level}>{content}</div>
  );
};

/** « Centre de sécurité Windows » (`wscui.cpl`) : textes, images et couleurs du programme d'origine. */
export const SecurityCenterMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const { settings, change } = useSecurityStore();
  const [dialog, setDialog] = useState<'alerts' | 'firewall' | 'virus' | null>(null);
  // Ce qui va bien est replié, ce qui demande un geste est ouvert.
  const [toggled, setToggled] = useState<Essential[]>([]);
  const launch = (appId: string) => () => void useAppsStore.getState().launchApp(appId);

  const resources: [string, () => void][] = [
    ['latest', () => openPath(WEB_SITES.msn)],
    ['checkUpdates', () => openPath(WEB_SITES.windowsUpdate)],
    ['support', () => openPath(WEB_SITES.forum)],
    ['help', () => openHelp('security')],
    ['changeAlerts', () => setDialog('alerts')],
  ];

  return (
    <div className={styles.security}>
      <div className={styles.banner}>
        <img src={ShieldIcon} alt="" />
        <h1>{t('title')}</h1>
        <span>{t('motto')}</span>
      </div>
      <div className={styles.columns}>
        <aside className={styles.side}>
          <div className={styles.resources}>
            <h2><img src={HelpIcon} alt="" />{t('resources')}</h2>
            <ul>
              {resources.map(([key, open]) => (
                <li key={key}><PageLink onClick={open}>{t(key)}</PageLink></li>
              ))}
            </ul>
          </div>
          <p>
            {t('privacy')} <PageLink onClick={() => openHelp('security')}>{t('privacyLink')}</PageLink>.
          </p>
        </aside>
        <main className={styles.essentials}>
          <h2><img src={EssentialsIcon} alt="" />{t('essentials')}</h2>
          <p>{t('intro')}</p>
          {ESSENTIALS.map((id) => {
            const state = stateOf(id, settings);
            const isOpen = (state.level !== 'good') !== toggled.includes(id);
            return (
              <div key={id} className={styles.essential} data-level={state.level}>
                <StatusBar id={id} state={state} isOpen={isOpen} onToggle={() => setToggled(toggled.includes(id) ? toggled.filter((other) => other !== id) : [...toggled, id])} />
                {isOpen && (
                  <div className={styles.detail}>
                    <p>
                      {t(state.note)} <PageLink onClick={() => openHelp(id === 'updates' ? 'maintenance' : id === 'virus' ? 'antivirus' : 'firewall')}>{t(`how.${id}`)}</PageLink>
                    </p>
                    {state.hasRemark && <p>{t(`remark.${id}`)}</p>}
                    {id === 'updates' && state.level !== 'good' && <Button onClick={() => change({ updates: 'automatic' })}>{t('turnOnUpdates')}</Button>}
                    {id !== 'updates' && state.level !== 'good' && <Button onClick={() => setDialog(id)}>{t('recommendations')}</Button>}
                  </div>
                )}
              </div>
            );
          })}
          <h2>{t('manage')}</h2>
          <div className={styles.manage}>
            <button type="button" onClick={launch('inetcpl.cpl')}><img src={InternetIcon} alt="" />{t('internet')}</button>
            <button type="button" onClick={launch('firewall.cpl')}><img src={FirewallIcon} alt="" />{t('firewallName')}</button>
            <button type="button" onClick={launch('wuaucpl.cpl')}><img src={UpdatesIcon} alt="" />{t('updates')}</button>
          </div>
        </main>
      </div>
      {dialog === 'alerts' && <AlertsDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {(dialog === 'firewall' || dialog === 'virus') && <RecommendationDialog windowId={windowId} kind={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
};

const ALERTS = [
  { key: 'warnsFirewall', name: 'firewall', top: 75, note: 91 },
  { key: 'warnsUpdates', name: 'updates', top: 128, note: 145 },
  { key: 'warnsVirus', name: 'virus', top: 179, note: 193 },
] as const;

/** « Paramètres d'alerte » : ce que signale la zone de notification. */
const AlertsDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const { settings, change } = useSecurityStore();
  const [draft, setDraft] = useState({ warnsFirewall: settings.warnsFirewall, warnsUpdates: settings.warnsUpdates, warnsVirus: settings.warnsVirus });
  return (
    <PageDialog windowId={windowId} title={t('alertsTitle')} size={[402, 288]} ok={[234, 258]} cancel={[316, 258]} onSubmit={() => change(draft)} onClose={onClose}>
      <PageGroup box={[10, 47, 381, 190]} label={t('alertsTitle')}>
        {ALERTS.map(({ key, name, top, note }) => (
          <React.Fragment key={key}>
            <At box={[32, top, 326, 16]}><Checkbox label={t(name)} checked={draft[key]} onChange={({ target }) => setDraft({ ...draft, [key]: target.checked })} /></At>
            <At box={[50, note, 315, 31]}>{t(`alertsNote.${name}`)}</At>
          </React.Fragment>
        ))}
      </PageGroup>
    </PageDialog>
  );
};

/** « Recommandation » : que faire sans pare-feu ou sans antivirus. */
const RecommendationDialog: React.FC<{ windowId: string; kind: 'firewall' | 'virus'; onClose: () => void }> = ({ windowId, kind, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const { settings, change } = useSecurityStore();
  const key = kind === 'firewall' ? 'hasOwnFirewall' : 'hasOwnAntivirus';
  const [hasOwn, setHasOwn] = useState(settings[key]);
  const submit = () => {
    change({ [key]: hasOwn });
    if (hasOwn && kind === 'virus') tried('infobulle-securite');
  };
  return (
    <PageDialog windowId={windowId} title={t('recommendation')} size={[393, 372]} ok={[226, 338]} cancel={[308, 338]} onSubmit={submit} onClose={onClose}>
      <At box={[20, 10, 357, 32]}><StatusBar id={kind} state={stateOf(kind, settings)} /></At>
      <At box={[24, 50, 348, 29]}>{t(`advice.${kind}`)}</At>
      <PageGroup box={[20, 86, 357, 172]} label={t('recommendation')}>
        {kind === 'firewall' ? (
          <>
            <At box={[44, 110, 210, 58]}>{t('enableFirewall')}</At>
            <At box={[262, 106, 75, 23]}>
              <Button
                onClick={() => {
                  change({ isFirewallOn: true });
                  onClose();
                }}
              >
                {t('enable')}
              </Button>
            </At>
          </>
        ) : (
          <At box={[44, 110, 318, 65]}>
            {t('getAntivirus')} <PageLink onClick={() => openHelp('antivirus')}>{t('howTo')}</PageLink>
          </At>
        )}
      </PageGroup>
      <At box={[32, 266, 340, 16]}><Checkbox label={t(`own.${kind}`)} checked={hasOwn} onChange={({ target }) => setHasOwn(target.checked)} /></At>
      <At box={[50, 285, 322, 41]}>{t(`ownNote.${kind}`)}</At>
      <At box={[12, 336, 206, 26]}><PageLink onClick={() => openHelp(kind === 'virus' ? 'antivirus' : 'firewall')}>{t(`how.${kind}`)}</PageLink></At>
    </PageDialog>
  );
};
