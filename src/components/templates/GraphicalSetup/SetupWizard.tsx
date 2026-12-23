import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './GraphicalSetup.module.scss';

import { TIME_ZONES, useTimeZoneStore, zonePrefix } from '@/apps/DateTime/timeZones';
import { setAdministratorPassword } from '@/common/boot/install';
import { GROUP_LENGTH, GROUPS, isComputerName, spreadKey, suggestedName } from './setupAnswers';
import { useComputerStore } from '@/common/stores/computerStore';
import { setSystemTime, systemDate } from '@/common/utils/systemClock';
import Account from '@/assets/setup/account.png';
import Computer from '@/assets/setup/computer.png';
import Globe from '@/assets/setup/globe.png';
import Name from '@/assets/setup/name.png';
import Owner from '@/assets/setup/owner.png';
import ProductKey from '@/assets/setup/product-key.png';

const two = (value: number): string => String(value).padStart(2, '0');

type PageId = 'region' | 'name' | 'key' | 'computer' | 'date' | 'network';
const PAGES: Record<'general' | 'network', PageId[]> = { general: ['region', 'name', 'key', 'computer', 'date'], network: ['network'] };
const ICONS: Record<PageId, string> = { region: Globe, name: Owner, key: Owner, computer: Name, date: Computer, network: Computer };

interface SetupWizardProps {
  part: 'general' | 'network';
  onDone: () => void;
}

