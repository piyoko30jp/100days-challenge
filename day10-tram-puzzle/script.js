'use strict';

/* =====================================================================
   盤面データ
   盤面は N×N。四隅の2×2は街区（進入不可）で、残りの十字形が線路。
   車両は [種類, 列, 行, 向き]。2マス車両は左上のマスを列・行に書く。
   signals は { 出口の向き: 何両発車したら青になるか }。
   この5ステージは、最後の1両まで発車できることをソルバーで検証済み。
   ===================================================================== */
const STAGES = [
  {
    name: '朝のゆったりダイヤ', n: 6, theme: 'morning', signals: {},
    intro: '電車をタップすると、矢印の向きへまっすぐ発車します。\n前に電車がいると進めず、お手つきに。道が空いている電車から順に送り出して、全車両を発車させましょう。',
    trains: [
      ['twotone', 3, 2, 'U'], ['kyoto', 2, 2, 'R'], ['retro', 5, 3, 'L'],
      ['twotone', 2, 3, 'U'], ['kyoto', 0, 3, 'L'],
    ],
  },
  {
    name: '連接車両が仲間入り', n: 6, theme: 'day', signals: {},
    intro: '2マスぶんの長い連接車両が登場します。\n交差点の真ん中をふさぎやすいので、どの電車が誰を待たせているのか、よく見てみましょう。',
    trains: [
      ['apex', 1, 2, 'L'], ['carp', 1, 3, 'R'], ['sanfre', 3, 2, 'L'], ['apex', 3, 3, 'U'],
      ['twotone', 2, 1, 'D'], ['retro', 2, 0, 'D'], ['kyoto', 5, 2, 'R'],
    ],
  },
  {
    name: '信号待ちの交差点', n: 7, theme: 'day', signals: { R: 2 },
    intro: '右の「宇品港 方面」の出口が赤信号で止まっています。\nほかの電車を2両発車させると青に変わり、通れるようになります。',
    trains: [
      ['carp', 1, 2, 'R'], ['apex', 4, 1, 'D'], ['sanfre', 2, 3, 'U'], ['apex', 3, 5, 'U'],
      ['kyoto', 3, 4, 'L'], ['sanfre', 4, 3, 'R'], ['twotone', 0, 3, 'R'], ['retro', 5, 4, 'L'],
      ['twotone', 4, 4, 'D'], ['kyoto', 4, 0, 'U'],
    ],
  },
  {
    name: '夕方のラッシュアワー', n: 7, theme: 'evening', signals: {},
    intro: '帰宅ラッシュで交差点がぎっしり詰まっています。\n最初に動ける電車はわずか2両。1両抜けると、次の道がひらきます。',
    trains: [
      ['carp', 2, 1, 'D'], ['twotone', 3, 3, 'U'], ['retro', 4, 6, 'D'], ['kyoto', 3, 4, 'R'],
      ['twotone', 3, 2, 'L'], ['kyoto', 4, 0, 'D'], ['apex', 5, 2, 'L'], ['sanfre', 3, 5, 'U'],
      ['retro', 2, 4, 'R'], ['sanfre', 0, 2, 'L'], ['apex', 4, 4, 'D'], ['carp', 4, 1, 'D'],
      ['sanfre', 4, 3, 'L'], ['twotone', 6, 3, 'L'], ['kyoto', 2, 3, 'D'], ['apex', 0, 4, 'R'],
    ],
  },
  {
    name: 'フラワーフェスティバル臨時ダイヤ', n: 8, theme: 'flower', signals: { L: 5, U: 11 },
    intro: '22両が集まる、いちばん大きな盤面です。\n「宮島口 方面」は5両、「広島駅 方面」は11両を発車させるまで赤信号。すべてさばいて、伝説の運転士を目指しましょう。',
    trains: [
      ['twotone', 3, 3, 'L'], ['kyoto', 5, 4, 'U'], ['retro', 4, 7, 'D'], ['apex', 4, 5, 'D'],
      ['carp', 2, 0, 'U'], ['sanfre', 2, 5, 'U'], ['apex', 5, 3, 'L'], ['carp', 1, 4, 'L'],
      ['retro', 3, 4, 'D'], ['kyoto', 4, 1, 'D'], ['sanfre', 6, 4, 'L'], ['apex', 0, 2, 'L'],
      ['twotone', 5, 7, 'U'], ['kyoto', 3, 5, 'R'], ['sanfre', 3, 1, 'D'], ['apex', 2, 2, 'U'],
      ['carp', 4, 2, 'D'], ['retro', 0, 5, 'R'], ['carp', 5, 5, 'R'], ['sanfre', 5, 2, 'L'],
      ['kyoto', 4, 4, 'L'], ['twotone', 4, 0, 'D'],
    ],
  },
];

const ENDLESS = STAGES.length;   // 5ステージの次は、終わりのないエンドレス運転

const TYPES = {
  twotone: { name: 'ツートン', note: '650・700形風', len: 1, top: '#F4EFE0', bottom: '#1B5E3C', roof: '#c3c6b6', glass: '#33443f' },
  kyoto: { name: '元京都市電風', note: '1900形風', len: 1, top: '#F4EFE0', bottom: '#6E8F3D', roof: '#93a06c', glass: '#3a4436', band: '#D9AE3C' },
  retro: { name: 'レトログリーン', note: '旧型車両風', len: 1, top: '#1E4D36', bottom: '#1E4D36', roof: '#39694f', glass: '#e9dfb4', band: '#D9AE3C' },
  apex: { name: 'グリーンムーバー APEX風', note: '5200形風', len: 2, modern: true, top: '#FFFFFF', bottom: '#00A859', roof: '#eef3f0', glass: '#1F2937' },
  carp: { name: 'カープ電車風', note: '真紅に白ストライプ', len: 2, modern: true, top: '#D61F26', bottom: '#D61F26', roof: '#bd1a20', glass: '#2a2326', stripes: ['#FFFFFF'] },
  sanfre: { name: 'サンフレッチェ\u200b電車風', note: '濃紫に白と藤色', len: 2, modern: true, top: '#542888', bottom: '#542888', roof: '#472175', glass: '#241a33', stripes: ['#FFFFFF', '#DDD6FE'] },
};

const DIRS = {
  U: { dx: 0, dy: -1, label: '上', dest: '↑ 広島駅 方面', place: '広島駅' },
  D: { dx: 0, dy: 1, label: '下', dest: '↓ 江波 方面', place: '江波' },
  L: { dx: -1, dy: 0, label: '左', dest: '← 宮島口 方面', place: '宮島口' },
  R: { dx: 1, dy: 0, label: '右', dest: '→ 宇品港 方面', place: '宇品港' },
};

const RANKS = ['運転士見習い', '単行運転士', '連接車運転士', '信号の達人', 'ラッシュの指揮者', '紙屋町レジェンド運転士'];

const MARGIN = 0.35;      // 盤面の外周（マス単位）
const ACCEL = 15;         // 発車の加速度（マス/秒²）
const SAVE_KEY = 'day10-hiroden-puzzle';   // 旧フォルダ名のまま。変えるとこれまでの記録が読めなくなる
const FONT = '"Hiragino Sans","BIZ UDPGothic","Yu Gothic UI",Meiryo,sans-serif';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');

/* ---------- 保存 ---------- */
const save = loadSave();

function loadSave() {
  const base = {
    sound: true, clears: {}, title: RANKS[0], mode: 'stage',
    endless: { seed: 1 + Math.floor(Math.random() * 1e9), no: 1, trams: 0, streak: 0, best: 0, pace: 0 },
    log: {},   // 日付ごとの [クリア数, 両数, お手つき, 時間ms]
  };
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d || typeof d !== 'object') return base;
    if (typeof d.sound === 'boolean') base.sound = d.sound;
    STAGES.forEach((_, i) => {
      const c = d.clears && d.clears[i + 1];
      if (c && Number.isFinite(c.time) && Number.isFinite(c.miss)) base.clears[i + 1] = { time: c.time, miss: c.miss };
    });
    base.title = RANKS[rankOf(base)];
    if (d.mode === 'endless') base.mode = 'endless';
    for (const k of Object.keys(base.endless)) {
      const v = d.endless && d.endless[k];
      if (Number.isSafeInteger(v) && v >= (k === 'seed' || k === 'no' ? 1 : 0)) base.endless[k] = v;
    }
    for (const [day, v] of Object.entries(d.log || {})) {
      if (/^\d{4}-\d\d-\d\d$/.test(day) && Array.isArray(v) && v.length === 4 && v.every((x) => Number.isFinite(x) && x >= 0)) base.log[day] = v;
    }
  } catch { /* 保存できない環境でも遊べるようにする */ }
  return base;
}
function store() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* 同上 */ }
}
function rankOf(s) {
  let r = 0;
  while (s.clears[r + 1]) r++;
  return r;
}
const unlocked = (i) => i === 0 || Boolean(save.clears[i]);

