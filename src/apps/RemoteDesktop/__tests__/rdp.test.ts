import { describe, expect, it } from 'vitest';

import { useNetworkStore } from '@/common/stores/networkStore';
import { addressError, connect, hostOf } from '../hosts';
import { DEFAULT_RDP, desktopSizes, effectsOf, formatRdp, parseRdp, RdpSettings, speedOf } from '../rdp';
import { withRecent } from '../settings';

describe('fichier .rdp', () => {
  it('rend ce qu’on y a écrit', () => {
    const settings: RdpSettings = {
      ...DEFAULT_RDP,
      address: 'salon:3390',
      username: 'Camille',
      size: { width: 800, height: 600 },
      colors: 24,
      sound: 2,
      drives: true,
      startsProgram: true,
      program: 'C:\\WINDOWS\\notepad.exe',
      programFolder: 'C:\\',
      effects: ['wallpaper', 'themes'],
    };
    expect(parseRdp(formatRdp(settings))).toEqual(settings);
    expect(parseRdp(formatRdp(DEFAULT_RDP))).toEqual(DEFAULT_RDP);
  });

  it('suit le format de Windows et ne garde pas le mot de passe', () => {
    const text = formatRdp({ ...DEFAULT_RDP, address: 'SALON', savesPassword: true });
    expect(text).toContain('screen mode id:i:2\r\n');
    expect(text).toContain('full address:s:SALON\r\n');
    expect(text).not.toMatch(/password/i);
  });

  it('lit un fichier incomplet, et refuse ce qui n’en est pas un', () => {
    expect(parseRdp('\ufefffull address:s:pc\nsession bpp:i:12\ninconnu:i:3')).toEqual({ ...DEFAULT_RDP, address: 'pc' });
    expect(parseRdp('Bonjour')).toBeNull();
  });
});

describe('options', () => {
  it('reconnaît la vitesse à ses effets', () => {
    expect(speedOf(DEFAULT_RDP.effects)).toBe('modem56');
    expect(speedOf(effectsOf('lan'))).toBe('lan');
    expect(speedOf(['wallpaper'])).toBe('custom');
  });

  it('ne propose que les tailles qui tiennent, et le plein écran', () => {
    expect(desktopSizes({ width: 1280, height: 900 })).toEqual([{ width: 640, height: 480 }, { width: 800, height: 600 }, { width: 1024, height: 768 }, null]);
  });

  it('range les ordinateurs récents', () => {
    expect(withRecent(['A', 'salon'], 'SALON')).toEqual(['SALON', 'A']);
    expect(withRecent(Array.from({ length: 12 }, (_, index) => `pc${index}`), 'x')).toHaveLength(10);
  });
});

describe('ordinateurs du réseau', () => {
  it('vérifie le nom', () => {
    expect(addressError('  ')).toBe('empty');
    expect(addressError('mon pc')).toBe('badCharacters');
    expect(addressError('salon:3389')).toBeNull();
    expect(hostOf(' salon:3389 ')).toBe('salon');
  });

  it('ne joint que l’ordinateur du salon', () => {
    expect(connect('salon')).toBe('connected');
    expect(connect('192.168.1.11')).toBe('connected');
    expect(connect('pc-2005')).toBe('self');
    expect(connect('192.168.1.1')).toBe('refused');
    expect(connect('www.exemple.fr')).toBe('missing');
    useNetworkStore.getState().change({ isLanEnabled: false });
    expect(connect('salon')).toBe('missing');
    useNetworkStore.getState().change({ isLanEnabled: true });
  });
});
