'use strict';
/* 福、詰めました。｜全国おせち三段重 */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ITEMS = OSECHI_ITEMS;
const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const region = (id) => OSECHI_REGIONS.find((r) => r.id === id);
const LOCAL_REGIONS = OSECHI_REGIONS.filter((r) => r.id !== 'teiban');
const COLOR_KEYS = Object.keys(OSECHI_COLORS);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- ふりがな ---------- */
const ruby = (kanji, kana) => `<ruby>${kanji}<rt>${kana}</rt></ruby>`;
const R = (text) => text.replace(/\{([^|}]+)\|([^}]+)\}/g, (_, k, y) => ruby(k, y));
// 「田作り」＋「たづくり」→ 漢字の部分だけに読みを振る
function rubyName(item) {
  const hira = (s) => s.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  const parts = item.name.match(/[一-龯々]+|[^一-龯々]+/g);
  const isKanji = (s) => /[一-龯々]/.test(s);
  const m = hira(item.reading).match(new RegExp('^' + parts.map((x) => (isKanji(x) ? '(.+?)' : hira(x))).join('') + '$'));
  if (!m) return ruby(item.name, item.reading);
  let n = 1;
  return parts.map((x) => (isKanji(x) ? ruby(x, m[n++]) : x)).join('');
}
ITEMS.forEach((i) => { i.html = i.ruby ? R(i.ruby) : rubyName(i); });

function art(id) {
  const body = OSECHI_ART[id];
  if (body) return `<svg class="art" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
  const it = byId[id];
  return `<svg class="art" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="${OSECHI_COLORS[it.color].hex}" stroke="#8a6a3a"/><text x="32" y="40" text-anchor="middle" font-size="22" fill="${it.color === 'white' || it.color === 'yellow' ? '#33291f' : '#fff'}">${it.name[0]}</text></svg>`;
}

/* ---------- 保存 ---------- */
const KEY = 'day19-osechi-dojo';
const store = Object.assign({ mute: false, best: { keiko: 0, honban: 0 }, used: [], draft: null, seenHow: false }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* 保存できない環境でも遊べる */ } };

/* ---------- 音 ---------- */
const sound = (() => {
  let ac, out;
  const ready = () => {
    if (store.mute) return false;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
      return true;
    } catch { return false; }
  };
  const tone = (f, t, dur, vol, type = 'sine', to) => {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s);
    if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(out); o.start(s); o.stop(s + dur + 0.03);
  };
  const noise = (t, dur, vol, freq, q = 1.2) => {
    const n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(out); s.start(ac.currentTime + t);
  };
  const bell = (f, t, vol) => { tone(f, t, 1.5, vol); tone(f * 2.76, t, 0.7, vol * 0.35); tone(f * 5.4, t, 0.3, vol * 0.18); };
  const wrap = (fn) => (...a) => { if (ready()) fn(...a); };
  return {
    pick: wrap(() => { tone(880, 0, 0.07, 0.12, 'triangle'); noise(0, 0.03, 0.2, 2400); }),
    put: wrap((combo = 0) => { tone(300, 0, 0.13, 0.5, 'sine', 190); noise(0, 0.05, 0.7, 900, 2); tone(520 + Math.min(combo, 12) * 45, 0.07, 0.16, 0.22, 'triangle'); }),
    off: wrap(() => { tone(420, 0, 0.12, 0.3, 'triangle', 240); }),
    tab: wrap(() => { noise(0, 0.09, 0.35, 3200, 0.8); tone(659, 0.02, 0.1, 0.12, 'triangle'); tone(880, 0.07, 0.12, 0.1, 'triangle'); }),
    // 都節音階の鈴
    shalan: wrap(() => { [1175, 1245, 1568, 1760, 1865, 2349].forEach((f, i) => bell(f, i * 0.055, 0.16)); [2349, 2794, 3136].forEach((f, i) => bell(f, 0.5 + i * 0.04, 0.09)); }),
    katsu: wrap(() => { tone(150, 0, 0.45, 0.9, 'sine', 55); noise(0, 0.12, 0.8, 300, 0.7); tone(110, 0.13, 0.3, 0.4, 'sawtooth', 70); }),
    gong: wrap((v = 0.4) => { tone(98, 0, 3, v); tone(147, 0, 2, v * 0.4); tone(263, 0, 1, v * 0.2); }),
  };
})();

function paintMute() {
  $$('.mute').forEach((b) => {
    b.setAttribute('aria-label', store.mute ? '音を出す' : '音を消す');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/>${store.mute ? '<path d="m16 9.5 5 5m0-5-5 5"/>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'}</svg>`;
  });
}
$$('.mute').forEach((b) => b.addEventListener('click', () => { store.mute = !store.mute; save(); paintMute(); sound.pick(); }));

/* ---------- ゲームの状態 ---------- */
const BELLS = 108, BELL_MS = 2300, LIVES = 3, MIE = 3;
let S = null;
let filter = { region: 'all', color: null, tier: false };

