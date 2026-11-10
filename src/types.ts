/**
 * Type definitions for SyncLounge Watch-Party System
 */

export type VideoSourceMode = 'youtube' | 'local';
export type ControlMode = 'host_only' | 'democratic';
export type AmbienceTheme = 'midnight' | 'cozy_rain' | 'study';

export interface User {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeaking: boolean;
  isBuffering: boolean;
  joinedAt: number;
}

export interface QueueItem {
  id: string;
  title: string;
  url: string;
  videoId: string;
  thumbnail?: string;
  duration?: number;
  addedBy: string;
  votes: string[]; // User IDs who upvoted
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  attachedTimestamp?: number; // Video time tag if attached
}

export interface StudyNote {
  id: string;
  authorId: string;
  authorName: string;
  timestamp: number; // Video timestamp in seconds
  text: string;
  createdAt: number;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  label: string;
  senderName: string;
  timestamp: number;
  xOffset: number; // 10 to 90
}

export interface PomodoroState {
  isActive: boolean;
  mode: 'work' | 'break';
  timeLeft: number; // In seconds
  totalWorkDuration: number;
  totalBreakDuration: number;
}

export interface RoomState {
  roomId: string;
  roomName: string;
  hostId: string;
  users: User[];
  controlMode: ControlMode;
  theme: AmbienceTheme;
  videoMode: VideoSourceMode;
  youtubeId: string;
  videoTitle: string;
  localFileName: string;
  localFileUrl?: string;
  isPlaying: boolean;
  currentTime: number;
  playbackRate: number;
  lastSyncTimestamp: number;
  bufferingUsers: string[];
  queue: QueueItem[];
  skipVotes: string[];
  messages: ChatMessage[];
  notes: StudyNote[];
  pomodoro: PomodoroState;
  isVipLocked: boolean;
  vipPrice?: number;
  customVanityUrl?: string;
}

export interface VideoSyncPayload {
  isPlaying: boolean;
  currentTime: number;
  playbackRate?: number;
  senderId: string;
  action: 'play' | 'pause' | 'seek' | 'rate' | 'heartbeat';
}