/* ---------- サウンド（Web Audio合成） ---------- */
const Sound = {
  ac: null,
  out: null,
  /** iPhoneの消音モードでも鳴るよう、音ONの間だけ「再生」扱いにする */
  session() {
    try { if (navigator.audioSession) navigator.audioSession.type = save.sound ? 'playback' : 'auto'; } catch { /* 非対応 */ }
  },
  wake() {
    if (!save.sound) return null;
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.session();
      this.ac = new AC();
      this.out = this.ac.createDynamicsCompressor();
      const vol = this.ac.createGain();
      vol.gain.value = 0.7;
      this.out.connect(vol).connect(this.ac.destination);
    }
    if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
    return this.ac;
  },
  /** スマホでは再開に時間がかかるため、動き出してから音を予約する */
  play(notes) {
    const ac = this.wake();
    if (!ac) return;
    if (ac.state === 'running') { notes(ac); return; }
    const asked = performance.now();
    ac.resume().then(() => {
      if (save.sound && performance.now() - asked < 1500) notes(ac);
    }).catch(() => {});
  },
  tone(freq, at, dur, peak, type = 'sine', attack = 0.004) {
    const ac = this.ac;
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  bell() {                      // チンチン♪
    this.play(() => {
      for (const at of [0, 0.19]) {
        [[1568, 0.22, 0.75], [3140, 0.1, 0.5], [4240, 0.07, 0.32], [6300, 0.035, 0.16]]
          .forEach(([f, v, d]) => this.tone(f, at, d, v));
      }
    });
  },
  horn() {                      // ファ〜ン
    this.play((ac) => {
      const t = ac.currentTime;
      const lp = ac.createBiquadFilter();
      const g = ac.createGain();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(500, t);
      lp.frequency.linearRampToValueAtTime(1300, t + 0.1);
      lp.frequency.linearRampToValueAtTime(600, t + 0.5);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.05);
      g.gain.setValueAtTime(0.2, t + 0.26);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
      lp.connect(g).connect(this.out);
      for (const f of [349, 440, 351.5]) {
        const o = ac.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, t);
        o.frequency.linearRampToValueAtTime(f * 0.97, t + 0.58);
        o.connect(lp);
        o.start(t);
        o.stop(t + 0.6);
      }
      this.tone(95, 0, 0.14, 0.4);   // ゴツン
    });
  },
  signal() {                    // ピピッ！
    this.play(() => {
      this.tone(2093, 0.3, 0.09, 0.14, 'square');
      this.tone(2093, 0.43, 0.15, 0.14, 'square');
    });
  },
  clear() {
    this.play(() => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.13, 0.7, 0.2, 'triangle'));
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f) => this.tone(f, 0.58, 1.9, 0.13, 'triangle', 0.02));
    });
  },
};

/* ---------- ゲーム状態 ---------- */
let game = null;
let u = 40;               // 1マスのpx
let backdrop = null;      // 背景の描き置き
let frame = 0;
let lastT = 0;

function cellsOf(t) {
  const horiz = t.dir === 'L' || t.dir === 'R';
  return Array.from({ length: t.len }, (_, i) => (horiz ? [t.x + i, t.y] : [t.x, t.y + i]));
}

/** 先頭の1マス先から盤面の端までのマス */
function pathOf(t, n) {
  const { dx, dy } = DIRS[t.dir];
  let x = t.x + (t.dir === 'R' ? t.len - 1 : 0) + dx;
  let y = t.y + (t.dir === 'D' ? t.len - 1 : 0) + dy;
  const out = [];
  while (x >= 0 && y >= 0 && x < n && y < n) { out.push([x, y]); x += dx; y += dy; }
  return out;
}

/** 発車を妨げているもの。なければ null */
function blockerOf(g, t) {
  for (const [x, y] of pathOf(t, g.n)) {
    const hit = g.trains.find((o) => o !== t && !o.gone && cellsOf(o).some(([a, b]) => a === x && b === y));
    if (hit) return { train: hit };
  }
  const s = g.signals[t.dir];
  return s && !s.open ? { signal: s } : null;
}

/* ---------- エンドレス運転の盤面づくり ----------
   「最後に出る電車」から逆順に置く。置く時点で前方が空いていれば、
   逆にたどって必ず全車両が発車できる。候補を多めに作り、よく絡み合ったものを選ぶ。
   便の番号と保存済みの種から決まるので、やり直しても再読み込みしても同じ盤面になる。 */
const ENDLESS_THEMES = [['morning', '朝のダイヤ'], ['day', '昼のダイヤ'], ['evening', '夕方のダイヤ'], ['flower', '花まつりダイヤ']];

/** 便が進むほど [盤面の大きさ, 単行の数, 連接の数, 信号の数] が増える。9便目以降は緩急をつけて繰り返す */
function endlessLevel(no) {
  const warm = [[6, 3, 3, 0], [6, 4, 4, 0], [7, 5, 5, 0], [7, 6, 5, 1], [7, 7, 6, 0], [7, 7, 6, 1], [8, 8, 8, 1], [7, 8, 7, 0]];
  const loop = [[8, 9, 9, 2], [7, 7, 8, 1], [8, 10, 10, 0], [6, 4, 5, 1], [8, 10, 10, 1], [7, 8, 7, 1], [8, 10, 11, 2], [7, 6, 5, 0]];
  return no <= warm.length ? warm[no - 1] : loop[(no - warm.length - 1) % loop.length];
}

function makeEndless(no) {
  const [n, singles, doubles, lights] = endlessLevel(no);
  const [theme, label] = ENDLESS_THEMES[(no - 1) % ENDLESS_THEMES.length];
  const rnd = seeded(((save.endless.seed * 31 + no * 7919) % 2147483646) + 1);
  for (let i = 0; i < 5; i++) rnd();

  const spots = [];
  for (const len of [1, 2]) {
    for (const dir of Object.keys(DIRS)) {
      const horiz = DIRS[dir].dx !== 0;
      for (let lane = 2; lane < n - 2; lane++) {
        for (let k = 0; k + len <= n; k++) {
          const t = { x: horiz ? k : lane, y: horiz ? lane : k, dir, len };
          t.cells = cellsOf(t).map(([x, y]) => y * n + x);
          t.path = pathOf(t, n).map(([x, y]) => y * n + x);
          spots.push(t);
        }
      }
    }
  }

  let best = null;
  for (let tries = 0; tries < 250; tries++) {
    const trains = layTrains(spots, n, singles, doubles, rnd);
    const score = trains ? tangle(trains) : -Infinity;
    if (trains && (!best || score > best.score)) best = { score, trains };
  }
  const picks = { 1: shuffledTypes(1, rnd), 2: shuffledTypes(2, rnd) };
  return {
    name: `第${no}便 ${label}`, n, theme,
    signals: chooseSignals(best.trains, lights, rnd),
    trains: best.trains.map((t, i) => [picks[t.len][i % picks[t.len].length], t.x, t.y, t.dir]),
  };
}

