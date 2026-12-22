#!/usr/bin/env python3
"""Dessine les contrôles Luna (flèches, ascenseurs, listes, curseurs, coches).

Chaque élément est un petit SVG écrit au pixel près, un jeu par modèle de
couleurs. Résultat : `src/styles/controls-art.css` (bleu) et
`src/styles/schemes/{olive,silver}-art.css`, chargés avec le modèle.

    python3 tools/controls/build.py
"""
from pathlib import Path
from urllib.parse import quote

STYLES = Path(__file__).resolve().parents[2] / 'src' / 'styles'

CHEVRON = ['....x....', '...xxx...', '..xxxxx..', '.xxx.xxx.', 'xxx...xxx', '.x.....x.']
SPIN = ['...x...', '..xxx..', '.xxxxx.', 'xxx.xxx']


def uri(w, h, body, stretch=True):
    ratio = " preserveAspectRatio='none'" if stretch else ''
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='{w}' height='{h}'{ratio}>{body}</svg>"
    return 'url("data:image/svg+xml,' + quote(svg, safe="/:=' ,.()-;%<>").replace('<', '%3C').replace('>', '%3E') + '")'


def rect(x, y, w, h, fill, extra=''):
    return f"<path d='M{x} {y}h{w}v{h}h-{w}z' fill='{fill}'{extra}/>"


def gradient(name, stops, diagonal=True, vertical=False):
    end = "x2='0' y2='1'" if vertical else ("x2='1' y2='1'" if diagonal else '')
    return f"<linearGradient id='{name}' {end}>" + ''.join(
        f"<stop offset='{o}' stop-color='{c}'/>" for o, c in stops) + '</linearGradient>'


def pixels(rows, color, x=0, y=0):
    """Dessin au pixel : une ligne de texte par rangée, « x » pour un point."""
    path = ''
    for dy, row in enumerate(rows):
        start = None
        for dx, char in enumerate(row + '.'):
            if char == 'x' and start is None:
                start = dx
            elif char != 'x' and start is not None:
                path += f'M{x + start} {y + dy}h{dx - start}v1h-{dx - start}z'
                start = None
    return f"<path d='{path}' fill='{color}'/>"


def turned(rows, side):
    if side == 'up':
        return rows
    if side == 'down':
        return rows[::-1]
    columns = [''.join(row[i] for row in rows) for i in range(len(rows[0]))]
    return columns if side == 'left' else [c[::-1] for c in columns]


# --- Modèles de couleurs ---------------------------------------------------
# face : du coin haut gauche au coin bas droit ; edge : filet de la face, de
# haut en bas ; shadow : ombre sous le bouton et à sa droite.
BLUE = dict(
    glyph='#4d6185', glyph_off='#c9c9c2',
    face=[(0, '#e1eafe'), (.35, '#cddbfc'), (.55, '#c1d3fb'), (.75, '#b6cefb'), (1, '#aec8f7')],
    edge=[(0, '#c4d3f7'), (.5, '#b7caf5'), (1, '#b1c6f3')], corner='#dfe8fa',
    hot=[(0, '#fdffff'), (.5, '#dbe9fe'), (1, '#b9dafb')], hot_edge=[(0, '#b9cdf5'), (1, '#98b1e4')],
    down=[(0, '#6e8ef1'), (.5, '#a0b5f7'), (1, '#d2defa')], down_edge=[(0, '#8395d8'), (1, '#a9b9ee')],
    off=[(0, '#f7f7f3'), (1, '#e7e7de')], off_edge=[(0, '#e8e8df'), (1, '#e0e0d6')],
    shadow=('#9fb5d2', '#7c9fd3'), shadow_off=('#dcdcd0', '#c4c4af'),
    grip=('#eef4fe', '#8cb0f8'),
)
OLIVE = dict(
    glyph='#ffffff', glyph_off='#c9c9c2',
    face=[(0, '#c6d2a8'), (.4, '#b4c490'), (.7, '#a4b67d'), (1, '#96aa6c')],
    edge=[(0, '#b0bf8c'), (.5, '#9eb077'), (1, '#93a56b')], corner='#dbe2c8',
    hot=[(0, '#dfe8c6'), (.5, '#c6d3a4'), (1, '#b0c187')], hot_edge=[(0, '#b9c795'), (1, '#8a9c5f')],
    down=[(0, '#7f9156'), (.5, '#93a46c'), (1, '#aebd8b')], down_edge=[(0, '#74864b'), (1, '#94a56e')],
    off=[(0, '#f7f7f3'), (1, '#e7e7de')], off_edge=[(0, '#e8e8df'), (1, '#e0e0d6')],
    shadow=('#b4bd9c', '#8e9d6c'), shadow_off=('#dcdcd0', '#c4c4af'),
    grip=('#dfe7cd', '#7d8f55'),
)
SILVER = dict(
    glyph='#3f3d3d', glyph_off='#b8b8c4', frame='#9495a2',
    steps=['#ffffff', '#fbfcfc', '#f4f4f7', '#ececf1', '#e3e3eb', '#d9dae4', '#d1d2e0', '#cccddb', '#cbccda'],
    hot_steps=['#ffffff', '#ffffff', '#fbfcfc', '#f7f7fa', '#f1f1f5', '#e9e9f0', '#e1e2eb', '#dcdde8', '#dcdde8'],
    down_steps=['#a4a5b6', '#a9aabb', '#b1b2c2', '#babbca', '#c3c4d2', '#cccdd9', '#d4d5e0', '#dadbe5', '#dfe0e9'],
    grip=('#ffffff', '#9799b0'),
)


