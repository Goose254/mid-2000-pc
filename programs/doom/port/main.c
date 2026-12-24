//
// This program is free software; you can redistribute it and/or
// modify it under the terms of the GNU General Public License
// as published by the Free Software Foundation; either version 2
// of the License, or (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
//
// DESCRIPTION:
//	Le programme vu de Windows : sa fenêtre, ses menus, ses fichiers, et le rythme du jeu.
//

#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "doomgeneric.h"
#include "i_system.h"
#include "i_timer.h"
#include "m_argv.h"

#include "port.h"

enum { TIMER = 1 };
enum { MENU_FULL_SCREEN = 1, MENU_QUIT, MENU_KEYS, MENU_ABOUT, MENU_SMALL, MENU_ADD = 8, MENU_REMOVE, MENU_LEVELS };
enum { ASK_MISSING = 1, ASK_CLOSED, ASK_LOST, ASK_CHANGE, ASK_REMOVE, ASK_IMPORT };

#define NUM_SAVES 6
#define SAVED 100
#define WAD_SAVED 101
#define SETTINGS "doom.ini"
// Niveaux choisis et niveaux ajoutés : à part, le moteur réécrit doom.ini à sa façon.
#define CHOICE "levels.ini"
#define CHOICE_READ 200
// Le plus gros des WAD d'époque fait 18 Mo.
#define MOST_LEVELS (32 * 1024 * 1024)

// Une partie ne vaut que pour les niveaux où elle a été enregistrée : chacun a les siennes.
static const struct
{
    const char *file;
    const char *title;
    const char *saves;
} levels[NUM_WADS] = {
    { "doom1.wad", "DOOM Shareware", "doomsav" },
    { "doom.wad", "DOOM", "doom1sv" },
    { "doom2.wad", "DOOM II", "doom2sv" },
    { "tnt.wad", "Final DOOM: TNT - Evilution", "tntsv" },
    { "plutonia.wad", "Final DOOM: The Plutonia Experiment", "plutsv" },
};
static int current = WAD_SHAREWARE;
static bool is_added[NUM_WADS] = { true };
static const char *title = "DOOM Shareware";
// Niveaux à prendre au prochain départ, une fois la question posée.
static int wanted = WAD_SHAREWARE;
static bool restarts = false;

static const struct
{
    int width;
    int height;
} sizes[] = { { 320, 240 }, { 640, 480 }, { 960, 720 } };

// Fichiers à lire : les niveaux, puis les réglages et les parties.
#define NUM_FILES (2 + NUM_SAVES)
static int missing_files = NUM_FILES - 1;

static bool is_running = false;
// Une boîte est ouverte : le jeu l'attend.
static bool is_waiting = false;

static char *inbox = NULL;
static size_t inbox_room = 0;

static const char *Tr(const char *french, const char *english)
{
    return xp_is_french() ? french : english;
}

static void Ask(unsigned id, unsigned icon, unsigned buttons, const char *text)
{
    is_waiting = true;
    xp_message(id, icon, buttons, text, strlen(text));
}

static void Message(unsigned id, unsigned icon, const char *text)
{
    Ask(id, icon, XP_OK, text);
}

static const char *FileName(int index)
{
    static char name[32];

    if (index == 0)
        return levels[current].file;
    if (index == 1)
        return SETTINGS;
    snprintf(name, sizeof(name), "%s%d.dsg", levels[current].saves, index - 2);
    return name;
}

// --- Fenêtre -------------------------------------------------------------------

static void SetSize(int width, int height)
{
    screen_width = width;
    screen_height = height;
    xp_window(title, strlen(title), width, height);
    xp_control(SCREEN, XP_SURFACE, 0, 0, width, height, "", 0);
    for (size_t i = 0; i < sizeof(sizes) / sizeof(*sizes); ++i)
        xp_menu_state(MENU_SMALL + i, 1, sizes[i].width == width && sizes[i].height == height);
}

