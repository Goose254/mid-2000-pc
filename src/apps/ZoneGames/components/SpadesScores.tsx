import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './spades.module.scss';

import BagIcon from '@/assets/zone/spades-bag.png';
import GameArt from '@/assets/zone/spades-game.png';
import HandArt from '@/assets/zone/spades-hand.png';
import MadeIcon from '@/assets/zone/spades-made.png';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { DOUBLE_NIL, HandRecord, SpadesGame, winnerOf } from '../spades';
import * as layout from '../spadesLayout';
import { useDelay } from '../useDelay';
import { place } from '../placement';
import type { ZonePlayer } from './ZoneWindow';

/** Sans réponse, un compte se referme de lui-même. */
const PANEL_MS = 12000;

interface PanelProps {
  windowId: string;
  size: readonly [number, number];
  title: string;
  art: string;
  titleAt: readonly [number, number, number, number];
  closeAt: readonly [number, number, number, number];
  isPaused: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Panneau rouge posé au milieu de la table ; Échap ou sa croix le ferment. */
const Panel: React.FC<PanelProps> = ({ windowId, size: [width, height], title, art, titleAt, closeAt, isPaused, onClose, children }) => {
  const { t } = useTranslation('ZoneGames');
  useWindowKeys(windowId, { Escape: onClose, Enter: onClose }, !isPaused);
  useDelay(art, isPaused ? null : PANEL_MS, onClose);
  return (
    <div
      role="dialog"
      aria-label={title}
      className={styles.panel}
      style={{ left: Math.floor((layout.SIZE[0] - width) / 2), top: Math.floor((layout.SIZE[1] - height) / 2), width, height, backgroundImage: `url(${art})` }}
    >
      <b className={styles.panelTitle} style={place(titleAt)}>
        {title}
      </b>
      <button type="button" aria-label={t('spades.close')} style={place(closeAt)} onClick={onClose} />
      {children}
    </div>
  );
};

interface ScoreProps {
  windowId: string;
  /** Couleur de l'équipe d'un siège : jaune (0) ou bleue (1). */
  colorOf: (seat: number) => 0 | 1;
  onClose: () => void;
}

/** Compte d'une levée, une colonne par équipe. */
export const HandPanel: React.FC<ScoreProps & { record: HandRecord; isPaused: boolean }> = ({ record, colorOf, ...panel }) => {
  const { t } = useTranslation('ZoneGames');
  const rows = Object.keys(layout.HAND_ROWS) as (keyof typeof layout.HAND_ROWS)[];
  return (
    <Panel {...panel} size={layout.HAND_PANEL.size} title={t('spades.handTitle')} art={HandArt} titleAt={layout.HAND_PANEL.title} closeAt={layout.HAND_PANEL.close}>
      {rows.map((row) => (
        <span key={row} style={place([38, layout.HAND_ROWS[row], 214, layout.HAND_ROWS[row] + 16])}>
          {t(`spades.row.${row}`)}
        </span>
      ))}
      {([0, 1] as const).map((color) => {
        const team = record.teams[colorOf(0) === color ? 0 : 1];
        return (
          <React.Fragment key={color}>
            <b className={styles.center} style={place(layout.HAND_PANEL.teams[color])}>
              {t(`spades.team.${color}`)}
            </b>
            {rows.map((row) => (
              <span key={row} className={styles.center} style={place([layout.HAND_COLUMNS[color], layout.HAND_ROWS[row], layout.HAND_COLUMNS[color] + 52, layout.HAND_ROWS[row] + 16])}>
                {row === 'tricks' ? `${team.tricks} / ${team.bid}` : team[row]}
              </span>
            ))}
          </React.Fragment>
        );
      })}
    </Panel>
  );
};

/** Fin de partie : les vainqueurs au-dessus. */
export const GamePanel: React.FC<ScoreProps & { game: SpadesGame; players: ZonePlayer[]; isPaused: boolean }> = ({ game, players, colorOf, ...panel }) => {
  const { t } = useTranslation('ZoneGames');
  const winner = winnerOf(game.scores) ?? 0;
  return (
    <Panel {...panel} size={layout.GAME_PANEL.size} title={t('spades.gameTitle')} art={GameArt} titleAt={layout.GAME_PANEL.title} closeAt={layout.GAME_PANEL.close}>
      {layout.GAME_PANEL.teams.map((at, rank) => {
        const team = rank === 0 ? winner : 1 - winner;
        return (
          <React.Fragment key={rank}>
            <span style={place(at.name)}>{t(`spades.team.${colorOf(team)}`)}</span>
            {at.players.map((box, index) => (
              <span key={index} style={place(box)}>
                {players[team + index * 2].name}
              </span>
            ))}
            <span className={styles.right} style={place(at.score)}>
              {game.scores[team]}
            </span>
          </React.Fragment>
        );
      })}
    </Panel>
  );
};

/** « Rappel des scores » : une liste par équipe, une rangée par levée. */
export const ScoreHistory: React.FC<ScoreProps & { game: SpadesGame; players: ZonePlayer[] }> = ({ windowId, game, players, colorOf, onClose }) => {
  const { t } = useTranslation('ZoneGames');
  const bidText = (bid: number) => (bid === DOUBLE_NIL ? '00' : String(bid));
  return (
    <Dialog windowId={windowId} title={t('spades.historyTitle')} onClose={onClose} onEnter={onClose}>
      <div data-page="">
        <DialogPage size={[326, 302]}>
          {([0, 1] as const).map((color) => {
            const team = colorOf(0) === color ? 0 : 1;
            let total = 0;
            return (
              <React.Fragment key={color}>
                <At box={[10, color === 0 ? 11 : 124, 207, 13]}>{t(`spades.list.${color}`)}</At>
                <At box={[10, color === 0 ? 28 : 140, 304, 89]} className={styles.history}>
                  <table aria-label={t(`spades.list.${color}`)}>
                    <colgroup>
                      {[60, 75, 75, 32, 60].map((width, index) => (
                        <col key={index} style={{ width }} />
                      ))}
                    </colgroup>
                    <thead>
                      <tr>
                        <th>{t('spades.hand')}</th>
                        <th>{players[team].name}</th>
                        <th>{players[team + 2].name}</th>
                        <th>
                          <img src={BagIcon} alt={t('spades.bagPoints')} />
                        </th>
                        <th>{t('spades.total')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {game.history.map(({ bids, taken, teams }, index) => {
                        total += teams[team].total;
                        return (
                          <tr key={index}>
                            <td>
                              {teams[team].contract >= 0 && teams[team].nil >= 0 ? <img src={MadeIcon} alt={t('spades.won')} /> : <i />}
                              {index + 1}
                            </td>
                            {[team, team + 2].map((seat) => (
                              <td key={seat}>{`${taken[seat]} / ${bidText(bids[seat])}`}</td>
                            ))}
                            <td>{teams[team].bags}</td>
                            <td>{total}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </At>
              </React.Fragment>
            );
          })}
          <At box={[12, 238, 16, 16]}>
            <img src={MadeIcon} alt="" />
          </At>
          <At box={[32, 239, 160, 13]}>{t('spades.won')}</At>
          <At box={[12, 257, 16, 16]}>
            <img src={BagIcon} alt="" />
          </At>
          <At box={[32, 258, 160, 13]}>{t('spades.bagPoints')}</At>
          <At box={[10, 278, 240, 15]}>{t('spades.historyHint')}</At>
          <At box={[253, 268, 63, 23]}>
            <Button data-autofocus="" onClick={onClose}>
              {t('spades.close')}
            </Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};
