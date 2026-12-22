'use strict';
const $ = (id) => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== 保存 ===== */
const KEY = 'day13-bonsai-trim';
const save = { best: STAGES.map(() => 0), lang: 'ja', sound: true };
try {
  const d = JSON.parse(localStorage.getItem(KEY)) || {};
  if (Array.isArray(d.best)) save.best = STAGES.map((_, i) => Math.max(0, Math.min(100, Number(d.best[i]) || 0)));
  if (d.lang === 'en') save.lang = 'en';
  if (d.sound === false) save.sound = false;
} catch { /* 壊れた保存データは初期値で始める */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 保存できない環境でも遊べる */ } };

const T = () => TEXT[save.lang];
const totalScore = () => save.best.reduce((a, b) => a + b, 0);
const clears = () => save.best.slice(0, 4).filter((s) => s >= 80).length;
const progress = ([kind]) => (kind === 'clears' ? clears() : totalScore());
const unlocked = (i) => !STAGES[i].unlock || save.best[i] > 0 || progress(STAGES[i].unlock) >= STAGES[i].unlock[1];

/* ===== 効果音 ===== */
let ac;
function audio() {
  if (!save.sound) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ac = ac || new AC();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(f, t, dur, vol, type = 'triangle', f2) {
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + dur);
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .005); g.gain.exponentialRampToValueAtTime(.0001, s + dur);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + dur + .02);
}
function noise(t, dur, vol, freq) {
  const n = Math.ceil(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + t);
}
const koto = (f, t, v = .16) => { tone(f, t, .55, v); tone(f * 2, t, .22, v * .4, 'sine'); tone(f * 3.01, t, .08, v * .3, 'square'); };
const taiko = (t, v = .4) => { tone(150, t, .22, v, 'sine', 55); noise(t, .04, v * .4, 500); };
const SFX = {
  tap() { tone(660, 0, .08, .08); },
  snip() { noise(0, .035, .5, 4200); tone(2600, 0, .05, .06, 'square', 3800); noise(.075, .06, .9, 5600); tone(4300, .075, .16, .09, 'sine', 3900); tone(3100, .075, .1, .05); },
  buzz() { tone(118, 0, .34, .2, 'sawtooth', 82); tone(111, 0, .34, .14, 'square', 78); },
  win() { [587, 698, 784, 1047, 880, 1047, 1175, 1568].forEach((f, i) => koto(f, i * .11)); [0, .22, .44, .66, .77].forEach((t) => taiko(t)); koto(784, .88, .12); koto(1175, .88, .12); },
  ok() { [587, 698, 880, 784].forEach((f, i) => koto(f, i * .15)); taiko(0); taiko(.45); },
  bad() { [587, 466, 440, 294].forEach((f, i) => koto(f, i * .2, .13)); taiko(.6, .3); },
};
const play = (k) => { if (audio()) SFX[k](); };

