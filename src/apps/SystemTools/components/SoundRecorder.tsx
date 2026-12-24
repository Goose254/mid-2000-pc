import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { useFsStore } from '@/common/fs';
import { getAudioContext, soundFile } from '@/common/sound/playSound';
import { masterVolume } from '@/common/sound/soundStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { DocumentLaunchArgs, useFileDocument } from '@/components/organisms/FileDialog/useFileDocument';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import RecorderIcon from '@/assets/icons/recorder.svg';
import RecorderIcons from '@/assets/toolbars/recorder.png';
import { RecorderProperties } from './RecorderProperties';
import { addEcho, amplify, changeSpeed, encodeWave, insertAt, mixAt, reverse, SAMPLE_RATE, toDataUrl } from '../wave';

/** Le Magnétophone de Windows s'arrête au bout d'une minute. */
const MAX_SECONDS = 60;
const EMPTY = new Float32Array(0);

/** Son copié, commun à tous les Magnétophones. */
let clipboard: Float32Array | null = null;

/** Dernier niveau d'un signal, dessiné en vert sur fond noir. */
const drawWave = (canvas: HTMLCanvasElement, samples: ArrayLike<number>) => {
  const context = canvas.getContext('2d')!;
  const { width, height } = canvas;
  context.fillStyle = '#000';
  context.fillRect(0, 0, width, height);
  context.strokeStyle = '#00ff00';
  context.beginPath();
  for (let x = 0; x < width; x++) {
    const sample = samples.length ? samples[Math.floor((x / width) * samples.length)] : 0;
    const reach = Math.round(Math.abs(sample) * (height / 2 - 2));
    context.moveTo(x + 0.5, height / 2 - reach);
    context.lineTo(x + 0.5, height / 2 + reach + 1);
  }
  context.stroke();
};

const decode = async (source: ArrayBuffer): Promise<Float32Array> => {
  const context = getAudioContext();
  if (!context) return EMPTY;
  const audio = await context.decodeAudioData(source);
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * SAMPLE_RATE)), SAMPLE_RATE);
  const node = offline.createBufferSource();
  node.buffer = audio;
  node.connect(offline.destination);
  node.start();
  return (await offline.startRendering()).getChannelData(0);
};

/** Lit un fichier du disque virtuel, enregistré par le Magnétophone ou livré avec Windows. */
const readSound = async (path: string): Promise<Float32Array> => {
  const source = useFsStore.getState().readImage(path);
  const url = source?.startsWith('data:') ? source : source?.startsWith('builtin:') ? soundFile(source.slice('builtin:'.length)) : null;
  return url ? decode(await (await fetch(url)).arrayBuffer()) : EMPTY;
};

type OpenDialog = 'about' | 'properties' | 'insertFile' | 'mixFile';

/** Les boutons, dans l'ordre de la bande d'icônes. */
const BUTTONS = ['start', 'end', 'play', 'stop', 'record'];

