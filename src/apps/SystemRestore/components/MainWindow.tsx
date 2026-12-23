import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './systemRestore.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { useServicesStore } from '@/common/stores/servicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { systemNow } from '@/common/utils/systemClock';
import { getWorkArea } from '@/common/utils/workArea';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { PageLink } from '@/components/organisms/DialogPage/DialogPage';
import CompleteIcon from '@/assets/panels/rstrui-complete.gif';
import FailedIcon from '@/assets/panels/rstrui-failed.gif';
import { applyPoint, createPoint, isRestoreOn, useRestoreStore } from '../restoreStore';
import { keyOf } from '../mnemonic';
import { RestorePoint } from '../restore';
import { Mnemonic, Page } from './Page';
import { PickPage } from './PickPage';

type Task = 'restore' | 'create' | 'undo';
type Step = 'main' | 'pick' | 'create' | 'created' | 'confirm' | 'progress' | 'result' | 'renamed';
type Message = 'quit' | 'off' | 'offSafeMode' | 'full' | 'noneSelected';

/** Surface du formulaire de rstrui.exe (`SetFormSize(770, 540)`), bordures et titre compris. */
const WINDOW_SIZE = { width: 776, height: 573 };
/** Durée de la préparation avant la fermeture de Windows. */
const WORK_MS = 5000;

/** Point visé par la restauration, ou restauration à annuler. */
interface Target {
  pointId: number;
  time: number;
  name: string;
  isUndo: boolean;
}

/** Nom de fichier ou de point trop long : l'original coupe à 64 caractères. */
const shorten = (name: string): string => (name.length > 64 ? `${name.slice(0, 63)}...` : name);

