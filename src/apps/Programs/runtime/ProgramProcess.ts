/**
 * Le côté « Windows » d'un programme qui tourne : son Worker, sa fenêtre, ses
 * demandes, et sa surveillance (« Ne répond pas », plantage).
 */
import i18n from 'i18next';
import { createStore } from 'zustand';
import { childPath, extensionOf, flushFs, FsError, getParentPath, useFsStore } from '@/common/fs';
import { lockFile } from '@/common/fs/locks';
import { playSound } from '@/common/sound/playSound';
import { useAppsStore } from '@/common/stores/appsStore';
import { logEvent } from '@/common/stores/eventLogStore';
import { useProcessesStore } from '@/common/stores/processesStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { bytesOf, writeBytes } from '../exe/binary';
import { isProgramData, loadProgramData } from '../exe/data';
import type { ProgramFile } from '../exe/format';
import { formatIni, parseIni } from '../exe/ini';
import { faultAddress, FAULT_CODES } from './faults';
import { paint } from './drawing';
import { ProgramAudio } from './ProgramAudio';
import { useProgramNoticesStore } from './noticesStore';
import { Answer, ANSWERS, Call, Fault, FromWorker, IMPORTS, ProgramEvent, ToWorker } from './protocol';
import { applyCall, EMPTY_VIEW, ProgramView, withText, withValue } from './view';

const PING_MS = 1000;
/** Pings sans réponse avant « Ne répond pas » : cinq secondes, comme Windows. */
const HUNG_PINGS = 5;

/** Au-delà, on attend de savoir si le navigateur a vraiment gardé le fichier. */
const HEAVY_BYTES = 1024 * 1024;

/** Codes de `FileError` (`programs/sdk`). */
const fileErrorCode = (error: unknown): number => {
  if (!(error instanceof FsError)) return 4;
  if (error.code === 'ENOENT') return 1;
  if (error.code === 'ENOSPC') return 3;
  return ['EACCES', 'EPERM', 'EREADONLY', 'EREADONLYDISK', 'EBUSY'].includes(error.code) ? 2 : 4;
};

export interface ProcessOptions {
  pid: string;
  path: string;
  file: ProgramFile;
  document: string;
  /** Ouvre la fenêtre, la première fois que le programme en demande une. */
  onWindow: () => void;
  /** Il est prêt, fenêtre ouverte ou non : le sablier s'en va. */
  onReady: () => void;
  /** Le programme a fini, et demande à repartir. */
  onRestart: () => void;
}

export class ProgramProcess {
  readonly view = createStore<ProgramView>(() => EMPTY_VIEW);
  readonly windowId: string;
  private readonly worker: Worker;
  private readonly surfaces = new Map<number, HTMLCanvasElement>();
  private readonly audio = new ProgramAudio();
  private readonly watch: ReturnType<typeof setInterval>;
  private readonly unlock: () => void;
  private settings: Record<string, string> = {};
  private lastSeq = 0;
  private missedPings = 0;
  private lastBusy = 0;
  private lastPong = 0;
  /** Fermeture demandée, en attente de la décision du programme. */
  private closing: (() => void) | null = null;
  private isOver = false;
  isHung = false;
  /** Le jeu a déjà eu la souris : il la reprend de lui-même après son menu. */
  hadMouse = false;

  constructor(private readonly options: ProcessOptions) {
    const { pid, path, document } = options;
    this.windowId = getWindowIdForInstance(pid, 'main');
    const node = useFsStore.getState().node(path);
    if (node?.type !== 'file') throw new Error(`Programme introuvable : ${path}`);
    this.unlock = lockFile(node.id);
    this.settings = this.readSettings();

    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => this.receive(data);
    this.worker.onerror = (event) => this.crash({ kind: 'breakpoint', address: 0, detail: event.message });
    this.post({ type: 'load', bytes: bytesOf(node), document, isFrench: i18n.language.startsWith('fr'), settings: this.settings });
    this.ping();
    this.watch = setInterval(() => this.ping(), PING_MS);
  }

