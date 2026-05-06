"use client";

import { motion } from "framer-motion";
import { useEffect, useRef } from "react";

type Point = { x: number; y: number };

interface WaveLayer {
  offset: number;
  amplitude: number;
  frequency: number;
  speed: number;
  color: string;
  opacity: number;
  lineWidth: number;
  glow: number;
}

export interface WaveBackgroundProps {
  palette?: [number, number, number][];
  speed?: number;
  mouseStrength?: number;
  className?: string;
}

const DEFAULT_PALETTE: [number, number, number][] = [
  [139, 92, 246],
  [109, 40, 217],
  [196, 181, 253],
  [91, 33, 182],
  [167, 139, 250],
];

export function WaveBackground({
  palette = DEFAULT_PALETTE,
  speed = 1,
  mouseStrength = 1,
  className = "",
}: WaveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef<Point>({ x: 0, y: 0 });
  const targetRef = useRef<Point>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let time = 0;

    const buildLayers = (_w: number, h: number): WaveLayer[] => {
      const p = palette;
      return [
        {
          offset: 0,
          amplitude: h * 0.13,
          frequency: 0.0028,
          speed: 0.0018 * speed,
          color: `rgb(${(p[0] ?? DEFAULT_PALETTE[0]!).join(",")})`,
          opacity: 0.55,
          lineWidth: 2.0,
          glow: 28,
        },
        {
          offset: Math.PI * 0.6,
          amplitude: h * 0.17,
          frequency: 0.0022,
          speed: 0.0014 * speed,
          color: `rgb(${(p[1] ?? DEFAULT_PALETTE[1]!).join(",")})`,
          opacity: 0.38,
          lineWidth: 1.6,
          glow: 22,
        },
        {
          offset: Math.PI * 1.2,
          amplitude: h * 0.1,
          frequency: 0.0035,
          speed: 0.0022 * speed,
          color: `rgb(${(p[2] ?? DEFAULT_PALETTE[2]!).join(",")})`,
          opacity: 0.3,
          lineWidth: 1.2,
          glow: 18,
        },
        {
          offset: Math.PI * 1.7,
          amplitude: h * 0.14,
          frequency: 0.0019,
          speed: 0.001 * speed,
          color: `rgb(${(p[3] ?? DEFAULT_PALETTE[3]!).join(",")})`,
          opacity: 0.22,
          lineWidth: 1.0,
          glow: 14,
        },
        {
          offset: Math.PI * 0.3,
          amplitude: h * 0.09,
          frequency: 0.0042,
          speed: 0.0026 * speed,
          color: `rgb(${(p[4] ?? DEFAULT_PALETTE[4]!).join(",")})`,
          opacity: 0.18,
          lineWidth: 0.8,
          glow: 10,
        },
      ];
    };

    const smoothing = 0.08;
    const influence = 180 * mouseStrength;
    const mouseForce = 55 * mouseStrength;

    let layers: WaveLayer[] = [];

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      layers = buildLayers(w, h);
      const center = { x: w / 2, y: h / 2 };
      mouseRef.current = { ...center };
      targetRef.current = { ...center };
    };

    resize();

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onMouseLeave = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      targetRef.current = { x: w / 2, y: h / 2 };
    };

    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseleave", onMouseLeave);

    const drawLayer = (layer: WaveLayer, w: number, h: number) => {
      ctx.save();
      ctx.beginPath();

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      for (let x = 0; x <= w; x += 3) {
        const dx = x - mx;
        const dy = h / 2 - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const inf = Math.max(0, 1 - dist / influence);
        const mfx =
          inf * mouseForce * Math.sin(time * 0.0008 + x * 0.012 + layer.offset);

        const y =
          h / 2 +
          Math.sin(x * layer.frequency + time * layer.speed + layer.offset) *
            layer.amplitude +
          Math.sin(x * layer.frequency * 0.38 + time * layer.speed * 1.4) *
            (layer.amplitude * 0.42) +
          mfx;

        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.lineWidth = layer.lineWidth;
      ctx.strokeStyle = layer.color;
      ctx.globalAlpha = layer.opacity;
      ctx.shadowBlur = layer.glow;
      ctx.shadowColor = layer.color;
      ctx.stroke();
      ctx.restore();
    };

    const animate = () => {
      time++;

      mouseRef.current.x +=
        (targetRef.current.x - mouseRef.current.x) * smoothing;
      mouseRef.current.y +=
        (targetRef.current.y - mouseRef.current.y) * smoothing;

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "hsl(240 20% 5%)");
      bg.addColorStop(1, "hsl(250 18% 7%)");
      ctx.fillStyle = bg;
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.fillRect(0, 0, w, h);

      for (const layer of layers) drawLayer(layer, w, h);

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      resize();
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      ro.disconnect();
    };
  }, [palette, speed, mouseStrength]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2, ease: "easeInOut" }}
      className={`relative h-full w-full overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </motion.div>
  );
}

export function LoginWaveBackground(
  props: Omit<WaveBackgroundProps, "palette">
) {
  return (
    <WaveBackground
      palette={[
        [139, 92, 246],
        [109, 40, 217],
        [196, 181, 253],
        [91, 33, 182],
        [167, 139, 250],
      ]}
      speed={0.85}
      mouseStrength={0.9}
      {...props}
    />
  );
}