static void ShowFullScreen(void)
{
    xp_full_screen(SCREEN, fullscreen);
    xp_menu_state(MENU_FULL_SCREEN, 1, fullscreen);
}

void Port_ToggleFullScreen(void)
{
    fullscreen = !fullscreen;
    ShowFullScreen();
}

// Toujours là, les niveaux shareware ; puis ceux que l'utilisateur a ajoutés.
static void ShowMenus(void)
{
    static char text[1024];
    const char *format = Tr(
        "m\tJeu\ni\t1\tPlein écran\tAlt+Entrée\n-\ni\t2\tQuitter\n"
        "m\tAffichage\ni\t5\t320 par 240\ni\t6\t640 par 480\ni\t7\t960 par 720\n"
        "m\tNiveaux\n%s-\ni\t8\tAjouter mes niveaux...\ni\t9\tRetirer ces niveaux...\n"
        "m\t?\ni\t3\tTouches du jeu\n-\ni\t4\tÀ propos de DOOM",
        "m\tGame\ni\t1\tFull Screen\tAlt+Enter\n-\ni\t2\tExit\n"
        "m\tView\ni\t5\t320 by 240\ni\t6\t640 by 480\ni\t7\t960 by 720\n"
        "m\tLevels\n%s-\ni\t8\tAdd My Levels...\ni\t9\tRemove These Levels...\n"
        "m\tHelp\ni\t3\tGame Keys\n-\ni\t4\tAbout DOOM");

    char list[NUM_WADS * 48] = "";

    for (int i = 0; i < NUM_WADS; ++i)
    {
        if (is_added[i])
            snprintf(list + strlen(list), sizeof(list) - strlen(list), "i\t%d\t%s\n", MENU_LEVELS + i, levels[i].title);
    }
    snprintf(text, sizeof(text), format, list);
    xp_menu(text, strlen(text));
    for (int i = 0; i < NUM_WADS; ++i)
        xp_menu_state(MENU_LEVELS + i, 1, i == current);
    xp_menu_state(MENU_REMOVE, current != WAD_SHAREWARE, 0);
}

static void ShowKeys(void)
{
    Message(ASK_CLOSED, XP_INFO, Tr(
        "Avancer, reculer : flèches, ou Z et S\n"
        "Tourner : flèches ou souris\n"
        "Pas de côté : Q et D, ou Alt et les flèches\n"
        "Tirer : Ctrl ou clic gauche\n"
        "Ouvrir une porte : Espace ou clic droit\n"
        "Courir : Maj\n"
        "Changer d'arme : 1 à 7, ou la molette\n"
        "Plan : Tab\n"
        "Menu du jeu : Échap\n"
        "Enregistrer, charger : F2, F3\n\n"
        "Un clic dans l'image donne la souris au jeu ; Échap la rend.",
        "Move: arrow keys, or W and S\n"
        "Turn: arrow keys or mouse\n"
        "Step aside: A and D, or Alt and the arrow keys\n"
        "Fire: Ctrl or left click\n"
        "Open a door: Space or right click\n"
        "Run: Shift\n"
        "Change weapon: 1 to 7, or the wheel\n"
        "Map: Tab\n"
        "Game menu: Esc\n"
        "Save, load: F2, F3\n\n"
        "Click in the picture to give the mouse to the game; Esc gives it back."));
}

static void ShowAbout(void)
{
    static char text[1024];

    snprintf(text, sizeof(text), Tr(
        "%s\n"
        "© 1993-1996 id Software. DOOM est une marque de son propriétaire ; "
        "ce portage n'est ni fait ni approuvé par lui.\n\n"
        "Moteur : doomgeneric, d'après Chocolate Doom. Musique : Nuked OPL3.\n"
        "Le programme est un logiciel libre, sous licence GNU GPL version 2, sans "
        "aucune garantie. Son code source :\n"
        "github.com/Goose254/mid-2000-pc, dossier programs/doom",
        "%s\n"
        "© 1993-1996 id Software. DOOM is a trademark of its owner, who neither "
        "made nor approved this port.\n\n"
        "Engine: doomgeneric, based on Chocolate Doom. Music: Nuked OPL3.\n"
        "The program is free software under the GNU GPL version 2, with "
        "absolutely no warranty. Its source code:\n"
        "github.com/Goose254/mid-2000-pc, programs/doom folder"),
        current != WAD_SHAREWARE ? title : Tr("DOOM 1.9, version shareware : « Knee-Deep in the Dead ».", "DOOM 1.9, shareware version: \"Knee-Deep in the Dead\"."));
    Message(ASK_CLOSED, XP_INFO, text);
}

