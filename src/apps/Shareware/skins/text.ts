/** « 1:07 ». */
export const clock = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

/** La partie d'un texte qui défile dans `room` lettres : il se suit lui-même, sans fin. */
export const marquee = (text: string, room: number, step: number, gap = '  •  '): string => {
  if (text.length <= room) return text;
  const loop = text + gap;
  const from = ((step % loop.length) + loop.length) % loop.length;
  return (loop + loop).slice(from, from + room);
};
