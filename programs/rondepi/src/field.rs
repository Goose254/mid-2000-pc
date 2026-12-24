//! Le champ : ses figures, et le sens dans lequel les épis sont couchés.

use std::f32::consts::{PI, TAU};

/// Côté du champ, en mètres ; l'origine est au centre.
pub const FIELD: f32 = 160.0;
/// Passages de tracteur : on y marche sans laisser de trace.
const TRAMLINES: f32 = 24.0;
const WHEEL: f32 = 0.55;

#[derive(Clone, Copy, PartialEq)]
pub enum Shape {
    Disc,
    Ring,
    Path,
}

#[derive(Clone, Copy, PartialEq)]
pub struct Figure {
    pub shape: Shape,
    /// Centre du rond, ou départ de l'allée.
    pub from: (f32, f32),
    /// Bord du rond, ou bout de l'allée.
    pub to: (f32, f32),
    /// Largeur d'une couronne ou d'une allée.
    pub width: f32,
    /// Répétitions autour du centre du champ.
    pub copies: u32,
}

/// Un point couché : l'angle des épis, et quand on y passe (de 0 à 1).
#[derive(Clone, Copy)]
pub struct Lay {
    pub angle: f32,
    pub moment: f32,
}

fn turn((x, y): (f32, f32), angle: f32) -> (f32, f32) {
    let (sin, cos) = angle.sin_cos();
    (x * cos - y * sin, x * sin + y * cos)
}

impl Figure {
    pub fn radius(&self) -> f32 {
        (self.to.0 - self.from.0).hypot(self.to.1 - self.from.1)
    }

    /// Trop petit pour être voulu : un simple clic.
    pub fn is_tiny(&self) -> bool {
        self.radius() < 1.5
    }

    /// La même, tournée autour du centre du champ.
    pub fn copy(&self, index: u32) -> Figure {
        let angle = TAU * index as f32 / self.copies as f32;
        Figure { from: turn(self.from, angle), to: turn(self.to, angle), ..*self }
    }

    fn lay_at(&self, x: f32, y: f32) -> Option<Lay> {
        let (dx, dy) = (x - self.from.0, y - self.from.1);
        let radius = self.radius();
        if self.shape == Shape::Path {
            let (ax, ay) = ((self.to.0 - self.from.0) / radius, (self.to.1 - self.from.1) / radius);
            let along = (dx * ax + dy * ay).clamp(0.0, radius);
            let away = (dx - ax * along).hypot(dy - ay * along);
            return (away <= self.width / 2.0).then(|| Lay { angle: ay.atan2(ax), moment: along / radius });
        }
        let distance = dx.hypot(dy);
        let inner = if self.shape == Shape::Ring { (radius - self.width).max(0.0) } else { 0.0 };
        if distance > radius || distance < inner {
            return None;
        }
        let around = dy.atan2(dx);
        let turned = around.rem_euclid(TAU) / TAU;
        // On couche un rond en spirale depuis son milieu, une couronne d'un seul tour.
        let moment = match self.shape {
            Shape::Ring => turned,
            _ => ((distance / 3.0).floor() + turned) * 3.0 / (radius + 3.0),
        };
        Some(Lay { angle: around + PI / 2.0 - 0.25, moment: moment.min(1.0) })
    }

    /// Demi-côtés du carré qui contient la figure.
    fn bounds(&self) -> (f32, f32, f32, f32) {
        let reach = self.width.max(1.0);
        if self.shape == Shape::Path {
            return (
                self.from.0.min(self.to.0) - reach,
                self.from.1.min(self.to.1) - reach,
                self.from.0.max(self.to.0) + reach,
                self.from.1.max(self.to.1) + reach,
            );
        }
        let radius = self.radius() + 0.5;
        (self.from.0 - radius, self.from.1 - radius, self.from.0 + radius, self.from.1 + radius)
    }

    /// Où sont les deux porteurs de torche à ce moment de la figure.
    pub fn walkers(&self, moment: f32) -> [(f32, f32); 2] {
        let radius = self.radius();
        let on_circle = |distance: f32, angle: f32| (self.from.0 + distance * angle.cos(), self.from.1 + distance * angle.sin());
        match self.shape {
            Shape::Path => [moment, (moment - 0.12).max(0.0)].map(|at| {
                (self.from.0 + (self.to.0 - self.from.0) * at, self.from.1 + (self.to.1 - self.from.1) * at)
            }),
            Shape::Ring => [0.0, 0.05].map(|late| on_circle(radius - self.width / 2.0, (moment - late).max(0.0) * TAU)),
            Shape::Disc => {
                let lap = moment * (radius + 3.0) / 3.0;
                [on_circle((lap.floor() * 3.0 + 1.5).min(radius), lap.fract() * TAU), self.from]
            }
        }
    }
}

/// Le champ vu d'en haut, en petites cases carrées.
pub struct Map {
    pub size: usize,
    /// Angle des épis ; `NAN` là où ils sont debout.
    angle: Vec<f32>,
    /// Moment de la nuit où l'on passe, de 0 à 1 ; 2 là où l'on ne passe pas.
    pub moment: Vec<f32>,
}

pub fn is_tramline(x: f32) -> bool {
    let place = (x + TRAMLINES / 2.0).rem_euclid(TRAMLINES);
    (place - 1.0).abs() < WHEEL / 2.0 || (place - 3.0).abs() < WHEEL / 2.0
}

impl Map {
    pub fn new(figures: &[Figure], size: usize) -> Map {
        let mut map = Map { size, angle: vec![f32::NAN; size * size], moment: vec![2.0; size * size] };
        let copies: Vec<Figure> = all_copies(figures);
        let total = copies.len() as f32;
        for (rank, figure) in copies.iter().enumerate() {
            map.press(figure, rank as f32 / total, 1.0 / total);
        }
        map
    }

    fn press(&mut self, figure: &Figure, start: f32, share: f32) {
        let (left, top, right, bottom) = figure.bounds();
        let cell = |place: f32| (((place / FIELD + 0.5) * self.size as f32) as isize).clamp(0, self.size as isize) as usize;
        let (left, right, top, bottom) = (cell(left), cell(right) + 1, cell(top), cell(bottom) + 1);
        for row in top..bottom.min(self.size) {
            for column in left..right.min(self.size) {
                let index = row * self.size + column;
                if let Some(lay) = figure.lay_at(self.place(column), self.place(row)) {
                    self.angle[index] = lay.angle;
                    self.moment[index] = self.moment[index].min(start + lay.moment * share);
                }
            }
        }
    }

    fn place(&self, cell: usize) -> f32 {
        ((cell as f32 + 0.5) / self.size as f32 - 0.5) * FIELD
    }

    /// Angle des épis couchés à cet endroit ; `None` s'ils sont debout, ou hors du champ.
    pub fn at(&self, x: f32, y: f32) -> Option<f32> {
        let cell = |place: f32| (place / FIELD + 0.5) * self.size as f32;
        let (column, row) = (cell(x), cell(y));
        if column < 0.0 || row < 0.0 || column >= self.size as f32 || row >= self.size as f32 {
            return None;
        }
        let angle = self.angle[row as usize * self.size + column as usize];
        (!angle.is_nan()).then_some(angle)
    }

    /// Mètres carrés couchés.
    pub fn area(&self) -> f32 {
        let cell = FIELD / self.size as f32;
        self.angle.iter().filter(|angle| !angle.is_nan()).count() as f32 * cell * cell
    }
}

pub fn all_copies(figures: &[Figure]) -> Vec<Figure> {
    figures.iter().flat_map(|figure| (0..figure.copies).map(|index| figure.copy(index))).collect()
}
