import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './workshop.module.scss';

import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Look, SKILLS } from '../../engine/catalog';
import { hasSkill, learn, looksOf, rebuild, visitsForXp, xpLeft, xpOf, xpToGain } from '../../engine/game';
import { change, saveGame, useHomePageStore } from '../../store';
import { amount, gameText, quantity } from '../../texts';

/** « Refaire tout le site » : ce qu'on y gagne, et les compétences que l'expérience achète. */
export const RebuildDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const [isSure, setIsSure] = useState(false);
  // L'expérience à gagner monte pendant qu'on hésite.
  useHomePageStore(({ game }) => `${xpToGain(game)} ${game.skills.length} ${game.look} ${game.rebuilds}`);
  const { game } = useHomePageStore.getState();
  const gain = xpToGain(game);
  const looks = looksOf(game);

  return (
    <Dialog windowId={windowId} title={gameText('rebuild.title')} onClose={onClose}>
      <div className={styles.rebuild}>
        <p><b>{gain > 0 ? gameText('rebuild.gain', { count: gain }) : gameText('rebuild.next', { visits: quantity(visitsForXp(xpOf(game.allTime) + 1) - game.allTime) })}</b></p>
        <p>{gameText('rebuild.warning')} {gameText('rebuild.bonus')}</p>
        <div className={styles.lookRow}>
          <b>{gameText('rebuild.skills')}</b>
          <span>{gameText('rebuild.xp', { total: amount(game.xp), left: amount(xpLeft(game)) })}</span>
        </div>
        <div className={styles.skills}>
          {SKILLS.map(({ id, price }) => {
            const isKnown = hasSkill(game, id);
            return (
              <button key={id} type="button" data-known={isKnown || undefined} aria-disabled={isKnown || price > xpLeft(game)} onClick={() => change((current) => learn(current, id))}>
                <b>{gameText(`skill.${id}.name`)}</b>
                <span>{isKnown ? gameText('rebuild.known') : gameText('rebuild.cost', { count: price })}</span>
                <p>{gameText(`skill.${id}.note`)}</p>
              </button>
            );
          })}
        </div>
        {looks.length > 1 && (
          <label className={styles.lookRow}>
            <span>{gameText('rebuild.look')}</span>
            <Select value={game.look} onChange={({ target }) => change((current) => ({ ...current, look: target.value as Look }))}>
              {looks.map((look) => <option key={look} value={look}>{gameText(`look.${look}`)}</option>)}
            </Select>
          </label>
        )}
        <div className={styles.dialogButtons}>
          <Button disabled={gain === 0} onClick={() => setIsSure(true)}>{gameText('rebuild.confirm')}</Button>
          <Button onClick={onClose}>{t('close')}</Button>
        </div>
      </div>
      {isSure && (
        <MessageBox
          windowId={windowId}
          title="Microsoft Internet Explorer"
          icon="question"
          message={gameText('rebuild.gain', { count: gain })}
          confirmLabel={t('ok')}
          cancelLabel={t('cancel')}
          onCancel={() => setIsSure(false)}
          onConfirm={() => {
            change(rebuild);
            saveGame();
            tried('page-perso-refaire');
            onClose();
          }}
        />
      )}
    </Dialog>
  );
};
