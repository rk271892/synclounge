/**
 * Settings & Audio-Ducking Controls Tab
 * Manages auto-ducking decibel threshold, ducking target %,
 * cozy rain background ambience, and room permissions.
 */

import React from 'react';
import {
  Mic,
  Sliders,
  Volume2,
  CloudRain,
  Shield,
  Users,
  CheckCircle2,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { ControlMode, AmbienceTheme, User } from '../types.ts';

interface SettingsTabProps {
  // Auto-Ducking
  isAutoDuckEnabled: boolean;
  onToggleAutoDuck: (enabled: boolean) => void;
  thresholdDb: number;
  onChangeThresholdDb: (db: number) => void;
  duckPercent: number;
  onChangeDuckPercent: (percent: number) => void;
  currentRmsDb: number;
  isDucking: boolean;
  onSimulateVoicePulse: () => void;

  // Rain Ambience
  theme: AmbienceTheme;
  isRainPlaying: boolean;
  rainVolume: number;
  onToggleRain: () => void;
  onChangeRainVolume: (vol: number) => void;

  // Room & Role Controls
  controlMode: ControlMode;
  onToggleControlMode: (mode: ControlMode) => void;
  users: User[];
  hostId: string;
  currentUserId: string;
  isHost: boolean;
  onTransferHost: (newHostId: string) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  isAutoDuckEnabled,
  onToggleAutoDuck,
  thresholdDb,
  onChangeThresholdDb,
  duckPercent,
  onChangeDuckPercent,
  currentRmsDb,
  isDucking,
  onSimulateVoicePulse,
  theme,
  isRainPlaying,
  rainVolume,
  onToggleRain,
  onChangeRainVolume,
  controlMode,
  onToggleControlMode,
  users,
  hostId,
  currentUserId,
  isHost,
  onTransferHost,
}) => {
  // Normalize RMS dB (-100 to 0) to 0-100% for meter bar
  const meterPercent = Math.min(100, Math.max(0, ((currentRmsDb + 100) / 100) * 100));
  const thresholdMarkerPercent = Math.min(100, Math.max(0, ((thresholdDb + 100) / 100) * 100));

  return (
    <div className="flex flex-col h-full gap-4 p-3 overflow-y-auto scrollbar-thin">
      {/* 1. Auto-Ducking Voice Chat (Killer Feature Card) */}
      <div className="bg-neutral-900/90 border border-white/10 rounded-2xl p-3.5 shadow-xl flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-neutral-100 flex items-center gap-1.5">
                <span>Smart Auto-Ducking</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded border border-rose-500/30">
                  Web Audio API
                </span>
              </h4>
              <p className="text-[11px] text-neutral-400">
                Lowers video volume when someone speaks, restores after 600ms
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            onClick={() => onToggleAutoDuck(!isAutoDuckEnabled)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center cursor-pointer ${
              isAutoDuckEnabled ? 'bg-rose-500 justify-end' : 'bg-neutral-800 justify-start'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-white shadow-md" />
          </button>
        </div>

        {/* Live Audio Meter */}
        <div className="bg-neutral-950 p-2.5 rounded-xl border border-white/5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-neutral-400 flex items-center gap-1 font-mono">
              <Volume2 className="w-3 h-3 text-neutral-400" />
              <span>Input: {currentRmsDb > -95 ? `${currentRmsDb} dB` : 'Silent'}</span>
            </span>

            <span
              className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider ${
                isDucking
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                  : 'text-neutral-500'
              }`}
            >
              {isDucking ? `Ducking (${duckPercent}%)` : 'Normal (100%)'}
            </span>
          </div>

          {/* Meter Bar with Threshold Notch */}
          <div className="relative w-full h-3 bg-neutral-900 rounded-full overflow-hidden border border-white/5">
            <div
              className={`h-full transition-all duration-75 ${
                currentRmsDb > thresholdDb
                  ? 'bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500'
                  : 'bg-emerald-500/70'
              }`}
              style={{ width: `${meterPercent}%` }}
            />
            {/* Threshold Vertical Marker Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_6px_#fff]"
              style={{ left: `${thresholdMarkerPercent}%` }}
              title={`Threshold: ${thresholdDb} dB`}
            />
          </div>
        </div>

        {/* Sensitivity & Duck Target Sliders */}
        <div className="space-y-3">
          {/* Threshold Slider */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-neutral-300 mb-1">
              <span>Voice Detection Threshold</span>
              <span className="font-mono text-rose-400">{thresholdDb} dB</span>
            </div>
            <input
              type="range"
              min={-65}
              max={-20}
              step={1}
              value={thresholdDb}
              disabled={!isAutoDuckEnabled}
              onChange={(e) => onChangeThresholdDb(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-rose-500 disabled:opacity-40"
            />
            <div className="flex justify-between text-[10px] text-neutral-500 mt-0.5">
              <span>Whisper (-65 dB)</span>
              <span>Normal (-42 dB)</span>
              <span>Loud (-20 dB)</span>
            </div>
          </div>

          {/* Duck Target Percentage Slider */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-neutral-300 mb-1">
              <span>Ducked Video Volume</span>
              <span className="font-mono text-rose-400">{duckPercent}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={50}
              step={5}
              value={duckPercent}
              disabled={!isAutoDuckEnabled}
              onChange={(e) => onChangeDuckPercent(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-rose-500 disabled:opacity-40"
            />
          </div>
        </div>

        {/* Test Voice Pulse Simulator Button */}
        <button
          type="button"
          onClick={onSimulateVoicePulse}
          disabled={!isAutoDuckEnabled}
          className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-200 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5 border border-white/5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Simulate 2.5s Voice Pulse (Audition Ducking)</span>
        </button>
      </div>

      {/* 2. Cozy Rain Background Ambience */}
      <div className="bg-neutral-900/90 border border-white/10 rounded-2xl p-3.5 shadow-xl flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <CloudRain className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-neutral-100">Cozy Rain Sound</h4>
              <p className="text-[11px] text-neutral-400">Soft indoor rainfall synthesized with Web Audio</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleRain}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center cursor-pointer ${
              isRainPlaying ? 'bg-amber-500 justify-end' : 'bg-neutral-800 justify-start'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-white shadow-md" />
          </button>
        </div>

        {isRainPlaying && (
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-neutral-300 mb-1">
              <span>Rain Volume</span>
              <span className="font-mono text-amber-400">{Math.round(rainVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={rainVolume}
              onChange={(e) => onChangeRainVolume(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
          </div>
        )}
      </div>

      {/* 3. Room Permissions & Role Management */}
      <div className="bg-neutral-900/90 border border-white/10 rounded-2xl p-3.5 shadow-xl flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-neutral-100">Room Permissions</h4>
            <p className="text-[11px] text-neutral-400">Control who can pause, seek, and change media</p>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isHost}
            onClick={() => onToggleControlMode('democratic')}
            className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
              controlMode === 'democratic'
                ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                : 'bg-neutral-950 border-white/5 text-neutral-400 hover:text-neutral-200'
            } ${!isHost ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold">Democratic</span>
              {controlMode === 'democratic' && <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />}
            </div>
            <p className="text-[10px] text-neutral-400 leading-tight">
              Anyone can play, pause, seek, and vote to skip tracks.
            </p>
          </button>

          <button
            type="button"
            disabled={!isHost}
            onClick={() => onToggleControlMode('host_only')}
            className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
              controlMode === 'host_only'
                ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                : 'bg-neutral-950 border-white/5 text-neutral-400 hover:text-neutral-200'
            } ${!isHost ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold">Host-Only</span>
              {controlMode === 'host_only' && <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />}
            </div>
            <p className="text-[10px] text-neutral-400 leading-tight">
              Only the room host can pause, seek, and change media.
            </p>
          </button>
        </div>

        {/* Room Participants & Host Delegation */}
        <div className="mt-1">
          <span className="text-[11px] font-semibold text-neutral-400 block mb-2">
            Connected Lounge Members ({users.length})
          </span>
          <div className="space-y-1.5">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between bg-neutral-950/70 p-2 rounded-xl border border-white/5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-300 font-bold flex items-center justify-center text-[10px]">
                    {u.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="font-medium text-neutral-200">
                    {u.name} {u.id === currentUserId && '(You)'}
                  </span>
                  {u.isHost && (
                    <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded border border-amber-500/30">
                      Host
                    </span>
                  )}
                </div>

                {isHost && u.id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => onTransferHost(u.id)}
                    className="text-[10px] text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                  >
                    Make Host
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
