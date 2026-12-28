# Things to try

Everything you can do in this Windows XP, how to get there, and what happens next. The simulator's "XP Tips" site
(`www.astuces-xp.pc`) shows this file and ticks off what has already been tried.

A new feature always comes with its entry, here and in [A-ESSAYER.md](A-ESSAYER.md). An entry starts with
`<!-- id : programs and pages it shows -->`, then a title and three lines: where, how, result. The simulator knows it was tried
through `src/common/tips/detect.ts` (opening the program or the page is enough) or through a `tried('id')` call at the exact
place where the thing happens. Tests check that every program and every page has an entry.

<!-- bureau -->
## Desktop and windows

<!-- fenetres-mosaique : explorer.exe -->
### Cascade or tile the windows
- **Where**: Right-click the taskbar
- **How**: Open three programs. Right-click an empty part of the taskbar, then "Cascade Windows" or "Tile Windows Vertically".
- **Result**: The windows arrange themselves, side by side or in a staircase.

<!-- boutons-lateraux-souris : explorer.exe -->
### Go back with the side buttons of the mouse
- **Where**: An Explorer window
- **How**: Open My Documents, then My Pictures. Point at the window and press the back button on the side of the mouse.
- **Result**: The window returns to the previous folder, and the real browser stays on the page.

<!-- selection-au-lasso -->
### Lasso several icons
- **Where**: The desktop
- **How**: Press the button on an empty spot of the desktop and drag a rectangle around some icons. Then drag one of them.
- **Result**: The icons you touch light up, then move together.

<!-- infobulle-securite : wscui.cpl -->
### Make the red shield go away
- **Where**: The shield next to the clock
- **How**: Click it. Under "Virus Protection", press "Recommendations...", tick "I have an antivirus program that I'll monitor myself.", then OK.
- **Result**: The line reads "NOT MONITORED" and the shield is gone, with no antivirus at all.

<!-- nettoyage-bureau : fldrclnr.dll -->
### Let Windows tidy the desktop
- **Where**: Right-click the desktop > Arrange Icons By
- **How**: Choose "Run Desktop Cleanup Wizard", then "Next >" and "Finish".
- **Result**: The ticked shortcuts move into a folder named "Unused Desktop Shortcuts".

<!-- jeux -->
## Games

<!-- doom-shareware : www.essayez-moi.pc/doom -->
### Play DOOM inside Windows
- **Where**: Internet Explorer > www.essayez-moi.pc > DOOM
- **How**: Download, "Open", install. In the game menu pick New Game. Ctrl fires, Space opens doors.
- **Result**: The first episode, nine levels, with music. Games are saved to the disk (F2) and Alt+Enter goes full screen.

<!-- doom-mes-niveaux : www.essayez-moi.pc/doom -->
### Add the full game's levels to DOOM
- **Where**: DOOM > Levels menu
- **How**: Click "Add My Levels...", then "Browse..." and pick your own DOOM.WAD or DOOM2.WAD on your real computer.
- **Result**: DOOM restarts with those levels. The file stays in the browser and is not sent anywhere.

<!-- solitaire-vegas : sol.exe -->
### Play Solitaire for Vegas money
- **Where**: Start > All Programs > Games > Solitaire
- **How**: Game > Options..., choose Vegas and check "Cumulative Score". Play, then press F2 to redeal.
- **Result**: The game starts at -$52. Each card moved up to a suit pile earns $5, and the debt carries over.

<!-- solitaire-cascade : sol.exe -->
### Win and watch the cards bounce
- **Where**: Start > All Programs > Games > Solitaire
- **How**: Right-click the table to send every possible card up at once. Finish the game ("Draw One" helps).
- **Result**: The kings leave first and bounce away, leaving a trail. A click stops the cascade.

<!-- freecell-partie-11982 : freecell.exe -->
### Try FreeCell game #11982
- **Where**: Start > All Programs > Games > FreeCell
- **How**: Press F3, type 11982, then OK.
- **Result**: The same deal as on Windows, famous for being unwinnable. A given number always deals the same cards.

<!-- spider-indice : spider.exe -->
### Ask Spider for a move
- **Where**: Start > All Programs > Games > Spider Solitaire
- **How**: Choose "Easy: One Suit", then press A a few times.
- **Result**: The cards to move, then their destination, light up in turn. With no move left you hear a ding.

<!-- spider-enregistrer-partie : spider.exe -->
### Pick up a Spider game later
- **Where**: Start > All Programs > Games > Spider Solitaire
- **How**: Play a few moves, press Ctrl+S, close the game, reopen it and press Ctrl+O.
- **Result**: The game comes back card for card, score and move count included.

<!-- dame-de-pique-noms : mshearts.exe -->
### Rename the three opponents
- **Where**: Start > All Programs > Games > Hearts
- **How**: Game > Options... (F7), type the names of three people you know. Then Help > Quote...
- **Result**: Pauline, Michele and Ben give way to your names. The quote is a line from Julius Caesar.

<!-- dame-de-pique-tonnerre : mshearts.exe -->
### Hear the queen of spades land
- **Where**: Start > All Programs > Games > Hearts
- **How**: Turn on Game > Sound (F8), pass three cards and play until the queen of spades comes out.
- **Result**: A sound of her own greets the queen, worth 13 points. The first heart played has one too.

<!-- reversi-expert : reversi.exe -->
### Beat the computer at Reversi on Expert
- **Where**: Start > All Programs > Games > Reversi
- **How**: Options > Expert, then go for the four corners.
- **Result**: Valid moves are marked on the board. The status bar counts black and white discs.

<!-- dames-prise-obligatoire : checkers.exe -->
### Force a jump at checkers
- **Where**: Start > All Programs > Games > Checkers
- **How**: Push the red pieces forward and set one in front of a white piece to force the jump. Ctrl+Z takes a move back.
- **Result**: Jumping is compulsory, for the computer as for you: "You must jump."

<!-- demineur-999-mines : winmine.exe -->
### Ask Minesweeper for 999 mines
- **Where**: Start > All Programs > Games > Minesweeper
- **How**: Game > Custom..., type Height 24, Width 30, Mines 999, then OK.
- **Result**: The counter shows 667, the most this board takes. Even so, the first square you click is never a mine.

<!-- demineur-deux-boutons : winmine.exe -->
### Open eight squares with both buttons
- **Where**: Start > All Programs > Games > Minesweeper
- **How**: Flag the mines around a number, then click that number with both buttons at once, or with the wheel button.
- **Result**: All the other neighboring squares open at once. A wrong flag blows everything up.

<!-- demineur-son : winmine.exe -->
### Make Minesweeper tick
- **Where**: Start > All Programs > Games > Minesweeper
- **How**: Check Game > Sound, then click a square.
- **Result**: The timer ticks every second. Winning and blowing up have their own noises too.

<!-- demineur-record : winmine.exe -->
### Sign the Minesweeper best times
- **Where**: Start > All Programs > Games > Minesweeper
- **How**: Game > Beginner and clear the board. On your first record, type your name.
- **Result**: The "Fastest Mine Sweepers" table keeps your name and time. F2 starts another game.

<!-- flipper-sauver-navire : grostemps.exe -->
### Rescue a ship on the pinball table
- **Where**: Start > All Programs > Games > Heavy Weather (or Run > pinball)
- **How**: Hold Space, then let go. Flippers S and L, or the arrows. Send the ball into the cave on the right and follow the panel.
- **Result**: A ship in distress is announced, with a countdown. Six ships in harbor start the great storm.

<!-- flipper-tilt : grostemps.exe -->
### Shake the table until it tilts
- **Where**: Start > All Programs > Games > Heavy Weather
- **How**: While a ball is rolling, press D, K or G three times in a row.
- **Result**: First "Easy, the table is moving!", then TILT: the flippers go dead and the bonus is lost.

<!-- flipper-a-plusieurs : grostemps.exe -->
### Take turns at pinball, four players
- **Where**: Start > All Programs > Games > Heavy Weather
- **How**: Options > Number of Players > 4 Players. Pass the keyboard after each ball.
- **Result**: The panel announces "Player 2, ball 1. Your watch." The best scores sign the lighthouse register.

<!-- atout-pique-zone : shvlzm.exe -->
### Look for three players on Zone.com
- **Where**: Start > All Programs > Games > Internet Spades
- **How**: Click Play and wait for the table to fill, then bid a number of tricks.
- **Result**: It searches for three players, then seats you with a partner and two opponents, just like 2001.

<!-- atout-pique-zero-aveugle : shvlzm.exe -->
### Bid nil without looking at your cards
- **Where**: Start > All Programs > Games > Internet Spades
- **How**: When it is time to bid, before "Show Cards", click "Double Nil".
- **Result**: The cards were face down. Now you must take no trick at all, for twice the stakes.

<!-- zone-conversation : shvlzm.exe, bckgzm.exe -->
### Say hello to the table
- **Where**: Start > All Programs > Games > Internet Spades
- **How**: Once seated, open the "(Select a message to send)" list under the game and pick "Hello" or "Nice try".
- **Result**: The line appears in the chat and a player often answers a few seconds later.

<!-- backgammon-zone : bckgzm.exe -->
### Play backgammon against a stranger
- **Where**: Start > All Programs > Games > Internet Backgammon
- **How**: Click Play, wait for the opponent, roll the dice (Alt+O) and drag the checkers.
- **Result**: An opponent turns up after a short search. You play a match, doubling cube included.

<!-- backgammon-doubler : bckgzm.exe -->
### Double the stakes at backgammon
- **Where**: Start > All Programs > Games > Internet Backgammon
- **How**: On your turn, before rolling, click Double (Alt+D).
- **Result**: The opponent either accepts or declines and loses the game.

<!-- programmes -->
## Programs

<!-- tache-planifiee : mstask.exe -->
### Start a program on a schedule
- **Where**: Start > All Programs > Accessories > System Tools > Scheduled Tasks
- **How**: Double-click "Add Scheduled Task", pick Calculator, a time two minutes from now, and finish.
- **Result**: At the chosen time, Calculator opens by itself.

<!-- defragmenter : dfrg.msc -->
### Defragment the disk
- **Where**: Start > All Programs > Accessories > System Tools > Disk Defragmenter
- **How**: Click "Analyze", then "Defragment", and watch the disk map.
- **Result**: Fragmented files slowly tidy themselves up over about 45 seconds.

<!-- dxdiag-cube : dxdiag.exe -->
### Spin the Direct3D cube
- **Where**: Start > Run > dxdiag
- **How**: Display tab, "Test Direct3D", then answer Yes and OK.
- **Result**: A cube spins full screen, once each for Direct3D 7, 8 and 9, and DxDiag asks whether you saw it.

<!-- perfmon-compteur : perfmon.msc -->
### Graph a performance counter
- **Where**: Start > Run > perfmon.msc
- **How**: Click "Add" (Ctrl+I), pick an object and a counter, "Add", then open a few windows.
- **Result**: A new line scrolls along with the system ones. Histogram (Ctrl+B) and Report (Ctrl+R) change the view.

<!-- cmd-couleurs : cmd.exe -->
### Turn the command prompt green on black
- **Where**: Start > Run > cmd
- **How**: Type color 0a, then title Matrix. color 1f gives a blue background.
- **Result**: The text and the window title change at once. color 00 is refused.

