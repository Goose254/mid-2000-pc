/** La mécanique d'une cassette : deux bobines, une bande, et la même longueur qui passe de l'une à l'autre. */

/** Rayon du moyeu nu, et d'une bobine pleine. */
export const HUB = 44;
export const FULL = 94;
/** Pixels de bande par seconde : ceux d'une vraie cassette, 4,76 cm/s, à cette échelle. */
const SPEED = 199;

export const REELS = [
  [121, 124],
  [299, 124],
] as const;
const ROLLER = { left: 31, right: 389, y: 240, radius: 7 };

/** Rayon d'une bobine qui porte `share` de la bande, de 0 à 1. */
export const radiusAt = (share: number): number => Math.sqrt(HUB ** 2 + Math.min(1, Math.max(0, share)) * (FULL ** 2 - HUB ** 2));

/** Tours, en degrés, qu'a faits une bobine pour porter ce qu'elle porte, dans un morceau de `seconds`. */
export const turnsAt = (share: number, seconds: number): number => {
  const thickness = (Math.PI * (FULL ** 2 - HUB ** 2)) / (SPEED * Math.max(1, seconds));
  return ((radiusAt(share) - HUB) / thickness) * 360;
};

/** Secondes de bande que déroule une bobine de ce rayon quand on la tourne de `degrees`. */
export const secondsFor = (degrees: number, radius: number): number => ((degrees * Math.PI) / 180) * (radius / SPEED);

/** Le chemin de la bande : bobine gauche, galet, têtes, galet, bobine droite. */
export const tapePath = (left: number, right: number): string => {
  const { y, radius } = ROLLER;
  // Où une bande tendue quitte la bobine : la tangente commune au moyeu et au galet.
  const leave = (reel: number, x: number, size: number, side: 1 | -1): string[] => {
    const [cx, cy] = REELS[reel];
    const [dx, dy] = [x - cx, y - cy];
    const angle = Math.atan2(dy, dx) + side * Math.acos((size - radius) / Math.hypot(dx, dy));
    const at = (x0: number, y0: number, r: number) => `${(x0 + r * Math.cos(angle)).toFixed(1)} ${(y0 + r * Math.sin(angle)).toFixed(1)}`;
    return [at(cx, cy, size), at(x, y, radius)];
  };
  const [from, down] = leave(0, ROLLER.left, left, 1);
  const [to, up] = leave(1, ROLLER.right, right, -1);
  const arc = `A${radius} ${radius} 0 0 0`;
  return `M${from}L${down}${arc} ${ROLLER.left} ${y + radius}H${ROLLER.right}${arc} ${up}L${to}`;
};
export const ROLLERS = [ROLLER.left, ROLLER.right].map((x) => ({ x, y: ROLLER.y, radius: ROLLER.radius }));
