import React from 'react';
import type { Emoticon as EmoticonName } from '../conversation';

const eyes = (
  <g fill="#3b2300">
    <ellipse cx="6.600" cy="7.500" rx="1.100" ry="1.700" />
    <ellipse cx="12.400" cy="7.500" rx="1.100" ry="1.700" />
  </g>
);
const line = { fill: 'none', stroke: '#3b2300', strokeWidth: 1.2, strokeLinecap: 'round' as const };

const FACES: Partial<Record<EmoticonName, React.ReactNode>> = {
  smile: (<>{eyes}<path d="M5 11.500q4.500 4.500 9 0" {...line} /></>),
  grin: (<>{eyes}<path d="M4.800 11h9.400q-.6 5-4.700 5t-4.700-5z" fill="#fff" stroke="#3b2300" /></>),
  wink: (<><ellipse cx="6.600" cy="7.500" rx="1.100" ry="1.700" fill="#3b2300" /><path d="M10.800 8q1.500-1.500 3.200 0M5 11.500q4.500 4.500 9 0" {...line} /></>),
  tongue: (<>{eyes}<path d="M5 11.500q4.500 3.500 9 0" {...line} /><path d="M9.500 13h3.300v1.700q-1.600 2.600-3.300 0z" fill="#e8455a" stroke="#8e1424" strokeWidth=".8" /></>),
  sad: (<>{eyes}<path d="M5.500 14.500q4-4 8 0" {...line} /></>),
  surprised: (<>{eyes}<ellipse cx="9.500" cy="13.200" rx="1.900" ry="2.300" fill="#8e1424" stroke="#3b2300" /></>),
  cool: (<><path d="M3 6h13l-.8 3.500q-2.700 1.500-4.200-1h-3q-1.500 2.500-4.200 1z" fill="#1a1a1a" /><path d="M5.500 12q4.500 3.500 8 0" {...line} /></>),
};

/** Émoticône jaune de MSN Messenger. */
export const Emoticon: React.FC<{ name: EmoticonName; code: string }> = ({ name, code }) => (
  <svg width="19" height="19" viewBox="0 0 19 19" role="img" aria-label={code} style={{ display: 'inline', verticalAlign: -5 }}>
    <defs>
      <radialGradient id="emoticon-face" cx=".35" cy=".3" r=".8">
        <stop offset="0" stopColor="#fffbc0" />
        <stop offset=".5" stopColor="#ffd93a" />
        <stop offset="1" stopColor="#e39a00" />
      </radialGradient>
      <linearGradient id="emoticon-heart" x2="0" y2="1">
        <stop offset="0" stopColor="#ff8a94" />
        <stop offset="1" stopColor="#c8102a" />
      </linearGradient>
    </defs>
    {name === 'heart' ? (
      <path d="M9.500 16.500Q2 11 2 6.500 2 3 5.500 3 8 3 9.500 5.500 11 3 13.500 3 17 3 17 6.500 17 11 9.500 16.500z" fill="url(#emoticon-heart)" stroke="#7d0818" />
    ) : name === 'yes' ? (
      <path d="M2.500 9h3.500l3-6.500q2.600.2 1.600 5.500h4.900q1.500.6.900 2l-1.300 5.500q-.6 1.300-2 1.300H7.500L6 16H2.500z" fill="url(#emoticon-face)" stroke="#9a6400" strokeLinejoin="round" />
    ) : (
      <>
        <circle cx="9.500" cy="9.500" r="8.300" fill="url(#emoticon-face)" stroke="#a86c00" />
        {FACES[name]}
      </>
    )}
  </svg>
);
