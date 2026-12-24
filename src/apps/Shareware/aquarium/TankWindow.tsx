import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './aquarium.module.scss';

import { formatNumber, linkAfter } from '@/apps/HomePage/engine/numbers';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { sharewareOf } from '../catalog';
import { useSharewareStore } from '../settings';
import { loadPictures, Painter, Pictures } from './painter';
import { blip, knock } from './sounds';
import { nextSpecies, population, SpeciesId } from './species';
import { Tank, TANK_HEIGHT } from './tank';
import { pageVisits, tankVisits, tankWords } from './visits';

/** Au-delà, un second clic est une autre pincée, pas un coup sur la vitre. */
const DOUBLE_CLICK_MS = 230;
/** On recompte les visites de la page perso. */
const COUNT_MS = 3000;
const NEWS_MS = 9000;

export const TankWindow: React.FC<{ windowId: string }> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Shareware', { keyPrefix: 'aquarium' });
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const isMute = useSharewareStore(({ settings }) => settings.isTankMute);
  const isMinimized = useWindowsStore(({ windows }) => windows.some(({ id, isMinimized }) => id === windowId && isMinimized));
  const isInstalled = useInstalledProgramsStore(({ settings }) => settings.programs.some(({ id }) => id === 'aquarium'));
  const delay = useDisplayStore(({ settings }) => settings.screensaverDelay);
  const [pictures, setPictures] = useState<Pictures | null>(null);
  const [visits, setVisits] = useState(tankVisits);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [dialog, setDialog] = useState<'saver' | 'about' | null>(null);
  const [news, setNews] = useState<SpeciesId | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tankRef = useRef<Tank | null>(null);
  const feeding = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let isGone = false;
    void loadPictures().then((loaded) => !isGone && setPictures(loaded));
    return () => {
      isGone = true;
      clearTimeout(feeding.current);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => stage.clientWidth > 0 && setSize({ width: stage.clientWidth, height: stage.clientHeight }));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Les visites montent pendant qu'on regarde : un nouveau peut arriver sous nos yeux.
  useEffect(() => {
    const timer = setInterval(() => setVisits(tankVisits()), COUNT_MS);
    return () => clearInterval(timer);
  }, []);
  const coming = nextSpecies(visits)?.id;
  const awaited = useRef(coming);
  useEffect(() => {
    tankRef.current?.populate(visits);
    if (awaited.current === coming) return;
    setNews(awaited.current ?? null);
    awaited.current = coming;
    const timer = setTimeout(() => setNews(null), NEWS_MS);
    return () => clearTimeout(timer);
  }, [visits, coming]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!pictures || !context || size.width === 0 || isMinimized) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const [width, height] = [Math.round(size.width * ratio), Math.round(size.height * ratio)];
    context.canvas.width = width;
    context.canvas.height = height;
    const span = (width / height) * TANK_HEIGHT;
    const tank = (tankRef.current ??= new Tank(span, tankVisits()));
    tank.resize(span);
    const painter = new Painter(pictures, width, height, tankWords(i18n.language));
    let counted = pageVisits();
    let countAt = 0;
    let bubbleAt = 0;
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      frame = requestAnimationFrame(loop);
      tank.update(Math.min(0.05, Math.max(0, now - last) / 1000));
      last = now;
      if (now > countAt) {
        countAt = now + COUNT_MS;
        if (counted !== pageVisits()) {
          counted = pageVisits();
          painter.words = tankWords(i18n.language);
        }
      }
      painter.draw(context, tank);
      if (now > bubbleAt) {
        bubbleAt = now + 180 + Math.random() * 900;
        if (!useSharewareStore.getState().settings.isTankMute) blip(tank.chest > 0 ? 0.05 : 0.025);
      }
    });
    tank.onEat = () => {
      if (!useSharewareStore.getState().settings.isTankMute) blip(0.07);
      if (tank.eaten === 1) tried('aquarium-nourrir');
    };
    return () => cancelAnimationFrame(frame);
  }, [pictures, size, isMinimized, i18n.language]);

  const placeOf = (event: React.MouseEvent) => {
    const { left, top, height } = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - left) / height) * TANK_HEIGHT, y: ((event.clientY - top) / height) * TANK_HEIGHT };
  };
  const tap = useCallback((at: { x: number; y: number }) => {
    clearTimeout(feeding.current);
    tankRef.current?.knock(at);
    if (!useSharewareStore.getState().settings.isTankMute) knock();
    tried('aquarium-vitre');
  }, []);
  const middle = () => ({ x: (tankRef.current?.width ?? 0) / 2, y: TANK_HEIGHT / 2 });
  const feed = (x: number) => tankRef.current?.feed(x);
  const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else stageRef.current?.requestFullscreen?.().catch(() => undefined);
  };
  const becomeSaver = () => {
    useDisplayStore.getState().change({ screensaver: 'aquarium' });
    setDialog('saver');
    tried('aquarium-veille');
  };
  useWindowKeys(windowId, { F2: () => feed(middle().x), F3: () => tap(middle()), F4: toggleFullScreen }, dialog === null);

  const count = population(visits).reduce((total, each) => total + each.count, 0);
  const needed = coming && formatNumber(nextSpecies(visits)!.from, i18n.language);
  return (
    <div className={styles.aquarium}>
      <MenuBar
        menus={[
          {
            label: t('menu.tank'),
            items: [
              { label: t('menu.feed'), info: 'F2', onClick: () => feed(middle().x) },
              { label: t('menu.knock'), info: 'F3', onClick: () => tap(middle()) },
              null,
              { label: t('menu.quit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          {
            label: t('menu.view'),
            items: [
              { label: t('menu.full'), info: 'F4', disabled: !document.fullscreenEnabled, onClick: toggleFullScreen },
              { label: t('menu.saver'), disabled: !isInstalled, onClick: becomeSaver },
              null,
              { label: t('menu.sound'), mark: !isMute && 'check', onClick: () => useSharewareStore.getState().change({ isTankMute: !isMute }) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div ref={stageRef} className={styles.stage}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('label')}
          onPointerMove={(event) => tankRef.current && (tankRef.current.pointer = { ...placeOf(event), still: 0 })}
          onPointerLeave={() => tankRef.current && (tankRef.current.pointer = null)}
          onClick={(event) => {
            const at = placeOf(event);
            clearTimeout(feeding.current);
            if (event.detail > 1) tap(at);
            else feeding.current = setTimeout(() => feed(at.x), DOUBLE_CLICK_MS);
          }}
        />
      </div>
      <WindowStatusBar>
        <StatusBarItem>
          {news ? t(`species.${news}.arrived`) : needed ? t('next', { who: t(`species.${coming}.next`), visits: needed + linkAfter(needed, i18n.language) }) : t('full')}
        </StatusBarItem>
        <StatusBarItem className={styles.count}>{t('count', { count })}</StatusBarItem>
      </WindowStatusBar>
      {dialog === 'saver' && (
        <MessageBox
          windowId={windowId}
          title={t('name')}
          icon="info"
          message={t('saverSet', { count: delay })}
          confirmLabel={tDialog('ok')}
          onConfirm={() => setDialog(null)}
          denyLabel={t('saverNow')}
          onDeny={() => useSystemStore.getState().previewScreensaver('aquarium')}
        />
      )}
      {dialog === 'about' && (
        <MessageBox windowId={windowId} title={t('menu.about')} icon="info" message={t('about', { version: sharewareOf('aquarium').version })} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} />
      )}
    </div>
  );
};
