import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

import { tried } from '@/common/tips/triedStore';
import { Bitmap, Color, formatColor, getPixel, parseColor, pasteBitmap, Point } from '../bitmap';
import type { PaintDocument } from '../paintDocument';
import {
  boundsOf,
  curvePoints,
  drawEllipse,
  drawPath,
  drawPolygon,
  drawRectangle,
  drawRoundedRectangle,
  floodFill,
  Nib,
  rectBetween,
  replaceAlong,
  spray,
} from '../shapes';
import type { Tool, ToolSettings } from '../tools';
import { lineHeight, pixelSize, rasterizeText, TextFont } from '../textTool';

interface PaintCanvasProps {
  document: PaintDocument;
  tool: Tool;
  settings: ToolSettings;
  foreground: string;
  background: string;
  zoom: number;
  textFont: TextFont;
  /** Une zone de texte est ouverte : la barre des polices suit. */
  onTextBox: (isOpen: boolean) => void;
  showGrid: boolean;
  onPickColor: (color: string, isBackground: boolean) => void;
  /** Loupe : point visé et sens. */
  onMagnify: () => void;
  onPointer: (point: Point | null, size: { width: number; height: number } | null) => void;
  /** Clic droit dans la sélection. */
  onSelectionMenu: (position: { x: number; y: number }) => void;
}

/** Geste en cours, du bouton enfoncé au bouton relâché. */
interface Gesture {
  start: Point;
  last: Point;
  /** Tracé de la sélection libre. */
  path: Point[];
  isRight: boolean;
  /** Déplacement de la sélection : écart entre le pointeur et son coin. */
  grab: Point | null;
}

interface TextBox extends Point {
  width: number;
  height: number;
  text: string;
}

/** Avec Maj, une ligne suit un multiple de 45° et une forme devient régulière. */
const constrain = (start: Point, point: Point, isLine: boolean): Point => {
  const dx = point.x - start.x;
  const dy = point.y - start.y;
  if (isLine && Math.abs(dx) > 2 * Math.abs(dy)) return { x: point.x, y: start.y };
  if (isLine && Math.abs(dy) > 2 * Math.abs(dx)) return { x: start.x, y: point.y };
  const size = Math.min(Math.abs(dx), Math.abs(dy));
  return { x: start.x + Math.sign(dx) * size, y: start.y + Math.sign(dy) * size };
};

const HANDLES = ['right', 'bottom', 'corner'] as const;

