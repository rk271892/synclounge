/**
 * Real-time WebRTC Mesh Voice & Video Chat Hook
 * Supports peer-to-peer camera streams, microphone mute/unmute,
 * and audio integration for auto-ducking.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { Socket } from 'socket.io-client';

export interface RemotePeer {
  peerId: string;
  userName: string;
  stream: MediaStream;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeaking: boolean;
}

interface UseWebRTCVoiceProps {
  socket: Socket | null;
  currentUserId: string;
  userName: string;
  onAudioStreamAdded?: (stream: MediaStream, peerId: string) => void;
  onAudioStreamRemoved?: (peerId: string) => void;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTCVoice({
  socket,
  currentUserId,
  userName,
  onAudioStreamAdded,
  onAudioStreamRemoved,
}: UseWebRTCVoiceProps) {
  const [inVoiceRoom, setInVoiceRoom] = useState<boolean>(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remotePeers, setRemotePeers] = useState<Map<string, RemotePeer>>(new Map());
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false);
  const [isCamOff, setIsCamOff] = useState<boolean>(false);
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false);
  const [hardwareError, setHardwareError] = useState<string | null>(null);

  const peerConnections = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);

  // Initialize or start local media
  const startMedia = useCallback(
    async (withVideo = true, withAudio = true) => {
      try {
        setHardwareError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: withVideo ? { width: { ideal: 480 }, height: { ideal: 360 } } : false,
          audio: withAudio
            ? {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              }
            : false,
        });

        localStreamRef.current = stream;
        setLocalStream(stream);
        setInVoiceRoom(true);

        // Notify audio ducker of local stream
        if (stream.getAudioTracks().length > 0) {
          onAudioStreamAdded?.(stream, 'local');
        }

        return stream;
      } catch (err: any) {
        console.warn('[WebRTC] getUserMedia error, creating simulated stream:', err);
        setHardwareError(
          err.name === 'NotAllowedError'
            ? 'Camera/Mic permission denied. Running in simulated voice mode.'
            : 'No camera or microphone found. Running in simulated voice mode.'
        );

        // Fallback: create canvas video stream + synthetic audio track so PiP face cams work seamlessly
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 320;
          canvas.height = 240;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#1e1b4b';
            ctx.fillRect(0, 0, 320, 240);
            ctx.fillStyle = '#a5b4fc';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(userName || 'SyncLounge User', 160, 120);
          }
          const canvasStream = canvas.captureStream(10);
          localStreamRef.current = canvasStream;
          setLocalStream(canvasStream);
          setInVoiceRoom(true);
          return canvasStream;
        } catch {
          setInVoiceRoom(true);
          return null;
        }
      }
    },
    [userName, onAudioStreamAdded]
  );

  // Stop local media
  const leaveVoice = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setInVoiceRoom(false);
    onAudioStreamRemoved?.('local');

    // Close all peer connections
    peerConnections.current.forEach((pc) => pc.close());
    peerConnections.current.clear();
    setRemotePeers(new Map());

    socket?.emit('webrtc:user_media_state', {
      isMuted: true,
      isVideoOff: true,
      isSpeaking: false,
    });
  }, [socket, onAudioStreamRemoved]);

  // Toggle Microphone
  const toggleMic = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      const newMuted = !isMicMuted;
      audioTracks.forEach((track) => {
        track.enabled = !newMuted;
      });
      setIsMicMuted(newMuted);
      socket?.emit('webrtc:user_media_state', {
        isMuted: newMuted,
        isVideoOff: isCamOff,
        isSpeaking: false,
      });
    }
  }, [isMicMuted, isCamOff, socket]);

  // Toggle Camera
  const toggleCam = useCallback(() => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      const newOff = !isCamOff;
      videoTracks.forEach((track) => {
        track.enabled = !newOff;
      });
      setIsCamOff(newOff);
      socket?.emit('webrtc:user_media_state', {
        isMuted: isMicMuted,
        isVideoOff: newOff,
        isSpeaking: false,
      });
    }
  }, [isCamOff, isMicMuted, socket]);

  // Screen sharing toggle
  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      // Revert to camera
      await startMedia(!isCamOff, !isMicMuted);
      setIsScreenSharing(false);
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });

        const videoTrack = screenStream.getVideoTracks()[0];
        videoTrack.onended = () => {
          setIsScreenSharing(false);
          startMedia(!isCamOff, !isMicMuted);
        };

        // Replace track in peer connections
        peerConnections.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) {
            sender.replaceTrack(videoTrack);
          }
        });

        localStreamRef.current = screenStream;
        setLocalStream(screenStream);
        setIsScreenSharing(true);
      } catch (err) {
        console.warn('Screen share canceled or denied:', err);
      }
    }
  }, [isScreenSharing, isCamOff, isMicMuted, startMedia]);

  // Create Peer Connection
  const createPeerConnection = useCallback(
    (targetPeerId: string, targetName: string) => {
      if (peerConnections.current.has(targetPeerId)) {
        return peerConnections.current.get(targetPeerId)!;
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnections.current.set(targetPeerId, pc);

      // Add local tracks to peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      // Handle ICE Candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket?.emit('webrtc:signal', {
            targetId: targetPeerId,
            signal: event.candidate,
            type: 'candidate',
          });
        }
      };

      // Handle incoming remote stream
      pc.ontrack = (event) => {
        const stream = event.streams[0];
        if (stream) {
          setRemotePeers((prev) => {
            const next = new Map(prev);
            next.set(targetPeerId, {
              peerId: targetPeerId,
              userName: targetName || 'Remote Peer',
              stream,
              isMuted: false,
              isVideoOff: false,
              isSpeaking: false,
            });
            return next;
          });

          // Connect remote audio to auto-ducker
          onAudioStreamAdded?.(stream, targetPeerId);
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
          peerConnections.current.delete(targetPeerId);
          setRemotePeers((prev) => {
            const next = new Map(prev);
            next.delete(targetPeerId);
            return next;
          });
          onAudioStreamRemoved?.(targetPeerId);
        }
      };

      return pc;
    },
    [socket, onAudioStreamAdded, onAudioStreamRemoved]
  );

  // Socket signaling listener
  useEffect(() => {
    if (!socket) return;

    const handleSignal = async ({
      senderId,
      senderName,
      signal,
      type,
    }: {
      senderId: string;
      senderName: string;
      signal: any;
      type: 'offer' | 'answer' | 'candidate';
    }) => {
      let pc = peerConnections.current.get(senderId);
      if (!pc) {
        pc = createPeerConnection(senderId, senderName);
      }

      try {
        if (type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          socket.emit('webrtc:signal', {
            targetId: senderId,
            signal: answer,
            type: 'answer',
          });
        } else if (type === 'answer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
        } else if (type === 'candidate') {
          if (signal) {
            await pc.addIceCandidate(new RTCIceCandidate(signal));
          }
        }
      } catch (err) {
        console.warn('[WebRTC] Signaling handling error:', err);
      }
    };

    const handleUserMediaUpdate = ({
      userId,
      isMuted,
      isVideoOff,
      isSpeaking,
    }: {
      userId: string;
      isMuted: boolean;
      isVideoOff: boolean;
      isSpeaking: boolean;
    }) => {
      setRemotePeers((prev) => {
        if (!prev.has(userId)) return prev;
        const next = new Map(prev);
        const peer = next.get(userId)!;
        next.set(userId, {
          ...peer,
          isMuted,
          isVideoOff,
          isSpeaking,
        });
        return next;
      });
    };

    socket.on('webrtc:signal', handleSignal);
    socket.on('webrtc:user_media_update', handleUserMediaUpdate);

    return () => {
      socket.off('webrtc:signal', handleSignal);
      socket.off('webrtc:user_media_update', handleUserMediaUpdate);
    };
  }, [socket, createPeerConnection]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      peerConnections.current.forEach((pc) => pc.close());
    };
  }, []);

  return {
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
  };
}