// --- Niveaux -----------------------------------------------------------------------

static void SaveChoice(void)
{
    char text[256];
    bool has_more = false;

    for (int i = 1; i < NUM_WADS; ++i)
        has_more |= is_added[i];
    if (!has_more)
    {
        xp_delete_file(CHOICE, strlen(CHOICE));
        return;
    }
    snprintf(text, sizeof(text), "[DOOM]\r\nLevels=%s\r\nAdded=", levels[wanted].file);
    for (int i = 1; i < NUM_WADS; ++i)
    {
        if (is_added[i])
            snprintf(text + strlen(text), sizeof(text) - strlen(text), "%s;", levels[i].file);
    }
    strcat(text, "\r\n");
    xp_write_file(SAVED, CHOICE, strlen(CHOICE), text, strlen(text));
}

static void ReadChoice(const char *data, size_t size)
{
    char text[256] = "";
    char line[48];

    memcpy(text, data, size < sizeof(text) - 1 ? size : sizeof(text) - 1);
    for (int i = 1; i < NUM_WADS; ++i)
    {
        snprintf(line, sizeof(line), "Levels=%s\r", levels[i].file);
        if (strstr(text, line) != NULL)
            current = i;
        snprintf(line, sizeof(line), "%s;", levels[i].file);
        is_added[i] = strstr(text, line) != NULL;
    }
    wanted = current;
}

// Le moteur ne sait pas changer de niveaux en route : le programme se relance.
static void Restart(void)
{
    SaveChoice();
    restarts = true;
    I_Quit();
}

static void AskLevels(void)
{
    const char *text = Tr(
        "Vous possédez le jeu complet ? Choisissez son fichier de niveaux sur votre vrai ordinateur : "
        "DOOM.WAD, DOOM2.WAD, TNT.WAD ou PLUTONIA.WAD.\n\n"
        "Il est copié dans ce navigateur, à côté du jeu, et n'est jamais envoyé sur Internet.\n\n"
        "DOOM redémarrera ensuite : une partie en cours non enregistrée sera perdue.",
        "Do you own the full game? Choose its levels file on your real computer: "
        "DOOM.WAD, DOOM2.WAD, TNT.WAD or PLUTONIA.WAD.\n\n"
        "It is copied into this browser, next to the game, and is never sent over the Internet.\n\n"
        "DOOM will then restart: a game in progress that is not saved will be lost.");

    is_waiting = true;
    xp_import_file(ASK_IMPORT, "wad", 3, text, strlen(text), MOST_LEVELS);
}

