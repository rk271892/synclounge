/**
 * Floating physics-based emoji reactions overlay & reaction launcher bar
 * Triggers mobile navigator.vibrate(50) on click
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FloatingReaction } from '../types.ts';

interface FloatingReactionsProps {
  reactions?: FloatingReaction[];
  onSendReaction: (emoji: string, label: string) => void;
  canReact?: boolean;
}

const REACTION_PRESETS = [
  { emoji: '🍿', label: 'Popcorn' },
  { emoji: '❤️', label: 'Love' },
  { emoji: '😂', label: 'Laugh' },
  { emoji: '😲', label: 'Shock' },
  { emoji: '🔥', label: 'Fire' },
  { emoji: '👏', label: 'Applause' },
];

export const FloatingReactionsOverlay: React.FC<{ reactions: FloatingReaction[] }> = ({ reactions }) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      <AnimatePresence>
        {reactions.map((rx) => (
          <motion.div
            key={rx.id}
            initial={{
              opacity: 0,
              y: '100%',
              x: `${rx.xOffset}%`,
              scale: 0.6,
              rotate: (Math.random() - 0.5) * 30,
            }}
            animate={{
              opacity: [0, 1, 1, 0.9, 0],
              y: ['100%', '60%', '30%', '-20%'],
              x: [
                `${rx.xOffset}%`,
                `${rx.xOffset + (Math.random() - 0.5) * 15}%`,
                `${rx.xOffset + (Math.random() - 0.5) * 20}%`,
              ],
              scale: [0.6, 1.3, 1.1, 0.9],
              rotate: [(Math.random() - 0.5) * 20, (Math.random() - 0.5) * 40],
            }}
            transition={{
              duration: 2.8,
              ease: 'easeOut',
            }}
            exit={{ opacity: 0 }}
            className="absolute bottom-0 flex flex-col items-center select-none"
          >
            <span className="text-3xl md:text-5xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] filter">
              {rx.emoji}
            </span>
            <span className="text-[10px] text-white/90 bg-black/60 px-1.5 py-0.5 rounded-full font-medium tracking-tight mt-0.5 backdrop-blur-sm border border-white/10">
              {rx.senderName}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export const ReactionBar: React.FC<FloatingReactionsProps> = ({ onSendReaction, canReact = true }) => {
  const handleClick = (emoji: string, label: string) => {
    if (!canReact) return;

    // Mobile haptic feedback
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(50);
      } catch {
        // Ignore if restricted
      }
    }

    onSendReaction(emoji, label);
  };

  return (
    <div className="flex items-center gap-1.5 bg-neutral-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 shadow-lg">
      <span className="text-xs font-semibold text-neutral-400 mr-1 hidden sm:inline">React:</span>
      {REACTION_PRESETS.map((preset) => (
        <button
          key={preset.label}
          onClick={() => handleClick(preset.emoji, preset.label)}
          type="button"
          aria-label={`Send ${preset.label} reaction`}
          className="p-1 sm:p-1.5 hover:scale-125 active:scale-95 transition-transform duration-150 rounded-lg hover:bg-white/10 text-xl leading-none cursor-pointer"
          title={preset.label}
        >
          {preset.emoji}
        </button>
      ))}
    </div>
  );
};
