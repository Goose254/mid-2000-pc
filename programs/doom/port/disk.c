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
//	Un petit disque en mémoire, sous la bibliothèque C : le moteur garde ses fopen, fread et rename.
//

#include <errno.h>
#include <fcntl.h>
#include <stdarg.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <wasi/api.h>

#include "port.h"

#define MAX_FILES 32
#define MAX_OPEN 16
#define FIRST_FD 3

typedef struct
{
    char name[32];
    char *data;
    size_t size;
    size_t room;
} disk_file_t;

typedef struct
{
    disk_file_t *file;
    size_t position;
    int writes;
} disk_handle_t;

static disk_file_t files[MAX_FILES];
static disk_handle_t handles[MAX_OPEN];

// Les dossiers ne comptent pas : tous les noms du moteur sont différents.
static const char *BaseName(const char *path)
{
    const char *slash = strrchr(path, '/');
    return slash != NULL ? slash + 1 : path;
}

static disk_file_t *Find(const char *path)
{
    const char *name = BaseName(path);

    for (int i = 0; i < MAX_FILES; ++i)
    {
        if (files[i].name[0] != '\0' && !strcasecmp(files[i].name, name))
            return &files[i];
    }
    return NULL;
}

static disk_file_t *Create(const char *path)
{
    const char *name = BaseName(path);

    if (name[0] == '\0' || strlen(name) >= sizeof(files[0].name))
        return NULL;
    for (int i = 0; i < MAX_FILES; ++i)
    {
        if (files[i].name[0] == '\0')
        {
            strcpy(files[i].name, name);
            return &files[i];
        }
    }
    return NULL;
}

static void Erase(disk_file_t *file)
{
    free(file->data);
    memset(file, 0, sizeof(*file));
}

static int Reserve(disk_file_t *file, size_t size)
{
    size_t room = file->room * 2 > size ? file->room * 2 : size;
    char *data;

    if (size <= file->room)
        return 1;
    data = realloc(file->data, room);
    if (data == NULL)
        return 0;
    file->data = data;
    file->room = room;
    return 1;
}

void Disk_Put(const char *name, const void *data, size_t size)
{
    disk_file_t *file = Find(name);

    if (file == NULL)
        file = Create(name);
    if (file == NULL || !Reserve(file, size))
        return;
    memcpy(file->data, data, size);
    file->size = size;
}

static disk_handle_t *Handle(int fd)
{
    int index = fd - FIRST_FD;
    return index >= 0 && index < MAX_OPEN && handles[index].file != NULL ? &handles[index] : NULL;
}

// --- Appels système de la bibliothèque C ---

int __syscall_openat(int dirfd, const char *path, int flags, ...)
{
    int writes = (flags & O_ACCMODE) != O_RDONLY;
    disk_file_t *file = Find(path);

    for (int i = 0; i < MAX_OPEN; ++i)
    {
        if (handles[i].file != NULL)
            continue;
        if (file == NULL && (flags & O_CREAT))
            file = Create(path);
        if (file == NULL)
            return -ENOENT;
        if (flags & O_TRUNC)
            file->size = 0;
        handles[i] = (disk_handle_t){ file, 0, writes };
        return FIRST_FD + i;
    }
    return -EMFILE;
}

int __syscall_mkdirat(int dirfd, const char *path, mode_t mode)
{
    return 0;
}

int __syscall_unlinkat(int dirfd, const char *path, int flags)
{
    disk_file_t *file = Find(path);

    if (file == NULL)
        return -ENOENT;
    Erase(file);
    return 0;
}

int __syscall_renameat(int olddirfd, const char *from, int newdirfd, const char *to)
{
    disk_file_t *file = Find(from);
    disk_file_t *former = Find(to);

    if (file == NULL)
        return -ENOENT;
    if (former != NULL && former != file)
        Erase(former);
    strncpy(file->name, BaseName(to), sizeof(file->name) - 1);
    // Une partie n'est complète qu'une fois renommée.
    Port_FileSaved(file->name, file->data, file->size);
    return 0;
}

