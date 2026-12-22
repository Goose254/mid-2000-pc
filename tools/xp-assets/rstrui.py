"""Images de la Restauration du système, prises telles quelles dans rstrui.exe.

    python tools/xp-assets/rstrui.py H:/I386
"""
import sys
from pathlib import Path

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
IMAGES = {
    'SR_GRAD.JPG': 'rstrui-header.jpg',
    'WATERMARK.JPG': 'rstrui-watermark.jpg',
    'HELP.GIF': 'rstrui-help.gif',
    'COMPLETE_ICON.GIF': 'rstrui-complete.gif',
    'FAILED_ICON.GIF': 'rstrui-failed.gif',
}

if __name__ == '__main__':
    pages = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets').resources('rstrui.exe').data[23]
    for name, target in IMAGES.items():
        (ROOT / 'src/assets/panels' / target).write_bytes(pages[name])
