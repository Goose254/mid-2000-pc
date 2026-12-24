import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useFsStore } from '@/common/fs';
import { useUsersStore } from '@/common/stores/usersStore';
import { systemNow } from '@/common/utils/systemClock';
import { findAppByCommand } from '@/apps/registry';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import styles from './scheduledTasks.module.scss';
import { folderOf, programPath, quotePath, taskIcon } from '../programs';
import { checkTrigger, describeTrigger, EVENT_KINDS, newTrigger, Trigger, TRIGGER_KINDS, TriggerKind } from '../schedule';
import { findAccount, ScheduledTask, TaskOptions, updateTask } from '../taskStore';
import { AdvancedDialog } from './AdvancedDialog';
import { DateField, NumberField, TimeField } from './fields';
import { PasswordDialog } from './PasswordDialog';
import { DayList, MonthList, NthDay } from './triggerFields';

type Child = 'browse' | 'password' | 'advanced' | 'months';

/** Boîte « Choix des mois ». */
const MonthsDialog: React.FC<{ windowId: string; months: number[]; onSubmit: (months: number[]) => void; onClose: () => void }> = ({ windowId, months, onSubmit, onClose }) => {
  const { t } = useTranslation('ScheduledTasks');
  const [draft, setDraft] = useState(months);
  return (
    <PageDialog windowId={windowId} title={t('months.title')} size={[408, 250]} ok={[86, 214]} cancel={[194, 214]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <At box={[10, 13, 393]}>{t('months.note')}</At>
      <MonthList months={draft} columns={[32, 224]} top={42} step={27.6} perColumn={6} onChange={setDraft} />
    </PageDialog>
  );
};

interface PropertiesDialogProps {
  windowId: string;
  computer: string;
  task: ScheduledTask;
  onClose: () => void;
}

/** Propriétés d'une tâche : le programme, les horaires et les conditions. */
export const PropertiesDialog: React.FC<PropertiesDialogProps> = ({ windowId, computer, task, onClose }) => {
  const { t, i18n } = useTranslation('ScheduledTasks');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const owner = useUsersStore((state) => state.users.find(({ id }) => id === task.accountId));
  const [draft, setDraft] = useState(task);
  const [account, setAccount] = useState(owner ? `${computer}\\${owner.name}` : '');
  const [hasChanges, setHasChanges] = useState(false);
  const [current, setCurrent] = useState(0);
  const [showsAll, setShowsAll] = useState(task.triggers.length > 1);
  const [child, setChild] = useState<Child | null>(null);
  const [error, setError] = useState<{ key: string; name?: string } | null>(null);
  const close = () => setChild(null);

  const change = (changes: Partial<ScheduledTask>) => {
    setDraft({ ...draft, ...changes });
    setHasChanges(true);
  };
  const setOption = (changes: Partial<TaskOptions>) => change({ options: { ...draft.options, ...changes } });
  const { triggers, options } = draft;
  const trigger: Trigger | undefined = triggers[current];
  const setTrigger = (changes: Partial<Trigger>) => change({ triggers: triggers.map((other, index) => (index === current ? { ...other, ...changes } : other)) });
  const isEvent = trigger !== undefined && EVENT_KINDS.includes(trigger.kind);

  const apply = () => {
    const program = programPath(draft.command);
    if (program && !useFsStore.getState().exists(program) && !findAppByCommand(draft.command)) {
      setError({ key: 'noFile', name: program });
      return false;
    }
    const problem = triggers.map(checkTrigger).find((found) => found !== null);
    if (problem) {
      setError({ key: `trigger.${problem}` });
      return false;
    }
    if (options.stopAfter === 0) {
      setError({ key: 'stopAfter' });
      return false;
    }
    const user = findAccount(account);
    if (!user) {
      setError({ key: account.trim() ? 'account' : 'noAccount' });
      return false;
    }
    // Changer de compte demande son mot de passe.
    if (user.password && !draft.hasPassword) {
      setChild('password');
      return false;
    }
    updateTask(task.id, { ...draft, accountId: user.id, hasPassword: draft.hasPassword || !user.password });
    setHasChanges(false);
    return true;
  };

  const header = (
    <>
      <At box={[10, 11, 32, 32]}><img src={taskIcon(draft.command).medium} alt="" width={32} height={32} /></At>
      <At box={[10, 55, 358, 2]}><hr className={styles.line} /></At>
    </>
  );

  const taskPage = (
    <DialogPage size={[380, 388]}>
      {header}
      <At box={[56, 20, 310]}>{`C:\\WINDOWS\\Tasks\\${task.name}.job`}</At>
      <At box={[10, 73, 90]}>{t('properties.run')}</At>
      <At box={[104, 69, 267, 22]}><Input aria-label={t('properties.run')} value={draft.command} onChange={({ target }) => change({ command: target.value })} /></At>
      <At box={[290, 98, 80, 23]}><Button onClick={() => setChild('browse')}>{t('browse')}</Button></At>
      <At box={[10, 137, 92]}>{t('properties.directory')}</At>
      <At box={[104, 133, 267, 22]}><Input aria-label={t('properties.directory')} value={draft.directory} onChange={({ target }) => change({ directory: target.value })} /></At>
      <At box={[10, 166, 90]}>{t('properties.comments')}</At>
      <At box={[104, 162, 267, 52]}><textarea className={styles.comments} aria-label={t('properties.comments')} value={draft.comments} onChange={({ target }) => change({ comments: target.value })} /></At>
      <At box={[10, 226, 358, 2]}><hr className={styles.line} /></At>
      <At box={[10, 240, 84]}>{t('properties.runAs')}</At>
      <At box={[104, 239, 128, 22]}>
        <Input
          aria-label={t('properties.runAs')}
          value={account}
          onChange={({ target }) => {
            setAccount(target.value);
            change({ hasPassword: false });
          }}
        />
      </At>
      <At box={[240, 239, 129, 23]}><Button onClick={() => setChild('password')}>{t('properties.setPassword')}</Button></At>
      <At box={[10, 330, 360, 16]}><Checkbox label={t('properties.enabled')} checked={draft.isEnabled} onChange={({ target }) => change({ isEnabled: target.checked })} /></At>
    </DialogPage>
  );

  const details = (shown: Trigger) => {
    const box = { daily: 63, weekly: 136, monthly: 132, once: 67, idle: 63, startup: 0, logon: 0 }[shown.kind];
    if (box === 0) return null;
    return (
      <PageGroup box={[10, 145, 358, box]} label={t(`group.${shown.kind}`)}>
        {shown.kind === 'daily' && (
          <>
            <At box={[26, 172, 52]}>{t('properties.everyDays')}</At>
            <At box={[80, 168, 66, 21]}><NumberField label={t('properties.everyDays')} value={shown.every} max={999} onChange={(every) => setTrigger({ every })} /></At>
            <At box={[156, 172, 60]}>{t('wizard.days')}</At>
          </>
        )}
        {shown.kind === 'weekly' && (
          <>
            <At box={[18, 172, 54]}>{t('wizard.everyWeeks')}</At>
            <At box={[74, 168, 52, 21]}><NumberField label={t('wizard.everyWeeks')} value={shown.every} max={99} onChange={(every) => setTrigger({ every })} /></At>
            <At box={[132, 172, 84]}>{t('properties.weeksOn')}</At>
            <DayList days={shown.weekdays} columns={[218, 290]} top={172} step={19.5} perColumn={5} onChange={(weekdays) => setTrigger({ weekdays })} />
          </>
        )}
        {shown.kind === 'monthly' && (
          <>
            <NthDay trigger={shown} onChange={setTrigger} rows={[168, 199]} x={[20, 70, 156]} widths={[80, 100]} suffixX={264} />
            <At box={[20, 239, 100, 23]}><Button onClick={() => setChild('months')}>{t('properties.months')}</Button></At>
          </>
        )}
        {shown.kind === 'once' && (
          <>
            <At box={[28, 173, 90]}>{t('properties.runOn')}</At>
            <At box={[148, 169, 195, 22]}><DateField isLong label={t('properties.runOn')} value={shown.start} onChange={(start) => setTrigger({ start })} /></At>
          </>
        )}
        {shown.kind === 'idle' && (
          <>
            <At box={[26, 172, 194]}>{t('properties.idleFor')}</At>
            <At box={[220, 168, 50, 21]}><NumberField label={t('properties.idleFor')} value={shown.idleMinutes} max={999} onChange={(idleMinutes) => setTrigger({ idleMinutes })} /></At>
            <At box={[278, 172, 60]}>{t('properties.minutes')}</At>
          </>
        )}
      </PageGroup>
    );
  };

  const describe = (shown: Trigger) => describeTrigger(shown, i18n.language, t);
  const schedulePage = (
    <DialogPage size={[380, 388]}>
      {showsAll ? (
        <>
          <At box={[10, 15, 358]}>
            <Select aria-label={t('properties.schedules')} value={current} disabled={triggers.length === 0} onChange={({ target }) => setCurrent(Number(target.value))}>
              {triggers.map((other, index) => (
                <option key={index} value={index}>{`${index + 1}. ${describe(other)}`}</option>
              ))}
              {triggers.length === 0 && <option value={0}>{t('notScheduled')}</option>}
            </Select>
          </At>
          <At box={[210, 42, 75, 23]}>
            <Button
              onClick={() => {
                change({ triggers: [...triggers, { ...newTrigger('daily', systemNow()), time: 9 * 60 }] });
                setCurrent(triggers.length);
              }}
            >
              {t('properties.new')}
            </Button>
          </At>
          <At box={[292, 42, 75, 23]}>
            <Button
              disabled={!trigger}
              onClick={() => {
                change({ triggers: triggers.filter((_, index) => index !== current) });
                setCurrent(Math.max(0, current - 1));
              }}
            >
              {t('properties.delete')}
            </Button>
          </At>
        </>
      ) : (
        <>
          <At box={[10, 11, 32, 32]}><img src={taskIcon(draft.command).medium} alt="" width={32} height={32} /></At>
          <At box={[56, 18, 308]}>{trigger ? describe(trigger) : t('notScheduled')}</At>
        </>
      )}
      <At box={[10, 80, 358, 2]}><hr className={styles.line} /></At>
      <At box={[10, 94, 120]}>{t('properties.schedule')}</At>
      <At box={[10, 112, 174]}>
        <Select
          aria-label={t('properties.schedule')}
          disabled={!trigger && showsAll}
          value={trigger?.kind ?? ''}
          onChange={({ target }) => {
            const kind = target.value as TriggerKind;
            if (trigger) setTrigger({ kind });
            else change({ triggers: [newTrigger(kind, systemNow())] });
          }}
        >
          {!trigger && <option value="" />}
          {TRIGGER_KINDS.map((kind) => (
            <option key={kind} value={kind}>{t(`schedule.${kind}`)}</option>
          ))}
        </Select>
      </At>
      <At box={[192, 94, 100]}>{t('wizard.startTime')}</At>
      <At box={[192, 112, 102, 21]}><TimeField label={t('wizard.startTime')} disabled={!trigger || isEvent} value={trigger?.time ?? 0} onChange={(time) => setTrigger({ time })} /></At>
      <At box={[303, 110, 66, 23]}><Button disabled={!trigger || isEvent} onClick={() => setChild('advanced')}>{t('properties.advanced')}</Button></At>
      {trigger && details(trigger)}
      <At box={[10, 330, 344, 16]}>
        <Checkbox label={t('properties.showAll')} checked={showsAll} disabled={triggers.length > 1} onChange={({ target }) => setShowsAll(target.checked)} />
      </At>
    </DialogPage>
  );

  const option = (key: 'deleteWhenDone' | 'needsIdle' | 'stopsOnActivity' | 'notOnBatteries' | 'stopsOnBatteries' | 'wakes') => (
    <Checkbox label={t(`options.${key}`)} checked={options[key]} onChange={({ target }) => setOption({ [key]: target.checked })} />
  );
  const stopAfter = options.stopAfter ?? 72 * 60;
  const hours = Math.floor(stopAfter / 60);
  const settingsPage = (
    <DialogPage size={[380, 388]}>
      <PageGroup box={[12, 10, 357, 96]} label={t('options.completed')}>
        <At box={[24, 28, 340, 16]}>{option('deleteWhenDone')}</At>
        <At box={[24, 54, 330, 16]}>
          <Checkbox label={t('options.stopAfter')} checked={options.stopAfter !== null} onChange={({ target }) => setOption({ stopAfter: target.checked ? 72 * 60 : null })} />
        </At>
        <At box={[40, 73, 56, 21]}><NumberField label={t('options.hours')} min={0} max={999} disabled={options.stopAfter === null} value={hours} onChange={(value) => setOption({ stopAfter: value * 60 + (stopAfter % 60) })} /></At>
        <At box={[100, 77, 52]}>{t('options.hours')}</At>
        <At box={[156, 73, 56, 21]}><NumberField label={t('options.minutes')} min={0} max={59} disabled={options.stopAfter === null} value={stopAfter % 60} onChange={(value) => setOption({ stopAfter: hours * 60 + value })} /></At>
        <At box={[216, 77, 70]}>{t('options.minutes')}</At>
      </PageGroup>
      <PageGroup box={[12, 117, 357, 151]} label={t('options.idle')}>
        <At box={[24, 135, 340, 16]}>{option('needsIdle')}</At>
        <At box={[46, 157, 56, 21]}><NumberField label={t('options.needsIdle')} max={999} disabled={!options.needsIdle} value={options.idleMinutes} onChange={(idleMinutes) => setOption({ idleMinutes })} /></At>
        <At box={[108, 161, 140]}>{t('options.idleMinutes')}</At>
        <At box={[46, 187, 315]}>{t('options.retry')}</At>
        <At box={[46, 217, 56, 21]}><NumberField label={t('options.retry')} min={0} max={999} disabled={!options.needsIdle} value={options.idleRetry} onChange={(idleRetry) => setOption({ idleRetry })} /></At>
        <At box={[108, 221, 60]}>{t('options.retryMinutes')}</At>
        <At box={[24, 245, 340, 16]}>{option('stopsOnActivity')}</At>
      </PageGroup>
      <PageGroup box={[12, 280, 357, 101]} label={t('options.power')}>
        <At box={[24, 299, 340, 16]}>{option('notOnBatteries')}</At>
        <At box={[24, 325, 340, 16]}>{option('stopsOnBatteries')}</At>
        <At box={[24, 351, 340, 16]}>{option('wakes')}</At>
      </PageGroup>
    </DialogPage>
  );

  return (
    <>
      <SheetDialog
        windowId={windowId}
        title={task.name}
        width={394}
        panelHeight={390}
        tabs={[
          { label: t('properties.task'), content: taskPage },
          { label: t('properties.scheduleTab'), content: schedulePage },
          { label: t('properties.settings'), content: settingsPage },
        ]}
        hasChanges={hasChanges}
        onApply={apply}
        onClose={onClose}
      />
      {child === 'browse' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          isBrowse
          initialDirectory="C:\\WINDOWS\\system32"
          filters={[{ label: t('filter.programs'), extensions: ['exe', 'pif', 'com', 'bat', 'cmd'] }, { label: t('filter.all') }]}
          onClose={close}
          onSelect={(path) => {
            change({ command: quotePath(path), directory: folderOf(path) });
            close();
          }}
        />
      )}
      {child === 'password' && <PasswordDialog windowId={windowId} account={account} onAccept={() => change({ hasPassword: true })} onClose={close} />}
      {child === 'advanced' && trigger && <AdvancedDialog windowId={windowId} trigger={trigger} onSubmit={setTrigger} onClose={close} />}
      {child === 'months' && trigger && <MonthsDialog windowId={windowId} months={trigger.months} onSubmit={(months) => setTrigger({ months })} onClose={close} />}
      {error && (
        <MessageBox windowId={windowId} title={t('service')} icon="error" message={t(`error.${error.key}`, { name: error.name })} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />
      )}
    </>
  );
};
