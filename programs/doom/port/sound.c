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
//	Les bruitages et la musique, mélangés ici puis envoyés à la carte son du faux Windows.
//

#include <stdio.h>
#include <string.h>

#include "deh_str.h"
#include "doomtype.h"
#include "i_sound.h"
#include "w_wad.h"
#include "z_zone.h"

#include "opl.h"
#include "opl3.h"
#include "opl_internal.h"
#include "opl_queue.h"
#include "port.h"

#define RATE 44100
// Un paquet dure 23 ms.
#define CHUNK 1024
#define NUM_CHANNELS 16

// --- Bruitages ---------------------------------------------------------------

typedef struct
{
    // Son 8 bits du WAD, ou NULL.
    const byte *samples;
    int lump;
    unsigned length;
    // Position et pas, en 16.16.
    uint64_t position;
    uint32_t step;
    int left;
    int right;
} channel_t;

static channel_t channels[NUM_CHANNELS];

// Réglages de Chocolate Doom, sans effet ici.
int use_libsamplerate = 0;
float libsamplerate_scale = 0.65f;

static void ReleaseChannel(channel_t *channel)
{
    if (channel->samples != NULL)
        W_ReleaseLumpNum(channel->lump);
    channel->samples = NULL;
}

static boolean Sfx_Init(boolean use_sfx_prefix)
{
    return true;
}

static void Sfx_Shutdown(void)
{
    for (int i = 0; i < NUM_CHANNELS; ++i)
        ReleaseChannel(&channels[i]);
}

static int Sfx_GetLumpNum(sfxinfo_t *sfx)
{
    char name[9];

    snprintf(name, sizeof(name), "ds%s", sfx->link != NULL ? sfx->link->name : sfx->name);
    return W_GetNumForName(name);
}

static void Sfx_Update(void)
{
}

static void Sfx_SetParams(int index, int volume, int separation)
{
    if (index < 0 || index >= NUM_CHANNELS)
        return;
    channels[index].left = (254 - separation) * volume / 127;
    channels[index].right = separation * volume / 127;
}

static int Sfx_Start(sfxinfo_t *sfx, int index, int volume, int separation)
{
    channel_t *channel;
    byte *data;
    unsigned size;
    unsigned rate;
    unsigned length;

    if (index < 0 || index >= NUM_CHANNELS)
        return -1;
    channel = &channels[index];
    ReleaseChannel(channel);

    data = W_CacheLumpNum(sfx->lumpnum, PU_STATIC);
    size = W_LumpLength(sfx->lumpnum);
    rate = size >= 8 ? data[2] | data[3] << 8 : 0;
    length = size >= 8 ? data[4] | data[5] << 8 | data[6] << 16 | (unsigned) data[7] << 24 : 0;
    // Format 3, avec seize octets de bourrage à chaque bout.
    if (rate == 0 || data[0] != 3 || data[1] != 0 || length > size - 8 || length <= 48)
    {
        W_ReleaseLumpNum(sfx->lumpnum);
        return -1;
    }
    channel->lump = sfx->lumpnum;
    channel->samples = data + 24;
    channel->length = length - 32;
    channel->position = 0;
    channel->step = (uint32_t) (((uint64_t) rate << 16) / RATE);
    Sfx_SetParams(index, volume, separation);
    return index;
}

static void Sfx_Stop(int index)
{
    if (index >= 0 && index < NUM_CHANNELS)
        ReleaseChannel(&channels[index]);
}

static boolean Sfx_IsPlaying(int index)
{
    return index >= 0 && index < NUM_CHANNELS && channels[index].samples != NULL;
}

static void MixChannel(channel_t *channel, int32_t *mix, int frames)
{
    for (int i = 0; i < frames; ++i)
    {
        unsigned at = (unsigned) (channel->position >> 16);
        int fraction = (int) (channel->position & 0xffff);
        int value;

        if (at + 1 >= channel->length)
        {
            ReleaseChannel(channel);
            return;
        }
        // De 8 bits non signés à 16 bits signés, en ligne droite entre deux valeurs.
        value = ((channel->samples[at] - 128) * (65536 - fraction) + (channel->samples[at + 1] - 128) * fraction) >> 8;
        mix[i * 2] += value * channel->left / 255;
        mix[i * 2 + 1] += value * channel->right / 255;
        channel->position += channel->step;
    }
}

static snddevice_t sfx_devices[] = { SNDDEVICE_SB };

sound_module_t DG_sound_module =
{
    sfx_devices,
    arrlen(sfx_devices),
    Sfx_Init,
    Sfx_Shutdown,
    Sfx_GetLumpNum,
    Sfx_Update,
    Sfx_SetParams,
    Sfx_Start,
    Sfx_Stop,
    Sfx_IsPlaying,
    NULL,
};

// --- Musique : une puce OPL3 émulée --------------------------------------------

static opl3_chip chip;
static opl_callback_queue_t *callbacks = NULL;
static uint64_t music_time = 0;
static uint64_t pause_time = 0;
static int is_paused = 0;
static int current_register = 0;
static int timer_status = 0;

static int Chip_Init(unsigned int port_base)
{
    callbacks = OPL_Queue_Create();
    music_time = pause_time = 0;
    is_paused = 0;
    OPL3_Reset(&chip, RATE);
    return 1;
}

static void Chip_Shutdown(void)
{
    if (callbacks != NULL)
        OPL_Queue_Destroy(callbacks);
    callbacks = NULL;
}

