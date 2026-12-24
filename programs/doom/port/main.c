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
enum { MENU_FULL_SCREEN = 1, MENU_QUIT, MENU_KEYS, MENU_ABOUT, MENU_SMALL };
enum { ASK_MISSING = 1, ASK_CLOSED };

#define NUM_SAVES 6
#define SAVED 100
#define WAD "doom1.wad"
#define SETTINGS "doom.ini"

static const struct
{
    int width;
    int height;
} sizes[] = { { 320, 240 }, { 640, 480 }, { 960, 720 } };

// Fichiers à lire avant de commencer : les niveaux, les réglages, les parties.
#define NUM_FILES (2 + NUM_SAVES)
static int missing_files = NUM_FILES;
static bool has_wad = false;

static bool is_running = false;
// Une boîte est ouverte : le jeu l'attend.
static bool is_waiting = false;

static char *inbox = NULL;
static size_t inbox_room = 0;

static const char *Tr(const char *french, const char *english)
{
    return xp_is_french() ? french : english;
}

static void Message(unsigned id, unsigned icon, const char *text)
{
    is_waiting = true;
    xp_message(id, icon, XP_OK, text, strlen(text));
}

static const char *FileName(int index)
{
    static char name[16];

    if (index == 0)
        return WAD;
    if (index == 1)
        return SETTINGS;
    snprintf(name, sizeof(name), "doomsav%d.dsg", index - 2);
    return name;
}

// --- Fenêtre -------------------------------------------------------------------

static void SetSize(int width, int height)
{
    screen_width = width;
    screen_height = height;
    xp_window("DOOM Shareware", 14, width, height);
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

static void ShowMenus(void)
{
    const char *text = Tr(
        "m\tJeu\ni\t1\tPlein écran\tAlt+Entrée\n-\ni\t2\tQuitter\n"
        "m\tAffichage\ni\t5\t320 par 240\ni\t6\t640 par 480\ni\t7\t960 par 720\n"
        "m\t?\ni\t3\tTouches du jeu\n-\ni\t4\tÀ propos de DOOM",
        "m\tGame\ni\t1\tFull Screen\tAlt+Enter\n-\ni\t2\tExit\n"
        "m\tView\ni\t5\t320 by 240\ni\t6\t640 by 480\ni\t7\t960 by 720\n"
        "m\tHelp\ni\t3\tGame Keys\n-\ni\t4\tAbout DOOM");

    xp_menu(text, strlen(text));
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
    Message(ASK_CLOSED, XP_INFO, Tr(
        "DOOM 1.9, version shareware : « Knee-Deep in the Dead ».\n"
        "© 1993-1996 id Software. DOOM est une marque de son propriétaire ; "
        "ce portage n'est ni fait ni approuvé par lui.\n\n"
        "Moteur : doomgeneric, d'après Chocolate Doom. Musique : Nuked OPL3.\n"
        "Le programme est un logiciel libre, sous licence GNU GPL version 2, sans "
        "aucune garantie. Son code source :\n"
        "github.com/Goose254/mid-2000-pc, dossier programs/doom",
        "DOOM 1.9, shareware version: \"Knee-Deep in the Dead\".\n"
        "© 1993-1996 id Software. DOOM is a trademark of its owner, who neither "
        "made nor approved this port.\n\n"
        "Engine: doomgeneric, based on Chocolate Doom. Music: Nuked OPL3.\n"
        "The program is free software under the GNU GPL version 2, with "
        "absolutely no warranty. Its source code:\n"
        "github.com/Goose254/mid-2000-pc, programs/doom folder"));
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
    if (strstr(name, ".dsg") != NULL)
        xp_write_file(SAVED, name, strlen(name), data, size);
    else if (strstr(name, ".cfg") != NULL)
        SaveSettings(data, size, !strcmp(name, "extra.cfg"));
}

static void Received(int index, int error, const char *data, size_t size)
{
    if (!error && index == 0)
        has_wad = size > 12 && !memcmp(data, "IWAD", 4);
    if (!error && index == 1)
    {
        Disk_Put("main.cfg", data, size);
        Disk_Put("extra.cfg", data, size);
    }
    else if (!error)
    {
        Disk_Put(FileName(index), data, size);
    }
}

// --- Jeu -------------------------------------------------------------------------

static void Leave(void)
{
    is_running = false;
    xp_quit();
}

static void Boot(void)
{
    static char *arguments[] = { "doom", "-iwad", WAD, "-config", "main.cfg", "-extraconfig", "extra.cfg", "-nogui", "-mb", "16" };

    if (!has_wad)
    {
        Message(ASK_MISSING, XP_ERROR, Tr(
            "Le fichier doom1.wad est introuvable ou endommagé.\n\nIl contient les niveaux du jeu et doit rester à côté de doom.exe. Réinstallez DOOM pour le remettre.",
            "The file doom1.wad is missing or damaged.\n\nIt holds the game levels and must stay next to doom.exe. Reinstall DOOM to put it back."));
        return;
    }
    // Inscrit en premier : appelé en dernier, une fois les réglages enregistrés.
    I_AtExit(Leave, false);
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

static void Command(int id)
{
    switch (id)
    {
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
    for (int i = 0; i < NUM_FILES; ++i)
        xp_read_file(i, FileName(i), strlen(FileName(i)));
}

XP_EXPORT(xp_event) void xp_event(int kind, int a, int b, int c, int d, size_t length)
{
    switch (kind)
    {
        case XP_READ:
            Received(a, b, inbox, length);
            if (--missing_files > 0)
                return;
            // Le WAD a sa copie : la boîte de réception peut rétrécir.
            free(inbox);
            inbox = NULL;
            inbox_room = 0;
            Boot();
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
            is_waiting = false;
            if (a == ASK_MISSING)
                xp_quit();
            return;
        case XP_WRITTEN:
            if (b != 0 && is_running)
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