static void Imported(int outcome, const char *data, size_t size)
{
    int kind;

    is_waiting = false;
    if (outcome == XP_IMPORT_CANCELLED)
        return;
    if (outcome == XP_IMPORT_TOO_BIG)
    {
        Message(ASK_CLOSED, XP_WARNING, Tr("Ce fichier est trop gros pour être un fichier de niveaux de DOOM : 32 Mo au plus.", "This file is too big to be a DOOM levels file: 32 MB at most."));
        return;
    }
    if (outcome != XP_IMPORT_DONE)
    {
        Message(ASK_CLOSED, XP_WARNING, Tr("Ce fichier n'a pas pu être lu.", "This file could not be read."));
        return;
    }
    kind = Wad_Check(data, size);
    switch (kind)
    {
        case WAD_UNKNOWN:
            Message(ASK_CLOSED, XP_WARNING, Tr("Ce n'est pas un fichier de niveaux de DOOM.", "This is not a DOOM levels file."));
            return;
        case WAD_ADDON:
            Message(ASK_CLOSED, XP_WARNING, Tr("Ce fichier ajoute des niveaux au jeu complet, mais ne contient pas le jeu. Choisissez DOOM.WAD ou DOOM2.WAD.", "This file adds levels to the full game, but does not hold the game. Choose DOOM.WAD or DOOM2.WAD."));
            return;
        case WAD_DAMAGED:
            Message(ASK_CLOSED, XP_WARNING, Tr("Ce fichier de niveaux est incomplet ou endommagé.", "This levels file is incomplete or damaged."));
            return;
        case WAD_OLD:
            Message(ASK_CLOSED, XP_WARNING, Tr("Ces niveaux viennent d'une version trop ancienne de DOOM. Il faut ceux de la version 1.9.", "These levels come from a version of DOOM that is too old. Version 1.9 is needed."));
            return;
        case WAD_SHAREWARE:
            Message(ASK_CLOSED, XP_INFO, Tr("Ce sont les niveaux shareware, déjà fournis avec le jeu.", "These are the shareware levels, already supplied with the game."));
            return;
    }
    wanted = kind;
    is_waiting = true;
    xp_write_file(WAD_SAVED, levels[kind].file, strlen(levels[kind].file), data, size);
}

static void LevelsSaved(int error)
{
    is_waiting = false;
    if (error)
    {
        wanted = current;
        Message(ASK_CLOSED, XP_WARNING, error == 3
            ? Tr("Il n'y a pas assez de place dans ce navigateur pour garder ces niveaux.", "There is not enough room in this browser to keep these levels.")
            : Tr("Ces niveaux n'ont pas pu être copiés à côté du jeu.", "These levels could not be copied next to the game."));
        return;
    }
    is_added[wanted] = true;
    Restart();
}

// --- Fichiers --------------------------------------------------------------------

// Les deux fichiers de réglages du moteur n'en font qu'un sur le disque. Windows
// veut des retours à la ligne complets.
static void SaveSettings(const char *data, size_t size, bool is_last)
{
    static char *text = NULL;
    static size_t length = 0;
    char *longer = realloc(text, length + size * 2 + 1);

    if (longer == NULL)
        return;
    text = longer;
    for (size_t i = 0; i < size; ++i)
    {
        if (data[i] == '\n')
            text[length++] = '\r';
        text[length++] = data[i];
    }
    if (is_last)
    {
        xp_write_file(SAVED, SETTINGS, strlen(SETTINGS), text, length);
        length = 0;
    }
}

void Port_FileSaved(const char *name, const void *data, size_t size)
{
    int slot;

    // Le moteur nomme ses parties de la même façon pour tous les niveaux.
    if (sscanf(name, "doomsav%d.dsg", &slot) == 1 && slot >= 0 && slot < NUM_SAVES)
    {
        const char *file = FileName(2 + slot);

        xp_write_file(SAVED, file, strlen(file), data, size);
    }
    else if (strstr(name, ".cfg") != NULL)
        SaveSettings(data, size, !strcmp(name, "extra.cfg"));
}

static void Received(int index, int error, const char *data, size_t size)
{
    char name[16];

    if (error)
        return;
    if (index == 1)
    {
        Disk_Put("main.cfg", data, size);
        Disk_Put("extra.cfg", data, size);
        return;
    }
    snprintf(name, sizeof(name), "doomsav%d.dsg", index - 2);
    Disk_Put(name, data, size);
}

// --- Jeu -------------------------------------------------------------------------

// Appelé deux fois si le moteur affiche son écran de fin : seule la première compte.
void Port_Leave(void)
{
    is_running = false;
    if (restarts)
        xp_restart();
    else
        xp_quit();
}

