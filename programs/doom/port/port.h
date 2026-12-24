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
// DESCRIPTION:
//	Portage de Doom vers le faux Windows XP : ce que ses fichiers se partagent.
//

#ifndef PORT_H
#define PORT_H

#include <stdbool.h>
#include <stddef.h>

#include "xp.h"

#define SCREEN 1

// main.c
void Port_FileSaved(const char *name, const void *data, size_t size);
void Port_ToggleFullScreen(void);
void Port_Leave(void);

// disk.c : les fichiers du jeu, gardés en mémoire.
void Disk_Put(const char *name, const void *data, size_t size);

// wad.c : quels niveaux contient ce fichier ; négatif s'il ne peut pas servir.
enum { WAD_SHAREWARE, WAD_DOOM, WAD_DOOM2, WAD_TNT, WAD_PLUTONIA, NUM_WADS };
enum { WAD_UNKNOWN = -1, WAD_ADDON = -2, WAD_DAMAGED = -3, WAD_OLD = -4 };
int Wad_Check(const void *contents, size_t size);
bool Wad_Has(const void *contents, const char *name);

// i_input.c
void Input_Key(int pressed, int repeated, const char *text, size_t length);
void Input_Mouse(int wheel, int buttons, int dx, int dy);

// i_video.c
extern int fullscreen;
extern int screen_width;
extern int screen_height;

// sound.c
void Sound_Pump(void);

#endif