const fits = (id, tier) => byId[id].recommendedTier === tier || (byId[id].alsoOk || []).includes(tier);
const tierOf = (idx) => Math.floor(idx / 9) + 1;
const count = (box) => box.filter(Boolean).length;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function start(mode) {
  const draft = mode === 'keiko' && Array.isArray(store.draft) && store.draft.length === 27 ? store.draft.map((id) => (byId[id] ? id : null)) : null;
  S = {
    mode, box: draft || Array(27).fill(null), tier: 1, sel: null, info: null, done: false,
    // 本番は並び順から段が分からないように混ぜる
    order: mode === 'honban' ? shuffle(ITEMS.map((i) => i.id)) : ITEMS.map((i) => i.id),
    lives: LIVES, bells: BELLS, pts: 0, combo: 0, mie: false, mieLeft: MIE, misses: [], paid: {},
  };
  filter = { region: 'all', color: null, tier: false };
  document.body.dataset.screen = 'play';
  document.body.dataset.mode = mode;
  $('#palette').scrollTop = 0;
  scrollTo(0, 0);
  render();
  if (mode === 'honban') sound.gong(0.5); else sound.tab();
}

function home() {
  S = null;
  document.body.dataset.screen = 'home';
  $('#zukanNum').textContent = `${store.used.length}/${ITEMS.length}`;
  const n = store.draft ? count(store.draft) : 0;
  $('#keikoNote').textContent = n ? `つづきから（${n}/27マス）` : '時間は無制限。段のヒントつき';
  const b = store.best;
  $('#bestLine').textContent = [b.keiko && `稽古の最高 ${b.keiko}点`, b.honban && `本番の最高 評判${b.honban}`].filter(Boolean).join('　');
}

/* ---------- 色かぶり ---------- */
function clashes(box) {
  const out = [];
  for (let i = 0; i < 27; i++) {
    if (!box[i]) continue;
    const col = byId[box[i]].color, x = i % 3, y = Math.floor((i % 9) / 3);
    if (x < 2 && box[i + 1] && byId[box[i + 1]].color === col) out.push([i, i + 1]);
    if (y < 2 && box[i + 3] && byId[box[i + 3]].color === col) out.push([i, i + 3]);
  }
  return out;
}

/* ---------- 採点（100点満点） ---------- */
function judge(box, misses = 0) {
  const ids = box.filter(Boolean), n = ids.length;
  const wrong = box.map((id, i) => (id && !fits(id, tierOf(i)) ? { id, tier: tierOf(i) } : null)).filter(Boolean);
  const cols = Object.fromEntries(COLOR_KEYS.map((k) => [k, ids.filter((id) => byId[id].color === k).length]));
  const clash = clashes(box).length;
  const local = ids.filter((id) => byId[id].region !== 'teiban');
  const regions = LOCAL_REGIONS.filter((r) => local.some((id) => byId[id].region === r.id));
  const dento = Math.max(0, Math.round(((n - wrong.length) / 27) * 35) - misses * 4);
  const balance = COLOR_KEYS.reduce((s, k) => s + (Math.min(cols[k], 4) / 4) * 3, 0);
  const apart = Math.max(0, 10 - clash * 1.5) * (n / 27);
  const irodori = Math.round(balance + apart);
  const gisshiri = Math.floor((n / 27) * 20);
  const gotochi = regions.length * 3 + Math.round((Math.min(local.length, 10) / 10) * 5);
  const total = dento + irodori + gisshiri + gotochi;
  return { n, wrong, cols, clash, local, regions, dento, irodori, gisshiri, gotochi, total, misses };
}

function rank(j) {
  if (j.total >= 95) return { name: 'おせち人間国宝', html: R('おせち{人間国宝|にんげんこくほう}'), text: '文句なし。この重箱は、後の世に伝えたい。' };
  if (j.total >= 85) return { name: '料亭の板長', html: R('{料亭|りょうてい}の{板長|いたちょう}'), text: 'お客さまにそのまま出せる、見事な仕事ぶり。' };
  if (j.total >= 65 && j.irodori >= 23) return { name: '彩りマスター', html: R('{彩|いろど}りマスター'), text: 'ふたを開けた瞬間、思わず声が上がる美しさ。' };
  if (j.total >= 65) return { name: '台所の頼れる達人', html: R('{台所|だいどころ}の{頼|たよ}れる達人'), text: '基本はしっかり。あと一歩で板場に立てる。' };
  if (j.total >= 40) return { name: '重箱みならい', html: R('{重箱|じゅうばこ}みならい'), text: 'いい筋をしている。もう一度詰めれば、ぐっと伸びる。' };
  return { name: '伸びしろ大将', html: R('{伸|の}びしろ{大将|たいしょう}'), text: '伸びる余地は日本一。来年が楽しみだ。' };
}

