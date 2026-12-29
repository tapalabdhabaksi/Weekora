import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Square, RotateCcw, Volume2, VolumeX } from 'lucide-react';

export type GlyphMoundVariant = 'glyph' | 'dots';

type EnginePhase =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'done'
  | 'clearing';

export interface GlyphMoundVoiceInputProps {
  variant?: GlyphMoundVariant;
  phrase?: string;
  placeholder?: string;
  listeningLabel?: string;
  confirmationSpeech?: string;
  autoPlay?: boolean;
  height?: number | 'auto' | string;
  className?: string;
  onTranscript?: (transcript: string) => void;
}

interface StreamParticle {
  id: number;
  char: string;
  t: number;
  speed: number;
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
  size: number;
  alpha: number;
}

// Minimal Web Speech API type declarations for strict TypeScript builds
interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  onresult:
    | ((this: SpeechRecognitionLike, ev: SpeechRecognitionEventLike) => void)
    | null;
  onerror:
    | ((
        this: SpeechRecognitionLike,
        ev: SpeechRecognitionErrorEventLike,
      ) => void)
    | null;
  onend: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

const GLYPH_POOL = '.,:;+*=#%@·°×~^';
const DEFAULT_PHRASE =
  'Plan a 2-night Darjeeling weekend for 5\u00a0friends under ₹35,000, with Tiger\u00a0Hill sunrise and auto-split expenses.';
const DEFAULT_CONFIRMATION =
  'Got it! Ready to plan your weekend getaway.';

function cubicBezier(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number {
  const inv = 1 - t;
  return (
    inv * inv * inv * p0 +
    3 * inv * inv * t * p1 +
    3 * inv * t * t * p2 +
    t * t * t * p3
  );
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithSpeech;
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function pickNaturalEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredPatterns = [
    /Google.*English/i,
    /Natural.*English/i,
    /Samantha/i,
    /Aria/i,
    /Neerja/i,
    /en-IN/i,
    /en-US/i,
    /en-GB/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith('en') &&
        (pattern.test(v.name) || pattern.test(v.lang)),
    );
    if (match) return match;
  }

  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? voices[0] ?? null
  );
}

function playSoftChime(kind: 'start' | 'stop') {
  try {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    if (kind === 'start') {
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.11); // E5
    } else {
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(440.0, now + 0.12); // A4
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore audio errors in restricted or headless environments
  }
}

