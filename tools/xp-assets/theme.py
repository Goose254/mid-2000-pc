"""Thème Luna : contrôles, cadres, barre des tâches et menu Démarrer, dans les trois couleurs.

`luna.mst` contient les bitmaps ; ses .ini donnent les marges de découpe reprises
ici (gauche, droite, haut, bas). Le bleu remplace les images de `src/assets` ; les
contrôles et les autres modèles vont dans des feuilles de style, en images incluses.
"""
import base64

from PIL import Image

from source import keyed

MAGENTA = (255, 0, 255)
RED = (255, 0, 0)
SCHEMES = {'blue': ('BLUE', 'blue_ss.dll'), 'olive': ('HOMESTEAD', 'home_ss.dll'), 'silver': ('METALLIC', 'metal_ss.dll')}
CONTROL_STATES = ('', '-hot', '-down', '-off')
CAPTION_STATES = ((0, 'active-{}-button-default'), (1, 'active-{}-button-hover'), (2, 'active-{}-button-active'), (4, 'inactive-{}-button'))


def stretch(image, width, height, margins):
    """Étire le milieu et les bords, pas les coins, comme Windows."""
    left, right, top, bottom = margins

    def bands(size, out, start, end):
        return ((0, start, 0, start), (start, size - end, start, out - end), (size - end, size, out - end, out))

    result = Image.new('RGBA', (width, height))
    for x0, x1, left_out, right_out in bands(image.width, width, left, right):
        for y0, y1, top_out, bottom_out in bands(image.height, height, top, bottom):
            if x1 > x0 and y1 > y0 and right_out > left_out and bottom_out > top_out:
                part = image.crop((x0, y0, x1, y1)).resize((right_out - left_out, bottom_out - top_out), Image.NEAREST)
                result.paste(part, (left_out, top_out))
    return result


