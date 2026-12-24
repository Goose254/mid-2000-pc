//! Ce qu'un programme peut demander au faux Windows, façon Win32.
//!
//! Rien ne bloque : une boîte de message ou la lecture d'un fichier rendent la
//! main aussitôt, et leur réponse arrive plus tard dans [`Program::event`].
//! Un traitement trop long bloque vraiment le programme : « Ne répond pas ».

use std::cell::UnsafeCell;

mod raw {
    #[link(wasm_import_module = "xp")]
    extern "C" {
        pub fn window(title: *const u8, len: usize, width: i32, height: i32);
        pub fn set_title(title: *const u8, len: usize);
        pub fn quit();
        pub fn menu(text: *const u8, len: usize);
        pub fn menu_state(id: u32, enabled: i32, mark: i32);
        pub fn control(id: u32, kind: u32, x: i32, y: i32, w: i32, h: i32, text: *const u8, len: usize);
        pub fn set_text(id: u32, text: *const u8, len: usize);
        pub fn get_text(id: u32, into: *mut u8, capacity: usize) -> usize;
        pub fn set_items(id: u32, text: *const u8, len: usize);
        pub fn set_value(id: u32, value: i32);
        pub fn get_value(id: u32) -> i32;
        pub fn set_range(id: u32, minimum: i32, maximum: i32);
        pub fn set_state(id: u32, enabled: i32, visible: i32);
        pub fn focus(id: u32);
        pub fn status(text: *const u8, len: usize);
        pub fn timer(id: u32, milliseconds: u32);
        pub fn rect(id: u32, x: i32, y: i32, w: i32, h: i32, color: u32);
        pub fn line(id: u32, x1: i32, y1: i32, x2: i32, y2: i32, color: u32, width: i32);
        pub fn ellipse(id: u32, x: i32, y: i32, w: i32, h: i32, color: u32, width: i32);
        pub fn text(id: u32, x: i32, y: i32, color: u32, style: u32, text: *const u8, len: usize);
        pub fn pixels(id: u32, x: i32, y: i32, w: i32, h: i32, rgba: *const u8);
        pub fn message(id: u32, icon: u32, buttons: u32, text: *const u8, len: usize);
        pub fn choose_file(id: u32, saves: i32, name: *const u8, name_len: usize, filter: *const u8, filter_len: usize);
        pub fn read_file(id: u32, path: *const u8, len: usize);
        pub fn write_file(id: u32, path: *const u8, len: usize, data: *const u8, data_len: usize);
        pub fn get_setting(key: *const u8, len: usize, into: *mut u8, capacity: usize) -> usize;
        pub fn set_setting(key: *const u8, len: usize, value: *const u8, value_len: usize);
        pub fn sound(kind: u32);
        pub fn is_french() -> i32;
        pub fn clock() -> f64;
        pub fn random() -> f64;
    }
}

// --- Le programme ------------------------------------------------------------

/// Un programme : il s'ouvre, puis réagit à ce qui arrive.
pub trait Program {
    /// `document` : le fichier sur lequel on a double-cliqué, ou une chaîne vide.
    fn start(document: &str) -> Self;
    fn event(&mut self, event: Event);
}