  get name(): string {
    return this.options.file.about.name;
  }

  /** Surface d'un contrôle : elle garde son dessin même sans être affichée. */
  surface(id: number, width: number, height: number): HTMLCanvasElement {
    const known = this.surfaces.get(id);
    if (known) return known;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    this.surfaces.set(id, canvas);
    return canvas;
  }

  // --- Ce que fait l'utilisateur ---

  /** Une fenêtre figée ne reçoit plus ni clavier ni souris. */
  send(event: ProgramEvent): void {
    if (!this.isHung) this.deliver(event);
  }

  setValue(id: number, value: number, kind: 'click' | 'change' = 'change'): void {
    if (this.isHung) return;
    this.view.setState((view) => withValue(view, id, value), true);
    this.send({ kind, id, b: value });
  }

  setText(id: number, text: string): void {
    if (this.isHung) return;
    this.view.setState((view) => withText(view, id, text), true);
    this.send({ kind: 'change', id, data: text });
  }

  answer(answer: Answer): void {
    if (this.isHung) return;
    const dialog = this.view.getState().dialogs[0];
    this.closeDialog();
    if (dialog) this.send({ kind: 'answer', id: dialog.id, b: ANSWERS.indexOf(answer) });
  }

  chooseFile(path: string | null): void {
    if (this.isHung) return;
    const dialog = this.view.getState().dialogs[0];
    this.closeDialog();
    if (dialog) this.send({ kind: 'chosen', id: dialog.id, b: path === null ? 0 : 1, data: path ?? '' });
  }

  /** Fichier choisi sur le vrai ordinateur ; `null` si l'utilisateur y renonce. Il n'est lu qu'ici. */
  async importFile(file: File | null): Promise<void> {
    const dialog = this.view.getState().dialogs[0];
    if (this.isHung || dialog?.type !== 'import') return;
    this.closeDialog();
    const reply = (outcome: (typeof IMPORTS)[number], data?: Uint8Array) => this.deliver({ kind: 'imported', id: dialog.id, b: IMPORTS.indexOf(outcome), data });
    if (!file) return reply('cancelled');
    if (file.size > dialog.most) return reply('tooBig');
    try {
      reply('done', new Uint8Array(await file.arrayBuffer()));
      tried('doom-mes-niveaux');
    } catch {
      reply('failed');
    }
  }

  /** `beforeClose` de la fenêtre : c'est au programme de décider. */
  requestClose(proceed: () => void): boolean {
    if (this.isOver) return true;
    if (this.isHung) {
      const { pid } = this.options;
      const end = () => {
        proceed();
        useAppsStore.getState().killInstance(pid);
      };
      useProgramNoticesStore.getState().show({ type: 'endProgram', pid, name: this.view.getState().title, end });
      return false;
    }
    this.closing = proceed;
    if (this.view.getState().dialogs.length === 0) this.send({ kind: 'close' });
    return false;
  }

  /** Fin du processus, qu'il soit d'accord ou non. */
  dispose(): void {
    this.isOver = true;
    clearInterval(this.watch);
    this.worker.terminate();
    this.audio.close();
    this.unlock();
    this.options.onReady();
    useProcessesStore.getState().remove(this.options.pid);
    useProgramNoticesStore.getState().forget(this.options.pid);
  }

  // --- Ce que dit le programme ---

  /** Une réponse de Windows arrive toujours, même au sortir d'un long calcul. */
  private deliver(event: ProgramEvent): void {
    if (this.isOver) return;
    this.lastSeq += 1;
    this.post({ type: 'event', seq: this.lastSeq, event });
  }

  private post(message: ToWorker): void {
    this.worker.postMessage(message);
  }

  private receive(message: FromWorker): void {
    if (this.isOver) return;
    switch (message.type) {
      case 'calls':
        this.apply(message.calls);
        return;
      case 'done':
        if (message.seq === 0) this.options.onReady();
        // Ni départ ni question : le programme reste ouvert.
        if (message.seq === this.lastSeq && this.view.getState().dialogs.length === 0) this.closing = null;
        return;
      case 'pong':
        this.measure(message.memory, message.busy);
        return;
      case 'crash':
        this.crash(message.fault);
    }
  }

