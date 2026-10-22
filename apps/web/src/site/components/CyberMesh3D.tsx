"use client";

import { useEffect, useRef } from "react";

interface Point3D {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  color: string;
  size: number;
  pulseSpeed: number;
  pulsePhase: number;
}

export default function CyberMesh3D({
  className = "s-hero-mesh",
}: {
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.parentElement.clientWidth;
      height = canvas.parentElement.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    window.addEventListener("resize", handleResize);

    // Mouse tracking for 3D tilt
    let targetRotY = 0;
    let targetRotX = 0;
    let currentRotY = 0;
    let currentRotX = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / width - 0.5;
      const ny = (e.clientY - rect.top) / height - 0.5;
      targetRotY = nx * 0.45;
      targetRotX = -ny * 0.35;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // Generate 3D grid and constellation
    const points: Point3D[] = [];
    const COLS = 12;
    const ROWS = 7;
    const SPACING = 110;

    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const x = (i - COLS / 2) * SPACING;
        const y = (j - ROWS / 2) * SPACING * 0.65;
        const z = ((Math.sin(i * 0.6) + Math.cos(j * 0.6)) * 80) - 40;
        const isHighlight = (i + j) % 5 === 0;
        points.push({
          x,
          y,
          z,
          baseX: x,
          baseY: y,
          baseZ: z,
          color: isHighlight ? "#f59e0b" : "#00f0ff",
          size: isHighlight ? 3.5 : 2.2,
          pulseSpeed: 0.02 + Math.random() * 0.02,
          pulsePhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // Additional floating cyber telemetry particles
    for (let k = 0; k < 25; k++) {
      const x = (Math.random() - 0.5) * 1400;
      const y = (Math.random() - 0.5) * 700;
      const z = (Math.random() - 0.5) * 300;
      points.push({
        x,
        y,
        z,
        baseX: x,
        baseY: y,
        baseZ: z,
        color: k % 3 === 0 ? "#f59e0b" : "#00f0ff",
        size: 1.5 + Math.random() * 2,
        pulseSpeed: 0.03 + Math.random() * 0.03,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    let time = 0;
    const FOCAL_LENGTH = 550;

    const render = () => {
      time += 0.015;
      currentRotY += (targetRotY - currentRotY) * 0.06;
      currentRotX += (targetRotX - currentRotX) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.55;
      const cy = height * 0.5;

      const cosY = Math.cos(currentRotY + Math.sin(time * 0.4) * 0.08);
      const sinY = Math.sin(currentRotY + Math.sin(time * 0.4) * 0.08);
      const cosX = Math.cos(currentRotX + Math.cos(time * 0.3) * 0.05);
      const sinX = Math.sin(currentRotX + Math.cos(time * 0.3) * 0.05);

      // Project points
      const projected = points.map((p, idx) => {
        // Floating wave animation on Z
        const animZ = p.baseZ + Math.sin(time * 1.5 + p.baseX * 0.01 + p.baseY * 0.01) * 25;

        // Rotate Y
        const x1 = p.baseX * cosY + animZ * sinY;
        const z1 = animZ * cosY - p.baseX * sinY;

        // Rotate X
        const y2 = p.baseY * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.baseY * sinX + 650; // offset camera

        const scale = FOCAL_LENGTH / Math.max(z2, 100);
        const px = cx + x1 * scale;
        const py = cy + y2 * scale;

        p.pulsePhase += p.pulseSpeed;
        const pulse = 0.5 + 0.5 * Math.sin(p.pulsePhase);

        return {
          px,
          py,
          scale,
          z: z2,
          color: p.color,
          size: p.size * (0.8 + 0.4 * pulse) * scale,
          alpha: Math.min(Math.max((scale - 0.25) * 1.4, 0.1), 0.95),
          idx,
        };
      });

      // Draw connection lines
      ctx.lineWidth = 1;
      for (let i = 0; i < projected.length; i++) {
        const p1 = projected[i];
        if (p1.px < -100 || p1.px > width + 100 || p1.py < -100 || p1.py > height + 100) continue;

        for (let j = i + 1; j < projected.length; j++) {
          const p2 = projected[j];
          const dx = p1.px - p2.px;
          const dy = p1.py - p2.py;
          const dist = Math.hypot(dx, dy);

          // Connect nearby nodes
          if (dist < 135) {
            const lineAlpha = (1 - dist / 135) * p1.alpha * p2.alpha * 0.45;
            ctx.strokeStyle = p1.color === "#f59e0b" || p2.color === "#f59e0b"
              ? `rgba(245, 158, 11, ${lineAlpha})`
              : `rgba(0, 240, 255, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);
            ctx.stroke();
          }
        }
      }

      // Draw nodes with cyber glows
      for (const p of projected) {
        if (p.px < -50 || p.px > width + 50 || p.py < -50 || p.py > height + 50) continue;

        // Outer glow
        const glowGrad = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, p.size * 3.5);
        if (p.color === "#f59e0b") {
          glowGrad.addColorStop(0, `rgba(245, 158, 11, ${p.alpha * 0.8})`);
          glowGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
        } else {
          glowGrad.addColorStop(0, `rgba(0, 240, 255, ${p.alpha * 0.8})`);
          glowGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
        }
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.size * 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}
