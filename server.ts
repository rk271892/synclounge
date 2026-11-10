/**
 * SyncLounge Full-Stack Real-Time Server
 * Express + Socket.io + Vite Middleware
 */

import express from 'express';
import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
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
} from './src/types.ts';
import { checkSkipThreshold, generateRoomCode } from './src/utils/syncMath.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = 3000;

// In-Memory Room Store
const rooms = new Map<string, RoomState>();

// Helper to initialize a new room state
function createDefaultRoom(roomId: string, hostUser: User): RoomState {
  return {
    roomId,
    roomName: `Lounge #${roomId}`,
    hostId: hostUser.id,
    users: [hostUser],
    controlMode: 'democratic',
    theme: 'midnight',
    videoMode: 'youtube',
    youtubeId: 'EngW7tLk6R8', // 4K Nature & Wildlife Relaxation
    videoTitle: '4K Ultra HD Wildlife & Cinematic Nature Relaxation',
    localFileName: '',
    localFileUrl: '',
    isPlaying: true,
    currentTime: 0,
    playbackRate: 1,
    lastSyncTimestamp: Date.now(),
    bufferingUsers: [],
    queue: [
      {
        id: 'q1',
        title: 'Cyberpunk Synthwave & Chill Vibes [4K Ambient Animation]',
        url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
        videoId: '4xDzrJKXOOY',
        addedBy: 'SyncBot',
        votes: [],
      },
      {
        id: 'q2',
        title: 'Deep Ocean Blue Planet 4K Relaxation & Whales',
        url: 'https://www.youtube.com/watch?v=qREKP9oijWI',
        videoId: 'qREKP9oijWI',
        addedBy: 'SyncBot',
        votes: [],
      },
    ],
    skipVotes: [],
    messages: [
      {
        id: 'm-welcome',
        senderId: 'system',
        senderName: 'SyncLounge Bot',
        text: `Welcome to Room #${roomId}! Invite friends with your 6-character room code or link. Toggle between YouTube and Zero-Server Local File Sync anytime.`,
        timestamp: Date.now(),
        isSystem: true,
      },
    ],
    notes: [
      {
        id: 'n1',
        authorId: hostUser.id,
        authorName: hostUser.name,
        timestamp: 0,
        text: 'SyncLounge Session started: shared notes with one-click timestamp jumps!',
        createdAt: Date.now(),
      },
    ],
    pomodoro: {
      isActive: false,
      mode: 'work',
      timeLeft: 25 * 60,
      totalWorkDuration: 25 * 60,
      totalBreakDuration: 5 * 60,
    },
    isVipLocked: false,
    vipPrice: 9.99,
  };
}

// REST endpoints for health check & quick room status
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    totalRooms: rooms.size,
    uptime: process.uptime(),
    timestamp: Date.now(),
  });
});

app.get('/api/room/:roomId', (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = rooms.get(roomId);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  return res.json({
    roomId: room.roomId,
    userCount: room.users.length,
    videoTitle: room.videoTitle,
    videoMode: room.videoMode,
    isVipLocked: room.isVipLocked,
  });
});

