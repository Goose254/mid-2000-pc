import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zone.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import Offer from '@/assets/zone/offer.gif';
import OfferLogo from '@/assets/zone/offer-logo.gif';
import SearchStrip from '@/assets/zone/search.png';
import Splash from '@/assets/zone/splash.png';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import type { Level, ZoneGame } from '../zoneSettings';
import { useDelay } from '../useDelay';
import { openZoneSite } from '../zoneSite';
import type { ZonePlayer } from './ZoneWindow';

/** Hauteur du bandeau ; chaque volet du CD vient dessous. */
const BANNER = 210;
const FRAMES = 29;
const FRAME_MS = 110;

const Banner: React.FC<{ game: ZoneGame }> = ({ game }) => {
  const { t } = useTranslation('ZoneGames');
  return (
    <At box={[9, 10, 380, 200]} className={styles.banner}>
      <img src={Splash} alt="" />
      <span className={styles.bannerName}>{t(`game.${game}`)}</span>
      <small>{t('setup.copyright')}</small>
    </At>
  );
};

/** Le « Z » qui tourne pendant la recherche. */
const Spinner: React.FC = () => {
  const [frame, setFrame] = useState(1);
  useEffect(() => {
    const timer = window.setInterval(() => setFrame((previous) => (previous + 1) % FRAMES), FRAME_MS);
    return () => window.clearInterval(timer);
  }, []);
  return <div style={{ width: 40, height: 40, background: `url(${SearchStrip}) ${-40 * frame}px 0` }} />;
};

interface SetupProps {
  windowId: string;
  game: ZoneGame;
  level: Level;
  isIntro?: boolean;
  onPlay?: (showsIntro: boolean) => void;
  onReady: () => void;
  onQuit: () => void;
}

/** Présentation du jeu, puis recherche des adversaires. */
export const Setup: React.FC<SetupProps> = ({ windowId, game, level, isIntro = false, onPlay, onReady, onQuit }) => {
  const { t } = useTranslation('ZoneGames');
  const [showsIntro, setShowsIntro] = useState(true);
  /** -1 : pas encore connecté ; ensuite, le nombre de joueurs trouvés. */
  const [found, setFound] = useState(-1);
  const [delay, setDelay] = useState(1200);
  const isMinimized = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isMinimized));
  const needed = game === 'spades' ? 3 : 1;
  const name = t(`game.${game}`);

  useDelay(found, isIntro || isMinimized ? null : delay, () => {
    if (found === needed) onReady();
    else {
      setFound(found + 1);
      setDelay(found + 1 === needed ? 700 : 600 + Math.random() * 1100);
    }
  });

  return (
    <Dialog windowId={windowId} title={name} onClose={onQuit}>
      <div data-page="">
        {isIntro ? (
          <DialogPage size={[398, BANNER + 158]}>
            <Banner game={game} />
            <At box={[10, BANNER + 10, 380, 26]}>{t('setup.intro1')}</At>
            <At box={[10, BANNER + 36, 380, 52]}>{t('setup.intro2')}</At>
            <At box={[10, BANNER + 94, 376, 26]}>{t('setup.intro3')}</At>
            <At box={[10, BANNER + 130, 135, 13]}>
              <Checkbox label={t('setup.showIntro')} checked={showsIntro} onChange={({ target }) => setShowsIntro(target.checked)} />
            </At>
            <At box={[150, BANNER + 124, 75, 23]}>
              <Button data-autofocus="" onClick={() => onPlay?.(showsIntro)}>
                {t('setup.play')}
              </Button>
            </At>
            <At box={[231, BANNER + 124, 75, 23]}>
              <Button onClick={onQuit}>{t('setup.quit')}</Button>
            </At>
            <At box={[312, BANNER + 124, 75, 23]}>
              <Button onClick={() => openHelp('games')}>{t('setup.help')}</Button>
            </At>
          </DialogPage>
        ) : (
          <DialogPage size={[398, BANNER + 132]}>
            <Banner game={game} />
            <At box={[10, BANNER + 10, 376, 26]}>
              <span role="status">{found < 0 ? t('setup.connecting') : t(needed === 3 ? 'setup.searchThree' : 'setup.searchOne', { name, level: t(`level.${level}`).trim() })}</span>
            </At>
            {[1, 2, 3].map((count) => found >= count && <At key={count} box={[87, BANNER + 27 + 15 * count, 300, 13]}>{t(`setup.found${count}`)}</At>)}
            <At box={[10, BANNER + 76, 40, 40]}>
              <Spinner />
            </At>
            <At box={[231, BANNER + 98, 75, 23]}>
              <Button onClick={onQuit}>{t('setup.quit')}</Button>
            </At>
            <At box={[312, BANNER + 98, 75, 23]}>
              <Button onClick={() => openHelp('games')}>{t('setup.help')}</Button>
            </At>
          </DialogPage>
        )}
      </div>
    </Dialog>
  );
};