/** La feuille, et les gestes de chaque outil. */
export const PaintCanvas: React.FC<PaintCanvasProps> = ({
  document: doc,
  tool,
  settings,
  foreground,
  background,
  zoom,
  textFont,
  onTextBox,
  showGrid,
  onPickColor,
  onMagnify,
  onPointer,
  onSelectionMenu,
}) => {
  const { t } = useTranslation('Paint');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const pointsRef = useRef<Point[]>([]);
  const sprayTimerRef = useRef(0);
  const [textBox, setTextBox] = useState<TextBox | null>(null);
  const [resizing, setResizing] = useState<{ width: number; height: number } | null>(null);

  const shown = doc.render();
  const { selection } = doc;

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = shown.width;
    canvas.height = shown.height;
    const image = new ImageData(shown.data, shown.width, shown.height);
    canvas.getContext('2d')!.putImageData(image, 0, 0);
  });

  const commitText = () => {
    if (!textBox) return;
    setTextBox(null);
    if (textBox.text.trim() === '') return;
    const pixels = rasterizeText(textBox.text, textBox.width, textBox.height, foreground, doc.isTransparent ? null : background, textFont);
    doc.draw((bitmap) => pasteBitmap(bitmap, pixels, textBox));
  };

  const hasTextBox = textBox !== null;
  const onTextBoxRef = useRef(onTextBox);
  onTextBoxRef.current = onTextBox;
  useEffect(() => onTextBoxRef.current(hasTextBox), [hasTextBox]);

  // Changer d'outil termine ce qui était commencé.
  const finishRef = useRef(() => {});
  finishRef.current = () => {
    commitText();
    const points = pointsRef.current;
    pointsRef.current = [];
    if (doc.preview && points.length > 0) doc.draw(doc.preview);
    else if (tool !== 'select' && tool !== 'freeSelect') doc.deselect();
  };
  useEffect(() => () => finishRef.current(), [tool]);
  useEffect(() => () => window.clearInterval(sprayTimerRef.current), []);

  const pointAt = (event: { clientX: number; clientY: number }): Point => {
    const box = canvasRef.current!.getBoundingClientRect();
    return { x: Math.floor((event.clientX - box.left) / zoom), y: Math.floor((event.clientY - box.top) / zoom) };
  };

  const colors = (isRight: boolean): [Color, Color] =>
    isRight ? [parseColor(background), parseColor(foreground)] : [parseColor(foreground), parseColor(background)];

  /** Mine de l'outil à main levée. */
  const nib = (): Nib => {
    if (tool === 'brush') return settings.brush;
    if (tool === 'eraser') return { shape: 'square', size: settings.eraserSize };
    return { shape: 'square', size: 1 };
  };

  const shapeStyle = (isRight: boolean) => {
    const [main, other] = colors(isRight);
    const { shapeMode, lineWidth } = settings;
    return {
      outline: shapeMode === 'fill' ? null : main,
      fill: shapeMode === 'outline' ? null : shapeMode === 'both' ? other : main,
      lineWidth,
    };
  };

  const stroke = (gesture: Gesture, to: Point) => {
    const [main, other] = colors(gesture.isRight);
    if (tool === 'eraser' && gesture.isRight) {
      replaceAlong(doc.bitmap, gesture.last, to, nib(), other, main);
      tried('paint-gomme-couleur');
    } else drawPath(doc.bitmap, [gesture.last, to], nib(), tool === 'eraser' ? other : main);
    doc.refresh();
  };

  const showCurve = (isRight: boolean, bend: Point | null) => {
    const [start, end, first] = pointsRef.current;
    const one = first ?? bend ?? start;
    const two = first ? bend ?? first : first ?? bend ?? end;
    const points = curvePoints(start, one, two, end);
    const [color] = colors(isRight);
    doc.preview = (bitmap) => drawPath(bitmap, points, { shape: 'round', size: settings.lineWidth }, color);
    doc.refresh();
  };

  const showPolygon = (isRight: boolean, next: Point | null) => {
    const points = next ? [...pointsRef.current, next] : pointsRef.current;
    const [color] = colors(isRight);
    doc.preview = (bitmap) => drawPath(bitmap, points, { shape: 'round', size: settings.lineWidth }, color);
    doc.refresh();
  };

  const closePolygon = (isRight: boolean) => {
    const points = pointsRef.current;
    pointsRef.current = [];
    doc.preview = null;
    if (points.length > 2) doc.draw((bitmap) => drawPolygon(bitmap, points, shapeStyle(isRight)));
    else doc.refresh();
  };

  const showShape = (gesture: Gesture, to: Point) => {
    const style = shapeStyle(gesture.isRight);
    const rect = rectBetween(gesture.start, to);
    const draw: Partial<Record<Tool, (bitmap: Bitmap) => void>> = {
      line: (bitmap) =>
        drawPath(bitmap, [gesture.start, to], { shape: 'round', size: settings.lineWidth }, colors(gesture.isRight)[0]),
      rectangle: (bitmap) => drawRectangle(bitmap, rect, style),
      ellipse: (bitmap) => drawEllipse(bitmap, rect, style),
      roundedRectangle: (bitmap) => drawRoundedRectangle(bitmap, rect, style),
    };
    doc.preview = draw[tool] ?? null;
    doc.refresh();
    onPointer(to, rect);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0 && event.button !== 2) return;
    // Le deuxième bouton pendant un tracé l'abandonne, comme sous Windows.
    if (gestureRef.current) {
      gestureRef.current = null;
      window.clearInterval(sprayTimerRef.current);
      if (doc.preview) {
        doc.preview = null;
        doc.refresh();
      } else {
        doc.undo();
      }
      return;
    }
    const isRight = event.button === 2;
    const start = pointAt(event);
    if (isRight && (tool === 'select' || tool === 'freeSelect') && doc.isInSelection(start)) {
      onSelectionMenu({ x: event.clientX, y: event.clientY });
      return;
    }
    const gesture: Gesture = { start, last: start, path: [start], isRight, grab: null };
    if (textBox) {
      commitText();
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = gesture;

    switch (tool) {
      case 'pencil':
      case 'brush':
      case 'eraser':
        doc.deselect();
        doc.remember();
        stroke(gesture, start);
        break;
      case 'airbrush': {
        doc.deselect();
        doc.remember();
        const puff = () => {
          spray(doc.bitmap, gesture.last, settings.spraySize, colors(isRight)[0]);
          doc.refresh();
        };
        puff();
        sprayTimerRef.current = window.setInterval(puff, 30);
        break;
      }
      case 'fill':
        gestureRef.current = null;
        doc.draw((bitmap) => floodFill(bitmap, start, colors(isRight)[0]));
        break;
      case 'pickColor': {
        gestureRef.current = null;
        const color = getPixel(shown, start.x, start.y);
        if (color[3] > 0) onPickColor(formatColor(color), isRight);
        break;
      }
      case 'magnifier':
        gestureRef.current = null;
        onMagnify();
        break;
      case 'select':
      case 'freeSelect':
        if (selection && doc.isInSelection(start)) {
          gesture.grab = { x: start.x - selection.x, y: start.y - selection.y };
          if (event.ctrlKey) doc.stampSelection();
        } else {
          doc.deselect();
        }
        break;
      default:
        doc.deselect();
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const raw = pointAt(event);
    const gesture = gestureRef.current;
    if (!gesture) {
      onPointer(raw, null);
      if (tool === 'polygon' && pointsRef.current.length > 0) showPolygon(false, raw);
      return;
    }
    const isShape = ['line', 'curve', 'polygon', 'rectangle', 'ellipse', 'roundedRectangle'].includes(tool);
    const to =
      event.shiftKey && isShape && pointsRef.current.length === 0
        ? constrain(gesture.start, raw, ['line', 'curve', 'polygon'].includes(tool))
        : raw;
    onPointer(to, null);

    switch (tool) {
      case 'pencil':
      case 'brush':
      case 'eraser':
        stroke(gesture, to);
        break;
      case 'select':
      case 'text':
        if (gesture.grab) doc.moveSelection({ x: to.x - gesture.grab.x, y: to.y - gesture.grab.y });
        else {
          const rect = rectBetween(gesture.start, to);
          onPointer(to, rect);
          setResizing(null);
          gesture.path = [gesture.start, to];
          doc.preview = (bitmap) => drawRectangle(bitmap, rect, { outline: [0, 0, 0, 255], fill: null, lineWidth: 1 });
          doc.refresh();
        }
        break;
      case 'freeSelect':
        if (gesture.grab) doc.moveSelection({ x: to.x - gesture.grab.x, y: to.y - gesture.grab.y });
        else {
          gesture.path.push(to);
          doc.preview = (bitmap) => drawPath(bitmap, gesture.path, { shape: 'square', size: 1 }, [0, 0, 0, 255]);
          doc.refresh();
        }
        break;
      case 'curve':
        if (pointsRef.current.length > 0) showCurve(gesture.isRight, to);
        else {
          const [color] = colors(gesture.isRight);
          doc.preview = (bitmap) =>
            drawPath(bitmap, [gesture.start, to], { shape: 'round', size: settings.lineWidth }, color);
          doc.refresh();
        }
        break;
      case 'polygon':
        if (pointsRef.current.length === 0) pointsRef.current = [gesture.start];
        showPolygon(gesture.isRight, to);
        break;
      case 'airbrush':
        spray(doc.bitmap, to, settings.spraySize, colors(gesture.isRight)[0]);
        doc.refresh();
        break;
      default:
        showShape(gesture, to);
    }
    gesture.last = to;
  };

  const handlePointerUp = () => {
    const gesture = gestureRef.current;
    gestureRef.current = null;
    window.clearInterval(sprayTimerRef.current);
    if (!gesture) return;
    const { last, start, isRight } = gesture;
    const hasMoved = last.x !== start.x || last.y !== start.y;

    switch (tool) {
      case 'select':
        doc.preview = null;
        if (!gesture.grab && hasMoved) doc.select(rectBetween(start, last));
        break;
      case 'freeSelect':
        doc.preview = null;
        if (!gesture.grab && gesture.path.length > 2) doc.selectShape(gesture.path);
        break;
      case 'text': {
        doc.preview = null;
        const rect = hasMoved ? boundsOf([start, last]) : { ...start, width: 0, height: 0 };
        setTextBox({ x: rect.x, y: rect.y, width: Math.max(120, rect.width), height: Math.max(lineHeight(textFont) + 4, rect.height), text: '' });
        doc.refresh();
        break;
      }
      case 'curve': {
        if (pointsRef.current.length === 0) {
          if (hasMoved) pointsRef.current = [start, last];
        } else {
          pointsRef.current.push(last);
          showCurve(isRight, null);
        }
        if (pointsRef.current.length === 4) {
          pointsRef.current = [];
          if (doc.preview) doc.draw(doc.preview);
          tried('paint-courbe');
        }
        break;
      }
      case 'polygon': {
        const points = pointsRef.current;
        const isClosing = points.length > 2 && Math.hypot(points[0].x - last.x, points[0].y - last.y) * zoom < 6;
        if (!isClosing) points.push(last);
        if (isClosing) closePolygon(isRight);
        else showPolygon(isRight, null);
        break;
      }
      case 'line':
      case 'rectangle':
      case 'ellipse':
      case 'roundedRectangle':
        if (!doc.preview) showShape(gesture, last);
        if (doc.preview) doc.draw(doc.preview);
        break;
    }
    onPointer(last, null);
  };

  const startResize = (edge: (typeof HANDLES)[number]) => (event: React.PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const from = { x: event.clientX, y: event.clientY };
    let size = { width: shown.width, height: shown.height };
    const move = (moved: PointerEvent) => {
      size = {
        width: edge === 'bottom' ? shown.width : Math.max(1, shown.width + Math.round((moved.clientX - from.x) / zoom)),
        height: edge === 'right' ? shown.height : Math.max(1, shown.height + Math.round((moved.clientY - from.y) / zoom)),
      };
      setResizing(size);
      onPointer(null, size);
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      setResizing(null);
      onPointer(null, null);
      if (size.width !== shown.width || size.height !== shown.height) doc.resize(size.width, size.height);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', end, { once: true });
  };

  const scaled = (value: number) => value * zoom;

  return (
    <div className={styles.sheet} style={{ width: scaled(shown.width), height: scaled(shown.height) }}>
      <div
        className={`${styles.drawing} ${styles[`cursor-${tool}`] ?? ''}`}
        data-paint-canvas=""
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => !gestureRef.current && onPointer(null, null)}
        onDoubleClick={() => tool === 'polygon' && closePolygon(false)}
        onContextMenu={(event) => event.preventDefault()}
      >
        <canvas ref={canvasRef} aria-label={t('sheet')} />
        {showGrid && zoom >= 4 && <div className={styles.grid} style={{ backgroundSize: `${zoom}px ${zoom}px` }} />}
        {selection && (
          <div
            className={styles.selection}
            style={{
              left: scaled(selection.x),
              top: scaled(selection.y),
              width: scaled(selection.pixels.width),
              height: scaled(selection.pixels.height),
            }}
          />
        )}
      </div>
      {textBox && (
        <textarea
          autoFocus
          className={styles.textBox}
          aria-label={t('tool.text')}
          spellCheck={false}
          value={textBox.text}
          style={{
            left: scaled(textBox.x),
            top: scaled(textBox.y),
            width: scaled(textBox.width),
            height: scaled(textBox.height),
            fontFamily: `'${textFont.family}', sans-serif`,
            fontSize: scaled(pixelSize(textFont)),
            lineHeight: `${scaled(lineHeight(textFont))}px`,
            fontWeight: textFont.bold ? 'bold' : 'normal',
            fontStyle: textFont.italic ? 'italic' : 'normal',
            textDecoration: textFont.underline ? 'underline' : 'none',
            color: foreground,
            background: doc.isTransparent ? 'transparent' : background,
          }}
          onChange={(event) => {
            // La boîte grandit avec le texte.
            const height = Math.max(textBox.height, Math.ceil(event.target.scrollHeight / zoom));
            setTextBox({ ...textBox, text: event.target.value, height });
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Escape') commitText();
          }}
        />
      )}
      {resizing && (
        <div className={styles.resizing} style={{ width: scaled(resizing.width), height: scaled(resizing.height) }} />
      )}
      {HANDLES.map((edge) => (
        <span key={edge} className={`${styles.handle} ${styles[edge]}`} data-resize={edge} onPointerDown={startResize(edge)} />
      ))}
    </div>
  );
};
