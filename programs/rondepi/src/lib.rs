//! Rondépi : dessine des ronds dans les blés, vus du ciel.

mod bmp;
mod document;
mod field;
mod render;

use document::{samples, Document};
use field::{all_copies, Figure, Map, Shape, FIELD};
use render::{Sun, CROPS};
use xp::*;

const VIEW: u32 = 1;
const TOOL: u32 = 10; // 10, 11, 12 : rond, couronne, allée
const WIDTH: u32 = 14;
const WIDTH_LABEL: u32 = 15;
const COPIES: u32 = 16;
const CROP: u32 = 18;
const HOUR: u32 = 19;
const HOUR_LABEL: u32 = 20;
const LIST: u32 = 21;
const REMOVE: u32 = 22;
const NIGHT: u32 = 23;

const NEW: u32 = 40;
const OPEN: u32 = 41;
const SAVE: u32 = 42;
const SAVE_AS: u32 = 43;
const PHOTO: u32 = 44;
const PRINT: u32 = 45;
const EXIT: u32 = 46;
const UNDO: u32 = 47;
const ABOUT: u32 = 48;
const SAMPLE: u32 = 50;

/// Boîtes sans suite.
const NOTICE: u32 = 60;
const ASK_SAVE: u32 = 61;
const ASK_PRINT: u32 = 62;
const ASK_LONG: u32 = 63;
const TICK: u32 = 1;

/// Côté de la vue, en points.
const SIZE: usize = 440;
const COPY_COUNTS: [u32; 6] = [1, 3, 4, 5, 6, 8];
/// Ce que deux personnes couchent en une heure avec une planche et une corde.
const PACE: f32 = 620.0;
/// Durée d'une nuit noire de juin, en heures.
const DARKNESS: f32 = 5.0;
const NIGHT_FRAMES: u32 = 200;
const NIGHT_MS: u32 = 40;
/// Côté du tirage et rayons par côté de point.
const PRINT_SIZE: usize = 640;
const PRINT_RAYS: usize = 20;
const PICTURES: &str = "C:\\Mes documents\\Mes images\\";

/// Ce qu'on voulait faire quand il a fallu proposer d'enregistrer.
#[derive(Clone, Copy)]
enum Next {
    New,
    Open,
    Sample(usize),
    Exit,
}

struct Night {
    frame: u32,
    /// Couleurs du champ intact, puis du champ couché.
    before: Vec<u8>,
    after: Vec<u8>,
}

struct Rondepi {
    document: Document,
    /// Le document tel qu'il est sur le disque.
    saved: Document,
    path: Option<String>,
    map: Map,
    image: Vec<u8>,
    /// Figure que la souris est en train de tracer.
    drawing: Option<Figure>,
    night: Option<Night>,
    next: Option<Next>,
    /// Qualité de la photo dont on choisit le nom.
    is_print: bool,
    /// Photo en cours d'écriture.
    photo: String,
}

