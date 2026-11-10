/**
 * Study Mode Notes & Synced Pomodoro Timer Component
 * Allows remote study groups to take timestamped notes with 1-click video jumps
 * and synchronized 25/5 Pomodoro focus sessions.
 */

import React, { useState } from 'react';
import { Clock, Plus, Trash2, BookOpen, Play, Pause, RotateCcw, Coffee, Target } from 'lucide-react';
import { StudyNote, PomodoroState } from '../types.ts';
import { formatTimestamp } from '../utils/syncMath.ts';

interface NotesTabProps {
  notes: StudyNote[];
  pomodoro: PomodoroState;
  currentTime: number;
  currentUserId: string;
  onAddNote: (text: string, timestamp: number) => void;
  onDeleteNote: (noteId: string) => void;
  onSeekToTimestamp: (seconds: number) => void;
  onPomodoroAction: (action: 'start' | 'pause' | 'reset', mode?: 'work' | 'break') => void;
}

export const NotesTab: React.FC<NotesTabProps> = ({
  notes,
  pomodoro,
  currentTime,
  currentUserId,
  onAddNote,
  onDeleteNote,
  onSeekToTimestamp,
  onPomodoroAction,
}) => {
  const [noteText, setNoteText] = useState('');

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    onAddNote(noteText.trim(), currentTime);
    setNoteText('');
  };

  const pomodoroMins = Math.floor(pomodoro.timeLeft / 60);
  const pomodoroSecs = pomodoro.timeLeft % 60;
  const pomodoroFormatted = `${pomodoroMins.toString().padStart(2, '0')}:${pomodoroSecs.toString().padStart(2, '0')}`;

  return (
    <div className="flex flex-col h-full gap-3 p-3">
      {/* Synced Pomodoro Timer Card */}
      <div className="bg-neutral-900/90 border border-white/10 rounded-2xl p-3 shadow-lg flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-200">
            {pomodoro.mode === 'work' ? (
              <Target className="w-4 h-4 text-emerald-400" />
            ) : (
              <Coffee className="w-4 h-4 text-amber-400" />
            )}
            <span>Synced Study Pomodoro ({pomodoro.mode === 'work' ? 'Focus Work' : 'Break Time'})</span>
          </div>

          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
              pomodoro.isActive
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse'
                : 'bg-neutral-800 text-neutral-400'
            }`}
          >
            {pomodoro.isActive ? 'Active' : 'Paused'}
          </span>
        </div>

        {/* Big Digital Display */}
        <div className="flex items-center justify-between bg-neutral-950/80 p-2.5 rounded-xl border border-white/5">
          <span className="text-2xl font-mono font-bold text-white tracking-wider">
            {pomodoroFormatted}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPomodoroAction(pomodoro.isActive ? 'pause' : 'start')}
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                pomodoro.isActive
                  ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30'
                  : 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400 shadow-md shadow-emerald-500/20'
              }`}
            >
              {pomodoro.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            <button
              type="button"
              onClick={() => onPomodoroAction('reset', pomodoro.mode === 'work' ? 'break' : 'work')}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition cursor-pointer"
              title="Switch work/break mode"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Note Creation Form */}
      <form onSubmit={handleAddNote} className="flex flex-col gap-2 bg-neutral-900/60 p-2.5 rounded-2xl border border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-rose-400" />
            <span>Add Timestamped Note</span>
          </span>
          <span className="text-[11px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
            @{formatTimestamp(currentTime)}
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type note or takeaway..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            className="flex-1 bg-neutral-950 text-neutral-100 text-xs px-3 py-2 rounded-xl border border-white/10 focus:border-rose-500 outline-none placeholder:text-neutral-500"
          />

          <button
            type="submit"
            disabled={!noteText.trim()}
            className="px-3 py-2 bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-md shadow-rose-500/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </form>

      {/* Timestamped Notes List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
        {notes.length === 0 ? (
          <div className="h-40 rounded-2xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center p-4 text-neutral-400">
            <BookOpen className="w-8 h-8 mb-2 text-neutral-600" />
            <p className="text-xs font-medium">No notes recorded yet.</p>
            <span className="text-[11px] text-neutral-400 mt-1">Capture insights with synchronized time jumps!</span>
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className="bg-neutral-900/80 hover:bg-neutral-900 border border-white/5 hover:border-white/15 p-2.5 rounded-xl transition flex items-start justify-between gap-3 group"
            >
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSeekToTimestamp(note.timestamp)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-xs font-mono font-bold transition cursor-pointer"
                    title="Jump to this video timestamp"
                  >
                    <Clock className="w-3 h-3" />
                    <span>{formatTimestamp(note.timestamp)}</span>
                  </button>

                  <span className="text-[10px] text-neutral-400 truncate">
                    by {note.authorName}
                  </span>
                </div>

                <p className="text-xs text-neutral-200 leading-relaxed break-words pl-0.5">
                  {note.text}
                </p>
              </div>

              {note.authorId === currentUserId && (
                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  className="p-1 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition cursor-pointer opacity-80 group-hover:opacity-100"
                  title="Delete note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
