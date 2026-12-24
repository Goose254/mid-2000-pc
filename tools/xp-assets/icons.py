"""Icônes : d'où vient chacune dans Windows XP.

`fichier:numéro` désigne une icône ; toutes ses tailles sont gardées dans un
SVG qui affiche celle qui convient (voir `build.py`). Une taille à la suite
(`@16`) n'en garde qu'une, en PNG. Les autres viennent de bandes de boutons.
"""

MAGENTA, GREEN = (255, 0, 255), (0, 255, 0)

SHELL, NAV = 'shell32.dll', 'shell32.dll:204/206'

# nom : (source, taille naturelle)
ICONS = {
    # Panneau de configuration et outils
    'accessibility': ('shell32.dll:268', 48), 'admin-tools': ('main.cpl:500', 48),
    'category-accessibility': ('shell32.dll:268', 48), 'category-appearance': ('shell32.dll:270', 48),
    'category-add-remove': ('shell32.dll:271', 48), 'category-printers': ('shell32.dll:272', 48),
    'category-network': ('shell32.dll:273', 48), 'category-performance': ('shell32.dll:275', 48),
    'category-regional': ('shell32.dll:276', 48), 'category-sounds': ('shell32.dll:277', 48),
    'charmap': ('charmap.exe:111', 48), 'cleanup': ('cleanmgr.exe:104', 48), 'clock': ('timedate.cpl:200', 32),
    'cmd': ('cmd.exe:IDI_APPICON', 32), 'computer-management': ('mycomput.dll:201', 48),
    'defrag': ('dfrgres.dll:106', 48), 'device-manager': ('devmgr.dll:201', 48),
    'disk-management': ('dmdskres.dll:344', 48), 'event-viewer': ('els.dll:100', 48),
    'folder-options': ('shell32.dll:210', 32), 'font-file': ('shell32.dll:156', 48), 'fonts': ('shell32.dll:39', 48),
    'gamepad': ('joy.cpl:102', 48), 'keyboard': ('main.cpl:200', 48), 'mouse': ('main.cpl:100', 48),
    'msconfig': ('msconfig.exe:128', 48), 'network': ('netshell.dll:0', 48), 'network-places': ('shell32.dll:18', 48),
    'power': ('powercfg.cpl:202', 48), 'printer': ('shell32.dll:17', 48), 'regedit': ('regedit.exe:100', 48),
    'region': ('intl.cpl:200', 32), 'security': ('wscui.cpl:200', 48), 'services': ('filemgmt.dll:236', 48),
    'sound': ('mmsys.cpl:3004', 32), 'sound-muted': ('mmsys.cpl:4393', 32), 'taskbar': ('shell32.dll:40', 32),
    'firewall': ('sprt040c.dll:10605', 48), 'automatic-updates': ('wuaucpl.cpl:1', 48),
    'shield-red': ('wuaucpl.cpl:5', 32), 'shield-yellow': ('wuaucpl.cpl:4', 32), 'shield-green': ('wuaucpl.cpl:3', 32),
    # Accessoires et jeux
    'mixer': ('sndvol32.exe:300', 48), 'recorder': ('sndrec32.exe:10', 48), 'paint': ('mspaint.exe:2', 32),
    'paint-stretch-x': ('mspaint.exe:114', 32), 'paint-stretch-y': ('mspaint.exe:115', 32),
    'paint-skew-x': ('mspaint.exe:116', 32), 'paint-skew-y': ('mspaint.exe:117', 32),
    'notepad': ('notepad.exe:2', 32), 'solitaire': ('sol.exe:500', 32), 'spider': ('spider.exe:103', 32),
    'freecell': ('freecell.exe:601', 32), 'messenger': ('msnmsgr.exe:1', 48), 'on-screen-keyboard': ('osk.exe:APP_OSK', 16),
    # Fichiers et dossiers
    'desktop-place': ('shell32.dll:35', 32), 'show-desktop': ('shell32.dll:35', 32), 'file-blank': ('shell32.dll:1', 32),
    'folder-closed': ('main.cpl:605', 48), 'folder-open': ('main.cpl:606', 48), 'image-file': ('shimgvw.dll:2', 32),
    'my-pictures': ('shell32.dll:236', 48), 'program': ('shell32.dll:3', 32), 'system-file': ('shell32.dll:154', 32),
    'text-document': ('shell32.dll:152', 32), 'search-results': ('shell32.dll:23', 16),
    # Programmes, dossiers et menus
    'internet-explorer': ('iexplore.exe:32528', 32), 'html-file': ('iexplore.exe:32529', 32), 'reversi': ('rvsezm.exe:IDI_ICON', 32),
    'checkers': ('chkrzm.exe:IDI_ICON', 32), 'hearts': ('hrtzzm.exe:IDI_ICON', 32), 'movie-maker': ('moviemk.exe:128', 32),
    'movie-project': ('wmm2res.dll:63098', 32), 'calculator': ('calc.exe:SC', 32), 'display': ('desk.cpl:40', 32),
    'connection-wizard': ('icwconn1.exe:200', 32), 'activation': ('migpwd.exe:103', 32), 'windows-catalog': ('moricons.dll:108', 32),
    'default-programs': ('moricons.dll:114', 24), 'system-information': ('msinfo32.exe:128', 32), 'outlook-express': ('msoeres.dll:52', 32),
    'user-accounts': ('nusrmgr.cpl:200', 48), 'speech': ('sapi.cpl:138', 32), 'media-player': ('wmplayer.exe:IDR_MAINFRAME', 32),
    'media-player-setup': ('setup_wm.exe:71', 32), 'audio-file': ('wmplayer.exe:120', 32), 'tour': ('tourstrt.exe:100', 32),
    'address-book': ('wab.exe:IDI_ICON_ABOOK', 32), 'minesweeper': ('winmine.exe:100', 32), 'wordpad': ('wordpad.exe:128', 32),
    'system': ('sysdm.cpl:9', 32), 'task-manager': ('taskmgr.exe:107', 32), 'my-computer': ('shell32.dll:16', 32),
    'my-documents': ('shell32.dll:235', 32), 'documents-menu': ('mydocs.dll:100', 24), 'pictures-menu': ('mydocs.dll:101', 24),
    'my-music': ('shell32.dll:237', 32), 'folder': ('shell32.dll:4', 32), 'favorites': ('shell32.dll:44', 24), 'floppy-drive': ('shell32.dll:7', 32),
    'local-disk': ('shell32.dll:9', 32), 'cd-drive': ('shell32.dll:12', 32), 'program-folder': ('shell32.dll:20', 32),
    'recent-documents': ('shell32.dll:21', 24), 'search': ('shell32.dll:23', 24), 'shut-down': ('shell32.dll:28', 24),
    'log-off': ('shell32.dll:45', 24), 'windows-update': ('shell32.dll:47', 32), 'control-panel': ('shell32.dll:137', 24),
    'printers': ('shell32.dll:138', 24), 'run': ('shell32.dll:160', 32), 'msn': ('shell32.dll:239', 32), 'recycle-bin': ('shell32.dll:254', 32),
    'help': ('shell32.dll:263', 24), 'shared-folder': ('shell32.dll:267', 32),
    'share-overlay': ('shell32.dll:29', 32), 'shortcut-overlay': ('shell32.dll:30', 32),
    'network-drive': ('shell32.dll:10', 32), 'network-drive-off': ('shell32.dll:11', 32),
    'network-folder': ('shell32.dll:172', 32), 'workgroup': ('shell32.dll:19', 32),
    **{f'winchat-{n}': (f'winchat.exe:PHONE{i}', 32) for i, n in ((1, 'idle'), (2, 'talking'), (3, 'ringing'))},
    # Options Internet
    'inet-home': ('inetcplc.dll:1301', 32), 'inet-history': ('inetcplc.dll:1303', 32), 'inet-zone': ('inetcpl.cpl:1313', 32),
    'inet-privacy': ('inetcplc.dll:1307', 32), 'inet-personal': ('inetcplc.dll:1322', 32), 'inet-connection': ('inetcplc.dll:4460', 32),
    'inet-programs': ('inetcplc.dll:4490', 32),
    # Programmes ajoutés depuis le CD
    'internet-spades': ('shvlzm.exe:IDI_ICON', 32), 'internet-backgammon': ('bckgzm.exe:IDI_ICON', 32),
    'system-restore': ('rstrui.exe:110', 32), 'scheduled-tasks': ('mstask.dll:100', 32), 'performance': ('perfmon.exe:10', 32),
    'dxdiag': ('dxdiag.exe:7000', 32), 'magnifier': ('magnify.exe:128', 32), 'remote-desktop': ('mstsc.exe:101', 32),
    'phone-dialer': ('dialer.exe:102', 32), 'clipbook': ('clipbrd.exe:2', 32),
    # Lecteurs amovibles et disques
    'removable-drive': ('shell32.dll:8', 32), 'cd-audio': ('shell32.dll:41', 32), 'cd-rom': ('shell32.dll:294', 32),
    'cd-r': ('shell32.dll:295', 32), 'cd-rw': ('shell32.dll:296', 32),
    'compressed-folder': ('zipfldr.dll:101', 32), 'safe-removal': ('hotplug.dll:100', 32), 'cd-burn': ('shell32.dll:320@16', 16),
    'briefcase': ('syncui.dll:120', 32),
    # Boîtes de message
    'message-error': ('user32.dll:103', 32), 'message-warning': ('user32.dll:101', 32),
    'message-question': ('user32.dll:102', 32), 'message-info': ('user32.dll:104', 32),
    # Volet des tâches de l'Explorateur
    'task-checklist': ('shell32.dll:253@16', 16), 'task-copy': ('shell32.dll:243@16', 16), 'task-move': ('shell32.dll:241@16', 16),
    'task-documents': ('shell32.dll:235@16', 16), 'task-network': ('shell32.dll:18@16', 16),
    'task-new-folder': ('shell32.dll:319@16', 16), 'task-rename': ('shell32.dll:242@16', 16),
    'task-software': ('shell32.dll:271@16', 16), 'task-web-search': ('shdocvw.dll:111@16', 16),
    'address-go': ('shell32.dll:290@16', 16),
    # Petites icônes
    'contact': ('wab32res.dll:1915@16', 16),
    # Gestionnaire de périphériques : 16 pixels dans l'arbre, 32 dans les propriétés
    'device-audio': ('mmsys.cpl:3004', 16), 'device-computer': ('setupapi.dll:27', 16), 'device-controller': ('setupapi.dll:9', 16),
    'device-disabled': ('setupapi.dll:501', 16), 'device-disk': ('setupapi.dll:53', 16), 'device-display': ('setupapi.dll:1', 16),
    'device-floppy': ('setupapi.dll:50', 16), 'device-keyboard': ('setupapi.dll:3', 16), 'device-mouse': ('setupapi.dll:2', 16),
    'device-network': ('setupapi.dll:6', 16), 'device-optical': ('setupapi.dll:51', 16), 'device-port': ('setupapi.dll:23', 16),
    'device-processor': ('setupapi.dll:28', 16), 'device-usb': ('setupapi.dll:20', 16), 'device-legacy': ('setupapi.dll:19', 16),
    'device-resources': ('setupapi.dll:159', 16), 'device-problem': ('setupapi.dll:500', 16), 'device-unknown': ('setupapi.dll:18', 16),
    'reg-number': ('regedit.exe:206@16', 16), 'reg-string': ('regedit.exe:205@16', 16), 'wallpaper-none': ('shell32.dll:200@16', 16),
    'tray-network': ('netshell.dll:190@16', 16), 'tray-network-off': ('netshell.dll:195@16', 16),
    'zone-internet': ('inetcpl.cpl:1313@16', 16),
}

