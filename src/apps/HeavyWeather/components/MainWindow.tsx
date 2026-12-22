import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './heavyWeather.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { getWorkArea } from '@/common/utils/workArea';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { Game } from '../game';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../projection';
import { Renderer } from '../renderer';
import { addHighScore, highScoreRank, MAX_PLAYERS } from '../rules';
import { actionFor, useHeavyWeatherSettings, type Action } from '../settings';
import { HeavyWeatherSound } from '../sounds';
import { Panel } from './Panel';
import { KeysDialog, NameDialog, ScoresDialog, TextDialog } from './HeavyWeatherDialogs';

const PANEL_WIDTH = 190;
/** Au-delà (onglet ralenti), le temps du jeu s'étire plutôt que de sauter. */
const MAX_FRAME = 0.05;
/** Le panneau suit la partie sans redessiner React à chaque image. */
const PANEL_MS = 80;

type DialogName = 'keys' | 'scores' | 'rules' | 'about';

export const HeavyWeatherMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('HeavyWeather');
  const { t: tCommon } = useTranslation();
  const user = useCurrentUser();
  const { settings, change } = useHeavyWeatherSettings();
  const [dialog, setDialog] = useState<DialogName | null>(null);
  /** Joueurs dont le score entre au tableau et qui doivent encore signer. */
  const [signing, setSigning] = useState<number[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [version, setVersion] = useState(-1);
  const [scale, setScale] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const soundRef = useRef<HeavyWeatherSound | null>(null);
  const game = useMemo(() => {
    const created = new Game((sound, strength) => soundRef.current?.play(sound, strength));
    created.start(useHeavyWeatherSettings.getState().settings.players);
    return created;
  }, []);

  const isInFront = useWindowsStore((state) => state.windows.some(({ id, isActive, isMinimized }) => id === windowId && isActive && !isMinimized));
  const isRunning = isInFront && !isPaused && dialog === null && signing.length === 0;

  useEffect(() => {
    const sound = new HeavyWeatherSound();
    soundRef.current = sound;
    return () => {
      soundRef.current = null;
      sound.close();
    };
  }, []);
  useEffect(() => {
    if (!soundRef.current) return;
    soundRef.current.hasSounds = settings.hasSounds;
    soundRef.current.hasMusic = settings.hasMusic;
  }, [settings.hasSounds, settings.hasMusic]);

  // La fenêtre prend la taille de la table, si l'écran le permet, et reste entière à l'écran.
  useLayoutEffect(() => {
    const store = useWindowsStore.getState();
    const target = store.windows.find(({ id }) => id === windowId);
    const stage = stageRef.current;
    const frame = stage?.closest<HTMLElement>('[data-window-id]');
    if (!target || !stage || !frame) return;
    const area = getWorkArea();
    const width = Math.min(area.width, frame.offsetWidth - (rootRef.current?.clientWidth ?? 0) + VIEW_WIDTH + PANEL_WIDTH);
    const height = Math.min(area.height, frame.offsetHeight - stage.clientHeight + VIEW_HEIGHT);
    store.updateWindow(windowId, {
      size: { width, height },
      position: { x: Math.max(0, Math.min(target.position.x, area.width - width)), y: Math.max(0, Math.min(target.position.y, area.height - height)) },
    });
  }, [windowId]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => {
      if (stage.clientWidth > 0) setScale(Math.min(stage.clientWidth / VIEW_WIDTH, stage.clientHeight / VIEW_HEIGHT));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (scale <= 0 || !canvasRef.current) return;
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rendererRef.current = new Renderer(canvasRef.current, scale * window.devicePixelRatio, isCalm);
    rendererRef.current.draw(game);
  }, [scale, game]);

  const finish = useCallback(() => {
    const { highScores } = useHeavyWeatherSettings.getState().settings;
    setSigning(game.players.flatMap(({ score }, index) => (highScoreRank(highScores, score) >= 0 ? [index] : [])));
  }, [game]);

  // Le jeu n'avance que sous les yeux du joueur : fenêtre active, sans pause ni boîte ouverte.
  useEffect(() => {
    if (!isRunning) return;
    let frame = 0;
    let last = performance.now();
    let panelAt = 0;
    let shown = -1;
    let { phase } = game;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      game.advance(Math.min(MAX_FRAME, Math.max(0, now - last) / 1000));
      last = now;
      rendererRef.current?.draw(game);
      soundRef.current?.update();
      if (game.version !== shown && now - panelAt > PANEL_MS) {
        shown = game.version;
        panelAt = now;
        setVersion(shown);
      }
      if (game.phase !== phase) {
        phase = game.phase;
        if (phase === 'over') finish();
      }
    };
    frame = requestAnimationFrame(loop);
    const sound = soundRef.current;
    return () => {
      cancelAnimationFrame(frame);
      game.releaseControls();
      sound?.silence();
      rendererRef.current?.draw(game);
    };
  }, [isRunning, game, finish]);

  // L'onglet caché ou le navigateur quitté met en pause, comme une autre fenêtre du bureau.
  useEffect(() => {
    const pause = () => {
      if (game.phase === 'playing') setIsPaused(true);
    };
    const pauseHidden = () => document.hidden && pause();
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', pauseHidden);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', pauseHidden);
    };
  }, [game]);

  const act = useCallback(
    (action: Action, isDown: boolean) => {
      if (action === 'left' || action === 'right') game.setFlipper(action === 'left' ? 0 : 1, isDown);
      else if (action === 'plunger') game.setPlunger(isDown);
      else if (isDown) game.nudge({ nudgeLeft: -1, nudgeRight: 1, nudgeUp: 0 }[action], action === 'nudgeUp' ? -1 : 0);
    },
    [game]
  );

  useEffect(() => {
    if (!isRunning) return;
    const handle = (event: KeyboardEvent) => {
      const isDown = event.type === 'keydown';
      if (isDown && (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented)) return;
      // Menu déroulé : les flèches et les lettres sont pour lui.
      if (isDown && document.querySelector('[data-popup] [role="menuitem"]')) return;
      const action = actionFor(settings.keys, event.code);
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) act(action, isDown);
    };
    window.addEventListener('keydown', handle);
    window.addEventListener('keyup', handle);
    return () => {
      window.removeEventListener('keydown', handle);
      window.removeEventListener('keyup', handle);
    };
  }, [isRunning, settings.keys, act]);

  // Doigt ou souris : la moitié touchée lève son batteur, le bas tend le ressort.
  const pointers = useRef(new Map<number, Action>());
  const press = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    if (isPaused) {
      setIsPaused(false);
      return;
    }
    if (!isRunning) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    const action: Action = y > (game.isBallWaiting ? 0.75 : 0.9) ? 'plunger' : event.clientX < rect.left + rect.width / 2 ? 'left' : 'right';
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, action);
    act(action, true);
  };
  const release = (event: React.PointerEvent) => {
    const action = pointers.current.get(event.pointerId);
    pointers.current.delete(event.pointerId);
    if (action && ![...pointers.current.values()].includes(action)) act(action, false);
  };

  const newGame = (players = settings.players) => {
    game.start(players);
    setIsPaused(false);
    setVersion(game.version);
    rendererRef.current?.draw(game);
  };
  const togglePause = () => {
    if (game.phase !== 'over') setIsPaused(!isPaused);
  };
  const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else rootRef.current?.requestFullscreen?.().catch(() => undefined);
  };
  const open = (name: DialogName) => {
    // Les boîtes s'ouvrent sur le bureau : le plein écran les cacherait.
    if (document.fullscreenElement) void document.exitFullscreen();
    setDialog(name);
  };
  const close = () => setDialog(null);
  useEffect(() => {
    if (signing.length > 0 && document.fullscreenElement) void document.exitFullscreen();
  }, [signing]);

  useWindowKeys(windowId, { F2: () => newGame(), F3: togglePause, F4: toggleFullScreen, F8: () => open('keys') }, dialog === null && signing.length === 0);

  const sign = (name: string) => {
    const { highScores } = useHeavyWeatherSettings.getState().settings;
    change({ highScores: addHighScore(highScores, { name, score: game.players[signing[0]].score }) });
    const left = signing.slice(1).filter((index) => highScoreRank(useHeavyWeatherSettings.getState().settings.highScores, game.players[index].score) >= 0);
    setSigning(left);
    if (left.length === 0) setDialog('scores');
  };

  return (
    <div ref={rootRef} className={styles.heavyWeather} data-phase={game.phase} data-version={version}>
      <MenuBar
        menus={[
          {
            label: t('menu.game'),
            items: [
              { label: t('menu.new'), info: 'F2', onClick: () => newGame() },
              { label: t(isPaused ? 'menu.resume' : 'menu.pause'), info: 'F3', disabled: game.phase === 'over', onClick: togglePause },
              null,
              { label: t('menu.scores'), onClick: () => open('scores') },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          {
            label: t('menu.options'),
            items: [
              { label: t('menu.fullScreen'), info: 'F4', disabled: !document.fullscreenEnabled, onClick: toggleFullScreen },
              {
                label: t('menu.players'),
                items: Array.from({ length: MAX_PLAYERS }, (_, index) => ({
                  label: t('menu.player', { count: index + 1 }),
                  mark: settings.players === index + 1 && ('bullet' as const),
                  onClick: () => {
                    change({ players: index + 1 });
                    newGame(index + 1);
                  },
                })),
              },
              null,
              { label: t('menu.sounds'), mark: settings.hasSounds && 'check', onClick: () => change({ hasSounds: !settings.hasSounds }) },
              { label: t('menu.music'), mark: settings.hasMusic && 'check', onClick: () => change({ hasMusic: !settings.hasMusic }) },
              null,
              { label: t('menu.keys'), info: 'F8', onClick: () => open('keys') },
            ],
          },
          {
            label: tCommon('helpMenu'),
            items: [{ label: t('menu.rules'), onClick: () => open('rules') }, null, { label: t('menu.about'), onClick: () => open('about') }],
          },
        ]}
      />
      <div className={styles.body}>
        <div ref={stageRef} className={styles.stage}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={t('table')}
            style={{ width: VIEW_WIDTH * scale, height: VIEW_HEIGHT * scale }}
            onPointerDown={press}
            onPointerUp={release}
            onPointerCancel={release}
          />
          {isPaused && (
            <div className={styles.paused}>
              <strong>{t('paused')}</strong>
              {t('pausedHint')}
            </div>
          )}
        </div>
        <Panel game={game} version={version} />
      </div>

      {dialog === 'keys' && <KeysDialog windowId={windowId} onClose={close} />}
      {dialog === 'scores' && <ScoresDialog windowId={windowId} onClose={close} />}
      {dialog === 'rules' && (
        <TextDialog windowId={windowId} title={t('rules.title')} onClose={close}>
          <ul className={styles.rules}>
            {(t('rules.items', { returnObjects: true }) as string[]).map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </TextDialog>
      )}
      {dialog === 'about' && (
        <TextDialog windowId={windowId} title={t('menu.about')} onClose={close}>
          <h2 className={styles.aboutName}>{t('name')}</h2>
          <p>{t('about.text')}</p>
          <p>{t('about.music')}</p>
        </TextDialog>
      )}
      {signing.length > 0 && (
        <NameDialog
          key={signing[0]}
          windowId={windowId}
          player={signing[0]}
          score={game.players[signing[0]].score}
          defaultName={user?.name ?? tCommon('defaultUser')}
          onDone={sign}
        />
      )}
    </div>
  );
};
