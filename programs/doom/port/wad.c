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
//	Vérifie un fichier de niveaux avant que le moteur ne s'y fie, et reconnaît le jeu qu'il contient.
//

#include <string.h>

#include "port.h"

#define HEADER_SIZE 12
#define ENTRY_SIZE 16
#define NUM_MAP_LUMPS 10
// Avant la version 1.4, une démonstration ne disait pas la sienne.
#define FIRST_VERSION 104

// Un WAD est rangé petit-boutien, comme WebAssembly ; ses entrées ne sont pas toujours alignées.
static uint32_t Read32(const unsigned char *at)
{
    uint32_t value;

    memcpy(&value, at, sizeof(value));
    return value;
}

static int Find(const unsigned char *data, const char *name)
{
    uint32_t count = Read32(data + 4);
    const unsigned char *table = data + Read32(data + 8);
    char padded[8];

    strncpy(padded, name, sizeof(padded));
    for (uint32_t i = 0; i < count; ++i)
    {
        if (!memcmp(table + i * ENTRY_SIZE + 8, padded, sizeof(padded)))
            return (int) i;
    }
    return -1;
}

bool Wad_Has(const void *data, const char *name)
{
    return Find(data, name) >= 0;
}

// Une carte est suivie de ses dix morceaux, dans un ordre fixe.
static bool HasMap(const unsigned char *data, const char *name)
{
    static const char *lumps[NUM_MAP_LUMPS] = {
        "THINGS", "LINEDEFS", "SIDEDEFS", "VERTEXES", "SEGS", "SSECTORS", "NODES", "SECTORS", "REJECT", "BLOCKMAP"
    };
    int map = Find(data, name);
    const unsigned char *entry = data + Read32(data + 8) + (map + 1) * ENTRY_SIZE;

    if (map < 0 || map + NUM_MAP_LUMPS >= (int) Read32(data + 4))
        return false;
    for (int i = 0; i < NUM_MAP_LUMPS; ++i, entry += ENTRY_SIZE)
    {
        if (strncmp((const char *) entry + 8, lumps[i], 8))
            return false;
    }
    return true;
}

int Wad_Check(const void *contents, size_t size)
{
    static const char *needed[] = { "PLAYPAL", "COLORMAP", "PNAMES", "TEXTURE1", "TITLEPIC", "TROOA1" };
    const unsigned char *data = contents;
    uint32_t count, table;
    int demo;

    if (size < HEADER_SIZE)
        return WAD_UNKNOWN;
    if (!memcmp(data, "PWAD", 4))
        return WAD_ADDON;
    if (memcmp(data, "IWAD", 4))
        return WAD_UNKNOWN;
    count = Read32(data + 4);
    table = Read32(data + 8);
    if (count == 0 || count > size / ENTRY_SIZE || table < HEADER_SIZE || table > size - count * ENTRY_SIZE)
        return WAD_DAMAGED;
    for (uint32_t i = 0; i < count; ++i)
    {
        uint32_t position = Read32(data + table + i * ENTRY_SIZE);
        uint32_t length = Read32(data + table + i * ENTRY_SIZE + 4);

        // Un simple repère n'a pas de contenu, et sa place ne veut rien dire.
        if (length > 0 && (length > size || position > size - length))
            return WAD_DAMAGED;
    }
    for (size_t i = 0; i < sizeof(needed) / sizeof(*needed); ++i)
    {
        if (Find(data, needed[i]) < 0)
            return WAD_UNKNOWN;
    }
    demo = Find(data, "DEMO1");
    if (demo < 0)
        return WAD_UNKNOWN;
    table += demo * ENTRY_SIZE;
    if (Read32(data + table + 4) == 0 || data[Read32(data + table)] < FIRST_VERSION)
        return WAD_OLD;
    if (Find(data, "MAP01") >= 0)
    {
        if (!HasMap(data, "MAP01"))
            return WAD_DAMAGED;
        return Find(data, "REDTNT2") >= 0 ? WAD_TNT : Find(data, "CAMO1") >= 0 ? WAD_PLUTONIA : WAD_DOOM2;
    }
    if (Find(data, "E1M1") < 0)
        return WAD_UNKNOWN;
    if (!HasMap(data, "E1M1"))
        return WAD_DAMAGED;
    if (Find(data, "E2M1") < 0 && Find(data, "E3M1") < 0)
        return WAD_SHAREWARE;
    return HasMap(data, "E2M1") && HasMap(data, "E3M1") ? WAD_DOOM : WAD_DAMAGED;
}
