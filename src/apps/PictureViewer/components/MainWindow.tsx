import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './viewer.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { fileKind, getBaseName, getParentPath, useFsStore } from '@/common/fs';
import { FileQuestion, requestDeletion } from '@/common/fs/operations';
import { useAppsStore } from '@/common/stores/appsStore';
import { isInstalled } from '@/common/stores/componentsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { imageSource } from '@/common/wallpapers';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import type { PictureViewerLaunchArgs } from '../main';
import { SlideshowIcon, SlideshowIconName, ViewerIcon, ViewerIconName } from './ViewerIcon';

const SLIDE_DELAY = 5000;
const ZOOM_STEP = 1.25;

const picturesBeside = (path: string | null): string[] => {
  const folder = path && getParentPath(path);
  const fs = useFsStore.getState();
  if (!folder || !fs.exists(folder)) return [];
  return fs
    .readDir(folder)
    .filter((entry) => entry.type === 'file' && fileKind(entry.name) === 'image')
    .map((entry) => entry.path);
};

/** Aperçu des images : une image de son dossier à la fois. */
export const PictureViewerMainWindow: React.FC<SingleWindowProps<PictureViewerLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('PictureViewer');
  const { t: tCommon } = useTranslation();
  const root = useFsStore((state) => state.root);
  const viewRef = useRef<HTMLDivElement>(null);

  const [path, setPath] = useState(args?.path ?? null);
  /** Agrandissement, ou `null` pour tenir dans la fenêtre. */
  const [zoom, setZoom] = useState<number | null>(null);
  const [angle, setAngle] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [question, setQuestion] = useState<FileQuestion | null>(null);
  const [isCopying, setIsCopying] = useState(false);
  const [isSlideshow, setIsSlideshow] = useState(args?.slideshow ?? false);
  useEffect(() => {
    if (isSlideshow) tried('diaporama-photos');
  }, [isSlideshow]);

  const pictures = useMemo(() => {
    void root; // relit le dossier quand le disque change
    return picturesBeside(path);
  }, [root, path]);
  const source = useMemo(() => {
    void root;
    return path === null ? null : imageSource(path);
  }, [root, path]);

  const program = tCommon('apps.pictureViewer');
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: path === null ? program : `${getBaseName(path)} - ${program}` });
  }, [windowId, path, program]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.focus({ preventScroll: true });
    const observer = new ResizeObserver(() => setArea({ width: view.clientWidth, height: view.clientHeight }));
    observer.observe(view);
    return () => observer.disconnect();
  }, []);

  const show = (next: string | null) => {
    setPath(next);
    setZoom(null);
    setAngle(0);
  };

  const step = (offset: number) => {
    const index = path === null ? -1 : pictures.indexOf(path);
    if (pictures.length > 0) show(pictures[(index + offset + pictures.length) % pictures.length]);
  };

  const isSideways = angle % 180 !== 0;
  const width = isSideways ? size.height : size.width;
  const height = isSideways ? size.width : size.height;
  // Une petite image n'est pas agrandie pour remplir la fenêtre.
  const fit = width > 0 ? Math.min(1, (area.width - 20) / width, (area.height - 20) / height) : 1;
  const scale = zoom ?? Math.max(0.01, fit);

  const askDeletion = () => {
    if (path === null) return;
    const next = pictures.length > 1 ? pictures[(pictures.indexOf(path) + 1) % pictures.length] : null;
    requestDeletion([path], false, setQuestion, () => show(next));
  };

  const edit = () => {
    if (path) void useAppsStore.getState().launchApp('mspaint.exe', { path } satisfies DocumentLaunchArgs);
    useWindowsStore.getState().requestCloseWindow(windowId);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('[role="dialog"]')) return;
    const action = {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      '+': () => setZoom(Math.min(16, scale * ZOOM_STEP)),
      '-': () => setZoom(Math.max(0.05, scale / ZOOM_STEP)),
      Delete: askDeletion,
      F11: () => setIsSlideshow(true),
    }[event.key];
    if (!action || path === null) return;
    event.preventDefault();
    action();
  };

  const button = (name: ViewerIconName, onClick: () => void, isDisabled = source === null) => (
    <button type="button" title={t(name)} aria-label={t(name)} disabled={isDisabled} onClick={onClick}>
      <ViewerIcon name={name} />
    </button>
  );
  const separator = <span className={styles.separator} />;

  return (
    <div className={styles.viewer} onKeyDown={handleKeyDown}>
      <div ref={viewRef} className={styles.view} tabIndex={-1}>
        {source ? (
          <div className={styles.frame} style={{ width: width * scale, height: height * scale }}>
            <img
              key={path}
              src={source}
              alt={path ? getBaseName(path) : ''}
              draggable={false}
              style={{ width: size.width * scale || undefined, transform: `translate(-50%, -50%) rotate(${angle}deg)` }}
              onLoad={(event) =>
                setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
              }
            />
          </div>
        ) : (
          <p>{t(path === null ? 'noPicture' : 'noPreview')}</p>
        )}
      </div>
      <div className={styles.toolbar} role="toolbar" aria-label={program}>
        {button('previous', () => step(-1), pictures.length < 2)}
        {button('next', () => step(1), pictures.length < 2)}
        {separator}
        {button('fit', () => setZoom(null))}
        {button('actualSize', () => setZoom(1))}
        {button('slideshow', () => setIsSlideshow(true))}
        {separator}
        {button('zoomIn', () => setZoom(Math.min(16, scale * ZOOM_STEP)))}
        {button('zoomOut', () => setZoom(Math.max(0.05, scale / ZOOM_STEP)))}
        {separator}
        {button('rotateRight', () => setAngle((angle + 90) % 360))}
        {button('rotateLeft', () => setAngle((angle + 270) % 360))}
        {separator}
        {button('delete', askDeletion)}
        {button('copyTo', () => setIsCopying(true))}
        {button('edit', edit, source === null || !isInstalled('mspaint.exe'))}
      </div>

      {isSlideshow && source && (
        <Slideshow source={source} onStep={step} canStep={pictures.length > 1} onClose={() => setIsSlideshow(false)} />
      )}
      {question && (
        <MessageBox
          windowId={windowId}
          title={question.title}
          icon={question.icon}
          message={question.text}
          confirmLabel={tCommon(question.onConfirm ? 'dialog.yes' : 'dialog.ok')}
          onConfirm={() => {
            question.onConfirm?.();
            setQuestion(null);
          }}
          cancelLabel={question.onConfirm && tCommon('dialog.no')}
          onCancel={() => setQuestion(null)}
        />
      )}
      {isCopying && path && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName={getBaseName(path)}
          initialDirectory={getParentPath(path) ?? undefined}
          filters={[{ label: t('allFiles') }]}
          onSelect={(target) => {
            const fs = useFsStore.getState();
            fs.writeFile(target, fs.readFile(path), fs.readImage(path) ?? undefined);
            setIsCopying(false);
          }}
          onClose={() => setIsCopying(false)}
        />
      )}
    </div>
  );
};

