"""Images, cartes et sons : les listes de ce qui est repris, et comment."""
import io
import shutil
import subprocess
from pathlib import Path

from PIL import Image

from icons import MAGENTA
from source import keyed

# Photos de compte de « C:\Documents and Settings\All Users » : nom du CD, puis le nôtre.
ACCOUNT_PICTURES = {
    'airplane': 'airplane', 'astro': 'astronaut', 'soccer': 'ball', 'beach': 'beach', 'butterfl': 'butterfly', 'car': 'car',
    'cat': 'cat', 'chess': 'chess', 'dirtbike': 'dirt-bike', 'dog': 'dog', 'drip': 'drip', 'duck': 'duck', 'fish': 'fish',
    'frog': 'frog', 'guitar': 'guitar', 'horses': 'horses', 'kick': 'kick', 'liftoff': 'lift-off',
    'palmtree': 'palm-tree', 'pnkflowr': 'pink-flower', 'redflowr': 'red-flower', 'skater': 'skater', 'snwflake': 'snowflake',
}

# « Colline verdoyante » n'y est pas : le dépôt en a une version plus grande que les 800 × 600 du CD.
WALLPAPERS = {
    'ascent': 'ascent', 'autumn': 'autumn', 'azul': 'azul', 'crystal': 'crystal', 'follow': 'follow', 'friend': 'friend',
    'home': 'home', 'moon': 'moon-flower', 'peace': 'peace', 'power': 'power', 'purplef': 'purple-flower', 'radiance': 'radiance',
    'redmoon': 'red-moon-desert', 'ripple': 'ripple', 'stoneh': 'stonehenge', 'tulips': 'tulips', 'vortec': 'vortec-space',
    'wind': 'wind', 'winxp': 'windows-xp',
    # Échantillons d'images
    'bluehill': 'blue-hills', 'sunset': 'sunset', 'waterlil': 'water-lilies', 'winter': 'winter',
}
TILES = {
    'blulac16': 'blue-lace-16', 'coffeebn': 'coffee-bean', 'feather': 'feather-texture', 'gonefish': 'gone-fishing',
    'grnstone': 'greenstone', 'prairie': 'prairie-wind', 'rhody': 'rhododendron', 'rvrsumid': 'river-sumida',
    'santafe': 'santa-fe-stucco', 'bubbles': 'soap-bubbles', 'zapotec': 'zapotec',
}

SOUNDS = {
    'xpstartu': 'startup', 'xplogon': 'logon', 'xplogoff': 'logoff', 'xpshutdn': 'shutdown', 'xpding': 'ding', 'xpdef': 'default',
    'xperror': 'error', 'xpexcl': 'exclamation', 'xpcrtstp': 'critical-stop', 'xpballn': 'balloon', 'xpnotify': 'notify',
    'xprecycl': 'recycle', 'xpstart': 'start', 'xphdinst': 'hardware-insert', 'xphdrem': 'hardware-remove',
    'xphdfail': 'hardware-fail', 'xpbatcrt': 'battery-critical', 'xpbatlow': 'battery-low', 'xpprint': 'print-complete',
    'xpmenu': 'menu-command', 'xpmin': 'minimize', 'xprestor': 'restore', 'xpringin': 'ring-in', 'xprngout': 'ring-out',
    'xpinfbar': 'information-bar', 'xpblkpop': 'pop-up-blocked', 'chimes': 'chimes', 'chord': 'chord', 'ding': 'ding-classic',
    'notify': 'notify-classic', 'tada': 'tada', 'recycle': 'recycle-classic', 'ringin': 'ring-in-classic', 'ringout': 'ring-out-classic',
}
MESSENGER_SOUNDS = {'newalertwav': 'messenger-alert', 'newemailwav': 'messenger-email', 'onlinewav': 'messenger-online', 'typewav': 'messenger-message', 'ringwav': 'messenger-ring'}