def centered(image, glyph):
    result = image.copy()
    result.alpha_composite(glyph, ((image.width - glyph.width) // 2, (image.height - glyph.height) // 2))
    return result


def rows(image, x):
    """Dégradé CSS d'une colonne de pixels, une bande par rangée."""
    colors = ['#%02x%02x%02x' % image.getpixel((x, y))[:3] for y in range(image.height)]
    return f"linear-gradient(180deg, {', '.join(f'{color} {y}px {y + 1}px' for y, color in enumerate(colors))})"


class Theme:
    def __init__(self, kit, scheme):
        self.kit, (self.prefix, self.shell) = kit, SCHEMES[scheme]

    def image(self, name, key=MAGENTA):
        return keyed(self.kit.bitmap('luna.mst', f'{self.prefix}_{name}_BMP'), key)

    def margins(self, section, luna):
        """Marges de découpe d'une classe : celles de Luna ; les autres styles les lisent dans leur .ini."""
        return luna

    def states(self, name, count, key=MAGENTA):
        image = self.image(name, key)
        height = image.height // count
        return [image.crop((0, i * height, image.width, (i + 1) * height)) for i in range(count)]

    def pane(self, number):
        return keyed(self.kit.bitmap(self.shell, number), MAGENTA)

    def css(self, image):
        return f'url("data:image/png;base64,{base64.b64encode(self.kit.png(image)).decode()}")'

    def controls(self):
        """Variables des contrôles ; chaque état a la sienne, sauf les coches, en une bande."""
        out = {}
        combo, combo_glyph = self.states('COMBOBUTTON', 4), self.states('COMBOBUTTONGLYPH', 4)
        arrows, arrow_glyphs = self.states('SCROLLARROWS', 16), self.states('SCROLLARROWGLYPHS', 16)
        spin_up, spin_down = self.states('SPINBUTTONBACKGROUNDUP', 4), self.states('SPINBUTTONBACKGROUNDDOWN', 4)
        spin_up_glyph, spin_down_glyph = self.states('SPINUPGLYPH', 4), self.states('SPINDOWNGLYPH', 4)
        thumb_v, thumb_h = self.states('SCROLLTHUMBVERTICAL', 4), self.states('SCROLLTHUMBHORIZONTAL', 4)
        grip_v, grip_h = self.states('SCROLLTHUMBGRIPPERVERTICAL', 4), self.states('SCROLLTHUMBGRIPPERHORIZONTAL', 4)
        for i, state in enumerate(CONTROL_STATES):
            out[f'combo-button{state}'] = self.css(stretch(combo[i], 17, 19, self.margins('combobox.dropdownbutton', (3, 3, 3, 3))))
            for j, side in enumerate(('up', 'down', 'left', 'right')):
                out[f'scroll-{side}{state}'] = self.css(centered(arrows[j * 4 + i], arrow_glyphs[j * 4 + i]))
            spin = Image.new('RGBA', (15, 19))
            spin.paste(centered(stretch(spin_up[i], 15, 9, self.margins('spin.up', (4, 4, 4, 4))), spin_up_glyph[i]), (0, 0))
            spin.paste(centered(stretch(spin_down[i], 15, 10, self.margins('spin.down', (4, 4, 4, 4))), spin_down_glyph[i]), (0, 9))
            out[f'spin-buttons{state}'] = self.css(spin)
            if state != '-off':
                out[f'scroll-thumb-v{state}'], out[f'scroll-thumb-h{state}'] = self.css(thumb_v[i]), self.css(thumb_h[i])
                out[f'scroll-grip-v{state}'], out[f'scroll-grip-h{state}'] = self.css(grip_v[i]), self.css(grip_h[i])
        for i, state in ((0, ''), (3, '-off')):
            out[f'combo-arrow{state}'] = self.css(combo_glyph[i].crop((1, 1, 10, 7)))
        # Boutons : normal, survolé, enfoncé, éteint, par défaut.
        for image, state in zip(self.states('BUTTON', 5), (*CONTROL_STATES, '-default')):
            out[f'button-art{state}'] = self.css(image)
        # Boutons des barres d'outils : survolé, enfoncé, choisi, choisi et survolé.
        for i, state in ((1, '-hot'), (2, '-down'), (4, '-on'), (5, '-on-hot')):
            out[f'tool-art{state}'] = self.css(self.states('TOOLBARBUTTONS', 6)[i])
        # Curseurs : la quatrième case est celle du clavier.
        slider = self.image('TRACKBARDOWN13', None)
        slider = self.states('TRACKBARDOWN13', 5, slider.getpixel((0, 20))[:3])
        for i, state in zip((0, 1, 2, 4), CONTROL_STATES):
            out[f'slider-thumb{state}'] = self.css(slider[i])
        # Coches : vides puis cochées, quatre états chaque fois.
        out['check-art'] = self.css(self.image('CHECKBOX13').crop((0, 0, 13, 104)))
        out['radio-art'] = self.css(self.image('RADIOBUTTON13'))
        out['progress-art'] = self.css(self.image('PROGRESSCHUNK'))
        track = self.states('SCROLLSHAFTVERTICAL', 4)[0]
        out['scroll-track'] = ', '.join('#%02x%02x%02x %dpx %dpx' % (*track.getpixel((x, 8))[:3], x, x + 1) for x in range(17))
        # Menu Démarrer : traits, flèche verte, cadre des sous-menus et entrée survolée.
        out['start-programs-separator'] = self.css(self.image('STARTPROGRAMSSEPARATOR'))
        out['start-places-separator'] = self.css(self.image('STARTPLACESSEPARATOR'))
        out['start-more-arrow'] = self.css(self.image('STARTPANELMOREPROGARROW'))
        out['start-more-arrow-hot'] = self.css(self.image('STARTPANELMOREPROGARROWHOT'))
        out['start-group'] = self.css(self.image('STARTGROUPBACKGROUND'))
        out['start-group-separator'] = self.css(self.image('STARTGROUPSEPERATOR', RED))
        out['start-group-hot'] = '#%02x%02x%02x' % self.states('STARTGROUPTOOLBARBUTTON', 3, RED)[1].getpixel((6, 0))[:3]
        # Volet de l'Explorateur : replier puis déplier, normal et survolé.
        for start, kind in ((100, ''), (104, '-primary')):
            for i, state in enumerate(('collapse', 'collapse-hot', 'expand', 'expand-hot')):
                out[f'pane{kind}-{state}'] = self.css(self.pane(start + i))
        return out

    def chrome(self):
        """Images des fenêtres, de la barre des tâches et du menu Démarrer, par nom de fichier."""
        out = {}
        self.window(out)
        for button, state in zip(self.states('STARTBUTTON', 3), ('default', 'hover', 'active')):
            # Le liseré clair des deux dernières rangées passe sous le bas de l'écran.
            button = stretch(button, 99, 32, self.margins('start::button', (6, 52, 13, 14)))
            for side, box in (('left', (0, 8)), ('center', (8, 47)), ('right', (47, 99))):
                out[f'start-button-{state}-background-{side}'] = button.crop((box[0], 0, box[1], 30))
        # La case de 28 pixels en couvre 30 ; seules 25 rangées ne sont pas vides.
        tasks = self.states('TASKBANDBUTTON', 6)
        for i, state in ((0, 'inactive-default'), (1, 'inactive-hover'), (4, 'active-default'), (5, 'active-hover')):
            task = stretch(tasks[i], 60, 30, self.margins('taskband::toolbar.button', (17, 5, 15, 8)))
            for side, box in (('left', (0, 17)), ('center', (30, 31)), ('right', (53, 60))):
                out[f'taskbar-buttons/taskbar-button-{state}-{side}'] = task.crop((box[0], 3, box[1], 28))
        out['taskbar-gradient'] = stretch(self.image('TASKBARBACKGROUND'), 50, 30, self.margins('taskbar.backgroundbottom', (0, 0, 15, 11))).crop((20, 0, 21, 30))
        tray = stretch(self.image('TASKBARTRAY', RED), 110, 30, self.margins('traynotifyhoriz::traynotify.background', (34, 10, 12, 12)))
        out['taskbar-tools-background-left'] = tray.crop((9, 0, 34, 30))
        out['taskbar-tools-background-center'] = tray.crop((50, 0, 51, 30))
        out['start-menu-background'] = self.start_menu()
        return out

    def window(self, out):
        """Barre de titre et ses boutons."""
        caption, maximized = self.states('FRAMECAPTION', 2), self.states('FRAMEMAXIMIZED', 2)
        for i, activity in enumerate(('active', 'inactive')):
            for suffix, source, height in (('', caption, 30), ('-fixed', caption, 29), ('-maximized', maximized, 26)):
                title = stretch(source[i], 100, height, (28, 35, 9, 17) if height != source[i].height else (28, 35, height, 0))
                name = f'window-borders/window-top-border-{activity}'
                out[f'{name}-left{suffix}'] = title.crop((0, 0, 28, height))
                out[f'{name}-right{suffix}'] = title.crop((65, 0, 100, height))
                out[f'{name}-center{suffix}'] = title.crop((48, 0, 49, height))
        for kind in ('close', 'minimize', 'maximize', 'restore', 'help'):
            buttons, glyphs = self.states('CLOSEBUTTON' if kind == 'close' else 'CAPTIONBUTTON', 8), self.states(f'{kind.upper()}GLYPH', 8)
            for i, name in CAPTION_STATES:
                out[f'window-buttons/{name.format(kind)}'] = centered(buttons[i], glyphs[i])

    def start_menu(self):
        """Fond du menu : bandeau (64), deux colonnes (373), actions (41)."""
        menu = Image.new('RGBA', (380, 478))
        menu.paste(stretch(self.image('STARTUSERPANEL'), 380, 64, self.margins('startpanel.userpane', (59, 60, 62, 0))), (0, 0))
        menu.alpha_composite(stretch(self.image('USERTILEBACKGROUND'), 62, 62, (6, 10, 6, 10)), (1, 1))
        menu.paste(stretch(self.image('STARTPANELMFUBACKGROUND'), 190, 373, self.margins('startpanel.proglist', (2, 153, 3, 0))), (0, 64))
        menu.paste(stretch(self.image('STARTPANELMOREPROGBACKGROUND'), 190, 30, self.margins('startpanel.moreprograms', (3, 0, 0, 1))), (0, 407))
        menu.paste(stretch(self.image('STARTPANELPLACESBACKGROUND'), 190, 373, self.margins('startpanel.placeslist', (172, 7, 3, 1))), (190, 64))
        menu.paste(stretch(self.image('STARTPANELLOGOFFBACKGROUND'), 380, 41, self.margins('startpanel.logoff', (49, 47, 0, 38))), (0, 437))
        return menu


def title_faces(chrome):
    return {f'title-face{suffix}{off}': rows(chrome[f'window-borders/window-top-border-{activity}-center{suffix}'], 0)
            for suffix in ('', '-fixed') for activity, off in (('active', ''), ('inactive', '-inactive'))}


def write_sheet(path, selector, values, by='build.py'):
    lines = '\n'.join(f'  --{name}: {value};' for name, value in values.items())
    path.write_text(f'/* Écrit par tools/xp-assets/{by} : ne pas retoucher à la main. */\n{selector} {{\n{lines}\n}}\n', encoding='utf-8', newline='\n')


def build_theme(kit):
    styles = kit.assets.parent / 'styles'
    for scheme in SCHEMES:
        theme = Theme(kit, scheme)
        values, chrome = theme.controls(), theme.chrome()
        for name, image in chrome.items():
            if 'window-top' in name and name.endswith(('-center', '-center-fixed')):
                continue  # Le titre est un dégradé : `--title-face`.
            if scheme == 'blue':
                kit.write(kit.assets / f'{name}.png', kit.png(image))
            else:
                values[f"chrome-{name.split('/')[-1]}"] = theme.css(image)
        if scheme == 'blue':
            path, selector = styles / 'controls-art.css', ':where(:root, [data-color-scheme])'
        else:
            path, selector = styles / 'schemes' / f'{scheme}-art.css', f"[data-color-scheme='{scheme}']"
            values |= title_faces(chrome)
        write_sheet(path, selector, values)
