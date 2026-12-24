//! Image BMP en 256 couleurs : la palette est choisie dans l'image (coupe médiane).

struct Bin {
    color: [u8; 3],
    count: u32,
}

/// Couleurs regroupées sur cinq bits par canal.
fn bin_of([r, g, b]: [u8; 3]) -> usize {
    (r as usize >> 3) << 10 | (g as usize >> 3) << 5 | b as usize >> 3
}

fn widest(bins: &[Bin]) -> (usize, u8) {
    (0..3)
        .map(|channel| {
            let values = bins.iter().map(|bin| bin.color[channel]);
            (channel, values.clone().max().unwrap_or(0) - values.min().unwrap_or(0))
        })
        .max_by_key(|&(_, range)| range)
        .unwrap_or((0, 0))
}

fn average(bins: &[Bin]) -> [u8; 3] {
    let total: u32 = bins.iter().map(|bin| bin.count).sum::<u32>().max(1);
    [0, 1, 2].map(|channel| (bins.iter().map(|bin| bin.color[channel] as u64 * bin.count as u64).sum::<u64>() / total as u64) as u8)
}

/// Palette, et la couleur de chaque groupe.
fn palette(pixels: &[[u8; 3]]) -> (Vec<[u8; 3]>, Vec<u8>) {
    let mut sums = vec![([0u64; 3], 0u32); 1 << 15];
    for &pixel in pixels {
        let (sum, count) = &mut sums[bin_of(pixel)];
        for channel in 0..3 {
            sum[channel] += pixel[channel] as u64;
        }
        *count += 1;
    }
    let bins = sums
        .iter()
        .filter(|(_, count)| *count > 0)
        .map(|(sum, count)| Bin { color: sum.map(|value| (value / *count as u64) as u8), count: *count })
        .collect::<Vec<_>>();

    let mut boxes = vec![bins];
    while boxes.len() < 256 {
        // On coupe le groupe le plus peuplé et le plus étendu, à sa médiane.
        let weight = |bins: &Vec<Bin>| widest(bins).1 as u64 * bins.iter().map(|bin| bin.count as u64).sum::<u64>();
        let Some((index, _)) = boxes.iter().enumerate().filter(|(_, bins)| bins.len() > 1).max_by_key(|(_, bins)| weight(bins)) else { break };
        let mut bins = boxes.swap_remove(index);
        let (channel, _) = widest(&bins);
        bins.sort_by_key(|bin| bin.color[channel]);
        let half = bins.iter().map(|bin| bin.count).sum::<u32>() / 2;
        let mut seen = 0;
        let cut = bins.iter().position(|bin| {
            seen += bin.count;
            seen > half
        });
        let rest = bins.split_off(cut.unwrap_or(0).clamp(1, bins.len() - 1));
        boxes.push(bins);
        boxes.push(rest);
    }

    let mut index = vec![0u8; 1 << 15];
    for (rank, bins) in boxes.iter().enumerate() {
        for bin in bins {
            index[bin_of(bin.color)] = rank as u8;
        }
    }
    (boxes.iter().map(|bins| average(bins)).collect(), index)
}

pub fn encode(pixels: &[[u8; 3]], width: usize) -> Vec<u8> {
    let height = pixels.len() / width;
    let stride = width.div_ceil(4) * 4;
    let (colors, index) = palette(pixels);
    let start = 14 + 40 + 1024;

    let mut file = Vec::with_capacity(start + stride * height);
    let long = |file: &mut Vec<u8>, value: usize| file.extend((value as u32).to_le_bytes());
    file.extend(b"BM");
    for value in [start + stride * height, 0, start, 40, width, height, 1 | 8 << 16, 0, stride * height, 2835, 2835, 256, 0] {
        long(&mut file, value);
    }
    for rank in 0..256 {
        let [r, g, b] = colors.get(rank).copied().unwrap_or_default();
        file.extend([b, g, r, 0]);
    }
    // Les rangées vont de bas en haut.
    for row in pixels.chunks(width).rev() {
        file.extend(row.iter().map(|&pixel| index[bin_of(pixel)]));
        file.resize(file.len() + stride - width, 0);
    }
    file
}
