'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Bot } from 'lucide-react';

interface JarvisHologramProps {
  active?: boolean;
  compact?: boolean;
}

export function JarvisHologram({ active = false, compact = false }: JarvisHologramProps) {
  const sizeClass = compact ? 'h-12 w-12' : 'h-32 w-32 sm:h-36 sm:w-36';

  return (
    <div
      className={`relative flex items-center justify-center ${sizeClass} select-none`}
      aria-hidden="true"
    >
      {/* Ambient Holographic Aura */}
      <motion.div
        animate={
          active
            ? { scale: [1, 1.12, 1], opacity: [0.45, 0.78, 0.45] }
            : { scale: [1, 1.04, 1], opacity: [0.32, 0.48, 0.32] }
        }
        transition={{ duration: active ? 1.8 : 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full bg-radial from-cyan-400/45 via-sky-500/20 to-transparent blur-xl"
      />

      {/* Outer Orbital Ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: active ? 8 : 22, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-1 rounded-full border border-cyan-400/35 border-t-cyan-300/90 border-r-indigo-400/50"
      />

      {/* Counter-Rotating Inner Ring */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: active ? 5.5 : 16, repeat: Infinity, ease: 'linear' }}
        className={`absolute ${
          compact ? 'inset-2' : 'inset-4'
        } rounded-full border border-indigo-400/30 border-b-cyan-300/80 border-l-sky-400/60`}
      />

      {/* Glowing Core Sphere */}
      <div
        className={`relative flex items-center justify-center rounded-full bg-gradient-to-b from-cyan-400/30 via-sky-600/25 to-indigo-950/90 border border-cyan-300/50 shadow-[0_0_28px_rgba(34,211,238,0.4)] ${
          compact ? 'h-7 w-7' : 'h-16 w-16 sm:h-20 sm:w-20'
        }`}
      >
        <Bot
          className={`${
            compact ? 'h-3.5 w-3.5' : 'h-8 w-8 sm:h-9 sm:w-9'
          } text-cyan-200 drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]`}
        />
      </div>

      {/* Hologram Pedestal Light Beam (full size only) */}
      {!compact && (
        <div className="pointer-events-none absolute -bottom-2 h-2.5 w-24 rounded-full bg-cyan-400/50 blur-md" />
      )}
    </div>
  );
}

const BAR_HEIGHTS = [28, 52, 82, 46, 94, 64, 38, 86, 100, 58, 76, 40, 88, 54, 70, 34, 62, 42];

export function WaveformBars({ active = false }: { active?: boolean }) {
  return (
    <div
      className="flex h-7 items-center justify-between gap-1 px-0.5"
      aria-hidden="true"
    >
      {BAR_HEIGHTS.map((height, idx) => (
        <motion.span
          key={idx}
          initial={{ scaleY: height / 100 }}
          animate={
            active
              ? {
                  scaleY: [
                    Math.max(0.2, (height * 0.45) / 100),
                    Math.min(1, (height * 1.15) / 100),
                    Math.max(0.22, (height * 0.5) / 100),
                  ],
                }
              : { scaleY: height / 100 }
          }
          transition={{
            duration: 0.75 + (idx % 4) * 0.14,
            repeat: active ? Infinity : 0,
            ease: 'easeInOut',
            delay: (idx % 5) * 0.08,
          }}
          className="h-full w-1 origin-center rounded-full bg-gradient-to-t from-indigo-500/75 via-sky-400/85 to-cyan-300"
        />
      ))}
    </div>
  );
}
