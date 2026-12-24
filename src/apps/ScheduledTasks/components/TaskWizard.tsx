import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './scheduledTasks.module.scss';

import { useCurrentUser } from '@/common/stores/usersStore';
import { systemNow } from '@/common/utils/systemClock';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import WizardImage from '@/assets/panels/mstask-wizard.png';
import { folderOf, listPrograms, nameOf, quotePath, taskIcon } from '../programs';
import { checkTrigger, describeTrigger, newTrigger, Trigger, TriggerKind } from '../schedule';
import { addTask, DEFAULT_OPTIONS, findAccount, isSameName, isValidTaskName, ScheduledTask, tasks } from '../taskStore';
import { DateField, NumberField, TimeField } from './fields';
import { DayList, MonthList, NthDay } from './triggerFields';

type Step = 'welcome' | 'program' | 'name' | 'when' | 'account' | 'finish';
const STEPS: Step[] = ['welcome', 'program', 'name', 'when', 'account', 'finish'];
const KINDS = ['daily', 'weekly', 'monthly', 'once', 'startup', 'logon'] as const;
/** Le contenu des pages commence à droite de l'image. */
const X = 135;
const WEEK = [1, 2, 3, 4, 5];

interface TaskWizardProps {
  windowId: string;
  computer: string;
  onClose: () => void;
  /** Tâche créée ; ses propriétés s'ouvrent si on l'a demandé. */
  onCreated: (task: ScheduledTask, opensProperties: boolean) => void;
}