/** Magnétophone (`sndrec32.exe`) : enregistre le vrai micro, en fichiers `.wav` du disque virtuel. */
export const SoundRecorderMainWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('SystemTools', { keyPrefix: 'recorder' });
  const { t: tCommon } = useTranslation();
  const [samples, setSamples] = useState<Float32Array>(EMPTY);
  const [position, setPosition] = useState(0);
  const [mode, setMode] = useState<'idle' | 'playing' | 'recording'>('idle');
  const [isModified, setIsModified] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [question, setQuestion] = useState<{ text: string; onYes: () => void } | null>(null);
  const closeDialog = () => setDialog(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Arrête la lecture ou l'enregistrement en cours. */
  const stopRef = useRef<(() => void) | null>(null);
  const length = samples.length / SAMPLE_RATE;

  const file = useFileDocument({
    windowId,
    program: t('title'),
    untitled: t('untitled'),
    extension: 'wav',
    filters: [{ label: t('sounds'), extensions: ['wav'] }],
    initialPath: args?.path ?? null,
    initialDirectory: SPECIAL_PATHS.myMusic,
    isModified,
    unsavedMessage: (name) => t('unsaved', { name }),
    load: async (path) => {
      const next = path ? await readSound(path) : EMPTY;
      if (path && next.length === 0) throw new Error(t('unreadable'));
      setSamples(next);
      setPosition(0);
      setIsModified(false);
    },
    write: (path) => {
      useFsStore.getState().writeFile(path, '', toDataUrl(encodeWave(samples)));
      setIsModified(false);
    },
  });

  useEffect(() => () => stopRef.current?.(), []);
  const loadRef = useRef(false);
  const initialPath = args?.path;
  useEffect(() => {
    if (!initialPath || loadRef.current) return;
    loadRef.current = true;
    readSound(initialPath).then(setSamples).catch(() => undefined);
  }, [initialPath]);

  // À l'arrêt, le tracé montre l'instant choisi.
  useEffect(() => {
    if (mode === 'recording' || !canvasRef.current) return;
    const start = Math.floor(position * SAMPLE_RATE);
    drawWave(canvasRef.current, samples.subarray(start, start + 600));
  }, [mode, position, samples]);

  const play = () => {
    const context = getAudioContext();
    if (!context || samples.length === 0) return;
    const from = position >= length ? 0 : position;
    const buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = masterVolume();
    source.connect(gain).connect(context.destination);
    const startedAt = context.currentTime;
    const timer = window.setInterval(() => setPosition(Math.min(length, from + context.currentTime - startedAt)), 60);
    const finish = () => {
      window.clearInterval(timer);
      stopRef.current = null;
      setMode('idle');
    };
    source.onended = () => {
      finish();
      setPosition(length);
    };
    stopRef.current = () => {
      source.onended = null;
      source.stop();
      finish();
    };
    source.start(0, from);
    setMode('playing');
  };

  const record = async () => {
    const context = getAudioContext();
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!context || !stream) {
      file.showMessage(t('noMicrophone'), 'error');
      return;
    }
    const recorder = new MediaRecorder(stream);
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const levels = new Float32Array(analyser.fftSize);
    const chunks: Blob[] = [];
    const startedAt = context.currentTime;
    const kept = samples.slice(0, Math.floor(position * SAMPLE_RATE));
    const timer = window.setInterval(() => {
      analyser.getFloatTimeDomainData(levels);
      if (canvasRef.current) drawWave(canvasRef.current, levels);
      const time = position + context.currentTime - startedAt;
      setPosition(time);
      if (time >= MAX_SECONDS) stopRef.current?.();
    }, 60);
    recorder.ondataavailable = ({ data }) => chunks.push(data);
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      void new Blob(chunks)
        .arrayBuffer()
        .then(decode)
        .then((added) => {
          const next = new Float32Array(kept.length + added.length);
          next.set(kept);
          next.set(added, kept.length);
          setSamples(next);
          setPosition(next.length / SAMPLE_RATE);
          setIsModified(true);
        })
        .catch(() => file.showMessage(t('unreadable'), 'error'));
    };
    stopRef.current = () => {
      window.clearInterval(timer);
      stopRef.current = null;
      recorder.stop();
      setMode('idle');
    };
    recorder.start();
    tried('magnetophone-voix-acceleree');
    setMode('recording');
  };

  const applyEffect = (effect: (samples: Float32Array) => Float32Array) => () => {
    const next = effect(samples);
    if (effect === reverse) tried('magnetophone-a-l-envers');
    setSamples(next);
    setPosition((current) => Math.min(current, next.length / SAMPLE_RATE));
    setIsModified(true);
  };
  const index = Math.floor(position * SAMPLE_RATE);
  const number = (value: number) => value.toLocaleString(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const seconds = (value: number) => t('seconds', { value: number(value) });
  const confirm = (text: string, onYes: () => void) => setQuestion({ text, onYes });
  const pasteInsert = () => clipboard && applyEffect((all) => insertAt(all, clipboard!, index))();
  const copy = () => {
    clipboard = samples;
  };
  const revert = () => {
    if (file.path === null) return;
    readSound(file.path)
      .then((next) => {
        setSamples(next);
        setPosition(0);
        setIsModified(false);
      })
      .catch(() => file.showMessage(t('unreadable'), 'error'));
  };
  const addFile = (path: string) => {
    const add = dialog === 'insertFile' ? insertAt : mixAt;
    closeDialog();
    readSound(path)
      .then((added) => (added.length > 0 ? applyEffect((all) => add(all, added, index))() : file.showMessage(t('unreadable'), 'error')))
      .catch(() => file.showMessage(t('unreadable'), 'error'));
  };
  useWindowKeys(windowId, { 'Ctrl+C': copy, 'Ctrl+V': pasteInsert }, mode === 'idle' && dialog === null);
  const isIdle = mode === 'idle';
  const isEmpty = samples.length === 0;
  const button = (name: string, isEnabled: boolean, onClick: () => void) => (
    <button type="button" aria-label={t(name)} title={t(name)} disabled={!isEnabled} onClick={onClick}>
      <StripIcon strip={RecorderIcons} index={BUTTONS.indexOf(name)} width={25} height={17} disabled={!isEnabled} />
    </button>
  );

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('new'), onClick: file.newDocument },
              { label: t('open'), onClick: file.openDocument },
              { label: t('save'), disabled: isEmpty, onClick: () => file.save() },
              { label: t('saveAs'), disabled: isEmpty, onClick: file.saveAs },
              { label: t('revert'), disabled: file.path === null || !isModified, onClick: () => confirm(t('confirmRevert'), revert) },
              { label: t('properties'), onClick: () => setDialog('properties') },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          {
            label: t('edit'),
            items: [
              { label: t('copy'), info: 'Ctrl+C', disabled: isEmpty || !isIdle, onClick: copy },
              { label: t('pasteInsert'), info: 'Ctrl+V', disabled: !clipboard || !isIdle, onClick: pasteInsert },
              { label: t('pasteMix'), disabled: !clipboard || !isIdle, onClick: () => clipboard && applyEffect((all) => mixAt(all, clipboard!, index))() },
              null,
              { label: t('insertFile'), disabled: !isIdle, onClick: () => setDialog('insertFile') },
              { label: t('mixFile'), disabled: !isIdle, onClick: () => setDialog('mixFile') },
              null,
              { label: t('deleteBefore'), disabled: isEmpty || !isIdle || index === 0, onClick: () => confirm(t('confirmBefore', { position: number(position) }), applyEffect((all) => all.slice(index))) },
              { label: t('deleteAfter'), disabled: isEmpty || !isIdle || index >= samples.length, onClick: () => confirm(t('confirmAfter', { position: number(position) }), applyEffect((all) => all.slice(0, index))) },
              null,
              { label: t('audioProperties'), onClick: () => void useAppsStore.getState().launchApp('mmsys.cpl') },
            ],
          },
          {
            label: t('effects'),
            items: [
              { label: t('louder'), disabled: isEmpty || !isIdle, onClick: applyEffect((all) => amplify(all, 1.25)) },
              { label: t('quieter'), disabled: isEmpty || !isIdle, onClick: applyEffect((all) => amplify(all, 0.8)) },
              null,
              { label: t('faster'), disabled: isEmpty || !isIdle, onClick: applyEffect((all) => changeSpeed(all, 2)) },
              { label: t('slower'), disabled: isEmpty || !isIdle, onClick: applyEffect((all) => changeSpeed(all, 0.5)) },
              null,
              { label: t('echo'), disabled: isEmpty || !isIdle, onClick: applyEffect((all) => addEcho(all)) },
              { label: t('reverse'), disabled: isEmpty || !isIdle, onClick: applyEffect(reverse) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('topics'), onClick: () => openHelp('sound') }, null, { label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div className={styles.recorderBody}>
        <div className={styles.recorder}>
          <div>
            <span>{t('position')}</span>
            <span>{seconds(position)}</span>
          </div>
          <canvas ref={canvasRef} width={113} height={36} />
          <div>
            <span>{t('length')}</span>
            <span>{seconds(mode === 'recording' ? MAX_SECONDS : length)}</span>
          </div>
        </div>
        <input
          type="range"
          className={styles.classicSlider}
          aria-label={t('position')}
          min={0}
          max={mode === 'recording' ? MAX_SECONDS : length || 1}
          step={0.01}
          value={position}
          disabled={!isIdle || isEmpty}
          onChange={({ target }) => setPosition(Number(target.value))}
        />
        <div className={styles.transport}>
          {button('start', isIdle && position > 0, () => setPosition(0))}
          {button('end', isIdle && position < length, () => setPosition(length))}
          {button('play', isIdle && !isEmpty, play)}
          {button('stop', !isIdle, () => stopRef.current?.())}
          {button('record', isIdle, () => void record())}
        </div>
      </div>
      {file.dialogs}
      {(dialog === 'insertFile' || dialog === 'mixFile') && (
        <FileDialog windowId={windowId} mode="open" initialDirectory={SPECIAL_PATHS.myMusic} filters={[{ label: t('sounds'), extensions: ['wav'] }]} onSelect={addFile} onClose={closeDialog} />
      )}
      {dialog === 'properties' && <RecorderProperties windowId={windowId} name={file.name} seconds={seconds(length)} size={samples.length} onClose={closeDialog} />}
      {question && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="warning"
          message={question.text}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => {
            setQuestion(null);
            question.onYes();
          }}
          cancelLabel={tCommon('dialog.cancel')}
          onCancel={() => setQuestion(null)}
        />
      )}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={RecorderIcon} onClose={closeDialog} />}
    </div>
  );
};
