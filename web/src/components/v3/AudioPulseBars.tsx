'use client';

import { useEffect, useRef } from 'react';

const BARS = 24;
const REST_LEVEL = 0.12;
const VOICE_MIN_HZ = 90;
const VOICE_MAX_HZ = 4000;

interface AudioPulseBarsProps {
  listening: boolean;
  emergency: boolean;
  simulatedActive: boolean;
}

function simulatedLevel(index: number, timeMs: number): number {
  const envelope = Math.sin((Math.PI * (index + 0.5)) / BARS);
  const wave =
    0.5 + 0.3 * Math.sin(timeMs / 210 + index * 0.55) + 0.2 * Math.sin(timeMs / 130 - index * 0.9);
  return REST_LEVEL + envelope * wave * 0.8;
}

/** Mean energy (0–1) of one log-spaced slice of the voice band. */
function frequencyLevel(
  data: Uint8Array<ArrayBuffer>,
  index: number,
  hzPerBin: number,
): number {
  const ratio = VOICE_MAX_HZ / VOICE_MIN_HZ;
  const from = Math.floor((VOICE_MIN_HZ * ratio ** (index / BARS)) / hzPerBin);
  const to = Math.max(from + 1, Math.floor((VOICE_MIN_HZ * ratio ** ((index + 1) / BARS)) / hzPerBin));
  let sum = 0;
  for (let bin = from; bin < to; bin += 1) sum += data[bin] ?? 0;
  return sum / (to - from) / 255;
}

export function AudioPulseBars({ listening, emergency, simulatedActive }: AudioPulseBarsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || (!listening && !simulatedActive)) return;

    const bars = Array.from(container.children) as HTMLElement[];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let rafId = 0;
    let stream: MediaStream | null = null;
    let audioContext: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let data = new Uint8Array(0);

    const releaseAudio = () => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      analyser = null;
      if (audioContext && audioContext.state !== 'closed') void audioContext.close();
      audioContext = null;
    };

    const connectMicrophone = async () => {
      try {
        const granted = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (disposed) {
          granted.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = granted;
        audioContext = new AudioContext();
        const node = audioContext.createAnalyser();
        node.fftSize = 1024;
        node.smoothingTimeConstant = 0.72;
        audioContext.createMediaStreamSource(granted).connect(node);
        if (audioContext.state === 'suspended') await audioContext.resume();
        if (disposed) return;
        data = new Uint8Array(node.frequencyBinCount);
        analyser = node;
      } catch {
        // Denied or unavailable: the frame loop keeps drawing the simulated wave.
        releaseAudio();
      }
    };

    const draw = (time: number) => {
      if (analyser && audioContext) {
        analyser.getByteFrequencyData(data);
        const hzPerBin = audioContext.sampleRate / analyser.fftSize;
        bars.forEach((bar, i) => {
          const level = Math.max(REST_LEVEL, frequencyLevel(data, i, hzPerBin));
          bar.style.height = `${Math.round(level * 100)}%`;
        });
      } else {
        const phase = reducedMotion ? 0 : time;
        bars.forEach((bar, i) => {
          bar.style.height = `${Math.round(simulatedLevel(i, phase) * 100)}%`;
        });
      }
      rafId = requestAnimationFrame(draw);
    };

    if (listening) void connectMicrophone();
    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      releaseAudio();
      bars.forEach((bar) => {
        bar.style.height = `${REST_LEVEL * 100}%`;
      });
    };
  }, [listening, simulatedActive]);

  return (
    <div ref={containerRef} aria-hidden="true" className="flex h-11 w-full items-center gap-[3px]">
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          style={{ height: `${REST_LEVEL * 100}%` }}
          className={`min-w-[2px] max-w-[5px] flex-1 rounded-full transition-colors duration-200 ${
            emergency ? 'bg-[#be123c]' : 'bg-[#047857]'
          }`}
        />
      ))}
    </div>
  );
}