// Real-Time Socket.io Room Logic
io.on('connection', (socket: Socket) => {
  let currentRoomId: string | null = null;
  let currentUser: User | null = null;

  // 1. Join or Create Room
  socket.on('room:join', ({ roomId, userName, avatar }) => {
    const cleanRoomId = (roomId || generateRoomCode()).toUpperCase().trim();
    currentRoomId = cleanRoomId;
    socket.join(cleanRoomId);

    let room = rooms.get(cleanRoomId);
    const isFirstUser = !room || room.users.length === 0;

    currentUser = {
      id: socket.id,
      name: userName || `Guest-${socket.id.slice(0, 4)}`,
      avatar: avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${socket.id}`,
      isHost: isFirstUser,
      isMuted: false,
      isVideoOff: true,
      isSpeaking: false,
      isBuffering: false,
      joinedAt: Date.now(),
    };

    if (!room) {
      room = createDefaultRoom(cleanRoomId, currentUser);
      rooms.set(cleanRoomId, room);
    } else {
      // Remove any lingering user with same socket ID
      room.users = room.users.filter((u) => u.id !== socket.id);
      room.users.push(currentUser);
    }

    // Send full current room state to joined user
    socket.emit('room:init', {
      room,
      selfId: socket.id,
      isHost: currentUser.isHost,
    });

    // Notify room of new user
    socket.to(cleanRoomId).emit('room:user_joined', {
      user: currentUser,
      users: room.users,
    });

    // Broadcast system message
    const joinMsg: ChatMessage = {
      id: `sys-join-${Date.now()}-${socket.id.slice(0, 4)}`,
      senderId: 'system',
      senderName: 'System',
      text: `${currentUser.name} joined the lounge.`,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.messages.push(joinMsg);
    io.to(cleanRoomId).emit('chat:message', joinMsg);
  });

  // 2. Video Player Sync (Play, Pause, Seek, Rate)
  socket.on('video:state_change', ({ action, currentTime, isPlaying, playbackRate }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    // Check control permissions
    if (room.controlMode === 'host_only' && socket.id !== room.hostId) {
      socket.emit('room:toast', {
        type: 'warning',
        message: 'Host-Only mode is enabled. Only the host can control playback.',
      });
      return;
    }

    room.currentTime = typeof currentTime === 'number' ? currentTime : room.currentTime;
    room.isPlaying = typeof isPlaying === 'boolean' ? isPlaying : room.isPlaying;
    if (typeof playbackRate === 'number') room.playbackRate = playbackRate;
    room.lastSyncTimestamp = Date.now();

    // Broadcast sync to other clients (skip sender to prevent echo loop)
    socket.to(currentRoomId).emit('video:sync', {
      action,
      currentTime: room.currentTime,
      isPlaying: room.isPlaying,
      playbackRate: room.playbackRate,
      senderId: socket.id,
      timestamp: Date.now(),
    });
  });

  // 3. Precision Heartbeat Sync (Sent by Host every 3 seconds)
  socket.on('video:heartbeat', ({ currentTime, isPlaying, playbackRate }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    // Only host or designated broadcaster provides authoritative heartbeat
    if (socket.id === room.hostId) {
      room.currentTime = currentTime;
      room.isPlaying = isPlaying;
      if (playbackRate) room.playbackRate = playbackRate;
      room.lastSyncTimestamp = Date.now();

      socket.to(currentRoomId).emit('video:heartbeat', {
        currentTime: room.currentTime,
        isPlaying: room.isPlaying,
        playbackRate: room.playbackRate,
        timestamp: Date.now(),
      });
    }
  });

  // 4. Buffering Notification
  socket.on('video:buffering', ({ isBuffering }) => {
    if (!currentRoomId || !currentUser) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    currentUser.isBuffering = isBuffering;
    if (isBuffering) {
      if (!room.bufferingUsers.includes(currentUser.name)) {
        room.bufferingUsers.push(currentUser.name);
      }
    } else {
      room.bufferingUsers = room.bufferingUsers.filter((name) => name !== currentUser?.name);
    }

    io.to(currentRoomId).emit('video:buffering_update', {
      bufferingUsers: room.bufferingUsers,
    });
  });

  // 5. Change Video Source (YouTube URL/ID or Local File Mode)
  socket.on('video:set_source', ({ videoMode, youtubeId, videoTitle, localFileName, localFileUrl }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    if (room.controlMode === 'host_only' && socket.id !== room.hostId) {
      socket.emit('room:toast', {
        type: 'warning',
        message: 'Host-Only mode is enabled. Only host can change media source.',
      });
      return;
    }

    room.videoMode = videoMode || 'youtube';
    if (youtubeId) room.youtubeId = youtubeId;
    if (videoTitle) room.videoTitle = videoTitle;
    if (localFileName !== undefined) room.localFileName = localFileName;
    if (localFileUrl !== undefined) room.localFileUrl = localFileUrl;
    room.currentTime = 0;
    room.isPlaying = true;
    room.lastSyncTimestamp = Date.now();
    room.skipVotes = []; // Reset skip votes for new media

    io.to(currentRoomId).emit('video:source_changed', {
      videoMode: room.videoMode,
      youtubeId: room.youtubeId,
      videoTitle: room.videoTitle,
      localFileName: room.localFileName,
      localFileUrl: room.localFileUrl,
      currentTime: 0,
      isPlaying: true,
      skipVotes: [],
    });

    const changeMsg: ChatMessage = {
      id: `sys-src-${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      text: `Now playing: ${room.videoTitle} (${room.videoMode === 'youtube' ? 'YouTube' : 'Local File Sync'})`,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.messages.push(changeMsg);
    io.to(currentRoomId).emit('chat:message', changeMsg);
  });

  // 6. DJ Queue Management
  socket.on('queue:add', (item: Omit<QueueItem, 'id' | 'votes'>) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    const newItem: QueueItem = {
      ...item,
      id: `q-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      votes: [socket.id],
    };

    room.queue.push(newItem);
    io.to(currentRoomId).emit('queue:updated', { queue: room.queue });

    const qMsg: ChatMessage = {
      id: `sys-q-${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      text: `${currentUser?.name || 'Someone'} added "${newItem.title}" to the lounge queue.`,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.messages.push(qMsg);
    io.to(currentRoomId).emit('chat:message', qMsg);
  });

  socket.on('queue:upvote', ({ itemId }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    const target = room.queue.find((q) => q.id === itemId);
    if (target) {
      if (target.votes.includes(socket.id)) {
        target.votes = target.votes.filter((id) => id !== socket.id);
      } else {
        target.votes.push(socket.id);
      }
      // Sort by upvote count descending
      room.queue.sort((a, b) => b.votes.length - a.votes.length);
      io.to(currentRoomId).emit('queue:updated', { queue: room.queue });
    }
  });

  socket.on('queue:remove', ({ itemId }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    room.queue = room.queue.filter((q) => q.id !== itemId);
    io.to(currentRoomId).emit('queue:updated', { queue: room.queue });
  });

  socket.on('queue:play_now', ({ itemId }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    if (room.controlMode === 'host_only' && socket.id !== room.hostId) {
      socket.emit('room:toast', {
        type: 'warning',
        message: 'Only the host can jump to a queued track.',
      });
      return;
    }

    const itemIdx = room.queue.findIndex((q) => q.id === itemId);
    if (itemIdx >= 0) {
      const item = room.queue.splice(itemIdx, 1)[0];
      room.videoMode = 'youtube';
      room.youtubeId = item.videoId;
      room.videoTitle = item.title;
      room.currentTime = 0;
      room.isPlaying = true;
      room.skipVotes = [];

      io.to(currentRoomId).emit('video:source_changed', {
        videoMode: 'youtube',
        youtubeId: item.videoId,
        videoTitle: item.title,
        localFileName: '',
        currentTime: 0,
        isPlaying: true,
        skipVotes: [],
      });
      io.to(currentRoomId).emit('queue:updated', { queue: room.queue });
    }
  });

  // 7. Democratic Vote to Skip (> 50% threshold)
  socket.on('queue:vote_skip', () => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    if (!room.skipVotes.includes(socket.id)) {
      room.skipVotes.push(socket.id);
    } else {
      room.skipVotes = room.skipVotes.filter((id) => id !== socket.id);
    }

    const totalMembers = room.users.length;
    const votesCount = room.skipVotes.length;
    const shouldSkip = checkSkipThreshold(votesCount, totalMembers);

    if (shouldSkip) {
      // Advance to next in queue if available
      room.skipVotes = [];
      if (room.queue.length > 0) {
        const next = room.queue.shift()!;
        room.videoMode = 'youtube';
        room.youtubeId = next.videoId;
        room.videoTitle = next.title;
        room.currentTime = 0;
        room.isPlaying = true;

        io.to(currentRoomId).emit('video:source_changed', {
          videoMode: 'youtube',
          youtubeId: next.videoId,
          videoTitle: next.title,
          localFileName: '',
          currentTime: 0,
          isPlaying: true,
          skipVotes: [],
        });
        io.to(currentRoomId).emit('queue:updated', { queue: room.queue });

        io.to(currentRoomId).emit('room:toast', {
          type: 'success',
          message: `Vote to skip passed (${votesCount}/${totalMembers}). Now playing: ${next.title}`,
        });
      } else {
        // No item in queue: restart current or notify
        room.currentTime = 0;
        io.to(currentRoomId).emit('video:sync', {
          action: 'seek',
          currentTime: 0,
          isPlaying: room.isPlaying,
          playbackRate: room.playbackRate,
          senderId: 'system',
          timestamp: Date.now(),
        });
        io.to(currentRoomId).emit('room:toast', {
          type: 'info',
          message: `Vote to skip passed, but queue is empty! Rewound to start.`,
        });
      }
    } else {
      io.to(currentRoomId).emit('queue:skip_votes_update', {
        skipVotes: room.skipVotes,
        totalMembers,
      });
    }
  });

  // 8. On-Screen Floating Reactions & Haptics
  socket.on('room:reaction', ({ emoji, label }) => {
    if (!currentRoomId || !currentUser) return;
    const reaction: FloatingReaction = {
      id: `rx-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      emoji,
      label: label || 'reaction',
      senderName: currentUser.name,
      timestamp: Date.now(),
      xOffset: Math.floor(Math.random() * 75) + 12, // 12% to 87% along width
    };

    io.to(currentRoomId).emit('room:reaction_received', reaction);
  });

  // 9. Real-Time Chat Messages
  socket.on('chat:send', ({ text, attachedTimestamp }) => {
    if (!currentRoomId || !currentUser || !text?.trim()) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${socket.id.slice(0, 4)}`,
      senderId: socket.id,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      text: text.trim(),
      timestamp: Date.now(),
      attachedTimestamp: typeof attachedTimestamp === 'number' ? attachedTimestamp : undefined,
    };

    room.messages.push(msg);
    // Keep last 150 messages in memory
    if (room.messages.length > 150) {
      room.messages.shift();
    }

    io.to(currentRoomId).emit('chat:message', msg);
  });

  // 10. Study Mode Timestamped Notes
  socket.on('notes:add', ({ text, timestamp }) => {
    if (!currentRoomId || !currentUser || !text?.trim()) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    const note: StudyNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      authorId: socket.id,
      authorName: currentUser.name,
      timestamp: Math.max(0, Math.floor(timestamp || 0)),
      text: text.trim(),
      createdAt: Date.now(),
    };

    room.notes.push(note);
    // Sort notes by video timestamp
    room.notes.sort((a, b) => a.timestamp - b.timestamp);

    io.to(currentRoomId).emit('notes:updated', { notes: room.notes });
  });

  socket.on('notes:delete', ({ noteId }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    room.notes = room.notes.filter((n) => n.id !== noteId);
    io.to(currentRoomId).emit('notes:updated', { notes: room.notes });
  });

  // 11. Synced Pomodoro Timer for Study Mode
  socket.on('pomodoro:action', ({ action, mode, duration }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    if (action === 'start') {
      room.pomodoro.isActive = true;
    } else if (action === 'pause') {
      room.pomodoro.isActive = false;
    } else if (action === 'reset') {
      room.pomodoro.isActive = false;
      room.pomodoro.mode = mode || 'work';
      room.pomodoro.timeLeft =
        room.pomodoro.mode === 'work'
          ? room.pomodoro.totalWorkDuration
          : room.pomodoro.totalBreakDuration;
    } else if (action === 'tick') {
      if (typeof duration === 'number') {
        room.pomodoro.timeLeft = Math.max(0, duration);
      }
    }

    io.to(currentRoomId).emit('pomodoro:updated', { pomodoro: room.pomodoro });
  });

  // 12. Room Ambience Theme Switcher (Midnight Cinema, Cozy Rain, Study Mode)
  socket.on('room:theme_change', ({ theme }: { theme: AmbienceTheme }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    room.theme = theme;
    io.to(currentRoomId).emit('room:theme_changed', { theme });
  });

  // 13. Control Mode Toggle (Host-Only vs Democratic)
  socket.on('room:toggle_control_mode', ({ controlMode }: { controlMode: ControlMode }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    if (socket.id !== room.hostId) {
      socket.emit('room:toast', {
        type: 'warning',
        message: 'Only host can change room permissions.',
      });
      return;
    }

    room.controlMode = controlMode;
    io.to(currentRoomId).emit('room:control_mode_changed', { controlMode });

    const modeMsg: ChatMessage = {
      id: `sys-cm-${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      text: `Room control changed to ${controlMode === 'host_only' ? 'Host-Only' : 'Democratic Mode (Anyone can pause/seek)'}.`,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.messages.push(modeMsg);
    io.to(currentRoomId).emit('chat:message', modeMsg);
  });

  // 14. Transfer Host
  socket.on('room:transfer_host', ({ newHostId }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room || socket.id !== room.hostId) return;

    const targetUser = room.users.find((u) => u.id === newHostId);
    if (targetUser) {
      room.users.forEach((u) => (u.isHost = u.id === newHostId));
      room.hostId = newHostId;
      io.to(currentRoomId).emit('room:host_transferred', {
        hostId: newHostId,
        users: room.users,
      });
    }
  });

  // 15. WebRTC Mesh Signaling for Voice / Video / Face-Cam
  socket.on('webrtc:signal', ({ targetId, signal, type }) => {
    // Relay signaling offer, answer, or ice candidate to specific peer
    io.to(targetId).emit('webrtc:signal', {
      senderId: socket.id,
      senderName: currentUser?.name || 'Peer',
      signal,
      type,
    });
  });

  // 16. WebRTC Speaking & Media State (Mute, Video Off, Speaking indicator)
  socket.on('webrtc:user_media_state', ({ isMuted, isVideoOff, isSpeaking }) => {
    if (!currentRoomId || !currentUser) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    if (typeof isMuted === 'boolean') currentUser.isMuted = isMuted;
    if (typeof isVideoOff === 'boolean') currentUser.isVideoOff = isVideoOff;
    if (typeof isSpeaking === 'boolean') currentUser.isSpeaking = isSpeaking;

    socket.to(currentRoomId).emit('webrtc:user_media_update', {
      userId: socket.id,
      isMuted: currentUser.isMuted,
      isVideoOff: currentUser.isVideoOff,
      isSpeaking: currentUser.isSpeaking,
    });
  });

  // 17. VIP Gate / Pro Lounge Activation
  socket.on('vip:upgrade_applied', ({ customVanityUrl }) => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    room.isVipLocked = false;
    room.customVanityUrl = customVanityUrl || `synclounge.tv/vip/${currentRoomId.toLowerCase()}`;

    io.to(currentRoomId).emit('vip:status_updated', {
      isVipLocked: false,
      customVanityUrl: room.customVanityUrl,
    });

    const vipMsg: ChatMessage = {
      id: `sys-vip-${Date.now()}`,
      senderId: 'system',
      senderName: 'SyncLounge VIP',
      text: `🎉 Room upgraded to Pro Lounge! Custom URL: ${room.customVanityUrl} & Unlimited 4K Local Sync unlocked!`,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.messages.push(vipMsg);
    io.to(currentRoomId).emit('chat:message', vipMsg);
  });

  // 18. Disconnect Cleanup
  socket.on('disconnect', () => {
    if (!currentRoomId) return;
    const room = rooms.get(currentRoomId);
    if (!room) return;

    // Remove user
    const departingName = currentUser?.name || 'A participant';
    room.users = room.users.filter((u) => u.id !== socket.id);
    room.bufferingUsers = room.bufferingUsers.filter((name) => name !== currentUser?.name);
    room.skipVotes = room.skipVotes.filter((id) => id !== socket.id);

    // If host left, transfer to next active user
    if (room.hostId === socket.id && room.users.length > 0) {
      room.users[0].isHost = true;
      room.hostId = room.users[0].id;
      io.to(currentRoomId).emit('room:host_transferred', {
        hostId: room.hostId,
        users: room.users,
      });
    }

    // Clean up empty rooms after 1 hour of inactivity
    if (room.users.length === 0) {
      setTimeout(() => {
        const check = rooms.get(currentRoomId!);
        if (check && check.users.length === 0) {
          rooms.delete(currentRoomId!);
        }
      }, 3600000);
    } else {
      io.to(currentRoomId).emit('room:user_left', {
        userId: socket.id,
        users: room.users,
      });

      const leaveMsg: ChatMessage = {
        id: `sys-leave-${Date.now()}-${socket.id.slice(0, 4)}`,
        senderId: 'system',
        senderName: 'System',
        text: `${departingName} left the lounge.`,
        timestamp: Date.now(),
        isSystem: true,
      };
      room.messages.push(leaveMsg);
      io.to(currentRoomId).emit('chat:message', leaveMsg);
    }
  });
});

// Vite Middleware Integration for Dev / Static serving for Prod
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[SyncLounge] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[SyncLounge] Failed to start server:', err);
  process.exit(1);
});
