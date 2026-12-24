/** Dessins de la page perso, tous faits pour elle. */
import React from 'react';

export const Star: React.FC<{ size: number }> = ({ size }) => (
  <svg className="star" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 1l5.6 12.3L39 15l-9.8 9.2L31.8 38 20 31.2 8.2 38l2.6-13.8L1 15l13.4-1.7z" fill="#ffd21f" stroke="#a65b00" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M20 1l5.6 12.3L39 15l-19 5z" fill="#fff3a8" />
  </svg>
);

/** Panneau de travaux : l'ouvrier pellette le même tas depuis 1999. */
export const WorksSign: React.FC = () => (
  <svg className="sign" width="92" height="80" viewBox="0 0 120 104" aria-hidden="true">
    <path d="M60 8 112 97H8Z" fill="#ffd91a" stroke="#d8141b" strokeWidth="10" strokeLinejoin="round" />
    <path d="M72 91q7-18 17-18 9 0 14 18z" fill="#111" />
    <path d="M41 91l7-21 9 1 5 20h-7l-4-13-3 13z" fill="#111" />
    <path d="M47 72q-3-13 4-21 5-5 11 0l3 7-9 15z" fill="#111" />
    <circle cx="63" cy="43" r="6.5" fill="#111" />
    <g className="dig" fill="#111">
      <path d="M56 53l15 10-2.5 4-15-8z" />
      <path d="M41 79l33-19 1.8 3.2-33 19z" />
      <path d="M72 57l10-3 4 8-9 5z" />
    </g>
  </svg>
);

export const Cone: React.FC = () => (
  <svg width="22" height="27" viewBox="0 0 22 27" aria-hidden="true">
    <path d="M9 1h4l6 21H3z" fill="#ff6a13" />
    <path d="M7.5 6h7l1.2 4.2H6.3zM5.4 13.5h11.2l1.2 4.2H4.2z" fill="#fff" />
    <rect y="22" width="22" height="4.5" rx="1" fill="#c94a05" />
  </svg>
);

export type ScreenKind = 'page' | 'blue' | 'cards';

const Screen: React.FC<{ kind: ScreenKind }> = ({ kind }) => {
  if (kind === 'blue') return <path d="M10 7h44v31H10z M14 12h24M14 16h34M14 20h30M14 24h36M14 28h18" fill="#0000a8" stroke="#dfe4ff" strokeWidth="1.5" />;
  if (kind === 'cards')
    return (
      <>
        <path d="M10 7h44v31H10z" fill="#0a7a2f" />
        {[13, 21, 29, 37, 45].map((x, index) => (
          <path key={x} d={`M${x} ${10 + index * 2}h6v9h-6z`} fill="#fff" stroke="#555" strokeWidth=".6" />
        ))}
      </>
    );
  return (
    <>
      <path d="M10 7h44v31H10z" fill="#1d0b5c" />
      {['#ff3b3b', '#ff9d1e', '#fff200', '#4dff4d', '#2de2ff', '#ff5ec8'].map((color, index) => (
        <path key={color} d={`M${17 + index * 5} 11h4v4h-4z`} fill={color} />
      ))}
      <path d="M13 19h18v9H13zM34 19h17v9H34z" fill="#4a35b5" />
      <path d="M24 31h16v4H24z" fill="#000" />
      <path d="M26 33h12" stroke="#ff3b3b" strokeWidth="1.5" strokeDasharray="1.5 1" />
    </>
  );
};

/** Écran cathodique de la salle info. */
export const Monitor: React.FC<{ screen: ScreenKind }> = ({ screen }) => (
  <svg className="monitor" width="64" height="58" viewBox="0 0 64 58" aria-hidden="true">
    <path d="M22 46h20l4 10H18z" fill="#cfc8b0" stroke="#9d957e" />
    <rect x="3" y="1" width="58" height="46" rx="4" fill="#e9e3d0" stroke="#9d957e" />
    <rect x="8.5" y="5.5" width="47" height="34" rx="2" fill="#111" />
    <Screen kind={screen} />
    <path d="M12 9l14-1-13 15z" fill="#fff" opacity=".18" />
    <circle className="led" cx="54" cy="43.5" r="1.6" fill="#2fd52f" />
  </svg>
);

