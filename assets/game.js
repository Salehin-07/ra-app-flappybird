(() => {
const $ = id => document.getElementById(id);
const cv = $('c'), x = cv.getContext('2d');
const W = 360, H = 560, GROUND = 500, BX = 90, R = 14, PW = 64, GAP = 150, STEP = 1 / 60;
const tone = (l, s = 60) => `hsl(205 ${s}% ${l}%)`;
let state = 'ready', y, vy, pipes, score, best = 0, ticks, last = 0, acc = 0, overAt = 0;

// eased (smoothstep) sky gradient
const sky = x.createLinearGradient(0, 0, 0, GROUND);
for (let i = 0; i <= 8; i++) { const t = i / 8; sky.addColorStop(t, tone(62 + 28 * t * t * (3 - 2 * t), 70)); }

function reset() { y = 260; vy = 0; pipes = []; score = 0; ticks = 0; }
function show(text) {
  if (text) $('msg').textContent = text;
  $('panel').classList.toggle('hide', !text);
  $('pause').disabled = state !== 'play' && state !== 'paused';
  $('pause').textContent = state === 'paused' ? 'Resume' : 'Pause';
  $('play').textContent = state === 'ready' ? 'Start game' : 'Restart';
}
function flap() {
  if (state === 'over' && performance.now() - overAt < 500) return;
  if (state === 'over') reset();
  if (state !== 'play') { state = 'play'; show(''); }
  vy = -6.4;
}
function togglePause() {
  if (state === 'play') { state = 'paused'; show('Paused. Tap to carry on'); }
  else if (state === 'paused') { state = 'play'; show(''); }
}
async function sync(body) {
  try {
    const r = await fetch('best', body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw 0;
    best = Math.max(best, (await r.json()).best);
    $('best').textContent = best;
  } catch { if (body) show(`Score ${score}. Not saved, check your login`); }
}
function end() {
  state = 'over'; overAt = performance.now();
  const record = score > best;
  best = Math.max(best, score);
  $('best').textContent = best;
  show(record ? `New best: ${score}! Tap to play again` : `Score ${score}. Tap to try again`);
  sync({ score });
}
function update() {
  if (state !== 'play') return;
  if (ticks++ % 95 === 0) pipes.push({ x: W, top: 60 + Math.random() * (GROUND - GAP - 120), done: false });
  vy = Math.min(vy + .34, 9); y += vy;
  if (y < R) { y = R; vy = 0; }
  for (const p of pipes) {
    p.x -= 2.4;
    if (!p.done && p.x + PW < BX - R) { p.done = true; score++; }
    const nx = Math.max(p.x, Math.min(BX, p.x + PW));
    const inX = Math.abs(BX - nx) < R;
    if (inX && (y - R < p.top || y + R > p.top + GAP)) return end();
  }
  pipes = pipes.filter(p => p.x > -PW - 8);
  if (y + R >= GROUND) { y = GROUND - R; end(); }
}
function rect(c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
function dot(c, a, b, r) { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
function draw() {
  rect(sky, 0, 0, W, H);
  for (const p of pipes) {
    const low = p.top + GAP;
    rect(tone(32), p.x, 0, PW, p.top); rect(tone(32), p.x, low, PW, GROUND - low);
    rect(tone(24), p.x - 4, p.top - 20, PW + 8, 20); rect(tone(24), p.x - 4, low, PW + 8, 20);
  }
  rect(tone(40, 40), 0, GROUND, W, H - GROUND);
  for (let i = -(ticks * 2.4 % 40); i < W; i += 40) rect(tone(52, 40), i, GROUND, 20, 12);
  x.save(); x.translate(BX, y); x.rotate(Math.max(-.4, Math.min(vy * .08, 1.2)));
  dot(tone(14), 0, 0, R + 2); dot(tone(96), 0, 0, R);
  dot(tone(14), 6, -4, 3); dot(tone(78), -6, 3, 7);
  x.fillStyle = tone(18); x.beginPath(); x.moveTo(11, 0); x.lineTo(23, 4); x.lineTo(11, 9); x.fill();
  x.restore();
  x.font = '800 48px system-ui,sans-serif'; x.textAlign = 'center';
  x.lineWidth = 6; x.strokeStyle = tone(14); x.strokeText(score, W / 2, 70);
  x.fillStyle = tone(98); x.fillText(score, W / 2, 70);
}
function frame(t) {
  acc += Math.min((t - last) / 1000, .1); last = t;
  while (acc >= STEP) { update(); acc -= STEP; }
  draw(); requestAnimationFrame(frame);
}
cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.focus(); state === 'paused' ? togglePause() : flap(); });
addEventListener('keydown', e => {
  if (e.code === 'KeyP') togglePause();
  if ((e.code === 'Space' || e.code === 'ArrowUp') && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    if (!e.repeat) state === 'paused' ? togglePause() : flap();
  }
});
$('play').onclick = () => { reset(); state = 'ready'; overAt = 0; flap(); cv.focus(); };
$('pause').onclick = () => { togglePause(); cv.focus(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });
reset(); sync(); requestAnimationFrame(frame);
})();