static void ReadLevels(void)
{
    xp_read_file(0, levels[current].file, strlen(levels[current].file));
}

// Les réglages et les parties ne se lisent qu'une fois les niveaux trouvés : ce sont les leurs.
static void LevelsRead(int error, const char *data, size_t size)
{
    int found = error ? WAD_UNKNOWN : Wad_Check(data, size);

    if (current != WAD_SHAREWARE && found != current)
    {
        static char text[512];

        snprintf(text, sizeof(text), Tr(
            "Le fichier %s est introuvable ou endommagé.\n\nDOOM démarre avec les niveaux shareware. Pour retrouver les vôtres, ajoutez-les de nouveau par le menu Niveaux.",
            "The file %s is missing or damaged.\n\nDOOM is starting with the shareware levels. To get yours back, add them again from the Levels menu."), levels[current].file);
        is_added[current] = false;
        current = wanted = WAD_SHAREWARE;
        SaveChoice();
        ShowMenus();
        Message(ASK_LOST, XP_WARNING, text);
        return;
    }
    if (found < 0)
    {
        Message(ASK_MISSING, XP_ERROR, Tr(
            "Le fichier doom1.wad est introuvable ou endommagé.\n\nIl contient les niveaux du jeu et doit rester à côté de doom.exe. Réinstallez DOOM pour le remettre.",
            "The file doom1.wad is missing or damaged.\n\nIt holds the game levels and must stay next to doom.exe. Reinstall DOOM to put it back."));
        return;
    }
    title = current == WAD_DOOM && Wad_Has(data, "E4M1") ? "The Ultimate DOOM" : levels[current].title;
    Disk_Put(levels[current].file, data, size);
    for (int i = 1; i < NUM_FILES; ++i)
        xp_read_file(i, FileName(i), strlen(FileName(i)));
}

static void Boot(void)
{
    static char *arguments[] = { "doom", "-iwad", NULL, "-config", "main.cfg", "-extraconfig", "extra.cfg", "-nogui", "-mb", "16" };

    arguments[2] = (char *) levels[current].file;
    // Inscrit en premier : appelé en dernier, une fois les réglages enregistrés.
    I_AtExit(Port_Leave, false);
    doomgeneric_Create(sizeof(arguments) / sizeof(*arguments), arguments);
    SetSize(screen_width, screen_height);
    if (fullscreen)
        ShowFullScreen();
    is_running = true;
    xp_timer(TIMER, 10);
}

// Le moteur attend sur place qu'un trente-cinquième de seconde passe : on ne
// l'appelle qu'une fois ce temps écoulé.
static void Tick(void)
{
    static int last_tic = -1;
    int tic = I_GetTime();

    Sound_Pump();
    if (tic == last_tic)
        return;
    last_tic = tic;
    doomgeneric_Tick();
}

static void AskChange(int choice)
{
    if (choice == current)
        return;
    wanted = choice;
    Ask(ASK_CHANGE, XP_QUESTION, XP_YES_NO, Tr(
        "DOOM doit redémarrer pour changer de niveaux. Une partie en cours non enregistrée sera perdue.\n\nContinuer ?",
        "DOOM must restart to change levels. A game in progress that is not saved will be lost.\n\nContinue?"));
}

static void AskRemove(void)
{
    static char text[512];

    snprintf(text, sizeof(text), Tr(
        "%s sera supprimé de ce navigateur, et DOOM redémarrera avec les niveaux shareware. Le fichier d'origine, sur votre vrai ordinateur, n'est pas touché. Vos parties restent.\n\nContinuer ?",
        "%s will be deleted from this browser, and DOOM will restart with the shareware levels. The original file, on your real computer, is not touched. Your saved games stay.\n\nContinue?"), levels[current].file);
    Ask(ASK_REMOVE, XP_QUESTION, XP_YES_NO, text);
}

