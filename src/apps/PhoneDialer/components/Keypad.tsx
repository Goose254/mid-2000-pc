import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dialer.module.scss';

import KeyStrip from '@/assets/phone-dialer/keys.png';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import { playTone } from '../line';
import { KEYS, keyTone, type Key } from '../tones';

/** Les douze touches du téléphone ; chacune fait entendre sa tonalité. */
export const Keypad: React.FC<{ onKey?: (key: Key) => void }> = ({ onKey }) => {
  const { t } = useTranslation('PhoneDialer', { keyPrefix: 'keys' });
  return (
    <div role="group" aria-label={t('label')} className={styles.keypad}>
      {/* La bande d'images de `dialer.exe` suit le même ordre. */}
      {KEYS.map((key, index) => (
        <button
          key={key}
          type="button"
          tabIndex={-1}
          title={t(`key${index + 1}`)}
          // Le champ du numéro garde le clavier.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            playTone(keyTone(key), 0.2);
            onKey?.(key);
          }}
        >
          <StripIcon strip={KeyStrip} index={index} height={15} />
        </button>
      ))}
    </div>
  );
};
