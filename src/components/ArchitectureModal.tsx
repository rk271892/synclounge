/**
 * Architecture & Systems Diagram Modal (Deliverable Step 1)
 * Interactive visual representation of:
 * 1. Project Folder Structure
 * 2. Socket.io vs WebRTC Mesh topology
 * 3. Echo-Prevention State Machine (isRemoteUpdate guard)
 * 4. Web Audio API Auto-Ducking Pipeline
 */

import React, { useState } from 'react';
import { X, Network, Cpu, ShieldCheck, Layers, ArrowRight, Activity, Terminal } from 'lucide-react';

interface ArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ArchitectureModal: React.FC<ArchitectureModalProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState<'topology' | 'echo_guard' | 'ducking' | 'structure'>('topology');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-neutral-900 border border-white/10 rounded-3xl p-6 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">SyncLounge System Architecture & Real-Time Dataflow</h2>
              <p className="text-xs text-neutral-400">Sub-200ms Socket sync, WebRTC mesh P2P, and Web Audio ducking</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 pt-3 pb-3 border-b border-white/5 flex-shrink-0 overflow-x-auto scrollbar-thin">
          <button
            type="button"
            onClick={() => setActiveSection('topology')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSection === 'topology'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Real-Time Mesh Topology</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('echo_guard')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSection === 'echo_guard'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Echo Prevention Machine</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('ducking')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSection === 'ducking'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Web Audio Auto-Ducker</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('structure')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSection === 'structure'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Folder Structure</span>
          </button>
        </div>

        {/* Section Content */}
        <div className="flex-1 overflow-y-auto pt-4 space-y-4 scrollbar-thin text-xs">
          {/* 1. Topology */}
          {activeSection === 'topology' && (
            <div className="space-y-4">
              <div className="bg-neutral-950 p-4 rounded-2xl border border-white/5 font-mono text-neutral-300 overflow-x-auto leading-relaxed">
                <div className="text-rose-400 font-bold mb-2">Dual-Channel Architecture (Socket.io + WebRTC):</div>
{`+-------------------------------------------------------------------------------+
|                       SyncLounge Dual-Channel Topology                        |
+-------------------------------------------------------------------------------+
                                                                                
           [ Socket.io Server (Node.js/Express @ port 3000) ]                   
             - Room State Authority (Play/Pause/Seek/Rate)                      
             - 3-second Precision Heartbeat & Drift Arbiter                     
             - WebRTC Mesh Signaling Relay (Offer/Answer/ICE)                   
             - DJ Queue Voting & Reactions Broadcast                            
                     ^                      ^                                   
     Socket.io WS    |                      |  Socket.io WS                     
      (Sub-200ms)    v                      v   (Sub-200ms)                     
             +---------------+       +---------------+                          
             | Client 1 (Host)|<====>| Client 2 (Peer)|                         
             +---------------+       +---------------+                          
                     \\                      /                                   
                      \\  WebRTC Mesh Audio /                                    
                       \\  & Face-Cam Video/                                     
                        v   (Direct P2P) v                                      
                          [ Client 3 (Peer) ]                                   
                                                                                
  P2P Streams: Low-latency voice & face-cam video bypasses the server.          
  State Sync:  Server acts as the single source of truth for video timestamps.`}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-neutral-950/70 rounded-xl border border-white/5">
                  <h4 className="font-bold text-neutral-200 mb-1 flex items-center gap-1.5 text-rose-400">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Socket.io Control Plane</span>
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-neutral-400 text-[11px]">
                    <li>Dispatches timestamp sync, play, pause, seek events</li>
                    <li>Transmits 3-second heartbeat pulses from host</li>
                    <li>Coordinates Democratic DJ Queue votes and skip threshold</li>
                    <li>Carries WebRTC SDP offers/answers and ICE candidates</li>
                  </ul>
                </div>

                <div className="p-3 bg-neutral-950/70 rounded-xl border border-white/5">
                  <h4 className="font-bold text-neutral-200 mb-1 flex items-center gap-1.5 text-indigo-400">
                    <Activity className="w-3.5 h-3.5" />
                    <span>WebRTC P2P Media Plane</span>
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-neutral-400 text-[11px]">
                    <li>Zero-cloud bandwidth consumption for voice and face cams</li>
                    <li>Direct browser-to-browser Opus audio and VP8/H.264 video</li>
                    <li>Audio output piped into Web Audio API AnalyserNode</li>
                    <li>Local-only video playback with synchronized scrub bars</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* 2. Echo Guard */}
          {activeSection === 'echo_guard' && (
            <div className="space-y-4">
              <div className="bg-neutral-950 p-4 rounded-2xl border border-white/5 font-mono text-neutral-300 overflow-x-auto leading-relaxed">
                <div className="text-emerald-400 font-bold mb-2">Echo Prevention & Infinite Loop Avoidance:</div>
{`[User Interacts (clicks Play)] 
   |
   +--> 1. Check if event is local (isRemoteUpdateRef === false)
   |       |
   |       +--> Emit 'video:state_change' to Socket.io Server
   |
   |
[Remote Event Arrives from Socket]
   |
   +--> 1. Set isRemoteUpdateRef.current = true
   |
   +--> 2. Apply player.seekTo() / player.playVideo()
   |
   +--> 3. YouTube/HTML5 triggers internal 'onStateChange'
   |       |
   |       +--> Player checks isRemoteUpdateRef.current
   |       +--> Sees TRUE -> DROPS event! (NO Socket re-emission)
   |
   +--> 4. Clear isRemoteUpdateRef.current = false after 300ms settled`}
              </div>

              <div className="p-3 bg-neutral-950/70 rounded-xl border border-white/5 space-y-2">
                <h4 className="font-bold text-neutral-200 text-rose-400">Drift Correction Algorithm:</h4>
                <p className="text-neutral-400 leading-relaxed text-[11px]">
                  Every 3 seconds, the host sends an authoritative timestamp: <code className="text-rose-300">video:heartbeat</code>.
                  Each peer compares <code className="text-rose-300">Math.abs(localTime - hostTime)</code>.
                  If the difference is less than 0.5s, playback continues uninterrupted without micro-stutters.
                  If drift exceeds 0.5s, a smooth <code className="text-rose-300">player.seekTo(hostTime, true)</code> is applied with the remote update guard engaged.
                </p>
              </div>
            </div>
          )}

          {/* 3. Auto Ducking */}
          {activeSection === 'ducking' && (
            <div className="space-y-4">
              <div className="bg-neutral-950 p-4 rounded-2xl border border-white/5 font-mono text-neutral-300 overflow-x-auto leading-relaxed">
                <div className="text-amber-400 font-bold mb-2">Web Audio API Analyser & Auto-Ducking Pipeline:</div>
{`[Local Mic Stream]  --+
                      |--> [AudioContext] --> [AnalyserNode (FFT 512)]
[Remote Peer Audio] --+                             |
                                                   v
                                      [calculateRmsDb(timeData)]
                                                   |
                             +---------------------+---------------------+
                             |                                           |
                   db > threshold (-42 dB)                      db <= threshold (-42 dB)
                             |                                           |
                             v                                           v
               [Trigger Ducking Instantly]                   [Trigger 600ms Hangover Timer]
                             |                                           |
                             v                                           v
             Player Volume -> 20% (Smooth)                  Timer expired -> Volume -> 100%`}
              </div>

              <div className="p-3 bg-neutral-950/70 rounded-xl border border-white/5">
                <h4 className="font-bold text-neutral-200 mb-1 text-rose-400">Why 600ms Hangover Time?</h4>
                <p className="text-neutral-400 leading-relaxed text-[11px]">
                  When people speak, they naturally pause between syllables, words, and breaths for 200–400ms.
                  Without a hangover buffer, the movie volume would aggressively pump up and down erratically.
                  The 600ms hangover window keeps the background media comfortably ducked until speech is genuinely finished.
                </p>
              </div>
            </div>
          )}

          {/* 4. Folder Structure */}
          {activeSection === 'structure' && (
            <div className="bg-neutral-950 p-4 rounded-2xl border border-white/5 font-mono text-neutral-300 overflow-x-auto leading-relaxed">
              <div className="text-rose-400 font-bold mb-2">SyncLounge Project Structure:</div>
{`/
├── server.ts                    # Full-Stack Express + Socket.io Server (Rooms, Sync, WebRTC relay)
├── index.html                   # Mobile-first HTML5 entry point + Google fonts
├── package.json                 # Node scripts, dependencies (@google/genai, socket.io, motion, tailwind)
├── tsconfig.json                # Strict TypeScript configuration
├── vite.config.ts               # Vite configuration with Tailwind CSS v4
│
└── src/
    ├── main.tsx                 # React 19 root bootstrap
    ├── App.tsx                  # Main Lounge application controller & state coordinator
    ├── index.css                # Global Tailwind CSS imports
    ├── types.ts                 # RoomState, User, Queue, Note, Reaction TypeScript interfaces
    │
    ├── hooks/
    │   ├── useYouTubeSync.ts    # Custom YouTube IFrame wrapper + drift correction + echo guard
    │   ├── useAudioDucker.ts    # Web Audio API AnalyserNode + decibel meter + 600ms hangover
    │   ├── useWebRTCVoice.ts    # Native RTCPeerConnection mesh voice & video chat
    │   └── useAmbienceSound.ts  # Web Audio synthesized cozy rain sound generator
    │
    ├── components/
    │   ├── Header.tsx           # Room code, 1-click copy, theme switcher, Pro pass trigger
    │   ├── VideoPlayerArea.tsx  # YouTube / Local File player, controls, ambient glow, buffer toast
    │   ├── FloatingFaceCams.tsx # WebRTC PiP face-cams with audio-reactive speaking rings
    │   ├── FloatingReactions.tsx# Framer Motion physics-based floating emojis + mobile haptics
    │   ├── LoungeSidebar.tsx    # Responsive 4-tab container (Chat, Queue, Notes, Settings)
    │   ├── QueueTab.tsx         # Democratic DJ queue with upvoting & >50% vote-to-skip
    │   ├── ChatTab.tsx          # Real-time room chat with clickable [01:23] timestamp bookmarks
    │   ├── NotesTab.tsx         # Study mode timestamped notes + synchronized Pomodoro timer
    │   ├── SettingsTab.tsx      # Auto-ducking dB threshold, rain volume, and room permissions
    │   ├── ProUpgradeModal.tsx  # Monetization gate: custom vanity URL, 4K sync, ticketed gate
    │   ├── ArchitectureModal.tsx# Step 1 interactive architectural diagram & dataflow docs
    │   └── JoinCreateModal.tsx  # 1-click room creation and joining modal
    │
    └── utils/
        ├── syncMath.ts          # Pure logic: drift calculation, skip vote threshold, YT parser
        └── syncMath.test.ts     # Automated unit tests running via node:test (Ultra Mode verified)`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
