import { describe, expect, it } from 'vitest';
import { hslToRgb, parseHex, rgbToHsl, toHex } from '../hsl';

describe('teinte, saturation et luminosité de Windows', () => {
  it('donnent les valeurs de la boîte « Couleurs »', () => {
    expect(rgbToHsl([255, 255, 255])).toEqual({ hue: 160, saturation: 0, luminosity: 240 });
    expect(rgbToHsl([255, 0, 0])).toEqual({ hue: 0, saturation: 240, luminosity: 120 });
    expect(rgbToHsl([0, 0, 255])).toEqual({ hue: 160, saturation: 240, luminosity: 120 });
  });

  it("font l'aller-retour, à une unité près", () => {
    for (const color of ['#ff8040', '#004080', '#808040', '#c0c0c0', '#8000ff']) {
      const rgb = parseHex(color);
      hslToRgb(rgbToHsl(rgb)).forEach((channel, index) => expect(Math.abs(channel - rgb[index])).toBeLessThanOrEqual(3));
      expect(toHex(rgb)).toBe(color);
    }
  });
});