impl Program for Rondepi {
    fn start(path: &str) -> Self {
        window("Rondépi", 640, 462);
        let mut menu = Menu::new()
            .menu(tr("Fichier", "File"))
            .item(NEW, tr("Nouveau champ", "New Field"), "Ctrl+N")
            .item(OPEN, tr("Ouvrir...", "Open..."), "Ctrl+O")
            .item(SAVE, tr("Enregistrer", "Save"), "Ctrl+S")
            .item(SAVE_AS, tr("Enregistrer sous...", "Save As..."), "")
            .separator()
            .item(PHOTO, tr("Photo aérienne...", "Aerial Photo..."), "Ctrl+P")
            .item(PRINT, tr("Tirage de concours...", "Contest Print..."), "")
            .separator()
            .item(EXIT, tr("Quitter", "Exit"), "")
            .menu(tr("Champ", "Field"))
            .item(UNDO, tr("Annuler la dernière figure", "Undo Last Figure"), "Ctrl+Z")
            .item(NIGHT, tr("Passer la nuit", "Spend the Night"), "F9")
            .menu(tr("Modèles", "Samples"));
        for (rank, (french, english, _)) in samples().into_iter().enumerate() {
            menu = menu.item(SAMPLE + rank as u32, tr(french, english), "");
        }
        menu.menu("?").item(ABOUT, tr("À propos de Rondépi", "About Rondépi"), "").show();

        control(VIEW, Kind::Surface, (190, 11, SIZE as i32, SIZE as i32), "");
        control(30, Kind::Group, (10, 6, 170, 154), tr("Prochaine figure", "Next Figure"));
        control(TOOL, Kind::Radio, (20, 24, 150, 15), tr("Rond", "Circle"));
        control(TOOL + 1, Kind::Radio, (20, 42, 150, 15), tr("Couronne", "Ring"));
        control(TOOL + 2, Kind::Radio, (20, 60, 150, 15), tr("Allée", "Path"));
        control(WIDTH_LABEL, Kind::Label, (20, 82, 150, 13), "");
        control(WIDTH, Kind::Slider, (18, 96, 152, 22), "");
        control(31, Kind::Label, (20, 132, 70, 13), tr("Répétée :", "Repeated:"));
        control(COPIES, Kind::ComboBox, (90, 128, 80, 21), "");
        control(32, Kind::Group, (10, 166, 170, 88), tr("Photo", "Photo"));
        control(33, Kind::Label, (20, 187, 60, 13), tr("Culture :", "Crop:"));
        control(CROP, Kind::ComboBox, (80, 183, 90, 21), "");
        control(HOUR_LABEL, Kind::Label, (20, 210, 150, 13), "");
        control(HOUR, Kind::Slider, (18, 224, 152, 22), "");
        control(34, Kind::Label, (10, 262, 170, 13), tr("Figures du champ :", "Figures in the field:"));
        control(LIST, Kind::List, (10, 277, 170, 108), "");
        control(REMOVE, Kind::Button, (10, 391, 170, 23), tr("Retirer la figure", "Remove Figure"));
        control(NIGHT, Kind::Button, (10, 420, 170, 31), tr("Passer la nuit", "Spend the Night"));

        set_value(TOOL, 1);
        set_range(WIDTH, 2, 16);
        set_value(WIDTH, 6);
        set_items(COPIES, &COPY_COUNTS.map(|count| if count == 1 { tr("non", "no").to_string() } else { format!("{count} {}", tr("fois", "times")) }));
        set_items(CROP, &[tr("Blé", "Wheat"), tr("Colza", "Rapeseed"), tr("Orge", "Barley")].map(String::from));
        set_range(HOUR, 60, 210);

        let mut app = Rondepi {
            document: Document::empty(),
            saved: Document::empty(),
            path: None,
            map: Map::new(&[], SIZE),
            image: Vec::new(),
            drawing: None,
            night: None,
            next: None,
            is_print: false,
            photo: String::new(),
        };
        app.load(Document::empty(), None);
        app.show_width();
        if !path.is_empty() {
            app.path = Some(path.to_string());
            read_file(OPEN, path);
        }
        app.count_launch();
        app
    }

    fn event(&mut self, event: Event) {
        if self.night.is_some() {
            return self.night_event(event);
        }
        match event {
            Event::Mouse { surface: VIEW, action, x, y, right } => self.draw_with_mouse(action, x, y, right),
            Event::Change { id: HOUR, value } => {
                self.document.hour = value;
                self.refresh(false);
            }
            Event::Change { id: CROP, value } => {
                self.document.crop = value as usize;
                self.refresh(false);
            }
            Event::Change { id: WIDTH, .. } => self.show_width(),
            Event::Change { id: LIST, .. } => {
                enable(REMOVE, true);
                self.show_image();
            }
            Event::Click(REMOVE) => self.remove(value_of(LIST)),
            Event::Key { key: "Delete", .. } => self.remove(value_of(LIST)),
            Event::Command(UNDO) => self.remove(self.document.figures.len() as i32 - 1),
            Event::Click(NIGHT) | Event::Command(NIGHT) => self.ask_night(),
            Event::Command(NEW) => self.leave(Next::New),
            Event::Command(OPEN) => self.leave(Next::Open),
            Event::Command(EXIT) | Event::Close => self.leave(Next::Exit),
            Event::Command(SAVE) => self.save(),
            Event::Command(SAVE_AS) => self.save_as(),
            Event::Command(PHOTO) => self.take_photo(false),
            Event::Command(PRINT) => message(
                ASK_PRINT,
                Icon::Warning,
                Buttons::OkCancel,
                tr(
                    "Le tirage de concours calcule 400 rayons de soleil par point.\n\nPendant ce temps, Rondépi ne répondra plus. C'est normal : laissez-le finir.",
                    "The contest print computes 400 rays of sunlight per dot.\n\nMeanwhile, Rondépi will not respond. This is normal: let it finish.",
                ),
            ),
            Event::Answer { id: ASK_PRINT, answer: Answer::Ok } => self.take_photo(true),
            Event::Answer { id: ASK_LONG, answer: Answer::Yes } => self.start_night(),
            Event::Answer { id: ASK_SAVE, answer } => match answer {
                Answer::Yes => self.save(),
                Answer::No => self.go_on(),
                _ => self.next = None,
            },
            Event::Command(id) if id >= SAMPLE => self.leave(Next::Sample((id - SAMPLE) as usize)),
            Event::Command(ABOUT) => message(
                NOTICE,
                Icon::Info,
                Buttons::Ok,
                tr(
                    "Rondépi 2.1\nNadège Talvard, 2003-2005\n\nPartagiciel : 12 €, ou une photo de votre champ.",
                    "Rondépi 2.1\nNadège Talvard, 2003-2005\n\nShareware: 12 €, or a photo of your field.",
                ),
            ),
            Event::Chosen { id, path } => self.chosen(id, path),
            Event::Read { id: OPEN, data } => self.opened(data),
            Event::Written { id, result } => self.written(id, result),
            _ => {}
        }
    }
}

