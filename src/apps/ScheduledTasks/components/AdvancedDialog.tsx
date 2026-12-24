import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { checkTrigger, DAY_MINUTES, Trigger } from '../schedule';
import { DateField, NumberField, TimeField } from './fields';

interface AdvancedDialogProps {
  windowId: string;
  trigger: Trigger;
  onSubmit: (trigger: Trigger) => void;
  onClose: () => void;
}

/** « Options avancées de planification » : fin, et répétition dans la journée. */
export const AdvancedDialog: React.FC<AdvancedDialogProps> = ({ windowId, trigger, onSubmit, onClose }) => {
  const { t } = useTranslation('ScheduledTasks', { keyPrefix: 'advanced' });
  const { t: tRoot } = useTranslation('ScheduledTasks');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [draft, setDraft] = useState(trigger);
  const { repeat, start, end } = draft;
  const [isHours, setIsHours] = useState(repeat !== undefined && repeat.every % 60 === 0);
  const [usesTime, setUsesTime] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = repeat ?? { every: 10, duration: 60, stops: false };
  const isOff = repeat === undefined;
  const change = (changes: Partial<typeof shown>) => setDraft({ ...draft, repeat: { ...shown, ...changes } });
  const unit = isHours ? 60 : 1;
  const hours = Math.floor(shown.duration / 60);

  return (
    <PageDialog
      windowId={windowId}
      title={t('title')}
      size={[390, 268]}
      ok={[220, 234]}
      cancel={[303, 234]}
      onClose={onClose}
      onSubmit={() => {
        const problem = checkTrigger(draft);
        // Le reste de l'horaire se vérifie sur la feuille.
        if (problem === 'end' || problem === 'repeat') {
          setError(problem);
          return false;
        }
        onSubmit(draft);
        return true;
      }}
    >
      <At box={[32, 20, 140]}>{t('start')}</At>
      <At box={[183, 16, 195, 22]}><DateField isLong label={t('start')} value={start} onChange={(value) => setDraft({ ...draft, start: value })} /></At>
      <At box={[14, 48, 160, 16]}>
        <Checkbox label={t('end')} disabled={draft.kind === 'once'} checked={end !== undefined} onChange={({ target }) => setDraft({ ...draft, end: target.checked ? start : undefined })} />
      </At>
      <At box={[183, 46, 195, 22]}><DateField isLong label={t('end')} disabled={end === undefined} value={end ?? start} onChange={(value) => setDraft({ ...draft, end: value })} /></At>
      <PageGroup box={[14, 83, 364, 140]} label="">
        <At box={[20, 109, 60]}>{t('every')}</At>
        <At box={[82, 105, 64, 21]}><NumberField label={t('every')} disabled={isOff} value={shown.every / unit} onChange={(value) => change({ every: value * unit })} /></At>
        <At box={[156, 105, 94]}>
          <Select
            aria-label={t('unit')}
            disabled={isOff}
            value={isHours ? 'hours' : 'minutes'}
            onChange={({ target }) => {
              setIsHours(target.value === 'hours');
              change({ every: (shown.every / unit) * (target.value === 'hours' ? 60 : 1) });
            }}
          >
            <option value="minutes">{t('minutes')}</option>
            <option value="hours">{t('hours')}</option>
          </Select>
        </At>
        <At box={[20, 138, 60]}>{t('until')}</At>
        <At box={[82, 136, 70, 18]}><Radio name="until" label={t('time')} disabled={isOff} checked={usesTime} onChange={() => setUsesTime(true)} /></At>
        <At box={[156, 134, 98, 21]}>
          <TimeField
            label={t('time')}
            disabled={isOff || !usesTime}
            value={(draft.time + shown.duration) % DAY_MINUTES}
            onChange={(value) => change({ duration: (value - draft.time + DAY_MINUTES) % DAY_MINUTES || DAY_MINUTES })}
          />
        </At>
        <At box={[82, 164, 70, 18]}><Radio name="until" label={t('duration')} disabled={isOff} checked={!usesTime} onChange={() => setUsesTime(false)} /></At>
        <At box={[156, 163, 58, 21]}><NumberField label={t('hourCount')} min={0} disabled={isOff || usesTime} value={hours} onChange={(value) => change({ duration: value * 60 + (shown.duration % 60) })} /></At>
        <At box={[220, 167, 46]}>{t('hourCount')}</At>
        <At box={[268, 163, 54, 21]}><NumberField label={t('minuteCount')} min={0} max={59} disabled={isOff || usesTime} value={shown.duration % 60} onChange={(value) => change({ duration: hours * 60 + value })} /></At>
        <At box={[327, 167, 48]}>{t('minuteCount')}</At>
        <At box={[82, 193, 290, 16]}><Checkbox label={t('stops')} disabled={isOff} checked={shown.stops} onChange={({ target }) => change({ stops: target.checked })} /></At>
      </PageGroup>
      <At box={[24, 81, 118, 16]}>
        <span style={{ display: 'block', background: 'var(--face)', padding: '0 2px' }}>
          <Checkbox label={t('repeat')} checked={!isOff} onChange={({ target }) => setDraft({ ...draft, repeat: target.checked ? shown : undefined })} />
        </span>
      </At>
      {error && <MessageBox windowId={windowId} title={tRoot('service')} icon="error" message={tRoot(`error.trigger.${error}`)} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </PageDialog>
  );
};
