import React from 'react';

/** Hauteurs communes au cadre et à ce qu'il porte. */
const LEFT = 88;
const RIGHT = 8;
const TOP = 37;
const BOTTOM = 59;
/** Départ de l'onglet bleu de droite, depuis le bord droit. */
const TAB = 231;
/** Fin du bandeau bleu des commandes. */
const LOBE = 378;

const Stops: React.FC<{ stops: [number, string][] }> = ({ stops }) => (
  <>
    {stops.map(([offset, color]) => (
      <stop key={offset} offset={offset} stopColor={color} />
    ))}
  </>
);

/**
 * Coque du lecteur en mode complet : colonne bleue, barres argentées, onglet
 * et bandeau des commandes. Dessinée à la taille de la fenêtre, elle déplace
 * celle-ci quand on la tire.
 */
export const PlayerFrame: React.FC<{ width: number; height: number; className: string }> = ({ width: w, height: h, className }) => {
  const tab = Math.max(LEFT + 4, w - TAB);
  const lobe = Math.min(LOBE, w - 12);
  const shell =
    `M0 45Q0 39 7 39H30C58 38 66 26 77 20Q84 15 91 15V${h - 90}H${lobe}V${h - 31}` +
    `C${lobe - 22} ${h - 27} ${lobe - 26} ${h - 12} ${lobe - 40} ${h - 4}Q${lobe - 47} ${h} ${lobe - 58} ${h}H154Q142 ${h} 134 ${h - 10}` +
    `L86 ${h - 58}C64 ${h - 80} 44 ${h - 83} 12 ${h - 85}Q0 ${h - 85} 0 ${h - 93}Z`;
  const right = `M${tab} ${TOP}V15C${tab + 10} 15 ${tab + 12} 12 ${tab + 15} 7Q${tab + 21} 0 ${tab + 32} 0H${w - 5}Q${w} 0 ${w} 6V49H${w - RIGHT}V${TOP}Z`;
  const screen = `M${LEFT} ${TOP}H${w - RIGHT}V${h - BOTTOM - 12}q0 12 -12 12H${LEFT + 13}q-13 0 -13 -13Z`;

  return (
    <svg className={className} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-drag-window="">
      <defs>
        <linearGradient id="wmp-column" x1="0" x2="88" gradientUnits="userSpaceOnUse">
          <Stops stops={[[0, '#5257b8'], [0.07, '#4a4fa0'], [0.24, '#4f5da6'], [0.5, '#5971b3'], [0.7, '#5e7bb7'], [1, '#5d78b5']]} />
        </linearGradient>
        <linearGradient id="wmp-lobe" x2="0" y1={h - 86} y2={h} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5d79b6" stopOpacity="0" />
          <Stops stops={[[0.32, '#6a8bd1'], [0.42, '#5f7cbb'], [0.58, '#5d79b6'], [0.69, '#5469ac'], [0.87, '#475399'], [1, '#393f85']]} />
        </linearGradient>
        <linearGradient id="wmp-tab" x2="0" y2={TOP} gradientUnits="userSpaceOnUse">
          <Stops stops={[[0, '#89b3ff'], [0.09, '#89b2ff'], [0.13, '#7396e3'], [0.18, '#6a8bd1'], [0.35, '#5d78b5'], [0.78, '#475397'], [0.86, '#4a559f'], [0.95, '#363b7c'], [1, '#282a5c']]} />
        </linearGradient>
        <linearGradient id="wmp-bar" x2="0" y1="15" y2={TOP} gradientUnits="userSpaceOnUse">
          <Stops stops={[[0, '#acacac'], [0.05, '#fff'], [0.18, '#fff'], [0.23, '#ececf9'], [0.36, '#c2c2cd'], [0.59, '#929298'], [0.68, '#808087'], [0.86, '#9d9da6'], [0.91, '#868690'], [1, '#585864']]} />
        </linearGradient>
        <linearGradient id="wmp-foot" x2="0" y1={h - BOTTOM} y2={h - 30} gradientUnits="userSpaceOnUse">
          <Stops stops={[[0, '#c3c3c3'], [0.04, '#fff'], [0.15, '#fff'], [0.18, '#ececf7'], [0.28, '#c2c2cd'], [0.48, '#bebec7'], [0.57, '#aeaeb7'], [0.76, '#89898d'], [0.93, '#9b9ba2'], [1, '#78788a']]} />
        </linearGradient>
        <linearGradient id="wmp-side" x1={w - RIGHT - 1} x2={w} gradientUnits="userSpaceOnUse">
          <Stops stops={[[0, '#a3a3a3'], [0.12, '#f8f8f8'], [0.3, '#cfcfda'], [0.5, '#bcbcc7'], [0.66, '#fefeff'], [0.8, '#b5b5bd'], [1, '#68686c']]} />
        </linearGradient>
        <clipPath id="wmp-shell">
          <path d={shell} />
        </clipPath>
      </defs>
      <path d={`M91 15H${tab + 1}V${TOP}H91Z`} fill="url(#wmp-bar)" />
      <path d={`M${lobe - 1} ${h - BOTTOM}H${w - RIGHT - 12}L${w - RIGHT} ${h - BOTTOM - 14}H${w}V${h - 35}Q${w} ${h - 30} ${w - 5} ${h - 30}H${lobe - 1}Z`} fill="url(#wmp-foot)" />
      <path d={`M${w - RIGHT - 1} 48H${w}V${h - 44}L${w - RIGHT - 1} ${h - BOTTOM}Z`} fill="url(#wmp-side)" />
      <path d={shell} fill="url(#wmp-column)" />
      <path d={shell} fill="url(#wmp-lobe)" />
      <path d={shell} fill="none" stroke="#7a8cf0" strokeWidth="7" clipPath="url(#wmp-shell)" opacity=".85" />
      <path d={right} fill="url(#wmp-tab)" />
      <path d={`M${w - 5} ${TOP - 2}V49`} stroke="#7ea4ec" strokeWidth="5" />
      <path d={`M${LEFT} 15V${h - 72}q0 13 13 13H${lobe}`} fill="none" stroke="#86adf7" strokeWidth="7" clipPath="url(#wmp-shell)" />
      <path d={`M${tab + 0.5} 16V${TOP}M${lobe - 0.5} ${h - BOTTOM}V${h - 31}`} stroke="#2d3050" opacity=".7" />
      <path d={screen} fill="#000" />
    </svg>
  );
};
