import React from 'react';

const TICKS = Array.from({ length: 60 }, (_, index) => index);
const CENTER = { x: 69, y: 70 };
const RADIUS = 61;

const at = (turns: number, length: number) => ({
  x: CENTER.x + length * Math.sin(turns * 2 * Math.PI),
  y: CENTER.y - length * Math.cos(turns * 2 * Math.PI),
});

/** Aiguille en losange étiré : une longue pointe, une courte queue. */
const hand = (turns: number, length: number, width: number): string =>
  [at(turns, length), at(turns + 0.25, width), at(turns, -length / 4), at(turns - 0.25, width)].map(({ x, y }) => `${x},${y}`).join(' ');

/** Pendule à aiguilles de « Date et heure », dessinée sans lissage comme sous Windows. */
export const AnalogClock: React.FC<{ date: Date }> = ({ date }) => {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;
  const hands = [hand(hours / 12, 36, 5), hand(minutes / 60, 48, 5)];
  const tip = at(seconds / 60, 49);
  return (
    <svg width="138" height="140" viewBox="0 0 138 140" shapeRendering="crispEdges" aria-hidden="true">
      {TICKS.map((tick) => {
        const { x, y } = at(tick / 60, RADIUS);
        const [left, top] = [Math.round(x), Math.round(y)];
        if (tick % 5 > 0) return <path key={tick} d={`M${left - 1} ${top - 1}h2v2h-2z`} fill="#aca899" />;
        return (
          <g key={tick}>
            <path d={`M${left - 2} ${top - 2}h4v4h-4z`} fill="#000" />
            <path d={`M${left - 2} ${top - 2}h3v3h-3z`} fill="#0ff" />
            <path d={`M${left - 1} ${top - 1}h2v2h-2z`} fill="#008080" />
          </g>
        );
      })}
      {hands.map((points) => (
        <React.Fragment key={points}>
          <polygon points={points} fill="#aca899" transform="translate(2 2)" />
          <polygon points={points} fill="#fff" transform="translate(-1 -1)" />
          <polygon points={points} fill="#008080" />
        </React.Fragment>
      ))}
      <line x1={CENTER.x} y1={CENTER.y} x2={tip.x} y2={tip.y} stroke="#000" />
    </svg>
  );
};