/* ===== 忌み枝アイコン ===== */
const ICON = {
  up: '<path d="M8 40V6M8 30H40"/><path class="r" d="M27 28V8"/>',
  bar: '<path d="M24 42V6"/><path class="r" d="M5 23H43"/>',
  cross: '<path d="M8 42V6M8 22H42"/><path class="r" d="M12 36 36 9"/>',
  droop: '<path d="M8 42V6M8 14H40"/><path class="r" d="M26 16q9 9 3 24"/>',
  inner: '<path d="M22 42V28L8 8M22 28 40 8"/><path class="r" d="M22 25V12"/>',
};
const icon = (k) => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[k]}</svg>`;
const typeLabel = (k) => (save.lang === 'ja' ? `<b>${TYPES[k].ja}</b>` : `<b>${TYPES[k].en}</b><small>${TYPES[k].sub}</small>`);

/* ===== 画面 ===== */
let screen = 'home', G = null, R = null, timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
function show(name) {
  $('loss').hidden = true;
  screen = name; document.body.dataset.screen = name;
  if (name !== 'result') { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(countRaf); }
}

/* ホーム */
const makeThumb = (st, locked) => {
  const cv = document.createElement('canvas'); cv.width = 288; cv.height = 328;
  const c = cv.getContext('2d'); c.scale(.4, .4);
  if (!locked) drawBack(c, st);
  drawTree(c, buildTree(st, mulberry(1), false), { bloom: 1 });
  return cv;
};
const thumbs = {};
const thumb = (i, locked) => (thumbs[i + (locked ? 'x' : '')] ||= makeThumb(STAGES[i], locked));
function renderHome() {
  $('totalNum').textContent = totalScore();
  const L = save.lang, box = $('stages'); box.textContent = '';
  STAGES.forEach((st, i) => {
    const b = document.createElement('button'), open = unlocked(i), s = save.best[i];
    b.type = 'button'; b.className = 'stage' + (open ? '' : ' locked') + (s >= 80 ? ' cleared' : '');
    b.style.setProperty('--ac', st.accent); b.disabled = !open;
    const [k, n] = st.unlock || [];
    b.innerHTML = `<span class="no">${i + 1}</span><span class="thumb"></span><span class="nm"><b>${st[L]}</b><small>${open ? st[L + 'Sub'] : `${T().cond[k]} ${Math.min(progress(st.unlock), n)}/${n}`}</small></span>`
      + (s ? `<span class="best">${s}</span>` : '')
      + (open ? '' : '<svg class="lock" viewBox="0 0 48 48" aria-hidden="true"><path d="M15 22v-7a9 9 0 0 1 18 0v7"/><rect x="9" y="21" width="30" height="22" rx="6"/><circle cx="24" cy="32" r="3.5"/></svg>');
    b.querySelector('.thumb').append(thumb(i, !open));
    if (!open) b.setAttribute('aria-label', `${st[L]} ${T().locked}`);
    b.onclick = () => { play('tap'); startStage(i); };
    box.append(b);
  });
}

/* ===== ゲーム ===== */
const cv = $('cv'), cx2 = cv.getContext('2d');
let view = { s: 1, x: 0, y: 0, w: 0, h: 0 }, dirty = true;
function fit() {
  const r = $('cvWrap').getBoundingClientRect();
  if (!r.width || !r.height) return;
  const d = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  const s = Math.min(r.width / VW, r.height / VH);
  view = { s, x: (r.width - VW * s) / 2, y: (r.height - VH * s) / 2, d };
  dirty = true;
}
new ResizeObserver(fit).observe($('cvWrap'));

function startStage(i) {
  const tree = buildTree(STAGES[i], Math.random);
  G = { i, tree, cuts: tree.minCuts + STAGES[i].spare, aim: null, falls: [], parts: [], pops: [], snips: [], shake: 0, bloom: 0, bloomTo: 0, over: false, marks: false };
  G.maxCuts = G.cuts;
  show('game'); renderGame(); fit(); toast(T().start, 2000);
}
let toastTimer;
function toast(s, ms = 1100) {
  const t = $('toast'); t.textContent = s; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function renderGame() {
  if (!G) return;
  const st = G.tree.st, L = save.lang;
  $('gName').textContent = st[L]; $('gSub').textContent = st[L + 'Sub'];
  $('cuts').innerHTML = Array.from({ length: G.maxCuts }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < G.cuts ? '' : 'used'}" aria-hidden="true"><circle cx="6.5" cy="18" r="3"/><circle cx="17.5" cy="18" r="3"/><path d="M8 15.5 16.5 4M16 15.5 7.5 4"/></svg>`).join('') + `<b>${G.cuts}</b>`;
  $('cuts').setAttribute('aria-label', `${T().cuts} ${G.cuts}`);
  $('chips').innerHTML = TYPE_ORDER.map((k) => {
    const all = G.tree.bads.filter((b) => b.kind === k), left = all.filter((b) => !b.cut).length;
    if (!all.length) return '';
    return `<button type="button" class="chip${left ? '' : ' ok'}" data-k="${k}" aria-label="${TYPES[k][L]} ${left}">${icon(k)}<span class="cnt">${left || '✓'}</span><span class="lbl">${typeLabel(k)}</span></button>`;
  }).join('');
  $('doneBtn').classList.toggle('pulse', G.tree.bads.every((b) => b.cut));
}