/* ---------- 詰める ---------- */
// 具材を idx のマスへ。from は重箱の中から動かすときの元のマス
function place(id, idx, from = null) {
  if (!S || S.done || from === idx) { if (S) { S.sel = null; render(); } return; }
  const other = S.box[idx];
  if (S.mode === 'honban') {
    if (!fits(id, tierOf(idx))) return strike(id, tierOf(idx));
    if (from !== null && other && !fits(other, tierOf(from))) return strike(other, tierOf(from));
  }
  if (from !== null) S.box[from] = other || null;
  else if (other) unpay(other);
  S.box[idx] = id;
  S.sel = null; S.info = id;
  if (!store.used.includes(id)) store.used.push(id);
  if (S.mode === 'honban' && from === null) pay(id);
  sound.put(S.combo);
  keep();
  render(idx);

  const full = count(S.box), t = tierOf(idx), inTier = count(S.box.slice((t - 1) * 9, t * 9));
  if (full === 27) toast('27マス、ぎっしり！「採点」を押そう');
  else if (inTier === 9 && from === null && !other) {
    const next = [1, 2, 3].find((k) => count(S.box.slice((k - 1) * 9, k * 9)) < 9);
    toast(`${OSECHI_TIERS[t - 1].name}が完成！　次は${OSECHI_TIERS[next - 1].name}へ`);
  }
}

function pay(id) {
  // いちど外した具材を置き直しても、稼ぎは最初の額のまま
  if (id in S.paid) { S.pts += S.paid[id]; return; }
  S.combo++;
  let p = (byId[id].region === 'teiban' ? 10 : 20) * (1 + Math.min(S.combo - 1, 10) * 0.1);
  if (S.mie) p *= 3;
  p = Math.round(p);
  S.paid[id] = p; S.pts += p;
  if (S.mie) { S.mie = false; toast(`大見得、決まった！　評判 +${p}`); }
}
function unpay(id) { if (S.mode === 'honban') S.pts = Math.max(0, S.pts - (S.paid[id] || 0)); }

function strike(id, tier) {
  const it = byId[id];
  S.lives -= S.mie ? 2 : 1;
  S.misses.push({ id, tier });
  S.combo = 0; S.mie = false; S.sel = null; S.info = id;
  sound.katsu();
  render();
  const k = $('#katsu');
  $('span', k).innerHTML = `${it.html}は、${OSECHI_TIERS[it.recommendedTier - 1].name}！`;
  k.classList.remove('on'); void k.offsetWidth; k.classList.add('on');
  if (S.lives <= 0) { S.done = true; setTimeout(expelled, reduced ? 300 : 1300); }
}

function removeAt(idx) {
  const id = S.box[idx];
  if (!id || S.done) return;
  unpay(id);
  S.box[idx] = null; S.sel = null; S.info = id;
  sound.off(); keep(); render();
}
function keep() {
  if (S.mode === 'keiko') store.draft = count(S.box) ? [...S.box] : null;
  save();
}

/* ---------- 選ぶ操作：具材→マス、マス→具材 のどちらの順でも詰められる ---------- */
function tapItem(id) {
  if (S.done) return;
  const at = S.box.indexOf(id);
  if (at >= 0) { S.tier = tierOf(at); S.sel = { cell: at }; S.info = id; sound.pick(); return render(); }
  if (S.sel && 'cell' in S.sel) return place(id, S.sel.cell);
  S.sel = S.sel && S.sel.item === id ? null : { item: id };
  S.info = id; sound.pick(); render();
}
function tapCell(idx) {
  if (S.done) return;
  const id = S.box[idx], sel = S.sel;
  if (sel && sel.item) return place(sel.item, idx);
  if (sel && 'cell' in sel) {
    if (sel.cell === idx) { S.sel = null; return render(); }
    if (S.box[sel.cell]) return place(S.box[sel.cell], idx, sel.cell);
  }
  S.sel = { cell: idx }; if (id) S.info = id;
  sound.pick(); render();
}
function setTier(t) {
  if (!S || S.tier === t) return;
  S.tier = t;
  if (S.sel && 'cell' in S.sel && !S.box[S.sel.cell]) S.sel = null;
  sound.tab(); render();
}

/* ---------- 描画 ---------- */
function render(justPut = -1) {
  if (!S) return;
  const focusKey = document.activeElement?.dataset?.key;
  renderBar(); renderTabs(); renderBox(justPut); renderFilters();
  if (!drag) renderPalette();
  renderInfo();
  if (focusKey) $(`[data-key="${focusKey}"]`)?.focus({ preventScroll: true });
}

function renderBar() {
  const n = count(S.box);
  $('#status').innerHTML = S.mode === 'honban'
    ? `<span class="bells${S.bells <= 15 ? ' hurry' : ''}"><small>除夜の鐘 あと</small><b>${S.bells}</b></span>
       <span class="lives" role="img" aria-label="残りの木札 ${Math.max(0, S.lives)}枚">${Array.from({ length: LIVES }, (_, i) => `<i class="${i < S.lives ? '' : 'lost'}">許</i>`).join('')}</span>
       <span class="pts"><small>評判${S.combo > 1 ? ` ${S.combo}連続` : ''}</small><b>${S.pts}</b></span>`
    : `<span class="keiko-label">${R('のんびり{稽古|けいこ}')}</span>${n ? '<button type="button" class="text-btn small" id="clearBtn">からにする</button>' : ''}`;
  const b = $('#scoreBtn');
  b.innerHTML = `<b>採点</b><small>${n}/27</small>`;
  b.setAttribute('aria-label', `完成・採点する（${n}/27マス）`);
  b.classList.toggle('ready', n === 27);
}

