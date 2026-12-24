#!/usr/bin/env python3
"""Autres styles visuels de Windows XP : une feuille par style, tirée de son `.msstyles`.

    python -I tools/xp-assets/styles.py <dossier> [royale zune …]

Le dossier contient les archives ouvertes (voir `src/styles/schemes/README.md` pour
leurs adresses) ; elles restent hors du dépôt. Rien n'en est exécuté : seuls les bitmaps,
les marges et les couleurs des ressources sont lus.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from PIL import Image

from build import ASSETS, Kit
from source import RT_BITMAP, Resources, keyed
from theme import CAPTION_STATES, MAGENTA, Theme, centered, stretch, title_faces, write_sheet

INSPIRAT = 'Luna Inspirat/Visual Style/{}'
STYLES = {
    'royale': ('Royale/Royale.msstyles', 'ROYALE', 'Royale/Shell/NormalColor/ShellStyle.dll'),
    'noir': ('Royale Noir/Royale Noir.msstyles', 'DARKROYALE', 'Royale Noir/Shell/Metallic/Shellstyle.dll'),
    'zune': ('Zune/Zune.msstyles', 'DEFAULT', 'Zune/Shell/NormalColor/ShellStyle.dll'),
    'embedded': ('Embedded/Embedded.msstyles', 'DEFAULT', 'Embedded/Shell/NormalColor/ShellStyle.dll'),
} | {
    f'inspirat-{name.lower()}': (f'{INSPIRAT.format(name)}/LunaInsp.msstyles', 'NORMAL', f'{INSPIRAT.format(name)}/shell/normalcolor/shellstyle.dll')
    for name in ('Aqua', 'Graphite', 'Typha')
}
# Noms de couleurs de Windows employés par les volets de Luna Inspirat.
SYSTEM = {'window': 'window', 'windowtext': 'windowtext', 'hotlight': 'highlight', 'buttonface': 'btnface'}


def hexa(color):
    return '#%02x%02x%02x' % tuple(color[:3])


def mix(a, b, share):
    return tuple(round(x + (y - x) * share) for x, y in zip(a, b))


def is_dark(color):
    return color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11 < 128


def shades(colors, angle=180):
    """Dégradé d'une suite de couleurs, réparties sur toute la longueur."""
    return f"linear-gradient({angle}deg, {', '.join(map(hexa, colors))})"


def bands(colors, angle):
    """Filets d'un pixel."""
    return f"linear-gradient({angle}deg, {', '.join(f'{hexa(c)} {i}px {i + 1}px' for i, c in enumerate(colors))})"


def read_ini(text):
    sections, current = {}, {}
    for line in text.lstrip('\ufeff').splitlines():
        line = line.split(';')[0].strip()
        if title := re.match(r'\[(.*)\]', line):
            current = sections.setdefault(re.sub(r'\s', '', title[1]).lower(), {})
        elif '=' in line:
            key, value = line.split('=', 1)
            current[key.strip().lower()] = value.strip()
    return sections


def numbers(text):
    return tuple(int(n) for n in re.findall(r'-?\d+', text))


