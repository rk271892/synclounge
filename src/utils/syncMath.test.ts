import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDrift,
  checkSkipThreshold,
  formatTimestamp,
  parseTimestampString,
  parseYouTubeVideoId,
  calculateRmsDb,
  generateRoomCode,
} from './syncMath.ts';

test('calculateDrift identifies when drift exceeds threshold', () => {
  // Within 0.5s threshold
  const under = calculateDrift(10.2, 10.4, 0.5);
  assert.equal(under.shouldResync, false);
  assert.equal(under.drift, 0.2);

  // Over 0.5s threshold
  const over = calculateDrift(10.0, 10.8, 0.5);
  assert.equal(over.shouldResync, true);
  assert.equal(over.drift, 0.8);

  // Exactly equal
  const exact = calculateDrift(15.5, 15.5, 0.5);
  assert.equal(exact.shouldResync, false);
  assert.equal(exact.drift, 0);
});

test('checkSkipThreshold enforces strict > 50% majority', () => {
  // 1 member: 1 vote skips (1 > 0.5)
  assert.equal(checkSkipThreshold(1, 1), true);
  assert.equal(checkSkipThreshold(0, 1), false);

  // 2 members: 1 vote fails (1 is not > 1), 2 votes skip
  assert.equal(checkSkipThreshold(1, 2), false);
  assert.equal(checkSkipThreshold(2, 2), true);

  // 3 members: 1 vote fails, 2 votes skip (2 > 1.5)
  assert.equal(checkSkipThreshold(1, 3), false);
  assert.equal(checkSkipThreshold(2, 3), true);

  // 4 members: 2 votes fail, 3 votes skip
  assert.equal(checkSkipThreshold(2, 4), false);
  assert.equal(checkSkipThreshold(3, 4), true);

  // Edge cases
  assert.equal(checkSkipThreshold(0, 0), false);
});

test('formatTimestamp correctly formats seconds to MM:SS and HH:MM:SS', () => {
  assert.equal(formatTimestamp(0), '00:00');
  assert.equal(formatTimestamp(5), '00:05');
  assert.equal(formatTimestamp(65), '01:05');
  assert.equal(formatTimestamp(600), '10:00');
  assert.equal(formatTimestamp(3665), '1:01:05');
  assert.equal(formatTimestamp(7200), '2:00:00');
});

test('parseTimestampString parses MM:SS and HH:MM:SS accurately', () => {
  assert.equal(parseTimestampString('01:05'), 65);
  assert.equal(parseTimestampString('10:00'), 600);
  assert.equal(parseTimestampString('1:01:05'), 3665);
  assert.equal(parseTimestampString('45'), 45);
  assert.equal(parseTimestampString('invalid'), null);
});

test('parseYouTubeVideoId handles raw IDs and diverse URL patterns', () => {
  // Raw 11-char ID
  assert.equal(parseYouTubeVideoId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  // Standard watch URL
  assert.equal(parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  // Short URL
  assert.equal(parseYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  // Embed URL
  assert.equal(parseYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1'), 'dQw4w9WgXcQ');

  // Shorts URL
  assert.equal(parseYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  // Invalid URL
  assert.equal(parseYouTubeVideoId('https://example.com/video'), null);
});

test('calculateRmsDb measures silence and active signals', () => {
  // Silent buffer (all values at baseline 128)
  const silent = new Uint8Array(128).fill(128);
  assert.equal(calculateRmsDb(silent), -100);

  // High volume buffer
  const loud = new Uint8Array(128);
  for (let i = 0; i < loud.length; i++) {
    loud[i] = i % 2 === 0 ? 255 : 0;
  }
  const db = calculateRmsDb(loud);
  assert.ok(db > -10, `Loud audio should have dB > -10, got ${db}`);
});

test('generateRoomCode produces valid 6-char alphanumeric code', () => {
  const code = generateRoomCode();
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
  // Ensure no ambiguous chars 'O', 'I', '0', '1'
  assert.equal(/[OI01]/.test(code), false);
});