/** Les questions de l'installation graphique, dans une fenêtre au style classique. */
export const SetupWizard: React.FC<SetupWizardProps> = ({ part, onDone }) => {
  const { t, i18n } = useTranslation('GraphicalSetup');
  const { t: tZones } = useTranslation('DateTime', { keyPrefix: 'zones' });
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [owner, setOwner] = useState('');
  const [organization, setOrganization] = useState('');
  const [key, setKey] = useState<string[]>(() => Array.from({ length: GROUPS }, () => ''));
  const [computer, setComputer] = useState('');
  const [passwords, setPasswords] = useState(['', '']);
  const [clock, setClock] = useState(() => {
    const now = systemDate();
    return { date: `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`, time: `${two(now.getHours())}:${two(now.getMinutes())}`, isTouched: false };
  });
  const [zone, setZone] = useState(() => useTimeZoneStore.getState().settings.zone);
  const [workgroup, setWorkgroup] = useState('MSHOME');
  const keyRefs = useRef<(HTMLInputElement | null)[]>([]);

  const pages = PAGES[part];
  const page = pages[index];

  /** Contrôle la page, puis applique ce qu'elle a demandé ; rend la clé d'une erreur. */
  const leave = (): string | null => {
    const { change } = useComputerStore.getState();
    if (page === 'name') {
      if (owner.trim() === '') return 'name';
      change({ owner: owner.trim(), organization: organization.trim() });
      if (computer === '') setComputer(suggestedName(owner));
    } else if (page === 'key' && key.some((group) => group.length < GROUP_LENGTH)) return 'key';
    else if (page === 'computer') {
      if (!isComputerName(computer)) return 'computer';
      if (passwords[0] !== passwords[1]) return 'password';
      change({ name: computer.toUpperCase() });
      setAdministratorPassword(passwords[0]);
    } else if (page === 'date') {
      const time = new Date(`${clock.date}T${clock.time}`).getTime();
      if (Number.isNaN(time)) return 'date';
      useTimeZoneStore.getState().change({ zone });
      if (clock.isTouched) setSystemTime(time);
    } else if (page === 'network' && workgroup.trim() !== '') change({ workgroup: workgroup.trim().toUpperCase() });
    return null;
  };

  const goOn = () => {
    const failure = leave();
    if (failure) setError(failure);
    else if (index + 1 < pages.length) setIndex(index + 1);
    else onDone();
  };

  const changeKey = (position: number, typed: string) => {
    const next = spreadKey(key, position, typed);
    setKey(next);
    const filled = next[position].length === GROUP_LENGTH;
    if (filled) keyRefs.current[Math.min(GROUPS - 1, Math.max(position + 1, next.findIndex((group) => group.length < GROUP_LENGTH)))]?.focus();
  };

  const content: Record<PageId, () => React.ReactNode> = {
    region: () => (
      <>
        <p>{t('page.region.text')}</p>
        <label className={styles.field}>
          <span>{t('page.region.language')}</span>
          <select value={i18n.language.startsWith('fr') ? 'fr' : 'en'} onChange={({ target }) => void i18n.changeLanguage(target.value)}>
            <option value="fr">Français (France)</option>
            <option value="en">English (United States)</option>
          </select>
        </label>
        <p>{t('page.region.languages')}</p>
      </>
    ),
    name: () => (
      <>
        <p>{t('page.name.text')}</p>
        <label className={styles.field}>
          <span>{t('page.name.name')}</span>
          <input autoFocus maxLength={40} value={owner} onChange={({ target }) => setOwner(target.value)} />
        </label>
        <label className={styles.field}>
          <span>{t('page.name.organization')}</span>
          <input maxLength={40} value={organization} onChange={({ target }) => setOrganization(target.value)} />
        </label>
      </>
    ),
    key: () => (
      <>
        <div className={styles.sticker}>
          <img src={ProductKey} alt="" />
          <div>
            <p>{t('page.key.text')}</p>
            <p>{t('page.key.note')}</p>
          </div>
        </div>
        <div role="group" aria-label={t('page.key.key')}>
          <span>{t('page.key.key')}</span>
          <div className={styles.key}>
            {key.map((group, position) => (
              <input
                key={position}
                ref={(input) => {
                  keyRefs.current[position] = input;
                }}
                autoFocus={position === 0}
                aria-label={t('page.key.part', { index: position + 1 })}
                autoComplete="off"
                spellCheck={false}
                value={group}
                onChange={({ target }) => changeKey(position, target.value)}
              />
            ))}
          </div>
        </div>
      </>
    ),
    computer: () => (
      <>
        <p>{t('page.computer.text')}</p>
        <label className={styles.field}>
          <span>{t('page.computer.name')}</span>
          <input autoFocus maxLength={15} value={computer} onChange={({ target }) => setComputer(target.value.toUpperCase())} />
        </label>
        <p>{t('page.computer.account')}</p>
        {(['password', 'confirm'] as const).map((field, position) => (
          <label key={field} className={styles.field}>
            <span>{t(`page.computer.${field}`)}</span>
            <input type="password" autoComplete="off" value={passwords[position]} onChange={({ target }) => setPasswords(passwords.map((value, place) => (place === position ? target.value : value)))} />
          </label>
        ))}
      </>
    ),
    date: () => (
      <>
        <fieldset>
          <legend>{t('page.date.date')}</legend>
          <input type="date" aria-label={t('page.date.date')} min="1980-01-01" max="2099-12-31" value={clock.date} onChange={({ target }) => setClock({ ...clock, date: target.value, isTouched: true })} />
          <input type="time" aria-label={t('page.date.time')} value={clock.time} onChange={({ target }) => setClock({ ...clock, time: target.value, isTouched: true })} />
        </fieldset>
        <fieldset>
          <legend>{t('page.date.zone')}</legend>
          <select aria-label={t('page.date.zone')} value={zone} onChange={({ target }) => setZone(target.value)}>
            {TIME_ZONES.map(({ id, key: city }) => (
              <option key={id} value={id}>{`${zonePrefix(id, 2005)} ${tZones(city)}`}</option>
            ))}
          </select>
        </fieldset>
      </>
    ),
    network: () => (
      <>
        <p>{t('page.network.text')}</p>
        <label className={styles.radio}>
          <input type="radio" checked readOnly />
          <strong>{t('page.network.typical')}</strong>
        </label>
        <p className={styles.indented}>{t('page.network.typicalText')}</p>
        <p>{t('page.network.workgroupText')}</p>
        <label className={styles.field}>
          <span>{t('page.network.workgroup')}</span>
          <input maxLength={15} value={workgroup} onChange={({ target }) => setWorkgroup(target.value)} />
        </label>
      </>
    ),
  };

  return (
    <div className={styles.veil}>
      <form
        className={styles.window}
        role="dialog"
        aria-label={t(`page.${page}.title`)}
        onSubmit={(event) => {
          event.preventDefault();
          goOn();
        }}
      >
        <div className={styles.caption}>{t('title')}</div>
        <header>
          <div>
            <strong>{t(`page.${page}.title`)}</strong>
            <span>{t(`page.${page}.subtitle`)}</span>
          </div>
          <img src={Computer} alt="" />
        </header>
        <div key={page} className={styles.content}>
          <img src={ICONS[page] === Computer ? Account : ICONS[page]} alt="" />
          <div>{content[page]()}</div>
        </div>
        <footer>
          <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>{t('back')}</button>
          <button key={page} type="submit">{t('next')}</button>
        </footer>
      </form>
      {error && (
        <div className={styles.veil}>
          <div className={`${styles.window} ${styles.message}`} role="alertdialog" aria-label={t('title')}>
            <div className={styles.caption}>{t('title')}</div>
            <p>{t(`error.${error}`)}</p>
            <footer>
              <button type="button" autoFocus onClick={() => setError(null)}>{t('ok')}</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
