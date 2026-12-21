import React from 'react';

export type ViewerIconName =
  | 'previous' | 'next' | 'fit' | 'actualSize' | 'slideshow' | 'zoomIn' | 'zoomOut'
  | 'rotateRight' | 'rotateLeft' | 'delete' | 'copyTo' | 'edit' | 'play' | 'pause' | 'close';

const blue = { fill: '#3a78d8', stroke: '#1c3f86', strokeLinejoin: 'round' as const };
const lens = (
  <>
    <circle cx="8" cy="8" r="5.5" fill="#e4f2ff" stroke="#43608c" strokeWidth="1.5" />
    <path d="M12.3 12.3L17.5 17.5" stroke="#7a5a2c" strokeWidth="3" strokeLinecap="round" />
  </>
);
const photo = (
  <>
    <rect x="1.5" y="4" width="17" height="12" fill="#fff" stroke="#43608c" />
    <path d="M3 14.5l4.5-5 3.5 3.5 2.5-2 3.5 3.5z" fill="#4fa04a" />
    <path d="M3 5.5h14v3.5l-3.5 2-2.5 2-3.5-3.5L3 13z" fill="#8cc2f4" opacity=".8" />
  </>
);

const ICONS: Record<ViewerIconName, React.ReactNode> = {
  previous: <path d="M14 3v14L4 10z" {...blue} />,
  next: <path d="M6 3v14l10-7z" {...blue} />,
  fit: (
    <>
      {photo}
      <path d="M1 1h4M1 1v2M19 1h-4M19 1v2M1 19h4M1 19v-2M19 19h-4M19 19v-2" stroke="#c0392b" strokeWidth="1.5" fill="none" />
    </>
  ),
  actualSize: (
    <>
      <rect x="2.5" y="2.5" width="15" height="15" fill="#fff" stroke="#43608c" />
      <path d="M6 6.5v7M5 7.5l1-1M14 6.5v7M13 7.5l1-1M10 8.5v.8M10 11.5v.8" stroke="#1c3f86" strokeWidth="1.5" fill="none" />
    </>
  ),
  slideshow: (
    <>
      <rect x="1.5" y="2.5" width="17" height="11" rx="1" fill="#43608c" stroke="#1c3f86" />
      <rect x="3" y="4" width="14" height="8" fill="#cfe6ff" />
      <path d="M8 5.5v5l4.5-2.5z" fill="#2f8f3a" />
      <path d="M10 14v2M6 17.5l4-2 4 2" stroke="#1c3f86" fill="none" strokeWidth="1.5" />
    </>
  ),
  zoomIn: <>{lens}<path d="M8 5.5v5M5.5 8h5" stroke="#1c3f86" strokeWidth="1.5" /></>,
  zoomOut: <>{lens}<path d="M5.5 8h5" stroke="#1c3f86" strokeWidth="1.5" /></>,
  rotateRight: <path d="M4 16A7 7 0 1 1 15 8.5h3L13.5 13 9 8.5h3A4 4 0 1 0 6.5 13z" {...blue} />,
  rotateLeft: <path d="M16 16A7 7 0 1 0 5 8.5H2L6.5 13 11 8.5H8A4 4 0 1 1 13.5 13z" {...blue} />,
  delete: <path d="M4 2l6 5.5L16 2l2 2-5.5 6L18 16l-2 2-6-5.5L4 18l-2-2 5.5-6L2 4z" fill="#d8322a" stroke="#8c1510" />,
  copyTo: (
    <>
      <path d="M2.5 2.5h11l3 3v12h-14z" fill="#4a78c8" stroke="#1c3f86" />
      <rect x="5" y="3" width="7" height="5" fill="#dfe8f6" />
      <rect x="5" y="11" width="9" height="6" fill="#fff" />
    </>
  ),
  edit: (
    <>
      <rect x="2" y="4" width="13" height="13" fill="#fff" stroke="#43608c" />
      <path d="M7 13l1-3 8-8 2 2-8 8z" fill="#ffd040" stroke="#5c4a12" />
    </>
  ),
  play: <path d="M6 3v14l10-7z" {...blue} />,
  pause: <path d="M5 3h3.5v14H5zM11.5 3H15v14h-3.5z" {...blue} />,
  close: <path d="M4 2l6 5.5L16 2l2 2-5.5 6L18 16l-2 2-6-5.5L4 18l-2-2 5.5-6L2 4z" {...blue} />,
};

export const ViewerIcon: React.FC<{ name: ViewerIconName }> = ({ name }) => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    {ICONS[name]}
  </svg>
);