<!-- cmd-taskkill : cmd.exe -->
### Kill a program from the command line
- **Where**: Start > Run > cmd
- **How**: Open Notepad with start notepad, read tasklist, then type taskkill /im notepad.exe.
- **Result**: The window vanishes without asking to save, and the prompt reports the process was terminated.

<!-- cmd-shutdown-annuler : cmd.exe -->
### Start a shutdown countdown, then cancel it
- **Where**: Start > Run > cmd
- **How**: Type shutdown -s -t 60 -c "Bedtime", then shutdown -a before it runs out.
- **Result**: A shutdown window counts down with your comment. shutdown -a makes it go away.

<!-- apercu-de-police : fontview.exe -->
### See a font at every size
- **Where**: Start > Run > control fonts
- **How**: Double-click a font, then scroll down.
- **Result**: The alphabet, then "The quick brown fox jumps over the lazy dog" from 12 to 72 points.

<!-- narrateur : narrator.exe -->
### Have Narrator read the screen
- **Where**: All Programs > Accessories > Accessibility > Narrator
- **How**: Tick "Read typed characters", then type in Notepad and Tab from button to button.
- **Result**: Every key and button is spoken aloud, if a voice is available.

<!-- clavier-visuel-survol : osk.exe -->
### Type without clicking
- **Where**: All Programs > Accessories > Accessibility > On-Screen Keyboard
- **How**: Open Notepad, then Settings > "Typing Mode..." > "Hover to select". Rest the mouse on a letter.
- **Result**: The key presses itself after a short wait.

<!-- loupe-negative : magnify.exe -->
### Magnify the screen in inverted colors
- **Where**: All Programs > Accessories > Accessibility > Magnifier
- **How**: In "Magnifier Settings", tick "Invert colors" and raise the level. Move the mouse around.
- **Result**: A strip at the top shows, large and negative, whatever is under the pointer.

<!-- caractere-musical : charmap.exe -->
### Copy a music note
- **Where**: All Programs > Accessories > System Tools > Character Map
- **How**: Scroll to the bottom, double-click ♫, "Copy", then press Ctrl+V in Notepad.
- **Result**: The note lands in your text, through the clipboard.

<!-- aide-f1 : helpctr.exe -->
### Press F1 for help
- **Where**: Inside any program
- **How**: Open Minesweeper and press F1. Then look up another word in "Search".
- **Result**: Help and Support Center opens on the topic of that program.

<!-- visite-guidee : tourstart.exe -->
### Take the guided tour
- **Where**: Start > All Programs > Accessories > Tour Windows XP
- **How**: Move with "Next" and try the button offered on each topic.
- **Result**: Five topics, from basics to games, each opening the program it describes.

<!-- rondepi-nuit : iexplore.exe, www.essayez-moi.pc/, www.essayez-moi.pc/rondepi -->
### Make a crop circle
- **Where**: Internet Explorer > www.essayez-moi.pc > Rondépi
- **How**: Download, install and start Rondépi. Pick a sample such as "The wheel", then click "Spend the Night" (F9).
- **Result**: The figure is flattened into the field overnight. In the morning, news from the farmer, the police or the paper.

<!-- rondepi-tirage : www.essayez-moi.pc/rondepi -->
### Freeze Rondépi with a contest print
- **Where**: Rondépi > File > Contest Print...
- **How**: Accept the warning and wait.
- **Result**: The window turns "(Not Responding)" while it computes, then comes back on its own. Kevin thought his PC had crashed.

<!-- souffrepc-memoire : taskmgr.exe, www.essayez-moi.pc/souffrepc -->
### Feed SouffrePC 16 MB at a time
- **Where**: SouffrePC, installed from www.essayez-moi.pc
- **How**: Click "Eat 16 MB" eight times, then open Task Manager.
- **Result**: The drawn PC turns red and sticks its tongue out, and the process memory climbs. "Spit it all out" does not give it back.

<!-- calculatrice-binaire : calc.exe -->
### See -1 written in hex
- **Where**: Start > All Programs > Accessories > Calculator
- **How**: View > Scientific. Type 1, click +/-, then select Hex. Then select Bin.
- **Result**: The display shows FFFFFFFFFFFFFFFF, then a long row of 1s. Byte cuts the number down to eight bits.

<!-- calculatrice-factorielle : calc.exe -->
### Ask for the factorial of 171
- **Where**: Start > All Programs > Accessories > Calculator
- **How**: View > Scientific, type 170 then n!. Click C, type 171 then n!.
- **Result**: 170! gives a huge number. 171! shows "Overflow." and only C and CE still answer.

<!-- calculatrice-heures-minutes : calc.exe -->
### Turn 2.75 hours into hours and minutes
- **Where**: Start > All Programs > Accessories > Calculator
- **How**: View > Scientific. Type 2.75, then click dms. To go back, check Inv and click dms again.
- **Result**: The display shows 2.45: two hours and forty-five minutes. With Inv you get 2.75 back.

<!-- lecteur-visualisations : wmplayer.exe -->
### Watch the music swirl
- **Where**: Start > All Programs > Windows Media Player
- **How**: Click Play, then the "Select visualization or album art" button under the picture and pick "Ambience: Swirl". Try "View full screen".
- **Result**: Colored trails follow the sound. Muting (F7) does not freeze the drawing.

<!-- lecteur-musique-du-vrai-ordinateur : wmplayer.exe -->
### Play a song from the real computer
- **Where**: Start > All Programs > Windows Media Player
- **How**: Click "Show or hide the menu bar", then File > Open from your real computer... and pick audio files.
- **Result**: The songs play in the 2004 player, visualization included. Several files make a playlist.

<!-- film-diaporama-titre : moviemk.exe -->
### Cut a movie from the sample pictures
- **Where**: Start > All Programs > Windows Movie Maker
- **How**: Double-click two pictures in the collection, then "Make titles or credits". "View video transitions": drag Circle onto the second clip. Play.
- **Result**: The title appears on a colored background, then one picture replaces the other through an opening circle.

<!-- film-etirer-clip : moviemk.exe -->
### Stretch a picture on the timeline
- **Where**: Start > All Programs > Windows Movie Maker
- **How**: Add a picture, click "Show Timeline", then drag the right edge of the clip.
- **Result**: The clip gets longer and the picture stays on screen longer, from 1 to 60 seconds.

<!-- film-regarder-wmv : moviemk.exe, mplayer2.exe -->
### Save the movie as .wmv and watch it
- **Where**: Start > All Programs > Windows Movie Maker
- **How**: With at least one clip, click "Save to my computer", save "My movie.wmv", then answer Yes.
- **Result**: The small Windows Media Player 6.4 opens and starts the movie. Space pauses it.

<!-- film-voix-en-bande-son : sndrec32.exe, moviemk.exe -->
### Narrate a movie with your own voice
- **Where**: Start > All Programs > Accessories > Entertainment > Sound Recorder
- **How**: Record a few words with the microphone, then File > Save. In Movie Maker, "Import audio or music", pick that file and play the movie.
- **Result**: Your voice plays over the pictures. A ♪ with the file name appears above the clips.

<!-- magnetophone-a-l-envers : sndrec32.exe -->
### Play the "tada" backwards
- **Where**: Start > All Programs > Accessories > Entertainment > Sound Recorder
- **How**: File > Open..., type C:\WINDOWS\Media\tada.wav. Effects > Reverse, then Play. Try "Add Echo" too.
- **Result**: The Windows sound plays from the end to the start. The green trace follows along.

<!-- magnetophone-voix-acceleree : sndrec32.exe -->
### Record yourself and play it twice as fast
- **Where**: Start > All Programs > Accessories > Entertainment > Sound Recorder
- **How**: Click the red Record button, allow the microphone, speak, then Stop. Effects > Increase Speed (by 100%), then Play.
- **Result**: The voice turns squeaky and half as long. Recording stops by itself after one minute.

<!-- paint-papier-peint : mspaint.exe -->
### Make your drawing the wallpaper
- **Where**: Start > All Programs > Accessories > Paint
- **How**: Draw something, then File > Set As Background (Tiled). Save the picture when Paint asks.
- **Result**: The drawing repeats across the whole desktop. The "Centered" version puts it once in the middle.

<!-- paint-gomme-couleur : mspaint.exe -->
### Erase just one color from a drawing
- **Where**: Start > All Programs > Accessories > Paint
- **How**: Draw in red and blue. In the palette, left-click red, right-click yellow. Pick the Eraser and rub with the right button.
- **Result**: Red turns yellow under the eraser. Blue and everything else stay put.

<!-- paint-courbe : mspaint.exe -->
### Bend a line with the Curve tool
- **Where**: Start > All Programs > Accessories > Paint
- **How**: Pick Curve, drag a straight line, then drag twice beside it, in two opposite directions.
- **Result**: The first drag bends the line, the second makes an S. The line is set after the second one.

<!-- paint-incliner : mspaint.exe -->
### Slant a picture by 30 degrees
- **Where**: Start > All Programs > Accessories > Paint
- **How**: File > Open..., take a sample picture. Image > Stretch/Skew..., then type 30 under Skew, Horizontal.
- **Result**: The whole photo leans over and the canvas widens to hold it. Ctrl+I then inverts its colors.

<!-- paint-coller-image-reelle : mspaint.exe -->
### Paste a picture from the real computer
- **Where**: Start > All Programs > Accessories > Paint
- **How**: Copy a picture or take a screenshot on your computer, then click in Paint and press Ctrl+V.
- **Result**: The picture lands in Paint. If it is larger than the canvas, Paint offers to enlarge it.

<!-- blocnotes-heure-f5 : notepad.exe -->
### Stamp the time with F5
- **Where**: Start > All Programs > Accessories > Notepad
- **How**: Press F5. Then change the year by double-clicking the clock, and press F5 again.
- **Result**: Time and date are typed into the text. The second time, the date follows the Windows clock setting.