function shuffledTypes(len, rnd) {
  return Object.keys(TYPES).filter((k) => TYPES[k].len === len).map((k) => [rnd(), k]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
}

/** 逆順に置いていく。満員で置けなくなったら、そこまでの車両数で盤面とする */
function layTrains(spots, n, singles, doubles, rnd) {
  const taken = new Uint8Array(n * n);
  const passed = new Uint8Array(n * n);       // そのマスを通って出ていく電車の数
  const left = { 1: singles, 2: doubles };
  const out = [];
  while (left[1] + left[2] > 0) {
    const len = left[2] && (rnd() < 0.8 || !left[1]) ? 2 : 1;
    const can = [];
    let sum = 0;
    for (const t of spots) {
      if (t.len !== len || t.cells.some((c) => taken[c]) || t.path.some((c) => taken[c])) continue;
      const w = 0.15 + t.cells.reduce((a, c) => a + passed[c], 0);   // 他の電車の行く手をふさぐ場所を優先
      sum += w;
      can.push([t, sum]);
    }
    left[len]--;
    if (!can.length) continue;
    const pick = rnd() * sum;
    const t = can.find((c) => c[1] >= pick)[0];
    out.push(t);
    for (const c of t.cells) taken[c] = 1;
    for (const c of t.path) passed[c]++;
  }
  return out.length >= (singles + doubles) * 0.8 ? out : null;
}

/** 発車できるものを順に送り出す。closed の向きは出られない扱い。送り出した段ごとの数を返す */
function sweep(trains, closed = []) {
  let rest = trains.slice();
  const rounds = [];
  for (;;) {
    const taken = new Set(rest.flatMap((t) => t.cells));
    const go = rest.filter((t) => !closed.includes(t.dir) && !t.path.some((c) => taken.has(c)));
    if (!go.length) return rounds;
    rounds.push(go.length);
    rest = rest.filter((t) => !go.includes(t));
  }
}

/** 絡み合いの点数：最初に動ける車両が少なく、待ちの連鎖が長く、交差で待つほど高い */
function tangle(trains) {
  const at = new Map(trains.flatMap((t) => t.cells.map((c) => [c, t])));
  const rounds = sweep(trains);
  let cross = 0;
  for (const t of trains) {
    const hit = t.path.find((c) => at.has(c));
    if (hit !== undefined && (DIRS[at.get(hit).dir].dx === 0) !== (DIRS[t.dir].dx === 0)) cross++;
  }
  const dirs = Object.keys(DIRS).map((d) => trains.filter((t) => t.dir === d).length);
  return cross * 1.6 + rounds.length * 1.6 - Math.abs(rounds[0] - 2) * 2 - Math.max(...dirs) * 0.8 - (Math.min(...dirs) === 0 ? 4 : 0);
}

/** その向きの電車を除いても発車できる両数までしか待たせないので、信号で詰むことはない */
function chooseSignals(trains, count, rnd) {
  const signals = {};
  const dirs = Object.keys(DIRS)
    .filter((d) => trains.filter((t) => t.dir === d).length >= 2)
    .map((d) => [rnd(), d]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const closed = dirs.slice(0, count);
  let floor = 1;
  while (closed.length) {
    const most = sweep(trains, closed).reduce((a, b) => a + b, 0);
    const dir = closed.shift();
    if (most <= floor) continue;
    signals[dir] = Math.min(most, floor + 1 + Math.floor(rnd() * 5));
    floor = signals[dir] + 1;
  }
  return signals;
}

/** opening：'play' すぐ開始／'intro' 説明から／'menu' 盤面を背景にメニューから */
function startStage(index, opening, no = save.endless.no) {
  const endless = index === ENDLESS;
  const st = endless ? makeEndless(no) : STAGES[index];
  save.mode = endless ? 'endless' : 'stage';
  store();
  $('banner').hidden = true;
  game = {
    index, endless, no, look: endless ? no + 4 : index, n: st.n, theme: st.theme,
    trains: st.trains.map(([type, x, y, dir]) => ({ type, x, y, dir, len: TYPES[type].len, gone: false, done: false, shake: 0, flash: 0 })),
    signals: Object.fromEntries(Object.entries(st.signals).map(([d, need]) => [d, { dir: d, need, open: false, anim: 0, flash: 0 }])),
    departed: 0, miss: 0, elapsed: 0, runFrom: null, started: false, over: false, shown: false, bubble: null,
  };
  stopConfetti();
  $('stage-no').textContent = endless ? '∞' : index + 1;
  $('stage-name').textContent = st.name;
  $('stage-name').style.fontSize = st.name.length > 13 ? '15px' : '';
  layout();
  buildHits();
  buildGuide();
  updateStats();
  if (opening === 'menu') openStages(); else if (opening === 'intro') openIntro(); else begin();
}

function begin() {
  game.started = true;
  resumeClock();
}

function tap(t) {
  const g = game;
  if (!g.started || g.over || t.gone) return;
  const b = blockerOf(g, t);
  if (b) { bump(g, t, b); return; }

  t.wait = departDelay(g, t);   // 交差する電車が通り過ぎるのを待ってから動き出す
  t.gone = true;
  t.time = 0;
  t.goal = pathOf(t, g.n).length + t.len + MARGIN + 0.5;
  g.departed++;
  Sound.bell();
  const hadFocus = t.button.matches(':focus-visible');
  t.button.remove();
  if (hadFocus) $('hits').querySelector('button')?.focus();

  let msg = `${TYPES[t.type].name}が${DIRS[t.dir].place}方面へ発車。`;
  for (const s of Object.values(g.signals)) {
    if (!s.open && g.departed >= s.need) {
      s.open = true;
      Sound.signal();
      msg += `${DIRS[s.dir].place}方面が青信号になりました。`;
    }
  }
  const left = g.trains.length - g.departed;
  say(`${msg}残り${left}両`);
  if (left === 0) { pauseClock(); g.over = true; }
  updateStats();
  kick();
}

function bump(g, t, b) {
  g.miss++;
  if (g.endless) { save.endless.streak = 0; store(); }
  t.shake = 0.45;
  (b.train || b.signal).flash = 0.7;
  const { dx, dy } = DIRS[t.dir];
  g.bubble = {
    text: b.signal ? '赤信号！' : 'ゴツン！', life: 0.8,
    x: t.x + (dx ? (dx > 0 ? t.len : 0) : 0.5), y: t.y + (dy ? (dy > 0 ? t.len : 0) : 0.5),
  };
  Sound.horn();
  if (navigator.vibrate) navigator.vibrate(40);
  say(b.signal ? `${DIRS[t.dir].place}方面は赤信号です` : `前に${TYPES[b.train.type].name}がいて進めません`);
  updateStats();
  kick();
}

function departDelay(g, t) {
  const path = pathOf(t, g.n);
  let wait = 0;
  for (const o of g.trains) {
    if (!o.gone || o.done) continue;
    if (o.dir === t.dir) {          // 同じ線路の前の電車より先には動き出さない
      if (cellsOf(o).some(([x, y]) => path.some(([a, b]) => a === x && b === y))) wait = Math.max(wait, o.wait - o.time);
      continue;
    }
    const { dx, dy } = DIRS[o.dir];
    const tailX = o.x + (dx < 0 ? o.len - 1 : 0);
    const tailY = o.y + (dy < 0 ? o.len - 1 : 0);
    for (const [x, y] of [...cellsOf(o), ...pathOf(o, g.n)]) {
      const at = path.findIndex(([a, b]) => a === x && b === y);
      if (at < 0) continue;
      // o の最後尾が交点を抜ける時刻と、t の先頭が交点に着く時刻を比べる
      const clear = Math.sqrt((2 * (Math.abs(x - tailX) + Math.abs(y - tailY) + 1)) / ACCEL) + o.wait - o.time;
      wait = Math.max(wait, clear - Math.sqrt((2 * at) / ACCEL));
    }
  }
  return wait;
}

/* ---------- 時計 ---------- */
const now = () => performance.now();
function elapsed() { return game.elapsed + (game.runFrom === null ? 0 : now() - game.runFrom); }
function pauseClock() { game.elapsed = elapsed(); game.runFrom = null; }
function resumeClock() {
  if (game.started && !game.over && game.runFrom === null && !document.hidden && !document.querySelector('dialog[open]')) {
    game.runFrom = now();
  }
}
function fmt(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
setInterval(() => { $('stat-time').textContent = fmt(elapsed()); }, 250);
document.addEventListener('visibilitychange', () => (document.hidden ? pauseClock() : resumeClock()));

/* ---------- アニメーション（動きがある間だけ回す） ---------- */
function kick() {
  if (!frame) { lastT = now(); frame = requestAnimationFrame(loop); }
}
function loop() {
  const t = now();
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  frame = 0;
  const g = game;
  let busy = false;
  for (const c of g.trains) {
    if (c.gone && !c.done) {
      c.time += dt;
      if (offsetOf(c) >= c.goal) c.done = true;
      busy = true;
    }
    if (c.shake > 0) { c.shake -= dt; busy = true; }
    if (c.flash > 0) { c.flash -= dt; busy = true; }
  }
  for (const s of Object.values(g.signals)) {
    if (s.open && s.anim < 1) { s.anim = Math.min(1, s.anim + dt / 0.7); busy = true; }
    if (s.flash > 0) { s.flash -= dt; busy = true; }
  }
  if (g.bubble) {
    g.bubble.life -= dt;
    if (g.bubble.life <= 0) g.bubble = null;
    busy = true;
  }
  draw();
  if (g.over && !g.shown && g.trains.every((c) => c.done)) {
    g.shown = true;
    finish();
  }
  if (busy) frame = requestAnimationFrame(loop);
}
function offsetOf(c) {
  const t = Math.max(0, c.time - c.wait);
  return 0.5 * ACCEL * t * t;
}

/* ---------- 盤面の描画 ---------- */
function layout() {
  const css = canvas.clientWidth;
  if (!css || !game) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const px = Math.round(css * dpr);
  canvas.width = canvas.height = px;
  u = px / (game.n + MARGIN * 2);
  backdrop = document.createElement('canvas');
  backdrop.width = backdrop.height = px;
  paintBackdrop(backdrop.getContext('2d'), game);
  draw();
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function box(g, color, x, y, w, h, r = 0) {
  g.fillStyle = color;
  if (r) { rr(g, x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h);
}
function disc(g, color, x, y, r) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
/** 毎回同じ並びになる擬似乱数 */
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function paintBackdrop(g, st) {
  const n = st.n;
  const size = g.canvas.width;
  const rnd = seeded(77 + st.look * 13);
  const out = MARGIN * u;
  const a = 2 * u;
  const b = (n - 2) * u;

  g.fillStyle = '#656a6e';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {                  // アスファルトの粒
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.07)';
    const s = u * (0.02 + rnd() * 0.04);
    g.fillRect(rnd() * size, rnd() * size, s, s);
  }

  g.save();
  g.translate(out, out);
  for (const vertical of [false, true]) {
    g.save();
    if (vertical) g.transform(0, 1, 1, 0, 0, 0);   // x と y を入れ替えて縦の線路を描く
    for (const [s, e] of [[-out, a], [b, n * u + out]]) {
      for (let lane = 2; lane < n - 2; lane++) {   // 敷石と枕木（交差点の外側だけ）
        const c = (lane + 0.5) * u;
        box(g, 'rgba(60,55,50,.3)', s, c - 0.36 * u, e - s, 0.72 * u);
        for (let x = s + 0.1 * u; x < e; x += 0.25 * u) box(g, 'rgba(112,94,76,.5)', x, c - 0.32 * u, 0.09 * u, 0.64 * u);
      }
      for (let lane = 3; lane < n - 2; lane++) {   // 車線境界の白い破線
        for (let x = s; x < e - 0.2 * u; x += 0.5 * u) box(g, 'rgba(255,255,255,.4)', x, lane * u - 0.015 * u, 0.26 * u, 0.03 * u);
      }
    }
    box(g, 'rgba(255,255,255,.7)', a - 0.06 * u, a, 0.06 * u, b - a);   // 停止線
    box(g, 'rgba(255,255,255,.7)', b, a, 0.06 * u, b - a);
    g.restore();
  }

  for (const vertical of [false, true]) {          // レールと架線の影
    g.save();
    if (vertical) g.transform(0, 1, 1, 0, 0, 0);
    const len = n * u + out * 2;
    for (let lane = 2; lane < n - 2; lane++) {
      const c = (lane + 0.5) * u;
      for (const o of [-0.2, 0.2]) {
        box(g, 'rgba(0,0,0,.38)', -out, c + o * u - 0.005 * u, len, 0.07 * u);
        box(g, '#aeb5b8', -out, c + o * u - 0.03 * u, len, 0.045 * u);
        box(g, 'rgba(255,255,255,.55)', -out, c + o * u - 0.03 * u, len, 0.014 * u);
      }
      box(g, 'rgba(0,0,0,.2)', -out, c + 0.07 * u, len, 0.02 * u);
    }
    g.restore();
  }

  paintCorners(g, st, rnd);
  g.restore();

  const tint = {                                   // 時間帯の色
    morning: ['rgba(255,222,160,.14)', 'rgba(170,210,255,.08)'],
    evening: ['rgba(255,130,50,.3)', 'rgba(60,40,110,.26)'],
  }[st.theme];
  if (tint) {
    const gr = g.createLinearGradient(0, 0, size, size);
    gr.addColorStop(0, tint[0]);
    gr.addColorStop(1, tint[1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
  }
}

function paintCorners(g, st, rnd) {
  const out = MARGIN * u;
  const block = 2 * u + out;
  const far = (st.n - 2) * u;
  for (const [x, y] of [[-out, -out], [far, -out], [-out, far], [far, far]]) {
    box(g, 'rgba(0,0,0,.28)', x + 0.03 * u, y + 0.07 * u, block, block, 0.2 * u);
    box(g, '#d8d3c6', x, y, block, block, 0.2 * u);
    box(g, '#c5bfb0', x + 0.08 * u, y + 0.08 * u, block - 0.16 * u, block - 0.16 * u, 0.15 * u);
  }

  const sets = [                                   // [壁, 屋上, 幅]
    [['#e9e2d2', '#b9795a', 0.78], ['#c9d6dc', '#8798a3', 0.58]],
    [['#d8dde0', '#7f95a8', 0.62], ['#efe5cf', '#c19a62', 0.74]],
    [['#e6d5c6', '#a8685a', 0.6], ['#dfe3dc', '#83957f', 0.76]],
    [['#ccd9d6', '#6f918c', 0.8], ['#ebe3d6', '#a98f74', 0.56]],
  ];
  // [右側か, 下側か, 看板の向き, 看板が上端か, 同じ街区に立つ信号の向き]
  const plan = [[0, 0, 'L', false, 'U'], [1, 0, 'U', true, 'R'], [0, 1, 'D', false, 'L'], [1, 1, 'R', true, 'D']];
  plan.forEach(([right, low, dir, signTop, sig], i) => {
    const ox = right ? far : 0;
    const oy = low ? far : 0;
    let x = ox + 0.2 * u;
    for (const [wall, roof, w] of sets[(i + st.look) % 4]) {
      building(g, x, oy + 0.6 * u, w * u, 0.4 * u, 0.36 * u, wall, roof, st.theme === 'evening');
      x += (w + 0.14) * u;
    }
    if (!st.signals[sig]) {                        // 看板の反対側の帯は並木か花壇
      const stripY = oy + (signTop ? 1.72 : 0.28) * u;
      for (let k = 0; k < 4; k++) {
        const tx = ox + (0.28 + k * 0.48) * u;
        if (st.theme === 'flower') flowers(g, tx, stripY, rnd); else tree(g, tx, stripY, (0.16 + rnd() * 0.05) * u);
      }
    }
    sign(g, ox + 0.05 * u, oy + (signTop ? 0.04 : 1.48) * u, 1.9 * u, 0.48 * u, DIRS[dir].dest);
  });
}

function building(g, x, y, w, roofH, wallH, wall, roof, lit) {
  box(g, 'rgba(0,0,0,.25)', x + 0.07 * u, y + 0.1 * u, w, roofH + wallH, 0.03 * u);
  box(g, wall, x, y + roofH, w, wallH);
  box(g, roof, x, y, w, roofH, 0.03 * u);
  g.strokeStyle = 'rgba(255,255,255,.4)';
  g.lineWidth = 0.025 * u;
  g.strokeRect(x + 0.05 * u, y + 0.05 * u, w - 0.1 * u, roofH - 0.1 * u);
  box(g, 'rgba(255,255,255,.5)', x + w * 0.2, y + roofH * 0.35, w * 0.22, roofH * 0.3);
  const cols = Math.max(3, Math.round(w / (0.17 * u)));
  const step = w / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      box(g, lit ? '#ffdf8a' : '#6d8794', x + step * (c + 0.22), y + roofH + wallH * (0.16 + r * 0.42), step * 0.56, wallH * 0.24);
    }
  }
}
function tree(g, x, y, r) {
  disc(g, 'rgba(0,0,0,.22)', x + r * 0.3, y + r * 0.4, r);
  disc(g, '#4b7a49', x, y, r);
  disc(g, '#6b9a5d', x - r * 0.2, y - r * 0.25, r * 0.62);
}
function flowers(g, x, y, rnd) {
  box(g, '#8a6b4a', x - 0.2 * u, y - 0.15 * u, 0.4 * u, 0.32 * u, 0.06 * u);
  box(g, '#4b7a49', x - 0.17 * u, y - 0.13 * u, 0.34 * u, 0.24 * u, 0.05 * u);
  const colors = ['#ff7fa8', '#fff3b0', '#ffffff', '#f2545b', '#c79bf2'];
  for (let i = 0; i < 12; i++) {
    disc(g, colors[Math.floor(rnd() * colors.length)], x + (rnd() - 0.5) * 0.3 * u, y - 0.01 * u + (rnd() - 0.5) * 0.2 * u, 0.034 * u);
  }
}
function sign(g, x, y, w, h, text) {
  box(g, 'rgba(0,0,0,.3)', x + 0.03 * u, y + 0.05 * u, w, h, 0.07 * u);
  box(g, '#ffffff', x, y, w, h, 0.07 * u);
  box(g, '#1d4f91', x + 0.025 * u, y + 0.025 * u, w - 0.05 * u, h - 0.05 * u, 0.055 * u);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let fs = 0.33 * u;
  g.font = `700 ${fs}px ${FONT}`;
  fs *= Math.min(1, (w - 0.14 * u) / g.measureText(text).width);
  g.font = `700 ${fs}px ${FONT}`;
  g.fillText(text, x + w / 2, y + h * 0.53);
}

function draw() {
  const g = ctx;
  const st = game;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(backdrop, 0, 0);
  g.save();
  g.translate(MARGIN * u, MARGIN * u);

  const items = st.trains.filter((t) => !t.done).map((t) => {
    const { dx, dy } = DIRS[t.dir];
    let off = t.gone ? offsetOf(t) : 0;
    let side = 0;
    if (t.shake > 0 && !REDUCED.matches) {
      const p = 1 - t.shake / 0.45;
      off += Math.sin(Math.min(1, p * 2.2) * Math.PI) * 0.13;
      side = Math.sin(p * 34) * 0.035 * (1 - p);
    }
    return { t, x: (t.x + dx * off + dy * side) * u, y: (t.y + dy * off + dx * side) * u };
  }).sort((p, q) => p.y - q.y);

  for (const { t, x, y } of items) shadowAndBeam(g, t, x, y, st.theme === 'evening' ? 0.95 : 0.6);
  for (const s of Object.values(st.signals)) gate(g, s, st.n);
  for (const { t, x, y } of items) {
    g.save();
    g.translate(x, y);
    drawTram(g, t.type, t.dir, u);
    if (t.flash > 0) {
      const horiz = DIRS[t.dir].dx !== 0;
      g.strokeStyle = `rgba(255,214,107,${Math.min(1, t.flash * 2.5)})`;
      g.lineWidth = 0.07 * u;
      rr(g, 0.04 * u, 0.04 * u, (horiz ? t.len : 1) * u - 0.08 * u, (horiz ? 1 : t.len) * u - 0.08 * u, 0.16 * u);
      g.stroke();
    }
    g.restore();
  }
  for (const s of Object.values(st.signals)) signalBox(g, s, st);
  if (st.bubble) bubble(g, st.bubble, st.n);
  g.restore();
}

function shadowAndBeam(g, t, x, y, power) {
  const { dx, dy } = DIRS[t.dir];
  const w = (dx ? t.len : 1) * u;
  const h = (dy ? t.len : 1) * u;
  box(g, 'rgba(0,0,0,.34)', x + (dx ? 0.09 : 0.2) * u, y + 0.2 * u, w - (dx ? 0.08 : 0.28) * u, h - 0.22 * u, 0.14 * u);

  g.save();                                        // ヘッドライトの光
  g.translate(x + w / 2 + (dx * w) / 2, y + h / 2 + (dy * h) / 2);
  g.rotate(Math.atan2(dy, dx));
  const reach = 0.75 * u;
  const gr = g.createLinearGradient(-0.12 * u, 0, reach, 0);
  gr.addColorStop(0, `rgba(255,240,170,${power})`);
  gr.addColorStop(1, 'rgba(255,240,170,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-0.12 * u, -0.16 * u);
  g.lineTo(reach, -0.42 * u);
  g.lineTo(reach, 0.42 * u);
  g.lineTo(-0.12 * u, 0.16 * u);
  g.fill();
  g.restore();
}

/* ---------- 信号 ---------- */
function gate(g, s, n) {
  if (s.anim >= 1) return;
  const len = (n - 4) * u * (1 - s.anim);
  const th = 0.2 * u;
  g.save();
  g.globalAlpha = 1 - s.anim * 0.5;
  if (s.dir === 'L') g.translate(-0.22 * u, 2 * u);
  if (s.dir === 'R') g.translate((n + 0.02) * u, 2 * u);
  if (s.dir === 'U') g.transform(0, 1, 1, 0, 2 * u, -0.22 * u);
  if (s.dir === 'D') g.transform(0, 1, 1, 0, 2 * u, (n + 0.02) * u);
  box(g, 'rgba(0,0,0,.35)', 0.04 * u, 0.06 * u, th, len);
  g.beginPath();
  g.rect(0, 0, th, len);
  g.clip();
  box(g, '#fff', 0, 0, th, len);
  g.fillStyle = '#e0262d';
  for (let y = -0.2 * u; y < len; y += 0.36 * u) {
    g.beginPath();
    g.moveTo(0, y + 0.14 * u);
    g.lineTo(th, y);
    g.lineTo(th, y + 0.18 * u);
    g.lineTo(0, y + 0.32 * u);
    g.fill();
  }
  g.restore();
}

function signalBox(g, s, st) {
  const far = (st.n - 2) * u;
  const [x, y] = {
    U: [0.1 * u, 0.02 * u], R: [far + 0.1 * u, 1.5 * u], L: [0.1 * u, far + 0.02 * u], D: [far + 0.1 * u, far + 1.5 * u],
  }[s.dir];
  const w = 1.8 * u;
  const h = 0.48 * u;
  const cy = y + h / 2;
  g.save();
  if (s.flash > 0 && !REDUCED.matches) g.translate(Math.sin(s.flash * 40) * 0.04 * u, 0);
  box(g, 'rgba(0,0,0,.3)', x + 0.03 * u, y + 0.06 * u, w, h, h / 2);
  box(g, '#1b2420', x, y, w, h, h / 2);
  lamp(g, x + 0.24 * u, cy, 0.145 * u, '#4a1d1f', '#ff3b3f', 1 - Math.min(1, s.anim * 2));
  lamp(g, x + 0.56 * u, cy, 0.145 * u, '#173b36', '#2fe0b4', Math.max(0, s.anim * 2 - 1));
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${0.235 * u}px ${FONT}`;
  g.fillText(s.open ? '進行' : `あと${s.need - st.departed}両`, x + 1.23 * u, cy + 0.015 * u);
  g.restore();
}
function lamp(g, x, y, r, off, on, power) {
  disc(g, off, x, y, r);
  if (power <= 0) return;
  g.save();
  g.globalAlpha = power;
  g.shadowColor = on;
  g.shadowBlur = r * 1.6;
  disc(g, on, x, y, r);
  g.restore();
}

function bubble(g, b, n) {
  const p = Math.min(1, (0.8 - b.life) / 0.12);
  const fs = 0.36 * u * (REDUCED.matches ? 1 : 0.6 + 0.4 * p);
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, b.life * 4));
  g.font = `900 ${fs}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(b.text).width;
  const x = Math.min(n * u - w / 2, Math.max(w / 2, b.x * u));
  const y = Math.max(0.2 * u, b.y * u - 0.25 * u);
  g.lineJoin = 'round';
  g.lineWidth = fs * 0.34;
  g.strokeStyle = '#1b2420';
  g.strokeText(b.text, x, y);
  g.fillStyle = '#ffd66b';
  g.fillText(b.text, x, y);
  g.restore();
}

/* ---------- 車両の描画 ----------
   斜め上から見た箱庭視点。横向きは屋根＋側面、縦向きは屋根＋手前の妻面で描く。 */
function drawTram(g, type, dir, s) {
  const t = TYPES[type];
  if (dir === 'L' || dir === 'R') {
    g.save();
    if (dir === 'L') { g.translate(t.len * s, 0); g.scale(-1, 1); }
    tramSide(g, t, s);
    g.restore();
  } else {
    tramEnd(g, t, s, dir === 'D');
  }
  const [ax, ay] = { R: [t.len - 0.3, 0.3], L: [0.3, 0.3], U: [0.5, 0.34], D: [0.5, t.len - 0.64] }[dir];
  arrow(g, ax * s, ay * s, 0.185 * s, dir);
}

/** 方向インジケーター */
function arrow(g, x, y, r, dir) {
  g.save();
  g.translate(x, y);
  disc(g, '#1b2420', 0, 0, r);
  disc(g, '#ffd66b', 0, 0, r * 0.86);
  g.rotate(Math.atan2(DIRS[dir].dy, DIRS[dir].dx));
  g.fillStyle = '#1b2420';
  g.beginPath();
  g.moveTo(r * 0.64, 0);
  g.lineTo(-0.02 * r, -r * 0.58);
  g.lineTo(-0.02 * r, -r * 0.2);
  g.lineTo(-r * 0.56, -r * 0.2);
  g.lineTo(-r * 0.56, r * 0.2);
  g.lineTo(-0.02 * r, r * 0.2);
  g.lineTo(-0.02 * r, r * 0.58);
  g.fill();
  g.restore();
}

function headlight(g, x, y, r) {
  g.save();
  g.shadowColor = '#fff1a8';
  g.shadowBlur = r * 3;
  disc(g, '#fffbe0', x, y, r);
  g.restore();
}

/** 右向きの車両 */
function tramSide(g, t, s) {
  const W = t.len * s;
  const x0 = 0.06 * s;
  const x1 = W - 0.06 * s;
  const top = 0.13 * s;
  const eave = 0.33 * s;
  const base = 0.83 * s;
  const h = base - eave;
  const at = (k) => eave + h * k;

  for (const c of t.len === 1 ? [0.28, 0.72] : [0.35, 1, 1.65]) {   // 台車
    box(g, '#22282a', (c - 0.15) * s, base - 0.03 * s, 0.3 * s, 0.09 * s, 0.03 * s);
  }

  g.save();
  g.beginPath();
  if (t.modern) {                                  // 前後とも流線形
    const k = 0.2 * s;
    g.moveTo(x0 + k, top);
    g.lineTo(x1 - k, top);
    g.quadraticCurveTo(x1 - 0.03 * s, eave, x1, at(0.62));
    g.lineTo(x1, base - 0.04 * s);
    g.quadraticCurveTo(x1, base, x1 - 0.05 * s, base);
    g.lineTo(x0 + 0.05 * s, base);
    g.quadraticCurveTo(x0, base, x0, base - 0.04 * s);
    g.lineTo(x0, at(0.62));
    g.quadraticCurveTo(x0 + 0.03 * s, eave, x0 + k, top);
    g.closePath();
  } else {
    g.roundRect(x0, top, x1 - x0, base - top, [0.12 * s, 0.12 * s, 0.05 * s, 0.05 * s]);
  }
  g.clip();

  box(g, t.top, 0, top, W, base - top);
  box(g, t.roof, 0, top, W, eave - top);
  box(g, 'rgba(255,255,255,.28)', 0, top, W, 0.035 * s);
  box(g, 'rgba(0,0,0,.2)', 0, eave - 0.022 * s, W, 0.022 * s);

  if (t.modern) {
    const single = t.bottom === t.top;
    if (!single) {                                 // APEX風：裾と前後端が鮮やかな緑
      box(g, t.bottom, 0, at(0.76), W, h);
      for (const [a, b] of [[x1, -1], [x0, 1]]) {
        g.fillStyle = t.bottom;
        g.beginPath();
        g.moveTo(a, at(0.5));
        g.lineTo(a + b * 0.16 * s, at(0.6));
        g.lineTo(a + b * 0.34 * s, base);
        g.lineTo(a, base);
        g.fill();
      }
    }
    box(g, t.glass, 0, at(0.1), W, h * 0.46);
    for (let x = 0.2; x < t.len - 0.3; x += 0.25) box(g, 'rgba(150,185,205,.5)', x * s, at(0.17), 0.17 * s, h * 0.3);
    if (t.stripes) t.stripes.forEach((c, i) => box(g, c, 0, at(0.66 + i * 0.14), W, h * 0.095));
    for (const d of [0.68, 1.32]) {                // 扉
      box(g, single ? t.top : '#dfe7e3', (d - 0.1) * s, at(0.1), 0.2 * s, h * 0.84);
      box(g, t.glass, (d - 0.075) * s, at(0.16), 0.065 * s, h * 0.62);
      box(g, t.glass, (d + 0.01) * s, at(0.16), 0.065 * s, h * 0.62);
    }
    box(g, '#3a4144', W / 2 - 0.05 * s, top, 0.1 * s, base - top);   // 連接部の幌
    for (const k of [-0.025, 0.01]) box(g, '#6a7376', W / 2 + k * s, top, 0.015 * s, base - top);
    box(g, 'rgba(0,0,0,.22)', 0.5 * s, top + 0.05 * s, 0.34 * s, 0.09 * s, 0.02 * s);
  } else {
    const single = t.bottom === t.top;
    const wins = 5;
    const step = (x1 - x0) / wins;
    box(g, t.bottom, 0, at(0.5), W, h);
    for (let i = 0; i < wins; i++) {
      if (i === 1) {                               // 乗降扉
        box(g, 'rgba(0,0,0,.2)', x0 + step * (i + 0.1), at(0.1), step * 0.8, h * 0.86);
        box(g, t.glass, x0 + step * (i + 0.22), at(0.15), step * 0.56, h * 0.5);
      } else {
        box(g, t.glass, x0 + step * (i + 0.16), at(0.12), step * 0.68, h * 0.32, 0.015 * s);
      }
    }
    if (t.band) box(g, t.band, 0, at(0.51), W, h * (single ? 0.1 : 0.065));
    if (single) box(g, t.band, 0, at(0.86), W, h * 0.045);
    box(g, 'rgba(0,0,0,.22)', 0.2 * s, top + 0.06 * s, 0.22 * s, 0.07 * s, 0.02 * s);
  }
  g.restore();

  box(g, '#e0343a', x0 + 0.005 * s, at(0.72), 0.04 * s, 0.07 * s, 0.015 * s);
  headlight(g, x1 - 0.035 * s, at(0.74), 0.055 * s);
}

/** 縦向きの車両。front=true なら手前（下）が先頭 */
function tramEnd(g, t, s, front) {
  const x0 = 0.17 * s;
  const w = 0.66 * s;
  const top = 0.06 * s;
  const base = (t.len - 0.06) * s;
  const eave = base - 0.4 * s;
  const h = base - eave;
  const at = (k) => eave + h * k;

  if (!front) for (const k of [0.16, 0.84]) headlight(g, x0 + w * k, top + 0.02 * s, 0.05 * s);

  g.save();
  g.beginPath();
  g.roundRect(x0, top, w, base - top, [0.15 * s, 0.15 * s, 0.07 * s, 0.07 * s]);
  g.clip();

  // 屋根（両脇に車体色の縁）
  box(g, t.roof, x0, top, w, eave - top);
  const line = t.band || (t.stripes && t.stripes[0]);
  for (const [x, lx] of [[x0, x0 + 0.055 * s], [x0 + w - 0.055 * s, x0 + w - 0.075 * s]]) {
    box(g, t.bottom, x, top, 0.055 * s, eave - top);
    if (line) box(g, line, lx, top, 0.02 * s, eave - top);
  }
  if (t.len === 2) {
    const y = front ? 0.22 : 0.98;
    box(g, 'rgba(0,0,0,.2)', 0.36 * s, y * s, 0.28 * s, 0.34 * s, 0.03 * s);
    box(g, 'rgba(255,255,255,.22)', 0.39 * s, (y + 0.03) * s, 0.22 * s, 0.05 * s);
    box(g, '#3a4144', x0, 0.76 * s, w, 0.1 * s);
    for (const k of [0.785, 0.82]) box(g, '#6a7376', x0, k * s, w, 0.015 * s);
  }

  // 妻面
  box(g, t.top, x0, eave, w, h);
  box(g, 'rgba(0,0,0,.22)', x0, eave - 0.02 * s, w, 0.025 * s);
  if (t.modern) {
    if (t.bottom !== t.top) box(g, t.bottom, x0, at(0.64), w, h);
    box(g, t.glass, x0 + 0.04 * s, at(0.1), w - 0.08 * s, h * 0.5, 0.05 * s);
    box(g, 'rgba(150,185,205,.4)', x0 + 0.09 * s, at(0.16), w * 0.3, h * 0.3, 0.03 * s);
    if (t.stripes) t.stripes.forEach((c, i) => box(g, c, x0, at(0.67 + i * 0.1), w, h * 0.07));
  } else {
    box(g, t.bottom, x0, at(0.54), w, h);
    for (let i = 0; i < 3; i++) box(g, t.glass, x0 + w * (0.07 + i * 0.3), at(0.14), w * 0.25, h * 0.32, 0.015 * s);
    if (t.band) box(g, t.band, x0, at(0.54), w, h * (t.top === t.bottom ? 0.1 : 0.07));
  }
  g.restore();

  if (front) {
    for (const k of [0.17, 0.83]) headlight(g, x0 + w * k, at(0.8), 0.058 * s);
  } else {
    for (const k of [0.13, 0.87]) box(g, '#ff4a4f', x0 + w * k - 0.035 * s, at(0.8) - 0.025 * s, 0.07 * s, 0.05 * s, 0.015 * s);
  }
}

/* ---------- 画面まわり ---------- */
function buildHits() {
  const total = game.n + MARGIN * 2;
  const pct = (v) => `${(v / total) * 100}%`;
  $('hits').replaceChildren(...game.trains.map((t) => {
    const b = document.createElement('button');
    const horiz = DIRS[t.dir].dx !== 0;
    b.type = 'button';
    b.style.left = pct(t.x + MARGIN);
    b.style.top = pct(t.y + MARGIN);
    b.style.width = pct(horiz ? t.len : 1);
    b.style.height = pct(horiz ? 1 : t.len);
    b.setAttribute('aria-label', `${TYPES[t.type].name}、${t.y + 1}行${t.x + 1}列、${DIRS[t.dir].label}向き`);
    b.addEventListener('click', () => tap(t));
    t.button = b;
    return b;
  }));
}

function buildGuide() {
  const used = Object.keys(TYPES).filter((k) => game.trains.some((t) => t.type === k));
  $('guide-list').replaceChildren(...used.map((k) => {
    const t = TYPES[k];
    const scale = 3;
    const c = document.createElement('canvas');
    c.width = 56 * scale;
    c.height = 32 * scale;
    const g = c.getContext('2d');
    const s = (t.len === 2 ? 28 : 34) * scale;
    g.translate((c.width - t.len * s) / 2, (c.height - s) / 2);
    tramSide(g, t, s);
    const li = document.createElement('li');
    const text = document.createElement('span');
    const name = document.createElement('b');
    const note = document.createElement('small');
    name.textContent = t.name;
    note.textContent = t.note;
    text.append(name, note);
    li.append(c, text);
    return li;
  }));
}

function updateStats() {
  $('stat-left').textContent = game.trains.length - game.departed;
  $('stat-miss').textContent = game.miss;
  $('stat-time').textContent = fmt(elapsed());
}
function say(text) { $('live').textContent = text; }

function openIntro() {
  const st = STAGES[game.index];
  $('intro-no').textContent = game.endless ? `第${game.no}便から` : `ステージ ${game.index + 1}`;
  $('intro-title').textContent = game.endless ? 'エンドレス運転' : st.name;
  $('intro-text').textContent = game.endless
    ? `${Object.keys(save.clears).length ? '' : '電車をタップすると、矢印の向きへ発車します。道が空いている電車から順に送り出しましょう。\n'}毎回新しい盤面が、終わりなく続きます。全車両を発車させると、自動で次の便へ。\n進み具合は保存されるので、いつやめても続きから遊べます。お手つきなしの連続記録にも挑戦してみてください。`
    : st.intro;
  $('dlg-intro').returnValue = '';
  $('dlg-intro').showModal();
}

/** クリアした盤面を、きょうの記録に足す */
function addLog() {
  const d = new Date();
  const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-');
  const row = save.log[day] || [0, 0, 0, 0];
  save.log[day] = [row[0] + 1, row[1] + game.trains.length, row[2] + game.miss, row[3] + Math.round(game.elapsed)];
}

function openRecords() {
  const e = save.endless;
  const days = Object.entries(save.log).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const sum = days.reduce((a, [, v]) => a.map((x, i) => x + v[i]), [0, 0, 0, 0]);
  const cell = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const total = [
    ['クリアした盤面', `${sum[0]}面`], ['送り出した電車', `${sum[1]}両`],
    ['ノーミス最高', `${e.best}便連続`], ['いまのノーミス', `${e.streak}便連続`],
    ['エンドレス', `${e.no - 1}便 達成`], ['最速ペース', e.pace ? `1両 ${(e.pace / 1000).toFixed(1)}秒` : 'まだなし'],
  ];
  $('rec-total').replaceChildren(...total.map(([k, v]) => {
    const div = document.createElement('div');
    div.append(cell('dt', k), cell('dd', v));
    return div;
  }));
  $('rec-days').replaceChildren(...days.map(([day, v]) => {
    const tr = document.createElement('tr');
    const [y, m, d] = day.split('-').map(Number);
    tr.append(cell('th', `${y}/${m}/${d}`), cell('td', `${v[0]}面`), cell('td', `${v[1]}両`), cell('td', `${v[2]}回`), cell('td', fmt(v[3])));
    return tr;
  }));
  $('rec-table').hidden = !days.length;
  $('rec-empty').hidden = days.length > 0;
  $('dlg-records').showModal();
}

/** エンドレスはダイアログを挟まず、短い案内のあと次の便へ進む */
function finishEndless() {
  const e = save.endless;
  const pace = Math.max(1, Math.round(game.elapsed / game.trains.length));
  const fresh = [];
  if (game.no === e.no) {
    if (game.miss === 0 && e.streak + 1 > e.best && e.best > 0) fresh.push('ノーミス連続');
    if (e.pace && pace < e.pace) fresh.push('最速ペース');
    if (!e.pace || pace < e.pace) e.pace = pace;
    e.no++;
    e.trams += game.trains.length;
    if (game.miss === 0) e.streak++;
    e.best = Math.max(e.best, e.streak);
    store();
  }
  const round = game.no % 10 === 0;
  $('banner-title').textContent = round ? `${game.no}便 達成！` : `第${game.no}便 発車完了！`;
  $('banner-note').textContent = round ? `これまでに${e.trams}両を送り出しました`
    : fresh.length ? `自己記録更新：${fresh.join('・')}`
    : e.streak >= 2 ? `ノーミス ${e.streak}便連続` : `タイム ${fmt(game.elapsed)}`;
  $('banner').hidden = false;
  say(`${$('banner-title').textContent} ${$('banner-note').textContent}`);
  Sound.clear();
  startConfetti(round ? 200 : 60);
  const g = game;
  setTimeout(() => {
    if (game === g && !document.querySelector('dialog[open]')) startStage(ENDLESS, 'play');
  }, round ? 2600 : 1700);
}

function finish() {
  addLog();
  if (game.endless) { finishEndless(); return; }
  const no = game.index + 1;
  const last = no === STAGES.length;
  const time = Math.round(game.elapsed);
  const before = rankOf(save);
  const old = save.clears[no];
  save.clears[no] = { time: old ? Math.min(old.time, time) : time, miss: old ? Math.min(old.miss, game.miss) : game.miss };
  const after = rankOf(save);
  save.title = RANKS[after];
  store();

  $('clear-label').textContent = `ステージ ${no} クリア`;
  $('clear-title').textContent = last ? '紙屋町、定時運行を達成！' : '全車両、発車完了！';
  $('clear-time').textContent = fmt(time);
  $('clear-miss').textContent = `${game.miss}回`;
  $('clear-best').textContent = fmt(save.clears[no].time);
  const award = $('clear-award');
  award.className = last ? 'award legend' : 'award';
  if (last || after > before) {
    const b = document.createElement('b');
    b.textContent = RANKS[after];
    award.replaceChildren('称号', b);
  } else if (game.miss === 0) {
    award.textContent = 'お手つきなしの、みごとな運転でした。';
  } else {
    award.textContent = time < old.time ? 'ベストタイムを更新しました。' : 'おつかれさまでした。';
  }
  $('btn-next').textContent = last ? 'エンドレス運転へ' : '次のステージへ';
  Sound.clear();
  startConfetti(last ? 220 : 110);
  const g = game;
  setTimeout(() => {
    if (game === g && !document.querySelector('dialog[open]')) $('dlg-clear').showModal();
  }, 650);
}

function openStages() {
  pauseClock();
  const title = document.createElement('b');
  title.textContent = save.title;
  $('rank').replaceChildren('いまの称号：', title);
  $('stage-list').replaceChildren(...STAGES.map((st, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    const no = document.createElement('i');
    const name = document.createElement('b');
    const info = document.createElement('small');
    const c = save.clears[i + 1];
    b.type = 'button';
    b.disabled = !unlocked(i);
    if (i === game.index) b.setAttribute('aria-current', 'true');
    no.textContent = i + 1;
    name.textContent = st.name;
    if (c) info.append(`ベスト ${fmt(c.time)}`, document.createElement('br'), c.miss === 0 ? 'ノーミス達成' : `お手つき ${c.miss}回`);
    else info.textContent = unlocked(i) ? '未クリア' : `${i}をクリアで解放`;
    b.append(no, name, info);
    b.addEventListener('click', () => { menuOpen = false; $('dlg-stages').close(); startStage(i, 'intro'); });
    li.append(b);
    return li;
  }));
  const e = save.endless;
  $('endless-info').textContent = e.no > 1 ? `第${e.no}便から・累計${e.trams}両・ノーミス最高${e.best}便連続` : '新しい盤面が終わりなく続きます';
  if (game.endless) $('btn-endless').setAttribute('aria-current', 'true'); else $('btn-endless').removeAttribute('aria-current');
  const fresh = !Object.keys(save.clears).length && e.no === 1;
  $('btn-close').textContent = game.started ? '盤面に戻る' : fresh ? 'はじめる' : '続きから遊ぶ';
  menuOpen = true;
  $('dlg-stages').showModal();
}

/* ---------- 紙吹雪 ---------- */
const party = { el: $('confetti'), bits: [], raf: 0, last: 0 };
function stopConfetti() {
  cancelAnimationFrame(party.raf);
  party.bits = [];
  party.el.getContext('2d').clearRect(0, 0, party.el.width, party.el.height);
}
function startConfetti(count) {
  stopConfetti();
  if (REDUCED.matches) return;
  const w = (party.el.width = innerWidth);
  const h = (party.el.height = innerHeight);
  const colors = ['#1B5E3C', '#6E8F3D', '#00A859', '#D61F26', '#542888', '#DDD6FE', '#FFD66B', '#ff8fb3'];
  party.bits = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * w, y: -20 - Math.random() * h * 0.7, vx: (Math.random() - 0.5) * 60, vy: 170 + Math.random() * 170,
    s: 6 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, c: colors[i % colors.length], round: i % 3 === 0,
  }));
  party.last = now();
  const step = () => {
    const t = now();
    const dt = Math.min(0.05, (t - party.last) / 1000);
    party.last = t;
    const g = party.el.getContext('2d');
    g.clearRect(0, 0, w, h);
    party.bits = party.bits.filter((b) => b.y < h + 20);
    for (const b of party.bits) {
      b.x += (b.vx + Math.sin(b.r) * 30) * dt;
      b.y += b.vy * dt;
      b.r += b.vr * dt;
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.r);
      g.scale(1, Math.cos(b.r * 1.7));
      if (b.round) disc(g, b.c, 0, 0, b.s / 2); else box(g, b.c, -b.s / 2, -b.s / 3, b.s, b.s * 0.66);
      g.restore();
    }
    if (party.bits.length) party.raf = requestAnimationFrame(step);
  };
  step();
}

/* ---------- 操作 ---------- */
function showSound() {
  $('btn-sound').setAttribute('aria-pressed', String(save.sound));
  $('btn-sound').firstElementChild.textContent = save.sound ? '音 ON' : '音 OFF';
}
$('btn-sound').addEventListener('click', () => {
  save.sound = !save.sound;
  store();
  Sound.session();
  showSound();
  if (save.sound) Sound.bell(); else if (Sound.ac) Sound.ac.suspend().catch(() => {});
});
$('btn-retry').addEventListener('click', () => startStage(game.index, 'play', game.shown ? undefined : game.no));
$('btn-endless').addEventListener('click', () => { menuOpen = false; $('dlg-stages').close(); startStage(ENDLESS, 'intro'); });
$('btn-stages').addEventListener('click', openStages);
$('btn-records').addEventListener('click', openRecords);
$('btn-rec-close').addEventListener('click', () => $('dlg-records').close());
$('btn-close').addEventListener('click', () => { $('dlg-stages').close(); leaveMenu(); });
$('btn-help').addEventListener('click', () => $('dlg-help').showModal());
$('btn-help-close').addEventListener('click', () => $('dlg-help').close());

// close イベントは遅れて届くことがあるため、ボタンからは直接開始する（Escで閉じた場合は close 側で開始）
function leaveIntro() {
  if (game.started) return;
  Sound.bell();
  begin();
}
$('btn-start').addEventListener('click', () => { $('dlg-intro').close(); leaveIntro(); });
$('btn-intro-menu').addEventListener('click', () => { $('dlg-intro').close('menu'); openStages(); });
$('dlg-intro').addEventListener('close', () => {
  if (!$('dlg-intro').open && $('dlg-intro').returnValue !== 'menu') leaveIntro();
});

// 選ばずに閉じたときは元の画面へ戻す（ボタンからは直接、Escで閉じた場合は close 側で）
let menuOpen = false;
function leaveMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  if (!game.started) openIntro();
  else if (!game.shown) resumeClock();
  else if (game.endless) startStage(ENDLESS, 'play');
  else $('dlg-clear').showModal();
}
$('dlg-stages').addEventListener('close', () => { if (!$('dlg-stages').open) leaveMenu(); });
$('dlg-clear').addEventListener('cancel', (e) => e.preventDefault());
$('btn-next').addEventListener('click', () => {
  $('dlg-clear').close();
  startStage(game.index + 1, 'intro');
});
$('btn-again').addEventListener('click', () => { $('dlg-clear').close(); startStage(game.index, 'play'); });

// 画面に触れた時点で音声を使える状態にしておく（別アプリから戻ったときの復帰も兼ねる）
for (const type of ['touchend', 'click', 'keydown']) {
  document.addEventListener(type, () => { if (!Sound.ac || Sound.ac.state !== 'running') Sound.wake(); }, { capture: true, passive: true });
}

showSound();
// 続きの盤面を背景に、まずメニューを開く（全クリア後の続きはエンドレス運転）
startStage(save.mode === 'endless' ? ENDLESS : rankOf(save), 'menu');
new ResizeObserver(layout).observe($('board'));
