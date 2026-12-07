import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, parseMediaPlaylist } from './triage.js';

const playlist = (n, tail = 's' + (n + 1)) =>
  ['#EXTM3U','#EXT-X-TARGETDURATION:6','#EXT-X-MEDIA-SEQUENCE:' + n,'#EXTINF:6.0,','s' + n,'#EXTINF:6.0,',tail].join('\n');
const check = (a,b,t,s) => diagnose(playlist(a),playlist(b),t,s);
test('advancing and reachable', () => assert.equal(check(7,10,18,200).state,'healthy'));
test('stale despite reachable segment', () => assert.equal(check(7,7,18,200).state,'stalled'));
test('segment missing despite playlist advancing', () => assert.equal(check(7,10,18,404).state,'missing'));
test('short no-movement sample is inconclusive', () => assert.equal(check(7,7,8,200).state,'insufficient'));
test('backward media sequence is inconclusive', () => assert.equal(check(7,6,18,200).state,'insufficient'));
test('authorization error is not a missing segment', () => assert.equal(check(7,10,18,403).state,'insufficient'));
test('master and VOD are rejected', () => {
  assert.throws(() => parseMediaPlaylist('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=500\nvideo.m3u8'));
  assert.throws(() => parseMediaPlaylist(playlist(7) + '\n#EXT-X-ENDLIST'));
});
test('invalid snapshot or interval is rejected', () => {
  assert.throws(() => parseMediaPlaylist('#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXTINF:6.0,'));
  assert.throws(() => check(7,10,0,200));
});