/** Le serveur : un PC beige posé entre les pneus et le congélateur. */
export const Tower: React.FC = () => (
  <svg className="tower" width="44" height="84" viewBox="0 0 44 84" aria-hidden="true">
    <rect x="1" y="1" width="42" height="80" rx="3" fill="#e6e0cd" stroke="#9d957e" />
    <path d="M6 6h32v8H6zM6 17h32v8H6z" fill="#d8d1ba" stroke="#9d957e" />
    <path d="M30 10h5M30 21h5" stroke="#8a826c" strokeWidth="2" />
    <path d="M10 30h24" stroke="#6b6555" strokeWidth="3" />
    <circle cx="13" cy="42" r="4.5" fill="#cfc8b0" stroke="#8a826c" />
    <rect className="led" x="23" y="40" width="6" height="3.5" fill="#2fd52f" />
    <rect className="led late" x="32" y="40" width="6" height="3.5" fill="#ffa51f" />
    <path d="M9 56h26M9 61h26M9 66h26M9 71h26M9 76h26" stroke="#b3ab93" strokeWidth="2" />
  </svg>
);

/** Le linge sèche dans l'air chaud du serveur. */
export const Laundry: React.FC = () => (
  <svg className="laundry" width="150" height="50" viewBox="0 0 150 50" aria-hidden="true">
    <path d="M0 5q75 12 150 0" fill="none" stroke="#c9b48a" strokeWidth="1.5" />
    <path className="cloth" d="M14 8l8 2 8-2 9 6-4 7-4-2v20H13V19l-4 2-4-7z" fill="#ff7ab8" stroke="#8c2f5d" />
    <path className="cloth late" d="M55 10h9v17q0 4 6 7-2 6-8 4-8-3-7-11z" fill="#fff" stroke="#8a8a8a" />
    <path className="cloth" d="M76 10h9v17q0 4 6 7-2 6-8 4-8-3-7-11z" fill="#fff" stroke="#8a8a8a" />
    <path className="cloth late" d="M104 9l27-3 3 38-10 1-4-22-4 23-10 1z" fill="#3f63b8" stroke="#1f3570" />
  </svg>
);

export const Shark: React.FC = () => (
  <svg width="110" height="46" viewBox="0 0 110 46" aria-hidden="true">
    <path d="M44 12 58 0q-1 8 6 14zM40 32l13 13q-3-8 4-12z" fill="#5c7183" />
    <path d="M3 23C18 10 40 9 56 12c16 2 28 6 38 8l13-14c-2 10-3 16 1 30L94 26c-14 5-34 10-52 9C26 34 12 30 3 23z" fill="#728b9f" />
    <path d="M3 23c9 7 23 11 39 12 18 1 34-3 46-7-24 2-60 2-74-4z" fill="#e3ebf0" />
    <path d="M33 16q-3 5 0 11M37.5 16q-3 5 0 11M42 16q-3 5 0 11" fill="none" stroke="#4b5f70" strokeWidth="1.2" />
    <path d="M9 26q8 4 15 1l-2 3-2-2-2 3-2-3-2 2-2-3z" fill="#fff" stroke="#4b5f70" strokeWidth=".6" />
    <circle cx="19" cy="18.5" r="2" fill="#111" />
    <circle cx="18.5" cy="18" r=".6" fill="#fff" />
  </svg>
);

export const Satellite: React.FC = () => (
  <svg width="64" height="34" viewBox="0 0 64 34" aria-hidden="true">
    <path d="M1 11h20v12H1zM43 11h20v12H43z" fill="#2b55c8" stroke="#c6d4ff" />
    <path d="M7.7 11v12M14.3 11v12M1 17h20M49.7 11v12M56.3 11v12M43 17h20" stroke="#c6d4ff" strokeWidth=".8" />
    <path d="M21 17h22" stroke="#9aa3b5" strokeWidth="2" />
    <path d="M26 9h12v16H26z" fill="#ffcf4a" stroke="#9c6a00" />
    <path d="M26 25q6 9 12 0z" fill="#eef1f7" stroke="#8d95a5" />
    <path d="M32 9V3" stroke="#9aa3b5" />
    <circle className="led" cx="32" cy="3" r="2" fill="#ff3b3b" />
  </svg>
);

export const Duck: React.FC<{ size?: number }> = ({ size = 60 }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 60 48" aria-hidden="true">
    <path d="M3 21q7 4 12 1 7-3 15-1 3-3 3-8a10.5 10.5 0 1 1 19 6q-3 4-1 9 1 17-22 17Q3 45 3 21z" fill="#ffd21f" stroke="#a65b00" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M52 9l7.5 3.5q-2 5-8 3.5z" fill="#ff7a1a" stroke="#a65b00" strokeLinejoin="round" />
    <path d="M12 27q9 6 20 1-2 11-11 10-7-1-9-11z" fill="#f2b20a" stroke="#a65b00" strokeLinejoin="round" />
    <circle cx="45" cy="10.5" r="2.2" fill="#111" />
    <circle cx="44.4" cy="9.9" r=".7" fill="#fff" />
  </svg>
);

