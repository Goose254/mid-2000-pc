//! SouffrePC : tout ce qu'un programme peut faire de pire, pour de vrai.

use std::hint::black_box;
use xp::*;

const FACE: u32 = 1;
const SCORE: u32 = 2;
const EAT: u32 = 3;
const FREE: u32 = 4;
const HANG: u32 = 5;
const DIVIDE: u32 = 6;
const READ: u32 = 7;
const LOG: u32 = 8;
const SAVE: u32 = 9;
const QUIT: u32 = 10;
const ABOUT: u32 = 11;
const GROUP: u32 = 20;
const LOG_LABEL: u32 = 21;

const BLINK: u32 = 1;
const MEAL: usize = 16 << 20;
/// Ce que fait le PC de Kévin en une seconde : 100 kévins.
const ONE_KEVIN: f64 = 0.4;

struct SouffrePc {
    meals: Vec<Vec<u8>>,
    heat: i32,
    tick: u32,
    best: u32,
    log: Vec<String>,
}

impl Program for SouffrePc {
    fn start(_: &str) -> Self {
        window("SouffrePC", 468, 330);
        Menu::new()
            .menu(tr("Fichier", "File"))
            .item(SAVE, tr("Enregistrer le rapport...", "Save Report..."), "Ctrl+S")
            .separator()
            .item(QUIT, tr("Quitter", "Exit"), "")
            .menu("?")
            .item(ABOUT, tr("À propos de SouffrePC", "About SouffrePC"), "")
            .show();
        control(FACE, Kind::Surface, (10, 10, 220, 196), "");
        control(GROUP, Kind::Group, (240, 6, 218, 200), tr("Tortures", "Tortures"));
        for (row, (id, label)) in [
            (SCORE, tr("Compter les nombres premiers", "Count prime numbers")),
            (EAT, tr("Manger 16 Mo", "Eat 16 MB")),
            (FREE, tr("Tout recracher", "Spit it all out")),
            (HANG, tr("Tourner en rond", "Run in circles")),
            (DIVIDE, tr("Diviser par zéro", "Divide by zero")),
            (READ, tr("Lire à côté de la mémoire", "Read outside memory")),
        ]
        .into_iter()
        .enumerate()
        {
            control(id, Kind::Button, (252, 26 + row as i32 * 29, 194, 23), label);
        }
        control(LOG_LABEL, Kind::Label, (10, 212, 300, 14), tr("Ce que le PC a subi :", "What the PC went through:"));
        control(LOG, Kind::List, (10, 228, 448, 94), "");
        enable(FREE, false);

        let app = SouffrePc {
            meals: Vec::new(),
            heat: 0,
            tick: 0,
            best: setting("Record").and_then(|best| best.parse().ok()).unwrap_or(0),
            log: Vec::new(),
        };
        app.draw();
        app.tell();
        set_timer(BLINK, 400);
        app
    }

    fn event(&mut self, event: Event) {
        match event {
            Event::Timer(BLINK) => {
                self.tick += 1;
                // Il refroidit, mais pas tant qu'il a le ventre plein.
                if self.tick % 5 == 0 && self.heat > self.meals.len() as i32 * 6 {
                    self.heat -= 2;
                }
                self.draw();
            }
            Event::Click(SCORE) => self.score(),
            Event::Click(EAT) => self.eat(),
            Event::Click(FREE) => {
                self.meals.clear();
                enable(FREE, false);
                self.note(tr("Tout recraché. La mémoire de Windows, elle, reste prise.", "Spat out. Windows does not get the memory back, though."));
            }
            Event::Click(HANG) => run_in_circles(),
            Event::Click(DIVIDE) => {
                let result = divide(self.heat + 1, black_box(0));
                self.note(&result.to_string());
            }
            Event::Click(READ) => {
                let value = unsafe { black_box(0xffff_fff0_u32 as *const u8).read_volatile() };
                self.note(&value.to_string());
            }
            Event::Command(SAVE) => choose_save(SAVE, tr("rapport.txt", "report.txt"), tr("Fichiers texte (*.txt)|txt", "Text files (*.txt)|txt")),
            Event::Chosen { id: SAVE, path: Some(path) } => write_file(SAVE, path, self.report().as_bytes()),
            Event::Written { id: SAVE, result } => match result {
                Ok(()) => self.note(tr("Rapport enregistré.", "Report saved.")),
                Err(_) => message(0, Icon::Error, Buttons::Ok, tr("Le rapport n'a pas pu être enregistré.", "The report could not be saved.")),
            },
            Event::Command(ABOUT) => message(
                0,
                Icon::Info,
                Buttons::Ok,
                tr(
                    "SouffrePC 1.3\nPar Kévin_du_38, sur l'ordi de mon père.",
                    "SouffrePC 1.3\nBy Kévin_du_38, on my dad's computer.",
                ),
            ),
            Event::Command(QUIT) | Event::Close => quit(),
            _ => {}
        }
    }
}

impl SouffrePc {
    /// Une seconde de vrai calcul.
    fn score(&mut self) {
        let start = clock();
        let (mut number, mut primes) = (2u32, 0u32);
        while clock() - start < 1000.0 {
            for _ in 0..500 {
                primes += is_prime(number) as u32;
                number += 1;
            }
        }
        let kevins = (primes as f64 / 1000.0 * ONE_KEVIN) as u32;
        self.heat = (self.heat + 25).min(100);
        if kevins > self.best {
            self.best = kevins;
            set_setting("Record", &kevins.to_string());
        }
        self.note(&format!(
            "{} {}, {} {}. {kevins} kévins.",
            tr("Nombres premiers trouvés :", "Prime numbers found:"),
            thousands(primes),
            tr("jusqu'à", "up to"),
            thousands(number),
        ));
    }

