import React from 'react';
import Strip from '@/assets/emoticons.png';
import { EMOTICONS, type Emoticon as EmoticonName } from '../conversation';

const SIZE = 19;
const NAMES = Object.keys(EMOTICONS) as EmoticonName[];

/** Émoticône de MSN Messenger, prise dans la bande de Windows dans l'ordre de `EMOTICONS`. */
export const Emoticon: React.FC<{ name: EmoticonName; code: string }> = ({ name, code }) => (
  <span
    role="img"
    aria-label={code}
    style={{
      display: 'inline-block',
      width: SIZE,
      height: SIZE,
      verticalAlign: -5,
      background: `url("${Strip}") ${-NAMES.indexOf(name) * SIZE}px 0 no-repeat`,
    }}
  />
);
