/**
 * SyncLounge Header Component
 * Contains Room Code, 1-click share copy, Ambience Theme switcher,
 * Pro Lounge modal trigger, and Architecture Diagram trigger.
 */

import React, { useState } from 'react';
import {
  Film,
  Copy,
  Check,
  Sparkles,
  Network,
  Palette,
  Moon,
  CloudRain,
  BookOpen,
  Users,
  Lock,
  Unlock,
  Radio,
  LogOut,
  CircleHelp,
} from 'lucide-react';
import { AmbienceTheme, ControlMode } from '../types.ts';

interface HeaderProps {
  roomId: string;
  theme: AmbienceTheme;
  onChangeTheme: (theme: AmbienceTheme) => void;
  controlMode: ControlMode;
  userCount: number;
  isHost: boolean;
  isProUpgraded?: boolean;
  customVanityUrl?: string;
  onOpenProModal: () => void;
  onOpenArchModal: () => void;
  onOpenShortcuts: () => void;
  onLeaveRoom: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  roomId,
  theme,
  onChangeTheme,
  controlMode,
  userCount,
  isHost,
  isProUpgraded,
  customVanityUrl,
  onOpenProModal,
  onOpenArchModal,
  onOpenShortcuts,
  onLeaveRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);

  const handleCopyLink = () => {
    const url = typeof window !== 'undefined'
      ? `${window.location.origin}?room=${roomId}`
      : `synclounge.tv/room/${roomId}`;

    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <header className="w-full bg-neutral-900/80 border-b border-white/10 backdrop-blur-md px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 z-40 sticky top-0">
      {/* Left: Brand & Live Indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/25">
            <Film className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-white">SyncLounge</span>
              {isProUpgraded && (
                <span className="text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400 to-amber-600 text-neutral-950 px-1.5 py-0.2 rounded-full shadow-sm">
                  PRO
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Room Code Badge with 1-Click Copy */}
        <button
          type="button"
          onClick={handleCopyLink}
          className="flex items-center gap-1.5 bg-neutral-950/80 hover:bg-neutral-800 text-neutral-200 px-2.5 py-1 rounded-xl border border-white/10 text-xs font-mono transition cursor-pointer shadow-sm group"
          title="Click to copy invite link"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-bold text-rose-300">#{roomId}</span>
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400 ml-0.5" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white ml-0.5" />
          )}
          <span className="text-[10px] text-neutral-400 font-sans hidden md:inline">
            {copied ? 'Copied Link!' : 'Invite'}
          </span>
        </button>
      </div>

      {/* Right: Actions, Theme, Pro Badge */}
      <div className="flex items-center gap-2">
        {/* Ambience Theme Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
            className="flex items-center gap-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1.5 rounded-xl border border-white/5 text-xs font-semibold transition cursor-pointer"
            title="Switch Room Ambience Theme"
          >
            {theme === 'midnight' && <Moon className="w-3.5 h-3.5 text-indigo-400" />}
            {theme === 'cozy_rain' && <CloudRain className="w-3.5 h-3.5 text-amber-400" />}
            {theme === 'study' && <BookOpen className="w-3.5 h-3.5 text-emerald-400" />}
            <span className="hidden sm:inline capitalize">
              {theme === 'midnight' ? 'Midnight Cinema' : theme === 'cozy_rain' ? 'Cozy Rain' : 'Study Mode'}
            </span>
          </button>

          {themeDropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <span className="text-[10px] font-bold text-neutral-400 px-2 py-1 block uppercase tracking-wider">
                Ambience Theme
              </span>

              <button
                type="button"
                onClick={() => {
                  onChangeTheme('midnight');
                  setThemeDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${
                  theme === 'midnight' ? 'bg-rose-500/20 text-rose-300' : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" />
                <div>
                  <div className="font-bold">Midnight Cinema</div>
                  <div className="text-[10px] text-neutral-400">OLED dark & ambient glow</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onChangeTheme('cozy_rain');
                  setThemeDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${
                  theme === 'cozy_rain' ? 'bg-rose-500/20 text-rose-300' : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                <CloudRain className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-bold">Cozy Rain Lounge</div>
                  <div className="text-[10px] text-neutral-400">Warm tones & rain sound</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onChangeTheme('study');
                  setThemeDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${
                  theme === 'study' ? 'bg-rose-500/20 text-rose-300' : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="font-bold">Study Mode</div>
                  <div className="text-[10px] text-neutral-400">Synced Pomodoro + notes</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Step 1 Architecture Diagram Button */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="flex items-center gap-1.5 bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white px-2.5 py-1.5 rounded-xl border border-white/5 text-xs font-medium transition cursor-pointer"
          title="Keyboard shortcuts"
          aria-label="Open keyboard shortcuts"
        >
          <CircleHelp className="w-3.5 h-3.5 text-rose-300" />
          <span className="hidden xl:inline">Shortcuts</span>
        </button>

        {/* Step 1 Architecture Diagram Button */}
        <button
          type="button"
          onClick={onOpenArchModal}
          className="flex items-center gap-1.5 bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white px-2.5 py-1.5 rounded-xl border border-white/5 text-xs font-medium transition cursor-pointer"
          title="Inspect System Architecture & Dataflow"
        >
          <Network className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden md:inline">Architecture</span>
        </button>

        {/* Upgrade to Pro Lounge Button */}
        <button
          type="button"
          onClick={onOpenProModal}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-md cursor-pointer ${
            isProUpgraded
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              : 'bg-gradient-to-r from-amber-400 to-rose-500 hover:from-amber-500 hover:to-rose-600 text-neutral-950 shadow-amber-500/20'
          }`}
          title="Upgrade to Pro Lounge"
        >
          <Sparkles className="w-3.5 h-3.5 fill-current" />
          <span className="hidden xs:inline">{isProUpgraded ? 'Pro Lounge' : 'Upgrade to Pro'}</span>
        </button>

        {/* Exit Room Button */}
        <button
          type="button"
          onClick={onLeaveRoom}
          className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-rose-400 transition cursor-pointer"
          title="Leave room"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