/** « Assistant Tâche planifiée ». */
export const TaskWizard: React.FC<TaskWizardProps> = ({ windowId, computer, onClose, onCreated }) => {
  const { t, i18n } = useTranslation('ScheduledTasks');
  const { t: tCommon } = useTranslation();
  const user = useCurrentUser();
  const programs = useMemo(listPrograms, []);
  const [step, setStep] = useState<Step>('welcome');
  const [program, setProgram] = useState<string | null>(null);
  const [path, setPath] = useState('');
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [account, setAccount] = useState(`${computer}\\${user?.name ?? ''}`);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [opensProperties, setOpensProperties] = useState(false);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReplacing, setIsReplacing] = useState(false);
  /** Créée sans compte valable : Windows le dit avant de fermer. */
  const [unsure, setUnsure] = useState<ScheduledTask | null>(null);

  const isEvent = trigger?.kind === 'startup' || trigger?.kind === 'logon';
  const change = (changes: Partial<Trigger>) => trigger && setTrigger({ ...trigger, ...changes });
  const move = (direction: 1 | -1) => {
    const steps = STEPS.filter((candidate) => candidate !== 'when' || !isEvent);
    setStep(steps[steps.indexOf(step) + direction]);
  };
  const pick = (chosen: string, title: string) => {
    setPath(chosen);
    setName(title);
  };
  const finish = () => {
    if (!trigger) return;
    const owner = findAccount(account);
    const isKnown = owner !== undefined && (owner.password ?? '') === password;
    const task = addTask({
      name: name.trim(),
      command: quotePath(path),
      directory: folderOf(path),
      comments: '',
      accountId: owner?.id ?? '',
      hasPassword: isKnown,
      creator: user?.name ?? '',
      isEnabled: true,
      triggers: [trigger],
      options: DEFAULT_OPTIONS,
    });
    if (isKnown) onCreated(task, opensProperties);
    else setUnsure(task);
  };
  const next = () => {
    if (!canGoOn) return;
    if (step === 'name') {
      if (!isValidTaskName(name)) return setError('badName');
      if (tasks().some((task) => isSameName(task.name, name.trim()))) return setIsReplacing(true);
    }
    if (step === 'when' && trigger) {
      const problem = checkTrigger(trigger);
      if (problem) return setError(`trigger.${problem}`);
    }
    if (step === 'account' && password !== confirmation) return setError('mismatch');
    if (step === 'finish') return finish();
    move(1);
  };
  const canGoOn = { welcome: true, program: path !== '', name: name.trim() !== '' && trigger !== null, when: true, account: account.trim() !== '', finish: true }[step];

  const startTime = (y: number, fieldY: number) => (
    <>
      <At box={[X, y, 110]}>{t('wizard.startTime')}</At>
      <At box={[X, fieldY, 96, 20]}>{trigger && <TimeField label={t('wizard.startTime')} value={trigger.time} onChange={(time) => change({ time })} />}</At>
    </>
  );
  const startDate = (y: number, fieldY: number) => (
    <>
      <At box={[X, y, 110]}>{t('wizard.startDate')}</At>
      <At box={[X, fieldY, 96, 20]}>{trigger && <DateField label={t('wizard.startDate')} value={trigger.start} onChange={(start) => change({ start })} />}</At>
    </>
  );

  const whenPage = (draft: Trigger) => {
    const isWeekdays = draft.kind === 'weekly' && draft.weekdays === WEEK;
    if (draft.kind === 'daily' || isWeekdays) {
      const isEvery = draft.kind === 'daily' && draft.every !== 1;
      return (
        <>
          {startTime(32, 49)}
          <At box={[X, 81, 194]}>{t('wizard.perform')}</At>
          <At box={[X, 102, 120, 15]}>
            <Radio name="daily" label={t('wizard.everyDay')} checked={draft.kind === 'daily' && !isEvery} onChange={() => change({ kind: 'daily', every: 1 })} />
          </At>
          <At box={[X, 122, 200, 15]}>
            <Radio name="daily" label={t('wizard.weekdays')} checked={isWeekdays} onChange={() => change({ kind: 'weekly', every: 1, weekdays: WEEK })} />
          </At>
          <At box={[X, 141, 66, 15]}>
            <Radio name="daily" label={t('wizard.every')} checked={isEvery} onChange={() => change({ kind: 'daily', every: 2 })} />
          </At>
          <At box={[204, 138, 50, 21]}>
            <NumberField label={t('wizard.every')} disabled={!isEvery} value={isEvery ? draft.every : 2} max={999} onChange={(every) => change({ every })} />
          </At>
          <At box={[262, 143, 60]}>{t('wizard.days')}</At>
          {startDate(172, 188)}
        </>
      );
    }
    if (draft.kind === 'weekly') {
      return (
        <>
          {startTime(32, 49)}
          <At box={[X, 84, 56]}>{t('wizard.everyWeeks')}</At>
          <At box={[192, 81, 46, 20]}><NumberField label={t('wizard.everyWeeks')} value={draft.every} max={99} onChange={(every) => change({ every })} /></At>
          <At box={[244, 84, 60]}>{t('wizard.weeks')}</At>
          <At box={[X, 114, 250]}>{t('wizard.pickDays')}</At>
          <DayList days={draft.weekdays} columns={[X, 234]} top={135} step={21} perColumn={3} onChange={(weekdays) => change({ weekdays })} />
        </>
      );
    }
    if (draft.kind === 'monthly') {
      return (
        <>
          {startTime(32, 49)}
          <NthDay trigger={draft} onChange={change} rows={[81, 106]} x={[X, 186, 286]} widths={[90, 92]} />
          <At box={[X, 138, 150]}>{t('wizard.ofMonths')}</At>
          <MonthList months={draft.months} isShort columns={[X, 201, 267, 330]} top={161} step={22} perColumn={3} onChange={(months) => change({ months })} />
        </>
      );
    }
    return (
      <>
        {startTime(37, 54)}
        {startDate(94, 110)}
      </>
    );
  };

  const page = () => {
    switch (step) {
      case 'welcome':
        return (
          <>
            <At box={[X, 0, 242]}>{t('wizard.intro')}</At>
            <At box={[X, 37, 261]}>{t('wizard.introProgram')}</At>
            <At box={[X, 88, 242]}>{t('wizard.introNext')}</At>
          </>
        );
      case 'program':
        return (
          <>
            <At box={[X, 0, 270]}>{t('wizard.pickProgram')}</At>
            <At box={[X, 13, 270]}>{t('wizard.moreProgram')}</At>
            <At box={[X, 41, 278, 132]}>
              <DetailsList
                label={t('wizard.pickProgram')}
                columns={[{ label: t('wizard.application'), width: 160 }, { label: t('wizard.version') }]}
                rows={programs.map(({ id, icon, name: title, version }) => ({ id, icon, cells: [title, version] }))}
                selected={program}
                onSelect={(id) => {
                  setProgram(id);
                  const chosen = programs.find((candidate) => candidate.id === id);
                  if (chosen) pick(chosen.path, chosen.name);
                }}
                onOpen={() => move(1)}
              />
            </At>
            <At box={[338, 185, 75, 23]}><Button type="button" onClick={() => setIsBrowsing(true)}>{t('browse')}</Button></At>
          </>
        );
      case 'name':
        return (
          <>
            <At box={[X, 0, 265]}>{t('wizard.name')}</At>
            <At box={[X, 34, 258, 20]}><Input aria-label={t('wizard.name')} autoFocus value={name} maxLength={200} onChange={({ target }) => setName(target.value)} /></At>
            <At box={[X, 68, 150]}>{t('wizard.perform')}</At>
            {KINDS.map((kind, index) => (
              <At key={kind} box={[X, 89 + Math.round(index * 19.6), 230, 15]}>
                <Radio
                  name="kind"
                  label={t(`kind.${kind}`)}
                  checked={trigger?.kind === kind || (kind === 'daily' && trigger?.weekdays === WEEK)}
                  onChange={() => setTrigger({ ...newTrigger(kind satisfies TriggerKind, systemNow()), weekdays: [] })}
                />
              </At>
            ))}
          </>
        );
      case 'when':
        return (
          <>
            <At box={[X, 0, 260]}>{t('wizard.pickTime')}</At>
            {trigger && whenPage(trigger)}
          </>
        );
      case 'account':
        return (
          <>
            <At box={[X, 0, 262]}>{t('wizard.account')}</At>
            <At box={[X, 60, 134]}>{t('wizard.userName')}</At>
            <At box={[268, 57, 124, 20]}><Input aria-label={t('wizard.userName')} value={account} onChange={({ target }) => setAccount(target.value)} /></At>
            <At box={[X, 91, 134]}>{t('wizard.password')}</At>
            <At box={[268, 88, 124, 20]}>
              <Input type="password" autoComplete="off" autoFocus aria-label={t('wizard.password')} value={password} onChange={({ target }) => setPassword(target.value)} />
            </At>
            <At box={[X, 122, 134]}>{t('wizard.confirm')}</At>
            <At box={[268, 119, 124, 20]}>
              <Input type="password" autoComplete="off" aria-label={t('wizard.confirm')} value={confirmation} onChange={({ target }) => setConfirmation(target.value)} />
            </At>
            <At box={[X, 160, 262]}>{t('wizard.noPassword')}</At>
          </>
        );
      default:
        return (
          <>
            <At box={[X, 0, 261]}>{t('wizard.done')}</At>
            <At box={[X, 16, 32, 32]}><img src={taskIcon(path).medium} alt="" width={32} height={32} /></At>
            <At box={[175, 24, 221]}>{name}</At>
            <At box={[X, 55, 220]}>{t('wizard.willRun')}</At>
            <At box={[X, 73, 260]}>{trigger && describeTrigger(trigger, i18n.language, t)}</At>
            <At box={[X, 133, 264, 31]}>
              <Checkbox label={t('wizard.openProperties')} checked={opensProperties} onChange={({ target }) => setOpensProperties(target.checked)} />
            </At>
            <At box={[X, 176, 262]}>{t('wizard.clickFinish')}</At>
          </>
        );
    }
  };

  const title = t('wizard.title');
  const ok = tCommon('dialog.ok');
  return (
    <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={next}>
      <div data-page="" className={styles.wizard}>
        <DialogPage key={step} size={[414, 226]}>
          <At box={[0, 0, 118, 226]}><img src={WizardImage} alt="" /></At>
          {page()}
        </DialogPage>
        <div className={styles.wizardButtons}>
          <Button disabled={step === 'welcome'} onClick={() => move(-1)}>{tCommon('wizard.back')}</Button>
          <Button data-autofocus="" disabled={!canGoOn} onClick={next}>{tCommon(step === 'finish' ? 'wizard.finish' : 'wizard.next')}</Button>
          <Button onClick={onClose}>{tCommon('dialog.cancel')}</Button>
        </div>
      </div>
      {isBrowsing && (
        <FileDialog
          windowId={windowId}
          mode="open"
          isBrowse
          initialDirectory="C:\\WINDOWS\\system32"
          filters={[{ label: t('filter.programs'), extensions: ['exe', 'pif', 'com', 'bat', 'cmd'] }, { label: t('filter.all') }]}
          onClose={() => setIsBrowsing(false)}
          onSelect={(chosen) => {
            setIsBrowsing(false);
            setProgram(null);
            pick(chosen, nameOf(chosen));
            move(1);
          }}
        />
      )}
      {error && <MessageBox windowId={windowId} title={title} icon="error" message={t(`error.${error}`)} confirmLabel={ok} onConfirm={() => setError(null)} />}
      {isReplacing && (
        <MessageBox
          windowId={windowId}
          title={title}
          icon="warning"
          message={t('replace', { name: name.trim() })}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => {
            setIsReplacing(false);
            move(1);
          }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setIsReplacing(false)}
        />
      )}
      {unsure && (
        <MessageBox windowId={windowId} title={title} icon="warning" message={t('error.unsure')} confirmLabel={ok} onConfirm={() => onCreated(unsure, opensProperties)} />
      )}
    </Dialog>
  );
};
