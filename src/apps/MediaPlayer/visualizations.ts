/** Dessins au rythme du son, image par image. */
export type Draw = (context: CanvasRenderingContext2D, width: number, height: number, analyser: AnalyserNode, time: number) => void;

/** Force du son par bandes, de 0 à 1, serrées dans les graves comme l'oreille. */
const bands = (analyser: AnalyserNode, count: number): number[] => {
  const bins = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(bins);
  return Array.from({ length: count }, (_, index) => {
    const from = Math.floor(2 * 220 ** (index / count));
    const to = Math.max(from + 1, Math.floor(2 * 220 ** ((index + 1) / count)));
    let sum = 0;
    for (let bin = from; bin < to; bin++) sum += bins[bin];
    return sum / (to - from) / 255;
  });
};

const waveform = (analyser: AnalyserNode): Uint8Array => {
  const samples = new Uint8Array(1024);
  analyser.getByteTimeDomainData(samples);
  return samples;
};

/** Barres vertes à crête flottante. */
const createBars = (): Draw => {
  let peaks: number[] = [];
  return (context, width, height, analyser) => {
    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);
    const count = Math.max(12, Math.floor(width / 14));
    const step = width / count;
    if (peaks.length !== count) peaks = Array(count).fill(0);
    const gradient = context.createLinearGradient(0, height, 0, height * 0.2);
    gradient.addColorStop(0, '#0a7a1e');
    gradient.addColorStop(1, '#7dff5a');
    bands(analyser, count).forEach((level, index) => {
      const size = level * height * 0.8;
      peaks[index] = Math.max(size, peaks[index] - height * 0.008);
      context.fillStyle = gradient;
      context.fillRect(index * step + 1, height - size, step - 2, size);
      context.fillStyle = '#c8e8ff';
      context.fillRect(index * step + 1, height - peaks[index] - 3, step - 2, 2);
    });
  };
};

const createScope = (): Draw => (context, width, height, analyser) => {
  context.fillStyle = 'rgba(0, 0, 0, .35)';
  context.fillRect(0, 0, width, height);
  context.strokeStyle = '#58e87c';
  context.lineWidth = 2;
  context.beginPath();
  waveform(analyser).forEach((sample, index, { length }) => {
    context.lineTo((index / (length - 1)) * width, height / 2 + ((sample - 128) / 128) * height * 0.9);
  });
  context.stroke();
};

/** Traînées colorées qui s'éloignent en tournant : l'image précédente nourrit la suivante. */
const createSwirl =
  (hueSpeed: number, twist: number, zoom: number, arms: number): Draw =>
  (context, width, height, analyser, time) => {
    const centerX = width / 2;
    const centerY = height / 2;
    context.save();
    context.translate(centerX, centerY);
    context.rotate(twist * Math.sin(time / 5000));
    context.scale(zoom, zoom);
    context.globalAlpha = 0.95;
    context.drawImage(context.canvas, -centerX, -centerY, width, height);
    context.restore();
    context.fillStyle = 'rgba(0, 0, 0, .05)';
    context.fillRect(0, 0, width, height);

    const levels = bands(analyser, 24);
    const samples = waveform(analyser);
    const radius = Math.min(width, height) * (0.12 + levels[2] * 0.22);
    context.lineWidth = 1.5 + levels[4] * 5;
    context.strokeStyle = `hsl(${(time * hueSpeed) % 360} 95% ${45 + levels[8] * 35}%)`;
    context.beginPath();
    for (let step = 0; step <= 180; step++) {
      const angle = (step / 180) * Math.PI * 2;
      const wobble = ((samples[(step % 180) * 5] - 128) / 128) * radius * 1.6;
      const reach = radius * (1 + 0.35 * Math.sin(angle * arms + time / 700)) + wobble;
      context.lineTo(centerX + Math.cos(angle + time / 2400) * reach, centerY + Math.sin(angle + time / 2400) * reach);
    }
    context.stroke();
  };

/** Visualisations, dans l'ordre du menu ; leur nom est sous `visualization` dans le catalogue. */
export const VISUALIZATIONS: { id: string; create: () => Draw }[] = [
  { id: 'alchemy', create: () => createSwirl(0.02, 0.02, 1.03, 3) },
  { id: 'bars', create: createBars },
  { id: 'scope', create: createScope },
  { id: 'ambience', create: () => createSwirl(0.008, 0.05, 0.985, 5) },
];