export const GlyphMoundVoiceInput: React.FC<GlyphMoundVoiceInputProps> = ({
  variant = 'glyph',
  phrase = DEFAULT_PHRASE,
  placeholder = 'Tap the mic and describe your weekend…',
  listeningLabel = 'Listening to your trip…',
  confirmationSpeech = DEFAULT_CONFIRMATION,
  autoPlay = false,
  height = 'auto',
  className = '',
  onTranscript,
}) => {
  const demoWords = useMemo(
    () => phrase.trim().split(/\s+/).filter(Boolean),
    [phrase],
  );

  const [phase, setPhase] = useState<EnginePhase>('idle');
  const [displayedWords, setDisplayedWords] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [isLiveMic, setIsLiveMic] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<EnginePhase>(phase);
  const variantRef = useRef<GlyphMoundVariant>(variant);
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  const particlesRef = useRef<StreamParticle[]>([]);
  const nextParticleIdRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const onTranscriptRef = useRef(onTranscript);
  const userInteractedRef = useRef<boolean>(false);

  // Live speech recognition & Web Audio mic analyser refs
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const liveTranscriptRef = useRef<string>('');
  const lastWordCountRef = useRef<number>(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const analyserDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const micLevelRef = useRef<number>(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    variantRef.current = variant;
  }, [variant]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  // Preload speech synthesis voices when available
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const handleVoicesChanged = () => {
      window.speechSynthesis.getVoices();
    };
    handleVoicesChanged();
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.(
        'voiceschanged',
        handleVoicesChanged,
      );
    };
  }, []);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const stopMicAnalyser = useCallback(() => {
    analyserRef.current = null;
    analyserDataRef.current = null;
    micLevelRef.current = 0;

    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }

    if (micAudioCtxRef.current) {
      const ctx = micAudioCtxRef.current;
      micAudioCtxRef.current = null;
      void ctx.close().catch(() => {});
    }
  }, []);

  const startMicAnalyser = useCallback(async () => {
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        return;
      }
      const AudioCtx = getAudioContextCtor();
      if (!AudioCtx) return;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // If user already stopped listening while awaiting permission, release immediately
      if (phaseRef.current !== 'listening') {
        for (const track of stream.getTracks()) track.stop();
        return;
      }

      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      micStreamRef.current = stream;
      micAudioCtxRef.current = ctx;
      analyserRef.current = analyser;
      analyserDataRef.current = new Uint8Array(
        new ArrayBuffer(analyser.frequencyBinCount),
      );
    } catch {
      // Non-fatal: SpeechRecognition may still work or fallback handles it
    }
  }, []);

  const stopSpeechOutput = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setIsSpeaking(false);
    setPhase((prev) => (prev === 'speaking' ? 'done' : prev));
  }, []);

  const speakText = useCallback(
    (text: string, options?: { force?: boolean }) => {
      if (!text.trim()) return;
      if (isMuted && !options?.force) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setStatusNote('Voice playback not supported in this browser');
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const voice = pickNaturalEnglishVoice();
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = 'en-IN';
        }
        utterance.rate = 0.98;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          setIsSpeaking(true);
          setPhase('speaking');
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          setPhase((prev) => (prev === 'speaking' ? 'done' : prev));
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setPhase((prev) => (prev === 'speaking' ? 'done' : prev));
        };

        setIsSpeaking(true);
        setPhase('speaking');
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isMuted],
  );

  const spawnWordParticles = useCallback((word: string) => {
    const canvas = canvasRef.current;
    const width = canvas ? canvas.clientWidth || 360 : 360;
    const h = canvas ? canvas.clientHeight || 140 : 140;
    const count = Math.min(Math.max(word.length, 3), 7);

    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * width * 0.36;
      const p0x = width * 0.5 + spreadX;
      const p0y = h * 0.72 - Math.random() * 16;
      const p1x = p0x + (Math.random() - 0.5) * 90;
      const p1y = h * 0.42;
      const p2x = width * 0.5 + (Math.random() - 0.5) * width * 0.55;
      const p2y = h * 0.16;
      const p3x = width * 0.5 + (Math.random() - 0.5) * width * 0.62;
      const p3y = 6 + Math.random() * 10;

      const ch =
        word[i % word.length] ||
        GLYPH_POOL[Math.floor(Math.random() * GLYPH_POOL.length)];

      particlesRef.current.push({
        id: nextParticleIdRef.current++,
        char: ch,
        t: 0,
        speed: 0.022 + Math.random() * 0.016,
        p0x,
        p0y,
        p1x,
        p1y,
        p2x,
        p2y,
        p3x,
        p3y,
        size: 10 + Math.random() * 2.5,
        alpha: 0.85 + Math.random() * 0.15,
      });
    }
  }, []);

  const startDemoDictation = useCallback(
    (note?: string) => {
      clearAllTimers();
      setIsLiveMic(false);
      if (note) setStatusNote(note);
      setDisplayedWords([]);
      lastWordCountRef.current = 0;
      setPhase('listening');

      const baseDelay = 340;
      const stepMs = 145;

      demoWords.forEach((word, index) => {
        scheduleTimer(() => {
          spawnWordParticles(word);
          setDisplayedWords(demoWords.slice(0, index + 1));
        }, baseDelay + index * stepMs);
      });

      const totalStreamMs = baseDelay + demoWords.length * stepMs + 280;
      scheduleTimer(() => {
        setPhase('thinking');
        scheduleTimer(() => {
          setPhase('done');
          if (userInteractedRef.current) {
            const fullPhrase = demoWords.join(' ');
            onTranscriptRef.current?.(fullPhrase);
            if (!isMuted) {
              speakText(confirmationSpeech);
            }
          }
        }, 550);
      }, totalStreamMs);
    },
    [
      clearAllTimers,
      confirmationSpeech,
      demoWords,
      isMuted,
      scheduleTimer,
      spawnWordParticles,
      speakText,
    ],
  );

  const finalizeLiveRecognition = useCallback(
    (spoken: string) => {
      stopMicAnalyser();
      setIsLiveMic(false);
      const trimmed = spoken.trim();
      if (!trimmed) {
        setPhase('idle');
        setStatusNote('Didn’t catch that — tap Speak to try again');
        return;
      }

      playSoftChime('stop');
      setPhase('thinking');
      scheduleTimer(() => {
        setPhase('done');
        onTranscriptRef.current?.(trimmed);
        if (!isMuted) {
          speakText(confirmationSpeech);
        }
      }, 420);
    },
    [confirmationSpeech, isMuted, scheduleTimer, speakText, stopMicAnalyser],
  );

  const startRealVoiceListening = useCallback(() => {
    userInteractedRef.current = true;
    clearAllTimers();
    stopSpeechOutput();
    setStatusNote(null);

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor) {
      playSoftChime('start');
      startDemoDictation('Demo mode · Browser mic speech unsupported');
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      liveTranscriptRef.current = '';
      lastWordCountRef.current = 0;
      setDisplayedWords([]);
      setIsLiveMic(true);
      setPhase('listening');
      playSoftChime('start');
      void startMicAnalyser();

      let fellBackToDemo = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res?.[0]?.transcript) {
            combined += res[0].transcript;
          }
        }
        const cleaned = combined.trim();
        liveTranscriptRef.current = cleaned;
        const nextWords = cleaned.split(/\s+/).filter(Boolean);

        if (nextWords.length > lastWordCountRef.current) {
          for (let i = lastWordCountRef.current; i < nextWords.length; i++) {
            spawnWordParticles(nextWords[i]);
          }
          lastWordCountRef.current = nextWords.length;
        }
        setDisplayedWords(nextWords);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed' ||
          event.error === 'audio-capture'
        ) {
          fellBackToDemo = true;
          stopMicAnalyser();
          recognitionRef.current = null;
          startDemoDictation('Mic permission unavailable · Playing demo');
        } else if (event.error === 'no-speech') {
          setStatusNote('No speech detected — tap Speak to try again');
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        if (fellBackToDemo) return;
        finalizeLiveRecognition(liveTranscriptRef.current);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      stopMicAnalyser();
      startDemoDictation('Demo mode · Could not start microphone');
    }
  }, [
    clearAllTimers,
    finalizeLiveRecognition,
    spawnWordParticles,
    startDemoDictation,
    startMicAnalyser,
    stopMicAnalyser,
    stopSpeechOutput,
  ]);

  const stopListening = useCallback(() => {
    clearAllTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        finalizeLiveRecognition(liveTranscriptRef.current);
      }
      return;
    }

    // Demo fallback stop
    playSoftChime('stop');
    setPhase('thinking');
    scheduleTimer(() => {
      setDisplayedWords((prev) => (prev.length === 0 ? demoWords : prev));
      setPhase('done');
      onTranscriptRef.current?.(demoWords.join(' '));
    }, 380);
  }, [clearAllTimers, demoWords, finalizeLiveRecognition, scheduleTimer]);

  const clearAndRestart = useCallback(() => {
    userInteractedRef.current = true;
    clearAllTimers();
    stopSpeechOutput();
    setPhase('clearing');
    scheduleTimer(() => {
      setDisplayedWords([]);
      startRealVoiceListening();
    }, 280);
  }, [clearAllTimers, scheduleTimer, startRealVoiceListening, stopSpeechOutput]);

  const handlePrimaryAction = useCallback(() => {
    if (phase === 'listening') {
      stopListening();
    } else if (phase === 'done' || phase === 'speaking') {
      clearAndRestart();
    } else if (phase === 'idle') {
      startRealVoiceListening();
    }
  }, [phase, stopListening, clearAndRestart, startRealVoiceListening]);

  const handleListenToggle = useCallback(() => {
    userInteractedRef.current = true;
    clearAllTimers();

    if (isSpeaking) {
      stopSpeechOutput();
      return;
    }

    if (phase === 'listening') {
      stopListening();
    }

    setIsMuted(false);
    setStatusNote(null);

    const textToSpeak =
      displayedWords.length > 0 ? displayedWords.join(' ') : phrase;
    if (displayedWords.length === 0) {
      setDisplayedWords(demoWords);
    }
    speakText(textToSpeak, { force: true });
  }, [
    clearAllTimers,
    demoWords,
    displayedWords,
    isSpeaking,
    phase,
    phrase,
    speakText,
    stopListening,
    stopSpeechOutput,
  ]);

  // Optional gentle visual demo preview on mount; stops cleanly if user interacts
  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setTimeout(() => {
      if (!userInteractedRef.current) {
        startDemoDictation();
      }
    }, 650);
    return () => {
      window.clearTimeout(id);
    };
  }, [autoPlay, startDemoDictation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      stopMicAnalyser();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearAllTimers, stopMicAnalyser]);

  // Shimmering monospace glyph / dot mound + Bezier-streaming particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const render = (now: number) => {
      const t = (now - startTime) * 0.001;
      const w = canvas.clientWidth || 360;
      const h = canvas.clientHeight || 136;

      ctx.clearRect(0, 0, w, h);

      const currentPhase = phaseRef.current;
      const currentVariant = variantRef.current;
      const speakingNow = isSpeakingRef.current;

      // Sample live microphone volume if analyser is active
      let targetMicBoost = 0;
      if (
        currentPhase === 'listening' &&
        analyserRef.current &&
        analyserDataRef.current
      ) {
        analyserRef.current.getByteTimeDomainData(analyserDataRef.current);
        let sumSq = 0;
        const arr = analyserDataRef.current;
        for (let i = 0; i < arr.length; i++) {
          const normalized = (arr[i] - 128) / 128;
          sumSq += normalized * normalized;
        }
        const rms = Math.sqrt(sumSq / arr.length);
        targetMicBoost = Math.min(1.1, rms * 4.5);
      }
      micLevelRef.current += (targetMicBoost - micLevelRef.current) * 0.22;

      const speechPulse = speakingNow
        ? 0.25 * (0.5 + 0.5 * Math.sin(t * 11.5)) +
          0.15 * (0.5 + 0.5 * Math.cos(t * 7.2))
        : 0;

      const baseEnergy =
        currentPhase === 'listening'
          ? 0.85 + micLevelRef.current * 0.75
          : currentPhase === 'speaking' || speakingNow
            ? 0.78 + speechPulse
            : currentPhase === 'thinking'
              ? 0.72
              : currentPhase === 'clearing'
                ? 0.35
                : 0.28;

      const energy = Math.min(1.55, baseEnergy);

      const cols = Math.floor(w / 11);
      const rows = Math.floor(h / 12);
      const cellW = w / Math.max(cols, 1);
      const cellH = h / Math.max(rows, 1);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.font =
        '11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let c = 0; c < cols; c++) {
        const nx = (c + 0.5) / cols; // 0..1
        const dx = (nx - 0.5) * 2; // -1..1
        const gaussian = Math.exp(-dx * dx * 3.1);

        const wave1 = Math.sin(nx * 10.5 - t * (2.2 + energy * 2.8));
        const wave2 = Math.cos(nx * 17.0 + t * (1.6 + energy * 2.1));
        const moundHeight =
          gaussian *
          (0.32 + energy * 0.42 + (wave1 * 0.11 + wave2 * 0.07) * energy);

        const maxRow = Math.min(rows, Math.floor(moundHeight * rows));

        for (let r = 0; r < maxRow; r++) {
          const ny = r / Math.max(maxRow, 1); // 0 at bottom, 1 at crest
          const x = (c + 0.5) * cellW;
          const y = h - (r + 0.55) * cellH;

          const shimmer =
            0.5 +
            0.5 *
              Math.sin(c * 0.7 + r * 1.15 - t * (2.4 + energy * 3.2));

          const crestBoost = Math.pow(ny, 1.35);
          const alpha = Math.min(
            0.95,
            (0.14 + crestBoost * 0.55 + shimmer * 0.24) *
              (0.55 + energy * 0.5) *
              (0.45 + gaussian * 0.55),
          );

          if (alpha < 0.04) continue;

          if (currentVariant === 'dots') {
            const radius = 1.05 + crestBoost * 1.35 + shimmer * 0.55;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const glyphIdx =
              Math.abs(
                Math.floor(
                  (c * 3 + r * 5 + Math.floor(t * (4 + energy * 6))) %
                    GLYPH_POOL.length,
                ),
              ) % GLYPH_POOL.length;
            const ch = GLYPH_POOL[glyphIdx];
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.fillText(ch, x, y);
          }
        }
      }

      // Bezier-streaming particles peeling off the mound toward transcript
      const remaining: StreamParticle[] = [];
      for (const p of particlesRef.current) {
        p.t += p.speed;
        if (p.t >= 1) continue;

        const x = cubicBezier(p.t, p.p0x, p.p1x, p.p2x, p.p3x);
        const y = cubicBezier(p.t, p.p0y, p.p1y, p.p2y, p.p3y);
        const fade = Math.sin(p.t * Math.PI);
        const a = p.alpha * fade;

        if (currentVariant === 'dots') {
          ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.8 + fade * 1.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.font = `${p.size.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
          ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
          ctx.fillText(p.char, x, y);
        }

        remaining.push(p);
      }
      particlesRef.current = remaining;

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const outerStyle: React.CSSProperties =
    height === 'auto'
      ? {}
      : {
          height: typeof height === 'number' ? `${height}px` : height,
        };

  const statusText =
    phase === 'listening'
      ? isLiveMic
        ? 'Live mic · Listening…'
        : listeningLabel
      : phase === 'speaking' || isSpeaking
        ? 'Speaking aloud…'
        : phase === 'thinking'
          ? 'Shaping your weekend…'
          : phase === 'done'
            ? 'Ready to plan'
            : phase === 'clearing'
              ? 'Clearing…'
              : 'Voice prompt';

  return (
    <div
      style={outerStyle}
      className={`w-full flex items-center justify-center ${className}`}
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-[#0b0b0b]/90 backdrop-blur-md ring-1 ring-white/15 shadow-[0_28px_72px_rgba(0,0,0,0.62)] overflow-hidden text-left">
        {/* Top subtle telemetry bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                phase === 'listening'
                  ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)] animate-pulse'
                  : phase === 'speaking' || isSpeaking
                    ? 'bg-[#D9B36C] shadow-[0_0_10px_rgba(217,179,108,0.85)] animate-pulse'
                    : phase === 'thinking'
                      ? 'bg-amber-300 animate-pulse'
                      : phase === 'done'
                        ? 'bg-white/85'
                        : 'bg-white/35'
              }`}
            />
            <span className="font-mono-telemetry text-[10px] tracking-[0.14em] uppercase text-white/65">
              {statusText}
            </span>
          </div>
          <span className="font-mono-telemetry text-[10px] tracking-[0.14em] uppercase text-white/40">
            {variant === 'dots' ? 'DOTS' : 'GLYPH'}
          </span>
        </div>

        {/* Transcript area */}
        <div className="px-5 pt-5 pb-3 min-h-[104px] flex flex-col justify-center gap-2">
          {displayedWords.length === 0 && phase !== 'clearing' ? (
            <p className="text-sm sm:text-base text-white/45 leading-relaxed">
              {placeholder}
            </p>
          ) : (
            <p
              className={`text-sm sm:text-[17px] leading-relaxed text-[#FAF7F2] font-normal transition-all duration-300 ${
                phase === 'clearing' ? 'opacity-0 blur-sm' : 'opacity-100 blur-0'
              }`}
            >
              {displayedWords.map((word, idx) => (
                <span
                  key={`${idx}-${word}`}
                  className="inline-block mr-[0.32em] transition-all duration-500 ease-out"
                  style={{
                    animation:
                      'glyphWordResolve 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  }}
                >
                  {word}
                </span>
              ))}
              {phase === 'listening' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-1.5 h-4 align-middle bg-white/75 ml-0.5 animate-pulse"
                />
              )}
            </p>
          )}

          {statusNote && (
            <p className="font-mono-telemetry text-[10px] tracking-[0.12em] uppercase text-[#D9B36C]/85">
              {statusNote}
            </p>
          )}
        </div>

        {/* Shimmering glyph mound canvas + mic & voice playback controls */}
        <div className="relative h-[132px] w-full">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="block w-full h-full"
          />

          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handlePrimaryAction}
              aria-label={
                phase === 'listening'
                  ? 'Stop listening'
                  : phase === 'done'
                    ? 'Speak again'
                    : 'Start voice dictation'
              }
              className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-mono-telemetry tracking-[0.12em] uppercase transition-all cursor-pointer ring-1 ${
                phase === 'listening'
                  ? 'bg-white text-[#0b0b0b] ring-white shadow-[0_0_24px_rgba(255,255,255,0.45)]'
                  : 'bg-[#141414]/90 text-[#FAF7F2] ring-white/25 hover:bg-white hover:text-[#0b0b0b]'
              }`}
            >
              {phase === 'listening' ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : phase === 'done' ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Speak Again</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>Speak</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleListenToggle}
              aria-label={isSpeaking ? 'Stop voice playback' : 'Listen to voice prompt'}
              className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-mono-telemetry tracking-[0.12em] uppercase transition-all cursor-pointer ring-1 ${
                isSpeaking
                  ? 'bg-[#D9B36C] text-[#0b0b0b] ring-[#D9B36C] shadow-[0_0_22px_rgba(217,179,108,0.45)]'
                  : 'bg-[#141414]/90 text-[#FAF7F2] ring-white/25 hover:bg-[#D9B36C] hover:text-[#0b0b0b] hover:ring-[#D9B36C]'
              }`}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Mute</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes glyphWordResolve {
          0% {
            opacity: 0;
            filter: blur(8px);
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};