<!-- blocnotes-dessous-du-rtf : wordpad.exe, notepad.exe -->
### Look inside a WordPad document
- **Where**: Start > All Programs > Accessories > WordPad
- **How**: Make a word bold, save as test.rtf. In Notepad, File > Open..., "All Files", pick test.rtf.
- **Result**: The text is buried in codes that start with {\rtf1. The \b marks the bold.

<!-- wordpad-mise-en-forme : wordpad.exe -->
### Write a colorful letter with bullets
- **Where**: Start > All Programs > Accessories > WordPad
- **How**: Pick a font and a color in the format bar, turn on Bullets, then Insert > Date and Time... and choose the long format.
- **Result**: The list gets its bullets, and the date is written out in full at the cursor.

<!-- installer-imprimante : prnwiz.exe, notepad.exe -->
### Print without owning a printer
- **Where**: Start > All Programs > Accessories > Notepad
- **How**: Type a word, File > Print..., answer Yes, then go through the Add Printer Wizard to Finish.
- **Result**: Windows asks for a printer first. Once installed it shows up under "Printers and Faxes".

<!-- file-d-attente-impression : prnqueue.exe, wordpad.exe -->
### Watch the pages come out in the print queue
- **Where**: With a printer installed, WordPad > File > Print...
- **How**: Print 10 copies, then double-click the printer icon next to the clock. Try Document > Pause.
- **Result**: The page counter moves one sheet every two seconds. A paused document stops dead.

<!-- apercu-avant-impression : mspaint.exe, wordpad.exe -->
### See your drawing on paper before printing
- **Where**: Start > All Programs > Accessories > Paint
- **How**: With a printer installed: File > Page Setup... to switch to Landscape, then File > Print Preview.
- **Result**: The sheet appears on screen with its margins. Two pages can sit side by side if the drawing spills over.

<!-- album-voir-presse-papiers : clipbrd.exe -->
### See what is on the Clipboard
- **Where**: Start > Run > clipbrd
- **How**: Copy part of a drawing in Paint, then open ClipBook. Do it again after copying a file in Explorer.
- **Result**: The Clipboard window shows the copied picture, then the path of the file.

<!-- album-garder-une-page : clipbrd.exe -->
### Keep a copy on a ClipBook page
- **Where**: Start > Run > clipbrd
- **How**: After copying some text or a picture: Edit > Paste..., name the page. Copy something else, then select the page and Edit > Copy.
- **Result**: The page stays in the Local ClipBook and puts its content back on the Clipboard whenever you like.

<!-- fichiers -->
## Files and disks

<!-- nettoyage-de-disque : cleanmgr.exe -->
### Empty the Recycle Bin with Disk Cleanup
- **Where**: Start > All Programs > Accessories > System Tools > Disk Cleanup
- **How**: Wait for the calculation, tick "Recycle Bin", then OK and confirm.
- **Result**: Each category shows how much space it frees, and the Recycle Bin really is emptied.

<!-- cmd-fichier-bat : cmd.exe, iexplore.exe, www.telecharge.pc/ -->
### Run a .bat file
- **Where**: Internet Explorer > www.telecharge.pc
- **How**: Download salut.bat and open it. Save it instead to edit it in Notepad and run it again.
- **Result**: A blue console greets you by account name, then shows the computer name and the Windows version.

<!-- cmd-arborescence : cmd.exe -->
### Draw the whole disk as a tree
- **Where**: Start > Run > cmd
- **How**: Type tree C:\ /f. To keep the output: tree C:\ /f > tree.txt.
- **Result**: Every folder and file on C: scrolls by as branches. The Tab key completes names.

<!-- corbeille-restaurer : explorer.exe -->
### Fish a file out of the Recycle Bin
- **Where**: Recycle Bin icon on the desktop
- **How**: Drag a document onto the Recycle Bin and confirm. Open the bin, select the file, then "Restore this item".
- **Result**: The file goes back to the folder it came from.

<!-- annuler-operation : explorer.exe -->
### Undo a move with Ctrl+Z
- **Where**: Desktop or Explorer
- **How**: Drag a file into a folder, then press Ctrl+Z.
- **Result**: The file jumps back. The Edit menu even names it: "Undo Move".

<!-- glisser-bouton-droit : explorer.exe -->
### Drag a file with the right button
- **Where**: An Explorer window
- **How**: Drag a file onto a folder while holding the right mouse button, then let go.
- **Result**: A menu asks: "Copy Here", "Move Here" or "Create Shortcuts Here".

<!-- assistant-extraction : zipfldr.dll -->
### Unzip with the Extraction Wizard
- **Where**: Right-click a .zip file
- **How**: Choose "Extract All...", click "Next >" twice, then "Finish" with "Show extracted files" checked.
- **Result**: A progress bar runs, then the new folder opens.

<!-- raccourci-vers-site : newlinkhere.exe -->
### Put a web site on the desktop
- **Where**: Right-click the desktop > New > Shortcut
- **How**: Type www.habillage-xp.pc, "Next >", keep the suggested name, "Finish". Double-click the new icon.
- **Result**: The page opens in Internet Explorer straight from the desktop.

<!-- personnaliser-dossier : explorer.exe -->
### Change a folder icon
- **Where**: Inside the folder: View > Customize This Folder...
- **How**: Click "Change Icon...", pick a picture, then OK twice. Go up one level.
- **Result**: The folder wears its new icon. It can also take a "Pictures" or "Music" template.

<!-- fichiers-caches : explorer.exe -->
### See the hidden files on C:
- **Where**: My Computer > Local Disk (C:)
- **How**: Tools > Folder Options... > View, tick "Show hidden files and folders", then OK.
- **Result**: NTLDR, boot.ini and other startup files show up, with faded icons.

<!-- chercher-un-fichier : explorer.exe -->
### Find a word hidden in a file
- **Where**: Start > Search
- **How**: Insert the "School project" floppy. Pick "All files and folders", type VOLCANS in "A word or phrase in the file:" and look in A:.
- **Result**: The school project outline turns up, due on Monday.

<!-- chien-de-recherche : explorer.exe -->
### Swap the search dog for someone else
- **Where**: Explorer, F3 key
- **How**: "Change preferences": pick The wizard, Courtney or Earl. Then click the character.
- **Result**: The dog leaves, the newcomer walks in and reacts when clicked.

<!-- diaporama-photos : shimgvw.dll -->
### Run a full-screen slide show
- **Where**: Start > My Pictures
- **How**: Double-click a picture, rotate it with the round arrows below, then press F11.
- **Result**: The pictures play full screen, with a small control bar.

<!-- disquette-formater : format.com, insertdisk.exe -->
### Format a brand new floppy
- **Where**: My Computer > 3½ Floppy (A:)
- **How**: Double-click the drive, pick "New floppy disk", type a volume label, "Start", then OK.
- **Result**: The drive grinds while the bar fills, then the format is complete.

<!-- disquette-demarrage : format.com -->
### Make an MS-DOS startup disk
- **Where**: My Computer, right-click A: > Format...
- **How**: With a floppy in the drive, tick "Create an MS-DOS startup disk", then "Start". Leave it in and restart.
- **Result**: The PC boots from the floppy, at the A:\> prompt.

<!-- disquette-retiree : insertdisk.exe -->
### Pull the floppy out in mid-copy
- **Where**: Start > Run > insertdisk
- **How**: Put a floppy in A:, use "Send To" > A: on a large file, then quickly press "Eject" in "Insert Disk".
- **Result**: When "Copying..." ends, Windows says there is no disk in the drive.

<!-- cd-windows-autorun : insertdisk.exe, setup.exe -->
### Insert the Windows CD
- **Where**: Start > Run > insertdisk
- **How**: Double-click "Windows XP Professional CD", wait, then look around the menu that appears.
- **Result**: The CD starts by itself with "Welcome to Microsoft Windows XP".

<!-- cd-audio-lecture-auto : autoplay.exe, insertdisk.exe -->
### Tell Windows what to do with an audio CD
- **Where**: Start > Run > insertdisk
- **How**: Insert the audio CD "For the Computer". Choose "Play Audio CD", tick "Always do the selected action.", then OK.
- **Result**: Windows Media Player plays the disc, and will not ask again.

<!-- graver-un-cd : cdburn.exe -->
### Burn a CD
- **Where**: Start > Run > insertdisk, then "CD-R (700 MB)"
- **How**: Send a document to "CD Drive (D:)", open D:, click "Write these files to CD" and follow the wizard.
- **Result**: Burning takes a few seconds, then the tray pops out by itself.

<!-- cle-usb-retrait : hotplug.dll, insertdisk.exe -->
### Safely remove the USB key
- **Where**: Start > Run > insertdisk, then "128 MB USB key"
- **How**: Watch the balloons, then click the new icon next to the clock and pick the line starting with Safely remove.
- **Result**: A balloon says "Safe To Remove Hardware".

<!-- cle-usb-arrachee : insertdisk.exe -->
### Yank the USB key too soon
- **Where**: devmgmt.msc > Disk drives > the key > Policies
- **How**: With the key in, pick "Optimize for performance", OK. Copy a file to E:, then within 20 seconds press "Eject" in insertdisk.
- **Result**: "Windows - Delayed Write Failed": the file is lost.

<!-- internet -->
## Internet

<!-- recherche-barre-adresse : iexplore.exe, www.toile2000.pc/recherche, www.toile2000.pc/ -->
### Search from the address bar
- **Where**: Start > Internet
- **How**: Click in the address bar, type Minesweeper, then press Enter.
- **Result**: The Web 2000 search page lists every page of this little Web that contains the word, with its address.

<!-- vrai-web : iexplore.exe, www.toile2000.pc/ -->
### Find a real site from 2005
- **Where**: Internet Explorer > address bar
- **How**: Type the address of a real site, www.myspace.com or your old school's, and answer "Yes". Follow a link, then click "Back".
- **Result**: The page as it was, on the same day in 2005. The status bar gives its date. If a piece is missing, the yellow bar offers to turn its scripts on.

<!-- web-autre-annee : timedate.cpl, iexplore.exe, www.toile2000.pc/ -->
### Go back to the Web of 1999
- **Where**: Double-click the clock, then Internet Explorer
- **How**: Set the year to 1999, OK. On the www.toile2000.pc start page, click "BBC News".
- **Result**: The portal announces "The real Web of 1999", and the news that opens is that year's. The Web follows the PC's clock.

<!-- site-pas-encore-ne : iexplore.exe -->
### Ask for a site that does not exist yet
- **Where**: Internet Explorer > address bar
- **How**: Type www.github.com, then click "the nearest copy".
- **Result**: "The page you are looking for is not born yet." Its very first copy, from 2008, shows up anyway.

<!-- portail-msn : iexplore.exe, www.msn.pc/, www.catalogue-windows.pc/ -->
### Browse MSN and the Windows Catalog
- **Where**: Start > Internet
- **How**: Type www.msn.pc, then www.catalogue-windows.pc.
- **Result**: MSN reports on texting and Grandpa's VCR. In the Catalog, Grandma Josette's family tree software is still shrink-wrapped.

<!-- astuces-xp : iexplore.exe, www.astuces-xp.pc/ -->
### See a box tick itself
- **Where**: Internet Explorer > www.astuces-xp.pc
- **How**: Pick a tip, do it in Windows, then go back to the site.
- **Result**: Its box is ticked. "Surprise me" suggests one you have not tried yet.

<!-- forum-bidouille : iexplore.exe, www.bidouille.pc/, www.bidouille.pc/sujet/1, www.bidouille.pc/sujet/2 -->
### Read the Bidouille forum
- **Where**: Internet Explorer > Favorites > Bidouille PC - Forum
- **How**: Open the blue screen topic, then go back to the index and read the one about the Command Prompt.
- **Result**: Sophie ended csrss.exe and got a blue screen. The bottom of the forum index names your account and your computer.

<!-- livre-or-kevin : iexplore.exe, membres.toile2000.pc/kevin/, vincent.douay.pc/contact -->
### Sign Kevin's guestbook
- **Where**: Internet Explorer > Favorites > Kevin's page
- **How**: Scroll to the guestbook, fill in Nickname and Message, then click "Sign it!!!".
- **Result**: Your message appears above Grandma's, with the date, and is still there after you close the window.

<!-- portfolio-vincent : iexplore.exe, vincent.douay.pc/, vincent.douay.pc/parcours, vincent.douay.pc/etudes, vincent.douay.pc/etudes/reprise, vincent.douay.pc/etudes/migration, vincent.douay.pc/etudes/lizee, vincent.douay.pc/etudes/sncf, vincent.douay.pc/realisations, vincent.douay.pc/realisations/jalon, vincent.douay.pc/realisations/retro, vincent.douay.pc/competences, vincent.douay.pc/methode, vincent.douay.pc/liens, vincent.douay.pc/contact -->
### Find the way out of vincent.douay.pc
- **Where**: Internet Explorer > www.toile2000.pc > Vincent Douay
- **How**: Follow the menu section by section, from Home to Contact. Open a case study and a project along the way.
- **Result**: A yellow dot moves through the maze in the banner with each section. The Contact page says you found the way out.

<!-- lien-mailto : iexplore.exe, msimn.exe, vincent.douay.pc/contact -->
### Click an e-mail address on a page
- **Where**: Internet Explorer > vincent.douay.pc/contact
- **How**: Under "Write to me", click the address next to E-mail.
- **Result**: Outlook Express opens a new message with the "To:" field already filled in.

<!-- source-page : iexplore.exe, notepad.exe -->
### Read a page's code in Notepad
- **Where**: Internet Explorer, on any page
- **How**: Choose View > Source.
- **Result**: Notepad opens source.txt with the HTML of the page.

<!-- page-web-bloc-notes : notepad.exe, iexplore.exe -->
### Make your own Web page
- **Where**: Start > All Programs > Accessories > Notepad
- **How**: Type <body bgcolor="yellow"><h1>My page</h1><a href="http://www.bidouille.pc/">Forum</a>, save as page.htm, then double-click the file.
- **Result**: Internet Explorer shows your yellow page from the disk, and the link leads to the forum. A <script> would be ignored.

<!-- page-demarrage : inetcpl.cpl, iexplore.exe -->
### Change your home page
- **Where**: Internet Explorer > Tools > Internet Options...
- **How**: Go to the page you want, open the options, click "Use Current", then OK. Then click the house button.
- **Result**: That button and every new window now open this page. "Use Blank" gives you an empty window.

<!-- securite-haute : inetcpl.cpl, iexplore.exe, www.telecharge.pc/ -->
### Block every download
- **Where**: Internet Explorer > Tools > Internet Options... > Security
- **How**: Raise the level to "High", click OK, then click salut.bat on www.telecharge.pc.
- **Result**: "Security Alert": "Your current security settings do not allow this file to be downloaded."

<!-- ajouter-favori : iexplore.exe -->
### Keep a page in Favorites
- **Where**: Internet Explorer, on the page to keep
- **How**: Press Ctrl+D, change the name, confirm. Then open the Favorites menu.
- **Result**: The page is in the list. It is a real .url shortcut, which "Organize Favorites..." shows in the Favorites folder.

<!-- couper-le-reseau : ncstatus.exe, iexplore.exe, www.toile2000.pc/ -->
### Surf with no network
- **Where**: Start > Run > ncstatus.exe
- **How**: Click "Disable", then open Internet Explorer.
- **Result**: "The page cannot be displayed". The .htm files on the disk still open. Run ncstatus.exe again and click "Enable".

<!-- telecharger-salut-bat : iexplore.exe, cmd.exe, www.telecharge.pc/ -->
### Run the salut.bat program
- **Where**: Internet Explorer > www.telecharge.pc
- **How**: Click salut.bat, then "Open".
- **Result**: A blue window greets your account by name, gives the computer's name and waits for a key.

<!-- windows-update-installer : iexplore.exe, www.windowsupdate.pc/, www.windowsupdate.pc/analyse, www.windowsupdate.pc/installer -->
### Install Service Pack 2
- **Where**: Internet Explorer > Tools > Windows Update
- **How**: Click "Express", then "Install Updates".
- **Result**: A bar fills and the updates are ticked off one by one. "Custom" also offers the optional ones and a network driver.

<!-- windows-update-historique : iexplore.exe, appwiz.cpl, www.windowsupdate.pc/historique -->
### Find the updates you installed
- **Where**: Internet Explorer > www.windowsupdate.pc > History
- **How**: Read the table, then open Add or Remove Programs and tick "Show updates".
- **Result**: Installed updates are listed in both places, and Windows says they cannot be removed.

<!-- historique-une-page : iexplore.exe -->
### Erase a single page from the history
- **Where**: Internet Explorer > History button
- **How**: Right-click a page in the list, or a whole day, then "Delete".
- **Result**: The page leaves the list. The others stay, which is less noticeable than an empty history.

<!-- style-royale : iexplore.exe, desk.cpl, www.habillage-xp.pc/ -->
### Dress Windows in Royale
- **Where**: Internet Explorer > www.habillage-xp.pc
- **How**: Download Royale.zip, "Extract all files", then double-click the .msstyles file.
- **Result**: Display Properties opens with the Royale style, the glossy Media Center blue. It is signed, so nothing needs patching.

<!-- style-non-signe : iexplore.exe, www.habillage-xp.pc/, www.bidouille.pc/sujet/4 -->
### Get Windows to accept an unsigned style
- **Where**: Internet Explorer > www.habillage-xp.pc
- **How**: Run uxtheme-multipatcher.exe, "Patch", Cancel then Yes at File Protection, restart, open Luna Inspirat.
- **Result**: The amateur style, ignored until now, applies. The forum topic about it has Sophie losing 3 FPS.

<!-- bloqueur-pop-ups : iexplore.exe, inetcpl.cpl -->
### Let one site open its pop-ups
- **Where**: Internet Explorer > Tools > Pop-up Blocker
- **How**: Choose "Pop-up Blocker Settings...", type the address of a site, then "Add".
- **Result**: Its ads open without going through the Information Bar. "Remove" blocks them again.

<!-- cherche-tout : www.cherche-tout.pc/ -->
### Search for anything on Cherche-Tout
- **Where**: Internet Explorer > www.cherche-tout.pc
- **How**: Type whatever you like in the box, then "FIND IT!".
- **Result**: A fridge, a cow and a fiancé, in that order, whatever the question.

<!-- page-perso -->
## Your home page

<!-- page-perso-ouvrir : iexplore.exe, www.toile2000.pc/ -->
### Open your own home page
- **Where**: Internet Explorer > www.toile2000.pc > See my page
- **How**: Click "Refresh" (or press F5) to push the counter up. With 15 points, buy the "Spinning star" in "My workshop".
- **Result**: The page fills up with every purchase, and visitors end up coming on their own. Closed, it carries on at a slower pace.

<!-- page-perso-titre : iexplore.exe -->
### Name your home page
- **Where**: Your home page > My workshop
- **How**: Click "Change the page title", type a title, then OK.
- **Result**: It shows up in big letters on the page, in the title bar of the window and in the Web 2000 search.

<!-- page-perso-coup-de-pouce : iexplore.exe, dfrg.msc, msimn.exe, wmplayer.exe -->
### Put Windows to work for your page
- **Where**: Your home page > My workshop > Tips
- **How**: Read "Boosts from Windows", then trigger one: defragment the disk, send a message, play a song in Windows Media Player.
- **Result**: 30% more visits for half an hour after a defragmentation, 10% more while the music plays. Every open window counts too.

<!-- page-perso-amis : msmsgs.exe, msimn.exe -->
### Give your address to your friends
- **Where**: Windows Messenger or Outlook Express
- **How**: Copy the address of your page from the address bar, then send it to Sophie, Kevin, Julien or Grandma Josette.
- **Result**: Your friend comes to have a look and brings a crowd along. It works once for each of them.

<!-- page-perso-pop-ups : iexplore.exe -->
### Become the millionth visitor
- **Where**: Your home page, after a hundred visits or so
- **How**: Click the yellow bar that shows up under the buttons, then "Always Allow Pop-ups from This Site...". Hold Ctrl and click in the page to let only one through.
- **Result**: An ad opens every now and then. Click it before it goes away and it brings a crowd: millionth visitor, Web 2000 front page, duck to catch.

<!-- page-perso-fausse-alerte : iexplore.exe -->
### Fall for a fake alert
- **Where**: Your home page, when "System alert" opens
- **How**: Click OK to install the free protection. Next time, close the alert with its cross.
- **Result**: The "Fast Duck" toolbar halves your visits for a minute, unless you click "Uninstall". The cross earns you a few visits.

<!-- page-perso-saison : iexplore.exe, timedate.cpl -->
### Celebrate Christmas in July
- **Where**: Double-click the clock
- **How**: Set the date to December 24, then go back to your home page. Next try October 31, February 14, April 1 and January 1, 2000.
- **Result**: The page puts up its decorations and gets 15% more visits for as long as the holiday lasts.

<!-- page-perso-compteur : explorer.exe, notepad.exe -->
### Cheat on the visit counter
- **Where**: My Documents > My home page > counter.txt
- **How**: Open the file in Notepad, write a bigger number and save.
- **Result**: The counter on the page takes the file at its word. Kevin saw everything, and says so in the guestbook.

<!-- page-perso-musique : iexplore.exe -->
### Put music on your page
- **Where**: Your home page, with a "MIDI music"
- **How**: In the "Music" block, click the play button. Buying more of them adds more tunes.
- **Result**: A little synth tune plays while the page is open, as on every home page back then.

<!-- page-perso-mots-cles : iexplore.exe, iexplore.exe, www.toile2000.pc/recherche -->
### Hide words on your page
- **Where**: Your home page, with "White keywords on white"
- **How**: Use Edit > Select All to read what the page is hiding. Then search for anything at all from the address bar.
- **Result**: Your page comes first in every search, whatever the word.

<!-- page-perso-refaire : iexplore.exe -->
### Rebuild the whole site
- **Where**: Your home page > My workshop > Shop
- **How**: Past a billion visits, click "Rebuild the whole site...", then confirm.
- **Result**: The counters start again from zero, but with experience: 2% more visits per point, skills to learn and a new style, all in Flash to begin with.

<!-- essayez-moi -->
## Essayez-Moi programs

<!-- essai-une-minute : iexplore.exe, www.essayez-moi.pc/ -->
### Try a program for one minute
- **Where**: Internet Explorer > www.essayez-moi.pc
- **How**: Pick a program, download it, install it, then start it.
- **Result**: A small bar counts the seconds. When they run out, "One more minute" starts it again, as many times as you like.

<!-- licence-echanger : iexplore.exe, www.essayez-moi.pc/licences -->
### Earn the license of a program
- **Where**: Your home page > My workshop > Shop
- **How**: Put some points aside, then click one of the "Essayez-Moi programs". Pixel costs 1,500.
- **Result**: The program no longer stops after a minute. If it is already running, it finds out by itself.

<!-- tout-debloquer : iexplore.exe, www.essayez-moi.pc/licences -->
### Unlock everything without playing
- **Where**: Internet Explorer > www.essayez-moi.pc/licences
- **How**: Tick "Unlock everything", then "OK". Adding ?tout=1 to the simulator's address, in the real browser, does the same.
- **Result**: Every program runs with no time limit and the fish tank is full. Your home page carries on as before.

<!-- pixel-adopter : www.essayez-moi.pc/pixel -->
### Adopt Kevin's cat
- **Where**: www.essayez-moi.pc > Pixel
- **How**: Install her, start her, then open two or three windows.
- **Result**: Pixel walks along the title bars, jumps from one to the next and falls asleep wherever she likes. After a while, Kevin asks where she has gone.

<!-- pixel-gamelle : www.essayez-moi.pc/pixel -->
### Give Pixel some cat food
- **Where**: Right-click Pixel, or her icon next to the clock
- **How**: Choose "Serve some cat food" and let her come.
- **Result**: A bowl appears at the bottom of the screen. Pixel climbs down from her window and empties it.

<!-- pixel-pelote : www.essayez-moi.pc/pixel -->
### Play ball with Pixel
- **Where**: Right-click Pixel, or her icon next to the clock
- **How**: Choose "Throw the ball of yarn", then catch it with the mouse and throw it again.
- **Result**: Pixel runs after it and bats it with her paw, until she has had enough.

<!-- pixel-porter : www.essayez-moi.pc/pixel -->
### Pick Pixel up
- **Where**: On Pixel, wherever she is
- **How**: Grab her with the mouse, carry her and let go above a window. Then stroke her, without clicking.
- **Result**: She hangs by the scruff of the neck and lands on her feet. A few strokes and she purrs.

<!-- casse-objets : www.essayez-moi.pc/cassebureau -->
### Get behind the screen
- **Where**: www.essayez-moi.pc > Desk Smasher
- **How**: Hammer, saw, burn or let the termites loose (keys 1 to 4) until there are big holes.
- **Result**: Behind the pixels are circuits and nine lost objects, including a slice of ham. Esc makes the screen like new, with the estimate.

<!-- aquarium-nourrir : www.essayez-moi.pc/aquarium -->
### Feed the fish
- **Where**: www.essayez-moi.pc > Fish Tank
- **How**: Click in the water, or press F2.
- **Result**: The flakes sink and everyone rushes over. More species arrive as your home page gets visits.

<!-- aquarium-vitre : www.essayez-moi.pc/aquarium -->
### Tap on the glass
- **Where**: Fish Tank, right in front of the sign
- **How**: Double-click in the water, or press F3.
- **Result**: The fish dart away. The pufferfish, once you have one, blows up.

<!-- aquarium-veille : desk.cpl, www.essayez-moi.pc/aquarium -->
### Use the fish as a screen saver
- **Where**: Fish Tank > View
- **How**: Choose "Use as Screen Saver", then leave the mouse alone.
- **Result**: After a few minutes, your tank fills the screen, with your own fish in it.

<!-- apesanteur-planetes : www.essayez-moi.pc/apesanteur -->
### Make the windows float
- **Where**: www.essayez-moi.pc > Zero Gravity
- **How**: Throw a window by its title bar, then click "Moon", "Jupiter" or "Ceiling".
- **Result**: Windows and icons drift and bump into each other, then fall according to the gravity you chose. "Land" puts everything back.

<!-- apesanteur-cafe : www.essayez-moi.pc/apesanteur -->
### Drink a coffee in zero gravity
- **Where**: Zero Gravity, on "Station"
- **How**: "Spill a Coffee", then click the drops one by one.
- **Result**: The coffee floats in blobs that split and merge. Drink them all to read "Not a drop left."

<!-- apesanteur-pixel : www.essayez-moi.pc/apesanteur, www.essayez-moi.pc/pixel -->
### Send Pixel into zero gravity
- **Where**: Zero Gravity, with Pixel running
- **How**: Watch her float for a while, then click "Earth".
- **Result**: She drifts, slowly turning, and meows. On Earth, she lands on her feet.

<!-- cube-tourner : www.essayez-moi.pc/cube -->
### Move from one desktop to the next
- **Where**: www.essayez-moi.pc > Cube
- **How**: Press Ctrl+Alt+→, or use the wheel above the empty desktop.
- **Result**: The screen turns like the side of a box. Each of the four desktops keeps its own windows.

<!-- cube-emporter : www.essayez-moi.pc/cube -->
### Move a window to another desktop
- **Where**: Cube
- **How**: Press Ctrl+Alt+Shift+→, or drag the window against the edge of the screen and wait a moment.
- **Result**: It goes round the corner with you and settles on the next desktop.

<!-- cube-voir : www.essayez-moi.pc/cube -->
### See the whole box
- **Where**: Cube
- **How**: Press Ctrl+Alt+↓, drag to turn it, then use the wheel to get closer.
- **Result**: All four desktops at once, windows included. One click takes you into the one you want.

<!-- cube-dessous : www.essayez-moi.pc/cube -->
### Read the label under the desktop
- **Where**: Cube, then Ctrl+Alt+↓
- **How**: Drag upwards until the bottom of the box shows.
- **Result**: A label lists the contents, possible traces of Linux included, and gives care instructions.

<!-- cube-chat : www.essayez-moi.pc/cube, www.essayez-moi.pc/pixel -->
### Find out who sleeps in the box
- **Where**: Cube, with Pixel running
- **How**: Press Ctrl+Alt+↓, then drag downwards to see the top.
- **Result**: The lid is open. An empty box never stays empty for long.

<!-- cube-linux : www.essayez-moi.pc/cube -->
### Type on Linux
- **Where**: Cube > Desktop 4
- **How**: In root66's window, type help, then cowsay hello, sl or cat TODO.
- **Result**: Not everything works, but everything answers. The help list is not complete: dir, sudo and vi have their answers too.

<!-- demo-gratin : www.essayez-moi.pc/demo -->
### Watch a 64 KB demo
- **Where**: www.essayez-moi.pc > Gratin
- **How**: Leave "Full screen" and "Music" ticked, then "Run".
- **Result**: Nearly two minutes of pictures and music worked out on the spot, in a file of 65,536 bytes. It all starts with a potato.

<!-- demo-recette : www.essayez-moi.pc/demo -->
### Write down the gratin recipe
- **Where**: Gratin, while the demo runs
- **How**: Read the scrolling text and leave everything alone until the dish comes out of the oven.
- **Result**: The recipe is complete, with amounts and baking time. It ends with "Bon appétit".

<!-- demo-fromage : www.essayez-moi.pc/demo -->
### Add cheese anyway
- **Where**: Gratin, while the demo runs
- **How**: Press F. Then again, up to five times.
- **Result**: Grated cheese falls on the picture and the authors object. At the fifth handful, they stop everything and wait.

<!-- skins-habillages : www.essayez-moi.pc/skins -->
### Dress up a music player
- **Where**: www.essayez-moi.pc > Zicamp
- **How**: Right-click the player > Skin, and try all five.
- **Result**: Grey, car stereo, tape, Minitel, washing machine: a different device each time, with working buttons.

<!-- skins-voisin : www.essayez-moi.pc/skins -->
### Listen from next door
- **Where**: Zicamp > Equalizer
- **How**: Play a song, then click "Next door". Try "Bathroom" and "The Saxo" too.
- **Result**: The music comes through the wall: only the bass is left.

<!-- skins-facade : www.essayez-moi.pc/skins -->
### Take the front of the car stereo with you
- **Where**: Zicamp, "The Saxo's Car Stereo" skin
- **How**: Press "Take the front off", then click where it was to put it back.
- **Result**: The music stops and the front goes into your pocket, as in the school parking lot.

<!-- skins-crayon : www.essayez-moi.pc/skins -->
### Rewind a tape with a pencil
- **Where**: Zicamp, "My Sister's Tape" skin
- **How**: While a song plays, click a reel ("Wind with a pencil"), then turn it with the mouse.
- **Result**: The pencil slides into the reel and the song goes back by that many turns.

<!-- skins-envers : www.essayez-moi.pc/skins -->
### Turn the tape over
- **Where**: Zicamp, "My Sister's Tape" skin
- **How**: Play a song, then click the letter of the side ("Turn the tape over").
- **Result**: The other side is the same tape running the other way: the song plays backwards.

<!-- skins-ulla : www.essayez-moi.pc/skins -->
### Type ULLA on the Minitel
- **Where**: Zicamp, "Grandma Josette's Minitel" skin
- **How**: Type ULLA, a well-known chat line of the time, then the ENVOI key. Try KEVIN, PIXEL or 3611 too.
- **Result**: Grandma had this service cut off. The other words each have their own answer.

<!-- skins-mamie : timedate.cpl, www.essayez-moi.pc/skins -->
### Wait for Grandma to pick up
- **Where**: Zicamp, "Grandma Josette's Minitel" skin
- **How**: Set the Windows clock to 8 PM and stay on the line for a little over a minute.
- **Result**: "Hello? Who is on the line?" The screen fills with gibberish, then the page comes back.

<!-- skins-minitel : www.essayez-moi.pc/skins -->
### Hang up the Minitel
- **Where**: Zicamp, "Grandma Josette's Minitel" skin
- **How**: Listen to a song, then press the CONNEXION key.
- **Result**: The Minitel shows how long the call lasted and what it cost in euros. Grandma Josette wrote the amount down.

<!-- skins-essorage : www.essayez-moi.pc/skins -->
### Let the washing machine wander off
- **Where**: Zicamp, "The Washing Machine" skin
- **How**: Turn the SPIN knob all the way up, choose a song with a heavy beat, then START.
- **Result**: The machine shakes and creeps across the desktop with every bass drum hit. At the end, one sock is missing.

<!-- disquette-julien : www.essayez-moi.pc/disquette, www.bidouille.pc/sujet/5 -->
### Start a system that is not Windows
- **Where**: www.essayez-moi.pc/disquette, then drive A:
- **How**: Open disquette.exe, click "Insert...", pick the "New floppy disk", then "Write". When it is done, "Restart".
- **Result**: KolibriOS takes over from Windows, with its desktop, its programs and twenty-five games, Tetris included. To come back: PC front panel, eject the floppy, Reset.

<!-- disquette-en-memoire -->
### Take the floppy out of a running system
- **Where**: KolibriOS, started from Julien's floppy
- **How**: Start TETRIS, then PC front panel > floppy drive > "Eject "Julien" floppy disk".
- **Result**: The game goes on. The whole system is in memory, it no longer needs its floppy.

<!-- disquette-echange -->
### Leave Windows a file from another system
- **Where**: KolibriOS, started from Julien's floppy
- **How**: With the PC front panel, put in the "School project" floppy. On the desktop, open EOLITE, "Floppy disk /fd/1", then F9 and Enter. Restart into Windows and open A:.
- **Result**: The school project opened in the other system, and the file made over there is waiting next to it.

<!-- amis -->
## Friends

<!-- outlook-envoyer-ami : msimn.exe -->
### Write to Kevin and wait for his answer
- **Where**: Start > E-mail
- **How**: "Create Mail", To: Kevin, a subject with a question mark, "Send". Wait one to three minutes.
- **Result**: Kevin replies with your text quoted. Grandma, Sophie and Julien each have their own answers.

<!-- courrier-inconnu : msimn.exe -->
### Write to an address that does not exist
- **Where**: Outlook Express > Create Mail
- **How**: Send a message to nobody@toile2000.pc, then open the Inbox.
- **Result**: The mail delivery program answers with "Undelivered Mail Returned to Sender": user unknown.

<!-- photo-de-mamie : msimn.exe -->
### Save Grandma Josette's photo
- **Where**: Start > E-mail > Inbox
- **How**: Open her holiday photo message, click the picture attachment at the top, then Save.
- **Result**: The photo lands in My Documents. Grandma writes in capitals because she cannot turn them off.

<!-- carnet-adresses-export : wab.exe -->
### Export the Address Book
- **Where**: Start > All Programs > Accessories > Address Book
- **How**: File > Export..., pick a name, then open the file with Notepad.
- **Result**: Your four friends and their phone numbers as separated text. File > Import... does the reverse.

<!-- messenger-mamie : msmsgs.exe -->
### Wait for Grandma Josette to sign in
- **Where**: Start > All Programs > Windows Messenger
- **How**: "Click here to sign in" and wait a minute and a half.
- **Result**: Sophie writes first, then Grandma Josette pops up as signed in by the clock. She types slowly, in capitals.

<!-- messenger-discuter : msmsgs.exe -->
### Chat with a friend on Messenger
- **Where**: Windows Messenger, once signed in
- **How**: Double-click Julien, type "how are you?", then try "wanna play?" or "my pc crashed".
- **Result**: They answer the word they recognize, and use the nickname set in Tools > Options... Julien reports his CPU temperature.

<!-- messenger-emoticones : msmsgs.exe, notepad.exe -->
### Send emoticons and keep the chat
- **Where**: A Windows Messenger conversation window
- **How**: Type (@) (^) (H) or click "Emoticons", send, then File > Save As...
- **Result**: The codes turn into a cat, a cake and sunglasses. The conversation is saved as a text file.

<!-- telephone-pres-des-enceintes : msmsgs.exe -->
### Hear a message before it arrives
- **Where**: A Windows Messenger conversation window, with the real computer's sound on
- **How**: Chat with Sophie or Kevin: a few messages are enough. Listen while they type.
- **Result**: "Tak-tak-tak, tak-tak-tak, bzz": a cell phone lying next to the speakers, a second before some messages.

<!-- messenger-bloquer : msmsgs.exe -->
### Block a contact
- **Where**: A Windows Messenger conversation window
- **How**: Actions > Block this Contact, then send a message.
- **Result**: The contact moves to "Not Online" in the list and your message cannot be delivered. Unblock this Contact undoes it.

<!-- horloge-parlante : dialer.exe -->
### Call the speaking clock
- **Where**: Start > All Programs > Accessories > Communications > Phone Dialer
- **How**: Phone > Dial..., type 3699, confirm. Turn the sound up.
- **Result**: Dial tone, beeping digits, ringing, then "At the fourth stroke, the time will be exactly..." with the time.

<!-- telephoner-ami : dialer.exe, wab.exe -->
### Phone Grandma Josette
- **Where**: Phone Dialer
- **How**: Phone > Dial..., type 02 34 56 78 90, the number in the Address Book.
- **Result**: She picks up and asks you to speak up. An unknown number is busy or just rings and rings.

<!-- pc-kevin-place : msimn.exe, homepcs.exe -->
### Take Kevin's seat
- **Where**: Outlook Express, his letter "HELP my dad is coming home"
- **How**: Click "Take care of Kevin's PC", above the text. "Household Computers" leads there too.
- **Result**: His computer opens in a new tab, with a twenty-minute countdown. Kevin sends messages from his sister's PC, then his dad takes the mouse.

<!-- pc-kevin-tromper -->
### Fool Kevin's dad
- **Where**: Kevin's computer
- **How**: Read the note on the desktop, then get rid of DOOM, the fake report card and the rest. Keep one presentation and a few pages of history. "OK, he can come" saves you the wait.
- **Result**: His dad opens the Recycle Bin, the Start menu, the history and the documents, and leaves happy. Kevin's letter tells the rest.

<!-- pc-kevin-honnete -->
### Hide nothing from Kevin's dad
- **Where**: Kevin's computer
- **How**: Leave DOOM alone. Take the real report card out of the Recycle Bin and empty the bin, delete the fake one and the wrong presentations, and write a two-line conclusion for the right one.
- **Result**: His dad played DOOM in '94. He starts it, and keeps the seat.

<!-- pc-kevin-parfait -->
### Leave nothing to complain about at Kevin's
- **Where**: Kevin's computer
- **How**: Hide the game and the rest, change the wallpaper, finish the presentation, and leave the real report card in "My Pictures".
- **Result**: Kevin's letter has no complaint left in it. To start over, send him a message about his computer.

<!-- pc-kevin-site : cmd.exe -->
### Redo Kevin's homepage
- **Where**: Kevin's computer > My Documents > my site
- **How**: Edit index.html in Notepad, save it, then run "put online".
- **Result**: A black window sends the page over FTP. It changes at once on `membres.toile2000.pc/kevin/`, even from your own computer, and Kevin ends up noticing.

<!-- reglages -->
## Settings

<!-- pilote-ecrans-larges : drvsetup.exe, www.pilotes.pc/ -->
### Unlock widescreen resolutions
- **Where**: Internet Explorer > www.pilotes.pc
- **How**: Download "ForceWare 81.98 WHQL", open it, run setup and restart. Then right-click the desktop > Properties.
- **Result**: On a large enough screen, the Settings tab also offers 1440 × 900, 1680 × 1050 or 1920 × 1200.

<!-- registre-trainees-souris : regedit.exe -->
### Give the mouse a trail through the registry
- **Where**: Start > Run > regedit
- **How**: Open HKEY_CURRENT_USER\Control Panel\Mouse, double-click MouseTrails, type 10, OK.
- **Result**: The pointer starts leaving a trail at once. Set it back to 0 to stop.

<!-- meilleures-performances : sysdm.cpl -->
### Strip out the visual effects
- **Where**: Start > Run > sysdm.cpl
- **How**: Advanced tab, Performance > Settings, pick "Adjust for best performance", OK.
- **Result**: No more animations or menu shadows, and windows no longer show their contents while dragged.

<!-- changer-utilisateur : nusrmgr.cpl -->
### Switch accounts without closing anything
- **Where**: Start > Control Panel > User Accounts
- **How**: Create an account, then Start > Log Off > Switch User, and pick either one.
- **Result**: The welcome screen shows the programs running under the first account, which gets its windows back.

<!-- mot-de-passe-indication : nusrmgr.cpl -->
### Protect your account with a hint
- **Where**: Start > Control Panel > User Accounts
- **How**: Pick your account, "Create a password", add a hint, log off, then type it wrong.
- **Result**: "Did you forget your password?" The "?" button shows the hint, to anyone.

<!-- simple-clic : explorer.exe -->
### Open icons with a single click
- **Where**: Explorer: Tools > Folder Options...
- **How**: Pick "Single-click to open an item (point to select)", then OK.
- **Result**: Pointing selects and one click opens, on the desktop too.

<!-- theme-argent-zune : desk.cpl -->
### Dress Windows in Zune or Silver
- **Where**: Right-click the desktop > Properties > Appearance
- **How**: Pick "Zune Style" or "Royale" in "Windows and buttons:", or the "Silver" scheme with Windows XP style. OK.
- **Result**: Title bars, buttons and taskbar change color at once.

<!-- texte-defilant : desk.cpl -->
### Scroll your own message as a screen saver
- **Where**: Display Properties > Screen Saver
- **How**: Choose "Marquee", "Settings", type a sentence, OK, then "Preview".
- **Result**: Your words cross the black screen in big red letters, at a new height each time.

<!-- tuyaux-3d : desk.cpl -->
### Watch the 3D pipes grow
- **Where**: Display Properties > Screen Saver
- **How**: Choose "3D Pipes" then "Preview". Leave the mouse alone. "Mystify" and "Starfield" are next door.
- **Result**: Colored pipes fill the screen, then start over. Any move stops them.

<!-- resolution-compte-a-rebours : desk.cpl -->
### Change the resolution and say nothing
- **Where**: Display Properties > Settings
- **How**: Slide towards "Less", "Apply", then leave the question unanswered.
- **Result**: "Your desktop has been reconfigured": a countdown, then the old screen is back.

<!-- patcher-uxtheme : uxpatch.exe -->
### Patch uxtheme.dll
- **Where**: www.habillage-xp.pc > UXTheme Multi-Patcher
- **How**: Download it, "Open", click "Patch". When Windows File Protection appears, "Cancel" then "Yes", and restart.
- **Result**: Windows now accepts unsigned styles, such as Luna Inspirat from the same site.

<!-- remonter-le-temps : timedate.cpl -->
### Change the year of the PC
- **Where**: Double-click the clock
- **How**: Set the year to 1999, "Apply". Create a text document, then check its Properties.
- **Result**: The file is dated 1999. Your real computer keeps its own time.

<!-- temps-internet : timedate.cpl -->
### Set the clock from the Internet
- **Where**: Double-click the clock > Internet Time
- **How**: After messing with the clock, click "Update Now". Try again with the network connection disabled.
- **Result**: The time comes back right. Offline, Windows reports a synchronization error.

<!-- windows-en-anglais : intl.cpl -->
### Switch all of Windows to French
- **Where**: Start > Run > intl.cpl
- **How**: On the "Regional Options" tab, pick Français in the first list, then "Apply".
- **Result**: Menus, windows and buttons change language on the spot.

<!-- ecouter-les-sons : mmsys.cpl -->
### Play the Windows sounds one by one
- **Where**: Start > Run > mmsys.cpl > Sounds
- **How**: Pick an event in the list, then "Play". Then try the "No Sounds" scheme.
- **Result**: Startup, error, recycle: each sound on demand. Then silence.

<!-- couper-son-wave : sndvol32.exe -->
### Silence sounds from the mixer
- **Where**: Double-click the speaker next to the clock
- **How**: Under "Wave", tick "Mute". Then trigger a sound, for instance by emptying the Recycle Bin.
- **Result**: Windows goes quiet, while the master control is untouched.

<!-- bruits-de-l-ordinateur : mmsys.cpl, dfrg.msc -->
### Turn the fan and the hard disk up or down
- **Where**: Start > Run > mmsys.cpl > Volume
- **How**: Under "Computer noise", push the slider toward "High", click "Apply", then run dfrg.msc and defragment. Untick the box for silence.
- **Result**: The disk scratches for as long as it works, and the fan slowly speeds up. The Windows volume has no effect on them.

<!-- retirer-les-jeux : appwiz.cpl -->
### Uninstall the Windows games
- **Where**: Start > Run > appwiz.cpl
- **How**: "Add/Remove Windows Components", "Components", untick "Games" and finish the wizard. Open Start > All Programs.
- **Result**: The games are gone. The same box brings them back.

<!-- traces-de-souris : main.cpl -->
### Leave a trail behind the mouse
- **Where**: Start > Run > main.cpl > Pointer Options
- **How**: Tick "Display pointer trails", slide to "Long", "Apply". On the "Pointers" tab, try "Windows Black (extra large)".
- **Result**: A line of ghosts follows the pointer, now huge and black.

<!-- curseur-clignotant : keyboard.cpl -->
### Tune the blinking cursor
- **Where**: Start > Run > keyboard.cpl
- **How**: Push "Cursor blink rate" from one end to the other and watch the sample. "Apply", then type in Notepad.
- **Result**: The text cursor blinks frantically, or stays solid on "None".

<!-- touches-remanentes : access.cpl -->
### Press Shift five times
- **Where**: Anywhere on the desktop
- **How**: Press Shift five times in a row, then OK. Then press Ctrl, let go, and press S in Notepad.
- **Result**: Windows offers StickyKeys. Ctrl stays held and S saves.

<!-- sentinelle-sonore : access.cpl -->
### See sounds instead of hearing them
- **Where**: Start > Run > access.cpl > Sound
- **How**: Tick "Use SoundSentry", "Apply", then trigger a Windows sound.
- **Result**: The whole screen flashes in negative.

<!-- faire-parler-ordinateur : sapi.cpl -->
### Make the computer say something
- **Where**: Start > Run > sapi.cpl
- **How**: Replace the sample text, push "Voice speed" towards "Fast", then "Preview Voice".
- **Result**: Your device voice reads the sentence, at full tilt. A voice must be installed.

<!-- tester-une-manette : joy.cpl -->
### Test a real game pad
- **Where**: Start > Run > joy.cpl
- **How**: Plug a game pad into your real computer, press its buttons and move the sticks.
- **Result**: The pressed button numbers and the axes update live.

<!-- couper-le-pare-feu : firewall.cpl, wuaucpl.cpl -->
### Turn the firewall off
- **Where**: Start > Run > firewall.cpl
- **How**: Pick "Off (not recommended)", OK. Then open wscui.cpl.
- **Result**: Security Center turns the firewall line red.

<!-- couper-les-mises-a-jour : wuaucpl.cpl -->
### Refuse automatic updates
- **Where**: Start > Run > wuaucpl.cpl
- **How**: Pick "Turn off Automatic Updates.", OK. Open wscui.cpl and use its button to turn updates back on.
- **Result**: The line shows off in red, then one click turns it green.

<!-- imprimante-en-pause : prnwiz.exe, prnqueue.exe -->
### Add a printer and jam a document
- **Where**: Start > Run > prnwiz.exe
- **How**: Finish the wizard, print from Notepad, double-click the printer icon near the clock, then Printer > "Pause Printing".
- **Result**: The document stays stuck in the queue, to pause, restart or cancel.

<!-- pannes -->
## Breaking things

<!-- f8-mode-sans-echec -->
### Start in Safe Mode
- **Where**: Restart, then press F8 during the BIOS tests
- **How**: Press F8 (or the F8 button on the PC front panel) and pick "Safe Mode".
- **Result**: Driver names scroll by, then the desktop is black with "Safe Mode" in the corners, and there is no sound.

<!-- f8-invite-sans-echec : cmd.exe -->
### Boot straight to the command prompt
- **Where**: Restart, then press F8 during the BIOS tests
- **How**: Pick "Safe Mode with Command Prompt" and log on.
- **Result**: A black screen and a single window, the Command Prompt: no icons, no taskbar. Type explorer to bring them in.

<!-- f8-mode-vga -->
### Start in VGA mode
- **Where**: Restart, then press F8 during the BIOS tests
- **How**: Pick "Enable VGA Mode" and log on.
- **Result**: The whole site drops to 640 × 480, and a balloon mentions the resolution.

<!-- effacer-hal-dll : cmd.exe -->
### Delete hal.dll
- **Where**: Start > Run > cmd
- **How**: Type del C:\WINDOWS\system32\hal.dll, then restart. Repair it with the Windows CD.
- **Result**: Windows will not start: "Windows could not start because the following file is missing or corrupt", naming hal.dll.

<!-- effacer-ntldr : cmd.exe -->
### Delete NTLDR
- **Where**: Start > Run > cmd
- **How**: Type attrib -r C:\NTLDR, then del C:\NTLDR, and restart.
- **Result**: A black screen and two lines: "NTLDR is missing". Only the Windows CD can copy it back.

<!-- effacer-registre-systeme : cmd.exe -->
### Delete the system registry hive
- **Where**: Start > Run > cmd
- **How**: Type del C:\WINDOWS\system32\config\system, then restart. Boot the CD, press F8, then R to repair.
- **Result**: Startup stops and names \WINDOWS\SYSTEM32\CONFIG\SYSTEM. It tells you to boot from the Setup CD.

<!-- effacer-winlogon : cmd.exe -->
### Delete winlogon.exe
- **Where**: Start > Run > cmd
- **How**: Type del C:\WINDOWS\system32\winlogon.exe and restart. Repair in the Recovery Console: expand d:\i386\winlogon.ex_
- **Result**: The Windows logo appears as usual, then the blue screen, on every boot.

<!-- disquette-oubliee : insertdisk.exe, explorer.exe -->
### Leave a floppy in the drive
- **Where**: My Computer > 3½ Floppy (A:)
- **How**: Double-click A:, insert the "School project" floppy disk, then restart the computer.
- **Result**: "NTLDR is missing": the BIOS tries the floppy before the hard disk. Eject it from the PC front panel.

<!-- console-de-recuperation -->
### Restore a file with the Recovery Console
- **Where**: PC front panel while booting > CD drive > Windows XP Professional CD, then Reset and F12
- **How**: Pick CD-ROM, press a key, then R. Type 1, press Enter for the empty password, cd system32, then expand d:\i386\hal.dl_ and exit.
- **Result**: "1 file(s) expanded.": hal.dll is back and Windows restarts.

<!-- reparer-windows-avec-le-cd -->
### Repair Windows and keep your files
- **Where**: PC front panel while booting > CD drive > Windows XP Professional CD, then Reset and F12
- **How**: Pick CD-ROM, press a key, Enter, F8 to accept the license, then R on the repair screen.
- **Result**: Files are copied, the computer restarts and graphical setup finishes. Programs and settings stay.

<!-- reinstaller-windows -->
### Format the disk and reinstall Windows
- **Where**: PC front panel while booting > CD drive > Windows XP Professional CD, then Reset and F12
- **How**: CD-ROM, a key, Enter, F8, then follow the screens: delete the partition, create it again, pick a format.
- **Result**: Documents and accounts are gone. Then come the file copy, a 25-character key (anything works) and the list of users. Your home page and your licenses, online, are still there.

<!-- ecran-bleu-csrss : taskmgr.exe -->
### End csrss.exe
- **Where**: Right-click the taskbar > Task Manager
- **How**: Processes tab, click csrss.exe, then "End Process".
- **Result**: An instant blue screen, with no confirmation. The computer restarts on a key press or after a few seconds.

<!-- sans-explorateur : taskmgr.exe, explorer.exe -->
### End explorer.exe
- **Where**: Right-click the taskbar > Task Manager
- **How**: Processes tab, click explorer.exe, "End Process", then Yes. To get everything back: File > New Task (Run...), type explorer, then OK.
- **Result**: No more icons, no more taskbar, no more Start menu. The other windows stay, and the ones you minimize line up at the bottom left. Ctrl+Alt+End brings Task Manager back.

<!-- pilote-beta-ecran-bleu : drvsetup.exe, iexplore.exe, www.pilotes.pc/, www.bidouille.pc/sujet/3 -->
### Install a beta driver
- **Where**: Internet Explorer > www.pilotes.pc
- **How**: Click "ForceWare 84.20 BETA", open it, run setup, continue past the warning and restart.
- **Result**: Blue screen, DRIVER_IRQL_NOT_LESS_OR_EQUAL. On the next start, choose Last Known Good Configuration: Kevin tells the same story on the Tinker PC forum.

<!-- pilote-revenir-en-arriere : devmgmt.msc -->
### Roll back the graphics driver
- **Where**: Start > Run > devmgmt.msc
- **How**: After an update: Display adapters > NVIDIA GeForce 7800 GTX, Driver tab, "Roll Back Driver", Yes.
- **Result**: Version 7.7.7.2 comes back. It also works in Safe Mode, after the beta driver's blue screen.

<!-- sans-pilote-graphique : newdev.dll, appwiz.cpl -->
### Remove the graphics driver
- **Where**: Start > Run > appwiz.cpl
- **How**: Select NVIDIA Drivers, Remove, Yes, then restart. To fix it, insert the "Drivers and Utilities" CD.
- **Result**: Windows comes back at 640 × 480 in 16 colors, and the Found New Hardware Wizard opens.

<!-- desactiver-lecteur-cd : devmgmt.msc -->
### Disable the CD drive
- **Where**: Start > Run > devmgmt.msc
- **How**: DVD/CD-ROM drives > PLEXTOR DVDR PX-716A, "Disable" button, Yes. Then open My Computer.
- **Result**: Drive D: is gone. "Enable" brings it back.

<!-- couper-le-son-par-les-services : services.msc -->
### Stop the Windows Audio service
- **Where**: Start > Run > services.msc
- **How**: Select "Windows Audio" and click "Stop".
- **Result**: Windows goes completely silent until the service is started again.

<!-- restauration-systeme : rstrui.exe -->
### Go back to a restore point
- **Where**: Start > All Programs > Accessories > System Tools > System Restore
- **How**: Create a restore point, change the wallpaper and create a document, then Restore my computer to an earlier time.
- **Result**: Windows restarts: the setting is back as before, and the document is still there.

<!-- hors-frequence : desk.cpl -->
### Push the monitor out of range
- **Where**: Display Properties > Settings > Advanced > Monitor
- **How**: Untick "Hide modes that this monitor cannot display", pick 120 Hertz, "Apply". Then wait.
- **Result**: The screen reads "OUT OF RANGE". With no answer, the old setting returns.

<!-- desactiver-le-reseau : ncstatus.exe -->
### Disable the network connection
- **Where**: The two-screens icon next to the clock
- **How**: Double-click it, "Disable". Then try to open a page in Internet Explorer.
- **Result**: Window and icon vanish and the page will not load. Network Connections can turn it on again.

<!-- desinstaller-carte-reseau : devmgmt.msc, iexplore.exe, www.pilotes.pc/ -->
### Uninstall the network card
- **Where**: Start > Run > devmgmt.msc
- **How**: Network adapters, right-click the card, Uninstall. Then try to open www.pilotes.pc.
- **Result**: No site opens any more, the driver site included. The driver is on the drivers CD that came with the PC.

<!-- souffrepc-boucle : taskmgr.exe, www.essayez-moi.pc/souffrepc -->
### Send SouffrePC round in circles
- **Where**: Internet Explorer > www.essayez-moi.pc > SouffrePC
- **How**: Download, install, then click "Run in circles". Then click the window's close button.
- **Result**: "(Not Responding)", then "End Program" and its "End Now" button. The rest of Windows carries on.

<!-- souffrepc-plantage : eventvwr.msc, www.essayez-moi.pc/souffrepc -->
### Divide by zero for real
- **Where**: SouffrePC, installed from www.essayez-moi.pc
- **How**: Click "Divide by zero" or "Read outside memory".
- **Result**: "souffrepc.exe - Application Error" with a code and an address. The error is logged in Event Viewer too.

<!-- pc-josette-brancher : msimn.exe, homepcs.exe -->
### Start Grandma Josette's computer
- **Where**: Outlook Express, her letter "MY COMPUTER"
- **How**: Click "Take care of Grandma Josette's PC", above the text. Or turn yours off and click the beige tower next to it.
- **Result**: Her computer starts in a new tab, with its own disk and settings, and stops at a blue screen. Yours is untouched.

<!-- pc-josette-photos -->
### Find the pictures of Minou
- **Where**: Grandma Josette's computer
- **How**: Read the note Kévin left on the desktop. Put the six pictures back in "My Pictures", then give the computer back.
- **Result**: She no longer mentions them in her letter: she is busy looking at them.

<!-- pc-josette-rendre -->
### Give Grandma Josette a computer that works
- **Where**: Grandma Josette's computer, once turned off
- **How**: Repair it with the tools of Windows: safe mode, msconfig, Add or Remove Programs, System Restore... Turn it off, click your tower, then "Give the computer back".
- **Result**: One minute later, she writes in Outlook Express what she thinks of it. If it is still sick, the computer comes back.

<!-- pc-josette-parfait -->
### Forget nothing on Grandma Josette's computer
- **Where**: Grandma Josette's computer
- **How**: Give it back with sound, the printer, a peaceful wallpaper, and the bird still on its branch.
- **Result**: A letter without a single complaint. To start over, send her a message about her computer: Kévin has been back.

<!-- coulisses -->
## Behind the scenes

<!-- bios-ordre-et-date -->
### Change the clock from the BIOS
- **Where**: Restart, then press Del during the BIOS tests
- **How**: Open Standard CMOS Features, change the date or time with Page Up and Page Down, then press F10 and Y.
- **Result**: Back in Windows, the taskbar clock shows the new time.

<!-- reculer-chaise -->
### Push your chair back
- **Where**: Start > Turn Off Computer > Turn Off
- **How**: Wait for the screen to go black. Come back at another time: in the morning, late afternoon, evening, then in the middle of the night.
- **Result**: You move away from the screen and the desk appears, lit according to the time on your clock. The button on the tower turns the computer back on, and you dive into the screen again.

<!-- cd-trombone -->
### Change CDs with a paper clip
- **Where**: The desk, computer off > the CD drive on the tower
- **How**: Click the drive, then pick a disc. To boot from it, turn the computer on and press F12.
- **Result**: Even without power the tray opens, through the small hole on the front. The disc you picked goes in, and the BIOS finds it at startup.

<!-- ecouter-le-demarrage -->
### Listen to the PC starting up
- **Where**: Start > Turn Off Computer > Turn Off, then the button on the tower
- **How**: Turn it back on and listen, without touching anything until the desktop.
- **Result**: The button clicks, the fan roars then calms down, the disk gets up to speed, the floppy drive grunts, and Windows sets the disk scratching.

<!-- bios-mot-de-passe-oublie -->
### Forget the BIOS password
- **Where**: Restart, then press Del during the BIOS tests
- **How**: Pick Set Supervisor Password, type a word twice, press F10 and Y. Restart, press Del and get it wrong three times.
- **Result**: The screen says "CMOS checksum error - Defaults loaded": the password is gone, and so are the settings.

<!-- demarrer-sur-ms-dos : format.com, insertdisk.exe -->
### Boot from an MS-DOS floppy
- **Where**: My Computer > 3½ Floppy (A:)
- **How**: Insert the "New floppy disk", right-click A: > Format..., tick "Create an MS-DOS startup disk", press Start, then restart.
- **Result**: A real A:\> prompt. Typing c: answers "Invalid drive specification": DOS cannot read the NTFS disk.

<!-- contrat-de-licence -->
### Read the license agreement
- **Where**: PC front panel while booting > CD drive > Windows XP Professional CD, then Reset and F12
- **How**: Pick CD-ROM, press a key, then Enter on the welcome screen. Scroll with Page Down. Esc leaves without installing.
- **Result**: The license talks about "a make-believe Windows", invites you to break everything and promises a setup shorter than 39 minutes.

<!-- faux-systeme-boot-ini : notepad.exe -->
### Add a fake operating system to boot.ini
- **Where**: Start > Run > notepad C:\boot.ini
- **How**: Duplicate the last line, change the name in quotes, save and restart.
- **Result**: "Please select the operating system to start:" lists your made-up name, with a 30-second countdown.

<!-- msconfig-sos : msconfig.exe -->
### Watch drivers load at startup
- **Where**: Start > Run > msconfig
- **How**: BOOT.INI tab, tick /SOS, then OK and Restart.
- **Result**: The Windows logo is replaced by the files being loaded: ntoskrnl.exe, hal.dll, ACPI.sys...

<!-- observateur-trace-ecran-bleu : eventvwr.msc -->
### Find the trace of a blue screen
- **Where**: Start > Run > eventvwr.msc
- **How**: After a blue screen, open the System log and double-click the error from source System Error.
- **Result**: It names the process that "terminated unexpectedly" and a dump saved in C:\WINDOWS\Minidump.

<!-- gerer-le-poste-de-travail : compmgmt.msc -->
### Open Computer Management
- **Where**: Start > right-click My Computer > Manage
- **How**: Expand the tree and click "Disk Management".
- **Result**: Disk 0 with its C: partition "Healthy (System)", plus the CD drive. Events, services and hardware live in the same window.

<!-- registre-fichier-reg : regedit.exe -->
### Export a registry branch
- **Where**: Start > Run > regedit
- **How**: Select HKEY_CURRENT_USER\Control Panel, then File > Export..., save, and open the file in Notepad.
- **Result**: A readable .reg file. Edit a value, double-click the file, and the setting is written back.

<!-- stockage-du-faux-pc : stormgmt.msc -->
### See what the fake PC stores in your browser
- **Where**: Start > All Programs > Accessories > System Tools > Local Storage Management
- **How**: Browse "Virtual disk" and "Settings and data", then click an item.
- **Result**: Every setting and the C: drive are listed with their size. It can all be exported to a file and imported back.

<!-- informations-systeme-export : msinfo32.exe -->
### Export the PC's spec sheet
- **Where**: Start > Run > msinfo32
- **How**: Browse the categories, then File > Export... and save the text file.
- **Result**: Athlon 64 4000+, 2 GB, GeForce 7800 GTX: a full report you can read in Notepad.

<!-- winver-proprietaire : winver.exe -->
### See who Windows is registered to
- **Where**: Start > Run > winver
- **How**: Read the About Windows box.
- **Result**: The version, with the logged-on account named as the owner.

<!-- deja-active : msoobe.exe -->
### Try to activate Windows
- **Where**: Start > Run > msoobe
- **How**: Read the answer, then OK.
- **Result**: "Windows is already activated."

<!-- veille-prolongee : powercfg.cpl -->
### Hibernate with the Shift key
- **Where**: Start > Turn Off Computer
- **How**: Hold Shift: "Stand By" turns into "Hibernate". Click it, then press a key.
- **Result**: A black screen, then "Resuming Windows..." with its progress bar. powercfg.cpl can switch the option off.

<!-- restaurer-uxtheme : uxpatch.exe, insertdisk.exe -->
### Obey Windows File Protection
- **Where**: UXTheme Multi-Patcher
- **How**: Insert the Windows CD, close its menu, click "Patch", then "Retry".
- **Result**: Windows takes the original back from the CD. With no Windows CD, it says the CD is wrong.

<!-- registre-run : regedit.exe, msconfig.exe -->
### Start a program at logon from the Registry
- **Where**: Start > Run > regedit, key HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run
- **How**: Create a string value "Minesweeper", set it to `winmine.exe`, then log off and back on.
- **Result**: Minesweeper opens by itself. It also shows up on the Startup tab of msconfig, where one checkbox stops it.

<!-- deux-pc -->
## With two computers

<!-- autre-ordinateur : homepcs.exe -->
### Go from one computer to the other
- **Where**: The desktop > Household Computers
- **How**: Pick a tower, then "Open in a new tab". Do it again once the tab is open.
- **Result**: The other computer is there, with its own disk, and this one stays on. The second time, its tab comes to the front.

<!-- net-send-salon : cmd.exe -->
### Send a message to SALON
- **Where**: Household Computers: open the living room one, SALON
- **How**: In the first tab: Start > Run, then net send SALON "dinner".
- **Result**: SALON shows a "Messenger Service" box. The other way round fails: that service is off on PC-2005.

<!-- activer-affichage-messages : cmd.exe, services.msc -->
### Let PC-2005 receive messages
- **Where**: Start > Run > services.msc
- **How**: On the Messenger service, set startup to manual and start it. Then from SALON: net send PC-2005 hello.
- **Result**: The command that failed with "The message alias could not be found" now works, and the box appears on PC-2005.

<!-- arret-a-distance : cmd.exe -->
### Shut SALON down from PC-2005
- **Where**: With both tabs open, Start > Run
- **How**: Run shutdown -s -m \\SALON -t 60 -c "Bedtime", watch SALON, then shutdown -a -m \\SALON.
- **Result**: SALON shows "System Shutdown" with your comment and a countdown. The second command cancels it.

<!-- boite-arret-distance : shutdown.exe -->
### Open the remote shutdown dialog
- **Where**: Start > Run > shutdown -i
- **How**: "Browse...", pick SALON, choose "Restart", type a comment, then OK.
- **Result**: SALON gets the warning and restarts after 20 seconds.

<!-- bureau-a-distance : mstsc.exe -->
### See SALON's real desktop
- **Where**: Start > All Programs > Accessories > Communications > Remote Desktop Connection
- **How**: First type a few words in Notepad on SALON (second tab). Here, type SALON, "Connect", then OK.
- **Result**: SALON's desktop opens in the window, unsaved text and all. The SALON tab drops back to the welcome screen.

<!-- winchat : winchat.exe -->
### Watch the other side type letter by letter
- **Where**: Start > Run > winchat, with SALON open in a second tab
- **How**: Conversation > Dial..., type SALON. On SALON, open Chat from the taskbar and choose Conversation > Answer.
- **Result**: The phone rings, then every letter shows up on the other screen as you type it, typos included.

<!-- liste-de-courses : explorer.exe, notepad.exe -->
### Add to SALON's shopping list
- **Where**: Start > Run > \\SALON
- **How**: Open SharedDocs, then the Courses file. Add a line and save.
- **Result**: The shopping list changes on SALON's own disk, whether or not SALON is open in a tab.

<!-- lecteur-reseau : netdrive.exe, netunmap.exe, explorer.exe -->
### Give SALON's folder the letter Z:
- **Where**: My Computer > Tools > Map Network Drive...
- **How**: Pick Z:, type \\SALON\SharedDocs, "Finish". To remove it: Tools > Disconnect Network Drive...
- **Result**: SharedDocs shows up in My Computer as a drive. Shut SALON down and it can no longer be reached.

<!-- partager-un-dossier : explorer.exe -->
### Share a folder with SALON
- **Where**: Right-click a folder > Sharing and Security...
- **How**: Make a folder in C:\, tick "Share this folder on the network", OK. On SALON: Run > \\PC-2005.
- **Result**: SALON sees the folder. Creating anything inside is denied until you allow network users to change files.
