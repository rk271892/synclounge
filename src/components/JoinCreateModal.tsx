/**
 * Instant Room Creation & Joining Modal
 * 1-click room generation or joining via 6-character code
 */

import React, { useState } from 'react';
import { Film, Sparkles, ArrowRight, Video, Mic, Volume2, Shield } from 'lucide-react';
import { generateRoomCode } from '../utils/syncMath.ts';

interface JoinCreateModalProps {
  initialRoomCode?: string;
  onJoinOrCreate: (roomId: string, userName: string) => void;
}

export const JoinCreateModal: React.FC<JoinCreateModalProps> = ({
  initialRoomCode,
  onJoinOrCreate,
}) => {
  const [userName, setUserName] = useState(
    `Cinephile-${Math.floor(100 + Math.random() * 900)}`
  );
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode || '');
  const [isJoiningExisting, setIsJoiningExisting] = useState(Boolean(initialRoomCode));

  const handleCreateNew = () => {
    const newCode = generateRoomCode();
    onJoinOrCreate(newCode, userName.trim() || 'Anonymous');
  };

  const handleJoinExisting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    onJoinOrCreate(roomCodeInput.trim().toUpperCase(), userName.trim() || 'Anonymous');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0b0d12] p-4 sm:p-6">
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#151820] p-5 shadow-2xl sm:p-7">

        {/* Branding Hero */}
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500 text-white shadow-lg shadow-rose-500/20">
            <Film className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">SyncLounge</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-5 text-neutral-400">
            Watch together, chat in real time, and keep everyone perfectly in sync.
          </p>
        </div>

        {/* User Name Input */}
        <div className="mb-5">
          <label className="block text-xs font-bold text-neutral-300 mb-1.5">
            Your Display Name
          </label>
          <input
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Enter nickname"
            maxLength={25}
            className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3.5 py-3 text-sm text-neutral-100 outline-none placeholder:text-neutral-500 focus:border-rose-500"
          />
        </div>

        {/* Tabs: Create vs Join */}
        <div className="mb-5 flex rounded-xl border border-white/5 bg-neutral-950/80 p-1">
          <button
            type="button"
            onClick={() => setIsJoiningExisting(false)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              !isJoiningExisting
                ? 'bg-white/10 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Create Instant Room
          </button>
          <button
            type="button"
            onClick={() => setIsJoiningExisting(true)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              isJoiningExisting
                ? 'bg-white/10 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Join with Code
          </button>
        </div>

        {/* Mode Actions */}
        {!isJoiningExisting ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleCreateNew}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-3.5 text-sm font-bold text-white transition hover:bg-rose-400 focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              <Sparkles className="w-4 h-4 fill-current" />
              <span>Launch 1-Click Watch Party</span>
            </button>
            <p className="text-[11px] text-center text-neutral-500">
              Generates a shareable 6-character room code and URL instantly without sign-up.
            </p>
          </div>
        ) : (
          <form onSubmit={handleJoinExisting} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                6-Character Room Code
              </label>
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="e.g. CINE99"
                maxLength={6}
                className="w-full bg-neutral-950 text-neutral-100 text-center font-mono text-base font-bold tracking-widest px-3.5 py-2.5 rounded-xl border border-white/10 focus:border-rose-500 outline-none uppercase placeholder:text-neutral-600"
              />
            </div>

            <button
              type="submit"
              disabled={!roomCodeInput.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-3.5 text-sm font-bold text-white transition hover:bg-rose-400 disabled:opacity-40"
            >
              <span>Join Lounge</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Feature Badges Grid */}
        <div className="mt-6 grid grid-cols-1 gap-2 border-t border-white/10 pt-5 sm:grid-cols-3">
          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-neutral-950/50 p-2 text-left sm:flex-col sm:text-center">
            <Video className="w-4 h-4 text-rose-400 mb-1" />
            <span className="text-[10px] font-bold text-neutral-200">YouTube + Local</span>
            <span className="text-[9px] text-neutral-500">Sub-200ms Drift-Free</span>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-neutral-950/50 p-2 text-left sm:flex-col sm:text-center">
            <Volume2 className="w-4 h-4 text-amber-400 mb-1" />
            <span className="text-[10px] font-bold text-neutral-200">Auto-Ducking</span>
            <span className="text-[9px] text-neutral-500">Smooth 600ms Restore</span>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-neutral-950/50 p-2 text-left sm:flex-col sm:text-center">
            <Mic className="w-4 h-4 text-emerald-400 mb-1" />
            <span className="text-[10px] font-bold text-neutral-200">WebRTC Mesh</span>
            <span className="text-[9px] text-neutral-500">Voice & PiP Face-Cams</span>
          </div>
        </div>
      </div>
    </div>
  );
};
