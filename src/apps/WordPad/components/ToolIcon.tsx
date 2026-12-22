import React from 'react';

const stroke = { fill: 'none', stroke: '#000' };
const sheet = (
  <>
    <path d="M3.500 1.500h6l3 3v10h-9z" fill="url(#tool-paper)" stroke="#5b6a88" />
    <path d="M9.500 1.500v3h3z" fill="#c3d2ec" stroke="#5b6a88" strokeLinejoin="round" />
  </>
);

const lines = (widths: [number, number][]) => (
  <path d={widths.map(([start, end], index) => `M${start} ${3.5 + index * 3}H${end}`).join('')} {...stroke} strokeWidth="1.5" />
);

const ICONS = {
  new: sheet,
  open: (
    <>
      <path d="M1.500 13.500v-9.500q0-1 1-1h3l1.500 1.500h5.500v3.500" fill="#f2cf62" stroke="#8a6410" />
      <path d="M1.500 13.500l2.500-6h11.500l-2.500 6z" fill="url(#tool-folder)" stroke="#8a6410" strokeLinejoin="round" />
      <path d="M4.500 8.300h9.500" stroke="#fff" opacity=".8" />
    </>
  ),
  save: (
    <>
      <path d="M2.500 1.500h11q1 0 1 1v11q0 1-1 1h-10l-2-2v-10q0-1 1-1z" fill="url(#tool-blue)" stroke="#12256b" />
      <path d="M4 2h8v5.500H4z" fill="url(#tool-paper)" />
      <path d="M5 3.500h6M5 5.500h6" stroke="#9db2d8" />
      <path d="M4.500 9.500h7v5h-7z" fill="#dfe4ec" stroke="#12256b" strokeWidth=".7" />
      <path d="M8.700 10.500h1.600v3H8.700z" fill="#12256b" />
    </>
  ),
  print: (
    <>
      <path d="M4.500 1.500h6l1.500 1.500v4h-7.500z" fill="url(#tool-paper)" stroke="#5b6a88" />
      <path d="M2.500 6.500h11q1.500 0 1.500 1.500v4.500h-14V8q0-1.500 1.500-1.500z" fill="url(#tool-metal)" stroke="#5a5546" />
      <path d="M2 8h12" stroke="#fff" />
      <path d="M4 10.500h8v4H4z" fill="url(#tool-paper)" stroke="#5b6a88" />
      <path d="M5.500 12.500h5" stroke="#3f7bd0" />
      <circle cx="13" cy="9.300" r=".7" fill="#3fae2a" />
    </>
  ),
  preview: (
    <>
      {sheet}
      <circle cx="9.500" cy="8.500" r="3.300" fill="#d5eaff" stroke="#2c4d84" />
      <path d="M7.800 8q.5-1.500 1.900-1.600" fill="none" stroke="#fff" />
      <path d="M12 11l2.800 3.300" fill="none" stroke="#6b3f0e" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  find: (
    <>
      <path d="M1.500 13.500V9l2-6h2.500q1 0 1 1v9.500zM14.500 13.500V9l-2-6H10q-1 0-1 1v9.500z" fill="url(#tool-dark)" stroke="#1b2130" strokeLinejoin="round" />
      <path d="M6.500 6.500h3v3h-3z" fill="#8c98aa" stroke="#1b2130" />
      <path d="M3 9.500l1.300-4M10.500 5.500v4" stroke="#fff" opacity=".55" />
    </>
  ),
  cut: (
    <>
      <path d="M5.200 1.500l3.900 8.700M10.800 1.500L6.900 10.200" stroke="#4d5a72" strokeWidth="2" strokeLinecap="round" />
      <path d="M5.200 1.500l3.900 8.700M10.800 1.500L6.900 10.200" stroke="#dfe6f0" strokeWidth=".8" strokeLinecap="round" />
      <circle cx="4.500" cy="12" r="2.200" fill="none" stroke="#0e3483" strokeWidth="2" />
      <circle cx="11.500" cy="12" r="2.200" fill="none" stroke="#0e3483" strokeWidth="2" />
      <circle cx="4.500" cy="12" r="2.200" fill="none" stroke="#5a93ea" strokeWidth=".9" />
      <circle cx="11.500" cy="12" r="2.200" fill="none" stroke="#5a93ea" strokeWidth=".9" />
    </>
  ),
  copy: (
    <>
      <path d="M1.500 1.500h5.500l2 2v7h-7.500z" fill="url(#tool-paper)" stroke="#2f529c" />
      <path d="M3 5h4M3 7h4" stroke="#7fa3de" />
      <path d="M6.500 5.500h5.500l2.500 2.500v6.500h-8z" fill="url(#tool-paper)" stroke="#2f529c" />
      <path d="M12 5.500V8h2.500z" fill="#c3d2ec" stroke="#2f529c" strokeLinejoin="round" />
      <path d="M8 10h5M8 12h5" stroke="#7fa3de" />
    </>
  ),
  paste: (
    <>
      <rect x="1.500" y="2.500" width="10.500" height="12" rx="1" fill="url(#tool-wood)" stroke="#5a3c08" />
      <path d="M4 4V2.500h1.500q.2-1.500 1.300-1.500T8 2.500h1.500V4z" fill="url(#tool-metal)" stroke="#4d5a72" strokeLinejoin="round" />
      <path d="M6.500 6.500h5.500l2.500 2.500v5.500h-8z" fill="url(#tool-paper)" stroke="#2f529c" />
      <path d="M8 10.500h5M8 12.500h5" stroke="#7fa3de" />
    </>
  ),
  undo: (
    <>
      <path d="M3 6.500h6.500a3.800 3.800 0 010 7.500H6M6.300 2.800L2.500 6.500l3.800 3.700" fill="none" stroke="#0e3483" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 6.500h6.500a3.800 3.800 0 010 7.500H6M6.300 2.800L2.500 6.500l3.800 3.700" fill="none" stroke="#5a93ea" strokeWidth="1.200" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  date: (
    <>
      <path d="M1.500 3.500h13v11h-13z" fill="url(#tool-paper)" stroke="#5b6a88" />
      <path d="M1.500 3.500h13v3.500h-13z" fill="url(#tool-red)" stroke="#7a0d06" />
      <path d="M4.500 1.500v3M11.500 1.500v3" stroke="#4d5a72" strokeWidth="1.500" strokeLinecap="round" />
      <path d="M4 9.500h8M4 12h8" {...stroke} stroke="#6c86b4" strokeWidth="1.500" strokeDasharray="2 1" />
    </>
  ),
  bold: <text x="3" y="13" fontFamily="Times New Roman, serif" fontWeight="bold" fontSize="15">B</text>,
  italic: <text x="5" y="13" fontFamily="Times New Roman, serif" fontStyle="italic" fontWeight="bold" fontSize="15">I</text>,
  underline: (
    <>
      <text x="2.5" y="12" fontFamily="Times New Roman, serif" fontWeight="bold" fontSize="14">U</text>
      <path d="M2 14.5h12" {...stroke} />
    </>
  ),
  left: lines([[2, 14], [2, 10], [2, 14], [2, 8]]),
  center: lines([[2, 14], [4, 12], [2, 14], [5, 11]]),
  right: lines([[2, 14], [6, 14], [2, 14], [8, 14]]),
  bullets: (
    <>
      <circle cx="3" cy="4" r="1.5" />
      <circle cx="3" cy="11" r="1.5" />
      <path d="M7 3h7M7 5.5h5M7 10h7M7 12.5h5" {...stroke} />
    </>
  ),
};

const GRADIENTS = {
  paper: ['#ffffff', '#d3def2'],
  folder: ['#fff7c0', '#ffdc6b', '#e5ac2e'],
  blue: ['#9fc4ff', '#3f74dc', '#123a9c'],
  metal: ['#fdfcf6', '#bdb8a2'],
  dark: ['#8a94a6', '#2b3240'],
  wood: ['#f0c27a', '#a8702a'],
  red: ['#ff8a72', '#b8190e'],
};

export type ToolName = keyof typeof ICONS | 'color';

export const ToolIcon: React.FC<{ name: ToolName; color?: string }> = ({ name, color }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <defs>
      {Object.entries(GRADIENTS).map(([id, colors]) => (
        <linearGradient key={id} id={`tool-${id}`} x2=".8" y2="1">
          {colors.map((stop, index) => (
            <stop key={stop} offset={index / (colors.length - 1)} stopColor={stop} />
          ))}
        </linearGradient>
      ))}
    </defs>
    {name === 'color' ? (
      <>
        <text x="3" y="10.5" fontFamily="Times New Roman, serif" fontWeight="bold" fontSize="13">A</text>
        <path d="M1.5 12h13v3h-13z" fill={color} />
      </>
    ) : (
      ICONS[name]
    )}
  </svg>
);
