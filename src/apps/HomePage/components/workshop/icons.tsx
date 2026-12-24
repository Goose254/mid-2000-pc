/** Icônes de l'atelier, 24 pixels sur 24. */
import React from 'react';

import type { AddId, Upgrade } from '../../engine/catalog';

const ADD_ICONS: Record<AddId, React.ReactNode> = {
  star: <path d="M12 1.5l3.2 7 7.6.8-5.7 5.2 1.6 7.5L12 18.2 5.3 22l1.6-7.5L1.2 9.3l7.6-.8z" fill="#ffd21f" stroke="#a65b00" />,
  guestbook: (
    <>
      <path d="M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1z" fill="#fff" stroke="#7a3b12" strokeWidth="1.5" />
      <path d="M12 6v15M5 9l5 .8M5 12.5l5 .8M5 16l5 .8M19 9l-5 .8M19 12.5l-5 .8" stroke="#8a9cc0" fill="none" />
    </>
  ),
  construction: (
    <>
      <path d="M12 2 23 21H1z" fill="#ffd21f" stroke="#c8102e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M7 18l5-8 5 8z" fill="#222" />
    </>
  ),
  midi: <path d="M8 4l12-3v15.5a3.5 3 0 1 1-2-2.7V7l-8 2v10a3.5 3 0 1 1-2-2.7z" fill="#3f63d8" stroke="#1a2f7a" />,
  snow: (
    <>
      <circle cx="12" cy="12" r="11" fill="#bfe4ff" />
      <path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M9.5 4 12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5" stroke="#2470b8" strokeWidth="1.7" fill="none" />
    </>
  ),
  glitter: (
    <>
      <path d="M9 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ff7ad1" stroke="#a81f77" />
      <path d="M18 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM18 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#7ae9ff" stroke="#1c7f96" strokeWidth=".7" />
    </>
  ),
  poll: (
    <>
      <path d="M3 10h18v12H3z" fill="#d9e4fb" stroke="#3a4f8a" />
      <path d="M7 10V2h10v8" fill="#fff" stroke="#3a4f8a" />
      <path d="M9 5.5l2 2 4-4" fill="none" stroke="#1a8a1a" strokeWidth="2" />
      <path d="M6 13h12" stroke="#3a4f8a" strokeWidth="2" />
    </>
  ),
  banners: (
    <>
      <path d="M1 3h22v7H1z" fill="#3a6fe0" stroke="#1a2f7a" />
      <path d="M1 13h22v7H1z" fill="#d8402f" stroke="#7a0d0d" />
      <path d="M4 6.5h12M4 16.5h9" stroke="#fff" strokeWidth="2" />
    </>
  ),
  ring: (
    <>
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="#7a3cff" strokeWidth="2" />
      {[[12, 3.5], [19.5, 8], [19.5, 16], [12, 20.5], [4.5, 16], [4.5, 8]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.8" fill="#7dffd0" stroke="#17705a" />)}
    </>
  ),
  keywords: (
    <>
      <path d="M1 4h15v16H1z" fill="#fff" stroke="#889" />
      <path d="M4 8h9M4 11h6M4 14h8M4 17h5" stroke="#d5dae6" strokeWidth="1.5" />
      <circle cx="15" cy="12" r="5" fill="#cfe6ff99" stroke="#334" strokeWidth="1.5" />
      <path d="M18.5 16l4 5" stroke="#334" strokeWidth="2.5" />
    </>
  ),
  forum: (
    <>
      <path d="M2 2h15v10H9l-4 4v-4H2z" fill="#ffe14a" stroke="#8a6200" />
      <path d="M8 9h14v9h-2v4l-4-4H8z" fill="#8fd1ff" stroke="#1c5a8a" />
      <path d="M11 12h8M11 15h6" stroke="#1c5a8a" />
    </>
  ),
  lab: (
    <>
      <path d="M2 2h20v15H2z" fill="#e9e3d0" stroke="#8a826c" />
      <path d="M5 5h14v9H5z" fill="#1d0b5c" />
      <path d="M7 7.5h10M7 10.5h5" stroke="#ffe14a" strokeWidth="1.5" />
      <path d="M9 17h6l2 5H7z" fill="#cfc8b0" stroke="#8a826c" />
    </>
  ),
  frontpage: (
    <>
      <path d="M7 13 4 23l4-2 3 2 1-9zM17 13l3 10-4-2-3 2-1-9z" fill="#c8102e" />
      <circle cx="12" cy="9" r="7.5" fill="#ffd21f" stroke="#a65b00" />
      <path d="M10.5 6.5 12.5 5v8" fill="none" stroke="#a65b00" strokeWidth="2" />
    </>
  ),
  garage: (
    <>
      <path d="M6 1h12v21H6z" fill="#e6e0cd" stroke="#8a826c" />
      <path d="M8 4h8M8 7h8" stroke="#8a826c" strokeWidth="1.5" />
      <circle cx="10" cy="11" r="1.5" fill="#2fd52f" />
      <circle cx="14" cy="11" r="1.5" fill="#ffa51f" />
      <path d="M8 15h8M8 17h8M8 19h8" stroke="#b3ab93" />
    </>
  ),
  cable: (
    <>
      <path d="M1 3h22v18H1z" fill="#2b86c4" />
      <path d="M1 17q6-6 11-2t11-3" fill="none" stroke="#111" strokeWidth="3" />
      <path d="M3 11 9 7l5 1 4-3v5l3 2-9 1.5z" fill="#dfe7ec" stroke="#4b5f70" strokeWidth=".7" />
    </>
  ),
  satellite: (
    <g transform="rotate(-28 12 12)">
      <path d="M0 9h7v6H0zM17 9h7v6h-7z" fill="#2b55c8" stroke="#8fa8f0" />
      <path d="M8 7h8v10H8z" fill="#ffcf4a" stroke="#9c6a00" />
      <path d="M8 17q4 5 8 0z" fill="#fff" stroke="#8d95a5" />
    </g>
  ),
  y2k: (
    <>
      <path d="M2 4h20v18H2z" fill="#fff" stroke="#556" />
      <path d="M2 4h20v5H2z" fill="#c8102e" />
      <path d="M7 2v4M17 2v4" stroke="#334" strokeWidth="2" />
      <text x="12" y="19" textAnchor="middle" fontSize="10" fontWeight="bold" fontFamily="Courier New, monospace">00</text>
    </>
  ),
  internet2: (
    <>
      <circle cx="9" cy="9" r="7.5" fill="#4a9be8" stroke="#1a3f8a" />
      <path d="M4 6q3-3 6-2t2 4-4 3-3 4M12 13q2-2 4 0" fill="none" stroke="#37b53f" strokeWidth="2.5" />
      <circle cx="17" cy="17" r="6" fill="#ff9d1e" stroke="#8a3c00" />
      <path d="M13 15q2-2 4-1t1 3-2 3" fill="none" stroke="#ffe9a8" strokeWidth="2" />
    </>
  ),
};

const mouse = <path d="M12 2q7 0 7 9v3q0 8-7 8t-7-8v-3q0-9 7-9zM12 2v8M5 10h14" fill="#f4f4f0" stroke="#556" strokeWidth="1.5" />;
const badge = <path d="M12 1l9 3v7q0 8-9 12-9-4-9-12V4z M8 11l3 3 5-6" fill="#3fa84a" stroke="#fff" strokeWidth="1.5" />;
const megaphone = (
  <>
    <path d="M3 9h5l11-6v17L8 15H3z" fill="#ff7a1f" stroke="#7d3300" />
    <path d="M6 15l2 7h3l-2-6" fill="#ffb27a" stroke="#7d3300" />
    <path d="M21 9v5" stroke="#7d3300" strokeWidth="2" />
  </>
);
const popup = (
  <>
    <path d="M1 7h15v13H1z" fill="#fff" stroke="#1450c8" />
    <path d="M1 7h15v3H1z" fill="#1450c8" />
    <path d="M8 2h15v13H8z" fill="#ffe14a" stroke="#1450c8" />
    <path d="M8 2h15v3H8z" fill="#1450c8" />
    <path d="M12 10h7" stroke="#c8102e" strokeWidth="2" />
  </>
);
const finger = (
  <>
    <path d="M2 14h20v8H2z" fill="#d8d4c8" stroke="#667" />
    <path d="M9 11V3q0-2 2-2t2 2v7l5 2v4H8l-3-4 2-1z" fill="#ffd9b0" stroke="#8a5a30" />
  </>
);

/** L'icône de l'amélioration suit ce qu'elle change ; un palier garde celle de son ajout, avec son rang. */
const upgradeIcon = (upgrade: Upgrade): React.ReactNode => {
  switch (upgrade.type) {
    case 'tier':
      return (
        <>
          {ADD_ICONS[upgrade.add]}
          <path d="M13 13h11v11H13z" fill="#c8102e" stroke="#fff" />
          <text x="18.5" y="22" textAnchor="middle" fontSize="9" fontWeight="bold" fontFamily="Verdana, sans-serif" fill="#fff">{upgrade.tier + 1}</text>
        </>
      );
    case 'pair':
      return (
        <>
          <g transform="scale(.62)">{ADD_ICONS[upgrade.adds[0]]}</g>
          <g transform="translate(9 9) scale(.62)">{ADD_ICONS[upgrade.adds[1]]}</g>
        </>
      );
    case 'click':
    case 'share':
      return mouse;
    case 'auto':
      return finger;
    case 'moderator':
      return badge;
    case 'popups':
      return popup;
    case 'global':
      return megaphone;
  }
};

const Icon: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const AddIcon: React.FC<{ id: AddId }> = ({ id }) => <Icon>{ADD_ICONS[id]}</Icon>;
export const UpgradeIcon: React.FC<{ upgrade: Upgrade }> = ({ upgrade }) => <Icon>{upgradeIcon(upgrade)}</Icon>;

export const Cup: React.FC<{ isEarned: boolean }> = ({ isEarned }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path
      d="M4 1h8v5q0 4-4 4T4 6zM4 2.5H1.5Q1.5 6 4.5 6.5M12 2.5h2.5Q14.5 6 11.5 6.5M8 10v3M5 14.5h6"
      fill={isEarned ? '#ffd21f' : '#e3e8f2'}
      stroke={isEarned ? '#a65b00' : '#b5c0d6'}
      strokeWidth="1.3"
    />
  </svg>
);
