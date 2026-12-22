import React, { useEffect, useRef } from 'react';
import styles from './spider.module.scss';

interface Spark {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
  color: string;
}

const COLORS = ['#ff4040', '#ffe040', '#40ff70', '#50b0ff', '#ff70ff', '#ffffff'];
const SPARKS = 48;

/** Feu d'artifice d'une partie gagnée. */
export const Fireworks: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let sparks: Spark[] = [];
    let frame = 0;
    let tick = 0;
    const draw = () => {
      if (tick++ % 38 === 0) {
        const [x, y] = [width * (0.15 + Math.random() * 0.7), height * (0.15 + Math.random() * 0.4)];
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        for (let index = 0; index < SPARKS; index++) {
          const [angle, speed] = [(index / SPARKS) * Math.PI * 2, 1 + Math.random() * 2.2];
          sparks.push({ x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, life: 1, color });
        }
      }
      context.clearRect(0, 0, width, height);
      sparks = sparks.filter((spark) => spark.life > 0);
      for (const spark of sparks) {
        spark.x += spark.dx;
        spark.y += spark.dy;
        spark.dy += 0.03;
        spark.life -= 0.013;
        context.globalAlpha = Math.max(0, spark.life);
        context.fillStyle = spark.color;
        context.fillRect(spark.x, spark.y, 3, 3);
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [width, height]);
  return <canvas ref={canvasRef} className={styles.fireworks} width={width} height={height} />;
};
