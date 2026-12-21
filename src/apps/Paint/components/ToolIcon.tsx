import React from 'react';
import type { Tool } from '../tools';

const line = { fill: 'none', stroke: '#000' };
const dashed = { ...line, strokeDasharray: '2 1.5' };

const ICONS: Record<Tool, React.ReactNode> = {
  freeSelect: <path d="M8 1.5l1.6 4 4.4-1-2.6 3.6L14.5 11l-4.7.4L8 14.5l-1.7-3.3L1.5 11l3-3L2 4.5l4.4 1z" {...dashed} />,
  select: <rect x="1.5" y="3.5" width="13" height="9" {...dashed} />,
  eraser: (
    <>
      <path d="M2 11l6-7h6l-6 7z" fill="#ffffa0" stroke="#000" />
      <path d="M2 11v3h6v-3zM8 14l6-7V4l-6 7z" fill="#e8d860" stroke="#000" />
    </>
  ),
  fill: (
    <>
      <path d="M3 8l5-5 5 5-5 5.5z" fill="#fff" stroke="#000" />
      <path d="M6 5V1.5h2.5V6" {...line} />
      <path d="M3 8c-2 1-2 3-1.5 5.5C3 12 3.5 10 4 9.5z" fill="#2060e0" stroke="#103080" />
    </>
  ),
  pickColor: (
    <>
      <path d="M2 14l1-3 6-6 2 2-6 6z" fill="#fff" stroke="#000" />
      <path d="M8 4l2-2c1.5-1.5 5 1.5 3.5 3.5l-2 2z" fill="#2060e0" stroke="#000" />
    </>
  ),
  magnifier: (
    <>
      <circle cx="6.5" cy="6.5" r="4.5" fill="#d8f0ff" stroke="#000" />
      <path d="M10 10l4.5 4.5" stroke="#000" strokeWidth="2.5" />
    </>
  ),
  pencil: (
    <>
      <path d="M2 14l1-4 8-8 3 3-8 8z" fill="#ffd040" stroke="#000" />
      <path d="M2 14l1-4 3 3z" fill="#000" />
    </>
  ),
  brush: (
    <>
      <path d="M7 8l5-6.5 2.5 2L9 9.5z" fill="#c08040" stroke="#000" />
      <path d="M1.5 14c2-1 1.5-3 3-4.5s4-.5 4 1-2 4-7 3.5z" fill="#404040" stroke="#000" />
    </>
  ),
  airbrush: (
    <>
      <path d="M7 7h6v7.5H7zM8.5 7V4.5h3V7" fill="#b0c8e8" stroke="#000" />
      <path d="M1 3h1.5M4 2h1.5M4 5h1.5M1.5 6.5H3M6 3.5h1.5M2 9h1" stroke="#000" />
    </>
  ),
  text: <path d="M3 13.5h3M10 13.5h3.5M4.5 13.5L8 2.5l4 11M5.8 9.5h5" {...line} strokeWidth="1.4" />,
  line: <path d="M2 2l12 12" {...line} />,
  curve: <path d="M3 14c10-1 2-6 4-9 1.5-2 4-2 6-2.5" {...line} />,
  rectangle: <rect x="1.5" y="3.5" width="13" height="9" {...line} />,
  polygon: <path d="M2 3.5h5v4h7L11 13.5H2z" {...line} />,
  ellipse: <ellipse cx="8" cy="8" rx="6.5" ry="4.5" {...line} />,
  roundedRectangle: <rect x="1.5" y="3.5" width="13" height="9" rx="3" {...line} />,
};

export const ToolIcon: React.FC<{ tool: Tool }> = ({ tool }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    {ICONS[tool]}
  </svg>
);