impl Rondepi {
    // --- Documents ---

    fn load(&mut self, document: Document, path: Option<String>) {
        set_value(CROP, document.crop as i32);
        set_value(HOUR, document.hour);
        self.saved = document.clone();
        self.document = document;
        self.path = path;
        self.refresh(true);
    }

    fn count_launch(&self) {
        let launches = setting("Lancements").and_then(|count| count.parse::<u32>().ok()).unwrap_or(0) + 1;
        set_setting("Lancements", &launches.to_string());
        if launches % 10 == 0 {
            message(
                NOTICE,
                Icon::Info,
                Buttons::Ok,
                &format!(
                    "{} {launches} {}",
                    tr("Vous avez lancé Rondépi", "You have started Rondépi"),
                    tr(
                        "fois.\n\nC'est un partagiciel : si vous vous en servez, il coûte 12 €. Rien n'est bloqué, je compte sur vous.\n\nNadège",
                        "times.\n\nIt is shareware: if you use it, it costs 12 €. Nothing is locked, I am counting on you.\n\nNadège",
                    ),
                ),
            );
        }
    }

    fn name(&self) -> &str {
        match &self.path {
            Some(path) => path.rsplit('\\').next().unwrap_or(path),
            None => tr("Sans titre", "Untitled"),
        }
    }

    /// Propose d'abord d'enregistrer un champ modifié.
    fn leave(&mut self, next: Next) {
        self.next = Some(next);
        if self.document == self.saved {
            return self.go_on();
        }
        let question = format!(
            "{} « {} » {}",
            tr("Le champ", "The field"),
            self.name(),
            tr("a été modifié.\n\nVoulez-vous l'enregistrer ?", "has changed.\n\nDo you want to save it?"),
        );
        message(ASK_SAVE, Icon::Warning, Buttons::YesNoCancel, &question);
    }

    fn go_on(&mut self) {
        match self.next.take() {
            Some(Next::New) => self.load(Document::empty(), None),
            Some(Next::Open) => choose_open(OPEN, &filter()),
            Some(Next::Sample(rank)) => {
                let [first, second, third] = samples();
                self.load([first, second, third][rank.min(2)].2.clone(), None);
            }
            Some(Next::Exit) => quit(),
            None => {}
        }
    }

    fn save(&mut self) {
        match &self.path {
            Some(path) => write_file(SAVE, path, self.document.write().as_bytes()),
            None => self.save_as(),
        }
    }

    fn save_as(&self) {
        let name = self.path.as_deref().unwrap_or(self.name());
        choose_save(SAVE, &format!("{}.rde", name.trim_end_matches(".rde")), &filter());
    }

    fn chosen(&mut self, id: u32, path: Option<&str>) {
        let Some(path) = path else {
            self.next = None;
            return;
        };
        match id {
            OPEN => {
                self.path = Some(path.to_string());
                read_file(OPEN, path);
            }
            SAVE => {
                self.path = Some(path.to_string());
                self.save();
            }
            _ => self.shoot(path),
        }
    }