  private apply(calls: Call[]): void {
    let view = this.view.getState();
    const actions: Call[] = [];
    for (const call of calls) {
      view = applyCall(view, call);
      if (call.name === 'draw') this.draw(view, call);
      else if (call.name === 'frame') this.showFrame(view, call);
      else actions.push(call);
    }
    this.view.setState(view, true);
    if (view.size && !useWindowsStore.getState().windows.some(({ id }) => id === this.windowId)) this.options.onWindow();
    this.syncTitle();
    for (const call of actions) if (!this.isOver) this.act(call);
  }

  private draw(view: ProgramView, call: Extract<Call, { name: 'draw' }>): void {
    const control = view.controls.find(({ id }) => id === call.id);
    if (!control) return;
    const context = this.surface(call.id, control.box[2], control.box[3]).getContext('2d');
    if (context) paint(context, call.draw);
  }

  /** Image entière : la surface l'étire à sa taille. */
  private showFrame(view: ProgramView, { id, width, height, data }: Extract<Call, { name: 'frame' }>): void {
    if (width <= 0 || height <= 0 || !view.controls.some((control) => control.id === id)) return;
    const canvas = this.surface(id, width, height);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  }

  private act(call: Call): void {
    switch (call.name) {
      case 'audio':
        this.audio.play(call.rate, call.data);
        return;
      case 'quit':
        this.quit();
        return;
      case 'restart':
        this.quit();
        this.options.onRestart();
        return;
      case 'sound':
        playSound((['asterisk', 'exclamation', 'error', 'question'] as const)[call.icon] ?? 'asterisk');
        return;
      case 'setting':
        this.settings = { ...this.settings, [call.key]: call.value };
        this.saveSettings();
        return;
      case 'readFile':
        this.readFile(call.id, this.resolve(call.path));
        return;
      case 'writeFile':
        void this.writeFile(call.id, this.resolve(call.path), call.data);
        return;
      case 'deleteFile':
        this.deleteFile(this.resolve(call.path));
    }
  }

  private quit(): void {
    const proceed = this.closing;
    this.closing = null;
    if (proceed) proceed();
    // Sans fenêtre, le processus se termine directement.
    useAppsStore.getState().killInstance(this.options.pid);
  }

  private readFile(id: number, path: string): void {
    try {
      const fs = useFsStore.getState();
      const node = fs.node(path);
      // Fait lever l'erreur qui convient à un chemin absent ou à un dossier.
      if (node?.type !== 'file') fs.readFile(path);
      else if (isProgramData(node.content)) {
        loadProgramData(node.content).then(
          (data) => this.deliver({ kind: 'read', id, data }),
          () => this.deliver({ kind: 'read', id, b: fileErrorCode(null) })
        );
      } else this.deliver({ kind: 'read', id, data: bytesOf(node) });
    } catch (error) {
      this.deliver({ kind: 'read', id, b: fileErrorCode(error) });
    }
  }

  private async writeFile(id: number, path: string, data: Uint8Array): Promise<void> {
    const fs = useFsStore.getState();
    const former = fs.node(path);
    try {
      writeBytes(path, data);
      if (data.length > HEAVY_BYTES && !(await flushFs())) {
        // Le navigateur est plein : tout redevient comme avant.
        fs.deletePermanently(path);
        if (former?.type === 'file') fs.writeFile(path, former.content, former.dataUrl);
        throw new FsError('ENOSPC', `Plus de place dans le navigateur : ${path}`, path);
      }
      this.deliver({ kind: 'written', id });
    } catch (error) {
      this.deliver({ kind: 'written', id, b: fileErrorCode(error) });
    }
  }

