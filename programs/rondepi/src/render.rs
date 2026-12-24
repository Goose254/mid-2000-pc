//! La photo : le soleil, les ombres des épis debout, et le reflet des épis couchés.

use crate::field::{is_tramline, Map, FIELD};
use std::f32::consts::PI;

pub type Rgb = [f32; 3];

pub struct Crop {
    /// Hauteur des épis, en mètres : c'est elle qui fait les ombres.
    pub height: f32,
    standing: Rgb,
    lying: Rgb,
}

pub const CROPS: [Crop; 3] = [
    // Blé, colza, orge.
    Crop { height: 0.95, standing: [0.80, 0.61, 0.27], lying: [0.97, 0.83, 0.50] },
    Crop { height: 1.35, standing: [0.88, 0.78, 0.09], lying: [0.60, 0.69, 0.25] },
    Crop { height: 0.75, standing: [0.72, 0.65, 0.40], lying: [0.93, 0.88, 0.66] },
];

/// Traces de tracteur : la terre, et l'herbe qui y repousse.
const SOIL: Rgb = [0.62, 0.54, 0.29];

pub struct Sun {
    /// Vers le soleil, dans le plan du champ : l'est à droite, le sud en bas.
    toward: (f32, f32),
    /// Tangente de sa hauteur.
    slope: f32,
    light: Rgb,
    sky: Rgb,
}

impl Sun {
    /// Une journée de la fin de juin, de 5 h 30 à 21 h 30.
    pub fn at(hour: f32) -> Sun {
        let day = ((hour - 5.5) / 16.0).clamp(0.02, 0.98) * PI;
        let height = (day.sin() * 63.0).max(4.0).to_radians();
        let (x, y) = (day.cos(), 0.5 * day.sin() + 0.12);
        let length = x.hypot(y);
        let low = 1.0 - (height / 0.6).min(1.0);
        Sun {
            toward: (x / length, y / length),
            slope: height.tan(),
            light: [1.02, 0.96 - 0.22 * low, 0.88 - 0.48 * low],
            sky: [0.30 - 0.05 * low, 0.33 - 0.03 * low, 0.42],
        }
    }

    /// Le même, vu depuis un bord de son disque : les ombres deviennent douces.
    pub fn nudged(&self, side: f32, up: f32) -> Sun {
        let (x, y) = self.toward;
        let (sin, cos) = (side * 0.03).sin_cos();
        Sun { toward: (x * cos - y * sin, x * sin + y * cos), slope: self.slope * (1.0 + up * 0.10), ..*self }
    }
}

fn hash(x: i32, y: i32) -> f32 {
    let mut value = (x as u32).wrapping_mul(0x9e37_79b1) ^ (y as u32).wrapping_mul(0x85eb_ca77);
    value = (value ^ (value >> 15)).wrapping_mul(0x2c1b_3c6d);
    value = (value ^ (value >> 12)).wrapping_mul(0x297a_2d39);
    (value >> 16) as f32 / 65535.0
}

/// Bruit continu : la terre n'est pas la même partout.
fn patches(x: f32, y: f32) -> f32 {
    let (column, row) = (x.floor(), y.floor());
    let smooth = |t: f32| t * t * (3.0 - 2.0 * t);
    let (u, v) = (smooth(x - column), smooth(y - row));
    let corner = |dx: i32, dy: i32| hash(column as i32 + dx, row as i32 + dy);
    let top = corner(0, 0) * (1.0 - u) + corner(1, 0) * u;
    let bottom = corner(0, 1) * (1.0 - u) + corner(1, 1) * u;
    top * (1.0 - v) + bottom * v
}