/* 当たり判定：指でも押しやすいよう広めに取り、いちばん近い枝を選ぶ */
function pick(ev) {
  const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left - view.x) / view.s, y = (ev.clientY - r.top - view.y) / view.s;
  const reach = Math.max(24, Math.min(46, (ev.pointerType === 'mouse' ? 14 : 22) / view.s));
  let best = null, bd = reach;
  const wood = (o, pl, from) => {
    let d = 1e9;
    for (let i = 0; i < pl.length - 1; i++) {
      if (i / (pl.length - 1) < from) continue;
      const [ax, ay] = pl[i], [bx, by] = pl[i + 1], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t) - widthAt(o, i / (pl.length - 1)) / 2);
    }
    return Math.max(0, d);
  };
  G.tree.all.forEach((b) => {
    if (b.cut) return;
    let d = wood(b, b.pl, b.par.trunk ? .12 : .16);
    if (b.twig) d = Math.min(d, wood({ w0: 7, w1: 4 }, b.twig, 0));
    b.pads.forEach(([px, py, rx, ry]) => { if (((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1) d = Math.min(d, b.bad ? 0 : 9); });
    if (!b.par.trunk) d -= 5; // 枝先に生えた小枝を優先
    if (d < bd) { bd = d; best = b; }
  });
  G.tree.trunks.forEach((t) => { if (wood(t, t.pl, 0) === 0 && bd > 0) best = null; });
  return best;
}
let pressed = false;
const setAim = (b) => { if (G.aim !== b) { G.aim = b; dirty = true; } cv.style.cursor = b ? 'pointer' : 'default'; };
cv.addEventListener('pointerdown', (e) => {
  if (!G || G.over || !G.cuts || e.button) return;
  pressed = true; try { cv.setPointerCapture(e.pointerId); } catch { /* 合成イベントなど */ }
  setAim(pick(e));
});
cv.addEventListener('pointermove', (e) => { if (G && !G.over && G.cuts && (pressed || e.pointerType === 'mouse')) setAim(pick(e)); });
cv.addEventListener('pointerup', (e) => {
  if (!G || !pressed) return;
  pressed = false; const b = G.over ? null : pick(e); setAim(null);
  if (b && G.cuts) cut(b);
});
['pointercancel', 'pointerleave'].forEach((n) => cv.addEventListener(n, () => { if (n === 'pointercancel') pressed = false; if (G && !pressed) setAim(null); }));

const family = (b) => [b, ...b.kids.filter((k) => !k.cut)];
function cut(b) {
  const fam = family(b), st = G.tree.st, q = stumpPos(b);
  fam.forEach((k) => { k.cut = true; if (k !== b) k.gone = true; });
  // 主枝ごと落ちた古い切り口は消す
  b.kids.forEach((k) => { k.gone = true; });
  G.cuts--;
  const dir = Math.sign(b.pl[b.pl.length - 1][0] - b.root[0]) || 1;
  G.falls.push({ fam, q, t: 0, vx: dir * 60, vy: -170, x: 0, y: 0, r: 0, vr: dir * (b.bad ? 2.6 : 1.4) });
  G.snips.push({ x: q[0], y: q[1], t: 0, rot: dir > 0 ? Math.PI * .75 : Math.PI * .25 });
  const col = leafColors(st, b);
  const n = reduceMotion ? 4 : b.bad ? 12 : 24;
  for (let i = 0; i < n; i++) {
    const p = b.pads[i % b.pads.length], a = Math.random() * TAU;
    G.parts.push({ x: p[0] + Math.cos(a) * p[2] * .5, y: p[1] + Math.sin(a) * p[3] * .5, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130 - 120, r: 5 + Math.random() * 6, a, va: 6 * (Math.random() - .5), c: col[i % 3], t: 0, life: 1 + Math.random() * .6 });
  }
  const L = save.lang;
  if (b.bad) {
    play('snip');
    G.pops.push({ x: q[0], y: q[1] - 40, t: 0, s: T().snip, sub: fam.length > 1 ? `${T().combo} ×${fam.length}` : TYPES[b.kind][L], c: '#dfb44e' });
  } else {
    play('snip'); play('buzz'); G.shake = reduceMotion ? 0 : .45;
    G.pops.push({ x: q[0], y: q[1] - 40, t: 0, s: T().oops, sub: '', c: '#d63f28', bad: true });
    if (navigator.vibrate) navigator.vibrate(120);
  }
  renderGame(); dirty = true;
  if (G.tree.bads.every((k) => k.cut)) later(() => toast(T().allDone), 500);
  if (!G.cuts) { G.over = true; later(finish, 1000); }
}

/* 採点。1本ごとの減点を積み上げるので、内訳の合計は必ず「100 − 点数」になる */
const LOSS = { main: [13, 3], up: [4, 3], bar: [4, 3], cross: [2, 5], droop: [2, 5], inner: [2, 5] };
function calcScore(tree) {
  const n = tree.bads.length, left = tree.bads.filter((b) => !b.cut), cutMains = tree.mains.filter((b) => b.cut);
  let trim = 50, balance = 30, space = 20, k = n;
  const items = [...cutMains, ...left].map((b) => {
    const [x, y] = LOSS[b.kind], bl = Math.min(balance, x), sl = Math.min(space, y);
    let tl = 0;
    if (b.bad) { k--; const next = Math.round(50 * k / n); tl = trim - next; trim = next; }
    balance -= bl; space -= sl;
    return { b, loss: [tl, bl, sl], sum: tl + bl + sl };
  });
  return { trim, balance, space, total: trim + balance + space, lost: cutMains.length, left: left.length, items };
}

function finish() {
  if (!G || screen !== 'game' || G.finished) return;
  G.finished = G.over = true; setAim(null);
  const score = calcScore(G.tree), high = score.total >= 90;
  G.marks = score.left > 0; G.bloomTo = high ? 1 : 0; dirty = true;
  if (high && !reduceMotion) for (let i = 0; i < 46; i++) {
    const col = [...SPECIES[G.tree.st.sp].leaf, '#dfb44e', '#3d8b93', '#cb3a26'];
    G.parts.push({ x: Math.random() * VW, y: -Math.random() * 260, vx: (Math.random() - .5) * 60, vy: 90, r: 6 + Math.random() * 7, a: Math.random() * TAU, va: 5 * (Math.random() - .5), c: col[i % col.length], t: 0, life: 3.4, soft: true });
  }
  if (G.marks) toast(T().missed, 1300);
  const g = G; later(() => showResult(g, score), high ? 2000 : 1500);
}

/* 描画ループ */
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
  if (screen !== 'game' || !G) return;
  const busy = G.falls.length || G.parts.length || G.pops.length || G.snips.length || G.shake > 0 || G.bloom < G.bloomTo;
  if (!busy && !dirty) return;
  dirty = false;
  step(dt); paint();
}
function step(dt) {
  G.shake = Math.max(0, G.shake - dt);
  G.bloom = Math.min(G.bloomTo, G.bloom + dt * .9);
  G.falls.forEach((f) => { f.t += dt; f.vy += 1100 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; });
  G.falls = G.falls.filter((f) => f.y < 1000);
  G.parts.forEach((p) => { p.t += dt; p.vy += (p.soft ? 30 : 420) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; });
  G.parts = G.parts.filter((p) => p.t < p.life);
  [['pops', 1.1], ['snips', .4]].forEach(([k, m]) => { G[k].forEach((p) => { p.t += dt; }); G[k] = G[k].filter((p) => p.t < m); });
  if (!G.falls.length && !G.parts.length) dirty = true; // 最後の1コマを描き直す
}
function paint() {
  const c = cx2, { s, x, y, d } = view, k = G.shake * 26, tree = G.tree;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(s * d, 0, 0, s * d, (x + Math.sin(G.shake * 70) * k * s) * d, y * d);
  drawBack(c, tree.st);
  drawTree(c, tree, { aim: G.aim, bloom: G.bloom });
  G.falls.forEach((f) => {
    c.save(); c.translate(f.q[0] + f.x, f.q[1] + f.y); c.rotate(f.r); c.translate(-f.q[0], -f.q[1]);
    f.fam.forEach((b) => drawBranch(c, tree.st, b, 0)); c.restore();
  });
  G.parts.forEach((p) => {
    c.globalAlpha = Math.min(1, (p.life - p.t) * 3);
    if (tree.st.sp === 'maple') mapleLeaf(c, p.x, p.y, p.r * 1.7, p.a, p.c, 3);
    else { c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r * .55, p.a, 0, TAU); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = p.c; c.fill(); }
    c.globalAlpha = 1;
  });
  if (G.marks) tree.bads.filter((b) => !b.cut).forEach((b) => {
    const e = b.pads[0]; c.strokeStyle = INK; c.lineWidth = 13; c.beginPath(); disc(c, e[0], e[1], 36); c.stroke(); c.strokeStyle = '#d63f28'; c.lineWidth = 7; c.stroke();
  });
  if (G.aim) { const q = stumpPos(G.aim), g = G.aim.pl[G.aim.pl.length - 1][0] >= G.aim.root[0]; drawScissors(c, q[0] + (g ? 26 : -26), q[1] + 26, 1.05, .42, g ? -Math.PI * .75 : -Math.PI * .25); }
  G.snips.forEach((n) => { const o = n.t < .09 ? .5 - n.t * 5 : .05, g = n.rot > 1.5; c.globalAlpha = Math.min(1, (.4 - n.t) * 6); drawScissors(c, n.x + (g ? 26 : -26), n.y + 26, 1.25, o, g ? -Math.PI * .75 : -Math.PI * .25); c.globalAlpha = 1; });
  G.pops.forEach((p) => {
    const z = Math.min(1, p.t * 9), w = p.t < .16 ? 1.25 - p.t * 1.5 : 1;
    c.save(); c.globalAlpha = Math.min(1, (1.1 - p.t) * 4);
    c.translate(Math.max(150, Math.min(VW - 150, p.x)), Math.max(70, p.y - p.t * 46)); c.scale(z * w, z * w); c.rotate(-.06);
    popText(c, p.s, 0, 0, 54, p.c); if (p.sub) popText(c, p.sub, 0, 40, 30, '#fff');
    c.restore();
  });
}
requestAnimationFrame(frame);

