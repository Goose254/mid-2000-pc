import React from 'react';

/** Camembert « espace utilisé / espace libre » d'un lecteur. */
export const DiskPie: React.FC<{ used: number }> = ({ used }) => {
  const angle = used * 2 * Math.PI;
  const x = 60 + 50 * Math.cos(angle);
  const y = 30 + 24 * Math.sin(angle);
  const largeArc = used > 0.5 ? 1 : 0;
  return (
    <svg width="120" height="66" viewBox="0 0 120 66" aria-hidden="true">
      <path d="M10 30 v10 a50 24 0 0 0 100 0 v-10" fill="#9c009c" stroke="#000" strokeWidth="0.6" />
      {/* Tranche visible sur le devant : l'espace utilisé part de la droite, dans le sens des aiguilles. */}
      <path
        d={used >= 0.5 ? 'M10 30 v10 a50 24 0 0 0 100 0 v-10 a50 24 0 0 1 -100 0' : `M110 30 v10 A50 24 0 0 1 ${x} ${y + 10} v-10 A50 24 0 0 0 110 30`}
        fill="#00009c"
      />
      <ellipse cx="60" cy="30" rx="50" ry="24" fill="#ff00ff" stroke="#000" strokeWidth="0.6" />
      <path d={`M60 30 L110 30 A50 24 0 ${largeArc} 1 ${x} ${y} Z`} fill="#0000ff" stroke="#000" strokeWidth="0.6" />
    </svg>
  );
};