def luna_face(w, h, c, state, x=0, y=0):
    """Face arrondie : filet, coins clairs, dégradé en diagonale."""
    face, edge = (c['face'], c['edge']) if not state else (c[state], c[f'{state}_edge'])
    corner = c['corner'] if state != 'off' else '#f1f1ea'
    corners = ''.join(rect(cx, cy, 1, 1, corner) for cx in (x, x + w - 1) for cy in (y, y + h - 1))
    return (gradient('e', edge, vertical=True) + gradient('f', face)
            + rect(x, y, w, h, 'url(#e)') + corners + rect(x + 1, y + 1, w - 2, h - 2, 'url(#f)'))


def silver_face(w, h, c, state, x=0, y=0):
    """Bouton argenté : filet gris arrondi, double bord blanc, dégradé vertical."""
    steps = {'hot': c['hot_steps'], 'down': c['down_steps'], 'off': ['#f4f4f7'] * 9}.get(state, c['steps'])
    frame = c['frame'] if state != 'off' else '#c4c4cf'
    body = rect(x + 1, y, w - 2, h, frame) + rect(x, y + 1, w, h - 2, frame) + rect(x + 1, y + 1, w - 2, h - 2, '#fff')
    inner = h - 4
    stops = [(round(i / 13, 3), color) for i, color in enumerate(steps)] + [(1, steps[-1])]
    return gradient('s', stops, vertical=True) + body + rect(x + 2, y + 2, w - 4, inner, 'url(#s)')


def scroll_button(c, state, w=17, h=17):
    """Bouton d'ascenseur : bord blanc, ombre bleue dessous et à droite."""
    if 'steps' in c:
        return silver_face(w, h, c, state)
    side, below = c['shadow_off'] if state == 'off' else c['shadow']
    return (rect(w - 1, 2, 1, h - 4, side) + rect(2, h - 1, w - 4, 1, below) + rect(1, h - 2, 1, 1, side)
            + rect(w - 2, h - 2, 1, 1, side) + rect(1, 0, w - 2, h - 2, '#fff') + rect(2, h - 2, w - 4, 1, '#fff')
            + luna_face(w - 4, h - 3, c, state, 2, 1))


def grip(c, vertical):
    light, dark = c['grip']
    if vertical:
        body = ''.join(rect(0, y * 2, 6, 1, light) + rect(1, y * 2 + 1, 6, 1, dark) for y in range(4))
        return uri(7, 8, body, False)
    body = ''.join(rect(x * 2, 0, 1, 6, light) + rect(x * 2 + 1, 1, 1, 6, dark) for x in range(4))
    return uri(8, 7, body, False)


