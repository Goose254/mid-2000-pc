import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import AllowedIcon from '@/assets/icons/popups-allowed-32.png';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { siteOf } from '../popupBlocker';
import { POPUP_LEVELS, WebOptions } from '../webOptions';

interface PopupSettingsProps {
  windowId: string;
  options: WebOptions;
  onChange: (changes: Partial<WebOptions>) => void;
  onClose: () => void;
}

/** « Paramètres du bloqueur de fenêtres publicitaires intempestives » : tout s'applique aussitôt. */
export const PopupSettings: React.FC<PopupSettingsProps> = ({ windowId, options, onChange, onClose }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup.dialog' });
  const { t: tCommon } = useTranslation();
  const { popupSites } = options;
  const [address, setAddress] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const site = siteOf(address);

  const add = () => {
    if (!site) return;
    if (!popupSites.includes(site)) onChange({ popupSites: [...popupSites, site] });
    setAddress('');
    tried('bloqueur-pop-ups');
  };
  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={site ? add : onClose}>
      <DialogPage isDialog size={[429, 478]}>
        <PageGroup box={[10, 11, 408, 291]} label={t('exceptions')}>
          <At box={[24, 34, 32, 32]}>
            <img src={AllowedIcon} alt="" />
          </At>
          <At box={[66, 31, 338]}>{t('explain')}</At>
          <At box={[27, 83, 300]}>{t('address')}</At>
          <At box={[24, 99, 302, 23]}>
            <Input autoFocus aria-label={t('address')} value={address} onChange={(event) => setAddress(event.target.value)} />
          </At>
          <At box={[332, 99, 80, 23]}>
            <Button disabled={!site} onClick={add}>
              {t('add')}
            </Button>
          </At>
          <At box={[27, 136, 300]}>{t('sites')}</At>
          <At box={[24, 153, 302, 140]}>
            <DetailsList label={t('sites')} columns={[{}]} rows={popupSites.map((id) => ({ id, cells: [id] }))} selected={selected} onSelect={setSelected} />
          </At>
          <At box={[332, 153, 80, 23]}>
            <Button
              disabled={!selected}
              onClick={() => {
                onChange({ popupSites: popupSites.filter((id) => id !== selected) });
                setSelected(null);
              }}
            >
              {t('remove')}
            </Button>
          </At>
          <At box={[332, 182, 80, 23]}>
            <Button disabled={popupSites.length === 0} onClick={() => onChange({ popupSites: [] })}>
              {t('removeAll')}
            </Button>
          </At>
        </PageGroup>
        <PageGroup box={[10, 310, 408, 110]} label={t('notifications')}>
          <At box={[24, 330, 386, 16]}>
            <Checkbox label={t('sound')} checked={options.playsPopupSound} onChange={({ target }) => onChange({ playsPopupSound: target.checked })} />
          </At>
          <At box={[24, 349, 386, 16]}>
            <Checkbox label={t('bar')} checked={options.showsPopupBar} onChange={({ target }) => onChange({ showsPopupBar: target.checked })} />
          </At>
          <At box={[24, 372, 380]}>{t('level')}</At>
          <At box={[24, 390, 386, 21]}>
            <Select
              aria-label={t('level')}
              value={options.popupLevel}
              onChange={({ target }) => onChange({ popupLevel: target.value as WebOptions['popupLevel'] })}
            >
              {POPUP_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t(level)}
                </option>
              ))}
            </Select>
          </At>
        </PageGroup>
        <At box={[24, 431, 300]}>
          <PageLink onClick={() => openHelp('internet')}>{t('faq')}</PageLink>
        </At>
        <At box={[332, 427, 80, 23]}>
          <Button onClick={onClose}>{tCommon('dialog.close')}</Button>
        </At>
      </DialogPage>
    </Dialog>
  );
};
