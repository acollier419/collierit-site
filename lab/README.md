# HLS Triage Lab

A dependency-free browser exercise: tell an advancing live media playlist from a stalled playlist or a missing segment. The samples are synthetic HTTP evidence, not stream playback, and make no network requests for media.

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1`, then navigate to `http://127.0.0.1:8000/lab/`.

| Trace | Evidence | Result |
| --- | --- | --- |
| Healthy control | Latest sequence moves 102 → 105, segment HTTP 200 | Advancing and reachable |
| Stalled playlist | Sequence stays 102 for 18 seconds, segment HTTP 200 | Playlist not advancing |
| Missing segment | Sequence moves 102 → 105, segment HTTP 404 | Referenced segment missing |

The three-target-duration threshold is a demonstration heuristic, not a protocol requirement. Production monitoring should choose thresholds for the packager and polling cadence, check origin versus edge, and validate actual playback. The sample does not handle low-latency HLS, VOD, alternate renditions, DRM, or media validity.

Run `node --test lab/triage.test.mjs` from the repository root.
