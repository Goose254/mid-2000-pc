import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './addRemove.module.scss';

import { formatDiskSize, VIRTUAL_DRIVES } from '@/apps/Explorer/model';
import { AppDefinition, getAppName } from '@/apps/registry';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import CoverPicture from '@/assets/panels/wizard-cover.png';
import HeaderPicture from '@/assets/panels/wizard-header.png';
import GamesIcon from '@/assets/icons/solitaire.svg';
import AccessoriesIcon from '@/assets/icons/program.svg';
import SetupIcon from '@/assets/panels/programs-item.png';

/** Durée de l'installation simulée. */
const INSTALL_MS = 2600;

interface Component {
  id: string;
  name: string;
  icon: string;
  description: string;
  apps: AppDefinition[];
}

interface ComponentListProps {
  label: string;
  items: { id: string; name: string; icon: string; size: string; isChecked: boolean; isPartial?: boolean }[];
  selected: string;
  onSelect: (id: string) => void;
  onToggle: (id: string, isChecked: boolean) => void;
}

const ComponentList: React.FC<ComponentListProps> = ({ label, items, selected, onSelect, onToggle }) => (
  <div role="group" aria-label={label} className={styles.components}>
    {items.map(({ id, name, icon, size, isChecked, isPartial }) => (
      <div key={id} data-selected={id === selected || undefined} data-partial={isPartial || undefined} onClick={() => onSelect(id)}>
        <Checkbox aria-label={name} checked={isChecked} onFocus={() => onSelect(id)} onChange={({ target }) => onToggle(id, target.checked)} />
        <img src={icon} alt="" />
        <span>{name}</span>
        <span>{size}</span>
      </div>
    ))}
  </div>
);

interface ComponentsWizardProps {
  windowId: string;
  /** Tous les composants que l'on peut ajouter ou retirer. */
  apps: AppDefinition[];
  /** Ceux qui forment à eux seuls une ligne de la liste. */
  singleIds: string[];
  removed: string[];
  /** Renvoie faux si un programme ouvert empêche le changement. */
  onApply: (removed: string[]) => boolean;
  onClose: () => void;
}