class Style(Theme):
    def __init__(self, name, folder):
        file, self.prefix, shell = STYLES[name]
        self.kit, self.name = Kit(None), name
        self.resources, self.shell = Resources(folder / file), Resources(folder / shell)
        self.ini = read_ini(self.resources.data['TEXTFILE'][f'NORMAL{self.prefix}_INI'].decode('utf-16-le', 'replace'))
        self.sheets = [self.read_sheet(self.shell.data['UIFILE'][n]) for n in (1, 2)]

    @staticmethod
    def read_sheet(data):
        """Volets de l'Explorateur : {(feuille, sélecteur, propriété): valeur}."""
        text = data.decode('utf-16-le' if data[1:2] == b'\0' else 'latin-1')
        return {(sheet, re.sub(r'\s+', ' ', selector).strip(), key): value.strip()
                for sheet, body in re.findall(r'<style resid=(\w+)>(.*?)</style>', text, re.S)
                for selector, block in re.findall(r'([^{}]+)\{([^{}]*)\}', body)
                for key, value in re.findall(r'(\w+)\s*:\s*([^;]+);', block)}

    def image(self, name, key=MAGENTA):
        name = f'{self.prefix}_{name}_BMP'
        if name not in self.resources.data[RT_BITMAP]:
            return None
        return keyed(self.resources.bitmap(name), key)

    def pane(self, number):
        return keyed(self.shell.bitmap(number), MAGENTA)

    def margins(self, section, luna):
        return numbers(self.ini.get(section, {}).get('sizingmargins', '')) or luna

    def color(self, section, key='textcolor', default=(255, 255, 255)):
        return numbers(self.ini.get(section, {}).get(key, ''))[:3] or default

    def pane_colors(self, sheet, *path):
        """Couleurs d'une propriété d'un volet : deux pour un dégradé."""
        value = self.sheets[sheet].get(path, 'window')
        if value in SYSTEM:
            return [self.color('sysmetrics', SYSTEM[value], (0, 0, 0) if value == 'windowtext' else (255, 255, 255))] * 2
        if value == 'white':
            return [(255, 255, 255)] * 2
        found = [numbers(inside)[-3:] for inside in re.findall(r'rgb\(([^)]*)\)', value)]
        return found * 2 if len(found) == 1 else found

    def frames(self):
        """Filets du cadre : quatre, et trois pour une fenêtre de taille fixe."""
        out = {}
        for side, angle in (('left', 90), ('right', 90), ('bottom', 180)):
            states = self.states(f'FRAME{side.upper()}', 2)
            for state, off in zip(states, ('', '-inactive')):
                line = state.crop((state.width // 2, 0, state.width // 2 + 1, state.height)).rotate(90, expand=True) if side == 'bottom' else state.crop((0, 12, state.width, 13))
                start, end = self.margins(f'window.frame{side}', (2, 2, 0, 0))[2 if side == 'bottom' else 0:][:2]
                colors = [line.getpixel((x, 0)) for x in range(line.width)]
                for width, fixed in ((4, ''), (3, '-fixed')):
                    tail = colors[len(colors) - end:]
                    middle = [colors[start + i] if start + i < len(colors) - end else colors[start] for i in range(max(0, width - start - end))]
                    line_colors = (colors[:start] + middle + tail)
                    if len(line_colors) > width:
                        del line_colors[1]
                    out[f'frame-{side}{fixed}{off}'] = bands(line_colors, angle)
        return out

    def palette(self):
        """Couleurs hors images : matière, texte, champs et volets."""
        system = lambda key: self.color('sysmetrics', key)  # noqa: E731
        face, shadow, white = system('btnface'), system('btnshadow'), (255, 255, 255)
        out = {
            'face': face, 'face-light': mix(face, white, 0.5), 'face-edge': mix(face, shadow, 0.3), 'face-shadow': shadow,
            'face-glint': system('light3d'), 'sheet-shadow': mix(face, shadow, 0.15), 'grip': shadow,
            'off-face': mix(face, white, 0.5), 'off-edge': mix(face, shadow, 0.5),
            'field-edge': self.color('edit', 'bordercolor'), 'combo-edge': self.color('combobox', 'bordercolor'),
            'selection': system('highlight'), 'selection-text': system('highlighttext'), 'selection-inactive': mix(face, shadow, 0.35),
            'caption': system('activecaption'), 'caption-end': system('gradientactivecaption'), 'caption-text': system('captiontext'),
            'title-color': system('captiontext'), 'title-color-inactive': system('inactivecaptiontext'),
            'tray-color': self.color('traynotify::clock'), 'taskbar-color': self.color('taskband::toolbar'),
            'taskbar-count-color': self.color('taskband.groupcount'),
            'start-program': self.color('startpanel.proglist'), 'start-item': self.color('startpanel.placeslist'), 'start-actions': self.color('startpanel.logoff'),
            'start-group-text': self.color('startmenu::toolbar', default=(0, 0, 0)), 'start-group-hot-text': self.color('startmenu::toolbar(hot)'),
            'group-text': self.color('button.groupbox'),
        }
        out = {name: hexa(color) for name, color in out.items()}
        out['title-shadow'] = f"1px 1px {hexa(self.color('window', 'textshadowcolor'))}"
        out['tray-shadow'] = 'none'
        out['face-sheet'] = shades([white, mix(white, face, 0.35)])

        def column(name, state, count, x=None):
            image = self.states(name, count, None)[state]
            return [image.getpixel((image.width // 2 if x is None else x, y))[:3] for y in range(image.height)]

        status = column('STATUSBACKGROUND', 0, 1)
        out['face-status'] = bands(status, 180)[:-1] + f', {hexa(status[-1])} {len(status)}px)'
        button, down = column('BUTTON', 0, 5), column('BUTTON', 2, 5)
        # Le liseré est la rangée la plus sombre en haut et en bas ; dehors, il n'y a que l'ombre ou du vide (magenta).
        darkness = lambda y: (button[y] == MAGENTA, sum(button[y]))
        first = min(range(3), key=darkness)
        last = min(range(len(button) - 3, len(button)), key=darkness)
        out['button-edge'] = hexa(button[first])
        out['button-face'], out['button-face-down'] = shades(button[first + 1:last]), shades(down[first + 1:last])
        tab, tab_hot = column('TABITEM', 0, 5), column('TABITEM', 1, 5)
        out['tab-edge'], out['tab-face'] = hexa(tab[0]), shades(tab[1:])
        out['tab-hot-edge'], out['tab-hot'] = hexa(tab_hot[0]), hexa(tab_hot[2])
        header, header_hot = column('LISTVIEWHEADER', 0, 5), column('LISTVIEWHEADER', 1, 5)
        out['header-face'], out['header-hot'] = hexa(header[len(header) // 2]), hexa(header_hot[len(header_hot) // 2])
        out['header-shade'], out['header-shade-dark'] = hexa(header[-2]), hexa(mix(header[-1], shadow, 0.3))
        tools = self.states('TOOLBARBUTTONS', 6)
        for state, name in ((1, 'hot'), (2, 'down')):
            cell = tools[state]
            out[f'tool-{name}'] = hexa(cell.getpixel((cell.width // 2, cell.height // 2)))
            out['tool-edge' if name == 'hot' else 'tool-edge-down'] = hexa(cell.getpixel((cell.width // 2, 0)))
        return out | self.explorer()

    def explorer(self):
        section, item = 'element [id=atom(sectionlist)]', 'tasklist [id=atom(tasklist)]'
        title, hot = 'element [id=atom(title)]', 'element [id=atom(title)][mousefocused]'
        top, bottom = self.pane_colors(0, 'taskpane', section, 'background')
        is_plain = ('sectiontaskss', hot, 'foreground') not in self.sheets[0]
        link = self.pane_colors(0, 'sectiontaskss', 'button', 'foreground')[0]
        category = self.pane_colors(1, 'CategoryListSS', 'element [id=atom(view)]', 'background')[0]
        out = {
            'pane-top': top, 'pane-bottom': bottom, 'link': link,
            'link-hover': self.color('sysmetrics', 'highlight') if is_plain else self.pane_colors(0, 'sectiontaskss', hot, 'foreground')[0],
            'group': self.pane_colors(0, 'sectionss', item, 'background')[0],
            'group-edge': self.pane_colors(0, 'sectionss', item, 'bordercolor')[0],
            'heading': self.pane_colors(0, 'sectionss', 'button', 'foreground')[0],
            'primary-heading': self.pane_colors(0, 'mainsectionss', 'button [id=atom(header)]', 'foreground')[0],
            'primary-group': (self.pane_colors(0, 'mainsectionss', item, 'background') if is_plain else self.pane_colors(0, 'mainsectionss', 'element [id=atom(watermark)]', 'background'))[0],
            'primary-edge': self.pane_colors(0, 'mainsectionss', item, 'bordercolor')[0],
            'category': category,
            'category-title': self.pane_colors(1, 'BarricadeSS', 'element [id=atom(barricadetitle)]', 'foreground')[0],
            'category-text': self.pane_colors(1, 'CategoryListItemSS', 'linkelement', 'foreground')[0],
        }
        out['heading-hover'] = out['link-hover'] if is_plain else self.pane_colors(0, 'sectionss', hot, 'foreground')[0]
        out['primary-hover'] = out['link-hover'] if is_plain else self.pane_colors(0, 'mainsectionss', hot, 'foreground')[0]
        for number, name in ((110 if is_plain else 112, ('header', 'group-end')), (110, ('primary', 'primary-end'))):
            head = self.shell.bitmap(number).convert('RGB')
            y = head.height * 2 // 3
            out[name[0]], out[name[1]] = head.getpixel((6, y)), head.getpixel((head.width - 7, y))
        out = {f'explorer-{name}': hexa(color) for name, color in out.items()}
        if 26 in self.shell.data[RT_BITMAP]:
            art = self.shell.bitmap(26)
            path = ASSETS / 'pictures' / f'control-panel-{self.name}.png'
            self.kit.write(path, self.kit.png(art))
            out['explorer-category-art'] = f"url('../../assets/pictures/{path.name}')"
        else:
            out['explorer-category-art'] = 'none'
        return out

    def sheet(self):
        values, chrome = self.controls(), self.chrome()
        for name, image in chrome.items():
            if 'window-top' not in name or not name.endswith(('-center', '-center-fixed')):
                values[f"chrome-{name.split('/')[-1]}"] = self.css(image)
        return values | title_faces(chrome) | self.frames() | self.palette()


class Inspirat(Style):
    """Glyphes déjà dans les boutons, titre en dégradé horizontal, bouton « maison » sans texte."""

    def states(self, name, count, key=MAGENTA):
        """Barres de défilement portées de 15 à 17 pixels, ronds de 15 ramenés à 13."""
        cells = super().states(name, count, key)
        if name == 'SCROLLARROWS':
            return [stretch(cell, 17, 17, (2, 2, 2, 2)) for cell in cells]
        if name == 'SCROLLSHAFTVERTICAL':
            return [stretch(cell, 17, cell.height, (2, 2, 0, 0)) for cell in cells]
        return cells

    def image(self, name, key=MAGENTA):
        image = super().image(name, key)
        if name != 'RADIOBUTTON13':
            return image
        strip = Image.new('RGBA', (13, 104))
        for i in range(8):
            strip.paste(image.crop((1, i * 15 + 1, 14, i * 15 + 14)), (0, i * 13))
        return strip

    def window(self, out):
        for i, activity in enumerate(('active', 'inactive')):
            for suffix, name, height in (('', 'FRAMECAPTION', 30), ('-fixed', 'FRAMECAPTION', 29), ('-maximized', 'FRAMEMAXIMIZED', 26)):
                source = self.states(name, 2)[i]
                title = stretch(source, source.width, height, (27, 76, 0, 27) if name == 'FRAMECAPTION' else (46, 75, 16, 4))
                piece = f'window-borders/window-top-border-{activity}'
                out[f'{piece}-left{suffix}'] = title.crop((0, 0, 28, height))
                out[f'{piece}-right{suffix}'] = title.crop((title.width - 35, 0, title.width, height))
                out[f'{piece}-center{suffix}'] = title.crop((8, 0, title.width - 8, height))
        for kind, name in (('close', 'CLOSE'), ('minimize', 'MIN'), ('maximize', 'MAX'), ('restore', 'RESTORE'), ('help', 'HELP')):
            buttons = self.states(f'{name}BUTTON', 8)
            for i, state in CAPTION_STATES:
                out[f'window-buttons/{state.format(kind)}'] = centered(Image.new('RGBA', (19, 21)), buttons[i])

    def sheet(self):
        chrome = {}
        self.window(chrome)
        values = super().sheet()
        for suffix in ('', '-fixed'):
            for activity, off in (('active', ''), ('inactive', '-inactive')):
                values[f'title-face{suffix}{off}'] = self.css(chrome[f'window-borders/window-top-border-{activity}-center{suffix}'])
        values |= {
            'caption-button-width': '19px', 'progress-width': '49px',
            'start-button-width': '43px', 'start-button-padding': '0', 'start-button-text': '0', 'start-button-logo': 'none',
            'start-group-slice': '3 3 4 24', 'start-group-width': '3px 3px 4px 24px',
            'start-more-arrow-width': f"{self.image('STARTPANELMOREPROGARROW').width}px",
        }
        return values

    def chrome(self):
        out = super().chrome()
        for button, state in zip(self.states('STARTBUTTON', 3), ('default', 'hover', 'active')):
            image = Image.new('RGBA', (43, 30))
            image.paste(button, (0, 3))
            out[f'start-button-{state}-background-left'] = image
            out[f'start-button-{state}-background-right'] = out[f'start-button-{state}-background-center'] = Image.new('RGBA', (1, 30))
        return out


def main():
    folder = Path(sys.argv[1])
    for name in sys.argv[2:] or STYLES:
        style = (Inspirat if name.startswith('inspirat') else Style)(name, folder)
        write_sheet(ASSETS.parent / 'styles' / 'schemes' / f'{name}.css', f"[data-color-scheme='{name}']", style.sheet(), 'styles.py')
        print(name, 'ok')


if __name__ == '__main__':
    main()
