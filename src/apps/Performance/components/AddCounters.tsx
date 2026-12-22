import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './performance.module.scss';

import { useComputerStore } from '@/common/stores/computerStore';
import { Button } from '@/components/atoms/Button/Button';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { findObject, PERF_OBJECTS, TOTAL } from '../counters';
import { CounterChoice, instancesOf } from '../monitor';
import { ListBox } from './ListBox';

const HELP = import.meta.glob<Record<string, string>>('../help/*.json', { import: 'default' });

/** « Texte d'explication » : il suit le compteur choisi dans l'autre boîte. */
const Explanation: React.FC<{ windowId: string; counterId: number; onClose: () => void }> = ({ windowId, counterId, onClose }) => {
  const { t, i18n } = useTranslation('Performance', { keyPrefix: 'add' });
  const [texts, setTexts] = useState<Record<string, string>>({});
  useEffect(() => {
    let isCurrent = true;
    void HELP[`../help/${i18n.language.startsWith('fr') ? 'fr' : 'en'}.json`]?.().then((loaded) => isCurrent && setTexts(loaded));
    return () => {
      isCurrent = false;
    };
  }, [i18n.language]);
  return (
    <Dialog windowId={windowId} title={t('explanation')} onClose={onClose} onEnter={onClose}>
      <div data-page="">
        <DialogPage size={[392, 98]}>
          <At box={[10, 11, 370, 75]}>
            <textarea readOnly aria-label={t('explanation')} className={styles.explanation} value={texts[counterId] ?? ''} />
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

interface AddCountersProps {
  windowId: string;
  onAdd: (choices: CounterChoice[]) => void;
  onClose: () => void;
}

/** « Ajouter des compteurs » : la boîte reste ouverte, on ajoute autant qu'on veut. */
export const AddCounters: React.FC<AddCountersProps> = ({ windowId, onAdd, onClose }) => {
  const { t, i18n } = useTranslation('Performance');
  const computer = useComputerStore((state) => state.name);
  const [isLocal, setIsLocal] = useState(false);
  const [objectId, setObjectId] = useState(238);
  const [takesAll, setTakesAll] = useState(false);
  const [takesAllInstances, setTakesAllInstances] = useState(false);
  const [counters, setCounters] = useState<string[]>(['6']);
  const [instances, setInstances] = useState<string[]>([TOTAL]);
  const [explains, setExplains] = useState(false);

  const nameOf = (id: number | string) => t(`counter.${id}`);
  const byName = (a: number | string, b: number | string) => nameOf(a).localeCompare(nameOf(b), i18n.language);
  const objects = PERF_OBJECTS.map(({ id }) => id).sort(byName);
  const ids = (findObject(objectId)?.counters.map(({ id }) => String(id)) ?? []).sort(byName);
  const allInstances = useMemo(() => instancesOf(objectId), [objectId]);

  const chooseObject = (id: number) => {
    setObjectId(id);
    const first = findObject(id)?.counters.map((entry) => String(entry.id)).sort(byName)[0];
    setCounters(id === 238 ? ['6'] : first ? [first] : []);
    setInstances(instancesOf(id).slice(0, 1));
  };
  const add = () => {
    const where = allInstances.length === 0 ? [''] : takesAllInstances ? allInstances : allInstances.filter((name) => instances.includes(name));
    const what = takesAll ? ids : ids.filter((id) => counters.includes(id));
    onAdd(what.flatMap((id) => where.map((instance) => ({ objectId, counterId: Number(id), instance }))));
  };
  const canAdd = (takesAll || counters.length > 0) && (allInstances.length === 0 || takesAllInstances || instances.length > 0);

  return (
    <>
      <Dialog hasHelp windowId={windowId} title={t('add.title')} onClose={onClose} onEnter={() => canAdd && add()}>
        <div data-page="">
          <DialogPage size={[416, 354]}>
            <At box={[10, 11, 300, 16]}><Radio name="computer" label={t('add.local')} checked={isLocal} onChange={() => setIsLocal(true)} /></At>
            <At box={[10, 28, 300, 16]}><Radio name="computer" label={t('add.from')} checked={!isLocal} onChange={() => setIsLocal(false)} /></At>
            <At box={[30, 52, 218]}>
              <Select aria-label={t('add.from')} disabled={isLocal} value={computer}><option value={computer}>{`\\\\${computer}`}</option></Select>
            </At>
            <At box={[10, 81, 200]}>{t('add.object')}</At>
            <At box={[10, 98, 206]}>
              <Select aria-label={t('add.object')} value={objectId} onChange={({ target }) => chooseObject(Number(target.value))}>
                {objects.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}
              </Select>
            </At>
            <At box={[10, 124, 206, 16]}><Radio name="counters" label={t('add.allCounters')} checked={takesAll} onChange={() => setTakesAll(true)} /></At>
            <At box={[10, 145, 216, 16]}><Radio name="counters" label={t('add.someCounters')} checked={!takesAll} onChange={() => setTakesAll(false)} /></At>
            <At box={[10, 162, 206, 95]}>
              <ListBox isMultiple label={t('add.someCounters')} disabled={takesAll} items={ids.map((id) => ({ id, label: nameOf(id) }))} selected={takesAll ? [] : counters} onSelect={setCounters} onOpen={add} />
            </At>
            <At box={[230, 124, 174, 16]}><Radio name="instances" label={t('add.allInstances')} disabled={allInstances.length === 0} checked={takesAllInstances} onChange={() => setTakesAllInstances(true)} /></At>
            <At box={[230, 145, 174, 16]}><Radio name="instances" label={t('add.someInstances')} disabled={allInstances.length === 0} checked={!takesAllInstances} onChange={() => setTakesAllInstances(false)} /></At>
            <At box={[230, 162, 174, 95]}>
              <ListBox
                isMultiple
                label={t('add.someInstances')}
                disabled={takesAllInstances || allInstances.length === 0}
                items={allInstances.map((id) => ({ id, label: id.replace(/#\d+$/, '') }))}
                selected={takesAllInstances ? [] : instances}
                onSelect={setInstances}
                onOpen={add}
              />
            </At>
            <At box={[10, 263, 75, 23]}><Button disabled={!canAdd} onClick={add}>{t('add.add')}</Button></At>
            <At box={[92, 263, 75, 23]}><Button disabled={explains} onClick={() => setExplains(true)}>{t('add.explain')}</Button></At>
            <At box={[328, 320, 75, 23]}><Button onClick={onClose}>{t('add.close')}</Button></At>
          </DialogPage>
        </div>
      </Dialog>
      {explains && <Explanation windowId={windowId} counterId={Number(takesAll ? objectId : counters[counters.length - 1] ?? objectId)} onClose={() => setExplains(false)} />}
    </>
  );
};
