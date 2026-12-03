"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Scissors } from "lucide-react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
}

const CONFETTI_COLORS = ["#F9B21B", "#278449", "#0C4B32", "#34D399", "#FFFFFF", "#FDE047"];

export function GateLoader() {
  const [phase, setPhase] = useState<"closed" | "cutting" | "opening" | "done">("closed");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (phase !== "cutting") return;
    const timer = setTimeout(() => setPhase("opening"), 1300);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "opening") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Particle[] = [];
    const origins = [
      { x: canvas.width * 0.2, y: canvas.height * 0.55 },
      { x: canvas.width * 0.8, y: canvas.height * 0.55 },
      { x: canvas.width * 0.5, y: canvas.height * 0.45 },
    ];

    origins.forEach((origin) => {
      for (let i = 0; i < 45; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const speed = 6 + Math.random() * 11;
        particles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: 5 + Math.random() * 6,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          alpha: 1,
        });
      }
    });

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28; // gravity
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha = Math.max(0, p.alpha - 0.008);

        if (p.alpha > 0 && p.y < canvas.height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        }
      }

      if (alive) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    const timer = setTimeout(() => setPhase("done"), 3200);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [phase]);

  if (phase === "done") return null;

  const isCutting = phase === "cutting";
  const isOpening = phase === "opening";

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden [perspective:1600px]">
      {/* Left Gate - 3D Swing Open */}
      <div
        className={`absolute top-0 left-0 h-full w-1/2 bg-[#0C4B32] border-r border-[#F9B21B]/50 shadow-2xl origin-left transition-all duration-[2000ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto ${
          isOpening ? "[transform:rotateY(-105deg)] opacity-0" : "[transform:rotateY(0deg)] opacity-100"
        }`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_100%_50%,rgba(249,178,27,0.16),transparent_65%)]" />
      </div>

      {/* Right Gate - 3D Swing Open */}
      <div
        className={`absolute top-0 right-0 h-full w-1/2 bg-[#0C4B32] border-l border-[#F9B21B]/50 shadow-2xl origin-right transition-all duration-[2000ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto ${
          isOpening ? "[transform:rotateY(105deg)] opacity-0" : "[transform:rotateY(0deg)] opacity-100"
        }`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_0%_50%,rgba(249,178,27,0.16),transparent_65%)]" />
      </div>

      {/* Ceremonial Ribbon */}
      <div
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center pointer-events-none transition-opacity duration-500 ${
          isOpening ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Left Ribbon Half */}
        <div
          className={`h-7 sm:h-9 w-1/2 bg-gradient-to-b from-[#DC2626] via-[#EF4444] to-[#B91C1C] border-y-2 border-[#F9B21B] shadow-lg transition-all duration-1000 ease-out origin-left ${
            isCutting ? "-translate-x-8 rotate-3 opacity-80" : "translate-x-0 rotate-0"
          }`}
        />
        {/* Right Ribbon Half */}
        <div
          className={`h-7 sm:h-9 w-1/2 bg-gradient-to-b from-[#DC2626] via-[#EF4444] to-[#B91C1C] border-y-2 border-[#F9B21B] shadow-lg transition-all duration-1000 ease-out origin-right ${
            isCutting ? "translate-x-8 -rotate-3 opacity-80" : "translate-x-0 rotate-0"
          }`}
        />

        {/* Animated Scissors */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 flex items-center justify-center w-14 h-14 rounded-full bg-[#F9B21B] text-[#0C4B32] shadow-xl border-2 border-white transition-all duration-700 ${
            isCutting ? "scale-125 -rotate-45 opacity-100" : "scale-0 opacity-0"
          }`}
        >
          <Scissors className="w-7 h-7" />
        </div>
      </div>

      {/* Center Welcome & Enter Button */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-between py-16 sm:py-24 px-6 text-center transition-all duration-500 ${
          isOpening ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100 pointer-events-auto"
        }`}
      >
        <div>
          <Image
            src="/logo-khetivo-white.png"
            alt="Khetivo"
            width={720}
            height={216}
            priority
            className="h-44 sm:h-56 w-auto object-contain"
          />
        </div>

        <button
          type="button"
          disabled={isCutting}
          onClick={() => setPhase("cutting")}
          className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#F9B21B] hover:bg-[#e5a015] text-[#0C4B32] font-bold text-sm sm:text-base shadow-xl shadow-black/25 transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-80"
        >
          <span>{isCutting ? "Cutting Ribbon..." : "Enter Khetivo"}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Party Poppers / Confetti Canvas */}
      {isOpening && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}
    </div>
  );
}