    fn opened(&mut self, data: Result<&[u8], FileError>) {
        let document = data.ok().and_then(|bytes| Document::read(&String::from_utf8_lossy(bytes)));
        match document {
            Some(document) => {
                let path = self.path.take();
                self.load(document, path);
            }
            None => {
                let text = format!("{} : {}", self.name(), tr("ce fichier n'est pas un champ Rondépi, ou il est abîmé.", "this file is not a Rondépi field, or it is damaged."));
                self.path = None;
                self.show_title();
                message(NOTICE, Icon::Error, Buttons::Ok, &text);
            }
        }
    }

    fn written(&mut self, id: u32, result: Result<(), FileError>) {
        if let Err(error) = result {
            self.next = None;
            let reason = match error {
                FileError::DiskFull => tr("le disque est plein.", "the disk is full."),
                FileError::Denied => tr("l'accès au fichier est refusé.", "access to the file is denied."),
                _ => tr("le dossier n'existe plus.", "the folder no longer exists."),
            };
            return message(NOTICE, Icon::Error, Buttons::Ok, &format!("{} {reason}", tr("Impossible d'enregistrer :", "Cannot save:")));
        }
        if id == SAVE {
            self.saved = self.document.clone();
            self.show_title();
            self.go_on();
        } else {
            self.show_status();
            message(NOTICE, Icon::Info, Buttons::Ok, &format!("{}\n{}", tr("Photo enregistrée :", "Photo saved:"), self.photo));
        }
    }

    // --- Photos ---

    fn take_photo(&mut self, is_print: bool) {
        self.is_print = is_print;
        let name = self.name().trim_end_matches(".rde").to_string();
        choose_save(PHOTO, &format!("{PICTURES}{name}.bmp"), tr("Image bitmap (*.bmp)|bmp", "Bitmap image (*.bmp)|bmp"));
    }

    fn shoot(&mut self, path: &str) {
        let crop = &CROPS[self.document.crop];
        let sun = self.sun();
        let (rays, detail) = if self.is_print { (PRINT_RAYS, 3) } else { (2, 1) };
        // Une seule longue boucle : tant qu'elle tourne, le programme ne répond pas.
        let map = Map::new(&self.document.figures, PRINT_SIZE * detail);
        let mut shown = 0;
        let image = render::print(&map, crop, &sun, PRINT_SIZE, rays, |percent| {
            if percent >= shown {
                status(&format!("{} {percent} %", tr("Tirage en cours :", "Printing:")));
                shown = percent + 5;
            }
        });
        self.photo = path.to_string();
        write_file(PHOTO, path, &bmp::encode(&image, PRINT_SIZE));
    }

    // --- Le champ ---

    fn sun(&self) -> Sun {
        Sun::at(self.document.hour as f32 / 10.0)
    }

    /// Recalcule la vue ; `is_new` si les figures ont changé.
    fn refresh(&mut self, is_new: bool) {
        if is_new {
            self.map = Map::new(&self.document.figures, SIZE);
            let names: Vec<String> = self.document.figures.iter().map(describe).collect();
            set_items(LIST, &names);
            set_value(LIST, -1);
            enable(REMOVE, false);
            enable(NIGHT, !names.is_empty());
            for command in [UNDO, NIGHT] {
                menu_enable(command, !names.is_empty());
            }
            self.show_status();
        }
        let hour = self.document.hour;
        set_text(HOUR_LABEL, &format!("{} {}{}{:02}", tr("Prise à", "Taken at"), hour / 10, tr(" h ", ":"), hour % 10 * 6));
        self.image = render::preview(&self.map, &CROPS[self.document.crop], &self.sun());
        self.show_image();
        self.show_title();
    }

    fn show_title(&self) {
        let mark = if self.document == self.saved { "" } else { " *" };
        set_title(&format!("{}{mark} - Rondépi", self.name()));
    }

    fn show_width(&self) {
        set_text(WIDTH_LABEL, &format!("{} {} m", tr("Largeur :", "Width:"), value_of(WIDTH) as f32 / 2.0).replace('.', tr(",", ".")));
    }

    fn hours_of_work(&self) -> f32 {
        self.map.area() / PACE
    }

    fn show_status(&self) {
        let area = self.map.area();
        let minutes = (self.hours_of_work() * 60.0).round() as i32;
        status(&format!(
            "{} m² {} ({} %)\t{} {} h {:02}",
            thousands(area as u32),
            tr("couchés", "flattened"),
            (area * 100.0 / FIELD / FIELD).round(),
            tr("À deux avec une planche :", "Two people with a board:"),
            minutes / 60,
            minutes % 60,
        ));
    }

