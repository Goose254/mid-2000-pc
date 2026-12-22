import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { WEB_SITES } from '@/common/constants/webSites';
import { useAppsStore } from '@/common/stores/appsStore';
import { useSecurityStore } from '@/common/stores/securityStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import InternetIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32528-7.png';
import SecurityIcon from '@/assets/icons/security.svg';
import OnIcon from '@/assets/icons/shield-green.svg';
import NoticeIcon from '@/assets/icons/shield-yellow.svg';
import OffIcon from '@/assets/icons/shield-red.svg';

type Level = 'good' | 'notice' | 'bad';
const LIGHTS: Record<Level, string> = { good: '#3fbf2e', notice: '#ffcc1e', bad: '#e2261c' };
const ICONS: Record<Level, string> = { good: OnIcon, notice: NoticeIcon, bad: OffIcon };

/** « Centre de sécurité Windows » (`wscui.cpl`) : pare-feu, mises à jour, antivirus. */
export const SecurityCenterMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const { settings, change } = useSecurityStore();
  const [dialog, setDialog] = useState<'alerts' | 'antivirus' | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  const launch = (appId: string) => () => void useAppsStore.getState().launchApp(appId);

  const essentials: { id: string; level: Level; state: string; note: string; action?: { label: string; onClick: () => void } }[] = [
    {
      id: 'firewall',
      level: settings.isFirewallOn ? 'good' : 'bad',
      state: t(settings.isFirewallOn ? 'on' : 'off'),
      note: t(settings.isFirewallOn ? 'firewallOn' : 'firewallOff'),
      action: settings.isFirewallOn ? undefined : { label: t('enableNow'), onClick: () => change({ isFirewallOn: true }) },
    },
    {
      id: 'updates',
      level: settings.updates === 'automatic' ? 'good' : settings.updates === 'off' ? 'bad' : 'notice',
      state: t(settings.updates === 'automatic' ? 'on' : settings.updates === 'off' ? 'off' : 'check'),
      note: t(`updatesNote.${settings.updates}`),
      action: settings.updates === 'automatic' ? undefined : { label: t('turnOnUpdates'), onClick: () => change({ updates: 'automatic' }) },
    },
    {
      id: 'virus',
      level: settings.hasOwnAntivirus ? 'notice' : 'bad',
      state: t(settings.hasOwnAntivirus ? 'notMonitored' : 'notFound'),
      note: t(settings.hasOwnAntivirus ? 'virusOwn' : 'virusNone'),
      action: { label: t('recommendations'), onClick: () => setDialog('antivirus') },
    },
  ];

  return (
    <div className={styles.security}>
      <div className={styles.banner}>
        <img src={SecurityIcon} alt="" />
        {t('title')}
      </div>
      <div className={styles.columns}>
        <div className={styles.resources}>
          <div>
            <h3>{t('resources')}</h3>
            <button type="button" onClick={() => openPath(WEB_SITES.msn)}>{t('latest')}</button>
            <button type="button" onClick={() => openPath(WEB_SITES.windowsUpdate)}>{t('checkUpdates')}</button>
            <button type="button" onClick={() => openHelp()}>{t('help')}</button>
            <button type="button" onClick={() => setDialog('alerts')}>{t('changeAlerts')}</button>
          </div>
        </div>
        <div className={styles.essentials}>
          <p>{t('intro')}</p>
          {essentials.map(({ id, level, state, note, action }) => (
            <div key={id} className={styles.essential}>
              <button
                type="button"
                aria-expanded={!closed.includes(id)}
                onClick={() => setClosed(closed.includes(id) ? closed.filter((other) => other !== id) : [...closed, id])}
              >
                <img src={ICONS[level]} alt="" />
                {t(id)}
                <span className={styles.light} style={{ '--light': LIGHTS[level] } as React.CSSProperties}>
                  {state}
                </span>
              </button>
              {!closed.includes(id) && (
                <div>
                  {note}
                  {action && <Button onClick={action.onClick}>{action.label}</Button>}
                </div>
              )}
            </div>
          ))}
          <h2>{t('manage')}</h2>
          <div className={styles.manage}>
            <button type="button" onClick={launch('inetcpl.cpl')}><img src={InternetIcon} alt="" />{t('internet')}</button>
            <button type="button" onClick={launch('wuaucpl.cpl')}><img src={OnIcon} alt="" />{t('updates')}</button>
            <button type="button" onClick={launch('firewall.cpl')}><img src={SecurityIcon} alt="" />{t('firewallName')}</button>
          </div>
        </div>
      </div>
      {dialog === 'alerts' && <AlertsDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'antivirus' && <AntivirusDialog windowId={windowId} onClose={() => setDialog(null)} />}
    </div>
  );
};

/** « Paramètres d'alerte » : ce que signale la zone de notification. */
const AlertsDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const { settings, change } = useSecurityStore();
  const [draft, setDraft] = useState({ warnsFirewall: settings.warnsFirewall, warnsUpdates: settings.warnsUpdates, warnsVirus: settings.warnsVirus });
  return (
    <FormDialog windowId={windowId} title={t('alertsTitle')} onSubmit={() => change(draft)} onClose={onClose}>
      <p>{t('alertsNote')}</p>
      {(['warnsFirewall', 'warnsUpdates', 'warnsVirus'] as const).map((key) => (
        <Checkbox key={key} label={t(key)} checked={draft[key]} onChange={({ target }) => setDraft({ ...draft, [key]: target.checked })} />
      ))}
    </FormDialog>
  );
};

/** « Recommandation » : l'utilisateur peut dire qu'il a déjà un antivirus. */
const AntivirusDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'security' });
  const { settings, change } = useSecurityStore();
  const [hasOwnAntivirus, setHasOwn] = useState(settings.hasOwnAntivirus);
  return (
    <FormDialog windowId={windowId} title={t('recommendation')} onSubmit={() => change({ hasOwnAntivirus })} onClose={onClose}>
      <p>{t('recommendationNote')}</p>
      <Checkbox label={t('ownAntivirus')} checked={hasOwnAntivirus} onChange={({ target }) => setHasOwn(target.checked)} />
    </FormDialog>
  );
};
