/**
 * Custom YouTube IFrame Player Hook with Drift-Free Synchronization
 * Guards against echo loops and auto-corrects drift > 0.5s
 */

import { useEffect, useRef, useState, useCallback } from 'react';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface UseYouTubeSyncOptions {
  containerId: string;
  videoId: string;
  initialTime?: number;
  initialPlaying?: boolean;
  onStateChangeByUser?: (action: 'play' | 'pause' | 'seek', time: number) => void;
  onBufferingChange?: (isBuffering: boolean) => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onVideoEnd?: () => void;
}

export function useYouTubeSync({
  containerId,
  videoId,
  initialTime = 0,
  initialPlaying = true,
  onStateChangeByUser,
  onBufferingChange,
  onTimeUpdate,
  onVideoEnd,
}: UseYouTubeSyncOptions) {
  const playerRef = useRef<any>(null);
  const isReadyRef = useRef<boolean>(false);
  const isRemoteUpdateRef = useRef<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(initialPlaying);
  const [currentTime, setCurrentTime] = useState<number>(initialTime);
  const [duration, setDuration] = useState<number>(0);
  const [playerError, setPlayerError] = useState<string | null>(null);

  // Load YouTube IFrame API script once
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    }
  }, []);

  // Initialize or re-create player when container or videoId changes
  useEffect(() => {
    let checkInterval: NodeJS.Timeout | null = null;
    let timeInterval: NodeJS.Timeout | null = null;

    const initPlayer = () => {
      if (!window.YT || !window.YT.Player) return;

      const container = document.getElementById(containerId);
      if (!container) return;

      // Clean up previous instance
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
        isReadyRef.current = false;
      }

      // Create new inner element for YT to replace
      container.innerHTML = `<div id="${containerId}-inner" style="width: 100%; height: 100%;"></div>`;

      playerRef.current = new window.YT.Player(`${containerId}-inner`, {
        width: '100%',
        height: '100%',
        videoId,
        playerVars: {
          autoplay: initialPlaying ? 1 : 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          origin: window.location.origin,
          start: Math.floor(initialTime),
        },
        events: {
          onReady: (event: any) => {
            isReadyRef.current = true;
            setPlayerError(null);
            const playerDuration = event.target.getDuration() || 0;
            setDuration(playerDuration);

            if (initialPlaying) {
              event.target.playVideo();
            } else {
              event.target.pauseVideo();
            }

            if (initialTime > 0) {
              event.target.seekTo(initialTime, true);
            }
          },
          onStateChange: (event: any) => {
            if (!isReadyRef.current) return;
            const state = event.data;
            const currentT = playerRef.current?.getCurrentTime() || 0;

            // YouTube Player States:
            // -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
            if (state === 3) {
              onBufferingChange?.(true);
            } else {
              onBufferingChange?.(false);
            }

            if (state === 0) {
              onVideoEnd?.();
            }

            if (state === 1) {
              setIsPlaying(true);
              if (!isRemoteUpdateRef.current) {
                onStateChangeByUser?.('play', currentT);
              }
            } else if (state === 2) {
              setIsPlaying(false);
              if (!isRemoteUpdateRef.current) {
                onStateChangeByUser?.('pause', currentT);
              }
            }
          },
          onError: (e: any) => {
            console.warn('[SyncLounge YT Player Error]', e.data);
            setPlayerError(`Video embedding restricted or unavailable (Error code: ${e.data})`);
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      checkInterval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          clearInterval(checkInterval!);
          initPlayer();
        }
      }, 100);
    }

    // Time ticker for progress bar
    timeInterval = setInterval(() => {
      const containerEl = document.getElementById(containerId);
      if (
        containerEl &&
        playerRef.current &&
        isReadyRef.current &&
        typeof playerRef.current.getCurrentTime === 'function'
      ) {
        try {
          const t = playerRef.current.getCurrentTime() || 0;
          const d = playerRef.current.getDuration() || 0;
          setCurrentTime(t);
          setDuration(d);
          onTimeUpdate?.(t, d);
        } catch {
          // Player might be switching or unmounted
        }
      }
    }, 500);

    return () => {
      if (checkInterval) clearInterval(checkInterval);
      if (timeInterval) clearInterval(timeInterval);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
        isReadyRef.current = false;
      }
    };
  }, [containerId, videoId]);

  // Synchronize from Remote Socket Event (Play, Pause, Seek)
  const applyRemoteSync = useCallback(
    (action: 'play' | 'pause' | 'seek', targetTime: number, playbackRate?: number) => {
      if (!playerRef.current || !isReadyRef.current) return;

      isRemoteUpdateRef.current = true;
      try {
        if (playbackRate && typeof playerRef.current.setPlaybackRate === 'function') {
          playerRef.current.setPlaybackRate(playbackRate);
        }

        const currentLocalTime = playerRef.current.getCurrentTime() || 0;
        const drift = Math.abs(currentLocalTime - targetTime);

        // Resync seek if drift > 0.5s or action is explicit seek
        if (action === 'seek' || drift > 0.5) {
          playerRef.current.seekTo(targetTime, true);
          setCurrentTime(targetTime);
        }

        if (action === 'play') {
          playerRef.current.playVideo();
          setIsPlaying(true);
        } else if (action === 'pause') {
          playerRef.current.pauseVideo();
          setIsPlaying(false);
        }
      } catch (err) {
        console.error('[SyncLounge] Failed applying remote sync:', err);
      } finally {
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 300);
      }
    },
    []
  );

  // Heartbeat Resync (Checks every 3s if client is drifting from host)
  const handleHeartbeat = useCallback((hostTime: number, hostPlaying: boolean) => {
    if (!playerRef.current || !isReadyRef.current) return;
    try {
      const currentLocalTime = playerRef.current.getCurrentTime() || 0;
      const drift = Math.abs(currentLocalTime - hostTime);

      if (drift > 0.5) {
        isRemoteUpdateRef.current = true;
        playerRef.current.seekTo(hostTime, true);
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 200);
      }

      if (hostPlaying && playerRef.current.getPlayerState() !== 1) {
        isRemoteUpdateRef.current = true;
        playerRef.current.playVideo();
        setIsPlaying(true);
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 200);
      } else if (!hostPlaying && playerRef.current.getPlayerState() === 1) {
        isRemoteUpdateRef.current = true;
        playerRef.current.pauseVideo();
        setIsPlaying(false);
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 200);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  // Control Functions
  const play = useCallback(() => {
    if (playerRef.current && isReadyRef.current) {
      playerRef.current.playVideo();
      setIsPlaying(true);
      const t = playerRef.current.getCurrentTime() || 0;
      onStateChangeByUser?.('play', t);
    }
  }, [onStateChangeByUser]);

  const pause = useCallback(() => {
    if (playerRef.current && isReadyRef.current) {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
      const t = playerRef.current.getCurrentTime() || 0;
      onStateChangeByUser?.('pause', t);
    }
  }, [onStateChangeByUser]);

  const seek = useCallback(
    (seconds: number) => {
      if (playerRef.current && isReadyRef.current) {
        playerRef.current.seekTo(seconds, true);
        setCurrentTime(seconds);
        onStateChangeByUser?.('seek', seconds);
      }
    },
    [onStateChangeByUser]
  );

  const setPlaybackRate = useCallback((rate: number) => {
    if (playerRef.current && isReadyRef.current && typeof playerRef.current.setPlaybackRate === 'function') {
      playerRef.current.setPlaybackRate(rate);
    }
  }, []);

  const setVolume = useCallback((volumePercent: number) => {
    if (playerRef.current && isReadyRef.current && typeof playerRef.current.setVolume === 'function') {
      playerRef.current.setVolume(Math.max(0, Math.min(100, volumePercent)));
    }
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    playerError,
    play,
    pause,
    seek,
    setPlaybackRate,
    setVolume,
    applyRemoteSync,
    handleHeartbeat,
  };
}