// Les minuteries de la puce ne servent qu'à la détecter : elles sonnent aussitôt.
static unsigned int Chip_Read(opl_port_t port)
{
    return port == OPL_REGISTER_PORT ? timer_status : 0;
}

static void Chip_Write(opl_port_t port, unsigned int value)
{
    if (port == OPL_REGISTER_PORT)
    {
        current_register = value;
    }
    else if (port == OPL_REGISTER_PORT_OPL3)
    {
        current_register = value | 0x100;
    }
    else if (current_register == OPL_REG_TIMER_CTRL)
    {
        timer_status = value & 0x80 ? 0 : value & 0x01 ? 0xc0 : timer_status;
    }
    else
    {
        OPL3_WriteRegBuffered(&chip, current_register, value);
    }
}

static void Chip_SetCallback(uint64_t us, opl_callback_t callback, void *data)
{
    OPL_Queue_Push(callbacks, callback, data, music_time - pause_time + us);
}

static void Chip_ClearCallbacks(void)
{
    OPL_Queue_Clear(callbacks);
}

static void Chip_Lock(void)
{
}

static void Chip_SetPaused(int paused)
{
    is_paused = paused;
}

static void Chip_AdjustCallbacks(float factor)
{
    OPL_Queue_AdjustCallbacks(callbacks, music_time - pause_time, factor);
}

opl_driver_t opl_sdl_driver =
{
    "XP",
    Chip_Init,
    Chip_Shutdown,
    Chip_Read,
    Chip_Write,
    Chip_SetCallback,
    Chip_ClearCallbacks,
    Chip_Lock,
    Chip_Lock,
    Chip_SetPaused,
    Chip_AdjustCallbacks,
};

// Le morceau se joue tout seul : chaque note en attente arrive à son heure.
static void AdvanceMusic(int frames)
{
    uint64_t us = (uint64_t) frames * OPL_SECOND / RATE;

    music_time += us;
    if (is_paused)
        pause_time += us;
    while (!OPL_Queue_IsEmpty(callbacks) && music_time >= OPL_Queue_Peek(callbacks) + pause_time)
    {
        opl_callback_t callback;
        void *data;

        if (!OPL_Queue_Pop(callbacks, &callback, &data))
            break;
        callback(data);
    }
}

static void RenderMusic(int16_t *into, int frames)
{
    int done = 0;

    while (done < frames)
    {
        int count = frames - done;

        if (!is_paused && !OPL_Queue_IsEmpty(callbacks))
        {
            uint64_t next = OPL_Queue_Peek(callbacks) + pause_time;
            uint64_t wait = next > music_time ? ((next - music_time) * RATE + OPL_SECOND - 1) / OPL_SECOND : 0;

            if (wait < (uint64_t) count)
                count = wait > 0 ? (int) wait : 1;
        }
        OPL3_GenerateStream(&chip, into + done * 2, count);
        done += count;
        AdvanceMusic(count);
    }
}

void Music_Skip(void)
{
    AdvanceMusic(64);
}

extern const music_module_t opl_music_module;

static boolean is_musical = false;

static boolean Music_Init(void)
{
    is_musical = opl_music_module.Init();
    return is_musical;
}

static void Music_Shutdown(void)
{
    is_musical = false;
    opl_music_module.Shutdown();
}

static void Music_SetVolume(int volume) { opl_music_module.SetMusicVolume(volume); }
static void Music_Pause(void) { opl_music_module.PauseMusic(); }
static void Music_Resume(void) { opl_music_module.ResumeMusic(); }
static void *Music_Register(void *data, int length) { return opl_music_module.RegisterSong(data, length); }
static void Music_Unregister(void *song) { opl_music_module.UnRegisterSong(song); }
static void Music_Play(void *song, boolean looping) { opl_music_module.PlaySong(song, looping); }
static void Music_Stop(void) { opl_music_module.StopSong(); }
static boolean Music_IsPlaying(void) { return opl_music_module.MusicIsPlaying(); }

music_module_t DG_music_module =
{
    sfx_devices,
    arrlen(sfx_devices),
    Music_Init,
    Music_Shutdown,
    Music_SetVolume,
    Music_Pause,
    Music_Resume,
    Music_Register,
    Music_Unregister,
    Music_Play,
    Music_Stop,
    Music_IsPlaying,
    NULL,
};

// --- Mélange -------------------------------------------------------------------

static void SendChunk(void)
{
    static int16_t samples[CHUNK * 2];
    static int32_t mix[CHUNK * 2];

    memset(samples, 0, sizeof(samples));
    if (is_musical)
        RenderMusic(samples, CHUNK);
    for (int i = 0; i < CHUNK * 2; ++i)
        mix[i] = samples[i];
    for (int i = 0; i < NUM_CHANNELS; ++i)
    {
        if (channels[i].samples != NULL)
            MixChannel(&channels[i], mix, CHUNK);
    }
    for (int i = 0; i < CHUNK * 2; ++i)
        samples[i] = (int16_t) (mix[i] > 32767 ? 32767 : mix[i] < -32768 ? -32768 : mix[i]);
    xp_audio(RATE, CHUNK, samples);
}

// Produit le son jusqu'à maintenant. Après un arrêt, on ne rattrape pas le retard.
void Sound_Pump(void)
{
    static double next = 0;
    double now = xp_clock();

    if (next < now - 200)
        next = now;
    while (next <= now)
    {
        SendChunk();
        next += CHUNK * 1000.0 / RATE;
    }
}