def build_pictures(kit):
    out, bitmap, icon = kit.assets / 'pictures', kit.bitmap, kit.icon
    kit.write(out / 'energy.png', kit.png(keyed(bitmap('themeui.dll', 122), bitmap('themeui.dll', 122).convert('RGB').getpixel((0, 0)))))
    kit.write(out / 'monitor.png', kit.png(keyed(bitmap('themeui.dll', 126), MAGENTA)))
    kit.write(out / 'mouse-buttons.png', kit.png(keyed(bitmap('main.cpl', 100), (0, 255, 255))))
    kit.write(out / 'repeat-delay.png', kit.png(icon('main.cpl:105@32')[32]))
    kit.write(out / 'repeat-rate.png', kit.png(icon('main.cpl:106@32')[32]))
    kit.write(out / 'world-map.png', kit.png(world_map(bitmap('timedate.cpl', 50))))
    kit.write(out / 'search-watermark.png', kit.png(keyed(bitmap('blue_ss.dll', 18), (255, 255, 255))))
    for file, scheme in (('blue_ss.dll', 'blue'), ('home_ss.dll', 'olive'), ('metal_ss.dll', 'silver')):
        kit.write(out / f'control-panel-{scheme}.png', kit.png(bitmap(file, 26)))
    # Boutons d'arrêt : normal, enfoncé, survolé.
    for file, number, names in (('msgina.dll', 20150, ('power-off', 'power-standby', 'power-restart')), ('shell32.dll', 14356, ('power-switch-user', 'power-log-off'))):
        strip = keyed(bitmap(file, number), MAGENTA)
        for i, name in enumerate(names):
            kit.write(out / f'{name}.png', kit.png(strip.crop((0, i * 96, 32, i * 96 + 96))))
    kit.write(out / 'shutdown-background.png', kit.png(bitmap('msgina.dll', 20142)))
    kit.write(out / 'shutdown-flag.png', kit.png(bitmap('msgina.dll', 20143)))
    # Centre d'aide et de support
    help_center = kit.disc.cabinet('help', kit.disc.file('pchdt_w3.cab'))
    for number, name in ((40, 'people'), (41, 'globe'), (42, 'artist'), (43, 'computer')):
        kit.write(out / f'help-{name}.png', kit.png(kit.dib_file(help_center / f'HCimgE{number}.bmp')))
    # Page d'accueil d'Outlook Express
    express = kit.disc.resources('msoeres.dll').data[2110]
    kit.write(out / 'oe-background.jpg', express['BODYBG.JPG'])
    kit.write(out / 'oe-logo-outlook.gif', express['OELOGO1.GIF'])
    kit.write(out / 'oe-logo-express.gif', express['OELOGO2.GIF'])
    # Balance du mélangeur
    for number, side in ((301, 'left'), (302, 'right')):
        speaker = icon(f'sndvol32.exe:{number}@32')[32]
        kit.write(out / f'mixer-{side}.png', kit.png(speaker.crop(speaker.getbbox())))


def world_map(image):
    """Carte des fuseaux : chaque zone a son numéro de couleur, que Windows ramène à la mer et à la terre."""
    pixels, (w, h) = image.load(), image.size
    sea = {pixels[x, y] for x in range(w) for y in (0, h - 1)}
    out = Image.new('RGB', image.size)
    out.putdata([(0, 0, 128) if pixels[x, y] in sea else (0, 128, 0) for y in range(h) for x in range(w)])
    return out


def build_accounts(kit):
    for name, ours in ACCOUNT_PICTURES.items():
        kit.write(kit.assets / 'account-pictures' / f'{ours}.png', kit.png(Image.open(kit.disc.file(f'{name}.bmp'))))


def build_wallpapers(kit):
    for name, ours in WALLPAPERS.items():
        kit.write(kit.assets / 'wallpapers' / f'{ours}.jpg', kit.disc.file(f'{name}.jpg').read_bytes())
    for name, ours in TILES.items():
        kit.write(kit.assets / 'wallpapers' / f'{ours}.png', kit.png(Image.open(kit.disc.file(f'{name}.bmp'))))


def build_sounds(kit):
    """Les sons longs en MP3 (ffmpeg) ; les plus courts restent en WAV, sans silence ajouté."""
    out = kit.assets / 'sounds'
    messenger = kit.program('msnmsgr.exe').parent
    files = {ours: kit.disc.file(f'{name}.wav') for name, ours in SOUNDS.items()}
    files |= {ours: next(messenger.glob(f'{name}.*')) for name, ours in MESSENGER_SOUNDS.items()}
    for name, source in files.items():
        if source.stat().st_size < 20000:
            shutil.copyfile(source, out / f'{name}.wav')
        else:
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-map_metadata', '-1', '-q:a', '3', str(out / f'{name}.mp3')], check=True)