function renderTabs() {
  $('#tabs').innerHTML = OSECHI_TIERS.map((t) => {
    const n = count(S.box.slice((t.no - 1) * 9, t.no * 9));
    return `<button type="button" class="tab" data-tier="${t.no}" data-key="tab${t.no}" aria-pressed="${S.tier === t.no}">
      <span class="tab-top"><b>${ruby(t.name, t.reading)}</b><i class="${n === 9 ? 'full' : ''}">${n}/9</i></span>
      <span class="tab-title">${R(t.title)}</span><small>${t.note}</small></button>`;
  }).join('');
}

function renderBox(justPut) {
  const base = (S.tier - 1) * 9;
  const cells = Array.from({ length: 9 }, (_, k) => {
    const i = base + k, id = S.box[i];
    const sel = S.sel && S.sel.cell === i;
    const wrong = id && S.mode === 'keiko' && !fits(id, S.tier);
    return `<button type="button" class="cell${id ? ' filled' : ''}${sel ? ' sel' : ''}${i === justPut ? ' pop' : ''}${S.sel && !id ? ' open' : ''}" data-cell="${i}" data-key="cell${i}"
      aria-label="${OSECHI_TIERS[S.tier - 1].name} ${k + 1}マス目 ${id ? byId[id].name : '空き'}">
      ${id ? `${art(id)}<span class="cap">${byId[id].html}</span>${wrong ? '<em>段ちがい</em>' : ''}` : '<span class="plus">＋</span>'}</button>`;
  }).join('');
  const marks = clashes(S.box).filter(([a]) => tierOf(a) === S.tier).map(([a, b]) => {
    const k = a % 9, x = k % 3, y = Math.floor(k / 3), side = b === a + 1;
    const left = side ? (x + 1) / 3 : (x + 0.9) / 3, top = side ? (y + 0.5) / 3 : (y + 1) / 3;
    return `<span class="clash" style="left:${left * 100}%;top:${top * 100}%" title="同じ色がとなり同士">色</span>`;
  }).join('');
  $('#box').innerHTML = `<div class="grid">${cells}${marks}</div>`;
}

function renderFilters() {
  const chips = [{ id: 'all', short: 'すべて' }, ...OSECHI_REGIONS];
  $('#regionChips').innerHTML = chips.map((r) => `<button type="button" class="chip" data-region="${r.id}" data-key="r-${r.id}" aria-pressed="${filter.region === r.id}">${r.short}</button>`).join('');
  $('#tierChip').setAttribute('aria-pressed', filter.tier);
  const m = $('#mieChip');
  m.innerHTML = `${R('{大見得|おおみえ}')} 3倍 <small>残${S.mieLeft}</small>`;
  m.setAttribute('aria-pressed', S.mie);
  m.disabled = !S.mie && S.mieLeft === 0;
  const ids = S.box.filter(Boolean);
  $('#colors').innerHTML = COLOR_KEYS.map((k) => {
    const n = ids.filter((id) => byId[id].color === k).length;
    return `<button type="button" class="color c-${k}${n >= 4 ? ' ok' : ''}" data-color="${k}" data-key="c-${k}" aria-pressed="${filter.color === k}" aria-label="${OSECHI_COLORS[k].name}の具材にしぼる。いま${n}品"><i></i>${OSECHI_COLORS[k].name}<b>${n}</b></button>`;
  }).join('');
}

function renderPalette() {
  const list = S.order.map((id) => byId[id]).filter((i) =>
    (filter.region === 'all' || i.region === filter.region) && (!filter.color || i.color === filter.color) &&
    (!(filter.tier && S.mode === 'keiko') || fits(i.id, S.tier)))
    .sort((a, b) => S.box.includes(a.id) - S.box.includes(b.id)); // 詰めた具材は最後へ
  $('#palette').innerHTML = list.map((i) => {
    const used = S.box.includes(i.id);
    return `<button type="button" class="tile${used ? ' used' : ''}${S.sel?.item === i.id ? ' sel' : ''}" data-item="${i.id}" data-key="i-${i.id}"
      aria-label="${i.name}（${i.reading}）${OSECHI_COLORS[i.color].name}・${region(i.region).name}${used ? '・詰めた' : ''}">
      <i class="dot c-${i.color}"></i>${i.region !== 'teiban' ? '<span class="local">ご当地</span>' : ''}${art(i.id)}<span class="nm">${i.html}</span></button>`;
  }).join('') || '<p class="none">この条件に合う具材はありません。<br>色や地域のしぼりこみを外してみてください。</p>';
}

function facts(i) {
  return `<p class="mean"><b>縁起</b><span>${R(i.meaning)}${i.mitate ? '<small class="mitate">縁起は道場の見立て</small>' : ''}</span></p>
    <p class="trivia"><b>マメ知識</b><span>${R(i.trivia)}</span></p>`;
}
const tierNames = (i) => [i.recommendedTier, ...(i.alsoOk || [])].sort().map((t) => OSECHI_TIERS[t - 1].name).join('・');

