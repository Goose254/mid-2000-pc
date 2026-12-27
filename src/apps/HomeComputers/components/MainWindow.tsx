import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './homeComputers.module.scss';

import type { MailLaunchArgs } from '@/apps/Mail/main';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { currentMachine, isGuest, MachineId, MACHINES, neighbours } from '@/common/network/machine';
import { useAppsStore } from '@/common/stores/appsStore';
import { FRIENDS } from '@/common/stores/contactsStore';
import { Button } from '@/components/atoms/Button/Button';
import { CASES } from '@/components/atoms/ComputerCase/cases';
import { ComputerCase } from '@/components/atoms/ComputerCase/ComputerCase';
import { Computer, useComputers } from '../computers';
import { useOpenComputer } from '../useOpenComputer';

/** Celui que l'on vient sans doute chercher : celui de quelqu'un qui attend, sinon l'autre ordinateur de la maison. */
const likely = (computers: Computer[]): MachineId =>
  (computers.find(({ id, state }) => isGuest(id) && state !== 'here' && state !== 'gone') ?? computers.find(({ state }) => state !== 'here') ?? computers[0]).id;

/** Ce que l'on peut faire de l'autre ordinateur du réseau sans changer d'onglet. */
const RemoteLinks: React.FC<{ computer: Computer }> = ({ computer: { id, name } }) => {
  const { t } = useTranslation('HomeComputers');
  const { launchApp } = useAppsStore.getState();
  if (id === currentMachine() || !neighbours().includes(id)) return null;
  return (
    <p className={styles.links}>
      {t('fromHere')}
      <button type="button" onClick={() => void openPath(`\\\\${name}`)}>{t('folders')}</button>
      {MACHINES[id].isProfessional && <button type="button" onClick={() => void launchApp('mstsc.exe')}>{t('remote')}</button>}
      <button type="button" onClick={() => void launchApp('winchat.exe')}>{t('chat')}</button>
    </p>
  );
};

/** Les tours de la maison, alignées ; celle que l'on choisit s'ouvre dans son onglet. */
export const HomeComputersMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('HomeComputers');
  const computers = useComputers();
  const { open, notice } = useOpenComputer(windowId);
  const [chosen, setChosen] = useState(() => likely(computers));
  const index = computers.findIndex(({ id }) => id === chosen);
  const computer = computers[index];
  const { state } = computer;
  const canOpen = state !== 'here' && state !== 'gone';

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + computers.length) % computers.length;
    setChosen(computers[next].id);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[next].focus();
  };

  return (
    <div className={styles.window}>
      <div className={styles.shelf} role="radiogroup" aria-label={t('choose')} onKeyDown={onKeyDown}>
        {computers.map((other) => (
          <button
            key={other.id}
            type="button"
            role="radio"
            aria-checked={other.id === chosen}
            tabIndex={other.id === chosen ? 0 : -1}
            className={styles.computer}
            data-state={other.state}
            onClick={() => setChosen(other.id)}
            onDoubleClick={() => other.state !== 'here' && other.state !== 'gone' && open(other)}
          >
            <ComputerCase model={CASES[other.id]} isLit={['here', 'open', 'on'].includes(other.state)} height={150} />
            <strong>{t(`name.${other.id}`)}</strong>
            <span className={styles.state}>{t(other.state === 'gone' ? `gone.${other.id}.state` : `state.${other.state}`)}</span>
          </button>
        ))}
      </div>
      <div className={styles.details}>
        <h2>
          {t(`name.${chosen}`)} <small>{computer.name}</small>
        </h2>
        <p>{t(state === 'gone' ? `gone.${chosen}.text` : `about.${chosen}`)}</p>
        <RemoteLinks computer={computer} />
        <div className={styles.action}>
          <span>{canOpen && t(state === 'open' ? 'alreadyOpen' : 'stays')}</span>
          {isGuest(chosen) && state === 'gone' && currentMachine() === 'bureau' ? (
            <Button onClick={() => void useAppsStore.getState().launchApp('msimn.exe', { to: FRIENDS[chosen] } satisfies MailLaunchArgs)}>{t(`gone.${chosen}.write`)}</Button>
          ) : (
            <Button disabled={!canOpen} onClick={() => open(computer)}>{t(state === 'open' ? 'show' : 'open')}</Button>
          )}
        </div>
      </div>
      {notice}
    </div>
  );
};
