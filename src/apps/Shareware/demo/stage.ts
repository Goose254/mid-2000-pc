/** L'image de la Démo : un effet par tableau, calculé par la carte 3D, puis sa lueur et les textes. */
import { CHAR, Label, Moment, PER_LINE, SceneId, SCENES } from './script';

const SOURCES = import.meta.glob<string>('./shaders/*.glsl', { query: '?raw', import: 'default', eager: true });
const sourceOf = (name: string): string => SOURCES[`./shaders/${name}.glsl`];

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID << 1 & 2, gl_VertexID & 2) * 2. - 1., 0, 1); }`;

const EFFECTS = [...SCENES.map(({ id }) => id), 'glow', 'screen'] as const;
type EffectId = (typeof EFFECTS)[number];

const WORDS = { width: 1024, height: 256, line: 16 };
const ENLARGED = 4;
const FONT = `${WORDS.line * ENLARGED}px 'PerfectDOS'`;
/** Temps que la carte peut passer sur un tableau, et plus petite image acceptée. */
const BUDGET_MS = 9;
const MIN_SCALE = 0.25;

export interface Picture extends Moment {
  labels: Label[];
  scroll: number;
  /** Secondes depuis que le texte qui défile est tombé. */
  fall: number;
  /** Secondes depuis la dernière poignée de gruyère. */
  cheese: number;
  shake: [number, number];
}

interface Effect {
  program: WebGLProgram;
  places: Map<string, WebGLUniformLocation | null>;
}
interface Target {
  texture: WebGLTexture;
  buffer: WebGLFramebuffer;
  width: number;
  height: number;
}

const pause = (ms = 0): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class Stage {
  /** Lettres du mot qui s'abat sur le fromage. */
  letters = 3;
  private readonly effects = new Map<EffectId, Effect>();
  private readonly scales = new Map<SceneId, number>();
  private readonly targets: Target[] = [];
  private readonly grain: WebGLTexture;
  private readonly texts: WebGLTexture;
  /** Colonne, ligne et largeur de chaque mot dans l'image des textes. */
  private readonly words = new Map<string, [number, number, number]>();
  private scrollEnd = 0;
  /** Plus haute image calculée, avant agrandissement. */
  private readonly limit: number;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    limit: number
  ) {
    this.limit = limit;
    this.grain = this.texture(gl.LINEAR, gl.REPEAT);
    this.texts = this.texture(gl.NEAREST, gl.CLAMP_TO_EDGE);
    this.pourGrain();
    gl.bindVertexArray(gl.createVertexArray());
  }

  /** `null` quand l'ordinateur n'a pas de quoi. */
  static open(canvas: HTMLCanvasElement, limit = Infinity): Stage | null {
    // Le Cube et le Casse-bureau recopient l'image : elle doit rester lisible.
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    return gl && new Stage(canvas, gl, limit);
  }

  /** Compile les effets et mesure ce que chacun coûte ; `onStep` à chaque pas. */
  async prepare(onStep: () => void): Promise<void> {
    const { gl } = this;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const pending = EFFECTS.map((id) => ({ id, program: this.compile(id) }));
    for (const { id, program } of pending) {
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await pause(12);
      // On a quitté pendant les calculs.
      if (gl.isContextLost()) return;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const logs = gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader)).join('\n');
        throw new Error(`Démo, effet « ${id} » : ${logs || gl.getProgramInfoLog(program)}`);
      }
      this.effects.set(id, { program, places: new Map() });
      onStep();
      await pause();
    }
    for (const { id } of SCENES) {
      if (gl.isContextLost()) return;
      this.measure(id);
      onStep();
      await pause();
    }
  }

  /** Dessine les textes dans une image ; `joined` défile, les mots se posent à l'écran ou sur le mur. */
  async write(joined: string, words: string[]): Promise<void> {
    await document.fonts?.load(FONT);
    const { gl } = this;
    // Écrit quatre fois trop grand, puis réduit en lisant le milieu de chaque carré : des pixels francs, sans gris.
    const large = document.createElement('canvas');
    large.width = WORDS.width * ENLARGED;
    large.height = WORDS.line * ENLARGED;
    const pen = large.getContext('2d', { willReadFrequently: true })!;
    pen.font = FONT;
    pen.textBaseline = 'top';
    pen.fillStyle = '#fff';
    const image = pen.createImageData(WORDS.width, WORDS.height);
    const put = (text: string, column: number, line: number) => {
      pen.clearRect(0, 0, large.width, large.height);
      pen.fillText(text, 0, 0);
      const width = Math.min(WORDS.width - column, text.length * CHAR);
      const { data } = pen.getImageData(0, 0, width * ENLARGED, large.height);
      for (let y = 0; y < WORDS.line; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const from = ((y + 0.5) * ENLARGED * width * ENLARGED + (x + 0.5) * ENLARGED) * 4 + 3;
          image.data[((line * WORDS.line + y) * WORDS.width + column + x) * 4 + 3] = data[from] > 127 ? 255 : 0;
        }
      }
    };
    let line = 0;
    for (let at = 0; at < joined.length; at += PER_LINE) put(joined.slice(at, at + PER_LINE), 0, line++);
    this.scrollEnd = joined.length * CHAR;
    let column = 0;
    for (const word of words) {
      const width = word.length * CHAR;
      if (column + width > WORDS.width) {
        column = 0;
        line += 1;
      }
      put(word, column, line);
      this.words.set(word, [column, line, width]);
      column += width + CHAR;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.texts);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  /** L'image suit la taille de l'écran, ou de la fenêtre. */
  resize(width: number, height: number): void {
    const scale = Math.min(1, this.limit / height);
    const [w, h] = [Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale))];
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  /** Un tableau trop lourd pour la carte : on le calcule plus petit. */
  ease(id: SceneId): void {
    this.scales.set(id, Math.max(MIN_SCALE, this.scaleOf(id) * 0.8));
  }

  scaleOf(id: SceneId): number {
    const { width, height } = this.canvas;
    // Les mesures sont en millisecondes par million de pixels.
    return Math.max(MIN_SCALE, Math.min(1, (this.scales.get(id) ?? 1) * Math.sqrt(1e6 / (width * height))));
  }

  draw(picture: Picture, seconds: number, word: string | null): void {
    const { gl, canvas } = this;
    const scale = this.scaleOf(picture.scene);
    const scene = this.target(0, Math.round(canvas.width * scale), Math.round(canvas.height * scale));
    this.paint(picture.scene, scene, picture, word);
    const [small, wide] = [1, 2].map((index) => this.target(index, Math.ceil(canvas.width / 5), Math.ceil(canvas.height / 5)));
    const passes: [Target, Target, number, number, number][] = [
      [scene, small, 1.6 / small.width, 0, 0.75],
      [small, wide, 0, 1.6 / small.height, 0],
    ];
    for (const [from, to, x, y, floor] of passes) {
      this.use('glow', to);
      this.bind('source', 2, from.texture);
      gl.uniform2f(this.place('glow', 'along'), x, y);
      gl.uniform1f(this.place('glow', 'floor0'), floor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    this.use('screen', null);
    this.bind('source', 2, scene.texture, 'screen');
    this.bind('glow', 3, wide.texture, 'screen');
    const numbers = { flash: picture.flash, fade: picture.fade, scroll: Math.floor(picture.scroll), scrollEnd: this.scrollEnd, fall: picture.fall, cheese: picture.cheese, clock: seconds };
    for (const [name, value] of Object.entries(numbers)) gl.uniform1f(this.place('screen', name), value);
    gl.uniform2f(this.place('screen', 'shake'), ...picture.shake);
    const labels = [0, 1, 2, 3].map((index) => picture.labels[index]);
    gl.uniform3fv(this.place('screen', 'labels'), labels.flatMap((label) => (label && this.words.get(label.word)) ?? [0, 0, 0]));
    gl.uniform4fv(this.place('screen', 'places'), labels.flatMap((label) => (label ? [label.x, label.y, label.scale, label.alpha ?? 1] : [0, 0, 1, 0])));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  // --- La carte 3D -------------------------------------------------------------

  private compile(id: EffectId): WebGLProgram {
    const { gl } = this;
    const program = gl.createProgram()!;
    const body = sourceOf(id).replace(/^\/\/#include (\w+)$/m, (_, name: string) => sourceOf(`_${name}`));
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, `${sourceOf('_prelude')}\n${body}`]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  }

  /** Dessine le tableau en petit et attend le résultat : la carte dit ce qu'il coûte. */
  private measure(id: SceneId): void {
    const { gl } = this;
    const target = this.target(0, 480, 300);
    const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const shoot = (beat: number) => {
      this.paint(id, target, { time: beat * 0.47, beat, kick: 0.5, snare: 0 }, null);
      wait();
    };
    shoot(10);
    const from = performance.now();
    [6, 11, 15].forEach(shoot);
    const perMillion = ((performance.now() - from) / 3) * (1e6 / (480 * 300));
    this.scales.set(id, Math.sqrt(BUDGET_MS / Math.max(perMillion, 0.1)));
  }

  private paint(id: SceneId, target: Target, { time, beat, kick, snare }: Pick<Moment, 'time' | 'beat' | 'kick' | 'snare'>, word: string | null): void {
    const { gl } = this;
    this.use(id, target);
    for (const [name, value] of Object.entries({ time, beat, kick, snare, letters: this.letters })) gl.uniform1f(this.place(id, name), value);
    gl.uniform3fv(this.place(id, 'word'), (word !== null && this.words.get(word)) || [0, 0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private use(id: EffectId, target: Target | null): void {
    const { gl, canvas } = this;
    gl.useProgram(this.effects.get(id)!.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
    const { width, height } = target ?? canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(this.place(id, 'size'), width, height);
    this.bind('grain', 0, this.grain, id);
    this.bind('words', 1, this.texts, id);
  }

  private bind(name: string, unit: number, texture: WebGLTexture, id: EffectId = 'glow'): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(this.place(id, name), unit);
  }

  private place(id: EffectId, name: string): WebGLUniformLocation | null {
    const { program, places } = this.effects.get(id)!;
    if (!places.has(name)) places.set(name, this.gl.getUniformLocation(program, name));
    return places.get(name)!;
  }

  private texture(filter: number, wrap: number): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  }

  /** Image de travail n° `index`, refaite quand sa taille change. */
  private target(index: number, width: number, height: number): Target {
    const { gl } = this;
    const old = this.targets[index];
    if (old && old.width === width && old.height === height) return old;
    const texture = old?.texture ?? this.texture(gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const buffer = old?.buffer ?? gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return (this.targets[index] = { texture, buffer, width, height });
  }

  /** Bruit de 256 sur 256 ; le vert est le rouge décalé, pour lire deux tranches d'un coup en trois dimensions. */
  private pourGrain(): void {
    const { gl } = this;
    const side = 256;
    let seed = 38;
    const values = Uint8Array.from({ length: side * side }, () => (seed = (seed * 16807) % 2147483647) >> 8);
    const data = new Uint8Array(side * side * 4);
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        data[(y * side + x) * 4] = values[y * side + x];
        data[(y * side + x) * 4 + 1] = values[((y + 17) % side) * side + ((x + 37) % side)];
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, this.grain);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, side, side, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }
}