function renderInfo() {
  const el = $('#info'), i = byId[S.info], sel = S.sel;
  const cellId = sel && 'cell' in sel ? S.box[sel.cell] : null;
  if (!i || (sel && 'cell' in sel && !cellId)) {
    el.innerHTML = `<p class="guide">${sel ? 'このマスに入れる具材を選んでください。' : '具材を選んで、重箱のマスをタップ。<br>となり同士が同じ色にならないように詰めよう。'}</p>`;
    return;
  }
  const placed = S.box.includes(i.id), missed = S.misses.some((m) => m.id === i.id);
  const hint = S.mode === 'keiko' || placed || missed ? tierNames(i) : 'どの段かな？';
  el.innerHTML = `<div class="info-head"><h2>${i.html}</h2>
      <span class="tag c-${i.color}">${OSECHI_COLORS[i.color].name}</span><span class="tag">${i.area || region(i.region).name}</span><span class="tag tier">${hint}</span>
      ${cellId ? `<button type="button" class="remove" id="removeBtn">はずす</button>` : ''}</div>
    ${cellId ? '<p class="act">別のマスか具材を選ぶと、入れ替わります。</p>' : ''}${facts(i)}`;
  el.scrollTop = 0;
}

let toastTimer;
function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

/* ---------- クリック ---------- */
let eatClick = false;
document.addEventListener('click', (ev) => {
  if (eatClick) { eatClick = false; ev.preventDefault(); ev.stopPropagation(); }
}, true);

$('#tabs').addEventListener('click', (ev) => { const b = ev.target.closest('.tab'); if (b) setTier(+b.dataset.tier); });
$('#box').addEventListener('click', (ev) => { const b = ev.target.closest('.cell'); if (b) tapCell(+b.dataset.cell); });
$('#palette').addEventListener('click', (ev) => { const b = ev.target.closest('.tile'); if (b) tapItem(b.dataset.item); });
$('#info').addEventListener('click', (ev) => { if (ev.target.closest('#removeBtn')) removeAt(S.sel.cell); });
$('#regionChips').addEventListener('click', (ev) => {
  const b = ev.target.closest('.chip'); if (!b) return;
  filter.region = b.dataset.region; $('#palette').scrollTop = 0; sound.pick(); renderFilters(); renderPalette();
});
$('#colors').addEventListener('click', (ev) => {
  const b = ev.target.closest('.color'); if (!b) return;
  filter.color = filter.color === b.dataset.color ? null : b.dataset.color; $('#palette').scrollTop = 0; sound.pick(); renderFilters(); renderPalette();
});
$('#tierChip').addEventListener('click', () => { filter.tier = !filter.tier; $('#palette').scrollTop = 0; sound.pick(); renderFilters(); renderPalette(); });
$('#mieChip').addEventListener('click', () => {
  if (S.done) return;
  S.mie = !S.mie; S.mieLeft += S.mie ? -1 : 1;
  sound.pick(); renderFilters();
  if (S.mie) toast('次の一品は評判3倍。まちがえたら木札2枚！');
});
$('#status').addEventListener('click', (ev) => {
  if (!ev.target.closest('#clearBtn')) return;
  ask('重箱をからにしますか？', '詰めた具材はすべてパレットにもどります。', 'からにする', () => {
    S.box.fill(null); S.sel = null; S.info = null; keep(); sound.off(); render();
  });
});
$('#quitBtn').addEventListener('click', () => {
  if (S.mode === 'honban' && !S.done) return ask('本番をやめますか？', 'この勝負の記録は残りません。', 'やめる', home);
  home();
});
$('#scoreBtn').addEventListener('click', () => {
  if (S.done) return;
  const n = count(S.box);
  if (!n) return toast('まずは一品、詰めてみよう');
  if (n === 27) return finish();
  ask(`まだ${27 - n}マス空いています`, '空きマスの分だけ点が下がります。このまま採点しますか？', '採点する', () => finish());
});
$$('.mode').forEach((b) => b.addEventListener('click', () => {
  const mode = b.dataset.mode;
  if (mode === 'honban' && !store.seenHow) return how(() => start(mode));
  start(mode);
}));
$$('[data-open]').forEach((b) => b.addEventListener('click', () => { sound.pick(); (b.dataset.open === 'zukan' ? zukan : how)(); }));
document.addEventListener('keydown', (ev) => {
  if (!S || $('#dlg').open) return;
  if (ev.key === 'Escape' && S.sel) { S.sel = null; render(); }
  if ((ev.key === 'Delete' || ev.key === 'Backspace') && S.sel && 'cell' in S.sel) removeAt(S.sel.cell);
});