interface SlideshowProps {
  source: string;
  canStep: boolean;
  onStep: (offset: number) => void;
  onClose: () => void;
}

/** Diaporama en plein écran : clic ou flèches pour avancer, Échap pour quitter. */
const Slideshow: React.FC<SlideshowProps> = ({ source, canStep, onStep, onClose }) => {
  const { t } = useTranslation('PictureViewer');
  const [isPlaying, setIsPlaying] = useState(true);
  const actionsRef = useRef({ onStep, onClose });
  actionsRef.current = { onStep, onClose };

  useEffect(() => {
    if (!isPlaying || !canStep) return;
    const timer = window.setTimeout(() => actionsRef.current.onStep(1), SLIDE_DELAY);
    return () => window.clearTimeout(timer);
  }, [isPlaying, canStep, source]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const action = {
        Escape: () => actionsRef.current.onClose(),
        ArrowLeft: () => actionsRef.current.onStep(-1),
        ArrowRight: () => actionsRef.current.onStep(1),
        ' ': () => setIsPlaying((playing) => !playing),
      }[event.key];
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      action();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  const button = (name: SlideshowIconName, onClick: () => void) => (
    <button
      type="button"
      title={t(name)}
      aria-label={t(name)}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <SlideshowIcon name={name} />
    </button>
  );

  return createPortal(
    <div className={styles.slideshow} data-popup="" role="presentation" onClick={() => onStep(1)}>
      <img src={source} alt="" />
      <div className={styles.slideshowButtons}>
        {button(isPlaying ? 'pause' : 'play', () => setIsPlaying(!isPlaying))}
        {button('previous', () => onStep(-1))}
        {button('next', () => onStep(1))}
        {button('close', onClose)}
      </div>
    </div>,
    document.body
  );
};
