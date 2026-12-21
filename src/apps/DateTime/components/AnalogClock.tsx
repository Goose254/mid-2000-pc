import React from 'react';

const HOURS = Array.from({ length: 12 }, (_, index) => index);

const hand = (turns: number, length: number) => {
  const angle = turns * 2 * Math.PI;
  return { x1: 60, y1: 60, x2: 60 + length * Math.sin(angle), y2: 60 - length * Math.cos(angle) };
};

/** Pendule à aiguilles de « Date et heure ». */
export const AnalogClock: React.FC<{ date: Date }> = ({ date }) => {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;
  return (
    <svg width="124" height="124" viewBox="0 0 120 120" aria-hidden="true">
      {HOURS.map((hour) => {
        const angle = (hour / 12) * 2 * Math.PI;
        const isQuarter = hour % 3 === 0;
        return (
          <rect
            key={hour}
            x={60 + 52 * Math.sin(angle) - (isQuarter ? 3 : 1.5)}
            y={60 - 52 * Math.cos(angle) - (isQuarter ? 3 : 1.5)}
            width={isQuarter ? 6 : 3}
            height={isQuarter ? 6 : 3}
            fill="#1a9a9a"
            stroke="#0c5a5a"
            strokeWidth="0.5"
          />
        );
      })}
      <line {...hand(hours / 12, 28)} stroke="#0c5a5a" strokeWidth="5" strokeLinecap="round" />
      <line {...hand(minutes / 60, 42)} stroke="#1a9a9a" strokeWidth="3.4" strokeLinecap="round" />
      <line {...hand(seconds / 60, 44)} stroke="#444" strokeWidth="1" />
      <circle cx="60" cy="60" r="3" fill="#0c5a5a" />
    </svg>
  );
};
