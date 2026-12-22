import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './dxDiag.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { getWorkArea } from '@/common/utils/workArea';
import { Button } from '@/components/atoms/Button/Button';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { useMachine } from '../machine';
import { toText, toXml } from '../report';
import { type Acceleration, isAccelerated, useDxDiagStore } from '../settings';
import { DIRECT3D_VERSIONS, playTestSound, testDirect3D, testDirectDraw, testDirectMusic, testDirectSound, type TestResult } from '../tests';
import { DirectPlayTest } from './NetworkDialogs';
import { DisplayPage, FilesPage, InputPage, MorePage, MusicPage, NetworkPage, SoundPage, SystemPage } from './pages';
import { RefreshDialog, VoiceDialog } from './SettingsDialogs';
import { useStage } from './useStage';

const TABS = ['system', 'files', 'display', 'sound', 'music', 'input', 'network', 'more'] as const;
/** Surface de la grande boîte de dxdiag.exe (726 x 500), avec ses bordures et son titre. */
const WINDOW_SIZE = { width: 732, height: 533 };
/** Durée de la collecte, en étapes de 100 ms. */
const COLLECT_STEPS = 20;

type Child = 'save' | 'saveFailed' | 'refresh' | 'voice' | 'directPlay' | { toggle: Acceleration };

/** Résultats des tests, par ligne des remarques. */
type Results = Partial<Record<'draw' | 'sound' | 'music' | 'network' | `direct3d${number}`, TestResult>>;

