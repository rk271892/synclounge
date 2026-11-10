import React from 'react';
import { Activity, BookOpen, ListMusic, Users, Wifi, WifiOff } from 'lucide-react';

interface SessionStatusBarProps {
  isConnected: boolean;
  userCount: number;
  queueCount: number;
  notesCount: number;
  playbackRate: number;
  isPlaying: boolean;
}

export const SessionStatusBar: React.FC<SessionStatusBarProps> = ({
  isConnected,
  userCount,
  queueCount,
  notesCount,
  playbackRate,
  isPlaying,
}) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-neutral-900/60 px-3 py-2 text-[11px] text-neutral-400 backdrop-blur-md">
    <span className={`inline-flex items-center gap-1.5 font-semibold ${isConnected ? 'text-emerald-300' : 'text-amber-300'}`}>
      {isConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
      {isConnected ? 'Live connection' : 'Reconnecting'}
    </span>
    <span className="inline-flex items-center gap-1.5">
      <Activity className={`h-3.5 w-3.5 ${isPlaying ? 'text-rose-300' : 'text-neutral-500'}`} />
      {isPlaying ? 'Playing' : 'Paused'} · {playbackRate}x
    </span>
    <span className="inline-flex items-center gap-1.5">
      <Users className="h-3.5 w-3.5 text-indigo-300" />
      {userCount} {userCount === 1 ? 'viewer' : 'viewers'}
    </span>
    <span className="inline-flex items-center gap-1.5">
      <ListMusic className="h-3.5 w-3.5 text-amber-300" />
      {queueCount} queued
    </span>
    <span className="inline-flex items-center gap-1.5">
      <BookOpen className="h-3.5 w-3.5 text-emerald-300" />
      {notesCount} notes
    </span>
  </div>
);
