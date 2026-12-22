import React from 'react';

const stroke = { fill: 'none', stroke: '#000' };
const sheet = <path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#000" />;

const lines = (widths: [number, number][]) => (
  <path d={widths.map(([start, end], index) => `M${start} ${3.5 + index * 3}H${end}`).join('')} {...stroke} strokeWidth="1.5" />
);

const ICONS = {
  new: sheet,
  open: (
    <>
      <path d="M1.5 13.5v-9h4l1.5 1.5h5v2" fill="#ffe680" stroke="#6b5410" />
      <path d="M1.5 13.5l2.5-5.5h11l-2.5 5.5z" fill="#ffd23e" stroke="#6b5410" />
    </>
  ),
  save: (
    <>
      <path d="M1.5 1.5h13v13h-11l-2-2z" fill="#4a5fc0" stroke="#101c50" />
      <path d="M4 2h8v5H4z" fill="#fff" />
      <path d="M5 10h6v4H5z" fill="#d8d8d8" />
      <path d="M8.5 11h1.5v3H8.5z" fill="#101c50" />
    </>
  ),
  print: (
    <>
      <path d="M4.5 1.5h7v5h-7z" fill="#fff" stroke="#000" />
      <path d="M1.5 6.5h13v6h-13z" fill="#d8d4c8" stroke="#000" />
      <path d="M4 10.5h8v4H4z" fill="#fff" stroke="#000" />
    </>
  ),
  preview: (
    <>
      {sheet}
      <circle cx="10" cy="9" r="3" fill="#cfe4ff" stroke="#000" />
      <path d="M12.5 11.5l2.5 3" {...stroke} strokeWidth="2" />
    </>
  ),
  find: (
    <>
      <path d="M2 14.5V8l2-5h2v11.5zM14 14.5V8l-2-5h-2v11.5z" fill="#333" stroke="#000" />
      <path d="M6 6.5h4v3H6z" fill="#777" stroke="#000" />
    </>
  ),
  cut: (
    <>
      <path d="M5 1.5l4 8.5M11 1.5L7 10" stroke="#555" strokeWidth="1.5" />
      <circle cx="4.5" cy="12" r="2.2" fill="none" stroke="#1c3fa8" strokeWidth="1.5" />
      <circle cx="11.5" cy="12" r="2.2" fill="none" stroke="#1c3fa8" strokeWidth="1.5" />
    </>
  ),
  copy: (
    <>
      <path d="M1.5 1.5h6l2 2v7h-8z" fill="#fff" stroke="#1c3fa8" />
      <path d="M6.5 5.5h6l2 2v7h-8z" fill="#fff" stroke="#1c3fa8" />
      <path d="M8 9.5h5M8 12h5" stroke="#1c3fa8" />
    </>
  ),
  paste: (
    <>
      <path d="M1.5 2.5h10v12h-10z" fill="#c89a4a" stroke="#5a3c08" />
      <path d="M4 1h5v3H4z" fill="#d8d8d8" stroke="#555" />
      <path d="M7.5 6.5h5l2 2v6h-7z" fill="#fff" stroke="#1c3fa8" />
    </>
  ),
  undo: <path d="M3 6.5h6.5a3.8 3.8 0 0 1 0 7.5H6M6 3L2.5 6.5 6 10" {...stroke} stroke="#1c3fa8" strokeWidth="1.8" />,
  date: (
    <>
      <path d="M1.5 3.5h13v11h-13z" fill="#fff" stroke="#000" />
      <path d="M2 4h12v3H2z" fill="#c8281c" />
      <path d="M4.5 1.5v3M11.5 1.5v3M4 9.5h8M4 12h8" {...stroke} strokeDasharray="2 1" />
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

export type ToolName = keyof typeof ICONS | 'color';

export const ToolIcon: React.FC<{ name: ToolName; color?: string }> = ({ name, color }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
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
