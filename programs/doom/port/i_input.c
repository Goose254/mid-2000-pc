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
//	Le clavier et la souris. Remplace le fichier du même nom de doomgeneric.
//

#include <ctype.h>
#include <string.h>

#include "d_event.h"
#include "doomkeys.h"
#include "doomstat.h"
#include "doomtype.h"
#include "m_controls.h"

#include "port.h"

#define QUEUE_SIZE 64

int usemouse = 1;
// La souris ne fait pas avancer le joueur ; dans un menu, elle choisit la ligne.
int novert = 1;
float mouse_acceleration = 2.0;
int mouse_threshold = 10;
int vanilla_keyboard_mapping = 1;

typedef struct
{
    int pressed;
    // Touche telle que le jeu la connaît, et lettre tapée.
    int key;
    int typed;
} key_event_t;

static key_event_t queue[QUEUE_SIZE];
static unsigned queue_start = 0;
static unsigned queue_end = 0;

static int mouse_dx = 0;
static int mouse_dy = 0;
static int mouse_buttons = 0;
static int mouse_wheel = 0;
static int posted_buttons = 0;

static int alt_down = 0;

static const struct
{
    const char *code;
    int key;
} named_keys[] =
{
    { "ArrowRight", KEY_RIGHTARROW }, { "ArrowLeft", KEY_LEFTARROW },
    { "ArrowUp", KEY_UPARROW }, { "ArrowDown", KEY_DOWNARROW },
    { "Numpad6", KEY_RIGHTARROW }, { "Numpad4", KEY_LEFTARROW },
    { "Numpad8", KEY_UPARROW }, { "Numpad2", KEY_DOWNARROW },
    { "Escape", KEY_ESCAPE }, { "Enter", KEY_ENTER }, { "NumpadEnter", KEY_ENTER },
    { "Tab", KEY_TAB }, { "Backspace", KEY_BACKSPACE }, { "Space", ' ' },
    { "ControlLeft", KEY_RCTRL }, { "ControlRight", KEY_RCTRL },
    { "ShiftLeft", KEY_RSHIFT }, { "ShiftRight", KEY_RSHIFT },
    { "AltLeft", KEY_RALT }, { "AltRight", KEY_RALT },
    { "F1", KEY_F1 }, { "F2", KEY_F2 }, { "F3", KEY_F3 }, { "F4", KEY_F4 },
    { "F5", KEY_F5 }, { "F6", KEY_F6 }, { "F7", KEY_F7 }, { "F8", KEY_F8 },
    { "F9", KEY_F9 }, { "F10", KEY_F10 }, { "F11", KEY_F11 }, { "F12", KEY_F12 },
    { "Home", KEY_HOME }, { "End", KEY_END }, { "PageUp", KEY_PGUP },
    { "PageDown", KEY_PGDN }, { "Insert", KEY_INS }, { "Delete", KEY_DEL },
    { "Pause", KEY_PAUSE }, { "CapsLock", KEY_CAPSLOCK }, { "NumLock", KEY_NUMLOCK },
    { "ScrollLock", KEY_SCRLCK },
};

// ZQSD sur un clavier français, WASD sur un américain : la place compte, pas la lettre.
static int MovementKey(const char *code)
{
    if (!strcmp(code, "KeyW")) return key_up;
    if (!strcmp(code, "KeyS")) return key_down;
    if (!strcmp(code, "KeyA")) return key_strafeleft;
    if (!strcmp(code, "KeyD")) return key_straferight;
    return 0;
}

static void Push(int pressed, int key, int typed)
{
    if (key == 0 || queue_end - queue_start == QUEUE_SIZE)
        return;
    queue[queue_end++ % QUEUE_SIZE] = (key_event_t){ pressed, key, typed };
}

// `text` : « code\ntouche », par exemple « KeyW\nz ».
void Input_Key(int pressed, int repeated, const char *text, size_t length)
{
    char code[32];
    const char *split = memchr(text, '\n', length);
    size_t code_length = split != NULL ? (size_t) (split - text) : length;
    const char *name = split != NULL ? split + 1 : "";
    size_t name_length = split != NULL ? length - code_length - 1 : 0;
    int typed = name_length == 1 && name[0] > ' ' && name[0] < 127 ? name[0] : 0;
    int key = 0;
    int movement;

    if (code_length >= sizeof(code))
        return;
    memcpy(code, text, code_length);
    code[code_length] = '\0';

    for (size_t i = 0; i < arrlen(named_keys); ++i)
    {
        if (!strcmp(code, named_keys[i].code))
            key = named_keys[i].key;
    }

    if (key == KEY_RALT)
        alt_down = pressed;
    if (key == KEY_ENTER && alt_down)
    {
        if (pressed && !repeated)
            Port_ToggleFullScreen();
        return;
    }

    // Les chiffres du haut, avec ou sans Maj : ils choisissent l'arme.
    if (!strncmp(code, "Digit", 5) && isdigit((int) code[5]))
        typed = code[5];
    if (key != 0)
    {
        Push(pressed, key, key < 128 ? key : 0);
        return;
    }

    key = tolower(typed);
    movement = MovementKey(code);
    if (!pressed)
    {
        // Un menu a pu s'ouvrir entre-temps : on relâche les deux.
        Push(0, movement, 0);
        Push(0, key, 0);
    }
    else if (movement != 0 && !menuactive)
    {
        // La lettre compte encore pour les codes de triche.
        Push(1, movement, typed);
    }
    else
    {
        Push(1, key, typed);
    }
}

void Input_Mouse(int wheel, int buttons, int dx, int dy)
{
    mouse_dx += dx;
    mouse_dy += dy;
    mouse_buttons = buttons;
    if (wheel != 0)
        mouse_wheel = wheel;
}

static int Accelerate(int value)
{
    int distance = value < 0 ? -value : value;

    if (distance > mouse_threshold)
        distance = (int) ((distance - mouse_threshold) * mouse_acceleration) + mouse_threshold;
    return value < 0 ? -distance : distance;
}

static void PostMouse(void)
{
    // Un cran de molette : un bouton enfoncé, puis relâché au tour d'après.
    int buttons = mouse_buttons | (mouse_wheel < 0 ? 1 << 3 : mouse_wheel > 0 ? 1 << 4 : 0);
    event_t event;

    mouse_wheel = 0;
    if (!usemouse || (mouse_dx == 0 && mouse_dy == 0 && buttons == posted_buttons))
        return;
    event.type = ev_mouse;
    event.data1 = buttons;
    event.data2 = Accelerate(mouse_dx);
    event.data3 = novert && !menuactive ? 0 : -Accelerate(mouse_dy);
    posted_buttons = buttons;
    mouse_dx = mouse_dy = 0;
    D_PostEvent(&event);
}

void I_StartTic(void)
{
    // Une touche tapée très vite reste enfoncée au moins un tour.
    unsigned first = queue_start;

    while (queue_start != queue_end)
    {
        key_event_t next = queue[queue_start % QUEUE_SIZE];
        event_t event;

        if (!next.pressed)
        {
            for (unsigned i = first; i != queue_start; ++i)
            {
                if (queue[i % QUEUE_SIZE].pressed && queue[i % QUEUE_SIZE].key == next.key)
                    goto mouse;
            }
        }
        event.type = next.pressed ? ev_keydown : ev_keyup;
        event.data1 = next.key;
        event.data2 = next.pressed ? next.typed : 0;
        event.data3 = 0;
        D_PostEvent(&event);
        ++queue_start;
    }
mouse:
    PostMouse();
}