def card(image):
    """Les coins d'une carte, que Windows ne dessine pas, sont transparents."""
    image = image.convert('RGBA')
    w, h = image.size
    for x, y in ((0, 0), (1, 0), (0, 1)):
        for px, py in ((x, y), (w - 1 - x, y), (x, h - 1 - y), (w - 1 - x, h - 1 - y)):
            image.putpixel((px, py), (0, 0, 0, 0))
    return image


def build_cards(kit):
    out = kit.assets / 'cards'
    # Trèfle, carreau, cœur, pique, de l'as au roi : l'ordre de cards.dll est aussi le nôtre.
    for number in range(1, 53):
        kit.write(out / f'{number - 1:02}.png', kit.png(card(kit.bitmap('cards.dll', number))))
    for number in range(54, 66):
        kit.write(out / f'back-{number - 54:02}.png', kit.png(card(kit.bitmap('cards.dll', number))))
    # Talon épuisé : on peut le retourner, ou non.
    kit.write(out / 'stock-recycle.png', kit.png(kit.bitmap('cards.dll', 68)))
    kit.write(out / 'stock-empty.png', kit.png(kit.bitmap('cards.dll', 67)))
    kit.write(out / 'back-spider.png', kit.png(card(kit.bitmap('spider.exe', 'CARDBACK'))))


def build_games(kit):
    out, bitmap = kit.assets / 'games', kit.bitmap
    kit.write(out / 'checkers-board.png', kit.png(bitmap('chkrres.dll', 1025)))
    kit.write(out / 'reversi-board.png', kit.png(bitmap('rvseres.dll', 1025)))
    for file, number, name in (
            ('chkrres.dll', 12101, 'checker-red'), ('chkrres.dll', 12102, 'checker-red-king'),
            ('chkrres.dll', 12103, 'checker-white'), ('chkrres.dll', 12104, 'checker-white-king'),
            ('rvseres.dll', 13101, 'disc-black'), ('rvseres.dll', 13102, 'disc-white')):
        kit.write(out / f'{name}.png', kit.png(keyed(bitmap(file, number), MAGENTA)))
    for number, name in (('KINGBITMAP', 'right'), ('KINGLEFT', 'left')):
        kit.write(out / f'king-{name}.png', kit.png(bitmap('freecell.exe', number)))
    kit.write(out / 'spider-felt.png', kit.png(bitmap('spider.exe', 'FELT')))
    kit.write(out / 'king-smile.png', kit.png(bitmap('freecell.exe', 'KINGSMILE')))
    # Cartes de la boîte « Difficulté » du Spider, et sons de deux jeux de cartes.
    for number, name in ((120, 'club'), (121, 'diamond'), (122, 'heart'), (123, 'spade')):
        suit = Image.new('RGB', (10, 10), MAGENTA)
        icon = kit.icon(f'spider.exe:{number}@32')[32]
        suit.paste(icon, (0, 0), icon)
        kit.write(out / f'spider-{name}.png', kit.png(keyed(suit, MAGENTA)))
    for file, number, name in (
            ('spider.exe', 124, 'spider-move'), ('spider.exe', 127, 'spider-deal'), ('spider.exe', 126, 'spider-run'),
            ('osk.exe', 180, 'osk-click'),
            ('mshearts.exe', 401, 'hearts-broken'), ('mshearts.exe', 402, 'hearts-queen')):
        kit.write(kit.assets / 'sounds' / f'{name}.wav', kit.disc.resources(file).data['WAVE'][number])


def build_messenger(kit):
    """Les 47 premières émoticônes, celles du menu, en une seule bande (voir `Messenger/conversation.ts`)."""
    strip = Image.open(io.BytesIO(kit.disc.resources(kit.program('msnmsgr.exe')).data['PNG'][727]))
    kit.write(kit.assets / 'emoticons.png', kit.png(strip.crop((0, 0, 47 * 19, 19))))


def embossed(strip):
    """Icônes éteintes à l'ancienne : les traits sombres en gris, et leur reflet blanc un point plus bas."""
    strip, out = strip.convert('RGBA'), Image.new('RGBA', strip.size)
    dark = {(x, y) for y in range(strip.height) for x in range(strip.width)
            if strip.getpixel((x, y))[3] and sum(strip.getpixel((x, y))[:3]) < 480}
    for x, y in dark:
        if x + 1 < strip.width and y + 1 < strip.height:
            out.putpixel((x + 1, y + 1), (255, 255, 255, 255))
    for point in dark:
        out.putpixel(point, (172, 168, 153, 255))
    return out


