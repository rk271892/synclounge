/**
 * Video Player Area:
 * Handles synchronized YouTube IFrame and Zero-Server Local File Mode
 * with ambient glow, buffering banners, custom synchronized controls,
 * and floating reactions overlay.
 */

import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Film,
  Tv,
  FolderOpen,
  Sparkles,
  Info,
} from 'lucide-react';
import { VideoSourceMode, FloatingReaction, AmbienceTheme } from '../types.ts';
import { formatTimestamp } from '../utils/syncMath.ts';
import { FloatingReactionsOverlay, ReactionBar } from './FloatingReactions.tsx';

// Curated high-performance open sample videos for zero-server local file sync testing
const SAMPLE_LOCAL_VIDEOS = [
  {
    name: 'Cosmic 4K Journey (Sample)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  },
  {
    name: 'Tears of Steel Sci-Fi (Sample)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  },
  {
    name: 'Sintel Blender Animation (Sample)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  },
];

interface VideoPlayerAreaProps {
  videoMode: VideoSourceMode;
  theme: AmbienceTheme;
  youtubeId: string;
  videoTitle: string;
  localFileName: string;
  localFileUrl?: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  bufferingUsers: string[];
  playerError?: string | null;
  isDucking: boolean;
  duckPercent: number;
  effectiveVolume: number;
  reactions: FloatingReaction[];
  onPlay: () => void;
  onPause: () => void;
  onSeek: (seconds: number) => void;
  onPlaybackRateChange: (rate: number) => void;
  onSetVolume: (vol: number) => void;
  onSwitchMode: (mode: VideoSourceMode) => void;
  onSelectLocalFile: (file: File) => void;
  onSelectSampleVideo: (sample: { name: string; url: string }) => void;
  onSendReaction: (emoji: string, label: string) => void;
  canControl: boolean;
}

export const VideoPlayerArea: React.FC<VideoPlayerAreaProps> = ({
  videoMode,
  theme,
  youtubeId,
  videoTitle,
  localFileName,
  localFileUrl,
  isPlaying,
  currentTime,
  duration,
  bufferingUsers,
  playerError,
  isDucking,
  duckPercent,
  effectiveVolume,
  reactions,
  onPlay,
  onPause,
  onSeek,
  onPlaybackRateChange,
  onSetVolume,
  onSwitchMode,
  onSelectLocalFile,
  onSelectSampleVideo,
  onSendReaction,
  canControl,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [localFileBlobUrl, setLocalFileBlobUrl] = useState<string | null>(null);
  const [localDuration, setLocalDuration] = useState<number>(0);
  const playableLocalSource = localFileBlobUrl || localFileUrl || null;

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Handle local file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (localFileBlobUrl) {
        URL.revokeObjectURL(localFileBlobUrl);
      }
      const blobUrl = URL.createObjectURL(file);
      setLocalFileBlobUrl(blobUrl);
      onSelectLocalFile(file);
    }
  };

  // Sync HTML5 video element when in local mode
  useEffect(() => {
    const video = localVideoRef.current;
    if (!video || videoMode !== 'local') return;

    // Volume ducking
    video.volume = isMuted ? 0 : effectiveVolume / 100;

    // Drift correction
    const drift = Math.abs(video.currentTime - currentTime);
    if (drift > 0.5) {
      video.currentTime = currentTime;
    }

    // Play/Pause sync
    if (isPlaying && video.paused) {
      video.play().catch(() => {});
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [videoMode, isPlaying, currentTime, effectiveVolume, isMuted]);

  // Ambient screen glow color styling based on theme
  const getAmbientGlowClass = () => {
    if (theme === 'midnight') {
      return 'after:absolute after:-inset-4 after:-z-10 after:rounded-3xl after:bg-gradient-to-r after:from-indigo-600/20 after:via-rose-600/20 after:to-purple-600/20 after:blur-2xl after:opacity-70';
    }
    if (theme === 'cozy_rain') {
      return 'after:absolute after:-inset-4 after:-z-10 after:rounded-3xl after:bg-gradient-to-r after:from-amber-600/15 after:via-orange-600/15 after:to-amber-700/15 after:blur-2xl after:opacity-60';
    }
    return '';
  };

  const activeDuration = videoMode === 'local' ? (localDuration || duration) : duration;
  const progressPercent = activeDuration > 0 ? (currentTime / activeDuration) * 100 : 0;

  return (
    <div className="flex flex-col gap-3">
      {/* Top Media Mode Switcher & Source Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-900/60 p-2.5 rounded-2xl border border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-1.5 p-1 bg-neutral-950/80 rounded-xl border border-white/5">
          <button
            type="button"
            onClick={() => onSwitchMode('youtube')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              videoMode === 'youtube'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>YouTube Party</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchMode('local')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              videoMode === 'local'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Local File Sync</span>
          </button>
        </div>

        {/* Title or File Info */}
        <div className="flex items-center gap-2 max-w-full sm:max-w-[50%] truncate">
          {isDucking && (
            <div className="flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full text-[11px] font-semibold animate-pulse">
              <Sparkles className="w-3 h-3" />
              <span>Auto-Ducked ({duckPercent}%)</span>
            </div>
          )}
          <span className="text-xs font-semibold text-neutral-300 truncate" title={videoTitle}>
            {videoMode === 'youtube'
              ? videoTitle || 'YouTube Stream'
              : localFileName || 'No local file chosen'}
          </span>
        </div>
      </div>

      {/* Main Video Viewport with Ambient Glow */}
      <div
        ref={containerRef}
        className={`relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10 flex items-center justify-center ${getAmbientGlowClass()}`}
      >
        {/* Buffering Toast Banner */}
        {bufferingUsers.length > 0 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-neutral-900/90 text-amber-300 px-4 py-2 rounded-full border border-amber-500/30 backdrop-blur-md shadow-2xl text-xs font-semibold animate-bounce">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>Waiting for {bufferingUsers.join(', ')} to buffer...</span>
          </div>
        )}

        {/* 1. YouTube Mode Player */}
        {videoMode === 'youtube' && (
          <div className="w-full h-full relative">
            <div id="youtube-player-container" className="w-full h-full" />
            {playerError && (
              <div className="absolute inset-x-4 bottom-4 z-20 bg-neutral-900/95 border border-amber-500/30 p-3 rounded-2xl backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xl">
                <div className="flex items-center gap-2 text-xs text-amber-200">
                  <Info className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Automated browser environment restrictions detected. You can switch to Zero-Server Local File Sync with 1 click to test synchronous 4K playback!</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchMode('local')}
                  className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl flex-shrink-0 cursor-pointer shadow-md transition"
                >
                  Switch to Local Sync →
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2. Local File Mode Player */}
        {videoMode === 'local' && (
          <div className="w-full h-full relative flex items-center justify-center bg-neutral-950">
            {playableLocalSource ? (
              <video
                ref={localVideoRef}
                src={playableLocalSource}
                playsInline
                autoPlay
                muted={isMuted}
                onLoadedMetadata={(e) => {
                  setLocalDuration(e.currentTarget.duration || 0);
                  e.currentTarget.play().catch(() => {});
                }}
                className="w-full h-full object-contain"
              />
            ) : (
              /* Local File Selection Splash */
              <div className="p-6 text-center max-w-md flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
                  <Film className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white mb-1">Zero-Server Local File Sync</h3>
                <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
                Public sample videos work automatically on every device. For a private video, each viewer must
                select the same file on their own device; the browser cannot share a local file path.
                </p>

                <div className="flex flex-col sm:flex-row gap-2 w-full justify-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/mkv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-500/20"
                  >
                    <FolderOpen className="w-4 h-4" />
                    Select Local Video
                  </button>
                </div>

                {/* Instant Sample Selectors */}
                <div className="mt-4 pt-4 border-t border-white/10 w-full text-left">
                  <span className="text-[11px] font-semibold text-neutral-400 block mb-2">
                    Or click a sample video to test instant sync:
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {SAMPLE_LOCAL_VIDEOS.map((sample) => (
                      <button
                        key={sample.name}
                        type="button"
                        onClick={() => {
                          setLocalFileBlobUrl(sample.url);
                          onSelectSampleVideo(sample);
                        }}
                        className="text-left px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-[11px] text-neutral-300 font-medium border border-white/5 transition flex items-center justify-between cursor-pointer"
                      >
                        <span>{sample.name}</span>
                        <span className="text-rose-400 text-[10px]">Load & Sync →</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Floating Reactions Physics Animation Layer */}
        <FloatingReactionsOverlay reactions={reactions} />
      </div>

      {/* Synchronized Video Controls Bar */}
      <div className="bg-neutral-900/90 border border-white/10 rounded-2xl p-3 backdrop-blur-md flex flex-col gap-2.5 shadow-xl">
        {/* Scrubber Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-medium text-neutral-400 w-12 text-right">
            {formatTimestamp(currentTime)}
          </span>

          <div className="relative flex-1 flex items-center group">
            <input
              type="range"
              min={0}
              max={activeDuration || 100}
              step={0.1}
              value={currentTime}
              disabled={!canControl}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-rose-500 group-hover:h-2 transition-all"
            />
            <div
              className="absolute left-0 h-1.5 bg-gradient-to-r from-rose-500 to-pink-500 rounded-lg pointer-events-none group-hover:h-2 transition-all"
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>

          <span className="text-xs font-mono font-medium text-neutral-400 w-12">
            {formatTimestamp(activeDuration)}
          </span>
        </div>

        {/* Button Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Playback & Volume */}
          <div className="flex items-center gap-2">
            {/* Play/Pause */}
            <button
              type="button"
              onClick={isPlaying ? onPause : onPlay}
              disabled={!canControl}
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white flex items-center justify-center transition shadow-md shadow-rose-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            {/* Rewind 10s */}
            <button
              type="button"
              onClick={() => onSeek(Math.max(0, currentTime - 10))}
              disabled={!canControl}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition disabled:opacity-50 cursor-pointer"
              title="Rewind 10 seconds"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-1.5 bg-neutral-800/80 px-2.5 py-1.5 rounded-xl border border-white/5">
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !isMuted;
                  setIsMuted(nextMuted);
                  onSetVolume(nextMuted ? 0 : effectiveVolume);
                }}
                className="text-neutral-400 hover:text-neutral-200 transition cursor-pointer"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || effectiveVolume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : effectiveVolume}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setIsMuted(val === 0);
                  onSetVolume(val);
                }}
                className="w-16 sm:w-20 h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-rose-500"
              />
              <span className="text-[10px] font-mono text-neutral-400 min-w-[28px]">
                {isMuted ? '0%' : `${effectiveVolume}%`}
              </span>
            </div>
          </div>

          {/* Center: Quick Floating Reactions Bar */}
          <ReactionBar onSendReaction={onSendReaction} canReact={true} />

          {/* Right: Playback Speed & Fullscreen */}
          <div className="flex items-center gap-2">
            {/* Speed Selector */}
            <select
              value={playbackRate}
              disabled={!canControl}
              onChange={(e) => {
                const r = parseFloat(e.target.value);
                setPlaybackRate(r);
                onPlaybackRateChange(r);
              }}
              className="bg-neutral-800 text-neutral-300 text-xs font-semibold px-2 py-1.5 rounded-xl border border-white/5 outline-none cursor-pointer hover:bg-neutral-700 disabled:opacity-50"
              title="Playback Speed"
            >
              <option value="0.5">0.5x</option>
              <option value="0.75">0.75x</option>
              <option value="1">1.0x</option>
              <option value="1.25">1.25x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2.0x</option>
            </select>

            {/* Fullscreen Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