/* ===== 結果 ===== */
let countRaf = 0;
function commentKey(s) {
  if (s.total >= 100) return 'perfect';
  if (s.total >= 90) return 'great';
  if (s.total >= 80) return 'good';
  if (s.trim === 0 && !s.lost) return 'none';
  if (s.lost >= 2 || (s.lost && s.left < 2)) return 'balance';
  return s.trim / 50 <= s.space / 20 ? 'trim' : 'space';
}
function showResult(g, score) {
  if (G !== g) return;
  const before = STAGES.map((_, i) => unlocked(i));
  save.best[g.i] = Math.max(save.best[g.i], score.total); persist();
  const fresh = STAGES.findIndex((_, i) => unlocked(i) && !before[i]);
  const rank = RANKS.find((r) => score.total >= r.min), now = new Date();
  R = {
    i: g.i, tree: g.tree, bloom: g.bloomTo, score, rank, fresh, lang: save.lang, edited: false,
    tier: score.total >= 90 ? 0 : score.total >= 60 ? 1 : 2,
    date: [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((v) => String(v).padStart(2, '0')).join('.'),
  };
  show('result');
  renderResult();
  play(score.total >= 80 ? 'win' : score.total >= 60 ? 'ok' : 'bad');
  // 点数カウントアップ
  const t0 = performance.now(), dur = reduceMotion ? 1 : 900;
  const tick = (n) => {
    const k = Math.min(1, Math.max(0, (n - t0) / dur)); $('scoreNum').textContent = Math.round(score.total * (1 - (1 - k) ** 3));
    if (k < 1) countRaf = requestAnimationFrame(tick);
  };
  countRaf = requestAnimationFrame(tick);
}
const nextIndex = () => (R.fresh >= 0 ? R.fresh : R.score.total >= 80 && R.i + 1 < STAGES.length && unlocked(R.i + 1) ? R.i + 1 : -1);
function renderResult() {
  if (!R) return;
  const L = save.lang, pass = R.score.total >= 80;
  R.lang = L;
  if (!R.edited) { R.mei = R.tree.st.mei[R.tier][L === 'ja' ? 0 : 1]; $('meiInput').value = R.mei; }
  drawMaster($('master'), pass ? 2 : R.score.total >= 60 ? 1 : 0);
  $('comment').textContent = COMMENTS[commentKey(R.score)][L];
  $('verdict').textContent = pass ? T().clear : R.score.total >= 60 ? T().fail : T().far; $('verdict').classList.toggle('ng', !pass);
  $('scoreNum').textContent = R.score.total;
  $('axes').innerHTML = [['trim', 50], ['balance', 30], ['space', 20]].map(([k, m], i) => `<div class="axis ${k}"><span>${T().axes[i]}</span><i><b style="width:${R.score[k] / m * 100}%"></b></i><em>${R.score[k]}/${m}</em></div>`).join('');
  $('unlock').textContent = R.fresh >= 0 ? T().newStage : '';
  const it = R.score.items, minus = 100 - R.score.total;
  $('lossBtn').disabled = !it.length;
  $('lossBtn').innerHTML = it.length ? `<span>${T().loss}</span><b>−${minus}</b><em>${T().look}</em>` : `<span>${T().noLoss}</span>`;
  renderLoss();
  $('nextBtn').textContent = nextIndex() >= 0 ? T().next : T().list;
  $('card').setAttribute('aria-label', `${T().cert} ${R.mei} ${R.score.total}`);
  drawCard($('card'), R);
}
$('meiInput').addEventListener('input', (e) => {
  const v = e.target.value.trim(); R.edited = !!v;
  R.mei = v || R.tree.st.mei[R.tier][save.lang === 'ja' ? 0 : 1];
  drawCard($('card'), R);
});
$('meiInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); });
$('meiInput').addEventListener('blur', (e) => { if (R && !e.target.value.trim()) e.target.value = R.mei; });
$('saveBtn').onclick = () => {
  play('tap');
  $('card').toBlob((b) => {
    if (!b) return;
    const a = document.createElement('a'), u = URL.createObjectURL(b);
    a.href = u; a.download = `bonsai-trim-stage${R.i + 1}-${R.score.total}.png`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  }, 'image/png');
};
$('againBtn').onclick = () => { play('tap'); startStage(R.i); };
$('nextBtn').onclick = () => { play('tap'); const n = nextIndex(); if (n >= 0) startStage(n); else goHome(); };

/* 減点ポイント：木に番号を付け、1本ずつ理由と点数を見せる */
function renderLoss() {
  if (!R) return;
  const L = save.lang, c = $('lossCv').getContext('2d'), it = R.score.items;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, VW, VH);
  drawBack(c, R.tree.st); drawTree(c, R.tree, { bloom: 0 });
  it.forEach(({ b }) => { if (!b.bad) { c.globalAlpha = .45; drawBranch(c, R.tree.st, b, 0); c.globalAlpha = 1; } });
  it.forEach(({ b }, i) => {
    const [x, y] = b.pads[0], col = b.bad ? '#cb3a26' : '#23508c';
    [[13, INK], [8, '#fffdf7']].forEach(([w, k]) => { c.beginPath(); disc(c, x, y, 25); c.lineWidth = w; c.strokeStyle = k; c.stroke(); });
    c.beginPath(); disc(c, x, y, 25); c.fillStyle = col; c.fill();
    popText(c, String(i + 1), x, y + 12, 34, '#fffdf7', { lw: 0 });
  });
  $('lossTitle').textContent = `${T().loss} −${100 - R.score.total}`;
  $('lossClose').setAttribute('aria-label', T().close);
  $('lossList').innerHTML = it.map(({ b, loss, sum }, i) => `<li class="${b.kind}"><i>${i + 1}</i><div><b>${b.bad ? `${TYPES[b.kind][L]}<small>${T().left}</small>` : T().keyCut}</b><p>${WHY[b.kind][L]}</p><span>${loss.map((v, k) => (v ? `${T().axes[k]} −${v}` : '')).filter(Boolean).join('　')}</span></div><em>−${sum}</em></li>`).join('');
}
$('lossBtn').onclick = () => { play('tap'); $('loss').hidden = false; $('lossList').scrollTop = 0; $('lossClose').focus(); };
const closeLoss = () => { $('loss').hidden = true; };
$('lossClose').onclick = closeLoss;
$('loss').onclick = (e) => { if (e.target === $('loss')) closeLoss(); };

/* ===== 共通ボタン ===== */
function goHome() { show('home'); renderHome(); }
$('homeBtn').onclick = () => { play('tap'); goHome(); };
$('retryBtn').onclick = () => { play('tap'); show('game'); startStage(G.i); };
$('doneBtn').onclick = () => { if (G && !G.over) { play('tap'); finish(); } };
$('chips').onclick = (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  play('tap'); popKind = b.dataset.k; renderPop(); $('pop').hidden = false; $('popBody').focus();
};
let popKind = null;
const renderPop = () => { if (popKind) $('popBody').innerHTML = icon(popKind) + typeLabel(popKind); };
$('pop').onclick = () => { $('pop').hidden = true; };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('pop').hidden = true; closeLoss(); } });

function applyLang() {
  document.documentElement.lang = save.lang; document.title = T().title;
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = T()[n.dataset.t]; });
  document.querySelectorAll('[data-aria]').forEach((n) => { n.setAttribute('aria-label', T()[n.dataset.aria]); n.title = T()[n.dataset.aria]; });
  document.querySelectorAll('#langBtn span').forEach((n) => n.classList.toggle('on', n.dataset.l === save.lang));
  $('toast').classList.remove('show');
  renderHome(); renderGame(); renderResult(); renderPop(); dirty = true;
}
$('langBtn').onclick = () => { save.lang = save.lang === 'ja' ? 'en' : 'ja'; persist(); applyLang(); play('tap'); };
const syncSound = () => $('soundBtn').setAttribute('aria-pressed', String(save.sound));
$('soundBtn').onclick = () => { save.sound = !save.sound; persist(); syncSound(); play('tap'); };

syncSound(); applyLang();