export const DxDiagMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('DxDiag');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const machine = useMachine();
  const { settings, change } = useDxDiagStore();
  const { stage, isBusy, content } = useStage(windowId);
  const [tab, setTab] = useState(0);
  const [progress, setProgress] = useState(0);
  const [child, setChild] = useState<Child | null>(null);
  const [results, setResults] = useState<Results>({});
  const isLast = tab === TABS.length - 1;
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const closeChild = () => setChild(null);

  useLayoutEffect(() => {
    const area = getWorkArea();
    const size = { width: Math.min(WINDOW_SIZE.width, area.width), height: Math.min(WINDOW_SIZE.height, area.height) };
    const { windows, setWindowSize, setWindowPosition } = useWindowsStore.getState();
    const { x, y } = windows.find(({ id }) => id === windowId)?.position ?? { x: 0, y: 0 };
    setWindowSize(windowId, size);
    setWindowPosition(windowId, { x: Math.max(0, Math.min(x, area.width - size.width)), y: Math.max(0, Math.min(y, area.height - size.height)) });
  }, [windowId]);

  // La collecte attend la réponse sur les signatures, posée au premier lancement.
  const isAsking = settings.checksWhql === null;
  useEffect(() => {
    if (isAsking) return;
    const timer = setInterval(() => setProgress((value) => Math.min(COLLECT_STEPS, value + 1)), 100);
    return () => clearInterval(timer);
  }, [isAsking]);

  useWindowKeys(
    windowId,
    {
      Escape: close,
      Enter: () => !isLast && setTab(tab + 1),
      'Ctrl+Tab': () => setTab((tab + 1) % TABS.length),
    },
    !isBusy && !child && !isAsking
  );

  const note = (key: 'draw' | 'sound' | 'music' | 'network'): string => (results[key] ? t(`test.result.${key}`) + results[key] : t(`test.hint.${key}`));
  const drawn3d = DIRECT3D_VERSIONS.filter((version) => results[`direct3d${version}`]).map((version) => t('test.result.direct3d', { version }) + results[`direct3d${version}`]);
  const fine = t('files.noProblem');
  const notes = {
    files: fine,
    display: [fine, note('draw'), ...(drawn3d.length ? drawn3d : [t(isAccelerated('direct3d', settings.disabled) ? 'test.hint.direct3d' : 'test.no3d')])].join('\n'),
    sound: machine.sound ? [fine, note('sound')].join('\n') : t('sound.noCard'),
    music: [fine, note('music')].join('\n'),
    input: fine,
    network: [fine, note('network')].join('\n'),
  };
  const record = (key: keyof Results, result: TestResult) => result !== null && setResults((current) => ({ ...current, [key]: result }));

  const testDisplay = async (kind: 'draw' | 'direct3d') => {
    if (kind === 'draw') {
      record('draw', await testDirectDraw(stage, t));
      return;
    }
    const byVersion = await testDirect3D(stage, t);
    if (byVersion) for (const version of DIRECT3D_VERSIONS) record(`direct3d${version}`, byVersion[version]);
  };
  const toggle = (id: Acceleration) => {
    const isOff = settings.disabled.includes(id);
    change({ disabled: isOff ? settings.disabled.filter((other) => other !== id) : [...settings.disabled, id] });
    closeChild();
  };
  const save = (path: string) => {
    const sections = machine.sections(notes);
    try {
      useFsStore.getState().writeFile(path, path.toLowerCase().endsWith('.xml') ? toXml(sections) : toText(sections));
      closeChild();
    } catch {
      setChild('saveFailed');
    }
  };

  const pages: Record<(typeof TABS)[number], React.ReactNode> = {
    system: <SystemPage machine={machine} progress={progress < COLLECT_STEPS ? progress / COLLECT_STEPS : null} onToggleWhql={(checksWhql) => change({ checksWhql })} />,
    files: <FilesPage machine={machine} note={notes.files} />,
    display: <DisplayPage machine={machine} note={notes.display} onToggle={(id) => setChild({ toggle: id })} onTest={(kind) => void testDisplay(kind)} />,
    sound: <SoundPage machine={machine} note={notes.sound} onTest={() => void testDirectSound(stage, t, settings.soundLevel).then((result) => record('sound', result))} />,
    music: <MusicPage machine={machine} note={notes.music} onToggle={(id) => setChild({ toggle: id })} onTest={(port) => void testDirectMusic(stage, t, port).then((result) => record('music', result))} />,
    input: <InputPage machine={machine} note={notes.input} />,
    network: <NetworkPage machine={machine} note={notes.network} onTest={() => setChild('directPlay')} onVoice={() => setChild('voice')} />,
    more: <MorePage onRefresh={() => setChild('refresh')} />,
  };

  return (
    <div className={styles.window}>
      <DialogPage size={[726, 500]}>
        <At box={[10, 11, 704, 444]}>
          <Tabs selectedIndex={tab} onSelect={setTab} className={`react-tabs ${styles.tabs}`}>
            <TabList>
              {TABS.map((id) => (
                <Tab key={id}>{t(`tab.${id}`)}</Tab>
              ))}
            </TabList>
            {TABS.map((id) => (
              <TabPanel key={id}>
                <div className={styles.panel}>{pages[id]}</div>
              </TabPanel>
            ))}
          </Tabs>
        </At>
        <At box={[10, 466, 128, 23]}>
          <Button onClick={() => openHelp('hardware')}>{t('button.help')}</Button>
        </At>
        <At box={[260, 466, 128, 23]}>
          <Button disabled={isLast} onClick={() => setTab(tab + 1)}>
            {t('button.next')}
          </Button>
        </At>
        <At box={[394, 466, 186, 23]}>
          <Button onClick={() => setChild('save')}>{t('button.save')}</Button>
        </At>
        <At box={[586, 466, 128, 23]}>
          <Button onClick={close}>{t('button.exit')}</Button>
        </At>
      </DialogPage>

      {isAsking && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="question"
          message={t('whqlQuestion')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => change({ checksWhql: true })}
          cancelLabel={tDialog('no')}
          onCancel={() => change({ checksWhql: false })}
        />
      )}
      {child === 'refresh' && <RefreshDialog windowId={windowId} onClose={closeChild} />}
      {child === 'voice' && (
        <VoiceDialog
          windowId={windowId}
          hasSound={machine.sound !== null}
          onRunWizard={async () => {
            await playTestSound(2, 16);
            return stage.ask(t('test.heard', { emulated: '', channels: t('test.stereo'), bits: 16, rate: 22, buffer: t('test.software') }));
          }}
          onClose={closeChild}
        />
      )}
      {child === 'directPlay' && (
        <DirectPlayTest
          windowId={windowId}
          providers={machine.providers}
          onEnd={(isComplete) => {
            record('network', isComplete ? t('test.passed') : t('test.cancelled'));
            closeChild();
          }}
        />
      )}
      {child === 'save' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName="DxDiag.txt"
          initialDirectory={SPECIAL_PATHS.desktop}
          filters={[{ label: t('save.text'), extensions: ['txt'] }, { label: t('save.xml'), extensions: ['xml'] }]}
          onSelect={save}
          onClose={closeChild}
        />
      )}
      {child === 'saveFailed' && <MessageBox windowId={windowId} title={t('title')} icon="error" message={t('test.saveFailed')} confirmLabel={tDialog('ok')} onConfirm={closeChild} />}
      {typeof child === 'object' && child && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="warning"
          message={t(`toggle.${child.toggle}.${settings.disabled.includes(child.toggle) ? 'on' : 'off'}`)}
          confirmLabel={tDialog('ok')}
          onConfirm={() => toggle(child.toggle)}
          cancelLabel={tDialog('cancel')}
          onCancel={closeChild}
        />
      )}
      {content}
    </div>
  );
};