    fn show_image(&self) {
        let view = Surface(VIEW);
        view.pixels((0, 0), SIZE, &self.image);
        if let Some(figure) = self.document.figures.get(value_of(LIST) as usize) {
            outline(figure, 0x1c48d8);
        }
        if let Some(figure) = &self.drawing {
            outline(figure, 0xe02010);
        }
    }

    fn remove(&mut self, rank: i32) {
        if rank >= 0 && (rank as usize) < self.document.figures.len() {
            self.document.figures.remove(rank as usize);
            self.refresh(true);
        }
    }

    fn draw_with_mouse(&mut self, action: Mouse, x: i32, y: i32, right: bool) {
        let place = |point: i32| ((point.clamp(0, SIZE as i32) as f32 / SIZE as f32 - 0.5) * FIELD * 2.0).round() / 2.0;
        // Près du milieu, on vise le milieu : les ronds se centrent sans peine.
        let snap = |(x, y): (f32, f32)| if x.hypot(y) < 3.0 { (0.0, 0.0) } else { (x, y) };
        let here = (place(x), place(y));
        match action {
            Mouse::Down if right => {
                self.drawing = None;
                self.show_image();
            }
            Mouse::Down => {
                let shape = [Shape::Disc, Shape::Ring, Shape::Path].into_iter().enumerate().find(|(rank, _)| value_of(TOOL + *rank as u32) != 0);
                let copies = COPY_COUNTS[value_of(COPIES).clamp(0, 5) as usize];
                self.drawing = shape.map(|(_, shape)| Figure { shape, from: snap(here), to: here, width: value_of(WIDTH) as f32 / 2.0, copies });
            }
            Mouse::Move | Mouse::Up => {
                let Some(figure) = &mut self.drawing else { return };
                figure.to = here;
                if action == Mouse::Move {
                    return self.show_image();
                }
                let mut figure = *figure;
                self.drawing = None;
                // Répéter un rond posé au milieu ne changerait rien.
                if figure.shape != Shape::Path && figure.from == (0.0, 0.0) {
                    figure.copies = 1;
                }
                if figure.is_tiny() {
                    return self.show_image();
                }
                self.document.figures.push(figure);
                self.refresh(true);
            }
        }
    }

    // --- La nuit ---

    fn ask_night(&mut self) {
        if self.document.figures.is_empty() {
            return;
        }
        let hours = self.hours_of_work();
        if hours <= DARKNESS {
            return self.start_night();
        }
        let friends = (hours * 2.0 / DARKNESS).ceil() as u32;
        message(
            ASK_LONG,
            Icon::Question,
            Buttons::YesNo,
            &format!(
                "{} {friends} {}",
                tr("À deux, il fera jour avant la fin : il vous faut être", "With two people, the sun will be up before you finish: you need"),
                tr("dans le champ.\n\nY aller quand même avec des amis ?", "in the field.\n\nGo anyway with friends?"),
            ),
        );
    }

    fn start_night(&mut self) {
        let moon = Sun::at(13.5);
        let crop = &CROPS[self.document.crop];
        let empty = Map::new(&[], SIZE);
        self.night = Some(Night { frame: 0, before: render::preview(&empty, crop, &moon), after: render::preview(&self.map, crop, &moon) });
        for id in [REMOVE, NIGHT, LIST, CROP, HOUR] {
            enable(id, false);
        }
        set_timer(TICK, NIGHT_MS);
    }

    fn night_event(&mut self, event: Event) {
        match event {
            Event::Timer(TICK) => {
                let frame = self.night.as_ref().map_or(0, |night| night.frame) + 1;
                if frame > NIGHT_FRAMES {
                    return self.wake_up(true);
                }
                self.draw_night(frame as f32 / NIGHT_FRAMES as f32);
                if let Some(night) = &mut self.night {
                    night.frame = frame;
                }
            }
            // Un clic, ou Échap : on rentre se coucher.
            Event::Mouse { action: Mouse::Down, .. } | Event::Key { key: "Escape", .. } => self.wake_up(false),
            Event::Close => {
                self.wake_up(false);
                self.leave(Next::Exit);
            }
            _ => {}
        }
    }

