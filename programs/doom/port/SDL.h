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
//	Le peu de SDL que demande opl.c. Un seul fil : attendre, c'est faire avancer la puce.
//

#ifndef PORT_SDL_H
#define PORT_SDL_H

typedef int SDL_mutex;
typedef int SDL_cond;

// sound.c
void Music_Skip(void);

#define SDL_CreateMutex() NULL
#define SDL_CreateCond() NULL
#define SDL_DestroyMutex(mutex) ((void) (mutex))
#define SDL_DestroyCond(cond) ((void) (cond))
#define SDL_LockMutex(mutex) ((void) (mutex))
#define SDL_UnlockMutex(mutex) ((void) (mutex))
#define SDL_CondSignal(cond) ((void) (cond))
#define SDL_CondWait(cond, mutex) Music_Skip()

#endif
