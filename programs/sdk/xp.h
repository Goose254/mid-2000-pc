/*
 * Ce qu'un programme en C peut demander au faux Windows : le pendant de
 * `src/lib.rs`, limité à ce dont un jeu a besoin. Licence MIT, comme le reste du
 * dépôt.
 *
 * Le programme exporte `xp_inbox`, `xp_start` et `xp_event`. Rien ne bloque :
 * une réponse arrive plus tard dans `xp_event`, avec le même numéro.
 */
#ifndef XP_H
#define XP_H

#include <stddef.h>
#include <stdint.h>

#define XP_IMPORT(name) __attribute__((import_module("xp"), import_name(#name)))
#define XP_EXPORT(name) __attribute__((export_name(#name)))

/* Fenêtre, menus et contrôles. */
XP_IMPORT(window) void xp_window(const char *title, size_t length, int width, int height);
XP_IMPORT(set_title) void xp_set_title(const char *title, size_t length);
XP_IMPORT(quit) void xp_quit(void);
XP_IMPORT(menu) void xp_menu(const char *text, size_t length);
XP_IMPORT(menu_state) void xp_menu_state(unsigned id, int enabled, int mark);
XP_IMPORT(control) void xp_control(unsigned id, unsigned kind, int x, int y, int w, int h, const char *text, size_t length);
XP_IMPORT(timer) void xp_timer(unsigned id, unsigned milliseconds);
XP_IMPORT(rect) void xp_rect(unsigned id, int x, int y, int w, int h, unsigned color);
XP_IMPORT(message) void xp_message(unsigned id, unsigned icon, unsigned buttons, const char *text, size_t length);
XP_IMPORT(read_file) void xp_read_file(unsigned id, const char *path, size_t length);
XP_IMPORT(write_file) void xp_write_file(unsigned id, const char *path, size_t length, const void *data, size_t size);
XP_IMPORT(is_french) int xp_is_french(void);
XP_IMPORT(clock) double xp_clock(void);

/* Jeux. */

/** Touches enfoncées et relâchées (`XP_PRESS`, `XP_RELEASE`), à la place de `XP_KEY`. */
XP_IMPORT(game_keys) void xp_game_keys(int on);
/** Retient la souris dans la surface : ses mouvements arrivent en `XP_MOTION`. */
XP_IMPORT(capture_mouse) void xp_capture_mouse(unsigned id, int on);
/** Image RGBA entière, étirée à la taille de la surface, et montrée aussitôt. */
XP_IMPORT(frame) void xp_frame(unsigned id, int width, int height, const void *rgba);
/**
 * Demande à l'utilisateur un fichier de son vrai ordinateur ; `text` dit lequel et
 * pourquoi. Son contenu arrive en `XP_IMPORTED`, et rien n'en est gardé.
 */
XP_IMPORT(import_file) void xp_import_file(unsigned id, const char *extension, size_t extension_length, const char *text, size_t length, size_t most);
XP_IMPORT(delete_file) void xp_delete_file(const char *path, size_t length);
/** Finit comme `xp_quit`, puis relance le programme. */
XP_IMPORT(restart) void xp_restart(void);
/** Étend la surface à tout l'écran ; `xp_full_screen(id, 0)` la remet dans la fenêtre. */
XP_IMPORT(full_screen) void xp_full_screen(unsigned id, int on);
/** Suite du son : `frames` paires de valeurs 16 bits, gauche puis droite. */
XP_IMPORT(audio) void xp_audio(int rate, int frames, const int16_t *samples);

enum { XP_SURFACE = 11 };
enum { XP_INFO, XP_WARNING, XP_ERROR, XP_QUESTION };
enum { XP_ANSWER_OK, XP_ANSWER_CANCEL, XP_ANSWER_YES, XP_ANSWER_NO };
/** Ce que devient un `xp_import_file`. */
enum { XP_IMPORT_CANCELLED, XP_IMPORT_DONE, XP_IMPORT_TOO_BIG, XP_IMPORT_FAILED };
enum { XP_OK, XP_OK_CANCEL, XP_YES_NO, XP_YES_NO_CANCEL };

/** `xp_event(kind, a, b, c, d, length)` ; le texte ou les octets sont dans la boîte de réception. */
enum
{
    XP_COMMAND = 1, /* a : numéro du menu */
    XP_TIMER = 5,   /* a : numéro */
    XP_KEY = 7,
    XP_ANSWER = 8,  /* a : numéro, b : réponse */
    XP_READ = 10,   /* a : numéro, b : erreur ou 0, contenu */
    XP_WRITTEN = 11, /* a : numéro, b : erreur ou 0 */
    XP_CLOSE = 12,
    XP_PRESS = 13,  /* b : répétition, « code\ntouche » comme dans un navigateur */
    XP_RELEASE = 14,
    XP_IMPORTED = 16, /* a : numéro, b : ce qu'il devient, contenu */
    XP_MOTION = 15, /* a : molette, b : boutons (1, 2, 4), c et d : mouvement */
};

#endif
