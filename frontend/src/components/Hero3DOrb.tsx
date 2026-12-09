import React, { useEffect, useRef } from 'react';

interface Point3D {
  x: number;
  y: number;
  z: number;
  color: string;
  size: number;
  label?: string;
}

export const Hero3DOrb: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ rx: 0.25, ry: 0.35, targetRx: 0.25, targetRy: 0.35 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let angle = 0;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(260, Math.floor(rect.width * dpr));
      canvas.height = Math.max(220, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Pre-generate 3D ring particles + 3 hero agent satellites
    const ringParticles: { r: number; theta: number; tiltX: number; tiltZ: number; color: string; size: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const ring = i % 3;
      ringParticles.push({
        r: 72 + ring * 24,
        theta: (i / 20) * Math.PI * 2,
        tiltX: ring === 0 ? 0.45 : ring === 1 ? -0.55 : 0.15,
        tiltZ: ring === 0 ? 0.2 : ring === 1 ? -0.35 : 0.75,
        color: ring === 0 ? '#60a5fa' : ring === 1 ? '#a78bfa' : '#fbbf24',
        size: 1.8 + (i % 3) * 0.7,
      });
    }

    const agents = [
      { label: 'MASTERMIND', color: '#3b82f6', glow: 'rgba(59,130,246,0.55)', r: 96, speed: 1.0, phase: 0, tilt: 0.42 },
      { label: 'WORKHORSE', color: '#8b5cf6', glow: 'rgba(139,92,246,0.55)', r: 108, speed: 0.85, phase: 2.1, tilt: -0.48 },
      { label: "DEVIL'S ADVOCATE", color: '#f59e0b', glow: 'rgba(245,158,11,0.55)', r: 92, speed: 1.15, phase: 4.2, tilt: 0.18 },
    ];

    const rotate3D = (x: number, y: number, z: number, rx: number, ry: number): [number, number, number] => {
      // Rotate around Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = x * cosY + z * sinY;
      const z1 = -x * sinY + z * cosY;
      // Rotate around X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      return [x1, y2, z2];
    };

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const fov = 340;

      ctx.clearRect(0, 0, w, h);

      if (!reducedMotion) {
        angle += 0.012;
      }
      pointerRef.current.rx += (pointerRef.current.targetRx - pointerRef.current.rx) * 0.06;
      pointerRef.current.ry += (pointerRef.current.targetRy - pointerRef.current.ry) * 0.06;

      const rotX = pointerRef.current.rx;
      const rotY = pointerRef.current.ry + angle * 0.35;

      // Ambient center core glow
      const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78);
      coreGrad.addColorStop(0, 'rgba(139, 92, 246, 0.45)');
      coreGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.14)');
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.fill();

      const drawPoints: (Point3D & { px: number; py: number; scale: number; glow?: string })[] = [];

      // Ring particles
      for (const p of ringParticles) {
        const t = p.theta + angle * 0.55;
        const lx = Math.cos(t) * p.r;
        const ly = Math.sin(t) * p.r * Math.sin(p.tiltX);
        const lz = Math.sin(t) * p.r * Math.cos(p.tiltX);
        const [x, y, z] = rotate3D(lx, ly, lz, rotX + p.tiltZ, rotY);
        const scale = fov / (fov + z + 140);
        drawPoints.push({
          x,
          y,
          z,
          px: cx + x * scale,
          py: cy + y * scale,
          scale,
          color: p.color,
          size: p.size * scale,
        });
      }

      // Agent satellites
      const agentProj: { px: number; py: number; z: number; color: string; glow: string; label: string; scale: number }[] = [];
      for (const ag of agents) {
        const t = ag.phase + angle * ag.speed;
        const lx = Math.cos(t) * ag.r;
        const ly = Math.sin(t) * ag.r * Math.sin(ag.tilt);
        const lz = Math.sin(t) * ag.r * Math.cos(ag.tilt);
        const [x, y, z] = rotate3D(lx, ly, lz, rotX, rotY);
        const scale = fov / (fov + z + 140);
        const px = cx + x * scale;
        const py = cy + y * scale;
        agentProj.push({ px, py, z, color: ag.color, glow: ag.glow, label: ag.label, scale });
      }

      // Draw connecting lines from center core & triangle edges between the 3 agents
      ctx.lineWidth = 1;
      for (let i = 0; i < agentProj.length; i++) {
        const a = agentProj[i];
        const b = agentProj[(i + 1) % agentProj.length];
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();

        ctx.strokeStyle = a.glow;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(a.px, a.py);
        ctx.stroke();
      }

      // Sort back-to-front by Z
      drawPoints.sort((a, b) => b.z - a.z);
      for (const pt of drawPoints) {
        ctx.globalAlpha = Math.max(0.25, Math.min(0.95, pt.scale));
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, Math.max(1, pt.size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Center Agent CEO Core Sphere
      const sphereGrad = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 20);
      sphereGrad.addColorStop(0, '#e0e7ff');
      sphereGrad.addColorStop(0.45, '#7c3aed');
      sphereGrad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();

      // Draw 3 Agent Nodes sorted by Z
      agentProj.sort((a, b) => b.z - a.z);
      for (const ag of agentProj) {
        const radius = 8.5 * ag.scale;
        ctx.shadowColor = ag.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = ag.color;
        ctx.beginPath();
        ctx.arc(ag.px, ag.py, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#f8fafc';
        ctx.font = `600 ${Math.max(9, Math.round(10 * ag.scale))}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(ag.label, ag.px, ag.py - radius - 7);
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerRef.current.targetRy = nx * 1.1;
    pointerRef.current.targetRx = -ny * 0.9;
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        pointerRef.current.targetRx = 0.25;
        pointerRef.current.targetRy = 0.35;
      }}
      className="relative h-60 w-full cursor-grab active:cursor-grabbing sm:h-64"
      aria-label="Interactive 3D Multi-Agent Neural Orbit"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
};
