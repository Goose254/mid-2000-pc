import React from 'react';

export type CaseModel = 'black' | 'silver' | 'beige';

/** Façades vues de face ; `isLit` allume leur voyant. */
const FRONTS: Record<CaseModel, (isLit: boolean) => React.ReactNode> = {
  black: (isLit) => (
    <>
      <path d="M8 8h92l12 6v188H8z" fill="#0c0d0e" />
      <rect x="6" y="6" width="94" height="196" rx="5" fill="#2b2d31" stroke="#4b4f55" />
      <g stroke="#101113" fill="#3a3d42">
        <rect x="13" y="16" width="80" height="22" rx="1" />
        <rect x="13" y="42" width="80" height="17" rx="1" />
      </g>
      <path d="M18 24h70M28 51h50" stroke="#0a0a0b" strokeWidth="2" />
      <circle cx="53" cy="84" r="13" fill="#1a1b1d" stroke={isLit ? '#2f8fe0' : '#666b72'} strokeWidth="2" />
      <path d="M53 77v7M48.500 80a6 6 0 1 0 9 0" fill="none" stroke={isLit ? '#6fc3ff' : '#7d838b'} strokeWidth="2" strokeLinecap="round" />
      <path d="M22 116h62v70H22z" fill="#1b1c1f" />
      <g stroke="#3f4248" strokeWidth="3">{[0, 1, 2, 3, 4, 5, 6].map((row) => <path key={row} d={`M26 ${124 + row * 9}h54`} />)}</g>
    </>
  ),
  silver: (isLit) => (
    <>
      <path d="M8 8h92l12 6v188H8z" fill="#7c8793" />
      <rect x="6" y="6" width="94" height="196" rx="4" fill="#cfd6dd" stroke="#7c8793" />
      <path d="M9 9h12v190H9zM85 9h12v190H85z" fill="#e6eaee" />
      <g stroke="#8c97a3" fill="#dde2e7">
        <rect x="24" y="16" width="58" height="20" rx="2" />
        <rect x="24" y="40" width="58" height="20" rx="2" />
        <rect x="28" y="66" width="50" height="15" rx="2" />
      </g>
      <path d="M30 31h38M32 73h38" stroke="#39424c" strokeWidth="2" />
      <path d="M24 88h58v98q-29 14-58 0z" fill="#2f5f9e" stroke="#1f406d" />
      <path d="M26 90h54v34q-27 12-54 0z" fill="#5f93d3" />
      <circle cx="53" cy="106" r="8" fill="#e8edf2" stroke="#1f406d" />
      <circle cx="53" cy="106" r="3" fill={isLit ? '#7dff6a' : '#8b98a6'} />
      <g fill="#16304f">
        <rect x="37" y="150" width="10" height="5" />
        <rect x="51" y="150" width="10" height="5" />
        <circle cx="69" cy="152.500" r="2.500" />
      </g>
      <rect x="8" y="202" width="14" height="5" fill="#5b646e" />
      <rect x="84" y="202" width="14" height="5" fill="#5b646e" />
    </>
  ),
  beige: (isLit) => (
    <>
      <path d="M8 8h92l12 6v188H8z" fill="#8f866d" />
      <rect x="6" y="6" width="94" height="196" rx="3" fill="#dcd4b8" stroke="#8f866d" />
      <path d="M9 9h88v6H9z" fill="#efe9d3" />
      <g stroke="#9b9278" fill="#cfc6a8">
        <rect x="14" y="22" width="78" height="22" rx="1" />
        <rect x="14" y="48" width="78" height="22" rx="1" />
        <rect x="22" y="76" width="62" height="17" rx="1" />
      </g>
      <path d="M19 30h60M28 84h50" stroke="#2c2a22" strokeWidth="2" />
      <rect x="82" y="35" width="6" height="3" fill="#3c3a30" />
      <circle cx="28" cy="112" r="8" fill="#c8bf9f" stroke="#8b8268" />
      <circle cx="46" cy="112" r="4" fill="#c8bf9f" stroke="#8b8268" />
      <rect x="60" y="110" width="7" height="3" fill={isLit ? '#7dff6a' : '#37503a'} />
      <rect x="71" y="110" width="7" height="3" fill="#5a3a26" />
      <g stroke="#9b9278" strokeWidth="2">{[0, 1, 2, 3, 4, 5].map((row) => <path key={row} d={`M18 ${176 + row * 4}h70`} />)}</g>
      <g transform="rotate(-8 74 101)">
        <circle cx="82" cy="100" r="7.500" fill="#fff" stroke="#e0584a" strokeWidth="1.500" />
        <path d="m77.500 97-1-6 5 3h3l5-3-1 7q-1 5-5.500 5t-5.500-6z" fill="#333" />
      </g>
      <rect x="4" y="202" width="14" height="5" fill="#6b644f" />
      <rect x="90" y="202" width="14" height="5" fill="#6b644f" />
    </>
  ),
};

/** La tour d'un ordinateur de la maison. */
export const ComputerCase: React.FC<{ model: CaseModel; isLit?: boolean; height?: number }> = ({ model, isLit = false, height = 210 }) => (
  <svg viewBox="0 0 120 210" width={(height * 120) / 210} height={height} aria-hidden="true">
    {FRONTS[model](isLit)}
  </svg>
);
