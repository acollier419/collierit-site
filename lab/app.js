import { diagnose } from './triage.js';

const playlist = (start) => ['#EXTM3U','#EXT-X-TARGETDURATION:6','#EXT-X-MEDIA-SEQUENCE:' + start,
  ...[start,start + 1,start + 2].flatMap(n => ['#EXTINF:6.0,','seg-' + n + '.ts'])].join('\n');
const choices = {
  healthy: {start: 100, end: 103, status: 200},
  stalled: {start: 100, end: 100, status: 200},
  missing: {start: 100, end: 103, status: 404}
};
const put = (id, text) => {document.getElementById(id).textContent = text;};
const buttons = [...document.querySelectorAll('[data-scenario]')];
function select(name) {
  const {start, end, status} = choices[name];
  const before = playlist(start), after = playlist(end);
  const result = diagnose(before, after, 18, status);
  for (const item of buttons) item.setAttribute('aria-pressed', String(item.dataset.scenario === name));
  put('verdict', result.label);
  put('reason', result.reason);
  put('next', result.next);
  put('before-label', 'T+0s / HTTP 200');
  put('after-label', 'T+18s / HTTP 200');
  put('before', before); put('after', after);
}
buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.scenario)));
select('healthy');