  private deleteFile(path: string): void {
    const fs = useFsStore.getState();
    try {
      if (fs.exists(path)) fs.deletePermanently(path);
    } catch {
      // Dossier protégé : le fichier reste.
    }
  }

  /** Un nom sans dossier désigne un fichier à côté du programme. */
  private resolve(path: string): string {
    return /^([a-z]:|\\\\)/i.test(path) ? path : childPath(getParentPath(this.options.path) ?? '', path);
  }

  private get iniPath(): string {
    const { path } = this.options;
    return `${path.slice(0, -extensionOf(path).length)}ini`;
  }

  private readSettings(): Record<string, string> {
    const fs = useFsStore.getState();
    return fs.exists(this.iniPath) ? parseIni(fs.readFile(this.iniPath)) : {};
  }

  private saveSettings(): void {
    try {
      useFsStore.getState().writeFile(this.iniPath, formatIni(this.name, this.settings));
    } catch {
      // Lancé d'un CD, ou dossier supprimé entre-temps : rien n'est retenu.
    }
  }

  private closeDialog(): void {
    this.view.setState((view) => ({ dialogs: view.dialogs.slice(1) }));
  }

  private syncTitle(): void {
    const { title, size } = this.view.getState();
    if (!size) return;
    const shown = this.isHung ? i18n.t('Programs:hungTitle', { title }) : title;
    const window = useWindowsStore.getState().windows.find(({ id }) => id === this.windowId);
    if (!window || window.title === shown) return;
    useWindowsStore.getState().updateWindow(this.windowId, { title: shown });
    useProcessesStore.getState().update(this.options.pid, { title });
  }

  // --- Surveillance ---

  private ping(): void {
    if (this.missedPings === HUNG_PINGS) this.setHung(true);
    this.missedPings += 1;
    this.post({ type: 'ping' });
  }

  private measure(memory: number, busy: number): void {
    const now = performance.now();
    const elapsed = now - this.lastPong;
    const cpu = this.lastPong ? Math.min(99, Math.round(((busy - this.lastBusy) / elapsed) * 100)) : 0;
    this.missedPings = 0;
    this.lastPong = now;
    this.lastBusy = busy;
    useProcessesStore.getState().update(this.options.pid, { memory: Math.round(memory / 1024), cpu });
    if (this.isHung) this.setHung(false);
    if (this.options.file.about.id === 'souffrepc' && memory > 100 * 2 ** 20) tried('souffrepc-memoire');
  }

  private setHung(isHung: boolean): void {
    const { pid, path } = this.options;
    this.isHung = isHung;
    const { id } = this.options.file.about;
    if (isHung && id === 'rondepi') tried('rondepi-tirage');
    if (isHung && id === 'souffrepc') tried('souffrepc-boucle');
    useProcessesStore.getState().update(pid, { isHung, ...(isHung && { cpu: 99 }) });
    if (isHung) logEvent('application', 'error', 'Application Hang', 1002, 'programHang', { ns: 'Programs', name: fileNameOf(path), version: this.options.file.about.version });
    else useProgramNoticesStore.getState().forget(pid, 'endProgram');
    this.syncTitle();
  }

  private crash(fault: Fault): void {
    const { pid, path, file } = this.options;
    if (this.isOver) return;
    clearInterval(this.watch);
    this.worker.terminate();
    this.isOver = true;
    this.isHung = false;
    this.audio.close();
    this.options.onReady();
    useProcessesStore.getState().update(pid, { cpu: 0, isHung: false });
    logEvent('application', 'error', 'Application Error', 1000, 'programCrash', {
      ns: 'Programs',
      name: fileNameOf(path),
      version: file.about.version,
      code: FAULT_CODES[fault.kind],
      address: faultAddress(fault),
    });
    playSound('error');
    useProgramNoticesStore.getState().show({ type: 'crash', pid, name: fileNameOf(path), fault });
    if (file.about.id === 'souffrepc') tried('souffrepc-plantage');
  }
}

const fileNameOf = (path: string): string => path.slice(path.lastIndexOf('\\') + 1);
