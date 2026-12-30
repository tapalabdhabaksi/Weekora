import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

export interface FlockBirdsCanvasProps {
  /** Number of 3D birds in the flock. Default: 64 */
  count?: number;
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Bird3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  roll: number;
  wingPhase: number;
  wingSpeed: number;
  glideTimer: number;
  isGliding: boolean;
  scale: number;
  group: number;
  hueVariant: number; // 0: warm alabaster/pine, 1: misty sage/obsidian, 2: sunlit cream/slate
}

const LIGHT_DIR: Vec3 = (() => {
  const lx = 0.45;
  const ly = -0.75;
  const lz = -0.48;
  const len = Math.hypot(lx, ly, lz);
  return { x: lx / len, y: ly / len, z: lz / len };
})();

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function blendColor(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
  t: number,
  alpha: number
): string {
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/**
 * FlockBirdsCanvas
 * Flockwise-inspired 60fps 3D projected polygonal flocking birds across the full landing page.
 * Features articulated 3D flapping wings (inner + outer wingtip), tapered body, pointed beak,
 * fanned tail, directional facet shading, 3D yaw/pitch/roll banking, scroll-driven formation
 * morphing (swarm -> twin groups -> ribbon stream -> orbital ring -> dusk glide), scroll-velocity
 * wind boost, and cursor breeze interaction.
 */
export const FlockBirdsCanvas: React.FC<FlockBirdsCanvasProps> = ({
  count = 64,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    let dpr = 1;

    const pointer = { x: -9999, y: -9999, active: false };
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= 0 && pointer.y <= rect.height;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      scrollVelocity = clamp(scrollVelocity + delta * 0.14, -18, 18);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

    // Initialize 3D flock sweeping across the upper-right sky
    const birds: Bird3D[] = Array.from({ length: count }, (_, i) => {
      const t = i / Math.max(1, count - 1);
      // Depth z in [240 (near foreground) .. 980 (distant horizon)]
      const z = 260 + ((i * 173) % 700);
      const isHeroForeground = i % 15 === 0;
      const angle = -0.32 + (Math.random() - 0.5) * 0.55;
      const speed = 1.3 + Math.random() * 1.1;
      return {
        x: (t - 0.35) * w * 0.95 + (Math.random() - 0.5) * 180,
        y: (Math.random() - 0.65) * h * 0.55,
        z: isHeroForeground ? 235 + Math.random() * 75 : z,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        vz: (Math.random() - 0.5) * 0.45,
        roll: 0,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: 5.2 + Math.random() * 2.4,
        glideTimer: 1.4 + Math.random() * 3.2,
        isGliding: Math.random() < 0.22,
        scale: isHeroForeground ? 21.0 + Math.random() * 6.5 : 13.0 + Math.random() * 6.0,
        group: i % 2,
        hueVariant: i % 3,
      };
    });

    const fov = 560;

    // Project a 3D world point to 2D screen space
    const project = (p: Vec3, cx: number, cy: number): { x: number; y: number } => {
      const persp = fov / Math.max(120, p.z);
      return {
        x: cx + p.x * persp,
        y: cy + p.y * persp,
      };
    };

    const drawBird3D = (b: Bird3D, cx: number, cy: number) => {
      const speed = Math.hypot(b.vx, b.vy, b.vz) || 1;
      const fx = b.vx / speed;
      const fy = b.vy / speed;
      const fz = b.vz / speed;

      // World up = (0, -1, 0); compute right = normalize(forward x worldUp)
      let rx = fz;
      let ry = 0;
      let rz = -fx;
      const rLen = Math.hypot(rx, ry, rz);
      if (rLen < 0.001) {
        rx = 1;
        ry = 0;
        rz = 0;
      } else {
        rx /= rLen;
        rz /= rLen;
      }

      // up = right x forward
      let ux = ry * fz - rz * fy;
      let uy = rz * fx - rx * fz;
      let uz = rx * fy - ry * fx;

      // Apply banking roll around forward axis
      const cosR = Math.cos(b.roll);
      const sinR = Math.sin(b.roll);
      const rrx = rx * cosR + ux * sinR;
      const rry = ry * cosR + uy * sinR;
      const rrz = rz * cosR + uz * sinR;
      const uux = -rx * sinR + ux * cosR;
      const uuy = -ry * sinR + uy * cosR;
      const uuz = -rz * sinR + uz * cosR;

      const s = b.scale;
      const flapInner = b.isGliding ? -0.22 : Math.sin(b.wingPhase) * 0.62;
      const flapOuter = b.isGliding ? -0.34 : Math.sin(b.wingPhase - 0.58) * 1.42;

      // Transform local (lx, ly, lz) -> world Vec3
      const toWorld = (lx: number, ly: number, lz: number): Vec3 => ({
        x: b.x + (fx * lx + uux * ly + rrx * lz) * s,
        y: b.y + (fy * lx + uuy * ly + rry * lz) * s,
        z: b.z + (fz * lx + uuz * ly + rrz * lz) * s,
      });

      // Sculpted Flockwise 3D bird vertices
      const beak = toWorld(1.38, 0.02, 0);
      const neck = toWorld(0.55, -0.08, 0);
      const chest = toWorld(0.18, 0.16, 0);
      const tailBase = toWorld(-0.72, 0.03, 0);
      const tailL = toWorld(-1.38, -0.03, -0.36);
      const tailR = toWorld(-1.38, -0.03, 0.36);

      const shL = toWorld(0.28, 0.02, -0.18);
      const elbowL = toWorld(0.16, flapInner, -1.18);
      const tipL = toWorld(-0.62, flapOuter, -2.42);
      const trailL = toWorld(-0.46, flapInner * 0.42, -0.92);

      const shR = toWorld(0.28, 0.02, 0.18);
      const elbowR = toWorld(0.16, flapInner, 1.18);
      const tipR = toWorld(-0.62, flapOuter, 2.42);
      const trailR = toWorld(-0.46, flapInner * 0.42, 0.92);

      // Depth-based atmospheric opacity (closer = crisper, distant = soft mist)
      const depthNorm = clamp(1 - (b.z - 220) / 800, 0, 1);
      const baseAlpha = 0.18 + depthNorm * 0.48;

      // Palette per bird variant inspired by Flockwise (warm cream/sage upper + deep pine-obsidian underside)
      const darkRGB: [number, number, number] =
        b.hueVariant === 0
          ? [14, 30, 34]
          : b.hueVariant === 1
          ? [22, 43, 46]
          : [18, 34, 38];
      const lightRGB: [number, number, number] =
        b.hueVariant === 0
          ? [243, 236, 224]
          : b.hueVariant === 1
          ? [196, 218, 211]
          : [232, 221, 203];

      const drawFacet = (a: Vec3, p2: Vec3, c: Vec3, highlightBoost = 0) => {
        // Compute 3D face normal for directional sunlight shading
        const e1x = p2.x - a.x;
        const e1y = p2.y - a.y;
        const e1z = p2.z - a.z;
        const e2x = c.x - a.x;
        const e2y = c.y - a.y;
        const e2z = c.z - a.z;
        const nx = e1y * e2z - e1z * e2y;
        const ny = e1z * e2x - e1x * e2z;
        const nz = e1x * e2y - e1y * e2x;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const dot = (nx * LIGHT_DIR.x + ny * LIGHT_DIR.y + nz * LIGHT_DIR.z) / nLen;
        // Double-sided shading: upward-facing facets catch warm sunlight, underside stays deep pine-slate
        const lit = clamp(0.18 + Math.abs(dot) * 0.78 + highlightBoost, 0, 1);

        const pa = project(a, cx, cy);
        const pb = project(p2, cx, cy);
        const pc = project(c, cx, cy);

        ctx.fillStyle = blendColor(
          darkRGB[0],
          darkRGB[1],
          darkRGB[2],
          lightRGB[0],
          lightRGB[1],
          lightRGB[2],
          lit,
          baseAlpha
        );
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineTo(pc.x, pc.y);
        ctx.closePath();
        ctx.fill();
      };

      // Draw far wing first, then body & tail, then near wing
      const leftCloser = elbowL.z < elbowR.z;
      if (!leftCloser) {
        drawFacet(shL, elbowL, trailL, 0.05);
        drawFacet(elbowL, tipL, trailL, 0.12);
      } else {
        drawFacet(shR, elbowR, trailR, 0.05);
        drawFacet(elbowR, tipR, trailR, 0.12);
      }

      // Sleek tapered body + fanned tail
      drawFacet(beak, neck, chest, -0.15);
      drawFacet(neck, tailBase, chest, -0.2);
      drawFacet(tailBase, tailL, tailR, -0.05);

      if (leftCloser) {
        drawFacet(shL, elbowL, trailL, 0.08);
        drawFacet(elbowL, tipL, trailL, 0.15);
      } else {
        drawFacet(shR, elbowR, trailR, 0.08);
        drawFacet(elbowR, tipR, trailR, 0.15);
      }
    };

    // Static graceful 3D flock snapshot for prefers-reduced-motion
    if (prefersReduced) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const sorted = [...birds].sort((a, b) => b.z - a.z);
      for (const b of sorted) drawBird3D(b, w * 0.5, h * 0.5);
      return () => {
        ro.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener('scroll', onScroll);
      };
    }

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return;

      const t = now * 0.001;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollProgress = clamp(window.scrollY / maxScroll, 0, 1);

      // Decay scroll wind impulse smoothly
      scrollVelocity *= Math.pow(0.9, dt * 60);

      const perception = 175;
      const separationDist = 92;
      const cx = w * 0.5;
      const cy = h * 0.5;

      for (let i = 0; i < birds.length; i++) {
        const b = birds[i];

        let alignX = 0;
        let alignY = 0;
        let alignZ = 0;
        let cohX = 0;
        let cohY = 0;
        let cohZ = 0;
        let sepX = 0;
        let sepY = 0;
        let sepZ = 0;
        let neighbors = 0;

        for (let j = 0; j < birds.length; j++) {
          if (i === j) continue;
          const o = birds[j];
          const dx = o.x - b.x;
          const dy = o.y - b.y;
          const dz = o.z - b.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          if (distSq > 0 && distSq < perception * perception) {
            const dist = Math.sqrt(distSq);
            alignX += o.vx;
            alignY += o.vy;
            alignZ += o.vz;
            cohX += o.x;
            cohY += o.y;
            cohZ += o.z;
            neighbors++;

            if (dist < separationDist) {
              const inv = 1 / dist;
              sepX -= dx * inv;
              sepY -= dy * inv;
              sepZ -= dz * inv;
            }
          }
        }

        const prevVx = b.vx;

        if (neighbors > 0) {
          alignX /= neighbors;
          alignY /= neighbors;
          alignZ /= neighbors;
          cohX = cohX / neighbors - b.x;
          cohY = cohY / neighbors - b.y;
          cohZ = cohZ / neighbors - b.z;

          b.vx += (alignX - b.vx) * 0.032;
          b.vy += (alignY - b.vy) * 0.032;
          b.vz += (alignZ - b.vz) * 0.025;

          b.vx += cohX * 0.00018;
          b.vy += cohY * 0.00018;
          b.vz += cohZ * 0.00015;

          b.vx += sepX * 0.145;
          b.vy += sepY * 0.145;
          b.vz += sepZ * 0.12;
        }

        // Scroll-driven Flockwise formation target
        let targetX = 0;
        let targetY = 0;
        let targetZ = 520;

        if (scrollProgress < 0.22) {
          // Chapter 1 (Hero): Sweeping sunrise diagonal swarm toward upper-right
          targetX = w * (0.14 + 0.22 * Math.sin(t * 0.26));
          targetY = h * (-0.18 + 0.09 * Math.cos(t * 0.34));
          targetZ = 440 + 130 * Math.sin(t * 0.2 + b.group * 1.6);
        } else if (scrollProgress < 0.45) {
          // Chapter 2 (Destinations): Twin flanking groups framing the polaroids
          const side = b.group === 0 ? -1 : 1;
          targetX = side * w * (0.32 + 0.06 * Math.sin(t * 0.35 + side));
          targetY = h * (-0.06 + 0.14 * Math.cos(t * 0.28 + side * 1.4));
          targetZ = 520 + side * 110;
        } else if (scrollProgress < 0.68) {
          // Chapter 3 (Experiences): Flowing horizontal ribbon stream
          targetX = w * 0.36 * Math.sin(t * 0.32);
          targetY = h * (-0.12 + 0.12 * Math.sin(t * 0.55 + b.x * 0.003));
          targetZ = 480 + 140 * Math.cos(t * 0.25);
        } else if (scrollProgress < 0.86) {
          // Chapter 4 (Estimator): Wide orbital thermal ring around the simulator
          const orbitAngle = t * 0.42 + (i / birds.length) * Math.PI * 2;
          targetX = Math.cos(orbitAngle) * w * 0.38;
          targetY = Math.sin(orbitAngle) * h * 0.28;
          targetZ = 500 + Math.sin(orbitAngle) * 180;
        } else {
          // Chapter 5 (Journey & Footer): Calm dusk glide across the misty horizon
          targetX = w * 0.28 * Math.cos(t * 0.2);
          targetY = h * (-0.16 + 0.06 * Math.sin(t * 0.25));
          targetZ = 560 + 120 * Math.sin(t * 0.18);
        }

        b.vx += (targetX - b.x) * 0.00018;
        b.vy += (targetY - b.y) * 0.00022;
        b.vz += (targetZ - b.z) * 0.00016;

        // Scroll-velocity updraft/wind boost
        if (Math.abs(scrollVelocity) > 0.08) {
          b.vy -= scrollVelocity * 0.018;
          b.vx += scrollVelocity * 0.009;
        }

        // Mouse-following attraction: steer the 3D flock smoothly toward the cursor with wide spacing
        if (pointer.active) {
          const proj = project(b, cx, cy);
          const pdx = pointer.x - proj.x;
          const pdy = pointer.y - proj.y;
          const pDist = Math.hypot(pdx, pdy) || 1;
          // Spread birds into wide layered orbital rings around the pointer so they never bunch up
          const swirlAngle = t * 0.85 + i * 2.39996; // golden angle spread
          const orbitRadius = 95 + (i % 10) * 32;
          const desiredDx = pdx + Math.cos(swirlAngle) * orbitRadius;
          const desiredDy = pdy + Math.sin(swirlAngle) * orbitRadius;
          const pullStrength = pDist > 110 ? 0.00075 : 0.00028;
          b.vx += desiredDx * pullStrength;
          b.vy += desiredDy * pullStrength;
          // Keep staggered Z-depth layers around the cursor instead of collapsing onto one plane
          const desiredZ = 300 + (i % 8) * 65;
          b.vz += (desiredZ - b.z) * 0.00025;
        }

        // Soft 3D bounding volume
        const boundX = w * 0.58;
        const boundY = h * 0.48;
        if (b.x < -boundX) b.vx += 0.12;
        if (b.x > boundX) b.vx -= 0.12;
        if (b.y < -boundY) b.vy += 0.12;
        if (b.y > boundY) b.vy -= 0.12;
        if (b.z < 230) b.vz += 0.14;
        if (b.z > 940) b.vz -= 0.14;

        // Clamp 3D speed
        const maxSpeed = 3.1;
        const minSpeed = 1.25;
        const speed = Math.hypot(b.vx, b.vy, b.vz) || 0.001;
        if (speed > maxSpeed) {
          const inv = maxSpeed / speed;
          b.vx *= inv;
          b.vy *= inv;
          b.vz *= inv;
        } else if (speed < minSpeed) {
          const inv = minSpeed / speed;
          b.vx *= inv;
          b.vy *= inv;
          b.vz *= inv;
        }

        b.x += b.vx * dt * 60;
        b.y += b.vy * dt * 60;
        b.z += b.vz * dt * 60;

        // Smooth banking roll from lateral acceleration
        const targetRoll = clamp((b.vx - prevVx) * 5.5, -0.72, 0.72);
        b.roll = lerp(b.roll, targetRoll, clamp(dt * 5.5, 0, 1));

        // Flap / glide cycle
        b.glideTimer -= dt;
        if (b.glideTimer <= 0) {
          b.isGliding = !b.isGliding;
          b.glideTimer = b.isGliding ? 1.1 + Math.random() * 2.0 : 1.8 + Math.random() * 2.8;
        }
        if (!b.isGliding) {
          b.wingPhase += dt * b.wingSpeed * (0.85 + (speed / maxSpeed) * 0.45);
        }
      }

      // Painter's algorithm: sort back-to-front by z so near birds cleanly overlap far birds
      birds.sort((a, b) => b.z - a.z);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < birds.length; i++) {
        drawBird3D(birds[i], cx, cy);
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, [count, prefersReduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 w-full h-full ${className}`}
    />
  );
};

export default FlockBirdsCanvas;
