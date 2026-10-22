"use client";

import { useState, useRef, type ReactNode, type MouseEvent } from "react";

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  glowColor?: "cyan" | "amber";
  intensity?: number;
}

export default function TiltCard3D({
  children,
  className = "",
  glowColor = "cyan",
  intensity = 15,
}: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState("perspective(1000px) rotateX(0deg) rotateY(0deg)");
  const [glare, setGlare] = useState<{ x: number; y: number; opacity: number }>({
    x: 50,
    y: 50,
    opacity: 0,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -intensity;
    const rotY = ((x - centerX) / centerX) * intensity;

    setTransform(`perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`);
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.35,
    });
  };

  const handleMouseLeave = () => {
    setTransform("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)");
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  const glareGradient =
    glowColor === "amber"
      ? `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(245, 158, 11, ${glare.opacity}), transparent 65%)`
      : `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(0, 240, 255, ${glare.opacity}), transparent 65%)`;

  return (
    <div
      ref={cardRef}
      className={`s-tilt-card ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transformStyle: "preserve-3d",
        transition: "transform 0.12s ease-out, box-shadow 0.25s ease-out",
        position: "relative",
      }}
    >
      <div
        className="s-tilt-glare"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background: glareGradient,
          pointerEvents: "none",
          borderRadius: "inherit",
          zIndex: 2,
          transition: "opacity 0.2s ease-out",
        }}
      />
      <div style={{ position: "relative", zIndex: 1, transform: "translateZ(12px)" }}>
        {children}
      </div>
    </div>
  );
}
