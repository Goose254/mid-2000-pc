#!/usr/bin/env python3
"""Images et sons des jeux sur Internet de Windows XP (Atout Pique, Backgammon), lus sur le CD.

    python tools/xp-assets/zone.py H:/I386

Les planches restent entières : les jeux y prennent leurs morceaux aux positions
des ressources d'origine (voir `src/apps/ZoneGames/spadesLayout.ts` et `backgammonLayout.ts`).
"""
import sys

from build import ROOT, Kit
from icons import MAGENTA
from source import Disc

WHITE, FELT = (255, 255, 255), (0, 51, 0)

# Nom chez nous : fichier du CD, numéro, couleurs transparentes.
BITMAPS = {
    # Habillage commun
    'splash': ('cmnresm.dll', 1020), 'cards': ('cmnresm.dll', 1022, MAGENTA), 'search': ('cmnresm.dll', 1026),
    # Atout Pique
    'spades-table': ('shvlres.dll', 1025), 'spades-pieces': ('shvlres.dll', 10100, MAGENTA, WHITE),
    'spades-back': ('shvlres.dll', 10101, MAGENTA), 'spades-game': ('shvlres.dll', 10108), 'spades-hand': ('shvlres.dll', 10109),
    'spades-bidding': ('shvlres.dll', 10127, MAGENTA),
    # Backgammon
    'backgammon-board': ('bckgres.dll', 1025), 'backgammon-dice': ('bckgres.dll', 14126),
    'backgammon-dice-small': ('bckgres.dll', 14118), 'backgammon-dice-mini': ('bckgres.dll', 14119),
    'backgammon-marks': ('bckgres.dll', 14127, MAGENTA), 'backgammon-frames': ('bckgres.dll', 14130, MAGENTA),
    'backgammon-brown': ('bckgres.dll', 14138, MAGENTA), 'backgammon-white': ('bckgres.dll', 14139, MAGENTA),
    'backgammon-cube': ('bckgres.dll', 14141),
    'backgammon-white-edge': ('bckgres.dll', 14144), 'backgammon-brown-edge': ('bckgres.dll', 14145),
    'backgammon-status': ('bckgres.dll', 14176, FELT), 'backgammon-numbers': ('bckgres.dll', 14186),
    'backgammon-lost': ('bckgres.dll', 14187), 'backgammon-won': ('bckgres.dll', 14188), 'backgammon-game': ('bckgres.dll', 14193),
    'backgammon-roll': ('bckgres.dll', 14210, MAGENTA), 'backgammon-turn': ('bckgres.dll', 14240, MAGENTA),
}

# Le CD ne nomme pas ces sons : leur emploi est déduit de ce qu'on y entend.
SOUNDS = {
    'dice': 14162, 'checker': 14163, 'lose-game': 14164, 'win-game': 14167, 'turn': 14168, 'accept': 14169,
    'win-match': 14171, 'lose-match': 14172, 'double': 14173, 'hit': 14198,
}


def build_zone(kit):
    out = kit.assets / 'zone'
    for name, (file, number, *colors) in BITMAPS.items():
        image = kit.bitmap(file, number).convert('RGBA')
        pixels = image.load()
        for y in range(image.height):
            for x in range(image.width):
                if pixels[x, y][:3] in colors:
                    pixels[x, y] = (0, 0, 0, 0)
        kit.write(out / f'{name}.png', kit.png(image))
    # Publicité de la Zone, montrée à la fin d'une partie.
    pages = kit.disc.resources('cmnresm.dll').data[23]
    kit.write(out / 'offer.gif', pages['BKGD.GIF'])
    kit.write(out / 'offer-logo.gif', pages['LOGO.GIF'])
    # Feuille de score d'Atout Pique
    for number, name in ((10600, 'bag'), (10602, 'made')):
        kit.write(out / f'spades-{name}.png', kit.png(kit.icon(f'shvlres.dll:{number}@16')[16]))
    for name, number in SOUNDS.items():
        kit.write(kit.assets / 'sounds' / f'zone-{name}.wav', kit.disc.resources('bckgres.dll').data['WAVE'][number])


if __name__ == '__main__':
    build_zone(Kit(Disc(sys.argv[1], ROOT / 'node_modules' / '.cache' / 'xp-assets')))
