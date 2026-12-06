// A small detector for conventional live HLS media playlist traces, not a player.
export function parseMediaPlaylist(text) {
  const lines = text.trim().split(/\r?\n/).map(line => line.trim());
  if (lines[0] !== '#EXTM3U') throw new Error('Expected an HLS playlist.');
  if (lines.some(line => /^#EXT-X-(?:STREAM-INF|I-FRAME-STREAM-INF|PART|PART-INF|SKIP|ENDLIST)(?::|$)/.test(line))) {
    throw new Error('Expected a conventional live media playlist.');
  }
  const numberTag = (name, fallback) => {
    const matches = lines.filter(line => line.startsWith(name + ':'));
    if (!matches.length && fallback !== undefined) return fallback;
    const raw = matches[0]?.slice(name.length + 1);
    if (matches.length !== 1 || !/^\d+$/.test(raw ?? '') || !Number.isSafeInteger(Number(raw))) {
      throw new Error('Invalid ' + name + '.');
    }
    return Number(raw);
  };
  const target = numberTag('#EXT-X-TARGETDURATION');
  const sequence = numberTag('#EXT-X-MEDIA-SEQUENCE', 0);
  const segments = [];
  let pending = false;
  for (const line of lines.slice(1)) {
    if (line.startsWith('#EXTINF:')) {
      if (pending || !/^#EXTINF:(?:\d+(?:\.\d+)?),/.test(line)) throw new Error('Malformed segment duration.');
      pending = true;
    } else if (line && !line.startsWith('#')) {
      if (!pending) throw new Error('Expected an EXTINF before each segment.');
      segments.push(line);
      pending = false;
    }
  }
  const end = sequence + segments.length - 1;
  if (!target || pending || !segments.length || !Number.isSafeInteger(end)) throw new Error('Incomplete media playlist.');
  return {target, end, latest: segments.at(-1)};
}

export function diagnose(before, after, elapsedSeconds, segmentStatus) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) throw new Error('Observation interval must be positive.');
  const first = parseMediaPlaylist(before);
  const last = parseMediaPlaylist(after);
  const evidence = {first: first.end, last: last.end, latest: last.latest, elapsedSeconds, segmentStatus};
  const report = (state, label, reason, next) => ({state, label, reason, next, evidence});
  const range = 'Latest sequence: ' + first.end + ' → ' + last.end + ' in ' + elapsedSeconds + 's. ';
  if (segmentStatus === 404 || segmentStatus === 410) {
    return report('missing', 'Referenced segment is missing', range + last.latest + ' returned HTTP ' + segmentStatus + '.', 'Compare CDN and origin for that exact segment. Check publish order, cache behavior, and whether it was removed before the playlist stopped referencing it.');
  }
  if (last.end < first.end) return report('insufficient','Sequence moved backward',range + 'A reset or different rendition can invalidate this comparison.','Confirm both snapshots came from the same rendition and repeat the observation window.');
  if (segmentStatus !== 200 && segmentStatus !== 206) {
    return report('insufficient','Segment access is unconfirmed',range + 'The segment did not return an expected success status.','Check the segment request status and access policies before declaring the feed healthy.');
  }
  if (last.end === first.end) {
    if (elapsedSeconds >= 3 * last.target) {
      return report('stalled','Playlist is not advancing',range + 'The segment is reachable, but the sequence held for at least three target durations.','Compare origin and CDN playlist movement. If the origin is also stuck, check input continuity and the packager.');
    }
    return report('insufficient','Observe for longer',range + 'No movement yet, but the sample is shorter than the lab threshold.','Take another snapshot after at least three target durations have elapsed.');
  }
  return report('healthy','Playlist advancing; latest segment reachable',range + last.latest + ' returned HTTP ' + segmentStatus + '.','If viewers still report trouble, check the affected rendition, player telemetry, or DRM. This alone does not prove playback.');
}