export const Medal: React.FC = () => (
  <svg width="58" height="76" viewBox="0 0 58 76" aria-hidden="true">
    <path d="M14 40 6 74l11-6 7 7 5-28zM44 40l8 34-11-6-7 7-5-28z" fill="#c8102e" stroke="#7a0a1c" />
    <path
      d={`M${Array.from({ length: 36 }, (_, index) => {
        const radius = index % 2 ? 23 : 27.5;
        const angle = (index * Math.PI) / 18;
        return `${(29 + radius * Math.sin(angle)).toFixed(1)} ${(28 - radius * Math.cos(angle)).toFixed(1)}`;
      }).join('L')}z`}
      fill="#ffd21f"
      stroke="#a65b00"
    />
    <circle cx="29" cy="28" r="18" fill="#fff0a0" stroke="#c98a00" strokeWidth="1.5" />
    <path d="M25 20l6-4v24h-6V24l-4 2v-4z" fill="#a65b00" />
  </svg>
);

export const Potato: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 4Q6 0 11 2q5 2 4 7-1 6-7 6-7 0-7-5 0-4 2-6z" fill="#c79a5b" stroke="#7a5522" />
    <path d="M6 6h1M10 5h1M5 10h1M9 9h1M11 11h1M7 12h1" stroke="#7a5522" strokeWidth="1.5" />
    <path d="M5 3q3-1.5 5-.5" stroke="#e8c692" strokeWidth="1.5" fill="none" />
  </svg>
);
export const Picture: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true" fontFamily="Verdana, sans-serif" fontWeight="bold" textAnchor="middle">
    {children}
  </svg>
);

export const Disc: React.FC<{ color: string; children?: React.ReactNode }> = ({ color, children }) => (
  <Picture>
    <circle cx="22" cy="20" r="18" fill={color} stroke="#7d8797" />
    <path d="M22 20 35 8a18 18 0 0 1 5 9z" fill="#ff9ad5" opacity=".8" />
    <path d="M22 20 40 17a18 18 0 0 1-1 9z" fill="#ffe97a" opacity=".8" />
    <path d="M22 20 4 24a18 18 0 0 0 5 9z" fill="#8fe6ff" opacity=".8" />
    <circle cx="22" cy="20" r="5.5" fill="#eef2f7" stroke="#9aa3b5" />
    <circle cx="22" cy="20" r="2" fill="#555" />
    {children}
  </Picture>
);

export const Bat: React.FC = () => (
  <svg className="bat" width="52" height="26" viewBox="0 0 52 26" aria-hidden="true">
    <path className="wing" d="M24 12Q14 0 1 6q6 2 6 9 4-4 8 0 3-3 9 1z" fill="#1a1024" />
    <path className="wing" d="M28 12Q38 0 51 6q-6 2-6 9-4-4-8 0-3-3-9 1z" fill="#1a1024" />
    <path d="M22 8l1-5 3 3 3-3 1 5q3 9-4 14-7-5-4-14z" fill="#2b1a3a" />
    <path d="M24 10h1M27 10h1" stroke="#ffcf4a" strokeWidth="1.5" />
  </svg>
);

export const Pumpkin: React.FC = () => (
  <svg width="46" height="40" viewBox="0 0 46 40" aria-hidden="true">
    <path d="M22 8q-1-5 4-7l2 2q-3 2-2 6z" fill="#3f7a2c" />
    <ellipse cx="13" cy="23" rx="11" ry="15" fill="#f07b12" />
    <ellipse cx="33" cy="23" rx="11" ry="15" fill="#f07b12" />
    <ellipse cx="23" cy="23" rx="11" ry="16" fill="#ff9326" />
    <path className="glow" d="M12 19l6-5 2 6zM34 19l-6-5-2 6zM9 26l5 2 3-3 4 4 4-4 4 4 3-3 5-2q-3 10-14 10T9 26z" fill="#ffee7a" />
  </svg>
);

export const Fish: React.FC = () => (
  <svg width="52" height="26" viewBox="0 0 52 26" aria-hidden="true">
    <path d="M2 13Q14 0 34 9l12-8q-3 9 0 12-3 3 0 12l-12-8Q14 26 2 13z" fill="#fff" stroke="#333" strokeWidth="1.5" />
    <circle cx="11" cy="11" r="1.8" fill="#333" />
    <path d="M18 7q4 6 0 12M24 7q4 6 0 12M30 9q3 4 0 8" fill="none" stroke="#333" />
  </svg>
);