# Icônes superposées : connexion au réseau local (ordinateurs, câble, croix).
LAYERS = {
    'lan': (['netshell.dll:1916', 'netshell.dll:1903'], 48),
    'lan-off': (['netshell.dll:1917', 'netshell.dll:1903', 'netshell.dll:1920'], 48),
}

# nom : ({taille: (fichier, bitmap)}, case, couleur transparente)
_nav = {24: (SHELL, 204), 16: (SHELL, 206)}
_edit = {24: (SHELL, 214), 16: (SHELL, 216)}
_help = {24: ('helpctr.exe', 300), 16: ('helpctr.exe', 302)}
_mail = {24: ('msoeres.dll', 39), 16: ('msoeres.dll', 41)}
_folders, _list = {16: ('msoeres.dll', 16)}, {16: ('msoeres.dll', 2)}
_events, _service, _status = {16: ('els.dll', 100)}, {16: ('filemgmt.dll', 225)}, {16: ('msnmsgr.exe', 407)}

STRIPS = {
    **{f'browser-{n}': (_nav, i, None) for n, i in (('stop', 2), ('refresh', 3), ('home', 4), ('history', 12))},
    **{f'web-{n}': (_nav, i, None) for n, i in (('print', 7), ('edit', 9), ('media', 11), ('mail', 13))},
    'task-properties': (_edit, 15, None),
    **{f'help-{n}': (_help, i, None) for n, i in (('index', 3), ('support', 6), ('options', 7))},
    **{f'mail-{n}': (_mail, i, MAGENTA) for n, i in (
        ('addresses', 0), ('delete', 5), ('find', 7), ('new', 11), ('reply', 32), ('reply-all', 33), ('sendreceive', 36), ('forward', 47))},
    **{f'mail-{n}': (_folders, i, MAGENTA) for n, i in (('inbox', 7), ('outbox', 8), ('sent', 9), ('drafts', 11), ('local', 20))},
    **{f'mail-{n}': (_list, i, MAGENTA) for n, i in (('attachment', 8), ('unread', 9), ('read', 10), ('flag', 34))},
    **{f'event-{n}': (_events, i, GREEN) for n, i in (('success', 2), ('info', 4), ('warning', 5), ('error', 6))},
    **{f'service-{n}': (_service, i, MAGENTA) for n, i in (('start', 0), ('stop', 1), ('pause', 2), ('restart', 3))},
    **{f'status-{n}': (_status, i, MAGENTA) for n, i in (('online', 0), ('offline', 1), ('busy', 2), ('away', 3))},
}
