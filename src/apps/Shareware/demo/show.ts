/** Une séance de la Démo : prépare l'image et le son, puis les garde ensemble. */
import { programOutput } from '../sound';
import { render } from './music';
import { BEAT, DURATION, fallAt, joinScroll, labelsAt, Moment, momentAt, SceneId, SCENES, scrollAt, startOf, Words, wordsOf } from './script';
import { Stage } from './stage';

export interface Options {
  /** Hauteur la plus grande de l'image calculée. */
  limit: number;
  hasMusic: boolean;
  loops: boolean;
}
interface Events {
  /** Part de la préparation déjà faite, de 0 à 1. */
  onProgress: (share: number) => void;
  onScene: (scene: SceneId) => void;
  onEnd: () => void;
}

/** La cinquième poignée de gruyère : la musique s'essouffle, on attend, puis on reprend. */
const SULK = { after: 5, slowing: 1.1, seconds: 4.2 };
const MESSAGE_SECONDS = 1.9;
/** Images trop lentes de suite avant de réduire un tableau. */
const PATIENCE = 14;
const SLOW_MS = 26;

export class Show {
  private stage: Stage | null = null;
  private readonly tracks = new Map<SceneId, AudioBuffer>();
  private playing: { source: AudioBufferSourceNode; gain: GainNode }[] = [];
  private audio: AudioContext | null = null;
  /** Instant de l'horloge où la Démo en était à zéro. */
  private origin = 0;
  private frame = 0;
  private scene: SceneId | null = null;
  private isGone = false;
  private last = 0;
  private slow = 0;
  /** Poignées de gruyère, et moment de la dernière. */
  private handfuls = 0;
  private thrownAt = -Infinity;
  private sulking: { from: number; at: number } | null = null;
  private readonly isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly words: Words,
    private readonly options: Options,
    private readonly events: Events
  ) {}

  /** Compile les effets et synthétise la musique ; faux sans carte 3D. */
  async open(letters: number): Promise<boolean> {
    const stage = Stage.open(this.canvas, this.options.limit);
    if (!stage) return false;
    this.stage = stage;
    stage.letters = letters;
    const total = SCENES.length * (this.options.hasMusic ? 3 : 2) + 2;
    let done = 0;
    const step = () => this.events.onProgress(++done / total);
    const compose = async () => {
      if (!this.options.hasMusic) return;
      for (const { id } of SCENES) {
        if (this.isGone) return;
        this.tracks.set(id, await render(id));
        step();
      }
    };
    await Promise.all([stage.prepare(step), compose(), stage.write(joinScroll(this.words.scroll), wordsOf(this.words))]);
    return true;
  }

  async play(): Promise<void> {
    const output = this.options.hasMusic ? programOutput() : null;
    if (output) {
      await Promise.race([output.audio.resume(), new Promise((resolve) => setTimeout(resolve, 400))]);
      if (output.audio.state === 'running') this.audio = output.audio;
    }
    if (this.isGone) return;
    this.seek(0);
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.draw);
  }

  resize(width: number, height: number): void {
    this.stage?.resize(width, height);
  }

  /** Une poignée de gruyère râpé. */
  cheese(): void {
    if (this.sulking || this.scene === null) return;
    this.handfuls += 1;
    this.thrownAt = this.clock();
    if (this.handfuls >= SULK.after) this.sulk();
  }

  stop(): void {
    this.isGone = true;
    cancelAnimationFrame(this.frame);
    this.hush(0.06);
    this.stage?.dispose();
    this.stage = null;
  }

  // --- Le temps ----------------------------------------------------------------

  /** L'horloge du son quand il y en a : l'image ne s'en écarte jamais. */
  private clock(): number {
    return this.audio ? this.audio.currentTime : performance.now() / 1000;
  }

  /** Secondes depuis le début, telles qu'on les entend. */
  private seconds(): number {
    return this.clock() - this.origin - (this.audio?.outputLatency || 0);
  }

  /** Reprend à cet endroit : chaque tableau joue sa piste à l'heure dite. */
  private seek(seconds: number): void {
    this.hush(0.02);
    const lead = 0.12;
    this.origin = this.clock() + lead - seconds;
    const output = this.audio && programOutput();
    if (!output) return;
    for (const { id } of SCENES) {
      const buffer = this.tracks.get(id);
      const at = startOf(id) * BEAT;
      if (!buffer || at + buffer.duration <= seconds) continue;
      const [source, gain] = [output.audio.createBufferSource(), output.audio.createGain()];
      source.buffer = buffer;
      source.connect(gain).connect(output.out);
      source.start(this.origin + Math.max(at, seconds), Math.max(0, seconds - at));
      this.playing.push({ source, gain });
    }
  }

  private hush(fade: number): void {
    const { audio, playing } = this;
    this.playing = [];
    if (!audio) return;
    for (const { source, gain } of playing) {
      gain.gain.setValueAtTime(1, audio.currentTime);
      gain.gain.linearRampToValueAtTime(0, audio.currentTime + fade);
      source.stop(audio.currentTime + fade + 0.02);
      source.onended = () => gain.disconnect();
    }
  }

  /** La bande ralentit et s'arrête. */
  private sulk(): void {
    this.sulking = { from: this.seconds(), at: this.clock() };
    const { audio } = this;
    if (!audio) return;
    for (const { source } of this.playing) {
      source.playbackRate.setValueAtTime(1, audio.currentTime);
      source.playbackRate.linearRampToValueAtTime(0.01, audio.currentTime + SULK.slowing);
    }
    const playing = this.playing;
    setTimeout(() => playing === this.playing && this.hush(0.05), SULK.slowing * 1000);
  }

  // --- L'image -----------------------------------------------------------------

  private readonly draw = (): void => {
    const { stage, canvas } = this;
    if (!stage || this.isGone) return;
    this.frame = requestAnimationFrame(this.draw);
    let seconds = this.seconds();
    let curtain = 0;
    if (this.sulking) {
      const age = this.clock() - this.sulking.at;
      const slowed = Math.min(age, SULK.slowing);
      seconds = this.sulking.from + slowed - slowed ** 2 / 2 / SULK.slowing;
      curtain = Math.min(1, Math.max(0, age - 0.5) / 0.5);
      if (age > SULK.seconds) {
        this.sulking = null;
        this.handfuls = 0;
        this.seek(seconds);
      }
    } else if (seconds >= DURATION) {
      if (!this.options.loops) {
        this.events.onEnd();
        return;
      }
      this.seek(0);
      return;
    }
    const moment = momentAt(seconds);
    if (moment.scene !== this.scene) {
      this.scene = moment.scene;
      this.slow = 0;
      this.events.onScene(moment.scene);
    } else this.watch(moment.scene);
    const since = this.clock() - this.thrownAt;
    const labels = curtain > 0 ? [] : labelsAt(moment, this.words);
    if (since < (this.sulking ? SULK.seconds : MESSAGE_SECONDS)) {
      labels.push({ word: this.words.cheese[Math.min(this.handfuls || SULK.after, SULK.after) - 1], x: 0.5, y: this.sulking ? 0.5 : 0.13, scale: 1 });
    }
    stage.draw(
      {
        ...moment,
        flash: this.isCalm ? 0 : moment.flash * (1 - curtain),
        fade: Math.max(moment.fade, curtain),
        labels: labels.slice(-4),
        scroll: curtain > 0 ? 0 : Math.max(0, scrollAt(seconds)),
        fall: fallAt(moment),
        cheese: since,
        shake: this.shakeOf(moment, canvas),
      },
      seconds,
      this.words.wall[moment.scene] ?? null
    );
  };

  /** Le « NON » fait trembler l'image. */
  private shakeOf(moment: Moment, { width, height }: HTMLCanvasElement): [number, number] {
    const fall = fallAt(moment);
    if (fall === 0 || this.isCalm) return [0, 0];
    const force = 0.022 * Math.exp(-5 * fall);
    return [force * Math.sin(fall * 95), (force * Math.cos(fall * 83) * width) / height];
  }

  /** Des images trop lentes : on calcule ce tableau plus petit. */
  private watch(scene: SceneId): void {
    const now = performance.now();
    const took = now - this.last;
    this.last = now;
    // Un onglet caché, ou une fenêtre qu'on déplace, n'y est pour rien.
    if (took > 400) return;
    this.slow = took > SLOW_MS ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow < PATIENCE) return;
    this.slow = 0;
    this.stage?.ease(scene);
  }
}