/** « Assistant Composants de Windows ». */
export const ComponentsWizard: React.FC<ComponentsWizardProps> = ({ windowId, apps, singleIds, removed, onApply, onClose }) => {
  const { t, i18n } = useTranslation('AddRemovePrograms', { keyPrefix: 'wizard' });
  const { t: tWizard } = useTranslation('common', { keyPrefix: 'wizard' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [draft, setDraft] = useState(removed);
  const [step, setStep] = useState<'choice' | 'work' | 'end'>('choice');
  const [selected, setSelected] = useState('accessories');
  const [isDetailed, setIsDetailed] = useState(false);
  const [progress, setProgress] = useState(0);

  const others = apps.filter(({ id }) => !singleIds.includes(id));
  const components: Component[] = [
    { id: 'accessories', name: t('accessories'), icon: AccessoriesIcon, description: t('accessoriesNote'), apps: others.filter((app) => app.programFolder !== 'games') },
    { id: 'games', name: t('games'), icon: GamesIcon, description: t('gamesNote'), apps: others.filter((app) => app.programFolder === 'games') },
    ...apps
      .filter(({ id }) => singleIds.includes(id))
      .map((app) => ({ id: app.id, name: getAppName(app), icon: app.icons.xsmall, description: t('accessNote', { name: getAppName(app) }), apps: [app] })),
  ];
  const chosen = components.find(({ id }) => id === selected) ?? components[0];
  const sizeOf = (list: AppDefinition[]) => list.reduce((sum, app) => sum + (app.installedSize ?? 0), 0);
  const megabytes = (size: number) => `${size.toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${t('megabytes')}`;
  const isKept = (app: AppDefinition) => !draft.includes(app.id);
  const setKept = (list: AppDefinition[], keeps: boolean) => {
    const ids = list.map(({ id }) => id);
    setDraft((current) => [...current.filter((id) => !ids.includes(id)), ...(keeps ? [] : ids)]);
  };
  const needed = megabytes(sizeOf(apps.filter((app) => isKept(app) && removed.includes(app.id))));
  const free = formatDiskSize(VIRTUAL_DRIVES.find(({ totalBytes }) => totalBytes)?.freeBytes ?? 0);

  useEffect(() => {
    if (step !== 'work') return;
    const start = performance.now();
    const timer = window.setInterval(() => {
      const ratio = (performance.now() - start) / INSTALL_MS;
      setProgress(Math.min(1, ratio));
      if (ratio >= 1) setStep('end');
    }, 100);
    return () => window.clearInterval(timer);
  }, [step]);

  const next = () => {
    if (step === 'end') onClose();
    else if (step === 'choice' && onApply(draft)) setStep('work');
  };

  return (
    <Dialog windowId={windowId} title={t('title')} onClose={() => step !== 'work' && onClose()} onEnter={next}>
      <div data-page="" className={styles.wizard}>
        {step === 'end' ? (
          <div className={styles.cover}>
            <img src={CoverPicture} alt="" />
            <div>
              <h2>{t('endTitle')}</h2>
              <p>{t('endText')}</p>
              <p>{t('endClose')}</p>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.wizardHeader}>
              <div>
                <strong>{t(step === 'work' ? 'workTitle' : 'choiceTitle')}</strong>
                <span>{t(step === 'work' ? 'workNote' : 'choiceNote')}</span>
              </div>
              <img src={HeaderPicture} alt="" />
            </div>
            <DialogPage size={[497, 254]}>
              {step === 'choice' ? (
                <>
                  <At box={[43, 14, 412, 39]}>{t('help')}</At>
                  <At box={[43, 60, 200]}>{t('components')}</At>
                  <At box={[43, 76, 410, 88]}>
                    <ComponentList
                      label={t('components')}
                      items={components.map((component) => {
                        const kept = component.apps.filter(isKept);
                        return { ...component, size: megabytes(sizeOf(component.apps)), isChecked: kept.length > 0, isPartial: kept.length > 0 && kept.length < component.apps.length };
                      })}
                      selected={chosen.id}
                      onSelect={setSelected}
                      onToggle={(id, keeps) => setKept(components.find((component) => component.id === id)?.apps ?? [], keeps)}
                    />
                  </At>
                  <At box={[43, 170, 66]}>{t('description')}</At>
                  <At box={[112, 170, 341, 39]}>{chosen.description}</At>
                  <At box={[43, 213, 160]}>{t('needed')}</At>
                  <At box={[208, 213, 90]}>{needed}</At>
                  <At box={[43, 229, 165]}>{t('free')}</At>
                  <At box={[208, 229, 90]}>{free}</At>
                  <At box={[378, 215, 75, 23]}><Button disabled={chosen.apps.length < 2} onClick={() => setIsDetailed(true)}>{t('details')}</Button></At>
                </>
              ) : (
                <>
                  <At box={[43, 18, 32, 32]}><img src={SetupIcon} alt="" width={32} height={32} /></At>
                  <At box={[92, 20, 369, 42]}>{t('wait')}</At>
                  <At box={[43, 80, 40]}>{t('status')}</At>
                  <At box={[85, 80, 364]}>{t(progress < 0.3 ? 'listing' : progress < 0.8 ? 'copying' : 'finishing')}</At>
                  <At box={[43, 106, 412, 18]}><progress className={styles.progress} value={progress} aria-label={t('status')} /></At>
                </>
              )}
            </DialogPage>
          </>
        )}
        <div className={styles.wizardButtons}>
          <Button disabled>{tWizard('back')}</Button>
          <Button data-autofocus="" disabled={step === 'work'} onClick={next}>{tWizard(step === 'end' ? 'finish' : 'next')}</Button>
          <Button disabled={step !== 'choice'} onClick={onClose}>{tDialog('cancel')}</Button>
        </div>
      </div>
      {isDetailed && (
        <DetailsDialog windowId={windowId} component={chosen} removed={draft} megabytes={megabytes} free={free} onSubmit={setDraft} onClose={() => setIsDetailed(false)} />
      )}
    </Dialog>
  );
};

interface DetailsDialogProps {
  windowId: string;
  component: Component;
  removed: string[];
  megabytes: (size: number) => string;
  free: string;
  onSubmit: (removed: string[]) => void;
  onClose: () => void;
}

/** « Détails » d'un composant : ses programmes, un par un. */
const DetailsDialog: React.FC<DetailsDialogProps> = ({ windowId, component, removed, megabytes, free, onSubmit, onClose }) => {
  const { t } = useTranslation('AddRemovePrograms', { keyPrefix: 'wizard' });
  const apps = [...component.apps].sort((a, b) => getAppName(a).localeCompare(getAppName(b)));
  const [draft, setDraft] = useState(removed);
  const [selected, setSelected] = useState(apps[0].id);
  const chosen = apps.find(({ id }) => id === selected) ?? apps[0];
  return (
    <PageDialog windowId={windowId} title={component.name} size={[442, 318]} ok={[276, 284]} cancel={[357, 284]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <At box={[10, 11, 422, 41]}>{t('detailsHelp')}</At>
      <At box={[10, 57, 406]}>{t('parts', { name: component.name })}</At>
      <At box={[10, 72, 422, 127]}>
        <ComponentList
          label={t('parts', { name: component.name })}
          items={apps.map((app) => ({ id: app.id, name: getAppName(app), icon: app.icons.xsmall, size: megabytes(app.installedSize ?? 0), isChecked: !draft.includes(app.id) }))}
          selected={chosen.id}
          onSelect={setSelected}
          onToggle={(id, keeps) => setDraft(keeps ? draft.filter((other) => other !== id) : [...draft, id])}
        />
      </At>
      <At box={[10, 208, 66]}>{t('description')}</At>
      <At box={[81, 208, 346, 39]}>{t('accessNote', { name: getAppName(chosen) })}</At>
      <At box={[10, 260, 160]}>{t('needed')}</At>
      <At box={[172, 260, 90]}>{megabytes(apps.filter(({ id }) => removed.includes(id) && !draft.includes(id)).reduce((sum, app) => sum + (app.installedSize ?? 0), 0))}</At>
      <At box={[10, 278, 160]}>{t('free')}</At>
      <At box={[172, 278, 90]}>{free}</At>
      <At box={[357, 257, 75, 23]}><Button disabled>{t('details')}</Button></At>
    </PageDialog>
  );
};