def build_toolbars(kit):
    """Barres d'outils : une rangée d'icônes, et une deuxième, éteinte, pour les anciennes."""
    out, bitmap, face = kit.assets / 'toolbars', kit.bitmap, (192, 192, 192)

    def two_rows(name, *strips):
        strip = Image.new('RGBA', (sum(s.width for s in strips), strips[0].height * 2))
        x = 0
        for part in strips:
            strip.paste(part, (x, 0))
            strip.paste(embossed(part), (x, part.height))
            x += part.width
        kit.write(out / f'{name}.png', kit.png(strip))

    kit.write(out / 'paint.png', kit.png(keyed(bitmap('mspaint.exe', 859), (255, 0, 0)).crop((0, 0, 256, 16))))
    kit.write(out / 'picture-viewer.png', kit.png(bitmap('shimgvw.dll', 105)))
    kit.write(out / 'slideshow.png', kit.png(keyed(bitmap('shimgvw.dll', 108), (0, 255, 0))))
    two_rows('wordpad', keyed(bitmap('wordpad.exe', 140), face).crop((0, 0, 176, 16)), keyed(bitmap('wordpad.exe', 139), face))
    two_rows('recorder', keyed(bitmap('sndrec32.exe', 501), face))
    # Carnet d'adresses : nouveau, propriétés, supprimer, rechercher, imprimer, action (cases de 26 × 20).
    contacts = keyed(bitmap('wab32res.dll', 4137), (255, 0, 255))
    for index, name in enumerate(('new', 'properties', 'delete', 'find', 'print', 'action')):
        kit.write(out / f'contacts-{name}.png', kit.png(contacts.crop((index * 26, 0, index * 26 + 26, 20))))
    # Le drapeau d'Internet Explorer, qui ondule pendant un chargement.
    kit.write(out / 'throbber.png', kit.png(bitmap('shell32.dll', 240)))


def build_panels(kit):
    """Images du Panneau de configuration : Système, Centre de sécurité, Ajout/Suppression de programmes."""
    out = kit.assets / 'panels'
    kit.write(out / 'system.png', kit.png(keyed(kit.bitmap('sysdm.cpl', 1), (255, 1, 255))))
    for ours, source in (
        ('system-users', 'sysdm.cpl:2'), ('system-profiles', 'sysdm.cpl:3'), ('system-name', 'netid.dll:101'),
        ('system-remote', 'remotepg.dll:500'), ('system-errors', 'sysdm.cpl:9'),
        ('updates', 'wuaucpl.cpl:2'), ('drivers', 'newdev.dll:206'), ('firewall', 'sprt040c.dll:10601'),
    ):
        images = kit.icon(source)
        kit.write(out / f'{ours}.png', kit.png(images[32] if 32 in images else images[max(images)]))
    # Cette icône n'est pas carrée.
    kit.write(out / 'system-restore.png', kit.png(kit.disc.resources('srrstr.dll').icon_image(4, 24, 32, 32)))
    # Centre de sécurité : ses images sont déjà des PNG.
    names = ('help', 'expand', 'collapse', 'firewall', 'updates', 'antivirus', 'light-bad', 'light-notice', 'light-good', 'shield', 'essentials')
    for number, name in enumerate(names, 100):
        kit.write(out / f'security-{name}.png', kit.disc.resources('wscui.cpl').data['PNG'][number])
    kit.write(out / 'programs-defaults.png', kit.png(keyed(kit.bitmap('sprs040c.dll', 100), MAGENTA)))
    kit.write(out / 'wizard-header.png', kit.png(kit.bitmap('sysocmgr.exe', 112).convert('RGB')))
    kit.write(out / 'wizard-cover.png', kit.png(kit.bitmap('sysocmgr.exe', 114).convert('RGB')))
    for number, name in ((101, 'change'), (102, 'add'), (103, 'components'), (104, 'windows-update'), (106, 'item')):
        kit.write(out / f'programs-{name}.png', kit.png(keyed(kit.bitmap('appwiz.cpl', number), MAGENTA)))
