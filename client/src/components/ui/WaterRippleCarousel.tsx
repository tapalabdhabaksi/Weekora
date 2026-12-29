import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface Slide {
  title: string;
  caption?: string;
  location?: string;
  image?: string;
  palette?: [string, string, string];
}

export interface WaterRippleCarouselProps {
  slides?: Slide[];
  height?: string;
  duration?: number;
  autoplay?: number;
  ink?: string;
  className?: string;
  overlay?: React.ReactNode;
}

export const WEEKORA_RIPPLE_SLIDES: Slide[] = [
  {
    title: 'Above the Clouds',
    caption: 'Darjeeling · 2N · ₹6,800 per person',
    location: '27.04° N, 88.26° E',
    image:
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2000&q=85',
    palette: ['#101820', '#2b4558', '#d9b36c'],
  },
  {
    title: 'Glass Lake',
    caption: 'Shillong · 2N · ₹7,200 per person',
    location: '25.57° N, 91.89° E',
    image:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2000&q=85',
    palette: ['#0c1718', '#1f4440', '#c8b282'],
  },
  {
    title: 'Gold Valley',
    caption: 'Coorg · 2N · ₹6,400 per person',
    location: '12.33° N, 75.80° E',
    image:
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2000&q=85',
    palette: ['#15130f', '#3d3324', '#e5b869'],
  },
  {
    title: 'Snow Line',
    caption: 'Manali · 2N · ₹7,900 per person',
    location: '32.24° N, 77.18° E',
    image:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2000&q=85',
    palette: ['#0d131a', '#29394a', '#d8d4ca'],
  },
  {
    title: 'Blue Ridges',
    caption: 'Gangtok · 2N · ₹8,400 per person',
    location: '27.33° N, 88.61° E',
    image:
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=2000&q=85',
    palette: ['#0c1219', '#203347', '#b8c4cf'],
  },
  {
    title: 'Morning Fog',
    caption: 'Gokarna · 2N · ₹5,600 per person',
    location: '14.54° N, 74.31° E',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=85',
    palette: ['#0f1618', '#2a4146', '#d8c5a3'],
  },
];

const RIPPLE_VERT = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const RIPPLE_FRAG = `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform vec2 uScaleA;
  uniform vec2 uScaleB;
  uniform vec2 uCenter;
  uniform float uRadius;
  uniform float uProgress;
  uniform float uAspect;

  vec2 coverUv(vec2 uv, vec2 scale) {
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    vec2 diff = uv - uCenter;
    vec2 diffAspect = vec2(diff.x * uAspect, diff.y);
    float dist = length(diffAspect);

    float bandWidth = mix(0.14, 0.24, sin(uProgress * 3.14159265));
    float edge = dist - uRadius;

    // Smooth concentric water wave envelope around the expanding ring
    float envelope = exp(-(edge * edge) / (bandWidth * bandWidth * 0.35));
    float wave = sin(edge * 42.0 - uProgress * 10.0) * envelope;
    float fadeOut = 1.0 - smoothstep(0.78, 1.0, uProgress);
    float strength = 0.042 * fadeOut;

    vec2 dir = dist > 0.0001 ? normalize(diffAspect) : vec2(0.0);
    vec2 disp = vec2(dir.x / uAspect, dir.y) * wave * strength;

    // Subtle chromatic dispersion on the crest of the water ring
    vec2 dispR = disp * 1.12;
    vec2 dispB = disp * 0.88;

    vec2 uvA = coverUv(clamp(uv + disp, 0.001, 0.999), uScaleA);
    vec2 uvBR = coverUv(clamp(uv + dispR, 0.001, 0.999), uScaleB);
    vec2 uvBG = coverUv(clamp(uv + disp, 0.001, 0.999), uScaleB);
    vec2 uvBB = coverUv(clamp(uv + dispB, 0.001, 0.999), uScaleB);

    vec4 colA = texture2D(uTexA, uvA);
    vec4 colB = vec4(
      texture2D(uTexB, uvBR).r,
      texture2D(uTexB, uvBG).g,
      texture2D(uTexB, uvBB).b,
      1.0
    );

    float reveal = 1.0 - smoothstep(-bandWidth * 0.32, bandWidth * 0.32, edge);
    vec4 color = mix(colA, colB, reveal);

    // Specular caustic glint along the leading wave crest
    float glint = max(0.0, wave) * envelope * fadeOut * 0.14;
    color.rgb += vec3(0.95, 0.92, 0.85) * glint;

    gl_FragColor = color;
  }
`;

interface Layer {
  tex: WebGLTexture;
  width: number;
  height: number;
  ready: boolean;
}

