//! Fichier `.rde` : du texte, une figure par ligne.

use crate::field::{Figure, Shape};

#[derive(Clone, PartialEq)]
pub struct Document {
    pub crop: usize,
    /// Dixièmes d'heure.
    pub hour: i32,
    pub figures: Vec<Figure>,
}

const HEADER: &str = "RONDEPI 1";
const CROPS: [&str; 3] = ["ble", "colza", "orge"];
const SHAPES: [(&str, Shape); 3] = [("rond", Shape::Disc), ("couronne", Shape::Ring), ("allee", Shape::Path)];

impl Document {
    pub fn empty() -> Document {
        Document { crop: 0, hour: 185, figures: Vec::new() }
    }

    pub fn write(&self) -> String {
        let mut text = format!("{HEADER}\r\nculture {}\r\nheure {}\r\n", CROPS[self.crop], self.hour);
        for Figure { shape, from, to, width, copies } in &self.figures {
            let name = SHAPES.iter().find(|(_, other)| other == shape).unwrap().0;
            text.push_str(&format!("{name} {:.1} {:.1} {:.1} {:.1} {width:.1} {copies}\r\n", from.0, from.1, to.0, to.1));
        }
        text
    }

    /// `None` si le fichier n'est pas un champ.
    pub fn read(text: &str) -> Option<Document> {
        let mut lines = text.lines();
        if lines.next()?.trim() != HEADER {
            return None;
        }
        let mut document = Document::empty();
        for line in lines.map(str::trim).filter(|line| !line.is_empty()) {
            let (name, rest) = line.split_once(' ')?;
            match name {
                "culture" => document.crop = CROPS.iter().position(|crop| *crop == rest)?,
                "heure" => document.hour = rest.parse::<i32>().ok()?.clamp(60, 210),
                _ => {
                    let shape = SHAPES.iter().find(|(other, _)| *other == name)?.1;
                    let numbers = rest.split(' ').map(|number| number.parse::<f32>().ok().filter(|value| value.is_finite())).collect::<Option<Vec<_>>>()?;
                    let [x1, y1, x2, y2, width, copies] = numbers[..] else { return None };
                    let figure = Figure { shape, from: (x1, y1), to: (x2, y2), width: width.clamp(0.5, 40.0), copies: (copies as u32).clamp(1, 12) };
                    if !figure.is_tiny() && figure.radius() < 400.0 {
                        document.figures.push(figure);
                    }
                }
            }
        }
        Some(document)
    }
}

/// Champs fournis avec le programme.
pub fn samples() -> [(&'static str, &'static str, Document); 3] {
    let figure = |shape, from, to, width, copies| Figure { shape, from, to, width, copies };
    use Shape::*;
    [
        (
            "La roue",
            "The wheel",
            Document {
                crop: 0,
                hour: 185,
                figures: vec![
                    figure(Ring, (0.0, 0.0), (52.0, 0.0), 5.0, 1),
                    figure(Path, (14.0, 0.0), (50.0, 0.0), 3.0, 8),
                    figure(Disc, (0.0, 0.0), (15.0, 0.0), 3.0, 1),
                    figure(Disc, (62.0, 25.7), (68.0, 25.7), 3.0, 8),
                ],
            },
        ),
        (
            "Les six lunes",
            "Six moons",
            Document {
                crop: 1,
                hour: 95,
                figures: vec![
                    figure(Ring, (31.0, 0.0), (56.0, 0.0), 2.5, 6),
                    figure(Disc, (0.0, 0.0), (7.0, 0.0), 3.0, 1),
                    figure(Disc, (62.0, 0.0), (71.0, 0.0), 3.0, 6),
                ],
            },
        ),
        (
            "Le moulin",
            "The windmill",
            Document {
                crop: 2,
                hour: 80,
                figures: vec![
                    figure(Disc, (0.0, 0.0), (11.0, 0.0), 3.0, 1),
                    figure(Path, (8.0, 0.0), (58.0, 22.0), 6.0, 5),
                    figure(Path, (58.0, 22.0), (64.0, -14.0), 6.0, 5),
                    figure(Ring, (0.0, 0.0), (74.0, 0.0), 2.0, 1),
                ],
            },
        ),
    ]
}
