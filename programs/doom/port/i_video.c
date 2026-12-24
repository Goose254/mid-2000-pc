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
//	L'image du jeu, envoyée à la surface de la fenêtre. Remplace le fichier du même nom de doomgeneric.
//

#include <limits.h>
#include <string.h>

#include "config.h"
#include "doomgeneric.h"
#include "doomkeys.h"
#include "i_video.h"
#include "m_config.h"
#include "m_controls.h"
#include "tables.h"
#include "v_video.h"
#include "z_zone.h"

#include "port.h"

byte *I_VideoBuffer = NULL;
boolean screensaver_mode = false;
boolean screenvisible;
int usegamma = 0;

int fullscreen = 0;
int screen_width = 640;
int screen_height = 480;

extern int usemouse;
extern int novert;
extern float mouse_acceleration;
extern int mouse_threshold;

// 0xAABBGGRR : les octets d'une image de navigateur.
static uint32_t colors[256];

static grabmouse_callback_t grabmouse_callback = NULL;
static int is_captured = 0;

void I_InitGraphics(void)
{
    I_VideoBuffer = Z_Malloc(SCREENWIDTH * SCREENHEIGHT, PU_STATIC, NULL);
    screenvisible = true;
}

void I_ShutdownGraphics(void)
{
}

void I_StartFrame(void)
{
}

void I_UpdateNoBlit(void)
{
}

void I_FinishUpdate(void)
{
    int captures = usemouse && grabmouse_callback != NULL && grabmouse_callback();

    for (int i = 0; i < SCREENWIDTH * SCREENHEIGHT; ++i)
        DG_ScreenBuffer[i] = colors[I_VideoBuffer[i]];
    xp_frame(SCREEN, SCREENWIDTH, SCREENHEIGHT, DG_ScreenBuffer);

    if (captures != is_captured)
    {
        is_captured = captures;
        xp_capture_mouse(SCREEN, captures);
    }
}

void I_ReadScreen(byte *scr)
{
    memcpy(scr, I_VideoBuffer, SCREENWIDTH * SCREENHEIGHT);
}

void I_SetPalette(byte *palette)
{
    byte *gamma = gammatable[usegamma];

    for (int i = 0; i < 256; ++i, palette += 3)
        colors[i] = 0xff000000u | (uint32_t) gamma[palette[2]] << 16 | (uint32_t) gamma[palette[1]] << 8 | gamma[palette[0]];
}

int I_GetPaletteIndex(int r, int g, int b)
{
    int best = 0;
    int best_diff = INT_MAX;

    for (int i = 0; i < 256; ++i)
    {
        int dr = r - (int) (colors[i] & 0xff);
        int dg = g - (int) (colors[i] >> 8 & 0xff);
        int db = b - (int) (colors[i] >> 16 & 0xff);
        int diff = dr * dr + dg * dg + db * db;

        if (diff < best_diff)
        {
            best = i;
            best_diff = diff;
        }
    }
    return best;
}

void I_BeginRead(void)
{
}

void I_EndRead(void)
{
}

void I_SetWindowTitle(char *title)
{
    xp_set_title(title, strlen(title));
}

void I_GraphicsCheckCommandLine(void)
{
}

void I_SetGrabMouseCallback(grabmouse_callback_t func)
{
    grabmouse_callback = func;
}

void I_EnableLoadingDisk(void)
{
}

void I_BindVideoVariables(void)
{
    // Les touches de doom.exe : celles de doomgeneric ne se relisent pas dans
    // un fichier de réglages.
    key_fire = KEY_RCTRL;
    key_use = ' ';
    key_strafeleft = ',';
    key_straferight = '.';
    // Clic droit : ouvrir une porte. La molette change d'arme.
    mousebstrafe = -1;
    mousebforward = -1;
    mousebuse = 1;
    mousebprevweapon = 3;
    mousebnextweapon = 4;

    M_BindVariable("fullscreen", &fullscreen);
    M_BindVariable("screen_width", &screen_width);
    M_BindVariable("screen_height", &screen_height);
    M_BindVariable("usegamma", &usegamma);
    M_BindVariable("use_mouse", &usemouse);
    M_BindVariable("novert", &novert);
    M_BindVariable("mouse_acceleration", &mouse_acceleration);
    M_BindVariable("mouse_threshold", &mouse_threshold);
}

void I_DisplayFPSDots(boolean dots_on)
{
}

void I_CheckIsScreensaver(void)
{
}
