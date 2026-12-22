"""Outil de diagnostic DirectX : ce dont ses tests se servent, et la liste des fichiers DirectX.

    python tools/xp-assets/dxdiag.py H:/I386

Le logo du cube, le son et la musique viennent de dxdiagn.dll ; versions, dates et tailles
sont celles des fichiers du CD, comme dxdiag les lit sur un vrai Windows.
"""
import datetime
import json
import sys
from pathlib import Path

import pefile

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/assets/dxdiag'
NAMES = '''ddraw.dll ddrawex.dll dxapi.sys d3d8.dll d3d8thk.dll d3d9.dll d3dim.dll d3dim700.dll d3dramp.dll d3drm.dll
d3dxof.dll d3dpmesh.dll dplay.dll dplayx.dll dpmodemx.dll dpwsock.dll dpwsockx.dll dplaysvr.exe dpnsvr.exe dpnet.dll
dpnlobby.dll dpnaddr.dll dpvoice.dll dpvsetup.exe dpvvox.dll dpvacm.dll dpnhpast.dll dpnhupnp.dll dpserial.dll
dinput.dll dinput8.dll dimap.dll diactfrm.dll joy.cpl gcdef.dll pid.dll gameenum.sys hidgame.sys hidusb.sys hidclass.sys
dsound.dll dsound3d.dll dswave.dll dsdmo.dll dsdmoprp.dll dmusic.dll dmband.dll dmcompos.dll dmime.dll dmloader.dll
dmstyle.dll dmsynth.dll dmscript.dll system.dll dx7vb.dll dx8vb.dll dxdiagn.dll mfc40.dll mfc42.dll wsock32.dll
amstream.dll devenum.dll dxmasf.dll mciqtz32.dll mpg2splt.ax msdmo.dll qasf.dll qcap.dll qdv.dll qdvd.dll qedit.dll
quartz.dll strmdll.dll iac25_32.ax ir41_32.ax ir50_32.dll ivfsrc.ax mpeg2data.ax msdvbnp.ax psisdecd.dll vbisurf.ax
wstdecod.dll'''.split()
LANGUAGES = {0x040C: 'fr', 0x0409: 'en'}


def describe(path, name):
    pe = pefile.PE(str(path), fast_load=True)
    pe.parse_data_directories([2])
    info = pe.VS_FIXEDFILEINFO[0]
    parts = [info.FileVersionMS >> 16, info.FileVersionMS & 0xFFFF, info.FileVersionLS >> 16, info.FileVersionLS & 0xFFFF]
    translations = [var.entry['Translation'] for block in pe.FileInfo[0] for var in getattr(block, 'Var', []) if 'Translation' in var.entry]
    code = int(translations[0].split()[0], 16) if translations else 0
    day = datetime.date.fromtimestamp(path.stat().st_mtime)
    # dxdiag écrit les versions de DirectX sur deux et quatre chiffres : 5.03.2600.5512.
    return {'name': name, 'version': f'{parts[0]}.{parts[1]:02}.{parts[2]:04}.{parts[3]:04}', 'language': LANGUAGES.get(code, 'en'), 'date': day.isoformat(), 'size': path.stat().st_size}


if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    resources = disc.resources('dxdiagn.dll')
    resources.bitmap('DIRECTX').convert('RGB').save(OUT / 'logo.png')
    (OUT / 'test.wav').write_bytes(resources.data['WAVE'][7000])
    (OUT / 'test.mid').write_bytes(resources.data['MIDI'][7001])

    files = []
    for name in NAMES:
        try:
            files.append(describe(disc.file(name), name))
        except (KeyError, RuntimeError):
            print('absent du CD :', name)
    (ROOT / 'src/apps/DxDiag/files.json').write_text(
        '[\n' + ',\n'.join('  ' + json.dumps(file) for file in files) + '\n]\n', 'utf-8', newline='\n')
