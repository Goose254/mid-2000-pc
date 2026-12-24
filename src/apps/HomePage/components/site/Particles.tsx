import React, { useEffect, useRef } from 'react';

export type ParticleKind = 'snow' | 'heart' | 'confetti' | 'note' | 'fish';

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  hue: number;
}

const FRAME = 33;
/** Flocons au plus, quel que soit le nombre d'ajouts. */
const MOST = 170;

const paint: Record<ParticleKind, (context: CanvasRenderingContext2D, particle: Particle, time: number) => void> = {
  snow: (context, { size }) => {
    context.fillStyle = '#fff';
    context.shadowColor = '#9cc4ff';
    context.shadowBlur = 3;
    context.beginPath();
    context.arc(0, 0, size / 2, 0, 7);
    context.fill();
  },
  heart: (context, { size, hue }) => {
    const unit = size * 1.6;
    context.fillStyle = `hsl(${330 + hue * 30} 95% ${58 + hue * 14}%)`;
    context.beginPath();
    context.moveTo(0, unit * 0.9);
    context.bezierCurveTo(-unit * 1.4, -unit * 0.2, -unit * 0.5, -unit, 0, -unit * 0.3);
    context.bezierCurveTo(unit * 0.5, -unit, unit * 1.4, -unit * 0.2, 0, unit * 0.9);
    context.fill();
  },
  confetti: (context, { size, hue, phase }, time) => {
    context.rotate(phase + time / 400);
    context.fillStyle = `hsl(${hue * 360} 95% 55%)`;
    context.fillRect(-size, -size / 2, size * 2, size * Math.max(0.15, Math.abs(Math.cos(phase + time / 250))));
  },
  note: (context, { size, hue }) => {
    context.fillStyle = `hsl(${hue * 360} 90% 60%)`;
    context.font = `${12 + size * 3}px Arial, sans-serif`;
    context.fillText(hue > 0.5 ? '♪' : '♫', 0, 0);
  },
  fish: (context, { size, hue }) => {
    const unit = size * 1.5;
    context.fillStyle = `hsl(${hue * 360} 85% 60%)`;
    context.beginPath();
    context.ellipse(0, 0, unit * 2, unit, 0, 0, 7);
    context.moveTo(unit * 1.5, 0);
    context.lineTo(unit * 3.2, -unit);
    context.lineTo(unit * 3.2, unit);
    context.fill();
    context.fillStyle = '#fff';
    context.fillRect(-unit * 1.2, -unit * 0.4, 2, 2);
  },
};

const born = (width: number, height: number, isFirst: boolean): Particle => ({
  x: Math.random() * width,
  y: isFirst ? Math.random() * height : -12,
  size: 2 + Math.random() * 4.5,
  speed: 14 + Math.random() * 30,
  phase: Math.random() * 7,
  hue: Math.random(),
});

/** Ce qui tombe sur la page : neige, ou de quoi fêter la saison. */
export const Particles: React.FC<{ kind: ParticleKind; count: number }> = ({ kind, count }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ kind, count });
  settings.current = { kind, count: Math.min(MOST, count) };

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const view = (canvas.getRootNode() as ShadowRoot).host?.parentElement ?? canvas.parentElement!;
    const particles: Particle[] = [];
    let last = performance.now();
    let frame = 0;

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (time - last < FRAME) return;
      const seconds = Math.min(0.1, (time - last) / 1000);
      last = time;
      const { clientWidth: width, clientHeight: height } = view;
      // Fenêtre réduite : la neige attend.
      if (width === 0) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const { kind: shape, count: wanted } = settings.current;
      while (particles.length < wanted) particles.push(born(width, height, true));
      particles.length = Math.min(particles.length, wanted);

      context.clearRect(0, 0, width, height);
      particles.forEach((particle, index) => {
        const swing = Math.sin(time / 900 + particle.phase);
        if (shape === 'fish') particle.x -= particle.speed * seconds * 1.6;
        else if (shape === 'note') particle.y -= particle.speed * seconds;
        else particle.y += particle.speed * seconds * (1 + particle.size / 6);
        particle.x += shape === 'fish' ? 0 : swing * 12 * seconds;
        const isGone = particle.y > height + 12 || particle.y < -14 || particle.x < -30 || particle.x > width + 30;
        if (isGone) {
          particles[index] = born(width, height, shape === 'fish');
          if (shape === 'fish') particles[index].x = width + 24;
          if (shape === 'note') particles[index].y = height + 10;
          return;
        }
        context.save();
        context.globalAlpha = 0.55 + 0.45 * Math.min(1, particle.size / 5);
        context.translate(particle.x, particle.y + (shape === 'fish' ? swing * 3 : 0));
        paint[shape](context, particle, time);
        context.restore();
      });
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
};