__wasi_errno_t __wasi_fd_read(__wasi_fd_t fd, const __wasi_iovec_t *vectors, size_t count, __wasi_size_t *read)
{
    disk_handle_t *handle = Handle(fd);

    *read = 0;
    if (handle == NULL)
        return __WASI_ERRNO_BADF;
    for (size_t i = 0; i < count; ++i)
    {
        size_t left = handle->position < handle->file->size ? handle->file->size - handle->position : 0;
        size_t length = vectors[i].buf_len < left ? vectors[i].buf_len : left;

        memcpy(vectors[i].buf, handle->file->data + handle->position, length);
        handle->position += length;
        *read += length;
    }
    return __WASI_ERRNO_SUCCESS;
}

__wasi_errno_t __wasi_fd_write(__wasi_fd_t fd, const __wasi_ciovec_t *vectors, size_t count, __wasi_size_t *written)
{
    disk_handle_t *handle = Handle(fd);

    *written = 0;
    for (size_t i = 0; i < count; ++i)
    {
        size_t length = vectors[i].buf_len;

        // Le journal du moteur (sorties 1 et 2) n'a pas de console où s'écrire.
        if (handle != NULL)
        {
            if (!Reserve(handle->file, handle->position + length))
                return __WASI_ERRNO_NOSPC;
            memcpy(handle->file->data + handle->position, vectors[i].buf, length);
            handle->position += length;
            if (handle->position > handle->file->size)
                handle->file->size = handle->position;
        }
        else if (fd >= FIRST_FD)
        {
            return __WASI_ERRNO_BADF;
        }
        *written += length;
    }
    return __WASI_ERRNO_SUCCESS;
}

__wasi_errno_t __wasi_fd_seek(__wasi_fd_t fd, __wasi_filedelta_t offset, __wasi_whence_t whence, __wasi_filesize_t *position)
{
    disk_handle_t *handle = Handle(fd);
    int64_t from;

    if (handle == NULL)
        return __WASI_ERRNO_BADF;
    from = whence == __WASI_WHENCE_SET ? 0 : whence == __WASI_WHENCE_CUR ? (int64_t) handle->position : (int64_t) handle->file->size;
    if (from + offset < 0)
        return __WASI_ERRNO_INVAL;
    handle->position = (size_t) (from + offset);
    *position = handle->position;
    return __WASI_ERRNO_SUCCESS;
}

__wasi_errno_t __wasi_fd_close(__wasi_fd_t fd)
{
    disk_handle_t *handle = Handle(fd);
    disk_file_t *file;

    if (handle == NULL)
        return __WASI_ERRNO_BADF;
    file = handle->file;
    handle->file = NULL;
    if (handle->writes && strstr(file->name, ".cfg") != NULL)
        Port_FileSaved(file->name, file->data, file->size);
    return __WASI_ERRNO_SUCCESS;
}

int __syscall_rmdir(const char *path)
{
    return -ENOENT;
}

int _emscripten_system(const char *command)
{
    return 0;
}

__wasi_errno_t __wasi_environ_sizes_get(__wasi_size_t *count, __wasi_size_t *size)
{
    *count = *size = 0;
    return __WASI_ERRNO_SUCCESS;
}

__wasi_errno_t __wasi_environ_get(uint8_t **environ, uint8_t *buffer)
{
    return __WASI_ERRNO_SUCCESS;
}

void emscripten_notify_memory_growth(size_t index)
{
}

// Une erreur du moteur (I_Error) finit ici : c'est un plantage pour Windows.
_Noreturn void __wasi_proc_exit(__wasi_exitcode_t code)
{
    // Fin normale : le piège qui suit n'est plus vu de personne.
    if (code == 0)
        Port_Leave();
    __builtin_trap();
}
