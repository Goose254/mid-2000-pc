import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './backgammon.module.scss';

import GameArt from '@/assets/zone/backgammon-game.png';
import LostArt from '@/assets/zone/backgammon-lost.png';
import WonArt from '@/assets/zone/backgammon-won.png';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { GAME_AT, MATCH_AT } from '../backgammonLayout';
import { place } from '../placement';

/** « Doubler la mise » : fermer la boîte n'est pas répondre. */
export const DoubleDialog: React.FC<{ windowId: string; points: number; onAnswer: (accepts: boolean) => void }> = ({ windowId, points, onAnswer }) => {
  const { t } = useTranslation('ZoneGames');
  return (
    <Dialog windowId={windowId} title={t('backgammon.doubleTitle')} onClose={() => undefined}>
      <div data-page="">
        <DialogPage size={[304, 94]}>
          <At box={[10, 11, 284, 39]}>{t('backgammon.doubleText', { points })}</At>
          <At box={[39, 60, 100, 23]}>
            <Button onClick={() => onAnswer(true)}>{t('backgammon.accept')}</Button>
          </At>
          <At box={[166, 60, 99, 23]}>
            <Button onClick={() => onAnswer(false)}>{t('backgammon.resign')}</Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

export const ResignDialog: React.FC<{ windowId: string; cube: number; onChoose: (kind: 1 | 2 | 3) => void; onClose: () => void }> = ({ windowId, cube, onChoose, onClose }) => {
  const { t } = useTranslation('ZoneGames');
  return (
    <Dialog windowId={windowId} title={t('backgammon.resignTitle')} onClose={onClose}>
      <div data-page="">
        <DialogPage size={[314, 167]}>
          <PageGroup box={[10, 3, 292, 120]} label="">
            <At box={[22, 21, 120, 44]}>{t('backgammon.resignText')}</At>
            {([1, 2, 3] as const).map((kind) => (
              <At key={kind} box={[162, 21 + 34 * (kind - 1), 128, 23]}>
                <Button onClick={() => onChoose(kind)}>{t(`backgammon.concede.${kind}`, { points: cube * kind })}</Button>
              </At>
            ))}
          </PageGroup>
          <At box={[96, 133, 128, 23]}>
            <Button data-autofocus="" onClick={onClose}>
              {t('backgammon.cancel')}
            </Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

export const AcceptResignDialog: React.FC<{ windowId: string; points: number; onAnswer: (accepts: boolean) => void }> = ({ windowId, points, onAnswer }) => {
  const { t } = useTranslation('ZoneGames');
  return (
    <Dialog windowId={windowId} title={t('backgammon.acceptTitle')} onClose={() => onAnswer(false)}>
      <div data-page="">
        <DialogPage size={[256, 94]}>
          <At box={[15, 16, 226, 34]}>{t('backgammon.acceptText', { points })}</At>
          <At box={[44, 60, 75, 23]}>
            <Button onClick={() => onAnswer(true)}>{t('backgammon.accept')}</Button>
          </At>
          <At box={[140, 60, 75, 23]}>
            <Button onClick={() => onAnswer(false)}>{t('backgammon.reject')}</Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

/** Panneau de fin de partie, dans la moitié droite du plateau, ou de fin de match. */
export const GameOver: React.FC<{ isMatch: boolean; isWon: boolean; points: number; onClose: () => void }> = ({ isMatch, isWon, points, onClose }) => {
  const { t } = useTranslation('ZoneGames');
  if (!isMatch) {
    return (
      <div role="status" className={styles.game} style={{ ...place([GAME_AT[0], GAME_AT[1], GAME_AT[0] + 234, GAME_AT[1] + 109]), backgroundImage: `url(${GameArt})` }} onClick={onClose}>
        <b style={place([32, 27, 160, 60])}>{t(isWon ? 'backgammon.gameWon' : 'backgammon.gameLost')}</b>
        <span style={place([80, 68, 225, 99])}>{t(isWon ? 'backgammon.pointsWon' : 'backgammon.pointsLost', { points })}</span>
      </div>
    );
  }
  return (
    <div role="status" className={styles.matchOver} style={{ ...place([MATCH_AT[0], MATCH_AT[1], MATCH_AT[0] + 310, MATCH_AT[1] + 179]), backgroundImage: `url(${isWon ? WonArt : LostArt})` }}>
      <b style={place([17, 58, 293, 90])}>{t('backgammon.matchTitle')}</b>
      <b className={isWon ? styles.won : styles.lost} style={place([143, 127, 295, 147])}>
        {t(isWon ? 'backgammon.matchWon' : 'backgammon.matchLost')}
      </b>
      <button type="button" aria-label={t('spades.close')} style={place([290, 5, 304, 19])} onClick={onClose} />
    </div>
  );
};