interface PlayAgainProps {
  windowId: string;
  game: ZoneGame;
  players: ZonePlayer[];
  onAgain: () => void;
  onNew: () => void;
  onQuit: () => void;
}

/** Fin de partie : rejouer ensemble, ou chercher d'autres adversaires. */
export const PlayAgain: React.FC<PlayAgainProps> = ({ windowId, game, players, onAgain, onNew, onQuit }) => {
  const { t } = useTranslation('ZoneGames');
  const isPair = game === 'backgammon';
  const [isReady, setReady] = useState(false);
  /** Adversaires qui se sont décidés, dans l'ordre de la table. */
  const [decided, setDecided] = useState(0);
  const [willLeave] = useState(() => isPair && Math.random() < 0.15);
  const [delay, setDelay] = useState(2000);
  const rivals = players.length - 1;
  const hasLeft = willLeave && decided > 0;

  useDelay(decided, decided < rivals ? delay : null, () => {
    setDecided(decided + 1);
    setDelay(700 + Math.random() * 1500);
  });
  useDelay(isReady, isReady && decided === rivals && !hasLeft ? 600 : null, onAgain);

  return (
    <Dialog windowId={windowId} title={t(`game.${game}`)} onClose={onQuit}>
      <div data-page="">
        <DialogPage size={[398, BANNER + 132]}>
          <At box={[9, 10, 380, 200]} className={styles.offer}>
            <button type="button" aria-label={t('setup.offer')} style={{ backgroundImage: `url(${Offer})` }} onClick={openZoneSite}>
              <img src={OfferLogo} alt="" />
              {[1, 2, 3, 4].map((line) => (
                <span key={line} style={{ left: 168 - 40 * line, top: 91 + 19 * line }}>
                  {t(`setup.offer${line}`)}
                </span>
              ))}
            </button>
          </At>
          {hasLeft ? (
            <>
              <At box={[10, BANNER + 10, 256, 26]}>{t('setup.gone')}</At>
              <At box={[10, BANNER + 36, 256, 84]}>{t('setup.goneHint')}</At>
            </>
          ) : (
            <>
              <At box={[10, BANNER + 10, 256, 39]}>{isReady ? t(isPair ? 'setup.waitOne' : 'setup.waitMany') : t(isPair ? 'setup.againOne' : 'setup.againMany')}</At>
              {players.map(({ name }, index) => (
                <At key={index} box={[28, BANNER + 55 + 15 * index, 240, 13]} className={styles.decision}>
                  {index === 0 ? t(isReady ? 'setup.youReady' : 'setup.youDecide') : t(index <= decided ? 'setup.ready' : 'setup.deciding', { name })}
                </At>
              ))}
              <At box={[276, BANNER + 10, 111, 23]}>
                <Button data-autofocus="" disabled={isReady} onClick={() => setReady(true)}>
                  {t('setup.again')}
                </Button>
              </At>
            </>
          )}
          <At box={[276, BANNER + 39, 111, 23]}>
            <Button onClick={onNew}>{t(isPair ? 'setup.newOne' : 'setup.newMany')}</Button>
          </At>
          <At box={[276, BANNER + 68, 111, 23]}>
            <Button onClick={onQuit}>{t('setup.quit')}</Button>
          </At>
          <At box={[276, BANNER + 98, 111, 23]}>
            <Button onClick={() => openHelp('games')}>{t('setup.help')}</Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

/** « À propos », dans sa forme propre aux jeux de la Zone. */
export const AboutZone: React.FC<{ windowId: string; name: string; onClose: () => void }> = ({ windowId, name, onClose }) => {
  const { t } = useTranslation('ZoneGames');
  return (
    <Dialog windowId={windowId} title={t('menu.about', { name }).replace(/\.+$/, '')} onClose={onClose} onEnter={onClose}>
      <div data-page="">
        <DialogPage size={[447, 167]}>
          <At box={[10, 10, 220, 13]}>{t('about.product')}</At>
          <At box={[10, 24, 220, 13]}>{t('about.version')}</At>
          <At box={[10, 50, 224, 13]}>{t('about.copyright')}</At>
          <At box={[10, 65, 220, 13]}>{t('about.rights')}</At>
          <At box={[236, 11, 2, 143]} className={styles.divider} />
          <At box={[244, 11, 193, 148]} className={styles.warning}>
            {t('about.warning')}
          </At>
          <At box={[156, 132, 75, 23]}>
            <Button onClick={onClose}>OK</Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};