static void Answered(int id, int answer)
{
    is_waiting = false;
    if (id == ASK_MISSING)
        xp_quit();
    else if (id == ASK_LOST)
        ReadLevels();
    else if (id == ASK_CHANGE && answer == XP_ANSWER_YES)
        Restart();
    else if (id == ASK_REMOVE && answer == XP_ANSWER_YES)
    {
        xp_delete_file(levels[current].file, strlen(levels[current].file));
        is_added[current] = false;
        wanted = WAD_SHAREWARE;
        Restart();
    }
}

static void Command(int id)
{
    if (id >= MENU_LEVELS)
    {
        AskChange(id - MENU_LEVELS);
        return;
    }
    switch (id)
    {
        case MENU_ADD:
            AskLevels();
            return;
        case MENU_REMOVE:
            AskRemove();
            return;
        case MENU_FULL_SCREEN:
            Port_ToggleFullScreen();
            return;
        case MENU_QUIT:
            I_Quit();
            return;
        case MENU_KEYS:
            ShowKeys();
            return;
        case MENU_ABOUT:
            ShowAbout();
            return;
        default:
            SetSize(sizes[id - MENU_SMALL].width, sizes[id - MENU_SMALL].height);
    }
}

// --- Ce que doomgeneric demande ----------------------------------------------------

void DG_Init(void)
{
}

void DG_SleepMs(uint32_t ms)
{
    Sound_Pump();
}

uint32_t DG_GetTicksMs(void)
{
    return (uint32_t) xp_clock();
}

// --- Ce que Windows appelle ----------------------------------------------------------

XP_EXPORT(xp_inbox) char *xp_inbox(size_t length)
{
    if (length > inbox_room)
    {
        free(inbox);
        inbox = malloc(length);
        inbox_room = inbox != NULL ? length : 0;
    }
    return inbox;
}

// La bibliothèque C se prépare avant le reste.
extern void _initialize(void);

XP_EXPORT(xp_start) void xp_start(size_t length)
{
    _initialize();
    ShowMenus();
    SetSize(screen_width, screen_height);
    xp_rect(SCREEN, 0, 0, screen_width, screen_height, 0);
    xp_game_keys(1);
    xp_read_file(CHOICE_READ, CHOICE, strlen(CHOICE));
}

// Le WAD a sa copie : la boîte de réception peut rétrécir.
static void EmptyInbox(void)
{
    free(inbox);
    inbox = NULL;
    inbox_room = 0;
}

XP_EXPORT(xp_event) void xp_event(int kind, int a, int b, int c, int d, size_t length)
{
    switch (kind)
    {
        case XP_READ:
            if (a == CHOICE_READ)
            {
                if (b == 0)
                    ReadChoice(inbox, length);
                ShowMenus();
                ReadLevels();
                return;
            }
            if (a == 0)
            {
                LevelsRead(b, inbox, length);
                EmptyInbox();
                return;
            }
            Received(a, b, inbox, length);
            if (--missing_files > 0)
                return;
            EmptyInbox();
            Boot();
            return;
        case XP_IMPORTED:
            Imported(b, inbox, length);
            EmptyInbox();
            return;
        case XP_TIMER:
            if (is_running && !is_waiting)
                Tick();
            return;
        case XP_PRESS:
        case XP_RELEASE:
            Input_Key(kind == XP_PRESS, b, inbox, length);
            return;
        case XP_MOTION:
            Input_Mouse(a, b, c, d);
            return;
        case XP_COMMAND:
            if (is_running)
                Command(a);
            return;
        case XP_ANSWER:
            Answered(a, b);
            return;
        case XP_WRITTEN:
            if (a == WAD_SAVED)
                LevelsSaved(b);
            else if (b != 0 && is_running)
                Message(ASK_CLOSED, XP_WARNING, Tr("La partie n'a pas pu être enregistrée. Vérifiez la place libre et les droits du dossier.", "The game could not be saved. Check the free space and the folder's permissions."));
            return;
        case XP_CLOSE:
            if (is_running)
                I_Quit();
            else
                xp_quit();
            return;
    }
}
