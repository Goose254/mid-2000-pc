import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './heavyWeather.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { ACTIONS, bindKey, DEFAULT_KEYS, useHeavyWeatherSettings, type Action } from '../settings';

interface DialogProps {
  windowId: string;
  onClose: () => void;
}

/** Touches qui gardent leur rôle dans la boîte ou dans le jeu. */
const RESERVED = /^(Escape|Enter|Tab|F\d+|Alt|Control|Meta|OS|CapsLock|ContextMenu)/;

export const KeysDialog: React.FC<DialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('HeavyWeather');
  const { settings, change } = useHeavyWeatherSettings();
  const [keys, setKeys] = useState(settings.keys);
  const [waiting, setWaiting] = useState<Action | null>(null);

  useEffect(() => {
    if (!waiting) return;
    // En capture : la touche ne doit ni activer un bouton ni fermer la boîte.
    const listen = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setWaiting(null);
      if (RESERVED.test(event.code)) return;
      const label = event.code === 'Space' ? '' : event.key.length === 1 ? event.key.toUpperCase() : event.code;
      setKeys((current) => bindKey(current, waiting, { code: event.code, label }));
    };
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  }, [waiting]);

  return (
    <FormDialog windowId={windowId} title={t('keys.title')} onSubmit={() => change({ keys })} onClose={onClose}>
      <p className={styles.hint}>{t('keys.hint')}</p>
      <div className={styles.keys}>
        {ACTIONS.map((action) => (
          <React.Fragment key={action}>
            <span id={`heavy-weather-${action}`}>{t(`keys.${action}`)}</span>
            <Button aria-describedby={`heavy-weather-${action}`} data-action={action} onClick={() => setWaiting(action)}>
              {waiting === action ? t('keys.press') : keys[action].label || t('keys.space')}
            </Button>
          </React.Fragment>
        ))}
      </div>
      <p className={styles.hint}>{t('keys.arrows')}</p>
      <Button onClick={() => setKeys(DEFAULT_KEYS)}>{t('keys.default')}</Button>
    </FormDialog>
  );
};

export const ScoresDialog: React.FC<DialogProps> = ({ windowId, onClose }) => {
  const { t, i18n } = useTranslation('HeavyWeather');
  const { settings, change } = useHeavyWeatherSettings();
  return (
    <Dialog windowId={windowId} title={t('scores.title')} onClose={onClose} onEnter={onClose}>
      <div className={styles.sheet}>
        {settings.highScores.length === 0 ? (
          <p>{t('scores.empty')}</p>
        ) : (
          <table className={styles.scores}>
            <thead>
              <tr>
                <th>{t('scores.rank')}</th>
                <th>{t('scores.name')}</th>
                <th>{t('scores.score')}</th>
              </tr>
            </thead>
            <tbody>
              {settings.highScores.map(({ name, score }, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{name}</td>
                  <td>{score.toLocaleString(i18n.language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className={styles.buttons}>
          <Button data-autofocus onClick={onClose}>
            OK
          </Button>
          <Button disabled={settings.highScores.length === 0} onClick={() => change({ highScores: [] })}>
            {t('scores.clear')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};

export const NameDialog: React.FC<{ windowId: string; player: number; score: number; defaultName: string; onDone: (name: string) => void }> = ({
  windowId,
  player,
  score,
  defaultName,
  onDone,
}) => {
  const { t, i18n } = useTranslation('HeavyWeather');
  const [name, setName] = useState(defaultName);
  const done = () => onDone(name.trim() || defaultName);
  return (
    <Dialog windowId={windowId} title={t('scores.title')} onClose={done} onEnter={done}>
      <div className={styles.sheet}>
        <p>{t('scores.entry', { player: player + 1, score: score.toLocaleString(i18n.language) })}</p>
        <Input type="text" aria-label={t('scores.name')} maxLength={24} value={name} onFocus={(event) => event.target.select()} onChange={(event) => setName(event.target.value)} />
        <div className={styles.buttons}>
          <Button onClick={done}>OK</Button>
        </div>
      </div>
    </Dialog>
  );
};

/** Règles du jeu, ou « À propos ». */
export const TextDialog: React.FC<DialogProps & { title: string; children: React.ReactNode }> = ({ windowId, title, onClose, children }) => (
  <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={onClose}>
    <div className={styles.sheet}>
      {children}
      <div className={styles.buttons}>
        <Button onClick={onClose}>OK</Button>
      </div>
    </div>
  </Dialog>
);