function paintLandscape(slide: Slide, width = 1280, height = 800): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const [c0, c1, c2] = slide.palette ?? ['#0c1216', '#21363d', '#d9b36c'];

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, c0);
  sky.addColorStop(0.58, c1);
  sky.addColorStop(1, c2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Layered distant mountain silhouettes
  const layers = [
    { y: 0.56, amp: 58, freq: 0.0032, alpha: 0.35, color: c0 },
    { y: 0.67, amp: 44, freq: 0.0046, alpha: 0.58, color: c0 },
    { y: 0.78, amp: 30, freq: 0.0064, alpha: 0.85, color: '#090b0a' },
  ];

  layers.forEach((l, idx) => {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 16) {
      const y =
        height * l.y +
        Math.sin(x * l.freq + idx * 1.9) * l.amp +
        Math.cos(x * l.freq * 2.1 + idx) * (l.amp * 0.38);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.globalAlpha = l.alpha;
    ctx.fillStyle = l.color;
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  return canvas;
}

function coverScale(
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number
): [number, number] {
  const imgAspect = imgW / Math.max(1, imgH);
  const viewAspect = viewW / Math.max(1, viewH);
  if (viewAspect > imgAspect) {
    return [1, imgAspect / viewAspect];
  }
  return [viewAspect / imgAspect, 1];
}

function ringRadius(cx: number, cy: number, aspect: number): number {
  const corners: [number, number][] = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  let maxDist = 0;
  for (const [x, y] of corners) {
    const dx = (x - cx) * aspect;
    const dy = y - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxDist) maxDist = d;
  }
  return maxDist + 0.16;
}

const WR_CSS = `
.wr-root {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: #0a0c0b;
  user-select: none;
  touch-action: pan-y;
  outline: none;
}

.wr-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  cursor: pointer;
}

.wr-fallback-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: opacity 700ms cubic-bezier(0.22, 1, 0.36, 1);
}

.wr-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(10,12,11,0.58) 0%, rgba(10,12,11,0.12) 34%, rgba(10,12,11,0.34) 64%, rgba(10,12,11,0.88) 100%),
    radial-gradient(ellipse 85% 65% at 15% 88%, rgba(10,12,11,0.55) 0%, transparent 70%);
}

.wr-stage {
  position: relative;
  z-index: 20;
  height: 100%;
  max-width: 80rem;
  margin: 0 auto;
  padding: 6.5rem 1.25rem 2.25rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  pointer-events: none;
}

@media (min-width: 640px) {
  .wr-stage {
    padding: 7.5rem 2rem 2.75rem;
  }
}

@media (min-width: 1024px) {
  .wr-stage {
    padding: 8rem 2.5rem 3.25rem;
  }
}

.wr-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
}

.wr-copy {
  max-width: 42rem;
}

.wr-eyebrow {
  font-family: var(--font-mono, "JetBrains Mono", ui-monospace, monospace);
  font-size: 0.6875rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.78;
  margin-bottom: 0.75rem;
}

.wr-title {
  font-family: var(--font-editorial, "Instrument Serif", Georgia, serif);
  font-size: clamp(3rem, 7.2vw, 5.75rem);
  line-height: 0.94;
  letter-spacing: -0.025em;
  font-weight: 400;
  margin: 0;
  text-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
}

.wr-caption {
  margin-top: 0.85rem;
  font-size: 0.95rem;
  line-height: 1.6;
  opacity: 0.84;
  max-width: 34rem;
}

.wr-overlay {
  pointer-events: auto;
  margin-top: 1.75rem;
}

.wr-controls {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.wr-nav-btn {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  border: 1px solid rgba(250, 247, 242, 0.22);
  background: rgba(10, 12, 11, 0.42);
  backdrop-filter: blur(10px);
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 180ms ease, border-color 180ms ease, transform 180ms ease;
}

.wr-nav-btn:hover {
  background: rgba(250, 247, 242, 0.14);
  border-color: rgba(250, 247, 242, 0.48);
  transform: translateY(-1px);
}

.wr-nav-btn:active {
  transform: translateY(0);
}

.wr-counter {
  font-family: var(--font-mono, "JetBrains Mono", ui-monospace, monospace);
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  opacity: 0.78;
  min-width: 3.4rem;
  text-align: center;
}

.wr-footer-bar {
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(250, 247, 242, 0.12);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.wr-dots {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.wr-dot {
  position: relative;
  width: 2rem;
  height: 2px;
  background: rgba(250, 247, 242, 0.24);
  border: none;
  padding: 0;
  cursor: pointer;
  overflow: hidden;
  border-radius: 9999px;
}

.wr-dot-fill {
  position: absolute;
  inset: 0;
  background: #D9B36C;
  transform-origin: left center;
}

.wr-hint {
  font-family: var(--font-mono, "JetBrains Mono", ui-monospace, monospace);
  font-size: 0.6875rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.62;
}
`;

export const WaterRippleCarousel: React.FC<WaterRippleCarouselProps> = ({
  slides = WEEKORA_RIPPLE_SLIDES,
  height = '100svh',
  duration = 1850,
  autoplay = 6500,
  ink = '#FAF7F2',
  className = '',
  overlay,
}) => {
  const safeSlides = slides.length > 0 ? slides : WEEKORA_RIPPLE_SLIDES;
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [progress, setProgress] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const glRef = useRef<WebGLRenderingContext | null>(null);
  const progRef = useRef<WebGLProgram | null>(null);
  const layersRef = useRef<Layer[]>([]);
  const currentIdxRef = useRef(0);
  const nextIdxRef = useRef(0);
  const transitioningRef = useRef(false);
  const animStartRef = useRef(0);
  const centerRef = useRef<[number, number]>([0.5, 0.5]);
  const rafRef = useRef<number | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const autoplayStartRef = useRef<number>(Date.now());

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const triggerTransition = useCallback(
    (targetIdx: number, origin: [number, number] = [0.5, 0.5]) => {
      const count = safeSlides.length;
      const wrapped = ((targetIdx % count) + count) % count;
      if (wrapped === currentIdxRef.current && !transitioningRef.current) return;

      autoplayStartRef.current = Date.now();
      setProgress(0);

      if (reducedMotion || !glRef.current) {
        currentIdxRef.current = wrapped;
        nextIdxRef.current = wrapped;
        setActiveIndex(wrapped);
        return;
      }

      if (transitioningRef.current) {
        currentIdxRef.current = nextIdxRef.current;
      }
      nextIdxRef.current = wrapped;
      centerRef.current = origin;
      animStartRef.current = performance.now();
      transitioningRef.current = true;
      setActiveIndex(wrapped);
    },
    [reducedMotion, safeSlides.length]
  );

  // Initialize WebGL context, shaders, and slide textures
  useEffect(() => {
    if (reducedMotion) {
      setWebglReady(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      setWebglReady(false);
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, RIPPLE_VERT);
    const fs = compile(gl.FRAGMENT_SHADER, RIPPLE_FRAG);
    if (!vs || !fs) {
      setWebglReady(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      setWebglReady(false);
      return;
    }

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    glRef.current = gl;
    progRef.current = program;

    const createLayer = (slide: Slide): Layer => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      const fallback = paintLandscape(slide);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fallback);

      const layer: Layer = {
        tex,
        width: fallback.width,
        height: fallback.height,
        ready: true,
      };

      if (slide.image) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (glRef.current !== gl) return;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          layer.width = img.naturalWidth || img.width;
          layer.height = img.naturalHeight || img.height;
        };
        img.src = slide.image;
      }

      return layer;
    };

    layersRef.current = safeSlides.map(createLayer);
    setWebglReady(true);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    resize();
    window.addEventListener('resize', resize);

    const uTexA = gl.getUniformLocation(program, 'uTexA');
    const uTexB = gl.getUniformLocation(program, 'uTexB');
    const uScaleA = gl.getUniformLocation(program, 'uScaleA');
    const uScaleB = gl.getUniformLocation(program, 'uScaleB');
    const uCenter = gl.getUniformLocation(program, 'uCenter');
    const uRadius = gl.getUniformLocation(program, 'uRadius');
    const uProgress = gl.getUniformLocation(program, 'uProgress');
    const uAspect = gl.getUniformLocation(program, 'uAspect');

    const render = (now: number) => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      const aspect = w / Math.max(1, h);

      let t = 0;
      if (transitioningRef.current) {
        const raw = (now - animStartRef.current) / Math.max(250, duration);
        if (raw >= 1) {
          currentIdxRef.current = nextIdxRef.current;
          transitioningRef.current = false;
          t = 0;
        } else {
          // Ease-out cubic for natural water deceleration
          t = 1 - Math.pow(1 - Math.max(0, raw), 3);
        }
      }

      const layerA = layersRef.current[currentIdxRef.current] ?? layersRef.current[0];
      const layerB = layersRef.current[nextIdxRef.current] ?? layerA;

      if (layerA && layerB) {
        const [cx, cy] = centerRef.current;
        const maxR = ringRadius(cx, cy, aspect);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, layerA.tex);
        gl.uniform1i(uTexA, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, layerB.tex);
        gl.uniform1i(uTexB, 1);

        const sA = coverScale(layerA.width, layerA.height, w, h);
        const sB = coverScale(layerB.width, layerB.height, w, h);

        gl.uniform2f(uScaleA, sA[0], sA[1]);
        gl.uniform2f(uScaleB, sB[0], sB[1]);
        gl.uniform2f(uCenter, cx, cy);
        gl.uniform1f(uRadius, transitioningRef.current ? t * maxR : 0);
        gl.uniform1f(uProgress, transitioningRef.current ? t : 0);
        gl.uniform1f(uAspect, aspect);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      layersRef.current.forEach((l) => gl.deleteTexture(l.tex));
      layersRef.current = [];
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      glRef.current = null;
      progRef.current = null;
    };
  }, [duration, reducedMotion, safeSlides]);

  // Autoplay timer & progress bar
  useEffect(() => {
    if (!autoplay || autoplay <= 0 || safeSlides.length <= 1) return;
    autoplayStartRef.current = Date.now();

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - autoplayStartRef.current;
      const pct = Math.min(1, elapsed / autoplay);
      setProgress(pct);
      if (elapsed >= autoplay) {
        triggerTransition(currentIdxRef.current + 1, [0.58, 0.44]);
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [autoplay, safeSlides.length, triggerTransition]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      triggerTransition(currentIdxRef.current + 1, [0.72, 0.5]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      triggerTransition(currentIdxRef.current - 1, [0.28, 0.5]);
    }
  };

  // Pointer tap-to-ripple & horizontal swipe
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!start || !rootRef.current) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);

    const rect = rootRef.current.getBoundingClientRect();
    const ox = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const oy = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / Math.max(1, rect.height)));

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      triggerTransition(currentIdxRef.current + (dx < 0 ? 1 : -1), [ox, oy]);
    } else if (dist < 14 && Date.now() - start.time < 450) {
      triggerTransition(currentIdxRef.current + 1, [ox, oy]);
    }
  };

  const stopOverlayPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  const activeSlide = safeSlides[activeIndex] ?? safeSlides[0];

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Weekora featured weekend destinations"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`wr-root ${className}`}
      style={{ height, color: ink }}
    >
      <style>{WR_CSS}</style>

      {/* WebGL Water Ripple Surface */}
      {!reducedMotion && <canvas ref={canvasRef} className="wr-canvas" aria-hidden="true" />}

      {/* Reduced-motion / WebGL-unavailable graceful crossfade fallback */}
      {(reducedMotion || !webglReady) &&
        safeSlides.map((slide, idx) => (
          <img
            key={slide.title}
            src={slide.image}
            alt={slide.title}
            className="wr-fallback-img"
            style={{ opacity: idx === activeIndex ? 1 : 0 }}
          />
        ))}

      <div className="wr-scrim" aria-hidden="true" />

      {/* Editorial Foreground Stage */}
      <div className="wr-stage">
        <div className="wr-meta-row">
          <div className="wr-copy">
            <p className="wr-eyebrow">
              WEEKORA · {activeSlide.location ?? 'WEEKEND TRAVEL STUDIO'}
            </p>
            <h1 className="wr-title">{activeSlide.title}</h1>
            {activeSlide.caption && <p className="wr-caption">{activeSlide.caption}</p>}

            {overlay && (
              <div
                className="wr-overlay"
                onPointerDown={stopOverlayPointer}
                onPointerUp={stopOverlayPointer}
              >
                {overlay}
              </div>
            )}
          </div>

          <div
            className="wr-controls"
            onPointerDown={stopOverlayPointer}
            onPointerUp={stopOverlayPointer}
          >
            <button
              type="button"
              className="wr-nav-btn"
              aria-label="Previous destination"
              onClick={() => triggerTransition(currentIdxRef.current - 1, [0.25, 0.52])}
            >
              ←
            </button>
            <span className="wr-counter">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(safeSlides.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              className="wr-nav-btn"
              aria-label="Next destination"
              onClick={() => triggerTransition(currentIdxRef.current + 1, [0.75, 0.52])}
            >
              →
            </button>
          </div>
        </div>

        <div className="wr-footer-bar">
          <div
            className="wr-dots"
            onPointerDown={stopOverlayPointer}
            onPointerUp={stopOverlayPointer}
          >
            {safeSlides.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                className="wr-dot"
                aria-label={`View ${slide.title}`}
                aria-current={idx === activeIndex ? 'true' : undefined}
                onClick={() => triggerTransition(idx, [0.5, 0.5])}
              >
                <span
                  className="wr-dot-fill"
                  style={{
                    transform:
                      idx === activeIndex
                        ? `scaleX(${Math.max(0.08, progress)})`
                        : idx < activeIndex
                          ? 'scaleX(1)'
                          : 'scaleX(0)',
                    opacity: idx === activeIndex ? 1 : idx < activeIndex ? 0.55 : 0,
                  }}
                />
              </button>
            ))}
          </div>

          <span className="wr-hint">TAP ANYWHERE TO RIPPLE · ← / → TO EXPLORE</span>
        </div>
      </div>
    </div>
  );
};