def spinner(c, state=''):
    """Deux flèches collées, une seule pièce comme dans les champs de XP."""
    glyph = c['glyph_off'] if state == 'off' else c['glyph']
    if 'steps' in c:
        faces = silver_face(17, 9, c, state) + f"<g transform='translate(0 9)'>{silver_face(17, 9, c, state).replace('#s', '#t').replace(chr(39) + 's' + chr(39), chr(39) + 't' + chr(39))}</g>"
    else:
        faces = luna_face(15, 16, c, state) + rect(1, 8, 13, 1, '#ffffff', " opacity='.35'")
    w, h = (17, 18) if 'steps' in c else (15, 16)
    x = (w - 7) // 2
    return uri(w, h, faces + pixels(SPIN, glyph, x, h // 2 - 6) + pixels(SPIN[::-1], glyph, x, h // 2 + 2))


def slider(colors, side='down'):
    """Repère de curseur : fût clair, bouts colorés, pointe vers la graduation."""
    light, mid, dark, deep = colors
    body = (
        rect(1, 0, 9, 1, '#b5c4cd') + rect(0, 1, 1, 14, '#b5c4cd') + rect(10, 1, 1, 14, '#778892')
        + rect(1, 1, 9, 1, light) + rect(1, 2, 9, 1, mid) + rect(1, 3, 9, 1, dark) + rect(9, 1, 1, 3, deep)
        + rect(1, 4, 9, 11, '#f3f3ef') + rect(1, 4, 1, 10, '#f7f7f4') + rect(8, 4, 1, 11, '#dcdcd9') + rect(9, 4, 1, 11, '#c3c3c0')
        + "<path d='M1 15h9l-4.500 5z' fill='#e6e6e2'/>"
    )
    for i in range(5):
        body += rect(i + 1, 14 + i, 1, 1, mid) + rect(i + 1, 15 + i, 1, 1, dark if i < 4 else mid)
        body += rect(9 - i, 14 + i, 1, 1, deep) + rect(9 - i, 15 + i, 1, 1, deep)
        body += rect(i, 15 + i, 1, 1, '#91a6b2') + rect(10 - i, 15 + i, 1, 1, '#6e7e88')
    body += rect(5, 20, 1, 1, '#80929e')
    turn = " transform='matrix(1 0 0 -1 0 21)'" if side == 'up' else ''
    return uri(11, 21, f'<g{turn}>{body}</g>')


CHECK = ['......x', '.....xx', 'x...xxx', 'xx.xxx.', 'xxxxx..', '.xxx...', '..x....']
GREENS = ('#6fd16e', '#49c547', '#21b81f', '#1b9619')
ORANGES = ('#fbd189', '#f9c050', '#f2a01e', '#d8870f')
BLUES = ('#b0c4f6', '#86a3f0', '#5f83e6', '#4468c9')
GREYS = ('#e4e4dc', '#dcdcd3', '#d0d0c4', '#c4c4b8')


def variables(c):
    out = {}
    luna = 'steps' not in c
    for state, suffix in (('', ''), ('hot', '-hot'), ('down', '-down'), ('off', '-off')):
        glyph = c['glyph_off'] if state == 'off' else c['glyph']
        out[f'combo-button{suffix}'] = uri(17, 17, luna_face(17, 17, c, state)) if luna else uri(17, 19, silver_face(17, 19, c, state))
        face = scroll_button(c, state)
        out[f'scroll-thumb{suffix}'] = uri(17, 17, face)
        for side in ('up', 'down', 'left', 'right'):
            rows = turned(CHEVRON, side)
            x, y = {'up': (4, 5), 'down': (4, 5), 'left': (5, 3), 'right': (6, 3)}[side]
            if not luna:
                y = y - 1 if side == 'up' else y
            out[f'scroll-{side}{suffix}'] = uri(17, 17, face + pixels(rows, glyph, x, y))
        out[f'spin-buttons{suffix}'] = spinner(c, state)
    out['combo-arrow'] = uri(9, 6, pixels(CHEVRON[::-1], c['glyph']), False)
    out['combo-arrow-off'] = uri(9, 6, pixels(CHEVRON[::-1], c['glyph_off']), False)
    out['scroll-grip-v'] = grip(c, True)
    out['scroll-grip-h'] = grip(c, False)
    out['combo-inset'] = '1px' if luna else '0px'
    out['combo-width'] = '17px'
    out['spin-width'] = '15px' if luna else '17px'
    # Contour du curseur d'ascenseur : bord blanc, filet et ombre.
    out['scroll-slice'] = '2 3 3 3' if luna else '2'
    out['scroll-slice-px'] = '2px 3px 3px' if luna else '2px'
    if luna:
        for state, suffix in (('face', ''), ('hot', '-hot'), ('down', '-down')):
            out[f'scroll-face{suffix}'] = ', '.join(color for _, color in c[state][1:])
    else:
        for state, suffix in (('steps', ''), ('hot_steps', '-hot'), ('down_steps', '-down')):
            out[f'scroll-face{suffix}'] = ', '.join(c[state][2:])
    return out


def shared():
    return {
        'slider-thumb': slider(GREENS), 'slider-thumb-hot': slider(ORANGES),
        'slider-thumb-down': slider(BLUES), 'slider-thumb-off': slider(GREYS),
        'check-mark': uri(7, 7, pixels(CHECK, '#21a121'), False),
        'check-mark-off': uri(7, 7, pixels(CHECK, '#cac8bb'), False),
    }


def write(path, selector, values):
    lines = '\n'.join(f'  --{name}: {value};' for name, value in values.items())
    path.write_text(f'/* Écrit par tools/controls/build.py : ne pas retoucher à la main. */\n{selector} {{\n{lines}\n}}\n')


write(STYLES / 'controls-art.css', ":where(:root),\n[data-color-scheme='blue']", {**variables(BLUE), **shared()})


# --- Habillage argenté et olive --------------------------------------------
# Barres de titre, boutons, barre des tâches et menu Démarrer des modèles
# « Argent » et « Vert olive », dessinés d'après des captures d'écran. Les deux
# partagent les mêmes formes, seules les teintes changent.
TITLE = ('#66667e #a8a7bf #ffffff #d7d8e2 #bcbccf #a8a7bf #a4a3be #acabc4 #afaec7 #b1b3c8 #b4b6c7 #b7b8c9 #b9bccc #bec0ce #bec0ce '
         '#c1c4d1 #c4c7d5 #cbcdd9 #d0d2dc #d6d7e0 #dcdee5 #e3e5eb #eaebf0 #f0f1f5 #f7f7f9 #fcfbfc #ffffff #e4e3e3 #bcbdcd #777792').split()
TITLE_OFF = ('#babac5 #eceef5 #ffffff #eceef5 #e4e5ed #d7d7e3 #d7d7e3 #d9d9e5 #dbdde6 #dcdde8 #dee0e6 #dedfea #e3e6e8 #e4e5ed #e5e6ed '
             '#e6e7ee #e8e9f0 #eaebf1 #ecedf3 #eeeff4 #f0f1f5 #f2f3f7 #f5f5f8 #f8f8fa #fafafc #fdfdfd #ffffff #f2f2f2 #dedee6 #c9c9d7').split()
BUTTON = ('#ffffff #f2f1f7 #e9e8f1 #e0dfea #dcdbe7 #d8d8e5 #d3d3e1 #d3d3e0 #cfd0dd #cbcbdc #c8cad9 #c3c4d6 #bcbdd1 #b8b9ce #b2b2ca '
          '#adaec6 #a7a8c2 #9c9ebe #8589b0').split()
BUTTON_HOT = ('#ffffff #ffffff #fafaff #f3f3fb #eff0f9 #ebecf7 #e6e7f4 #e4e5f3 #e1e2f1 #dddff0 #d9dbee #d4d6eb #cdcfe6 #c8cbe3 #c1c4de '
              '#babdd9 #b3b7d5 #a8add0 #8f95bf').split()
CLOSE = ('#f9e9b6 #f2b89e #edb49b #eb988b #e97e78 #e4746f #e4706e #e36c6c #e06c69 #e06a68 #de6767 #dc6565 #d96162 #d65f63 #d45c5f '
         '#d05a5f #cd595e #c6555c #aa3c55').split()
CLOSE_HOT = ('#fff3cf #fccdb6 #f9c5ae #f7ab9e #f5938b #f28982 #f28581 #f28280 #ef827d #ef807c #ed7d7b #eb7b79 #e87776 #e57577 #e37273 '
             '#df7073 #dc6f72 #d66b70 #b94f66').split()
TASK = ('#ffffff #fefeff #ffffff #fefefe #f8f9fa #f4f4f7 #eeeef3 #e8e8ee #e1e1ea #dadbe5 #d5d6e1 #cfd0df #cccddb #cccddb #cbccda '
        '#cbccda #cbccda #cbccda #cbccda #cbccda #cbccda #cbccda').split()
TRAY = TASK + '#c8cad8 #c5c6d6 #c1c3d2 #bcbfcf #b4b6cb #aaadc2 #8b8ca4 #61637c'.split()
TASKBAR = ('#7d7e99 #dadce8 #ffffff #dadce8 #b3b6c5 #9a99b1 #9a99b1 #9e9db6 #a2a5b8 #a3a5bc #a8abb8 #a8a9bf #b1b5bf #b3b6c5 #b8bcc5 '
           '#bbbdcd #c4c5ca #c6cad0 #d0d0d5 #d7d7d7 #dbdbdc #dfdfe1 #e1e0e3 #e3e2e4 #e6e4e6 #e9e8e8 #ecebec #e8e9e6 #bfc4d4 #83829d').split()




def ramp(start, end, count):
    """Teintes intermédiaires, bouts compris."""
    a, b = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (start, end))
    return ['#' + ''.join(f'{round(x + (y - x) * i / max(count - 1, 1)):02x}' for x, y in zip(a, b)) for i in range(count)]


def blend(colors, target, amount):
    return [ramp(c, target, 101)[round(amount * 100)] for c in colors]


START_SILVER = ('#0a760d #89cd70 #9edb7e #b2e98f #caebb2 #ebebee #d1ecbb #c8eaa9 #bfe6a0 #b2e090 #a4d884 #92cd74 #7fbf65 #74b45d #6bab56 '
                '#67a953 #60a64e #5ca34a #54a245 #499b39 #3c9430 #2b9028 #248f28 #258e2a #279130 #2a983c #349d4e #39a75f #42b375 #1d641d').split()
START_OLIVE = ('#4c6b2e #8ea665 #ced89c #dce4a8 #dce4a8 #d3dda0 #c4ce92 #b1c283 #a3b979 #97af6f #87a362 #789c59 #689050 #5b8640 #4f7a35 '
               '#497932 #477730 #477730 #487831 #487831 #487831 #487831 #477730 #4b7b34 #4f813c #538545 #588e4c #5d9554 #609858 #3a5423').split()
OLIVE_TITLE = ['#8f9872', '#dde2ce', '#dae3c7', '#c1cdac', '#a9b992', '#9faf85', *ramp('#a2b084', '#c6d2a5', 19), '#c0cea2', '#b9c59a', '#aeba8d', '#a6b083', '#9ca27e']
OLIVE_BUTTON = ramp('#aab58c', '#8b9768', 19)

METALS = dict(
    silver=dict(
        title=TITLE, title_off=TITLE_OFF, outline='#66667e', outline_off='#babac5', gleam='#fbfcfd', gleam_opacity=1,
        button=BUTTON, button_hot=BUTTON_HOT, button_frame='#6b758f', close=CLOSE, close_hot=CLOSE_HOT, close_frame='#a63944',
        glyph=('#252536', '#6e6d8f'), cross='#461e1a',
        task=TASK, task_top='#a6a7b0', task_line='#9495a2', task_below='#8a8b98', task_shine='#ffffff',
        task_down=['#a9aabb', '#b1b2c2', '#b7b8c7'] + ['#babbca'] * 16 + ['#bfc0ce', '#c5c6d3', '#cbccda'],
        task_hot=['#ffffff'] * 5 + ['#fbfbfd', '#f7f7fa', '#f2f2f7', '#eceef4', '#e8e9f1', '#e4e5ee', '#e0e1eb', '#dddee9'] + ['#dcdde8'] * 9,
        bar=TASKBAR, tray=TRAY, tray_edge=('#58596d', '#d7d8da'),
        start=START_SILVER, start_edge='#066009', start_side=('#ade68d', '#86c962', '#2b851e', '#308722', '#8dd47a'), start_rim='#14501c',
        menu=dict(frame=('#737383', '#a3a3ae', '#c0c0ca'), head=ramp('#aaa9bb', '#fefdff', 59), line=('#6d6d71',), column='#e8e7ee',
                  rule='#bbbbbf', foot=ramp('#e5e7eb', '#aba9c1', 38)),
    ),
    olive=dict(
        title=OLIVE_TITLE, title_off=blend(OLIVE_TITLE, '#e9ead8', .5), outline='#737b5c', outline_off='#b3b8a0', gleam='#e6ebd6', gleam_opacity=.6,
        button=OLIVE_BUTTON, button_hot=blend(OLIVE_BUTTON, '#e4edc4', .4), button_frame='#f3fadc',
        close=ramp('#dd6b56', '#c23f2c', 19), close_hot=ramp('#f08a74', '#d9553f', 19), close_frame='#f7efe0',
        glyph=None, cross=None,
        task=['#e6ecd0', '#dde3c1', *ramp('#dce5b9', '#c9d3a4', 20)], task_top='#8b956f', task_line='#8b956f', task_below='#7d865d', task_shine='#f3fadc',
        task_down=['#6b7453', *ramp('#737a5a', '#9ea585', 21)], task_hot=['#f3f8e2', '#ebf0d3', *ramp('#eaf1cc', '#d8e2b5', 20)],
        bar=['#9ba77a', '#d0dab7', '#c3cda8', '#a4b085', '#95a174', *ramp('#97a275', '#c6d2a5', 21), '#beca9d', '#abb78a', '#9ba77a', '#94a073'],
        tray=['#d0bea2', '#f0edd5', '#ebe8c2', '#e9e3b5', *['#ebe2b3'] * 19, '#e9e3b3', '#e6e0b0', '#e3ddaf', '#d8d1a6', '#cdc69d', '#c4bd94', '#beb78e'],
        tray_edge=('#7f8a5d', '#f7f5e6'),
        start=START_OLIVE, start_edge='#33521c', start_side=('#c3d391', '#97b56d', '#3f6e2a', '#4a7a35', '#8fb872'), start_rim='#2b4417',
        menu=dict(frame=('#727564', '#9b9d8f', '#b2b4a8'), head=ramp('#b9c692', '#cdd8b2', 59), line=('#928046', '#c27919', '#c3771d'), column='#f3f3e5',
                  rule='#b7a78d', foot=ramp('#d1d9b9', '#afbc8a', 38)),
    ),
)


def strip(colors, x, w, y=0):
    return ''.join(rect(x, y + i, w, 1, color) for i, color in enumerate(colors))


def rows_css(colors):
    """Dégradé CSS à paliers : une couleur par rangée de pixels."""
    return 'linear-gradient(180deg, ' + ', '.join(f'{c} {i}px {i + 1}px' for i, c in enumerate(colors)) + ')'


def title_corner(m, colors, frame, side, square=False):
    """Bout de barre de titre : coin arrondi et reflet clair le long du bord."""
    w, h = 8, len(colors)
    if square:
        body = strip(colors, 0, w)
    else:
        clip = f"<clipPath id='c'><path d='M0 {h}V7Q0 0 7 0h1v{h}z'/></clipPath>"
        body = (clip + f"<g clip-path='url(#c)'>{strip(colors, 0, w)}"
                f"<path d='M1.500 {h}V8Q1.500 2.500 8 2.500' fill='none' stroke='{m['gleam']}' opacity='{m['gleam_opacity']}'/></g>"
                f"<path d='M.5 {h}V7Q.5 .5 8 .5' fill='none' stroke='{frame}'/>")
    if side == 'right':
        body = f"<g transform='matrix(-1 0 0 1 {w} 0)'>{body}</g>"
    return uri(w, h, body, False)


# Croix de fermeture, relevée point par point : trait blanc, liseré sombre.
CROSS = ['.oo.......oo.', '.xxo.....oxx.', '.xxxo...oxxx.', '..xxxo.oxxx..', '...xxxoxxx...', '....xxxxx....', '....oxxxo....',
         '...oxxxxxo...', '..oxxx.xxxo..', '.oxxx...xxxo.', 'oxxx.....xxxo', '.xx.......xx.']


def window_button(m, kind, state):
    red = kind == 'close'
    colors = m[('close' if red else 'button') + ('_hot' if state == 'hover' else '')]
    if state == 'active':
        colors = [colors[-1 - i] if i else colors[-3] for i in range(len(colors))]
    frame = m['close_frame' if red else 'button_frame']
    # Coins arrondis : le premier point du bord est à demi transparent.
    body = (rect(2, 0, 17, 21, frame) + rect(0, 2, 21, 17, frame) + strip(colors, 1, 19, 1)
            + "".join(rect(x, y, 1, 1, frame) for x in (1, 19) for y in (1, 19))
            + "".join(rect(x, y, 1, 1, frame, " opacity='.45'") for x, y in
                      ((1, 0), (0, 1), (19, 0), (20, 1), (0, 19), (1, 20), (20, 19), (19, 20))))
    # Lueur des bords : plus vive sur les côtés du haut.
    body += ("<radialGradient id='g' cx='0' cy='0' r='.7'><stop stop-color='#fff' stop-opacity='.45'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient>"
             + rect(2, 2, 17, 17, 'url(#g)') if m['glyph'] is None else '')
    dark, mid = m['glyph'] or ('#ffffff', '#ffffff')
    if red:
        body += pixels([row.replace('o', '.') for row in CROSS], '#fff', 4, 4)
        if m['cross']:
            body += pixels([row.replace('x', '.').replace('o', 'x') for row in CROSS], m['cross'], 4, 4)
    elif m['glyph'] is None:
        if kind == 'minimize':
            body += rect(5, 13, 7, 3, '#fff')
        elif kind == 'maximize':
            body += pixels(['x' * 11] * 3 + ['x.........x'] * 7 + ['x' * 11], '#fff', 5, 5)
        elif kind == 'restore':
            body += pixels(['...xxxxxxxx', '...xxxxxxxx', '...x......x', 'xxxxxxxx..x', 'xxxxxxxx..x', 'x......x..x', 'x......xxxx', 'x......x...', 'x......x...', 'x......x...', 'xxxxxxxx...'], '#fff', 5, 5)
        else:
            body += "<path d='M7.500 8.500q0-3 3-3t3 3q0 1.500-1.500 2.500t-1.500 2.500' fill='none' stroke='#fff' stroke-width='2'/>" + rect(9, 15, 3, 2, '#fff')
    elif kind == 'minimize':
        body += rect(4, 13, 8, 4, '#fff') + rect(5, 13, 7, 3, dark) + rect(5, 14, 6, 2, mid)
    elif kind in ('maximize', 'restore'):
        def frame_box(x, y, w, h):
            return (rect(x - 1, y + 1, w, h, '#fff') + rect(x, y, w, h, dark) + rect(x + 1, y + 1, w - 2, 2, mid)
                    + rect(x + 1, y + 3, w - 2, h - 4, '#fff') + rect(x + 2, y + 4, w - 3, h - 5, colors[8]))
        body += frame_box(5, 5, 11, 11) if kind == 'maximize' else frame_box(8, 4, 8, 8) + frame_box(5, 8, 8, 8)
    else:
        q = ["<path d='M7.500 8.500q0-3 3-3t3 3q0 1.500-1.500 2.500t-1.500 2.500' fill='none' stroke='%s' stroke-width='%s'/>" % s for s in (('#fff', 3.4), (dark, 2.6), (mid, 1.6))]
        body += f"<g transform='translate(-.8 .6)'>{q[0]}</g>" + q[1] + q[2] + rect(8, 15, 3, 3, '#fff') + rect(9, 15, 3, 2, dark) + rect(9, 15, 2, 2, mid)
    if state == 'inactive':
        body = f"<g opacity='.5'>{body}</g>"
    return uri(21, 21, body)


def task_button(m, side, pressed, hover):
    """Bouton de fenêtre de la barre des tâches (25 pixels de haut)."""
    face = m['task_down'] if pressed else m['task_hot'] if hover else m['task']
    if pressed and hover:
        face = blend(face, '#ffffff', .2)
    line, below = m['task_line'], m['task_below']
    if side == 'center':
        return uri(1, 25, rect(0, 0, 1, 1, m['task_top']) + strip(face, 0, 1, 1) + rect(0, 23, 1, 2, below))
    w = 16 if side == 'left' else 7
    body = rect(1, 0, w - 1, 1, m['task_top']) + strip(face, 1, w - 1, 1) + rect(1, 23, w - 1, 2, below) + rect(0, 1, 1, 23, line)
    if not pressed and side == 'left':
        body += rect(1, 2, 1, 20, m['task_shine'])
    if side == 'right':
        body = f"<g transform='matrix(-1 0 0 1 {w} 0)'>{body}</g>"
    return uri(w, 25, body)


def start_button(m, side, state):
    """Bouton Démarrer : verre poli, tranche sombre et arrondie à droite."""
    rows = m['start']
    if state == 'hover':
        rows = blend(rows, '#ffffff', .16)
    elif state == 'active':
        rows = blend(rows, '#0c3408', .34)
    if side == 'center':
        return uri(1, 30, strip(rows, 0, 1))
    if side == 'left':
        return uri(8, 30, strip(rows, 0, 8) + rect(0, 0, 1, 30, '#c8c0c0', " opacity='.3'"))
    tint = {'hover': ('#ffffff', .16), 'active': ('#0c3408', .34)}.get(state)
    tones = m['start_side']
    flank = [c for a, b in zip(tones, tones[1:]) for c in ramp(a, b, 9)[:-1]][:30]
    # Largeur du bouton à chaque rangée, d'après les captures.
    edge = [5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 6, 6, 5, 4, 3]
    face = m['start']
    body = ''
    for y, w in enumerate(edge):
        light = 3 if y > 8 else 4 if y == 8 else w
        body += rect(0, y, w, 1, face[y])
        if w > light and y < 29:
            body += rect(light, y, w - light, 1, flank[y])
        if 1 < y < 24:
            body += rect(0, y, min(3, w), 1, '#ffffff', " opacity='.2'")
        if y > 20 and y < 29:
            body += rect(max(w - 4 - (y - 21) // 3, 0), y, 2, 1, '#b6f0a4', " opacity='.5'")
        if 0 < y < 29:
            body += rect(w - 1, y, 1, 1, m['start_rim'])
        if w < 8 and 0 < y < 29:
            body += rect(w, y, 1, 1, '#ffffff', " opacity='.8'")
        if tint:
            body += rect(0, y, w, 1, tint[0], f" opacity='{tint[1]}'")
    return uri(8, 30, body, False)


def start_menu(m):
    """Fond du menu Démarrer : bandeau, deux colonnes, bandeau du bas."""
    c = m['menu']
    w, h = 380, 478
    body = f"<clipPath id='c'><path d='M0 {h}V7Q0 0 7 0H373Q380 0 380 7V{h}z'/></clipPath><g clip-path='url(#c)'>"
    body += rect(0, 0, w, h, c['frame'][0]) + rect(1, 1, w - 2, h - 2, c['frame'][1]) + rect(2, 2, w - 4, h - 4, c['frame'][2])
    body += (gradient('t', [(0, c['head'][0]), (1, c['head'][-1])], vertical=True) + gradient('f', [(0, c['foot'][0]), (1, c['foot'][-1])], vertical=True))
    body += "<path d='M3 65V8Q3 3 8 3H372Q377 3 377 8V65z' fill='url(#t)'/>"
    body += strip(c['line'], 2, w - 4, 67 - len(c['line']))
    body += rect(2, 67, 188, 370, '#fff') + rect(190, 67, 1, 370, c['rule']) + rect(191, 67, 187, 370, c['column'])
    body += rect(2, 437, w - 4, 1, c['frame'][0]) + rect(3, 438, w - 6, 37, 'url(#f)') + '</g>'
    # Cadre de la photo, avec son ombre.
    body += ("<rect x='8.500' y='9.500' width='52' height='52' rx='3' fill='#000' opacity='.3'/>"
             "<rect x='7' y='7' width='52' height='52' rx='3' fill='#fff'/>")
    return uri(w, h, body, False)


def metal_chrome(m):
    out = {}
    for name, colors, frame in (('active', m['title'], m['outline']), ('inactive', m['title_off'], m['outline_off'])):
        flat = colors[:5] + colors[9:]
        fixed = colors[:13] + colors[14:]
        suffix = '' if name == 'active' else '-inactive'
        out[f'title-face{suffix}'] = rows_css(colors)
        out[f'title-face-fixed{suffix}'] = rows_css(fixed)
        for side in ('left', 'right'):
            out[f'chrome-window-top-border-{name}-{side}'] = title_corner(m, colors, frame, side)
            out[f'chrome-window-top-border-{name}-{side}-fixed'] = title_corner(m, fixed, frame, side)
            out[f'chrome-window-top-border-{name}-{side}-maximized'] = title_corner(m, flat, frame, side, True)
        out[f'chrome-window-top-border-{name}-center-maximized'] = uri(1, 26, strip(flat, 0, 1))
    for kind in ('help', 'minimize', 'maximize', 'restore', 'close'):
        for state in ('default', 'hover', 'active'):
            out[f'chrome-active-{kind}-button-{state}'] = window_button(m, kind, state)
        out[f'chrome-inactive-{kind}-button'] = window_button(m, kind, 'inactive')
    for press in ('active', 'inactive'):
        for state in ('default', 'hover'):
            for side in ('left', 'center', 'right'):
                out[f'chrome-taskbar-button-{press}-{state}-{side}'] = task_button(m, side, press == 'active', state == 'hover')
    for state in ('default', 'hover', 'active'):
        for side in ('left', 'center', 'right'):
            out[f'chrome-start-button-{state}-background-{side}'] = start_button(m, side, state)
    out['chrome-start-menu-background'] = start_menu(m)
    out['chrome-taskbar-gradient'] = uri(1, 30, strip(m['bar'], 0, 1))
    out['chrome-taskbar-tools-background-center'] = uri(1, 30, strip(m['tray'], 0, 1))
    out['chrome-taskbar-tools-background-left'] = uri(5, 30, rect(0, 0, 1, 30, m['tray_edge'][0]) + rect(1, 0, 1, 30, m['tray_edge'][1]) + strip(m['tray'], 2, 3))
    return out


for name, controls in (('olive', OLIVE), ('silver', SILVER)):
    write(STYLES / 'schemes' / f'{name}-art.css', f"[data-color-scheme='{name}']", {**variables(controls), **metal_chrome(METALS[name])})
