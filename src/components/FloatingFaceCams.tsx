/**
 * Floating Picture-in-Picture (PiP) Face-Cam Component
 * Renders local & remote peer streams with live audio-reactive voice rings
 */

import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff, Crown, ScreenShare, Volume2, PhoneOff } from 'lucide-react';
import { RemotePeer } from '../hooks/useWebRTCVoice.ts';

interface PeerVideoTileProps {
  stream?: MediaStream | null;
  name: string;
  isHost?: boolean;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isSpeaking?: boolean;
  isSelf?: boolean;
}

const PeerVideoTile: React.FC<PeerVideoTileProps> = ({
  stream,
  name,
  isHost,
  isMuted,
  isVideoOff,
  isSpeaking,
  isSelf,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div
      className={`relative w-28 h-20 sm:w-36 sm:h-24 rounded-xl overflow-hidden bg-neutral-900 shadow-xl border-2 transition-all duration-200 flex-shrink-0 ${
        isSpeaking
          ? 'border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.5)] scale-[1.02]'
          : 'border-white/10 hover:border-white/20'
      }`}
    >
      {/* Video Element */}
      {stream && !isVideoOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isSelf} // Always mute local video element to avoid self-echo
          className={`w-full h-full object-cover ${isSelf ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        /* Video Off Fallback Avatar */
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-900 p-2 text-center">
          <div className="w-9 h-9 rounded-full bg-rose-500/20 text-rose-300 font-bold flex items-center justify-center text-sm border border-rose-500/30">
            {name.slice(0, 2).toUpperCase()}
          </div>
          <span className="text-[10px] text-neutral-400 mt-1 truncate max-w-[90px]">
            {isSelf ? 'You (Cam Off)' : 'Cam Off'}
          </span>
        </div>
      )}

      {/* Voice Activity Indicator Dot */}
      {isSpeaking && (
        <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-emerald-500/90 text-neutral-950 px-1.5 py-0.5 rounded-full text-[9px] font-bold">
          <Volume2 className="w-2.5 h-2.5 animate-pulse" />
          <span>Speaking</span>
        </div>
      )}

      {/* Badges Overlay */}
      <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-1 bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded text-[10px] text-white/90 max-w-[75%] truncate">
          {isHost && <Crown className="w-2.5 h-2.5 text-amber-400 flex-shrink-0" />}
          <span className="truncate">{isSelf ? `${name} (You)` : name}</span>
        </div>

        <div className="flex items-center gap-1">
          {isMuted && (
            <div className="bg-rose-500/80 p-0.5 rounded text-white shadow">
              <MicOff className="w-2.5 h-2.5" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface FloatingFaceCamsProps {
  inVoiceRoom: boolean;
  localStream: MediaStream | null;
  remotePeers: Map<string, RemotePeer>;
  userName: string;
  isHost: boolean;
  isMicMuted: boolean;
  isCamOff: boolean;
  isScreenSharing: boolean;
  hardwareError: string | null;
  onJoinVoice: () => void;
  onLeaveVoice: () => void;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  isSpeakingSelf?: boolean;
}

export const FloatingFaceCams: React.FC<FloatingFaceCamsProps> = ({
  inVoiceRoom,
  localStream,
  remotePeers,
  userName,
  isHost,
  isMicMuted,
  isCamOff,
  isScreenSharing,
  hardwareError,
  onJoinVoice,
  onLeaveVoice,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
  isSpeakingSelf,
}) => {
  const remotePeersArray = Array.from(remotePeers.values());

  if (!inVoiceRoom) {
    return (
      <div className="bg-neutral-900/70 border border-white/10 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-neutral-200">Face-Cam & Voice Chat</h4>
            <p className="text-xs text-neutral-400">Join remote peers with PiP floating cams and real-time auto-ducking</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onJoinVoice}
          className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Mic className="w-4 h-4" />
          Connect Voice & Cam
        </button>
      </div>
    );
  }

  return (
    <div className="bg-neutral-900/80 border border-white/10 rounded-2xl p-3 backdrop-blur-md shadow-2xl">
      {hardwareError && (
        <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg mb-2">
          {hardwareError}
        </div>
      )}

      {/* Cam Stream Scroller */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
        {/* Local User Tile */}
        <PeerVideoTile
          stream={localStream}
          name={userName}
          isHost={isHost}
          isMuted={isMicMuted}
          isVideoOff={isCamOff}
          isSpeaking={isSpeakingSelf}
          isSelf
        />

        {/* Remote Peers */}
        {remotePeersArray.map((peer) => (
          <PeerVideoTile
            key={peer.peerId}
            stream={peer.stream}
            name={peer.userName}
            isMuted={peer.isMuted}
            isVideoOff={peer.isVideoOff}
            isSpeaking={peer.isSpeaking}
          />
        ))}

        {remotePeersArray.length === 0 && (
          <div className="h-20 sm:h-24 px-4 rounded-xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center text-neutral-400 text-xs flex-shrink-0">
            <span>Invite a friend to see their face-cam here!</span>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-white/10">
        <div className="flex items-center gap-2">
          {/* Mic Button */}
          <button
            type="button"
            onClick={onToggleMic}
            className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              isMicMuted
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700 border border-white/5'
            }`}
            title={isMicMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          >
            {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span className="hidden xs:inline">{isMicMuted ? 'Muted' : 'Mute'}</span>
          </button>

          {/* Cam Button */}
          <button
            type="button"
            onClick={onToggleCam}
            className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              isCamOff
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700 border border-white/5'
            }`}
            title={isCamOff ? 'Turn Camera On' : 'Turn Camera Off'}
          >
            {isCamOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
            <span className="hidden xs:inline">{isCamOff ? 'Cam Off' : 'Cam On'}</span>
          </button>

          {/* Screen Share Button */}
          <button
            type="button"
            onClick={onToggleScreenShare}
            className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              isScreenSharing
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                : 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700 border border-white/5'
            }`}
            title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
          >
            <ScreenShare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isScreenSharing ? 'Sharing' : 'Share Screen'}</span>
          </button>
        </div>

        {/* Leave Voice Button */}
        <button
          type="button"
          onClick={onLeaveVoice}
          className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <PhoneOff className="w-3.5 h-3.5" />
          <span>Disconnect</span>
        </button>
      </div>
    </div>
  );
};