/* ---------- ドラッグ＆ドロップ（指のときは、具材を少し長押しすると持ち上がる） ---------- */
let press = null, drag = null, tabTimer = null;
document.addEventListener('pointerdown', (ev) => {
  eatClick = false;
  if (!S || S.done || ev.button || press || drag) return;
  const tile = ev.target.closest('.tile:not(.used)'), cell = ev.target.closest('.cell.filled');
  if (!tile && !cell) return;
  press = { id: tile ? tile.dataset.item : S.box[+cell.dataset.cell], from: cell ? +cell.dataset.cell : null, x: ev.clientX, y: ev.clientY, pid: ev.pointerId };
  if (tile && ev.pointerType !== 'mouse') { press.hold = true; press.timer = setTimeout(() => press && lift(press.x, press.y), 230); }
});
function lift(x, y) {
  clearTimeout(press.timer);
  drag = press; press = null;
  drag.el = document.createElement('div'); drag.el.className = 'ghost'; drag.el.innerHTML = art(drag.id);
  document.body.append(drag.el); document.body.classList.add('dragging');
  S.info = drag.id; renderInfo(); sound.pick(); moveGhost(x, y);
}
function moveGhost(x, y) {
  drag.el.style.transform = `translate(${x}px,${y}px)`;
  const under = document.elementFromPoint(x, y), cell = under?.closest('.cell');
  $$('.cell.over').forEach((c) => c !== cell && c.classList.remove('over'));
  cell?.classList.add('over');
  const t = under?.closest('.tab')?.dataset.tier;
  if (t !== drag.tab) { drag.tab = t; clearTimeout(tabTimer); if (t) tabTimer = setTimeout(() => drag && setTier(+t), 300); }
}
document.addEventListener('pointermove', (ev) => {
  if (drag && ev.pointerId === drag.pid) return moveGhost(ev.clientX, ev.clientY);
  if (!press || ev.pointerId !== press.pid) return;
  if (Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 7) {
    if (press.hold) { clearTimeout(press.timer); press = null; } else lift(ev.clientX, ev.clientY);
  }
});
function drop(ev, cancel) {
  if (press && ev.pointerId === press.pid) { clearTimeout(press.timer); press = null; }
  if (!drag || ev.pointerId !== drag.pid) return;
  const d = drag, under = cancel ? null : document.elementFromPoint(ev.clientX, ev.clientY);
  drag = null; clearTimeout(tabTimer); d.el.remove(); document.body.classList.remove('dragging');
  eatClick = !cancel; setTimeout(() => { eatClick = false; }, 60);
  if (!S || S.done) return;
  const cell = under?.closest('.cell');
  if (cell) place(d.id, +cell.dataset.cell, d.from);
  else if (d.from !== null && under?.closest('.right')) removeAt(d.from);
  else render();
}
document.addEventListener('pointerup', (ev) => drop(ev, false));
document.addEventListener('pointercancel', (ev) => drop(ev, true));
document.addEventListener('touchmove', (ev) => { if (drag) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.tile, .cell')) ev.preventDefault(); });

/* ---------- 除夜の鐘 ---------- */
setInterval(() => {
  if (!S || S.mode !== 'honban' || S.done || $('#dlg').open || document.hidden) return;
  S.bells--;
  if (S.bells <= 10 || S.bells % 27 === 0) sound.gong(S.bells <= 10 ? 0.45 : 0.3);
  if (S.bells === 27) toast('鐘はあと27回。仕上げを急ごう！');
  renderBar();
  if (S.bells <= 0) { S.bells = 0; toast('年が明けた！　ここまでで採点'); finish(); }
}, BELL_MS);

/* ---------- ダイアログ ---------- */
const dlg = $('#dlg');
let onClose = null;
function open(html, cls = '', closed = null) {
  onClose = closed;
  dlg.className = cls;
  $('#dlgIn').innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function close() { onClose = null; if (dlg.open) dlg.close(); }
dlg.addEventListener('cancel', (ev) => { ev.preventDefault(); const f = onClose; close(); f?.(); });
dlg.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) { const f = onClose; close(); f?.(); } });
const on = (sel, fn) => $(sel, dlg)?.addEventListener('click', fn);

function ask(title, text, yes, fn) {
  open(`<h2>${title}</h2><p>${text}</p><div class="dlg-btns"><button type="button" class="btn ghost-btn" data-close>もどる</button><button type="button" class="btn" id="yesBtn">${yes}</button></div>`, 'small');
  on('#yesBtn', () => { close(); fn(); });
}

function how(then) {
  store.seenHow = true; save();
  open(`<h2>あそびかた</h2>
    <ol class="how">
      <li><b>具材を選んで、マスへ。</b>重箱のマスをタップするか、つまんで運びます。同じ具材は一度だけ。</li>
      <li><b>合う段に入れる。</b>${OSECHI_TIERS.map((t) => `${t.name}は${t.note}`).join('、')}。</li>
      <li><b>色を散らす。</b>5色を4品以上ずつ。となり同士が同じ色だと「色」の印が出て減点です。</li>
      <li><b>ご当地を混ぜる。</b>5つの地方すべてから詰めると、日本縦断ボーナス。</li>
    </ol>
    <div class="how-honban"><h3>大晦日の本番</h3>
      <p>段のヒントは出ません。段をまちがえるたびに木札を1枚失い、3枚で${R('{破門|はもん}')}。鑑定書はもらえません。</p>
      <p>正解を続けるほど「評判」が大きく増え、ご当地具材は2倍。自信があれば「${R('{大見得|おおみえ}')}」で次の一品を3倍に。ただし、外すと木札を2枚失います。早く仕上げると残った鐘も評判に。</p></div>
    <div class="dlg-btns"><button type="button" class="btn" ${then ? 'id="goBtn"' : 'data-close'}>${then ? '本番をはじめる' : 'わかった'}</button></div>`);
  on('#goBtn', () => { close(); then(); });
}

