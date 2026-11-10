/**
 * SyncLounge - Production Watch-Party Application
 * Main Application Orchestrator & State Coordinator
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  RoomState,
  User,
  QueueItem,
  ChatMessage,
  StudyNote,
  FloatingReaction,
  VideoSourceMode,
  ControlMode,
  AmbienceTheme,
} from './types.ts';
import { Header } from './components/Header.tsx';
import { VideoPlayerArea } from './components/VideoPlayerArea.tsx';
import { FloatingFaceCams } from './components/FloatingFaceCams.tsx';
import { LoungeSidebar } from './components/LoungeSidebar.tsx';
import { SessionStatusBar } from './components/SessionStatusBar.tsx';
import { JoinCreateModal } from './components/JoinCreateModal.tsx';
import { ProUpgradeModal } from './components/ProUpgradeModal.tsx';
import { ArchitectureModal } from './components/ArchitectureModal.tsx';
import { useYouTubeSync } from './hooks/useYouTubeSync.ts';
import { useAudioDucker } from './hooks/useAudioDucker.ts';
import { useWebRTCVoice } from './hooks/useWebRTCVoice.ts';
import { useAmbienceSound } from './hooks/useAmbienceSound.ts';

export default function App() {
  // Navigation / Room Selection
  const [roomId, setRoomId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('Guest');
  const [isSocketConnected, setIsSocketConnected] = useState<boolean>(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [selfId, setSelfId] = useState<string>('');

  // Modals
  const [isProModalOpen, setIsProModalOpen] = useState<boolean>(false);
  const [isArchModalOpen, setIsArchModalOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'info' | 'success' | 'warning' } | null>(null);

  // Active Room State
  const [roomState, setRoomState] = useState<RoomState>({
    roomId: '',
    roomName: '',
    hostId: '',
    users: [],
    controlMode: 'democratic',
    theme: 'midnight',
    videoMode: 'youtube',
    youtubeId: 'EngW7tLk6R8',
    videoTitle: '4K Ultra HD Wildlife & Cinematic Nature Relaxation',
    localFileName: '',
    isPlaying: true,
    currentTime: 0,
    playbackRate: 1,
    lastSyncTimestamp: Date.now(),
    bufferingUsers: [],
    queue: [],
    skipVotes: [],
    messages: [],
    notes: [],
    pomodoro: {
      isActive: false,
      mode: 'work',
      timeLeft: 25 * 60,
      totalWorkDuration: 25 * 60,
      totalBreakDuration: 5 * 60,
    },
    isVipLocked: false,
  });

  // Floating Reactions Queue
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  // Check URL parameters on mount (?room=CODE, ?autostart=1)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room') || params.get('r');
    const autostart = params.get('autostart');

    if (urlRoom) {
      setRoomId(urlRoom.toUpperCase());
    } else if (autostart === '1') {
      setRoomId('DEMO99');
      setUserName('Auditor');
    }
  }, []);

  // Show auto-dismissing toast
  const showToast = useCallback((text: string, type: 'info' | 'success' | 'warning' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // 1. Web Audio Auto-Ducker Hook
  const {
    isEnabled: isAutoDuckEnabled,
    setIsEnabled: setIsAutoDuckEnabled,
    thresholdDb,
    setThresholdDb,
    duckPercent,
    setDuckPercent,
    isDucking,
    currentRmsDb,
    currentEffectiveVolume,
    registerAudioStream,
    unregisterAudioStream,
    simulateVoiceActivity,
  } = useAudioDucker({
    initialEnabled: true,
    initialThresholdDb: -42,
    targetDuckedPercent: 20,
    baseVolumePercent: 100,
    onEffectiveVolumeChange: (vol) => {
      // YouTube sync player volume
      ytPlayer.setVolume(vol);
    },
    onSpeakingStateChange: (isSpeaking) => {
      socket?.emit('webrtc:user_media_state', {
        isSpeaking,
      });
    },
  });

  // 2. WebRTC Voice Hook
  const {
    inVoiceRoom,
    localStream,
    remotePeers,
    isMicMuted,
    isCamOff,
    isScreenSharing,
    hardwareError,
    startMedia,
    leaveVoice,
    toggleMic,
    toggleCam,
    toggleScreenShare,
  } = useWebRTCVoice({
    socket,
    currentUserId: selfId,
    userName,
    onAudioStreamAdded: (stream, peerId) => {
      registerAudioStream(stream, peerId);
    },
    onAudioStreamRemoved: (peerId) => {
      unregisterAudioStream(peerId);
    },
  });

  // 3. Cozy Rain Ambience Hook
  const {
    isPlaying: isRainPlaying,
    volume: rainVolume,
    setRainVolume,
    toggleRain,
    startRain,
    stopRain,
  } = useAmbienceSound();

  // 4. Custom YouTube Player Hook
  const ytPlayer = useYouTubeSync({
    containerId: 'youtube-player-container',
    videoId: roomState.youtubeId,
    initialTime: roomState.currentTime,
    initialPlaying: roomState.isPlaying,
    onStateChangeByUser: (action, time) => {
      if (!socket || !roomId) return;
      socket.emit('video:state_change', {
        action,
        currentTime: time,
        isPlaying: action === 'play',
        playbackRate: roomState.playbackRate,
      });
    },
    onBufferingChange: (isBuffering) => {
      socket?.emit('video:buffering', { isBuffering });
    },
    onTimeUpdate: (currentT) => {
      setRoomState((prev) => ({ ...prev, currentTime: currentT }));
    },
    onVideoEnd: () => {
      // Auto-advance DJ queue when video ends
      if (roomState.queue.length > 0) {
        socket?.emit('queue:play_now', { itemId: roomState.queue[0].id });
      }
    },
  });

  // Precision 3-second heartbeat emission from host
  useEffect(() => {
    if (!socket || !roomId || roomState.hostId !== selfId) return;

    const heartbeatInterval = setInterval(() => {
      socket.emit('video:heartbeat', {
        currentTime: ytPlayer.currentTime,
        isPlaying: ytPlayer.isPlaying,
        playbackRate: roomState.playbackRate,
      });
    }, 3000);

    return () => clearInterval(heartbeatInterval);
  }, [socket, roomId, roomState.hostId, selfId, ytPlayer.currentTime, ytPlayer.isPlaying, roomState.playbackRate]);

  // Pomodoro countdown ticker (Host runs the authority tick)
  useEffect(() => {
    if (!socket || !roomId || roomState.hostId !== selfId || !roomState.pomodoro.isActive) return;

    const timer = setInterval(() => {
      const nextTime = Math.max(0, roomState.pomodoro.timeLeft - 1);
      socket.emit('pomodoro:action', {
        action: 'tick',
        duration: nextTime,
      });

      if (nextTime === 0) {
        const nextMode = roomState.pomodoro.mode === 'work' ? 'break' : 'work';
        socket.emit('pomodoro:action', {
          action: 'reset',
          mode: nextMode,
        });
        showToast(
          nextMode === 'break' ? '🎉 Pomodoro Focus complete! Enjoy a 5 min break.' : '⏰ Break finished! Back to focus.',
          'info'
        );
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [socket, roomId, roomState.hostId, selfId, roomState.pomodoro.isActive, roomState.pomodoro.timeLeft, roomState.pomodoro.mode, showToast]);

  // Handle Theme audio changes
  useEffect(() => {
    if (roomState.theme === 'cozy_rain') {
      startRain();
    } else {
      stopRain();
    }
  }, [roomState.theme, startRain, stopRain]);

  // Socket.io Connection & Event Listeners
  useEffect(() => {
    if (!roomId) return;

    const newSocket = io({
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      setIsSocketConnected(true);
      newSocket.emit('room:join', {
        roomId,
        userName,
      });
    });

    newSocket.on('room:init', ({ room, selfId: assignedSelfId }: { room: RoomState; selfId: string }) => {
      setRoomState(room);
      setSelfId(assignedSelfId);
    });

    newSocket.on('room:user_joined', ({ user, users }: { user: User; users: User[] }) => {
      setRoomState((prev) => ({ ...prev, users }));
      showToast(`${user.name} joined the lounge!`, 'info');
    });

    newSocket.on('room:user_left', ({ users }: { users: User[] }) => {
      setRoomState((prev) => ({ ...prev, users }));
    });

    // Remote Video Player Sync (Play, Pause, Seek)
    newSocket.on('video:sync', ({ action, currentTime, isPlaying, playbackRate }) => {
      ytPlayer.applyRemoteSync(action, currentTime, playbackRate);
      setRoomState((prev) => ({
        ...prev,
        currentTime,
        isPlaying,
        playbackRate: playbackRate || prev.playbackRate,
      }));
    });

    // 3-Second Heartbeat from Host
    newSocket.on('video:heartbeat', ({ currentTime, isPlaying, playbackRate }) => {
      ytPlayer.handleHeartbeat(currentTime, isPlaying);
      setRoomState((prev) => ({
        ...prev,
        currentTime,
        isPlaying,
        playbackRate: playbackRate || prev.playbackRate,
      }));
    });

    // Buffering status
    newSocket.on('video:buffering_update', ({ bufferingUsers }: { bufferingUsers: string[] }) => {
      setRoomState((prev) => ({ ...prev, bufferingUsers }));
    });

    // Source changed (YouTube vs Local File)
    newSocket.on('video:source_changed', (payload) => {
      setRoomState((prev) => ({
        ...prev,
        videoMode: payload.videoMode,
        youtubeId: payload.youtubeId || prev.youtubeId,
        videoTitle: payload.videoTitle || prev.videoTitle,
        localFileName: payload.localFileName || '',
        localFileUrl: payload.localFileUrl || '',
        currentTime: 0,
        isPlaying: true,
        skipVotes: [],
      }));
      ytPlayer.applyRemoteSync('seek', 0);
    });

    // DJ Queue Updated
    newSocket.on('queue:updated', ({ queue }: { queue: QueueItem[] }) => {
      setRoomState((prev) => ({ ...prev, queue }));
    });

    // Vote to Skip Update
    newSocket.on('queue:skip_votes_update', ({ skipVotes }: { skipVotes: string[] }) => {
      setRoomState((prev) => ({ ...prev, skipVotes }));
    });

    // Floating Reaction Received
    newSocket.on('room:reaction_received', (reaction: FloatingReaction) => {
      setReactions((prev) => [...prev.slice(-15), reaction]);
      // Prune after 3.2s
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
      }, 3200);
    });

    // Chat Message
    newSocket.on('chat:message', (msg: ChatMessage) => {
      setRoomState((prev) => ({
        ...prev,
        messages: [...prev.messages, msg],
      }));
    });

    // Study Notes
    newSocket.on('notes:updated', ({ notes }: { notes: StudyNote[] }) => {
      setRoomState((prev) => ({ ...prev, notes }));
    });

    // Pomodoro Timer
    newSocket.on('pomodoro:updated', ({ pomodoro }) => {
      setRoomState((prev) => ({ ...prev, pomodoro }));
    });

    // Ambience Theme Changed
    newSocket.on('room:theme_changed', ({ theme }: { theme: AmbienceTheme }) => {
      setRoomState((prev) => ({ ...prev, theme }));
    });

    // Control Mode Changed
    newSocket.on('room:control_mode_changed', ({ controlMode }: { controlMode: ControlMode }) => {
      setRoomState((prev) => ({ ...prev, controlMode }));
    });

    // Host Transferred
    newSocket.on('room:host_transferred', ({ hostId, users }: { hostId: string; users: User[] }) => {
      setRoomState((prev) => ({ ...prev, hostId, users }));
      showToast('Host permissions transferred.', 'info');
    });

    // VIP Pro Upgraded
    newSocket.on('vip:status_updated', ({ customVanityUrl }) => {
      setRoomState((prev) => ({
        ...prev,
        isVipLocked: false,
        customVanityUrl,
      }));
      showToast('🎉 This room has been upgraded to SyncLounge Pro!', 'success');
    });

    // Generic Room Toasts
    newSocket.on('room:toast', ({ message, type }: { message: string; type: 'info' | 'success' | 'warning' }) => {
      showToast(message, type);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [roomId, userName, showToast]);

  // Determine user control permissions (Host-Only vs Democratic)
  const isHost = roomState.hostId === selfId;
  const canControl = roomState.controlMode === 'democratic' || isHost;

  // Handlers for User Interactions
  const handlePlay = () => {
    ytPlayer.play();
    socket?.emit('video:state_change', {
      action: 'play',
      currentTime: ytPlayer.currentTime,
      isPlaying: true,
      playbackRate: roomState.playbackRate,
    });
  };

  const handlePause = () => {
    ytPlayer.pause();
    socket?.emit('video:state_change', {
      action: 'pause',
      currentTime: ytPlayer.currentTime,
      isPlaying: false,
      playbackRate: roomState.playbackRate,
    });
  };

  const handleSeek = (seconds: number) => {
    ytPlayer.seek(seconds);
    socket?.emit('video:state_change', {
      action: 'seek',
      currentTime: seconds,
      isPlaying: ytPlayer.isPlaying,
      playbackRate: roomState.playbackRate,
    });
  };

  const handlePlaybackRateChange = (rate: number) => {
    ytPlayer.setPlaybackRate(rate);
    socket?.emit('video:state_change', {
      action: 'rate',
      currentTime: ytPlayer.currentTime,
      isPlaying: ytPlayer.isPlaying,
      playbackRate: rate,
    });
  };

  useEffect(() => {
    const handleKeyboardShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (event.key === '?') {
        event.preventDefault();
        setIsShortcutsOpen((open) => !open);
        return;
      }
      if (event.key.toLowerCase() === ' ' || event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!canControl) {
          showToast('Only the host can control playback in this room.', 'warning');
          return;
        }
        if (ytPlayer.isPlaying) handlePause();
        else handlePlay();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (!canControl) return;
        event.preventDefault();
        const offset = event.key === 'ArrowLeft' ? -10 : 10;
        handleSeek(Math.max(0, ytPlayer.currentTime + offset));
      }
    };

    window.addEventListener('keydown', handleKeyboardShortcut);
    return () => window.removeEventListener('keydown', handleKeyboardShortcut);
  }, [canControl, showToast, ytPlayer.currentTime, ytPlayer.isPlaying]);

  const handleSendReaction = (emoji: string, label: string) => {
    socket?.emit('room:reaction', { emoji, label });
  };

  const handleSwitchMode = (mode: VideoSourceMode) => {
    socket?.emit('video:set_source', {
      videoMode: mode,
      youtubeId: roomState.youtubeId,
      videoTitle: mode === 'local' ? (roomState.localFileName || 'Local Movie File') : roomState.videoTitle,
      localFileName: roomState.localFileName,
      localFileUrl: mode === 'local' ? (roomState.localFileUrl || '') : '',
    });
  };

  const handleSelectLocalFile = (file: File) => {
    socket?.emit('video:set_source', {
      videoMode: 'local',
      videoTitle: file.name,
      localFileName: file.name,
      localFileUrl: '',
    });
  };

  const handleSelectSampleVideo = (sample: { name: string; url: string }) => {
    socket?.emit('video:set_source', {
      videoMode: 'local',
      videoTitle: sample.name,
      localFileName: sample.name,
      localFileUrl: sample.url,
    });
  };

  // If user hasn't joined or created a room yet, show the Join/Create screen
  if (!roomId) {
    return (
      <div className="min-h-screen bg-[#0b0d12] text-white flex flex-col justify-center items-center p-4">
        <JoinCreateModal
          onJoinOrCreate={(newRoomId, newUserName) => {
            setUserName(newUserName);
            setRoomId(newRoomId);
          }}
        />
      </div>
    );
  }

  // Theme wrapper styling
  const getThemeWrapperClass = () => {
    if (roomState.theme === 'cozy_rain') {
      return 'bg-gradient-to-b from-stone-950 via-neutral-950 to-amber-950/20';
    }
    if (roomState.theme === 'study') {
      return 'bg-gradient-to-b from-slate-950 via-neutral-950 to-emerald-950/20';
    }
    // Midnight Cinema (Default)
    return 'bg-[#0b0d12]';
  };

  return (
    <div className={`min-h-screen flex flex-col text-neutral-100 ${getThemeWrapperClass()} transition-colors duration-500`}>
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top duration-200">
          <div
            className={`px-4 py-2 rounded-2xl shadow-2xl border text-xs font-semibold backdrop-blur-md flex items-center gap-2 ${
              toastMessage.type === 'warning'
                ? 'bg-amber-500/20 text-amber-200 border-amber-500/30'
                : toastMessage.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/30'
                : 'bg-neutral-900/90 text-neutral-200 border-white/10'
            }`}
          >
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Main Header */}
      <Header
        roomId={roomId}
        theme={roomState.theme}
        onChangeTheme={(theme) => socket?.emit('room:theme_change', { theme })}
        controlMode={roomState.controlMode}
        userCount={roomState.users.length}
        isHost={isHost}
        isProUpgraded={Boolean(roomState.customVanityUrl)}
        customVanityUrl={roomState.customVanityUrl}
        onOpenProModal={() => setIsProModalOpen(true)}
        onOpenArchModal={() => setIsArchModalOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onLeaveRoom={() => setRoomId(null)}
      />

      <div className="mx-auto w-full max-w-[1720px] px-3 pt-3 sm:px-5 lg:px-6">
        <SessionStatusBar
          isConnected={isSocketConnected}
          userCount={roomState.users.length}
          queueCount={roomState.queue.length}
          notesCount={roomState.notes.length}
          playbackRate={roomState.playbackRate}
          isPlaying={ytPlayer.isPlaying}
        />
      </div>

      {/* Main Watch Party Responsive Split Screen Layout */}
      <main className="mx-auto grid w-full max-w-[1720px] flex-1 grid-cols-1 items-start gap-4 p-3 sm:p-5 lg:grid-cols-12 lg:p-6">
        {/* Left / Top (65% width on desktop): Video Player Area + Floating WebRTC Face-Cams */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          <VideoPlayerArea
            videoMode={roomState.videoMode}
            theme={roomState.theme}
            youtubeId={roomState.youtubeId}
            videoTitle={roomState.videoTitle}
            localFileName={roomState.localFileName}
            localFileUrl={roomState.localFileUrl}
            isPlaying={ytPlayer.isPlaying}
            currentTime={ytPlayer.currentTime}
            duration={ytPlayer.duration}
            bufferingUsers={roomState.bufferingUsers}
            playerError={ytPlayer.playerError}
            isDucking={isDucking}
            duckPercent={duckPercent}
            effectiveVolume={currentEffectiveVolume}
            reactions={reactions}
            onPlay={handlePlay}
            onPause={handlePause}
            onSeek={handleSeek}
            onPlaybackRateChange={handlePlaybackRateChange}
            onSetVolume={(vol) => ytPlayer.setVolume(vol)}
            onSwitchMode={handleSwitchMode}
            onSelectLocalFile={handleSelectLocalFile}
            onSelectSampleVideo={handleSelectSampleVideo}
            onSendReaction={handleSendReaction}
            canControl={canControl}
          />

          {/* WebRTC Face-Cams & Voice Channel Bar */}
          <FloatingFaceCams
            inVoiceRoom={inVoiceRoom}
            localStream={localStream}
            remotePeers={remotePeers}
            userName={userName}
            isHost={isHost}
            isMicMuted={isMicMuted}
            isCamOff={isCamOff}
            isScreenSharing={isScreenSharing}
            hardwareError={hardwareError}
            onJoinVoice={() => startMedia(true, true)}
            onLeaveVoice={leaveVoice}
            onToggleMic={toggleMic}
            onToggleCam={toggleCam}
            onToggleScreenShare={toggleScreenShare}
            isSpeakingSelf={isDucking}
          />
        </section>

        {/* Right / Bottom (35% width on desktop): Interactive Lounge Sidebar (Queue + Chat + Study Notes + Settings) */}
        <aside className="h-[min(70vh,600px)] lg:sticky lg:top-16 lg:col-span-4 lg:h-[calc(100vh-140px)]">
          <LoungeSidebar
            queue={roomState.queue}
            skipVotes={roomState.skipVotes}
            totalMembers={roomState.users.length}
            messages={roomState.messages}
            notes={roomState.notes}
            pomodoro={roomState.pomodoro}
            currentTime={ytPlayer.currentTime}
            currentUserId={selfId}
            canControl={canControl}
            onAddToQueue={(item) => socket?.emit('queue:add', item)}
            onUpvoteItem={(itemId) => socket?.emit('queue:upvote', { itemId })}
            onRemoveItem={(itemId) => socket?.emit('queue:remove', { itemId })}
            onPlayNow={(itemId) => socket?.emit('queue:play_now', { itemId })}
            onVoteSkip={() => socket?.emit('queue:vote_skip')}
            onSendMessage={(text, attachedTimestamp) => socket?.emit('chat:send', { text, attachedTimestamp })}
            onSeekToTimestamp={handleSeek}
            onAddNote={(text, timestamp) => socket?.emit('notes:add', { text, timestamp })}
            onDeleteNote={(noteId) => socket?.emit('notes:delete', { noteId })}
            onPomodoroAction={(action, mode) => socket?.emit('pomodoro:action', { action, mode })}
            isAutoDuckEnabled={isAutoDuckEnabled}
            onToggleAutoDuck={setIsAutoDuckEnabled}
            thresholdDb={thresholdDb}
            onChangeThresholdDb={setThresholdDb}
            duckPercent={duckPercent}
            onChangeDuckPercent={setDuckPercent}
            currentRmsDb={currentRmsDb}
            isDucking={isDucking}
            onSimulateVoicePulse={simulateVoiceActivity}
            theme={roomState.theme}
            isRainPlaying={isRainPlaying}
            rainVolume={rainVolume}
            onToggleRain={toggleRain}
            onChangeRainVolume={setRainVolume}
            controlMode={roomState.controlMode}
            onToggleControlMode={(controlMode) => socket?.emit('room:toggle_control_mode', { controlMode })}
            users={roomState.users}
            hostId={roomState.hostId}
            isHost={isHost}
            onTransferHost={(newHostId) => socket?.emit('room:transfer_host', { newHostId })}
          />
        </aside>
      </main>

      {/* Pro Lounge Upgrade Modal */}
      <ProUpgradeModal
        isOpen={isProModalOpen}
        onClose={() => setIsProModalOpen(false)}
        roomId={roomId}
        isAlreadyPro={Boolean(roomState.customVanityUrl)}
        onApplyUpgrade={(vanityUrl) => {
          socket?.emit('vip:upgrade_applied', { customVanityUrl: vanityUrl });
        }}
      />

      {/* Step 1 Architecture Diagram Modal */}
      <ArchitectureModal
        isOpen={isArchModalOpen}
        onClose={() => setIsArchModalOpen(false)}
      />

      {isShortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
          onClick={() => setIsShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-neutral-900 p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="shortcuts-title" className="text-base font-bold text-white">Keyboard shortcuts</h2>
                <p className="mt-1 text-xs text-neutral-400">Use these while the player is focused.</p>
              </div>
              <button type="button" onClick={() => setIsShortcutsOpen(false)} className="rounded-lg px-2 py-1 text-neutral-400 hover:bg-white/10 hover:text-white" aria-label="Close shortcuts">×</button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['Space / K', 'Play or pause'],
                ['← / →', 'Seek 10 seconds'],
                ['?', 'Open or close this panel'],
              ].map(([key, description]) => (
                <div key={key} className="flex items-center justify-between rounded-xl bg-neutral-950/70 px-3 py-2">
                  <span className="text-neutral-300">{description}</span>
                  <kbd className="rounded-md border border-white/10 bg-neutral-800 px-2 py-1 font-mono text-[10px] text-rose-200">{key}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