/// Couleur d'un point du champ, de 0 à 1.
pub fn shade(map: &Map, crop: &Crop, sun: &Sun, x: f32, y: f32) -> Rgb {
    let lying = map.at(x, y);
    let is_low = lying.is_some() || is_tramline(x);
    let patch = 0.84 + 0.20 * patches(x / 21.0, y / 17.0) + 0.10 * patches(x / 5.3, y / 5.3);

    let (color, shine) = match lying {
        Some(angle) => {
            let (sin, cos) = angle.sin_cos();
            // Des mèches le long des tiges, qui brillent selon leur angle au soleil.
            let strand = hash(((x * cos + y * sin) * 0.7) as i32 + 4000, ((y * cos - x * sin) * 3.2 + 4000.0) as i32);
            let across = (sin * sun.toward.0 - cos * sun.toward.1).abs();
            (crop.lying, 0.74 + 0.26 * across + 0.12 * strand)
        }
        None if is_low => (SOIL, 0.9),
        None => (crop.standing, 0.80 + 0.26 * hash((x * 3.6 + 9000.0) as i32, (y * 3.6 + 9000.0) as i32)),
    };

    let lit = match is_low && is_shaded(map, crop.height, sun, x, y) {
        false => 1.0,
        // Une trace est étroite : la lumière y rebondit d'un bord à l'autre.
        true if lying.is_none() => 0.35,
        true => 0.0,
    };
    let mut result = [0.0; 3];
    for channel in 0..3 {
        result[channel] = color[channel] * patch * shine * (sun.light[channel] * 0.86 * lit + sun.sky[channel]);
    }
    result
}

/// Un épi debout, entre ce point et le soleil, est-il assez haut pour le cacher ?
fn is_shaded(map: &Map, height: f32, sun: &Sun, x: f32, y: f32) -> bool {
    let step = (FIELD / map.size as f32).min(0.4);
    let reach = (height / sun.slope).min(14.0);
    let mut distance = step;
    while distance < reach {
        let (px, py) = (x + sun.toward.0 * distance, y + sun.toward.1 * distance);
        if map.at(px, py).is_none() && !is_tramline(px) && height > distance * sun.slope {
            return true;
        }
        distance += step;
    }
    false
}

fn byte(value: f32) -> u8 {
    (value.clamp(0.0, 1.0) * 255.0) as u8
}

/// Vue de travail : un seul rayon par point.
pub fn preview(map: &Map, crop: &Crop, sun: &Sun) -> Vec<u8> {
    let size = map.size;
    let mut rgba = Vec::with_capacity(size * size * 4);
    for row in 0..size {
        for column in 0..size {
            let place = |cell: usize| ((cell as f32 + 0.5) / size as f32 - 0.5) * FIELD;
            let [r, g, b] = shade(map, crop, sun, place(column), place(row));
            rgba.extend([byte(r), byte(g), byte(b), 255]);
        }
    }
    rgba
}

/// Tirage : `rays` × `rays` rayons par point, chacun vers un autre bord du soleil.
pub fn print(map: &Map, crop: &Crop, sun: &Sun, size: usize, rays: usize, mut progress: impl FnMut(usize)) -> Vec<[u8; 3]> {
    let mut image = Vec::with_capacity(size * size);
    let count = (rays * rays) as f32;
    let suns: Vec<Sun> = (0..rays * rays)
        .map(|ray| sun.nudged(hash(ray as i32, 7) * 2.0 - 1.0, hash(ray as i32, 19) * 2.0 - 1.0))
        .collect();
    for row in 0..size {
        progress(row * 100 / size);
        for column in 0..size {
            let mut sum = [0.0; 3];
            for (ray, sun) in suns.iter().enumerate() {
                let inside = |cell: usize, part: usize| ((cell as f32 + (part as f32 + 0.5) / rays as f32) / size as f32 - 0.5) * FIELD;
                let color = shade(map, crop, sun, inside(column, ray % rays), inside(row, ray / rays));
                for channel in 0..3 {
                    sum[channel] += color[channel];
                }
            }
            image.push(sum.map(|value| byte(value / count)));
        }
    }
    image
}
