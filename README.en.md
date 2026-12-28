[Français](README.md) · **English**

# Mid-2000 PC

A 2004 PC running Windows XP, recreated in the browser: the BIOS doing its
POST, the Windows XP boot screen, the welcome screen, then a full desktop with
its windows, taskbar and Start menu.

**Live demo: [https://mid-2000-pc.douay.me/](https://mid-2000-pc.douay.me/)**

![Screenshot](./screenshot.png)

## Features

- **Full boot sequence**: BIOS screen with POST and memory test (beep
  included), Windows XP boot screen, logon screen, welcome screen with the
  startup sound.
- **Your desk, computer off**: at shutdown you move back from the screen and see the
  room, lit according to the real time. You can change the CD and the floppy there, and
  the button on the tower takes you back into the screen, down to the BIOS.
- **BIOS Setup**: reachable with the `Del` key during POST, by keyboard or
  mouse; its settings are kept.
- **Windows XP desktop**: draggable icons, resizable windows, animated
  minimizing, cascade and tile, a taskbar that groups and hides itself, a Start
  menu with recent documents, blue, olive and silver themes, wallpapers and
  screen savers.
- **Explorer**: five views, folder tree, task pane, drag and drop, undo,
  Recycle Bin, properties, folder options, "Customize This Folder", compressed
  folders and the Search Companion, all on a virtual disk kept in the browser.
- **Floppy, CD and USB key**: disks to insert and eject, formatting, AutoPlay,
  CD burning, safe removal.
- **The noises of the machine**: a fan that speeds up under load, a hard disk that
  scratches when a program opens or while defragmenting, the floppy drive, the CD tray,
  and the cell phone next to the speakers that buzzes before some messages. It is all
  computed; "Sounds and Audio Devices" turns it up, down or off.
- **Accessories**: Notepad, WordPad (RTF documents), Paint, standard and
  scientific Calculator, Picture Viewer, Windows Media Player with
  visualizations, Windows Movie Maker, Sound Recorder, Character Map,
  Magnifier, On-Screen Keyboard, ClipBook Viewer, Phone Dialer, Remote Desktop
  Connection, and a command prompt (`dir`, `copy`, `tree`, `.bat` files).
  Documents print, with page setup and preview.
- **Internet Explorer**: a small period Web that ships with the PC, history,
  favorites, downloads to the virtual disk, security options, a pop-up blocker.
- **The real Web of 2005**: a real address shows the page as it was, on the same day
  in 2005, from archive.org's Wayback Machine. Set the PC's clock to 1999, and you get
  the Web of 1999.
- **Real programs to install**: the "Essayez-Moi" site offers shareware written
  in Rust for this project. You download, install and uninstall it; each program
  runs on its own, can stop responding or crash, and can be ended from Task
  Manager.
- **DOOM**: the first episode, to download from the same place. Keyboard, mouse,
  music, games saved on the virtual disk, and full screen. Owners of the full game
  can add their own levels file: it stays in the browser.
- **Your own home page**: an endless game inside Internet Explorer, in the manner
  of Cookie Clicker. Visits earn points, points buy spinning stars, a guestbook or
  a webring; the page fills up and people start to come. Whatever you try in
  Windows is published on it, and helps it grow.
- **Seven programs to win there**: Pixel, a cat who lives on the desktop, Desk
  Smasher, Fish Tank, Zero Gravity, Cube and its four desktops, the Gratin demo,
  and Zicamp, the skinned player. Each can be tried for one minute, as many times as
  you like. "Unlock everything", on their site or with `?tout=1` in the address,
  gives them all without playing. Nothing that belongs to Windows is locked.
- **Julien's floppy**: another system, for real. A tool writes it, the PC restarts
  from it, and KolibriOS takes over from Windows with its desktop and its
  twenty-five games. You swap floppies with the PC front panel, and the two systems
  leave each other files on them.
- **Household Computers**: this program, on the desktop, opens each of the other PCs in
  a new tab, says which ones are on, and takes you back to their tab.
- **A second PC, SALON**: another computer with its own disk and accounts. The two share
  folders (`\\SALON`, network drives), send each other messages (`net send`), chat letter
  by letter (`winchat`), and Remote Desktop shows its real desktop, open programs included.
- **Grandma Josette's computer**: she writes that her PC no longer works. A button in her
  letter opens it in a new tab; her tower also waits by the desk once yours is off. Repair
  it with Windows' own tools: safe mode, Device Manager, `msconfig`, Registry, System
  Restore. No list says what to do: you give the computer back, and she answers by mail.
- **Kevin's computer**: his dad gets home in twenty minutes and is going to check it. You
  take his seat, tidy up, then watch the mouse move by itself: his dad opens the real menus
  and finds whatever you forgot. The ending depends on the state of the disk. His homepage
  is there too: edit it in Notepad and send it with `ftp`.
- **What is there to do?** [A-ESSAYER.en.md](A-ESSAYER.en.md) says, for each thing
  to try, where to go, what to do and what happens. The simulator's "XP Tips" site
  shows the same inventory and ticks what has been tried.
- **Mail and messaging**: Outlook Express, Address Book and Windows Messenger,
  with correspondents who live inside the PC.
- **Games**: Minesweeper, Solitaire, FreeCell, Spider Solitaire, Hearts,
  Reversi, Checkers, Spades and Backgammon, and "Heavy Weather", an original
  pinball game made for this project.
- **System**: Task Manager, Control Panel (Display, Sounds, Mouse, Power,
  Network, Printers, User Accounts...), administrative tools (Services, Device
  Manager, Event Viewer), Registry Editor, `msconfig` and safe mode, Disk
  Defragmenter, System Restore, Scheduled Tasks, Performance Monitor, DirectX
  Diagnostic Tool, Help and Support Center, and a blue
  screen if you end the wrong process. End `explorer.exe` and the desktop and the
  taskbar are gone until you start it again.
- **Session and shutdown**: passwords, fast user switching, stand by, log off,
  shut down and restart.

What is left to do and the known limitations are listed in
[ROADMAP.md](ROADMAP.md) (in French).

## Internationalisation

The whole interface exists in French and English, and a test checks that both
catalogues match. The browser language is detected, and Regional Options in
Control Panel lets you change it. The BIOS, its Setup and the blue screen stay
in English, as on a real machine.

## Architecture

```
src/
├── App.tsx            boot state machine (BIOS → boot → session → desktop)
├── apps/              one application per folder (Explorer, Paint, WordPad,
│   │                  InternetExplorer, Solitaire...)
│   └── registry.ts    central registry: the manifest of every application
├── common/
│   ├── stores/        global Zustand state (windows, applications, session, accounts...)
│   ├── fs/            virtual file system and its tests
│   ├── machine/       noises of the fan, the disk and the phone
│   ├── types/         shared types (AppTemplate, WindowInfo)
│   ├── constants/     layout constants (taskbar height)
│   └── i18n/          fr / en catalogues
├── components/        shell components: atoms, molecules, organisms, templates
└── i18n.ts            i18next initialisation
programs/              programs in Rust, and DOOM in C, compiled to WebAssembly; KolibriOS
```

**From power-on to the desktop.** `src/App.tsx` holds a state machine
(`BootStage`): `bios` → `windows-boot` → `logon` → `windows-splash-screen` →
`desktop`, plus `bios-setup`, `logoff`, `shutting-down`, `poweroff` and `bsod`.
Each screen is a component in `src/components/templates/`; the boot screens
report completion through a callback. The BIOS, BIOS Setup, boot and blue
screens are drawn on a 2D `<canvas>`, scaled to the window by
`src/components/wrapper/Display.tsx`. Requests coming from the desktop (log
off, shut down, restart, blue screen) go through
`src/common/stores/systemStore.ts`, which `App.tsx` watches; a restart goes
back to the BIOS without reloading the page.

**Window manager.** `src/common/stores/windowsStore.ts` owns the list of
windows (`WindowInfo`: position, size, stacking order, minimized / maximized
state, React content) and the actions that change it: open, close, bring to
front, move, resize, minimize, maximize. The desktop
(`src/components/templates/Desktop/Desktop.tsx`) renders one `Window` per
entry; the taskbar reads the same store.

**Application model and registry.** An application is described in two halves
(`src/common/types/appTemplate.ts`). Its manifest (`AppManifest`: identifier
such as `notepad.exe`, name, icons, `multiInstance`, default window size) is
written once in the central registry, `src/apps/registry.ts`, together with
its executable names and the places where it appears (desktop icons, Start
menu entries). Its code (`AppImplementation`, exported by the `main.tsx` of
its folder) provides the `MainWindow` component, an optional notification-area
icon and an `init(pid, args)` function that opens the window and returns a
controller (`killInstance`). The desktop, the Start menu and the Run dialog
read the registry and import no application; Run looks the typed name up in
it, ignoring case.

**Loading on demand.** The registry refers to an application's code only
through a dynamic `import()`: Vite turns it into a separate file, downloaded
on first launch. The initial JavaScript only holds the boot sequence, the
desktop, the window manager and the registry manifests. `launchApp(id, args)`
in `src/common/stores/appsStore.ts` loads the code, then calls `startApp`,
which assigns the `pid`, calls `init` and keeps the list of instances that
Task Manager relies on. The window is opened only once the code and its
styles have arrived; meanwhile the desktop shows the Windows XP "arrow +
hourglass" cursor. If a startup file does not arrive, the page would stay empty:
a script written in `index.html` reloads it, at most twice, then shows a message.
Later on, Windows reports the missing file (`MissingFile.tsx`), because the site has
moved to a new version or the connection failed; the next restart of the PC reloads the page.

**Virtual file system.** `src/common/fs/` models the `C:` drive as a tree of
folders and text files, with a Recycle Bin, and the `A:`, `D:` and `E:` drives as
disks you insert (`media.ts`). The `useFsStore` store exposes an
API close to a real file system (`stat`, `readDir`, `readFile`, `writeFile`,
`mkdir`, `rename`, `move`, `copy`, `remove`...). Every change is applied to a
copy and then saved to an IndexedDB database (`diskStorage.ts`); on first
launch an initial tree is created. Explorer and every program that
opens a document are built on it.

**Programs in Rust.** `src/apps/Programs` runs WebAssembly modules stored on the
virtual disk, each in its own Web Worker, and shows their controls with the
simulator's components. The `.wasm` files are versioned: Rust is only needed to
rebuild them (`npm run programs`). To write one, see
[programs/README.md](programs/README.md) (in French). DOOM stands apart, with its
origin and licence: [programs/doom/README.md](programs/doom/README.md) (in French).

**Home page and programs to win.** `src/apps/HomePage/engine` holds the whole game
(prices, visits, upgrades, trophies) and displays nothing; `store.ts` moves it
forward while a window shows the page, and `components` draws it. The programs live
in `src/apps/Shareware`: their `.exe` only names a folder, loaded at launch. Only
these two folders know about licences; a test checks that nothing in Windows depends
on them.

**The real Web.** The simulation's own Web lives entirely under `.pc`; any other `http`
address goes to the Wayback Machine (`src/apps/InternetExplorer/wayback.ts`), which
picks the copy nearest to the day on the PC's clock. `ArchivedPage.tsx` shows it in an
`iframe` without forms, downloads or new windows; the scripts of the time, which slow
everything down, wait for a click in the yellow bar. The browser says nothing of what
happens in there: focus gives clicks away, and an extra step in its history keeps the
mouse's Back button from leaving the simulation. The tests answer in archive.org's place.

**Julien's floppy.** KolibriOS runs in v86, a PC emulator. The floppy remains a tree
of files like any other; `src/common/fs/fat12.ts` turns it into a real image at boot,
then reads back what KolibriOS wrote on it. Origin, licences and inner workings:
[programs/kolibrios/README.md](programs/kolibrios/README.md) (in French).

**The noises of the machine.** `src/common/machine` first decides when the disk head
moves and how fast the fan spins (`disk.ts`, `fan.ts`, `crackle.ts`, tested without any
sound), then plays it with Web Audio (`synth.ts`). The virtual disk and the programs
report their work with one line (`activity.ts`); a long job calls `startWork`.
`setMachineProfile('worn')` gives a tired tower. Nothing is played before the first
gesture, nor while the tab is hidden.

**Inventory.** A new feature comes with its entry in `A-ESSAYER.md` and
`A-ESSAYER.en.md`, and with a call to `tried('identifier')` where it happens. The
tests in `src/common/tips` fail when a program, a web page or an entry has been
forgotten.

**Tests.** Vitest covers the logic that has no interface: file system, windows,
registry, commands, document formats, game rules. Playwright (`e2e/`) checks the
built site in a real browser, on desktop and phone.

**What is kept in the browser.** Everything is local: the file system in an
IndexedDB database (`src/common/fs/diskStorage.ts`), the user accounts, the
settings, the history and the scores in `localStorage`. There is no server and no online account.
Only one thing leaves the browser, once you agree: the real addresses opened in Internet
Explorer, which are looked up on archive.org.
"Local Storage Management" (`stormgmt.msc`, under System Tools) shows, exports,
imports and deletes each item; declare new keys in
`src/apps/StorageManager/catalog.ts`.

**The computers** (`src/common/network/`). A page is PC-2005, SALON (`?pc=salon`),
Grandma Josette's (`?pc=josette`) or Kevin's (`?pc=kevin`); a browser lock (Web Locks) makes sure only one screen
runs each of them. "Household Computers" (`src/apps/HomeComputers/`) reads those locks to
know which ones are open; a new computer goes into `MACHINES`, then gets a name, a
description and a tower in that program.

**Grandma Josette's PC.** `src/josette/prepare.ts` writes her disk and settings before
the first boot, with the unwanted programs of `src/apps/Junk/`. They are real files,
real `Run` values and a real driver: nothing knows that you are repairing. `verdict.ts`
looks at the state of the PC when you give it back, and `letters.ts` makes the letter
from it.

**Kevin's PC.** `src/kevin/` works the same way; what the two share is in
`src/common/guests/`. When the countdown ends (`countdown.ts`), `verdict.ts` reads the
state of the PC and the ending is settled. The scene (`father/`) only acts it out:
`hand.ts` sends real mouse events to the real elements on the screen, and a missed
gesture changes nothing.

**Original images and sounds.** Icons, the Luna theme, cards, sounds and
characters come from a Windows XP CD, read by `tools/xp-assets/` (Python)
without installing or running anything from it:

```bash
pip install pefile pillow
# E:/I386: the CD, or the mounted ISO image. ffmpeg converts the long sounds.
python tools/xp-assets/build.py E:/I386
# Only some of them
python tools/xp-assets/build.py E:/I386 --only icons,theme
```

The other visual styles (Royale, Royale Noir, Zune, Embedded, Luna Inspirat) come
from `.msstyles` files, read by `tools/xp-assets/styles.py`; their origin and rights
are in [src/styles/schemes/README.md](src/styles/schemes/README.md) (in French).

The output goes to `src/assets` and to the `*-art.css` sheets in `src/styles`;
it is versioned, so the tool is only needed to rebuild it. Neither the ISO
image nor Microsoft's fonts are in the repository.

## Tech stack

- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 6](https://vitejs.dev/)
- [Zustand](https://zustand-demo.pmnd.rs/) for global state
- SCSS Modules
- [i18next](https://www.i18next.com/) / react-i18next (fr / en)
- Canvas 2D for the BIOS and boot screens
- [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/) for tests

## Getting started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Lint the code
npm run lint

# Check types
npm run typecheck

# Run the tests
npm run test

# Run the browser tests (after npm run build)
npm run test:e2e

# Build for production
npm run build

# Preview the production build
npm run preview
```

## Credits

- Developed by [Vincent Douay](https://douay.me).
- Minesweeper is the work of my brother [Florian Douay](https://florian.douay.me).
- The real period pages come from the Internet Archive's
  [Wayback Machine](https://web.archive.org/), which is not connected with this project.

## Disclaimer

This project is a nostalgic tribute to Windows XP, made for fun. It is
**not affiliated with, sponsored by, or endorsed by Microsoft Corporation**.
Windows XP and its visual and audio elements (icons, the Bliss wallpaper,
the Luna theme, system sounds, characters, boot screens) are trademarks and works of Microsoft
Corporation, used here solely as a tribute/parody. The project's source code
is released under the [MIT licence](LICENSE); the assets evoking Windows XP
are excluded from it.

The Royale, Royale Noir, Zune and Embedded styles are also works of Microsoft; Luna
Inspirat is a work of krosavcheg. None is under the MIT licence:
[origin and rights](src/styles/schemes/README.md) (in French).

DOOM is a work and a trademark of its owners, who have no link with this project.
Its engine (`programs/doom` and `src/apps/Programs/wasm/doom.wasm`) is under the
[GNU GPL 2](programs/doom/COPYING), and its levels, those of the shareware
version, under [id Software's licence](programs/doom/wad/copyright.txt).

KolibriOS, v86 and SeaBIOS (`programs/kolibrios`) are free software by their authors,
who have no link with this project. Each keeps its licence:
[GNU GPL 2, BSD and GNU LGPL 3](programs/kolibrios/README.md) (in French).
