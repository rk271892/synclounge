/**
 * Web Audio API Auto-Ducking Hook
 * Detects voice activity via AnalyserNode and smoothly ducks media player volume to 20%
 * Restores to 100% after a 600ms hangover delay.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { calculateRmsDb } from '../utils/syncMath.ts';

interface UseAudioDuckerProps {
  initialEnabled?: boolean;
  initialThresholdDb?: number; // e.g. -42 dB
  targetDuckedPercent?: number; // e.g. 20%
  baseVolumePercent?: number; // User master media volume, e.g. 100%
  onEffectiveVolumeChange?: (volume: number) => void;
  onSpeakingStateChange?: (isSpeaking: boolean) => void;
}

export function useAudioDucker({
  initialEnabled = true,
  initialThresholdDb = -42,
  targetDuckedPercent = 20,
  baseVolumePercent = 100,
  onEffectiveVolumeChange,
  onSpeakingStateChange,
}: UseAudioDuckerProps) {
  const [isEnabled, setIsEnabled] = useState<boolean>(initialEnabled);
  const [thresholdDb, setThresholdDb] = useState<number>(initialThresholdDb);
  const [duckPercent, setDuckPercent] = useState<number>(targetDuckedPercent);
  const [isDucking, setIsDucking] = useState<boolean>(false);
  const [currentRmsDb, setCurrentRmsDb] = useState<number>(-100);
  const [currentEffectiveVolume, setCurrentEffectiveVolume] = useState<number>(baseVolumePercent);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodesRef = useRef<Map<string, MediaStreamAudioSourceNode>>(new Map());
  const animationFrameRef = useRef<number | null>(null);
  const hangoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef<boolean>(false);

  // Initialize AudioContext lazily or on user interaction
  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
        const analyser = audioCtxRef.current.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.6;
        analyserRef.current = analyser;
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  // Connect an audio stream (local mic or remote peer audio) to analyzer
  const registerAudioStream = useCallback(
    (stream: MediaStream, id: string) => {
      try {
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length === 0) return;

        const ctx = getAudioContext();
        if (!ctx || !analyserRef.current) return;

        // Disconnect old source if already registered
        if (sourceNodesRef.current.has(id)) {
          try {
            sourceNodesRef.current.get(id)?.disconnect();
          } catch {}
          sourceNodesRef.current.delete(id);
        }

        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyserRef.current);
        sourceNodesRef.current.set(id, source);
      } catch (err) {
        console.warn('[AutoDucker] Could not register audio stream:', err);
      }
    },
    [getAudioContext]
  );

  // Disconnect stream
  const unregisterAudioStream = useCallback((id: string) => {
    if (sourceNodesRef.current.has(id)) {
      try {
        sourceNodesRef.current.get(id)?.disconnect();
      } catch {}
      sourceNodesRef.current.delete(id);
    }
  }, []);

  // Active audio volume monitoring loop
  useEffect(() => {
    let active = true;

    const checkAudioLevel = () => {
      if (!active) return;

      if (analyserRef.current && isEnabled) {
        const bufferLength = analyserRef.current.fftSize;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteTimeDomainData(dataArray);

        const db = calculateRmsDb(dataArray);
        setCurrentRmsDb(Math.round(db));

        const isAboveThreshold = db > thresholdDb;

        if (isAboveThreshold) {
          // Participant is actively speaking
          if (hangoverTimeoutRef.current) {
            clearTimeout(hangoverTimeoutRef.current);
            hangoverTimeoutRef.current = null;
          }

          if (!isSpeakingRef.current) {
            isSpeakingRef.current = true;
            setIsDucking(true);
            onSpeakingStateChange?.(true);
          }
        } else {
          // Voice fell below threshold: trigger 600ms hangover timer before unducking
          if (isSpeakingRef.current && !hangoverTimeoutRef.current) {
            hangoverTimeoutRef.current = setTimeout(() => {
              isSpeakingRef.current = false;
              setIsDucking(false);
              onSpeakingStateChange?.(false);
              hangoverTimeoutRef.current = null;
            }, 600); // 600ms hangover period per spec
          }
        }
      } else {
        if (isSpeakingRef.current) {
          isSpeakingRef.current = false;
          setIsDucking(false);
          onSpeakingStateChange?.(false);
        }
      }

      animationFrameRef.current = requestAnimationFrame(checkAudioLevel);
    };

    animationFrameRef.current = requestAnimationFrame(checkAudioLevel);

    return () => {
      active = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (hangoverTimeoutRef.current) {
        clearTimeout(hangoverTimeoutRef.current);
      }
    };
  }, [isEnabled, thresholdDb, onSpeakingStateChange]);

  // Compute effective volume and notify player
  useEffect(() => {
    let effective: number;
    if (isEnabled && isDucking) {
      // Duck to specified percentage of master volume (e.g. 20%)
      effective = Math.round((baseVolumePercent * duckPercent) / 100);
    } else {
      // Restore to 100% of master volume
      effective = baseVolumePercent;
    }

    setCurrentEffectiveVolume(effective);
    onEffectiveVolumeChange?.(effective);
  }, [isEnabled, isDucking, duckPercent, baseVolumePercent, onEffectiveVolumeChange]);

  // Manual trigger for demonstration/testing (useful if no mic is available)
  const simulateVoiceActivity = useCallback((durationMs = 2500) => {
    if (!isEnabled) return;
    setIsDucking(true);
    isSpeakingRef.current = true;
    setCurrentRmsDb(-25);
    onSpeakingStateChange?.(true);

    if (hangoverTimeoutRef.current) clearTimeout(hangoverTimeoutRef.current);

    setTimeout(() => {
      hangoverTimeoutRef.current = setTimeout(() => {
        isSpeakingRef.current = false;
        setIsDucking(false);
        setCurrentRmsDb(-100);
        onSpeakingStateChange?.(false);
        hangoverTimeoutRef.current = null;
      }, 600);
    }, durationMs);
  }, [isEnabled, onSpeakingStateChange]);

  return {
    isEnabled,
    setIsEnabled,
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
    getAudioContext,
  };
}