    fn draw_night(&self, moment: f32) {
        let Some(night) = &self.night else { return };
        let copies = all_copies(&self.document.figures);
        let progress = (moment * copies.len() as f32).min(copies.len() as f32 - 0.001);
        let torches = copies[progress as usize].walkers(progress.fract()).map(|(x, y)| (to_view(x), to_view(y)));

        let mut frame = Vec::with_capacity(SIZE * SIZE * 4);
        for (index, moment_here) in self.map.moment.iter().enumerate() {
            let source = if *moment_here <= moment { &night.after } else { &night.before };
            let (x, y) = ((index % SIZE) as f32, (index / SIZE) as f32);
            let glow: f32 = torches.iter().map(|torch| (1.0 - (x - torch.0).hypot(y - torch.1) / 46.0).max(0.0).powi(2)).sum();
            let pixel = &source[index * 4..index * 4 + 3];
            let tint = [0.13 + 1.10 * glow, 0.17 + 0.95 * glow, 0.36 + 0.40 * glow];
            frame.extend([0, 1, 2].map(|channel| (pixel[channel] as f32 * tint[channel]).min(255.0) as u8));
            frame.push(255);
        }
        let view = Surface(VIEW);
        view.pixels((0, 0), SIZE, &frame);
        for (x, y) in torches {
            view.ellipse((x as i32 - 2, y as i32 - 2, 4, 4), 0xfff6d0, 0);
        }
        // De 23 h à 4 h du matin.
        let minutes = 23 * 60 + (moment * DARKNESS * 60.0) as i32;
        view.text((SIZE as i32 - 8, 8), 0xffffff, BOLD | RIGHT, &format!("{}{}{:02}", minutes / 60 % 24, tr(" h ", ":"), minutes % 60));
    }

    fn wake_up(&mut self, is_finished: bool) {
        set_timer(TICK, 0);
        self.night = None;
        for id in [NIGHT, LIST, CROP, HOUR] {
            enable(id, true);
        }
        if !is_finished {
            return self.refresh(true);
        }
        self.document.hour = 65;
        set_value(HOUR, 65);
        self.refresh(true);
        let reaction = [
            tr("Le fermier est passé à 6 h. Il a posé une boîte à l'entrée : 2 € la visite.", "The farmer came by at 6. He put a box at the gate: 2 € a visit."),
            tr("La gendarmerie a pris des mesures. Il leur manque un mètre.", "The police took measurements. They are one metre short."),
            tr("Le journal parle d'un cercle « parfait ». Vous savez, vous, où la corde a glissé.", "The paper calls it a \"perfect\" circle. You know where the rope slipped."),
            tr("Un monsieur de Belgique dit que ses piles se sont vidées au milieu du champ.", "A gentleman from Belgium says his batteries went flat in the middle of the field."),
        ][(random() * 3.999) as usize];
        message(NOTICE, Icon::Info, Buttons::Ok, reaction);
    }
}

fn filter() -> String {
    tr("Champs Rondépi (*.rde)|rde", "Rondépi fields (*.rde)|rde").to_string()
}

fn to_view(place: f32) -> f32 {
    (place / FIELD + 0.5) * SIZE as f32
}

fn describe(figure: &Figure) -> String {
    let size = figure.radius().round();
    let name = match figure.shape {
        Shape::Disc => format!("{} {} m", tr("Rond de", "Circle,"), size * 2.0),
        Shape::Ring => format!("{} {} m", tr("Couronne de", "Ring,"), size * 2.0),
        Shape::Path => format!("{} {size} m", tr("Allée de", "Path,")),
    };
    if figure.copies > 1 {
        format!("{name} × {}", figure.copies)
    } else {
        name
    }
}

/// Contour d'une figure et de ses copies.
fn outline(figure: &Figure, color: Color) {
    let view = Surface(VIEW);
    for copy in all_copies(&[*figure]) {
        let (x, y) = (to_view(copy.from.0), to_view(copy.from.1));
        if copy.shape == Shape::Path {
            view.line((x as i32, y as i32), (to_view(copy.to.0) as i32, to_view(copy.to.1) as i32), color, 2);
            continue;
        }
        let circle = |radius: f32| {
            let pixels = radius / FIELD * SIZE as f32;
            view.ellipse(((x - pixels) as i32, (y - pixels) as i32, (pixels * 2.0) as i32, (pixels * 2.0) as i32), color, 2);
        };
        circle(copy.radius());
        if copy.shape == Shape::Ring && copy.radius() > copy.width {
            circle(copy.radius() - copy.width);
        }
    }
}

xp::program!(Rondepi);