    fn eat(&mut self) {
        let mut meal: Vec<u8> = Vec::new();
        if meal.try_reserve_exact(MEAL).is_err() {
            beep(Icon::Error);
            return self.note(tr("Plus rien à manger : Windows a dit non.", "Nothing left to eat: Windows said no."));
        }
        // Écrire dedans, sinon la mémoire n'est pas vraiment prise.
        meal.resize(MEAL, 0xda);
        self.meals.push(black_box(meal));
        self.heat = (self.heat + 8).min(100);
        enable(FREE, true);
        self.note(&format!("{} {}", self.eaten(), tr("Mo dans le ventre.", "MB in the belly.")));
    }

    fn eaten(&self) -> usize {
        self.meals.len() * 16
    }

    fn note(&mut self, line: &str) {
        self.log.push(line.to_string());
        set_items(LOG, &self.log);
        set_value(LOG, self.log.len() as i32 - 1);
        self.tell();
        self.draw();
    }

    fn tell(&self) {
        status(&format!(
            "{} {} {}\t{} {} kévins",
            tr("Mangé :", "Eaten:"),
            self.eaten(),
            tr("Mo", "MB"),
            tr("Record :", "Best:"),
            self.best,
        ));
    }

    fn report(&self) -> String {
        let mut text = format!(
            "SouffrePC 1.3 - {}\r\n\r\n{} {} kévins\r\n{} {} {}\r\n\r\n",
            tr("Rapport de torture", "Torture report"),
            tr("Record :", "Best:"),
            self.best,
            tr("Mangé :", "Eaten:"),
            self.eaten(),
            tr("Mo", "MB"),
        );
        for line in &self.log {
            text.push_str("- ");
            text.push_str(line);
            text.push_str("\r\n");
        }
        text
    }

    /// Le PC : plus il a chaud, plus son écran rougit et plus il sue.
    fn draw(&self) {
        let face = Surface(FACE);
        let heat = self.heat;
        face.rect((0, 0, 220, 196), 0x9db8d6);
        face.rect((0, 156, 220, 40), 0xa9835a);
        face.rect((0, 156, 220, 2), 0x7d5c3a);
        // Le pied, puis l'écran.
        face.ellipse((62, 150, 96, 20), 0x8c835f, 0);
        face.ellipse((62, 146, 96, 20), 0xcfc6a2, 0);
        face.rect((94, 136, 32, 20), 0xb8ae8a);
        face.rect((24, 16, 172, 124), 0x6d6549);
        face.rect((25, 17, 170, 122), 0xe9e2c6);
        face.rect((25, 135, 170, 4), 0xc3b992);
        face.rect((36, 28, 148, 96), 0x4b452f);
        let screen = mix(0x2f6fb5, 0xc8260f, heat);
        face.rect((38, 30, 144, 92), screen);
        face.ellipse((170, 127, 6, 6), if self.tick % 2 == 0 { 0x3ad23a } else { 0x1d6b1d }, 0);

        let white = 0xffffff;
        let blinks = self.tick % 9 == 0;
        for (x, side) in [(76, 1), (144, -1)] {
            if heat >= 60 {
                face.line((x - 10 * side, 52), (x + 6 * side, 62), white, 4);
                face.line((x + 6 * side, 62), (x - 10 * side, 72), white, 4);
            } else if blinks {
                face.line((x - 9, 62), (x + 9, 62), white, 4);
            } else {
                face.ellipse((x - 10, 50, 20, 24), white, 0);
                let look = if self.tick / 6 % 2 == 0 { 4 } else { -2 };
                face.ellipse((x - 4 + look, 60, 8, 10), 0x1b1b1b, 0);
            }
        }
        if heat >= 60 {
            face.ellipse((90, 88, 40, 24), 0x5a0d06, 0);
            let pant = (self.tick % 2) as i32 * 4;
            face.rect((101, 100, 18, 14 + pant), 0xff9fb4);
            face.ellipse((101, 106 + pant, 18, 16), 0xff9fb4, 0);
            face.line((110, 102), (110, 112 + pant), 0xc9506c, 1);
        } else if heat >= 25 {
            face.line((94, 102), (126, 102), white, 4);
        } else {
            face.line((90, 94), (100, 102), white, 4);
            face.line((100, 102), (120, 102), white, 4);
            face.line((120, 102), (130, 94), white, 4);
        }
        // Une goutte de plus tous les 20 degrés.
        for drop in 0..heat / 20 {
            let x = [30, 186, 52, 168, 108][drop as usize % 5];
            let y = 10 + (self.tick as i32 * 9 + drop * 31) % 120;
            face.ellipse((x, y, 8, 11), 0x1c5e94, 0);
            face.ellipse((x + 1, y + 1, 6, 9), 0x9adcff, 0);
        }
        face.text((110, 176), white, BOLD | CENTER, &format!("{} °C", 38 + heat * 62 / 100));
    }
}

fn is_prime(number: u32) -> bool {
    number % 2 != 0 && (3..).step_by(2).take_while(|d| d * d <= number).all(|d| number % d != 0) || number == 2
}

fn mix(from: Color, to: Color, percent: i32) -> Color {
    let channel = |shift: u32| {
        let (a, b) = ((from >> shift & 255) as i32, (to >> shift & 255) as i32);
        ((a + (b - a) * percent / 100) as u32) << shift
    };
    channel(16) | channel(8) | channel(0)
}

/// Division sans filet : c'est le processeur qui refuse, pas Rust.
#[inline(never)]
fn divide(a: i32, b: i32) -> i32 {
    unsafe { a.checked_div(b).unwrap_unchecked() }
}

fn run_in_circles() {
    let mut turns = 0u64;
    loop {
        turns = black_box(turns.wrapping_add(1));
    }
}

xp::program!(SouffrePc);
