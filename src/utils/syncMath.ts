/**
 * Pure synchronization and math utilities for SyncLounge.
 * Decoupled from DOM and React for deterministic unit testing.
 */

export interface DriftCheckResult {
  shouldResync: boolean;
  drift: number;
}

/**
 * Checks whether client time has drifted sufficiently from the host timestamp.
 * Threshold is typically 0.5s for seamless watching.
 */
export function calculateDrift(clientTime: number, hostTime: number, threshold = 0.5): DriftCheckResult {
  const drift = Math.abs(clientTime - hostTime);
  return {
    shouldResync: drift > threshold,
    drift: Number(drift.toFixed(3)),
  };
}

/**
 * Calculates whether vote-to-skip threshold has been reached (> 50% of room members).
 */
export function checkSkipThreshold(voteCount: number, totalMembers: number): boolean {
  if (totalMembers <= 0) return false;
  // Strictly greater than 50% (majority)
  return voteCount > totalMembers / 2;
}

/**
 * Formats a duration in seconds to standard MM:SS or HH:MM:SS format.
 */
export function formatTimestamp(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const totalSecs = Math.floor(seconds);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  const paddedMins = mins.toString().padStart(2, '0');
  const paddedSecs = secs.toString().padStart(2, '0');

  if (hrs > 0) {
    return `${hrs}:${paddedMins}:${paddedSecs}`;
  }
  return `${paddedMins}:${paddedSecs}`;
}

/**
 * Parses timestamp string (e.g. "01:23" or "1:05:30" or "83") into seconds.
 */
export function parseTimestampString(str: string): number | null {
  if (!str) return null;
  const parts = str.trim().split(':').map(Number);
  if (parts.some(isNaN)) return null;

  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

/**
 * Extracts YouTube video ID from various URL formats or raw ID.
 */
export function parseYouTubeVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();

  // If already an 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Handle standard youtube.com/watch?v=ID
  const watchMatch = trimmed.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
  if (watchMatch && watchMatch[1]) {
    return watchMatch[1];
  }

  // Handle shorts youtube.com/shorts/ID
  const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([^"&?\/\s]{11})/i);
  if (shortsMatch && shortsMatch[1]) {
    return shortsMatch[1];
  }

  return null;
}

/**
 * Calculates RMS volume in dB from Uint8Array byte frequency / time domain data.
 */
export function calculateRmsDb(data: Uint8Array): number {
  if (!data || data.length === 0) return -100;
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    // Byte values centered around 128
    const normalized = (data[i] - 128) / 128;
    sum += normalized * normalized;
  }
  const rms = Math.sqrt(sum / data.length);
  if (rms <= 0.0001) return -100;
  return 20 * Math.log10(rms);
}

/**
 * Generates an uppercase 6-character room code.
 */
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No ambiguous characters like 0, O, 1, I
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
