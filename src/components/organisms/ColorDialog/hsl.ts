/** Couleurs de la boîte « Couleurs » : teinte sur 239, saturation et luminosité sur 240, comme Windows. */
export interface Hsl {
  hue: number;
  saturation: number;
  luminosity: number;
}
export type Rgb = [number, number, number];

export const HUE_MAX = 239;
export const RANGE = 240;

export const parseHex = (color: string): Rgb => {
  const value = parseInt(color.replace('#', ''), 16) || 0;
  return [value >> 16, (value >> 8) & 255, value & 255];
};

export const toHex = (rgb: Rgb): string => `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;

export const rgbToHsl = (rgb: Rgb): Hsl => {
  const [red, green, blue] = rgb.map((channel) => channel / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const luminosity = (max + min) / 2;
  // Un gris n'a pas de teinte : Windows affiche 160.
  if (delta === 0) return { hue: 160, saturation: 0, luminosity: Math.round(luminosity * RANGE) };

  const saturation = delta / (luminosity > 0.5 ? 2 - max - min : max + min);
  const sixth = max === red ? (green - blue) / delta + (green < blue ? 6 : 0) : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return {
    hue: Math.round((sixth / 6) * RANGE) % RANGE,
    saturation: Math.round(saturation * RANGE),
    luminosity: Math.round(luminosity * RANGE),
  };
};

export const hslToRgb = ({ hue, saturation, luminosity }: Hsl): Rgb => {
  const lightness = luminosity / RANGE;
  const reach = (saturation / RANGE) * Math.min(lightness, 1 - lightness);
  const channel = (offset: number) => {
    const position = (offset + (hue / RANGE) * 12) % 12;
    return Math.round(255 * (lightness - reach * Math.max(-1, Math.min(position - 3, 9 - position, 1))));
  };
  return [channel(0), channel(8), channel(4)];
};
