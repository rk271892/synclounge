/**
 * Lounge Sidebar Container Component
 * Holds Queue, Chat, Study Notes, and Settings tabs
 */

import React, { useState } from 'react';
import { ListMusic, MessageSquare, BookOpen, Sliders } from 'lucide-react';
import { QueueTab } from './QueueTab.tsx';
import { ChatTab } from './ChatTab.tsx';
import { NotesTab } from './NotesTab.tsx';
import { SettingsTab } from './SettingsTab.tsx';
import {
  QueueItem,
  ChatMessage,
  StudyNote,
  PomodoroState,
  ControlMode,
  AmbienceTheme,
  User,
} from '../types.ts';

type ActiveTab = 'queue' | 'chat' | 'notes' | 'settings';

interface LoungeSidebarProps {
  queue: QueueItem[];
  skipVotes: string[];
  totalMembers: number;
  messages: ChatMessage[];
  notes: StudyNote[];
  pomodoro: PomodoroState;
  currentTime: number;
  currentUserId: string;
  canControl: boolean;

  // Queue actions
  onAddToQueue: (item: { title: string; url: string; videoId: string; duration?: number }) => void;
  onUpvoteItem: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onPlayNow: (itemId: string) => void;
  onVoteSkip: () => void;

  // Chat & Notes actions
  onSendMessage: (text: string, attachedTimestamp?: number) => void;
  onSeekToTimestamp: (seconds: number) => void;
  onAddNote: (text: string, timestamp: number) => void;
  onDeleteNote: (noteId: string) => void;
  onPomodoroAction: (action: 'start' | 'pause' | 'reset', mode?: 'work' | 'break') => void;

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

  // Ambience Rain
  theme: AmbienceTheme;
  isRainPlaying: boolean;
  rainVolume: number;
  onToggleRain: () => void;
  onChangeRainVolume: (vol: number) => void;

  // Room Controls
  controlMode: ControlMode;
  onToggleControlMode: (mode: ControlMode) => void;
  users: User[];
  hostId: string;
  isHost: boolean;
  onTransferHost: (newHostId: string) => void;
}

export const LoungeSidebar: React.FC<LoungeSidebarProps> = (props) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');

  const unreadCount = 0; // Can be wired up if tab is backgrounded

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151820] shadow-xl">
      {/* Navigation Tabs Header */}
      <div className="grid grid-cols-4 gap-1 border-b border-white/10 bg-neutral-950/70 p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'chat'
              ? 'bg-white/10 text-white'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Chat</span>
          {props.messages.length > 0 && (
            <span className="text-[10px] opacity-75 hidden sm:inline">
              ({props.messages.length})
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'queue'
              ? 'bg-white/10 text-white'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
          }`}
        >
          <ListMusic className="w-3.5 h-3.5" />
          <span>Queue</span>
          {props.queue.length > 0 && (
            <span className="text-[10px] bg-rose-500/30 text-rose-300 px-1.5 py-0.2 rounded-full">
              {props.queue.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'notes'
              ? 'bg-white/10 text-white'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Study</span>
          {props.notes.length > 0 && (
            <span className="text-[10px] opacity-75 hidden sm:inline">
              ({props.notes.length})
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center transition cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-white/10 text-white'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
          }`}
          title="Audio Ducking & Room Settings"
        >
          <Sliders className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tab Content Body */}
      <div className="flex-1 overflow-hidden relative">
        {activeTab === 'chat' && (
          <ChatTab
            messages={props.messages}
            currentUserId={props.currentUserId}
            currentTime={props.currentTime}
            onSendMessage={props.onSendMessage}
            onSeekToTimestamp={props.onSeekToTimestamp}
          />
        )}

        {activeTab === 'queue' && (
          <QueueTab
            queue={props.queue}
            skipVotes={props.skipVotes}
            totalMembers={props.totalMembers}
            currentUserId={props.currentUserId}
            canControl={props.canControl}
            onAddToQueue={props.onAddToQueue}
            onUpvoteItem={props.onUpvoteItem}
            onRemoveItem={props.onRemoveItem}
            onPlayNow={props.onPlayNow}
            onVoteSkip={props.onVoteSkip}
          />
        )}

        {activeTab === 'notes' && (
          <NotesTab
            notes={props.notes}
            pomodoro={props.pomodoro}
            currentTime={props.currentTime}
            currentUserId={props.currentUserId}
            onAddNote={props.onAddNote}
            onDeleteNote={props.onDeleteNote}
            onSeekToTimestamp={props.onSeekToTimestamp}
            onPomodoroAction={props.onPomodoroAction}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            isAutoDuckEnabled={props.isAutoDuckEnabled}
            onToggleAutoDuck={props.onToggleAutoDuck}
            thresholdDb={props.thresholdDb}
            onChangeThresholdDb={props.onChangeThresholdDb}
            duckPercent={props.duckPercent}
            onChangeDuckPercent={props.onChangeDuckPercent}
            currentRmsDb={props.currentRmsDb}
            isDucking={props.isDucking}
            onSimulateVoicePulse={props.onSimulateVoicePulse}
            theme={props.theme}
            isRainPlaying={props.isRainPlaying}
            rainVolume={props.rainVolume}
            onToggleRain={props.onToggleRain}
            onChangeRainVolume={props.onChangeRainVolume}
            controlMode={props.controlMode}
            onToggleControlMode={props.onToggleControlMode}
            users={props.users}
            hostId={props.hostId}
            currentUserId={props.currentUserId}
            isHost={props.isHost}
            onTransferHost={props.onTransferHost}
          />
        )}
      </div>
    </div>
  );
};
