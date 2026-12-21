import React, { useEffect, useRef } from 'react';

import type { ScreensaverId } from '@/common/stores/displayStore';
import { runSaver } from './savers';

interface ScreensaverCanvasProps {
  saver: ScreensaverId;
  text: string;
  width: number;
  height: number;
}

/** Écran de veille animé, en plein écran ou en aperçu. */
export const ScreensaverCanvas: React.FC<ScreensaverCanvasProps> = ({ saver, text, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    return canvas ? runSaver(canvas, saver, text) : undefined;
  }, [saver, text, width, height]);
  return <canvas ref={canvasRef} width={width} height={height} style={{ display: 'block' }} />;
};