/* ---------- 図鑑 ---------- */
function zukan(back) {
  const after = typeof back === 'function' ? back : null;
  let cur = 'all';
  const draw = () => {
    const list = ITEMS.filter((i) => (cur === 'all' ? true : cur === 'yet' ? !store.used.includes(i.id) : i.region === cur));
    $('#zList').innerHTML = list.map((i) => {
      const got = store.used.includes(i.id);
      return `<details class="z${got ? ' got' : ''}"><summary>${art(i.id)}<span class="z-name"><b>${i.html}</b><small>${i.area || region(i.region).name}</small></span><i>${got ? '詰めた' : 'まだ'}</i></summary>
        <div class="z-body"><p class="z-tags"><span class="tag c-${i.color}">${OSECHI_COLORS[i.color].name}</span><span class="tag tier">${tierNames(i)}</span><span class="tag">${OSECHI_LUCKS[i.luck].name}</span></p>${facts(i)}</div></details>`;
    }).join('') || '<p class="none">すべての具材を詰めました。お見事！</p>';
    $$('#zChips .chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.z === cur));
  };
  open(`<div class="z-head"><h2>おせち図鑑</h2><p>${store.used.length}/${ITEMS.length}品を詰めました</p><button type="button" class="btn ghost-btn" data-close>とじる</button></div>
    <div class="chips" id="zChips">${[{ id: 'all', short: 'すべて' }, { id: 'yet', short: 'まだの具材' }, ...OSECHI_REGIONS].map((r) => `<button type="button" class="chip" data-z="${r.id}">${r.short}</button>`).join('')}</div>
    <div class="z-list" id="zList"></div>`, 'wide', after);
  on('#zChips', (ev) => { const b = ev.target.closest('.chip'); if (b) { cur = b.dataset.z; sound.pick(); draw(); } });
  draw();
}

/* ---------- 破門 ---------- */
function expelled() {
  if (!S) return;
  open(`<div class="hamon"><p class="hamon-big">${R('{破門|はもん}')}</p>
    <p>木札をすべて失いました。評判${S.pts}は、${R('{水|みず}の{泡|あわ}')}…。</p>
    <h3>次はまちがえない、${S.misses.length}品</h3>
    <ul class="miss-list">${S.misses.map((m) => `<li>${art(m.id)}<span><b>${byId[m.id].html}</b><small>${OSECHI_TIERS[m.tier - 1].name}ではなく <em>${tierNames(byId[m.id])}</em></small></span></li>`).join('')}</ul>
    <div class="dlg-btns"><button type="button" class="btn ghost-btn" data-close>玄関へ</button><button type="button" class="btn" id="againBtn">もう一度いどむ</button></div></div>`, '', home);
  on('#againBtn', () => { close(); start('honban'); });
}

/* ---------- 鑑定書 ---------- */
function advice(j) {
  const out = [];
  if (j.wrong.length) out.push(`${j.wrong.slice(0, 3).map((w) => `${byId[w.id].html}は${tierNames(byId[w.id])}`).join('、')}に入れると、伝統度が上がります。`);
  if (j.n < 27) out.push(`空きマスがあと${27 - j.n}つ。埋めるほど、すべての点が伸びます。`);
  if (j.clash) out.push(`同じ色のとなり合わせが${j.clash}か所。入れ替えて離しましょう。`);
  const few = COLOR_KEYS.filter((k) => j.cols[k] < 4);
  if (few.length) out.push(`${few.map((k) => `${OSECHI_COLORS[k].name}があと${4 - j.cols[k]}品`).join('、')}あると、五色がそろいます。`);
  const no = LOCAL_REGIONS.filter((r) => !j.regions.includes(r));
  if (no.length) out.push(`${no.map((r) => r.name).join('、')}の具材を入れると、日本縦断に近づきます。`);
  else if (j.local.length < 10) out.push(`ご当地具材をあと${10 - j.local.length}品増やすと、ボーナスが満点に。`);
  return out.slice(0, 3);
}

function finish() {
  if (!S || S.done) return;
  S.done = true;
  const mode = S.mode, box = [...S.box], j = judge(box, S.misses.length), rk = rank(j);
  const bellPts = mode === 'honban' && j.n === 27 ? S.bells * 5 : 0;
  const fame = Math.round(S.pts * j.total / 100) + bellPts;
  const val = mode === 'honban' ? fame : j.total;
  const isBest = val > store.best[mode];
  if (isBest) store.best[mode] = val;
  save();
  const ids = box.filter(Boolean);

  const lucks = Object.entries(OSECHI_LUCKS).map(([k, v]) => ({ ...v, n: ids.filter((id) => byId[id].luck === k).length })).sort((a, b) => b.n - a.n);
  const un = j.total >= 85 ? ['大吉', 'だいきち'] : j.total >= 65 ? ['中吉', 'ちゅうきち'] : j.total >= 40 ? ['小吉', 'しょうきち'] : ['末吉', 'すえきち'];
  const rows = [
    [R('段の正しさ（{伝統|でんとう}度）'), j.dento, 35, j.misses ? `段ちがい${j.misses}回で −${j.misses * 4}点` : ''],
    [R('{彩|いろど}りバランス'), j.irodori, 25, COLOR_KEYS.map((k) => `${OSECHI_COLORS[k].name}${j.cols[k]}`).join('　')],
    ['隙間なし（ギッシリ度）', j.gisshiri, 20, `${j.n}/27マス`],
    ['全国ご当地ボーナス', j.gotochi, 20, `${j.regions.length}地方・${j.local.length}品`],
  ];
  const mini = OSECHI_TIERS.map((t) => `<figure style="--d:${t.no}"><div class="mini">${box.slice((t.no - 1) * 9, t.no * 9).map((id) => `<span>${id ? art(id) : ''}</span>`).join('')}</div><figcaption>${t.name}</figcaption></figure>`).join('');
  const menu = OSECHI_TIERS.map((t) => {
    const list = box.slice((t.no - 1) * 9, t.no * 9).filter(Boolean);
    return list.length ? `<h4>${ruby(t.name, t.reading)}</h4><ul>${list.map((id) => `<li><b>${byId[id].html}</b><span>${R(byId[id].meaning)}</span></li>`).join('')}</ul>` : '';
  }).join('');
  const tips = advice(j);

  const show = () => {
    open(`<article class="cert">
      <header><p class="cert-year">${R('{令和|れいわ}九年・{特選|とくせん}')}</p><h2>${R('おせち{鑑定書|かんていしょ}')}</h2></header>
      <div class="cert-score"><p class="num"><b id="num">0</b><span>点</span></p>
        <div><p class="rank">${rk.html}</p><p>${rk.text}</p></div><span class="hanko" aria-hidden="true">道場<br>之印</span></div>
      ${mode === 'honban' ? `<p class="fame">評判 <b>${fame}</b>${bellPts ? `<small>残った鐘 +${bellPts} をふくむ</small>` : ''}${isBest ? '<em>自己最高</em>' : `<small>最高 ${store.best.honban}</small>`}</p>` : isBest ? '<p class="fame"><em>自己最高を更新</em></p>' : ''}
      <div class="minis">${mini}</div>
      ${j.regions.length === 5 ? `<p class="jyudan">${R('日本{縦断|じゅうだん}')}おせちボーナス！</p>` : ''}
      <div class="rows">${rows.map(([n, v, max, note]) => `<div class="row"><span>${n}</span><b>${v}<small>/${max}</small></b><i><u style="width:${(v / max) * 100}%"></u></i>${note ? `<small class="note">${note}</small>` : ''}</div>`).join('')}</div>
      ${tips.length ? `<section class="tips"><h3>師匠のひとこと</h3><ul>${tips.map((t) => `<li>${t}</li>`).join('')}</ul></section>` : ''}
      <section class="un"><h3>新年の運勢とご利益</h3><div class="un-in"><p class="un-big">${ruby(...un)}</p>
        <ul>${lucks.slice(0, 3).filter((l) => l.n).map((l) => `<li><b>${l.name}</b><span class="stars" aria-label="5つ中${Math.min(5, l.n)}">${'●'.repeat(Math.min(5, l.n))}<i>${'●'.repeat(5 - Math.min(5, l.n))}</i></span><span>${l.text}</span></li>`).join('')}</ul></div></section>
      <section class="menu"><h3>おしながき</h3>${menu}</section>
      <div class="dlg-btns cert-btns">
        ${mode === 'keiko' ? '<button type="button" class="btn" id="fixBtn">手直しする</button><button type="button" class="btn ghost-btn" id="newBtn">はじめから</button>' : '<button type="button" class="btn" id="newBtn">もう一度いどむ</button>'}
        <button type="button" class="btn ghost-btn" id="zBtn">図鑑</button><button type="button" class="btn ghost-btn" data-close>玄関へ</button></div>
    </article>`, 'wide paper', home);
    on('#fixBtn', () => { close(); S.done = false; S.sel = null; render(); });
    on('#newBtn', () => { close(); if (mode === 'keiko') { store.draft = null; save(); } start(mode); });
    on('#zBtn', () => { zukan(show); });
    const num = $('#num');
    if (reduced || show.seen) num.textContent = j.total;
    else {
      const t0 = performance.now();
      const tick = (t) => { const p = Math.min(1, (t - t0) / 1100); num.textContent = Math.round(j.total * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      setTimeout(() => { num.textContent = j.total; }, 1300);
    }
    show.seen = true;
  };
  sound.shalan();
  show();
}

/* ---------- はじまり ---------- */
$('#homeArt').innerHTML = `<div class="stack"><div class="box lid"><span>寿</span></div><div class="box"><div class="grid">${['ebi', 'kuromame', 'datemaki', 'kuwai', 'kikkakabu', 'iwaidai', 'kurikinton', 'umeninjin', 'kobumaki'].map((id) => `<span class="cell filled">${art(id)}</span>`).join('')}</div></div></div>`;
paintMute();
home();