/** Assistant « Restauration du système ». */
export const SystemRestoreMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('SystemRestore');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { points, undo } = useRestoreStore((state) => state.settings);
  const isSafeMode = useSystemStore((state) => state.isSafeMode);
  // Remise à zéro dès l'ouverture : le résultat ne se montre qu'une fois.
  const [result] = useState(() => useRestoreStore.getState().settings.result);
  const [today] = useState(systemNow);
  const [step, setStep] = useState<Step>(result ? 'result' : 'main');
  const [task, setTask] = useState<Task>('restore');
  const [picked, setPicked] = useState<RestorePoint | null>(null);
  const [created, setCreated] = useState<RestorePoint | null>(null);
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState<Target | null>(null);
  /** Point pris juste avant, qui permettra d'annuler. */
  const [before, setBefore] = useState<RestorePoint | null>(null);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<Message | null>(() => (isRestoreOn() ? null : isSafeMode ? 'offSafeMode' : 'off'));

  // Le service peut être désactivé pendant que l'assistant est ouvert.
  useEffect(() => useServicesStore.subscribe(() => !isRestoreOn() && setMessage(isSafeMode ? 'offSafeMode' : 'off')), [isSafeMode]);

  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const nameOf = (point: RestorePoint): string => point.name ?? t(point.kind === 'restore' ? 'kind.restore' : 'kind.checkpoint');
  const longDate = (time: number) => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(time);
  const shortTime = (time: number) => new Intl.DateTimeFormat(i18n.language, { timeStyle: 'short' }).format(time);

  useLayoutEffect(() => {
    const { windows, setWindowSize, setWindowPosition } = useWindowsStore.getState();
    const area = getWorkArea();
    const size = { width: Math.min(WINDOW_SIZE.width, area.width), height: Math.min(WINDOW_SIZE.height, area.height) };
    const { x, y } = windows.find(({ id }) => id === windowId)?.position ?? { x: 0, y: 0 };
    setWindowSize(windowId, size);
    setWindowPosition(windowId, { x: Math.max(0, Math.min(x, area.width - size.width)), y: Math.max(0, Math.min(y, area.height - size.height)) });
    if (useRestoreStore.getState().settings.result) useRestoreStore.getState().change({ result: null });
  }, [windowId]);

  const goMain = () => {
    setTask('restore');
    setStep('main');
  };
  const askUndo = () => {
    if (!undo) return;
    setTarget({ ...undo, isUndo: true });
    setStep('confirm');
  };
  const create = () => {
    if (!description.trim()) return;
    const point = createPoint('manual', description.trim());
    setCreated(point);
    if (point) setStep('created');
    else setMessage('full');
  };

  /** Les documents ouverts d'abord : leur question peut encore tout arrêter. */
  const begin = () => {
    if (!isRestoreOn() || !target) return;
    useWindowsStore.getState().confirmCloseAll(() => {
      const point = target.isUndo ? null : createPoint('restore', undefined, target.pointId);
      if (!target.isUndo && !point) {
        setMessage('full');
        return;
      }
      setBefore(point);
      useWindowsStore.getState().updateWindow(windowId, { beforeClose: () => false });
      setStep('progress');
    });
  };

  useEffect(() => {
    if (step !== 'progress' || !target) return;
    const timer = window.setInterval(() => setProgress((value) => Math.min(100, value + 100 / (WORK_MS / 100))), 100);
    const leaving = window.setTimeout(() => {
      window.clearInterval(timer);
      // Le point se remet en place quand Windows a fini de s'arrêter ; recharger
      // la page redémarre l'ordinateur sans rien garder des réglages en mémoire.
      const unsubscribe = useSystemStore.subscribe(({ sessionRequest }) => {
        if (sessionRequest !== null) return;
        unsubscribe();
        void applyPoint(target.pointId, { time: target.time, name: target.name }, before).then(() => window.location.reload());
      });
      useSystemStore.setState({ sessionRequest: 'restart' });
    }, WORK_MS + 300);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(leaving);
    };
  }, [step, target, before]);

  const cancel = { label: t('cancel'), onClick: () => setMessage('quit') };
  const about = (time: number, name: string) => (
    <>
      <div className={styles.point}>{longDate(time)}</div>
      <div className={styles.point} title={name}>{shortTime(time)} {shorten(name)}</div>
    </>
  );

  const pages: Record<Step, () => React.ReactNode> = {
    main: () => (
      <Page
        title={t('main.title')}
        instruction={t('main.instruction')}
        buttons={[
          {
            label: t('next'),
            onClick: () => {
              if (task === 'undo') askUndo();
              else setStep(task === 'restore' ? 'pick' : 'create');
            },
          },
          cancel,
        ]}
      >
        <div className={styles.welcome}>
          <div>
            <p>{t('main.text')}</p>
            <PageLink onClick={() => void useAppsStore.getState().launchApp('sysdm.cpl', { tab: 'restore' })}>{t('main.settings')}</PageLink>
          </div>
          <div role="radiogroup" aria-label={t('main.choose')}>
            <strong>{t('main.choose')}</strong>
            {(['restore', ...(isSafeMode ? [] : ['create' as const]), ...(undo ? ['undo' as const] : [])] as const).map((kind) => (
              <Radio
                key={kind}
                name={`${windowId}-task`}
                accessKey={keyOf(t(`main.${kind}`))}
                label={<Mnemonic text={t(`main.${kind}`)} />}
                autoFocus={kind === task}
                checked={kind === task}
                onChange={() => setTask(kind)}
              />
            ))}
          </div>
        </div>
      </Page>
    ),
    pick: () => (
      <PickPage
        points={points}
        today={today}
        initial={picked}
        nameOf={nameOf}
        onBack={goMain}
        onNext={(point) => {
          setPicked(point);
          setTarget({ pointId: point.id, time: point.time, name: nameOf(point), isUndo: false });
          setStep('confirm');
        }}
        onMissing={() => setMessage('noneSelected')}
        onCancel={cancel.onClick}
      />
    ),
    create: () => (
      <Page title={t('create.title')} buttons={[{ label: t('back'), onClick: goMain }, { label: t('create.create'), onClick: create, disabled: !description.trim() }, cancel]}>
        <p>{t('create.text')}</p>
        <p>{t('create.text2')}</p>
        <div className={styles.form}>
          <strong>{t('create.description')}</strong>
          <Input autoFocus aria-label={t('create.description')} maxLength={255} value={description} onChange={({ target }) => setDescription(target.value)} />
          <p>{t('create.note')}</p>
          <p>{t('create.note2')}</p>
        </div>
      </Page>
    ),
    created: () => (
      <Page title={t('created.title')} instruction={t('created.instruction')} buttons={[{ label: t('home'), onClick: goMain }, { label: t('close'), onClick: close, isDefault: true }]}>
        <strong>{t('created.new')}</strong>
        {created && about(created.time, nameOf(created))}
      </Page>
    ),
    confirm: () => {
      const suffix = target?.isUndo ? 'Undo' : '';
      return (
        <Page
          title={t(`confirm.title${suffix}`)}
          instruction={t(`confirm.instruction${suffix}`)}
          buttons={[{ label: t('back'), onClick: () => setStep(target?.isUndo ? 'main' : 'pick') }, { label: t('next'), onClick: begin, isDefault: true }, cancel]}
        >
          <strong>{t(`confirm.point${suffix}`)}</strong>
          {target && about(target.time, target.name)}
          <p className={styles.apart}>{t('confirm.text')}</p>
          <p className={styles.warning}>{t('confirm.warning')}</p>
          <p className={styles.warning}><b>{t('confirm.important')}</b></p>
          <p>{t('confirm.wait')}</p>
        </Page>
      );
    },
    progress: () => {
      const suffix = target?.isUndo ? 'Undo' : '';
      return (
        <Page title={t(`progress.title${suffix}`)} buttons={[]}>
          <p>{t(`progress.text${suffix}`)}</p>
          <strong>{t(`progress.point${suffix}`)}</strong>
          {target && about(target.time, target.name)}
          <progress className={styles.progress} max={100} value={progress} />
          <strong className={styles.warning}>{t('progress.warning')}</strong>
        </Page>
      );
    },
    result: () => {
      if (!result) return null;
      const suffix = result.isUndo ? 'Undo' : '';
      if (result.hasFailed) {
        return (
          <Page
            title={t(`failed.title${suffix}`)}
            icon={FailedIcon}
            instruction={t('failed.instruction')}
            buttons={[{ label: t('home'), onClick: goMain }, { label: t('ok'), onClick: close, isDefault: true }]}
          >
            <p>{t(`failed.point${suffix}`)}</p>
            {about(result.time, result.name)}
            <strong>{t('failed.unchanged')}</strong>
            <p>{t('failed.retry')}</p>
          </Page>
        );
      }
      return (
        <Page title={t(`success.title${suffix}`)} icon={CompleteIcon} buttons={[{ label: t('ok'), onClick: close, isDefault: true }]}>
          <p>{t(`success.point${suffix}`)}</p>
          {about(result.time, result.name)}
          <p className={styles.apart}>{t(`success.otherwise${suffix}`)}</p>
          {!result.isUndo && (
            <ul className={styles.choices}>
              <li>{t('success.another')}</li>
              <li>{t('success.undo')}</li>
            </ul>
          )}
          {result.renamed.length > 0 && (
            <>
              <p>{t('success.renamed')}</p>
              <PageLink onClick={() => setStep('renamed')}>{t('success.renamedLink')}</PageLink>
            </>
          )}
        </Page>
      );
    },
    renamed: () => (
      <Page title={t('renamed.title')} buttons={[{ label: t('back'), onClick: () => setStep('result'), isDefault: true }]}>
        <div className={styles.renamed}>
          <table>
            <thead>
              <tr><th>{t('renamed.before')}</th><th>{t('renamed.after')}</th><th>{t('renamed.folder')}</th></tr>
            </thead>
            <tbody>
              {result?.renamed.map(({ before, after, folder }) => (
                <tr key={`${folder}\\${after}`}><td>{before}</td><td>{after}</td><td>{folder}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Page>
    ),
  };

  return (
    <div
      className={styles.wizard}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.defaultPrevented || !(event.target as HTMLElement).matches('input')) return;
        // Sinon la même frappe validerait aussi le bouton par défaut de la page suivante.
        event.preventDefault();
        if (step === 'create') create();
        else if (step === 'main' && task === 'undo') askUndo();
        else if (step === 'main') setStep(task === 'restore' ? 'pick' : 'create');
      }}
    >
      {pages[step]()}
      {message && (
        <MessageBox
          windowId={windowId}
          title={t('message.title')}
          icon={{ quit: 'question', off: 'question', offSafeMode: 'error', full: 'error', noneSelected: 'warning' }[message] as 'question' | 'error' | 'warning'}
          message={message === 'noneSelected' ? t('pick.noneSelected') : t(`message.${message}`)}
          {...(message === 'quit' || message === 'off'
            ? {
                confirmLabel: tDialog('yes'),
                onConfirm: () => {
                  if (message === 'off') useAppsStore.getState().launchApp('sysdm.cpl', { tab: 'restore' });
                  close();
                },
                cancelLabel: tDialog('no'),
                onCancel: message === 'off' ? close : () => setMessage(null),
              }
            : { confirmLabel: tDialog('ok'), onConfirm: message === 'noneSelected' ? () => setMessage(null) : close })}
        />
      )}
    </div>
  );
};