pub enum Event<'a> {
    /// Commande de menu, ou son raccourci clavier.
    Command(u32),
    /// Bouton, case à cocher ou bouton d'option.
    Click(u32),
    /// Champ, liste ou curseur ; `value` est le rang choisi, ou la position.
    Change { id: u32, value: i32 },
    /// Double-clic dans une liste.
    DoubleClick(u32),
    Timer(u32),
    Mouse { surface: u32, action: Mouse, x: i32, y: i32, right: bool },
    /// Touche tapée hors d'un champ : `a`, `Enter`, `ArrowLeft`...
    Key { key: &'a str, ctrl: bool, shift: bool },
    /// Réponse à une boîte de message.
    Answer { id: u32, answer: Answer },
    /// Fichier choisi, ou `None` si l'on a annulé.
    Chosen { id: u32, path: Option<&'a str> },
    Read { id: u32, data: Result<&'a [u8], FileError> },
    Written { id: u32, result: Result<(), FileError> },
    /// On veut fermer la fenêtre : appeler [`quit`], ou poser une question.
    Close,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Mouse {
    Down,
    Move,
    Up,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Answer {
    Ok,
    Cancel,
    Yes,
    No,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum FileError {
    NotFound,
    /// Lecture seule, partage protégé, fichier en cours d'utilisation.
    Denied,
    DiskFull,
    Other,
}

fn file_error(code: i32) -> FileError {
    match code {
        1 => FileError::NotFound,
        2 => FileError::Denied,
        3 => FileError::DiskFull,
        _ => FileError::Other,
    }
}

/// Déclare le programme : à écrire une fois, `xp::program!(MonProgramme);`.
#[macro_export]
macro_rules! program {
    ($type:ty) => {
        static APP: $crate::Slot<$type> = $crate::Slot::new();

        #[no_mangle]
        pub extern "C" fn xp_start(len: usize) {
            let app = <$type as $crate::Program>::start(&$crate::received_text(len));
            APP.set(app);
        }

        #[no_mangle]
        pub extern "C" fn xp_event(kind: u32, a: i32, b: i32, c: i32, d: i32, len: usize) {
            $crate::dispatch(&APP, [kind as i32, a, b, c, d], len);
        }
    };
}

/// Case unique : un programme n'a qu'un fil.
pub struct Slot<T>(UnsafeCell<Option<T>>);
unsafe impl<T> Sync for Slot<T> {}

impl<T> Slot<T> {
    pub const fn new() -> Self {
        Slot(UnsafeCell::new(None))
    }
    pub fn set(&self, value: T) {
        unsafe { *self.0.get() = Some(value) }
    }
    #[allow(clippy::mut_from_ref)]
    fn get(&self) -> Option<&mut T> {
        unsafe { (*self.0.get()).as_mut() }
    }
}

static INBOX: Slot<Vec<u8>> = Slot::new();

/// Place où Windows dépose le texte ou les octets d'un événement.
#[no_mangle]
pub extern "C" fn xp_inbox(len: usize) -> *mut u8 {
    INBOX.set(vec![0; len]);
    INBOX.get().unwrap().as_mut_ptr()
}

fn received(len: usize) -> Vec<u8> {
    let mut data = INBOX.get().map(std::mem::take).unwrap_or_default();
    data.truncate(len);
    data
}

pub fn received_text(len: usize) -> String {
    String::from_utf8_lossy(&received(len)).into_owned()
}

pub fn dispatch<P: Program>(slot: &'static Slot<P>, [kind, a, b, c, d]: [i32; 5], len: usize) {
    let Some(app) = slot.get() else { return };
    let data = received(len);
    let text = String::from_utf8_lossy(&data);
    let id = a as u32;
    app.event(match kind {
        1 => Event::Command(id),
        2 => Event::Click(id),
        3 => Event::Change { id, value: b },
        4 => Event::DoubleClick(id),
        5 => Event::Timer(id),
        6 => Event::Mouse {
            surface: id,
            action: [Mouse::Down, Mouse::Move, Mouse::Up][(b & 3) as usize % 3],
            x: c,
            y: d,
            right: b & 4 != 0,
        },
        7 => Event::Key { key: &text, ctrl: a & 1 != 0, shift: a & 2 != 0 },
        8 => Event::Answer { id, answer: [Answer::Ok, Answer::Cancel, Answer::Yes, Answer::No][(b & 3) as usize] },
        9 => Event::Chosen { id, path: if b != 0 { Some(&text) } else { None } },
        10 => Event::Read { id, data: if b == 0 { Ok(&data) } else { Err(file_error(b)) } },
        11 => Event::Written { id, result: if b == 0 { Ok(()) } else { Err(file_error(b)) } },
        _ => Event::Close,
    });
}

// --- Fenêtre et menus --------------------------------------------------------

/// Ouvre la fenêtre du programme ; la taille est celle de l'intérieur.
pub fn window(title: &str, width: i32, height: i32) {
    unsafe { raw::window(title.as_ptr(), title.len(), width, height) }
}

pub fn set_title(title: &str) {
    unsafe { raw::set_title(title.as_ptr(), title.len()) }
}

/// Termine le programme.
pub fn quit() {
    unsafe { raw::quit() }
}

/// Barre d'état ; `\t` sépare ses cases.
pub fn status(text: &str) {
    unsafe { raw::status(text.as_ptr(), text.len()) }
}

/// Barre de menus, écrite d'un trait puis posée par [`Menu::show`].
#[derive(Default)]
pub struct Menu(String);

impl Menu {
    pub fn new() -> Self {
        Self::default()
    }
    /// Nouveau menu ; les entrées qui suivent lui appartiennent.
    pub fn menu(self, label: &str) -> Self {
        self.push(&["m", label])
    }
    /// `shortcut` : `Ctrl+S`, `F5`..., ou rien.
    pub fn item(self, id: u32, label: &str, shortcut: &str) -> Self {
        self.push(&["i", &id.to_string(), label, shortcut])
    }
    pub fn separator(self) -> Self {
        self.push(&["-"])
    }
    pub fn show(self) {
        unsafe { raw::menu(self.0.as_ptr(), self.0.len()) }
    }
    fn push(mut self, parts: &[&str]) -> Self {
        self.0.push_str(&parts.join("\t"));
        self.0.push('\n');
        self
    }
}

pub fn menu_enable(id: u32, enabled: bool) {
    unsafe { raw::menu_state(id, enabled as i32, -1) }
}

/// Coche une entrée.
pub fn menu_check(id: u32, checked: bool) {
    unsafe { raw::menu_state(id, -1, checked as i32) }
}

// --- Contrôles ---------------------------------------------------------------

#[derive(Clone, Copy)]
pub enum Kind {
    Label = 0,
    Button = 1,
    CheckBox = 2,
    /// Les boutons d'option qui se suivent forment un groupe.
    Radio = 3,
    Field = 4,
    /// Champ de plusieurs lignes.
    Memo = 5,
    List = 6,
    ComboBox = 7,
    Slider = 8,
    Progress = 9,
    /// Cadre à titre bleu.
    Group = 10,
    /// Surface où dessiner.
    Surface = 11,
}

/// Position et taille, en pixels, dans la fenêtre.
pub type Rect = (i32, i32, i32, i32);

pub fn control(id: u32, kind: Kind, (x, y, w, h): Rect, text: &str) {
    unsafe { raw::control(id, kind as u32, x, y, w, h, text.as_ptr(), text.len()) }
}

pub fn set_text(id: u32, text: &str) {
    unsafe { raw::set_text(id, text.as_ptr(), text.len()) }
}

/// Texte qui se trouve dans un champ.
pub fn text_of(id: u32) -> String {
    fetch(|into, capacity| unsafe { raw::get_text(id, into, capacity) })
}

pub fn set_items(id: u32, items: &[String]) {
    let text = items.join("\n");
    unsafe { raw::set_items(id, text.as_ptr(), text.len()) }
}

/// Case cochée (1), rang choisi (-1 : aucun), position d'un curseur ou d'une barre.
pub fn set_value(id: u32, value: i32) {
    unsafe { raw::set_value(id, value) }
}

pub fn value_of(id: u32) -> i32 {
    unsafe { raw::get_value(id) }
}

pub fn set_range(id: u32, minimum: i32, maximum: i32) {
    unsafe { raw::set_range(id, minimum, maximum) }
}

pub fn enable(id: u32, enabled: bool) {
    unsafe { raw::set_state(id, enabled as i32, -1) }
}

pub fn show(id: u32, visible: bool) {
    unsafe { raw::set_state(id, -1, visible as i32) }
}

pub fn focus(id: u32) {
    unsafe { raw::focus(id) }
}

/// Appelle le programme toutes les `milliseconds` ; 0 l'arrête.
pub fn set_timer(id: u32, milliseconds: u32) {
    unsafe { raw::timer(id, milliseconds) }
}

fn fetch(read: impl Fn(*mut u8, usize) -> usize) -> String {
    let mut buffer = vec![0u8; read(std::ptr::null_mut(), 0)];
    read(buffer.as_mut_ptr(), buffer.len());
    String::from_utf8_lossy(&buffer).into_owned()
}

// --- Dessin ------------------------------------------------------------------

/// Couleur `0xRRGGBB`.
pub type Color = u32;

pub const BOLD: u32 = 1;
pub const CENTER: u32 = 2;
pub const RIGHT: u32 = 4;

/// Surface de dessin : le contrôle [`Kind::Surface`] du même numéro.
#[derive(Clone, Copy)]
pub struct Surface(pub u32);

impl Surface {
    pub fn rect(self, (x, y, w, h): Rect, color: Color) {
        unsafe { raw::rect(self.0, x, y, w, h, color) }
    }
    pub fn line(self, from: (i32, i32), to: (i32, i32), color: Color, width: i32) {
        unsafe { raw::line(self.0, from.0, from.1, to.0, to.1, color, width) }
    }
    /// Ellipse pleine si `width` vaut 0.
    pub fn ellipse(self, (x, y, w, h): Rect, color: Color, width: i32) {
        unsafe { raw::ellipse(self.0, x, y, w, h, color, width) }
    }
    /// `style` : `BOLD`, `CENTER`, `RIGHT`, ajoutés les uns aux autres.
    pub fn text(self, (x, y): (i32, i32), color: Color, style: u32, text: &str) {
        unsafe { raw::text(self.0, x, y, color, style, text.as_ptr(), text.len()) }
    }
    /// Image : quatre octets par point (rouge, vert, bleu, 255).
    pub fn pixels(self, (x, y): (i32, i32), width: usize, rgba: &[u8]) {
        let height = rgba.len() / 4 / width.max(1);
        unsafe { raw::pixels(self.0, x, y, width as i32, height as i32, rgba.as_ptr()) }
    }
}

// --- Boîtes et fichiers ------------------------------------------------------

#[derive(Clone, Copy)]
pub enum Icon {
    Info = 0,
    Warning = 1,
    Error = 2,
    Question = 3,
}

#[derive(Clone, Copy)]
pub enum Buttons {
    Ok = 0,
    OkCancel = 1,
    YesNo = 2,
    YesNoCancel = 3,
}

/// Boîte de message ; la réponse arrive dans [`Event::Answer`].
pub fn message(id: u32, icon: Icon, buttons: Buttons, text: &str) {
    unsafe { raw::message(id, icon as u32, buttons as u32, text.as_ptr(), text.len()) }
}

/// « Ouvrir ». `filter` : `Champs (*.rde)|rde`. Réponse dans [`Event::Chosen`].
pub fn choose_open(id: u32, filter: &str) {
    choose(id, false, "", filter)
}

/// « Enregistrer sous ».
pub fn choose_save(id: u32, name: &str, filter: &str) {
    choose(id, true, name, filter)
}

fn choose(id: u32, saves: bool, name: &str, filter: &str) {
    unsafe { raw::choose_file(id, saves as i32, name.as_ptr(), name.len(), filter.as_ptr(), filter.len()) }
}

/// Lit un fichier du disque virtuel ; il arrive dans [`Event::Read`].
pub fn read_file(id: u32, path: &str) {
    unsafe { raw::read_file(id, path.as_ptr(), path.len()) }
}

/// Écrit un fichier ; l'extension dit si c'est un texte, une image ou un son.
pub fn write_file(id: u32, path: &str, data: &[u8]) {
    unsafe { raw::write_file(id, path.as_ptr(), path.len(), data.as_ptr(), data.len()) }
}

// --- Divers ------------------------------------------------------------------

/// Réglage retenu dans le fichier `.ini` posé à côté du programme.
pub fn setting(key: &str) -> Option<String> {
    let value = fetch(|into, capacity| unsafe { raw::get_setting(key.as_ptr(), key.len(), into, capacity) });
    if value.is_empty() {
        None
    } else {
        Some(value)
    }
}

pub fn set_setting(key: &str, value: &str) {
    unsafe { raw::set_setting(key.as_ptr(), key.len(), value.as_ptr(), value.len()) }
}

/// Son de Windows qui va avec une icône.
pub fn beep(icon: Icon) {
    unsafe { raw::sound(icon as u32) }
}

/// Le texte dans la langue de Windows.
pub fn tr(french: &'static str, english: &'static str) -> &'static str {
    if unsafe { raw::is_french() } != 0 {
        french
    } else {
        english
    }
}

/// `2140` devient « 2 140 », ou « 2,140 ».
pub fn thousands(value: u32) -> String {
    let digits = value.to_string();
    let mut text = String::new();
    for (place, digit) in digits.chars().enumerate() {
        if place > 0 && (digits.len() - place) % 3 == 0 {
            text.push_str(tr("\u{a0}", ","));
        }
        text.push(digit);
    }
    text
}

/// Millisecondes écoulées, pour mesurer une durée.
pub fn clock() -> f64 {
    unsafe { raw::clock() }
}

/// Nombre au hasard entre 0 et 1.
pub fn random() -> f64 {
    unsafe { raw::random() }
}
