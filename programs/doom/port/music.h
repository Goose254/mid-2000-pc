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
//	Ce que Chocolate Doom 3.1 a de plus que doomgeneric : inclus d'office devant les fichiers de `music`.
//

#ifndef PORT_MUSIC_H
#define PORT_MUSIC_H

#include <stdio.h>
#include <stdlib.h>

#include "doomtype.h"
#include "i_sound.h"

typedef enum
{
    opl_doom1_1_666,
    opl_doom2_1_666,
    opl_doom_1_9
} opl_driver_ver_t;

#define PACKED_STRUCT(...) struct __VA_ARGS__ PACKEDATTR
#define SDL_SwapBE16(x) __builtin_bswap16(x)
#define SDL_SwapBE32(x) __builtin_bswap32(x)
#define M_fopen fopen
#define M_remove remove
#define I_Realloc realloc

// i_sound.h l'annonce sans « const ».
#define music_opl_module opl_music_module

#endif
