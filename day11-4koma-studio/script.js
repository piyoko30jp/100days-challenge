'use strict';

/* =========================================================
   4コマスタジオ  (100日チャレンジ Day 11)
   バニラJS + Canvas のみ。プレビューもPNG書き出しも同じ描画関数を使用。
   ========================================================= */

const STORE_KEY = 'day11-4koma-studio:v1';
const FONT = '"Noto Sans JP","Hiragino Kaku Gothic ProN","Yu Gothic UI","Yu Gothic","Meiryo",sans-serif';
const INK = '#17171c';
const SKIN = '#fff0e3';
const CH = '#5a3a4a';   // キャラの線色（やわらかいココア）
const TAU = Math.PI * 2;

/* ---------- マスターデータ ---------- */
const ROLES = [
  { id: 'normal',  label: 'ノーマル' },
  { id: 'office',  label: '会社員（ネクタイ）' },
  { id: 'boss',    label: '上司（眼鏡＋ヒゲ＋渋め髪）' },
  { id: 'clerk',   label: '店員（エプロン＋キャップ）' },
  { id: 'okan',    label: 'おかん（パーマ＋エプロン）' },
  { id: 'student', label: '学生（制服＋リボン）' },
];
const COLORS = [
  { name: 'ココア×さくら',     hair: '#7a5048', cloth: '#ffa6c9' },
  { name: 'くろ×ラベンダー',   hair: '#3a3340', cloth: '#b9a2f0' },
  { name: 'はちみつ×ミント',   hair: '#d9a441', cloth: '#8fe0c4' },
  { name: 'ミルクティー×そら', hair: '#b88f6e', cloth: '#8ecbff' },
  { name: 'ピンク髪×レモン',   hair: '#f08fb4', cloth: '#ffe27a' },
  { name: 'ネイビー×コーラル', hair: '#36456e', cloth: '#ff9e8f' },
];
const EMOTIONS = [
  { id: 'normal',   label: '通常',     icon: '😊' },
  { id: 'joy',      label: '喜び',     icon: '😆' },
  { id: 'surprise', label: '驚き',     icon: '😲' },
  { id: 'gaan',     label: 'ガーン',   icon: '😱' },
  { id: 'anger',    label: '怒り',     icon: '😠' },
  { id: 'doya',     label: 'ドヤ',     icon: '😏' },
  { id: 'zuko',     label: 'ズコーッ', icon: '🤪' },
];
const CAMERAS = [
  { id: 'far',   label: '引き', sub: '全身' },
  { id: 'bust',  label: 'バストアップ' },
  { id: 'close', label: 'ドアップ', sub: '顔' },
];
const CASTS = [
  { id: 'A',  label: 'Aだけ' },
  { id: 'AB', label: 'ふたり' },
  { id: 'B',  label: 'Bだけ' },
];
const SFX = ['ドン！', 'シーン…', 'ズコーッ', 'ピカーン！', 'えっ…', 'ガーン', 'ドヤッ', 'ワイワイ'];
const KI = ['1', '2', '3', '4'];

const ENUM = {
  role: ROLES.map(r => r.id),
  emotion: EMOTIONS.map(e => e.id),
  camera: CAMERAS.map(c => c.id),
  cast: CASTS.map(c => c.id),
};

/* ---------- サンプル台本 ---------- */
const P = (narr, lineA, lineB, cast, emotion, emotionB, camera, sfx) =>
  ({ narr, lineA, lineB, cast, emotion, emotionB, camera, sfx });

const SAMPLES = [
  {
    name: '完璧なプレゼン資料', title: '完璧なプレゼン資料', layout: 'v',
    chars: { A: { role: 'boss', color: 1 }, B: { role: 'office', color: 3 } },
    panels: [
      P('会議室', 'プレゼンは『視覚情報』と『第一印象』がすべてだ。言葉よりスライドのインパクトで勝負するんだ', 'はい、課長！さすがの説得力です！', 'AB', 'normal', 'joy', 'bust', ''),
      P('取引先へのプレゼン本番', 'では、まず弊社の新プロジェクトの核心を、この1枚目のスライドでご覧いただきましょう！', '（おっ、どんなカッコいいグラフが出るんだろう…！）', 'AB', 'doya', 'joy', 'bust', 'ピカーン！'),
      P('スクリーンには、愛猫のドアップ写真『今日の夕飯』', 'いかがですか、この圧倒的な…って、あれ？', '…課長。それ、プライベートの写真フォルダのファイルです…', 'AB', 'surprise', 'surprise', 'bust', 'えっ…'),
      P('なぜか取引先は大ウケ', 'こ、これは…！『社員の心のゆとり』を可視化したイメージ図です！', '強引すぎますよ課長！…なのに、先方の食いつきが異常にいいんですけど！？', 'AB', 'zuko', 'normal', 'far', 'ワイワイ'),
    ],
  },
  {
    name: 'カフェの注文', title: 'カフェの注文', layout: 'v',
    chars: { A: { role: 'office', color: 2 }, B: { role: 'clerk', color: 0 } },
    panels: [
      P('おしゃれなカフェにて', 'いつもの、で。', '…初めてのご来店ですよね？', 'AB', 'doya', 'surprise', 'bust', ''),
      P('', '（常連のフリ、一瞬でバレた）', '', 'A', 'gaan', '', 'close', 'シーン…'),
      P('', 'あ、あの…アレ！アレをください！', 'アレ…ですね？（なんだ…？）', 'AB', 'surprise', 'normal', 'bust', 'えっ…'),
      P('数分後', 'お冷やかい！', '大変お待たせしました、「アレ」です', 'AB', 'zuko', 'joy', 'far', 'ズコーッ'),
    ],
  },
  {
    name: 'ダイエットの決意', title: 'ダイエットの決意', layout: 'grid',
    chars: { A: { role: 'student', color: 0 }, B: { role: 'normal', color: 4 } },
    panels: [
      P('月曜日の朝', '今日からダイエット！夜は炭水化物ぬく！', 'えらい！がんばれ！', 'AB', 'joy', 'joy', 'bust', 'ピカーン！'),
      P('夜', 'サラダだけ…わたし、えらい…', '', 'A', 'normal', '', 'bust', ''),
      P('深夜2時', '…ラーメン食べたい', 'お湯ならあるよ', 'AB', 'gaan', 'normal', 'bust', 'シーン…'),
      P('10分後', 'カップ麺はお湯を飲んでるだけだから無罪！', '麺ごと食べてるよね？', 'AB', 'doya', 'zuko', 'far', 'ズコーッ'),
    ],
  },
  {
    name: 'ある日の買い物', title: 'ある日の買い物', layout: 'grid',
    chars: { A: { role: 'okan', color: 1 }, B: { role: 'clerk', color: 2 } },
    panels: [
      P('スーパーの特売日', '卵98円！おひとり様1パック限り…', '', 'A', 'joy', '', 'bust', ''),
      P('5分後', '上着を替えて再入場や！', '', 'A', 'doya', '', 'far', 'ドヤッ'),
      P('レジにて', 'えっ…', 'お客様、3回目ですよね？', 'AB', 'surprise', 'normal', 'bust', 'えっ…'),
      P('', 'ほな、また明日来るわ！', '明日は定休日です', 'AB', 'doya', 'normal', 'far', 'ガーン'),
    ],
  },
];

/* ---------- 状態 ---------- */
function blankPanel() {
  return { narr: '', lineA: '', lineB: '', cast: 'AB', emotion: 'normal', emotionB: '', camera: 'far', sfx: '' };
}
function blankState() {
  return {
    title: '', layout: 'v', labels: true, sound: true,
    brief: { type: 'solve', product: '', f1: '', f2: '', f3: '', target: '', worry: '', cta: '' },
    chars: { A: { role: 'office', color: 0 }, B: { role: 'boss', color: 3 } },
    panels: [blankPanel(), blankPanel(), blankPanel(), blankPanel()],
  };
}
function fromSample(s) {
  const st = blankState();
  st.title = s.title; st.layout = s.layout;
  st.chars = JSON.parse(JSON.stringify(s.chars));
  st.panels = s.panels.map(p => Object.assign(blankPanel(), p));
  return st;
}
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const pick = (v, list, d) => (list.includes(v) ? v : d);
function sanitize(o) {
  const st = blankState();
  if (!o || typeof o !== 'object') return st;
  st.title = str(o.title, 30);
  st.layout = o.layout === 'grid' ? 'grid' : 'v';
  st.labels = o.labels !== false;
  st.sound = o.sound !== false;
  const b = o.brief || {};
  st.brief = { type: b.type === 'after' ? 'after' : 'solve', product: str(b.product, 30), f1: str(b.f1, 30), f2: str(b.f2, 30),
    f3: str(b.f3, 30), target: str(b.target, 30), worry: str(b.worry, 40), cta: str(b.cta, 40) };
  ['A', 'B'].forEach(k => {
    const c = (o.chars && o.chars[k]) || {};
    st.chars[k].role = pick(c.role, ENUM.role, st.chars[k].role);
    const ci = Number(c.color);
    st.chars[k].color = Number.isInteger(ci) && ci >= 0 && ci < COLORS.length ? ci : st.chars[k].color;
  });
  if (Array.isArray(o.panels)) {
    st.panels = st.panels.map((d, i) => {
      const p = o.panels[i] || {};
      return {
        narr: str(p.narr, 40), lineA: str(p.lineA, 60), lineB: str(p.lineB, 60),
        cast: pick(p.cast, ENUM.cast, d.cast),
        emotion: pick(p.emotion, ENUM.emotion, d.emotion),
        emotionB: pick(p.emotionB, ['', ...ENUM.emotion], ''),
        camera: pick(p.camera, ENUM.camera, d.camera),
        sfx: str(p.sfx, 12),
      };
    });
  }
  return st;
}

let state;
try { state = sanitize(JSON.parse(localStorage.getItem(STORE_KEY))); } catch (e) { state = null; }
if (!state || !localStorage.getItem(STORE_KEY)) state = fromSample(SAMPLES[0]);

let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 容量超過・プライベートモード等は無視 */ }
  }, 200);
}

/* =========================================================
   描画ユーティリティ
   ========================================================= */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fillStroke(ctx, fill) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.stroke();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
function star4(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * .12, y - r * .12, x + r, y);
  ctx.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r);
  ctx.quadraticCurveTo(x - r * .12, y + r * .12, x - r, y);
  ctx.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function flower(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .5, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath(); ctx.arc(x, y, r * .38, 0, TAU); ctx.fill();
}
function sweat(ctx, x, y, s, lw) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * .95, y + s * .1, x + s * .7, y + s * .95, x, y + s * .95);
  ctx.bezierCurveTo(x - s * .7, y + s * .95, x - s * .95, y + s * .1, x, y - s);
  ctx.lineWidth = lw * .8; ctx.strokeStyle = INK;
  fillStroke(ctx, '#aee5ff');
}
function angerMark(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#e1302a'; ctx.lineWidth = s * .2; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.save(); ctx.rotate(k * Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(s * .22, s * .8);
    ctx.quadraticCurveTo(s * .22, s * .22, s * .8, s * .22);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function exclaim(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.lineWidth = 0.14; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-.34, -1); ctx.lineTo(.34, -1); ctx.lineTo(.14, .42); ctx.lineTo(-.14, .42); ctx.closePath();
  ctx.fillStyle = INK; ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, .8, .24, 0, TAU); ctx.stroke(); ctx.fill();
  ctx.restore();
}

/* ---------- レイアウト ---------- */
function layoutInfo(layout) {
  if (layout === 'grid') {
    const pad = 32, gap = 20, pw = 432, ph = 420, tH = 108, foot = 40;
    const W = pad * 2 + pw * 2 + gap;
    const H = pad + tH + gap + ph * 2 + gap + foot;
    const rects = [0, 1, 2, 3].map(i => ({
      x: pad + (i % 2) * (pw + gap), y: pad + tH + gap + Math.floor(i / 2) * (ph + gap), w: pw, h: ph,
    }));
    return { W, H, pad, tH, rects, fs: 20, foot, minFs: 13 };
  }
  const pad = 28, gap = 16, pw = 664, ph = 288, tH = 96, foot = 40;
  const W = pad * 2 + pw;
  const H = pad + tH + gap + ph * 4 + gap * 3 + foot;
  const rects = [0, 1, 2, 3].map(i => ({ x: pad, y: pad + tH + gap + i * (ph + gap), w: pw, h: ph }));
  return { W, H, pad, tH, rects, fs: 22, foot, minFs: 14 };
}

/* =========================================================
   背景（感情エフェクト）
   ========================================================= */
function gradBg(ctx, w, h, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(-w, -h, w * 3, h * 3);
}

function drawBackground(ctx, emo, w, h, seed) {
  const rnd = rng(seed * 7919 + 17);
  const diag = Math.hypot(w, h);
  const m = Math.min(w, h);
  switch (emo) {
    case 'joy': {
      gradBg(ctx, w, h, '#fff3f8', '#eee6ff');
      const cols = ['#ffb3d1', '#ffffff', '#d4c4ff', '#bff0e4'];
      for (let i = 0; i < 11; i++) flower(ctx, rnd() * w, rnd() * h, 9 + rnd() * 9, cols[i % cols.length]);
      for (let i = 0; i < 9; i++) star4(ctx, rnd() * w, rnd() * h, 8 + rnd() * 12, '#ffb84d');
      break;
    }
    case 'surprise': {
      ctx.fillStyle = '#fff'; ctx.fillRect(-w, -h, w * 3, h * 3);
      const cx = w / 2, cy = h * .5;
      ctx.fillStyle = INK;
      for (let i = 0; i < 100; i++) {
        const a = i / 100 * TAU + (rnd() - .5) * .04;
        const hw = .004 + rnd() * .02;
        const r0 = m * (.3 + rnd() * .16);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a - hw) * diag, cy + Math.sin(a - hw) * diag);
        ctx.lineTo(cx + Math.cos(a + hw) * diag, cy + Math.sin(a + hw) * diag);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'gaan': {
      gradBg(ctx, w, h, '#6a5fa0', '#2b2652');
      ctx.fillStyle = 'rgba(8,12,30,.55)';
      const n = 16;
      for (let i = 0; i < n; i++) {
        const x = (i + rnd() * .6) * w / n, bw = 6 + rnd() * 12, bh = h * (.28 + rnd() * .4);
        ctx.fillRect(x, 0, bw, bh);
      }
      break;
    }
    case 'anger': {
      ctx.fillStyle = '#fff1ea'; ctx.fillRect(-w, -h, w * 3, h * 3);
      const cx = w / 2, cy = h * .52;
      [[1, '#ffc9b6'], [.72, '#ff9a7c']].forEach(([k, col]) => {
        ctx.beginPath();
        const N = 28;
        for (let i = 0; i < N * 2; i++) {
          const a = i / (N * 2) * TAU + (k === 1 ? 0 : .06);
          const r = (i % 2 ? m * .46 : diag * .5 * (.85 + rnd() * .3)) * k;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      });
      break;
    }
    case 'doya': {
      ctx.fillStyle = '#fff0f7'; ctx.fillRect(-w, -h, w * 3, h * 3);
      const cx = w / 2, cy = h * .56;
      ctx.fillStyle = '#ffd3e8';
      for (let i = 0; i < 28; i += 2) {
        const a0 = i / 28 * TAU, a1 = (i + 1) / 28 * TAU;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * diag, cy + Math.sin(a0) * diag);
        ctx.lineTo(cx + Math.cos(a1) * diag, cy + Math.sin(a1) * diag);
        ctx.closePath(); ctx.fill();
      }
      for (let i = 0; i < 8; i++) star4(ctx, rnd() * w, rnd() * h, 8 + rnd() * 12, '#fff');
      break;
    }
    case 'zuko': {
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(-w, -h, w * 3, h * 3);
      for (let i = 0; i < 30; i++) {
        const len = w * (.25 + rnd() * .5), x = rnd() * (w * 1.2 - len) - w * .1, y = rnd() * h * 1.1 - h * .05;
        ctx.strokeStyle = `rgba(23,23,28,${.35 + rnd() * .4})`; ctx.lineWidth = 1 + rnd() * 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
      }
      break;
    }
    default: {
      gradBg(ctx, w, h, '#ffffff', '#ffeef6');
      ctx.fillStyle = 'rgba(185,164,255,.16)';
      ctx.fillRect(-w, h * .9, w * 3, h);
    }
  }
}

/* =========================================================
   キャラクター（2頭身の丸顔ミニキャラ）
   ローカル座標：頭の中心が原点・頭の半径 50
   ========================================================= */
const POSES = {   // 手の位置 [左手, 右手]
  normal:   [[-43, 92], [43, 92]],
  joy:      [[-50, 30], [50, 30]],
  surprise: [[-52, 66], [52, 66]],
  gaan:     [[-33, 102], [33, 102]],
  anger:    [[-38, 86], [38, 86]],
  doya:     [[-44, 90], [16, 72]],
  zuko:     [[-54, 38], [52, 100]],
};

function drawBody(ctx, role, col, emo, lw) {
  const pants = role === 'student' ? '#2b3150' : role === 'okan' ? '#7a5c4a' : '#3a3e4c';
  const sleeve = role === 'clerk' ? '#ffffff' : col.cloth;
  ctx.lineWidth = lw;
  // 足と靴
  [-1, 1].forEach(sx => {
    ctx.beginPath(); rr(ctx, sx * 11 - 9, 102, 18, 42, 6); fillStroke(ctx, pants);
    ctx.beginPath(); ctx.ellipse(sx * 14, 147, 15, 8, 0, 0, TAU); fillStroke(ctx, '#3b2f2f');
  });
  // 胴
  ctx.beginPath(); rr(ctx, -30, 36, 60, 78, 18); fillStroke(ctx, sleeve === '#ffffff' ? '#ffffff' : col.cloth);

  if (role === 'office' || role === 'boss') {
    const tie = role === 'boss' ? '#233a6e' : '#d8404f';
    ctx.beginPath(); ctx.moveTo(-11, 37); ctx.lineTo(11, 37); ctx.lineTo(0, 74); ctx.closePath(); fillStroke(ctx, '#fff');
    ctx.beginPath(); rr(ctx, -5, 42, 10, 9, 2); fillStroke(ctx, tie);
    ctx.beginPath(); ctx.moveTo(-4.5, 51); ctx.lineTo(4.5, 51); ctx.lineTo(7, 88); ctx.lineTo(0, 98); ctx.lineTo(-7, 88); ctx.closePath(); fillStroke(ctx, tie);
    ctx.beginPath(); ctx.moveTo(-11, 37); ctx.lineTo(-17, 70); ctx.moveTo(11, 37); ctx.lineTo(17, 70); ctx.stroke();
    if (role === 'boss') { ctx.beginPath(); rr(ctx, -23, 70, 10, 5, 1); fillStroke(ctx, '#fff'); }
  } else if (role === 'student') {
    ctx.beginPath(); ctx.moveTo(-13, 37); ctx.lineTo(13, 37); ctx.lineTo(0, 62); ctx.closePath(); fillStroke(ctx, '#fff');
    ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(-15, 43); ctx.lineTo(-15, 59); ctx.closePath(); fillStroke(ctx, '#e2384a');
    ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(15, 43); ctx.lineTo(15, 59); ctx.closePath(); fillStroke(ctx, '#e2384a');
    ctx.beginPath(); ctx.arc(0, 50, 4.5, 0, TAU); fillStroke(ctx, '#c42337');
    ctx.fillStyle = '#ffc2de';
    [78, 96].forEach(y => { ctx.beginPath(); ctx.arc(0, y, 3, 0, TAU); ctx.fill(); });
  } else if (role === 'clerk' || role === 'okan') {
    const apron = role === 'clerk' ? col.cloth : '#fff3df';
    ctx.beginPath(); ctx.moveTo(-24, 48); ctx.lineTo(24, 48); ctx.lineTo(30, 114); ctx.lineTo(-30, 114); ctx.closePath(); fillStroke(ctx, apron);
    ctx.beginPath(); ctx.moveTo(-24, 48); ctx.lineTo(-13, 37); ctx.moveTo(24, 48); ctx.lineTo(13, 37); ctx.stroke();
    if (role === 'clerk') {
      ctx.beginPath(); rr(ctx, -13, 82, 26, 18, 3); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#f08aa6';
      [[-14, 62], [8, 58], [-4, 80], [16, 84], [-18, 100], [2, 102], [20, 104], [-20, 78]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
      });
    }
  }
  // 腕
  const pose = POSES[emo] || POSES.normal;
  [-1, 1].forEach((sx, i) => {
    const [hx, hy] = pose[i];
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx * 27, 52); ctx.lineTo(hx, hy);
    ctx.strokeStyle = CH; ctx.lineWidth = 15 + lw * 2; ctx.stroke();
    ctx.strokeStyle = sleeve; ctx.lineWidth = 15; ctx.stroke();
    ctx.strokeStyle = CH; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(hx, hy, 8.5, 0, TAU); fillStroke(ctx, SKIN);
  });
}

function hairShort(ctx, color, high) {
  ctx.beginPath();
  ctx.arc(0, 0, 53, Math.PI, TAU);
  ctx.lineTo(49, -6);
  ctx.quadraticCurveTo(46, -24 - high, 27, -26 - high);
  ctx.quadraticCurveTo(24, -11 - high, 8, -18 - high);
  ctx.quadraticCurveTo(-2, -32 - high, -19, -24 - high);
  ctx.quadraticCurveTo(-28, -12 - high, -34, -22 - high);
  ctx.quadraticCurveTo(-44, -20 - high, -49, -6);
  ctx.closePath();
  fillStroke(ctx, color);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = ctx.lineWidth * 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 41, Math.PI * 1.18, Math.PI * 1.45); ctx.stroke(); ctx.restore();
}
function bow(ctx, x, y, c) {
  [-1, 1].forEach(sx => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx * 17, y - 11); ctx.lineTo(x + sx * 17, y + 11); ctx.closePath(); fillStroke(ctx, c); });
  ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); fillStroke(ctx, shade(c, -30));
}

function drawBackHair(ctx, role, col) {
  if (role === 'student') {
    [-1, 1].forEach(sx => {
      ctx.beginPath();
      ctx.moveTo(sx * 48, -14);
      ctx.quadraticCurveTo(sx * 70, 18, sx * 58, 46);
      ctx.quadraticCurveTo(sx * 48, 52, sx * 38, 38);
      ctx.lineTo(sx * 36, 0);
      ctx.closePath();
      fillStroke(ctx, col.hair);
    });
  } else if (role === 'okan') {
    const pts = [];
    for (let a = 172; a <= 368; a += 16) pts.push([Math.cos(a * Math.PI / 180) * 45, Math.sin(a * Math.PI / 180) * 43 + 4]);
    ctx.fillStyle = CH;
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 16 + ctx.lineWidth * .6, 0, TAU); ctx.fill(); });
    ctx.fillStyle = col.hair;
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill(); });
    ctx.strokeStyle = shade(col.hair, -45); ctx.lineWidth = 2;
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 8, .3, 4.2); ctx.stroke(); });
    ctx.strokeStyle = CH;
  }
}

function drawFace(ctx, emo, lw) {
  ctx.strokeStyle = CH; ctx.fillStyle = CH; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const blush = a => {
    ctx.fillStyle = `rgba(255,120,160,${a})`;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 31, 19, 10.5, 6.5, 0, 0, TAU); ctx.fill(); });
    ctx.fillStyle = CH;
  };
  const dotEye = (x, y, rx, ry) => {
    rx *= 1.3; ry *= 1.3;
    ctx.fillStyle = CH; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a5a8c'; ctx.beginPath(); ctx.ellipse(x, y + ry * .35, rx * .8, ry * .5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - rx * .32, y - ry * .38, rx * .42, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + rx * .38, y + ry * .42, rx * .2, 0, TAU); ctx.fill();
    ctx.fillStyle = CH;
  };
  const line = (...p) => {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  };
  const curve = (x0, y0, cx, cy, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); };
  ctx.lineWidth = lw;

  switch (emo) {
    case 'joy':
      blush(.6);
      ctx.lineWidth = lw * 1.25;
      curve(-28, 7, -19, -7, -10, 7); curve(10, 7, 19, -7, 28, 7);
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(0, 15, 15, 0, Math.PI); ctx.closePath(); fillStroke(ctx, '#7c1f2d');
      ctx.fillStyle = '#ff8c9b'; ctx.beginPath(); ctx.ellipse(0, 27, 8, 4.5, 0, 0, TAU); ctx.fill();
      break;
    case 'surprise':
      ctx.lineWidth = lw;
      curve(-31, -26, -21, -35, -10, -28); curve(10, -28, 21, -35, 31, -26);
      [-1, 1].forEach(s => {
        ctx.beginPath(); ctx.arc(s * 19, 2, 11.5, 0, TAU); fillStroke(ctx, '#fff');
        ctx.fillStyle = CH; ctx.beginPath(); ctx.arc(s * 19, 2, 3.4, 0, TAU); ctx.fill();
      });
      ctx.beginPath(); ctx.ellipse(0, 29, 6.5, 9, 0, 0, TAU); fillStroke(ctx, '#5c1a24');
      sweat(ctx, 41, -22, 7, lw);
      break;
    case 'gaan': {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, 49, 0, TAU); ctx.clip();
      ctx.fillStyle = 'rgba(105,150,235,.42)'; ctx.fillRect(-55, -55, 110, 110);
      ctx.strokeStyle = CH; ctx.lineWidth = lw * .9;
      for (let x = -38; x <= 38; x += 11) { ctx.beginPath(); ctx.moveTo(x, -55); ctx.lineTo(x, -22 + ((x * 7) % 13)); ctx.stroke(); }
      ctx.restore();
      ctx.lineWidth = lw;
      line(-31, -12, -12, -19); line(31, -12, 12, -19);
      [-1, 1].forEach(s => {
        ctx.beginPath(); ctx.ellipse(s * 19, 5, 8.5, 7.5, 0, 0, TAU); fillStroke(ctx, '#fff');
        ctx.fillStyle = CH; ctx.beginPath(); ctx.arc(s * 19, 8, 3, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 19 - 9, -1); ctx.lineTo(s * 19 + 9, -1); ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(-15, 32); ctx.quadraticCurveTo(-10, 24, -5, 31);
      ctx.quadraticCurveTo(0, 38, 5, 31); ctx.quadraticCurveTo(10, 24, 15, 32); ctx.stroke();
      sweat(ctx, -41, -14, 8, lw);
      break;
    }
    case 'anger':
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, 49, 0, TAU); ctx.clip();
      ctx.fillStyle = 'rgba(255,70,50,.28)'; ctx.fillRect(-55, -55, 110, 110);
      ctx.restore();
      ctx.lineWidth = lw * 1.9;
      line(-33, -22, -9, -9); line(33, -22, 9, -9);
      ctx.lineWidth = lw;
      dotEye(-19, 5, 5, 6.5); dotEye(19, 5, 5, 6.5);
      ctx.lineWidth = lw * 1.2;
      line(-26, -1, -11, 2); line(26, -1, 11, 2);
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(-15, 34); ctx.quadraticCurveTo(0, 18, 15, 34); ctx.closePath(); fillStroke(ctx, '#5c1a24');
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.rect(-8, 25.5, 16, 3.8); ctx.fill();
      angerMark(ctx, 28, -50, 17);
      break;
    case 'doya':
      blush(.55);
      ctx.lineWidth = lw;
      curve(-30, -14, -20, -18, -10, -14); curve(10, -22, 20, -29, 30, -21);
      [-1, 1].forEach(s => {
        ctx.fillStyle = CH; ctx.beginPath(); ctx.ellipse(s * 19, 4, 7, 6.5, 0, 0, Math.PI); ctx.fill();
        line(s * 27, 4, s * 11, 4);
      });
      ctx.lineWidth = lw * 1.1;
      curve(-12, 23, 2, 34, 15, 19);
      line(15, 19, 18, 16);
      break;
    case 'zuko':
      ctx.lineWidth = lw;
      curve(-31, -20, -21, -28, -11, -21); curve(11, -21, 21, -28, 31, -20);
      ctx.lineWidth = lw * 1.4;
      line(-29, -3, -12, 5, -29, 13); line(29, -3, 12, 5, 29, 13);
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.ellipse(0, 31, 13, 11, 0, 0, TAU); fillStroke(ctx, '#5c1a24');
      ctx.fillStyle = '#ff8c9b'; ctx.beginPath(); ctx.ellipse(0, 37, 8, 4.5, 0, 0, TAU); ctx.fill();
      sweat(ctx, -44, -20, 7, lw); sweat(ctx, 45, -6, 6, lw);
      break;
    default:   // normal
      blush(.6);
      dotEye(-19, 4, 5.3, 7); dotEye(19, 4, 5.3, 7);
      ctx.lineWidth = lw;
      curve(-28, -15, -19, -20, -11, -16); curve(11, -16, 19, -20, 28, -15);
      curve(-6, 25, 0, 31, 6, 25);
  }
}

function drawFrontHairAndProps(ctx, role, col, emo, lw) {
  ctx.strokeStyle = CH; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  const hairDark = shade(col.hair, -40);
  switch (role) {
    case 'normal':
      hairShort(ctx, col.hair, 0);
      bow(ctx, -34, -36, '#ff7fb2');
      break;
    case 'office':
      hairShort(ctx, col.hair, 0);
      break;
    case 'boss':
      hairShort(ctx, col.hair, 9);
      ctx.fillStyle = 'rgba(235,235,242,.85)';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 45, -8, 6, 11, s * -.3, 0, TAU); ctx.fill(); });
      // 眼鏡
      ctx.lineWidth = lw * .95;
      [-1, 1].forEach(s => {
        ctx.beginPath(); ctx.arc(s * 20, 4, 14, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill(); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.quadraticCurveTo(0, -1, 6, 3); ctx.stroke();
      // ヒゲ
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(0, 13); ctx.quadraticCurveTo(-10, 9, -22, 17); ctx.quadraticCurveTo(-12, 23, 0, 18);
      ctx.quadraticCurveTo(12, 23, 22, 17); ctx.quadraticCurveTo(10, 9, 0, 13); ctx.closePath();
      fillStroke(ctx, '#4a4a52');
      break;
    case 'clerk': {
      ctx.fillStyle = col.hair;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 47, -2, 8, 13, 0, 0, TAU); fillStroke(ctx, col.hair); });
      ctx.beginPath(); ctx.ellipse(0, -26, 53, 40, 0, Math.PI, TAU); ctx.closePath(); fillStroke(ctx, col.cloth);
      ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(0, -28); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -26, 58, 8.5, 0, 0, TAU); fillStroke(ctx, shade(col.cloth, -34));
      ctx.beginPath(); ctx.arc(0, -66, 4.5, 0, TAU); fillStroke(ctx, shade(col.cloth, -34));
      break;
    }
    case 'okan': {
      const pts = [-32, -16, 0, 16, 32].map(x => [x, -37 + Math.abs(x) * .18]);
      ctx.fillStyle = CH;
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 11 + lw * .5, 0, TAU); ctx.fill(); });
      ctx.fillStyle = col.hair;
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill(); });
      ctx.strokeStyle = shade(col.hair, -45); ctx.lineWidth = 1.8;
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 5, .4, 4.3); ctx.stroke(); });
      ctx.strokeStyle = CH;
      break;
    }
    case 'student':
      hairShort(ctx, col.hair, -2);
      bow(ctx, 34, -36, '#ff7fb2');
      break;
  }
}

function drawChar(ctx, cfg, emo, g, flip, rot) {
  const col = COLORS[cfg.color] || COLORS[0];
  const lw = 3.4 / Math.pow(g.s, .55);
  ctx.save();
  ctx.translate(g.cx, g.hy);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(g.s, g.s);
  if (rot) ctx.rotate(rot);
  ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = CH;

  drawBody(ctx, cfg.role, col, emo, lw);
  drawBackHair(ctx, cfg.role, col);
  // 耳
  ctx.lineWidth = lw; ctx.strokeStyle = CH;
  [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * 49, 6, 8, 0, TAU); fillStroke(ctx, SKIN); });
  // 頭
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); fillStroke(ctx, SKIN);
  drawFace(ctx, emo, lw);
  drawFrontHairAndProps(ctx, cfg.role, col, emo, lw);
  ctx.restore();
}

/* 構図 → 頭の位置・拡大率 */
function charGeom(side, cast, camera, w, h) {
  const two = cast === 'AB';
  const cx = two ? (side === 'A' ? .27 : .73) * w : (side === 'A' ? .38 : .62) * w;
  let s, hy;
  if (camera === 'close') { s = .0078 * h; hy = .64 * h; }
  else if (camera === 'bust') { s = .0052 * h; hy = .60 * h; }
  else { s = .0028 * h; hy = .96 * h - 150 * s; }
  s = Math.min(s, (two ? .0046 : .0058) * w);
  return { cx, hy, s, r: 50 * s, top: hy - 50 * s };
}

/* 前面エフェクト（！・…・キラキラ） */
function drawFrontEffects(ctx, emo, g, side, w, h) {
  const dir = side === 'A' ? -1 : 1;
  const ex = g.cx + dir * g.r * .95, ey = g.top + g.r * .35;
  if (emo === 'surprise') {
    const k = Math.max(14, g.r * .5);
    exclaim(ctx, ex, ey, k, dir * .25);
    exclaim(ctx, ex + dir * k * .9, ey + k * .55, k * .72, dir * .5);
  } else if (emo === 'gaan') {
    const k = Math.max(5, g.r * .11);
    ctx.fillStyle = '#dfe6ff';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(ex + i * k * 3.2 - k * 3.2, ey, k, 0, TAU); ctx.fill(); }
  } else if (emo === 'doya' || emo === 'joy') {
    const k = Math.max(9, g.r * .26);
    star4(ctx, ex, ey, k, '#ffb84d');
    star4(ctx, ex + dir * k * 1.6, ey + k * 1.5, k * .6, '#fff');
    star4(ctx, g.cx - dir * g.r * 1.0, g.top + g.r * .6, k * .55, '#ffb84d');
  }
}

/* =========================================================
   描き文字・吹き出し
   ========================================================= */
function drawSfx(ctx, text, x, y, size, rot, maxW) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  let fs = size;
  ctx.font = `900 ${fs}px ${FONT}`;
  const tw = ctx.measureText(text).width;
  if (tw > maxW) { fs = fs * maxW / tw; ctx.font = `900 ${fs}px ${FONT}`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = fs * .3;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#b9a4ff'; ctx.fillText(text, fs * .05, fs * .06);
  ctx.fillStyle = '#ffd6ea'; ctx.fillText(text, 0, 0);
  ctx.restore();
}

const NOHEAD = '、。，．！？!?…ー）」』・,.)';
function wrapText(ctx, text, maxW) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let cur = '';
    for (const ch of par) {
      if (cur && ctx.measureText(cur + ch).width > maxW && !NOHEAD.includes(ch)) { out.push(cur); cur = ch; }
      else cur += ch;
    }
    out.push(cur);
  });
  return out;
}

function layoutBubble(ctx, text, fs0, maxBubbleW, maxH) {
  let fs = fs0, b;
  for (; fs >= 12; fs--) {
    ctx.font = `800 ${fs}px ${FONT}`;
    const lines = wrapText(ctx, text, Math.max(fs * 3, (maxBubbleW - fs * 1.4) / 1.3));
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
    const lh = fs * 1.3, th = lines.length * lh, k = lines.length > 1 ? 1.32 : 1.18;
    b = { lines, fs, lh, rx: tw / 2 * k + fs * .7, ry: th / 2 * k + fs * .55 };
    if (b.ry * 2 <= maxH) break;
  }
  return b;
}

function drawBubble(ctx, b, cx, cy, tx, ty, lw) {
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.ellipse(cx, cy, b.rx, b.ry, 0, 0, TAU);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();

  // しっぽ
  if (ty < cy + b.ry + 10) ty = cy + b.ry + 12;
  const t = Math.atan2((ty - cy) / b.ry, (tx - cx) / b.rx);
  const pt = (a, k) => [cx + Math.cos(a) * b.rx * k, cy + Math.sin(a) * b.ry * k];
  const [x1, y1] = pt(t - .24, 1), [x2, y2] = pt(t + .24, 1);
  const [i1x, i1y] = pt(t - .24, .85), [i2x, i2y] = pt(t + .24, .85);
  const [bx, by] = pt(t, 1);
  let dx = tx - bx, dy = ty - by; const d = Math.hypot(dx, dy) || 1;
  const len = Math.min(d, Math.max(14, b.fs * 1.5));
  const px = bx + dx / d * len, py = by + dy / d * len;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(px, py); ctx.lineTo(x2, y2); ctx.lineTo(i2x, i2y); ctx.lineTo(i1x, i1y); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(px, py); ctx.lineTo(x2, y2); ctx.stroke();

  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${b.fs}px ${FONT}`;
  const top = cy - (b.lines.length * b.lh) / 2 + b.lh / 2;
  b.lines.forEach((l, i) => ctx.fillText(l, cx, top + i * b.lh));
}

/* =========================================================
   1コマの描画
   ========================================================= */
function drawPanel(ctx, st, i, r, L) {
  const p = st.panels[i];
  const { w, h } = r;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();

  const emoA = p.emotion, emoB = p.emotionB || p.emotion;
  const who = p.cast === 'AB' ? ['A', 'B'] : [p.cast];
  const geo = {};
  who.forEach(k => { geo[k] = charGeom(k, p.cast, p.camera, w, h); });

  // --- シーン（ズコーッは少し傾ける） ---
  ctx.save();
  if (p.emotion === 'zuko') {
    ctx.translate(w / 2, h / 2); ctx.rotate(-.075); ctx.scale(1.18, 1.18); ctx.translate(-w / 2, -h / 2);
  }
  drawBackground(ctx, p.emotion, w, h, i + 1);
  who.forEach(k => {
    const e = k === 'A' ? emoA : emoB;
    drawChar(ctx, st.chars[k], e, geo[k], k === 'B', e === 'zuko' ? -.32 : 0);
  });
  who.forEach(k => drawFrontEffects(ctx, k === 'A' ? emoA : emoB, geo[k], k, w, h));
  ctx.restore();

  // --- 描き文字 ---
  let sfx = p.sfx;
  if (!sfx && p.emotion === 'doya') sfx = 'ドヤッ';
  if (sfx) {
    const x = p.cast === 'AB' ? w * .5 : p.cast === 'A' ? w * .78 : w * .22;
    const y = p.cast === 'AB' ? h * .64 : h * .6;
    drawSfx(ctx, sfx, x, y, h * .17, p.cast === 'B' ? .12 : -.12, w * .42);
  }

  // --- ナレーション ---
  const fsN = L.fs - 5;
  const lab = st.labels;
  let y0 = 10;
  if (p.narr.trim()) {
    ctx.font = `700 ${fsN}px ${FONT}`;
    const ox = lab ? 40 : 10;
    const lines = wrapText(ctx, p.narr, w - ox - 20 - fsN);
    const nw = Math.max(...lines.map(l => ctx.measureText(l).width)) + fsN * 1.1;
    const lh = fsN * 1.3, nh = lines.length * lh + fsN * .6;
    ctx.beginPath(); ctx.rect(ox, 10, nw, nh);
    ctx.fillStyle = '#fffdf0'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    lines.forEach((l, k) => ctx.fillText(l, ox + fsN * .55, 10 + fsN * .3 + lh / 2 + k * lh));
    y0 = 10 + nh + 8;
  }

  // --- 吹き出し ---
  const two = p.cast === 'AB';
  const bl = {};
  who.forEach(k => {
    const text = (k === 'A' ? p.lineA : p.lineB).trim();
    if (!text) return;
    const g = geo[k];
    const room = p.camera === 'close' ? h * .5 : Math.max(h * .24, g.top + g.r * .4 - y0 - (two ? 18 : 4));
    bl[k] = layoutBubble(ctx, text, L.fs, two ? w * .48 : w * .7, Math.min(h * .5, room));
    if (bl[k].fs <= L.minFs) L.rep.small.add(i);
  });
  const pos = {};
  if (bl.A && bl.B) {
    const A = bl.A, B = bl.B;
    pos.A = { x: A.rx + 14, y: y0 + A.ry };
    pos.B = { x: w - B.rx - 14, y: y0 + B.ry + Math.min(22, h * .07) };
    if (A.rx + B.rx + 30 > w) pos.B.y = y0 + A.ry * 1.9 + B.ry * .35;
  } else {
    who.forEach(k => {
      if (!bl[k]) return;
      const b = bl[k];
      pos[k] = { x: Math.max(b.rx + 10, Math.min(w - b.rx - 10, geo[k].cx)), y: y0 + b.ry };
    });
  }
  ['A', 'B'].forEach(k => {
    if (!bl[k]) return;
    const q = pos[k];
    q.y = Math.min(q.y, h - bl[k].ry - 6);
    drawBubble(ctx, bl[k], q.x, q.y, geo[k].cx, geo[k].top + geo[k].r * .15, 3);
  });

  // --- 起承転結ラベル ---
  if (lab) {
    ctx.beginPath(); ctx.rect(0, 0, 32, 32); ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = '#ffc2de'; ctx.font = `900 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), 16, 17);
  }
  ctx.restore();

  // 枠線
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = 'miter';
  ctx.strokeRect(r.x, r.y, w, h);
}

/* =========================================================
   全体の合成（プレビュー・PNG書き出し共通）
   ========================================================= */
function renderComic(ctx, st, scale, rep) {
  const L = layoutInfo(st.layout);
  L.rep = rep || { small: new Set() };
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, L.W, L.H);
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(2, 2, L.W - 4, L.H - 4);

  // タイトル枠
  const tx = L.pad, ty = L.pad, tw = L.W - L.pad * 2, th = L.tH - 8;
  ctx.fillStyle = '#ffc2de'; ctx.fillRect(tx + 7, ty + 7, tw, th);
  ctx.fillStyle = '#fff'; ctx.fillRect(tx, ty, tw, th);
  ctx.fillStyle = '#b9a4ff'; ctx.fillRect(tx, ty, 18, th);
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(tx, ty, tw, th);
  ctx.beginPath(); ctx.moveTo(tx + 18, ty); ctx.lineTo(tx + 18, ty + th); ctx.stroke();
  const title = st.title.trim() || '無題の4コマ';
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tsize = st.layout === 'grid' ? 40 : 42;
  ctx.font = `900 ${tsize}px ${FONT}`;
  ctx.fillText(title, tx + 18 + (tw - 18) / 2, ty + th / 2 + 2, tw - 18 - 40);

  L.rects.forEach((r, i) => drawPanel(ctx, st, i, r, L));

  ctx.fillStyle = '#8a8d96'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText('4コマスタジオ ｜ 100日チャレンジ Day 11', L.W - L.pad, L.H - L.foot / 2 - 2);
  ctx.restore();
}

/* =========================================================
   UI
   ========================================================= */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const cv = $('#cv');
const cctx = cv.getContext('2d');

let rafId = 0;
let lastRep = { small: new Set() };
let lastChecks = [];
function redraw() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    const L = layoutInfo(state.layout);
    const sc = Math.min(2, Math.max(1.25, window.devicePixelRatio || 1));
    if (cv.width !== Math.round(L.W * sc) || cv.height !== Math.round(L.H * sc)) {
      cv.width = Math.round(L.W * sc); cv.height = Math.round(L.H * sc);
    }
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.clearRect(0, 0, cv.width, cv.height);
    const rep = { small: new Set() };
    renderComic(cctx, state, sc, rep);
    lastRep = rep;
    renderChecks();
  });
}

/* ---- path access ---- */
function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, path, v) {
  const ks = path.split('.'); const last = ks.pop();
  const t = ks.reduce((a, k) => a[k], o);
  t[last] = v;
}

/* ---- build ---- */
function chip(label, path, value, cls, sub) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip' + (cls ? ' ' + cls : '');
  b.dataset.set = path; b.dataset.v = value;
  b.textContent = label;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
  return b;
}
function field(labelText, inner, cls) {
  const d = document.createElement('div'); d.className = 'field' + (cls ? ' ' + cls : '');
  const l = document.createElement('span'); l.className = 'field-label'; l.textContent = labelText;
  d.appendChild(l); d.appendChild(inner); return d;
}
function textInput(path, ph, max) {
  const i = document.createElement('input');
  i.type = 'text'; i.dataset.bind = path; i.placeholder = ph; i.maxLength = max; i.autocomplete = 'off';
  return i;
}
function chipsBox(cls, items) {
  const d = document.createElement('div'); d.className = 'chips ' + (cls || '');
  items.forEach(c => d.appendChild(c)); return d;
}

function buildUI() {
  // サンプル
  const sb = $('#samples');
  SAMPLES.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip sample'; b.dataset.sample = i; b.textContent = '📝 ' + s.name;
    sb.appendChild(b);
  });

  // キャラクター
  const cg = $('#chars');
  ['A', 'B'].forEach(k => {
    const card = document.createElement('div'); card.className = 'char-card';
    card.innerHTML = `<h3><span class="badge">${k}</span>${k === 'A' ? '左のキャラ' : '右のキャラ'}</h3>`;
    const sel = document.createElement('select'); sel.dataset.bind = `chars.${k}.role`; sel.setAttribute('aria-label', `キャラ${k}の役柄`);
    ROLES.forEach(r => { const o = document.createElement('option'); o.value = r.id; o.textContent = r.label; sel.appendChild(o); });
    card.appendChild(field('役柄・小物', sel));
    const sw = document.createElement('div'); sw.className = 'swatches';
    COLORS.forEach((c, ci) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sw'; b.dataset.set = `chars.${k}.color`; b.dataset.v = ci;
      b.title = c.name; b.setAttribute('aria-label', `テーマカラー ${c.name}`);
      b.innerHTML = `<i style="background:${c.hair}"></i><i style="background:${c.cloth}"></i>`;
      sw.appendChild(b);
    });
    card.appendChild(field('テーマカラー（髪×服）', sw));
    cg.appendChild(card);
  });

  // 4コマ
  const pb = $('#panels');
  for (let i = 0; i < 4; i++) {
    const card = document.createElement('div'); card.className = 'card panel-card'; card.dataset.panel = i;
    card.innerHTML = `<h2 class="card-title"><span class="kitag">${KI[i]}</span>${i + 1}コマ目</h2>`;
    const pre = `panels.${i}.`;
    const iss = document.createElement('ul'); iss.className = 'issues'; card.appendChild(iss);
    card.appendChild(field('ナレーション（ト書き・任意）', textInput(pre + 'narr', '例：翌朝', 40)));
    const row = document.createElement('div'); row.className = 'row2';
    const fa = field('Aのセリフ', textInput(pre + 'lineA', 'Aのセリフ', 60), 'bubble-field'); fa.dataset.line = 'A';
    const fb = field('Bのセリフ', textInput(pre + 'lineB', 'Bのセリフ', 60), 'bubble-field'); fb.dataset.line = 'B';
    row.appendChild(fa); row.appendChild(fb); card.appendChild(row);
    card.appendChild(field('登場キャラ', chipsBox('seg', CASTS.map(c => chip(c.label, pre + 'cast', c.id)))));
    card.appendChild(field('カメラワーク（構図）', chipsBox('seg', CAMERAS.map(c => chip(c.label, pre + 'camera', c.id, '', c.sub)))));
    card.appendChild(field('感情（表情＋背景エフェクト）', chipsBox('emo', EMOTIONS.map(e => chip(e.icon + ' ' + e.label, pre + 'emotion', e.id)))));
    const es = document.createElement('select'); es.dataset.bind = pre + 'emotionB'; es.setAttribute('aria-label', 'Bの表情');
    [{ id: '', label: 'コマの感情と同じ' }, ...EMOTIONS].forEach(e => {
      const o = document.createElement('option'); o.value = e.id; o.textContent = e.id ? `${e.icon} ${e.label}` : e.label; es.appendChild(o);
    });
    const fe = field('Bだけ別の表情にする', es); fe.dataset.line = 'B';
    card.appendChild(fe);
    card.appendChild(field('描き文字（擬音スタンプ）', chipsBox('sfx', [chip('なし', pre + 'sfx', ''), ...SFX.map(s => chip(s, pre + 'sfx', s))])));
    pb.appendChild(card);
  }
}

function syncUI() {
  $$('[data-bind]').forEach(el => {
    const v = getPath(state, el.dataset.bind);
    if (el.type === 'checkbox') el.checked = !!v;
    else if (document.activeElement !== el) el.value = v;
  });
  $$('[data-set]').forEach(el => {
    el.classList.toggle('active', String(getPath(state, el.dataset.set)) === el.dataset.v);
  });
  $$('.panel-card').forEach(card => {
    const p = state.panels[card.dataset.panel];
    card.querySelectorAll('[data-line]').forEach(f => f.classList.toggle('off', !p.cast.includes(f.dataset.line)));
  });
  const sb = $('#soundBtn');
  sb.setAttribute('aria-pressed', String(state.sound)); sb.textContent = state.sound ? '🔊' : '🔇';
}

function changed() { syncUI(); redraw(); persist(); }


/* =========================================================
   商品プロモ台本ジェネレーター
   ========================================================= */
const clip = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
function genPromo(b) {
  const pr = b.product.trim();
  const fs = [b.f1, b.f2, b.f3].map(x => x.trim()).filter(Boolean);
  const worry = b.worry.trim() || '毎日バタバタで、手が回らない…';
  const cta = b.cta.trim() || `詳しくは「${pr}」をチェック！`;
  const tgt = b.target.trim();
  const p = (narr, lineA, lineB, cast, emotion, emotionB, camera, sfx) =>
    Object.assign(blankPanel(), { narr: clip(narr, 40), lineA: clip(lineA, 60), lineB: clip(lineB, 60), cast, emotion, emotionB, camera, sfx });
  let panels;
  if (b.type === 'after') {
    panels = [
      p('Before', worry, '', 'A', 'gaan', '', 'bust', 'ガーン'),
      p(tgt ? `${tgt}の友人から` : '友人のすすめで', `「${pr}」…本当に変わるの？`, `だまされたと思って、使ってみて！`, 'AB', 'normal', 'doya', 'far', ''),
      p('さっそく使ってみると…', fs[0] ? `${fs[0]}！？` : 'えっ、これは…！', '', 'A', 'surprise', '', 'bust', 'ピカーン！'),
      p('After', fs[1] ? `${fs[1]}で、毎日がラクに！` : '毎日がラクになった！', cta, 'AB', 'joy', 'doya', 'far', 'ワイワイ'),
    ];
  } else {
    const rest = fs.length >= 3 ? `${fs[1]}。しかも${fs[2]}！` : fs.length === 2 ? `${fs[1]}なんだよ` : '';
    panels = [
      p(tgt ? `${tgt}のお悩み` : 'こんなお悩み、ありませんか？', worry, '', 'A', 'gaan', '', 'bust', 'シーン…'),
      p('', `えっ、「${pr}」？`, `それなら「${pr}」がおすすめだよ`, 'AB', 'surprise', 'doya', 'bust', 'えっ…'),
      p(`${pr}のココがすごい`, fs[0] ? `${fs[0]}なんだ！` : '使ってみたい！', rest, 'AB', 'joy', 'doya', 'bust', 'ピカーン！'),
      p('', '悩みが一気に解決！', cta, 'AB', 'joy', 'joy', 'far', 'ワイワイ'),
    ];
  }
  return { title: clip(`${pr}でお悩み解決！`, 30), panels };
}

$('#genBtn').addEventListener('click', () => {
  if (!state.brief.product.trim()) {
    toast('まず「商品・サービス名」を入力してください');
    const i = document.querySelector('[data-bind="brief.product"]'); if (i) i.focus();
    return;
  }
  const prev = JSON.parse(JSON.stringify(state));
  const g = genPromo(state.brief);
  state.title = g.title; state.panels = g.panels;
  changed(); se('pon');
  toast('たたき台を作りました', '元に戻す', () => { state = sanitize(prev); changed(); });
});

/* =========================================================
   品質チェック（NGワード・体裁・入力漏れ）
   ========================================================= */
const NG_RULES = [
  { cat: '最上級表現', msg: '客観的な根拠（調査名・時期）がない最上級表現は、景品表示法上の問題になるおそれがあります。',
    words: ['最高', '最安', '最強', '最良', '最大級', '日本一', '世界一', '業界一', '業界no.1', 'no.1', 'ナンバーワン', 'ナンバー1', '№1', '唯一'] },
  { cat: '保証・断定', msg: '効果を保証・断定する表現は避け、「〜が期待できます」などの言い方にしましょう。',
    words: ['絶対', '必ず', '確実', '100%', '永久', '永遠に', '誰でも'] },
  { cat: '効能効果', msg: '医薬品・化粧品・健康食品などでは、効能効果の表現が薬機法で制限されています。',
    words: ['治る', '治す', '治癒', '効く', '効果抜群', '若返', '即効', '万能', '奇跡', '副作用なし', '痩せる', 'やせる', 'シミが消える'] },
  { cat: '他社比較', msg: '他社との比較は、比較の根拠を明示する必要があります。',
    words: ['他社より', '他社にはない', '他にはない', 'ライバル'] },
];
const normText = t => String(t).normalize('NFKC').toLowerCase().replace(/\s+/g, '');

function runChecks(st, rep) {
  const out = [];
  const add = (lv, panel, text) => out.push({ lv, panel, text });
  const texts = [{ where: -1, label: 'タイトル', t: st.title }, { where: -1, label: 'ヒアリング（行動を促す一言）', t: st.brief.cta }];
  st.panels.forEach((p, i) => {
    texts.push({ where: i, label: 'ナレーション', t: p.narr });
    if (p.cast.includes('A')) texts.push({ where: i, label: 'Aのセリフ', t: p.lineA });
    if (p.cast.includes('B')) texts.push({ where: i, label: 'Bのセリフ', t: p.lineB });
  });
  // NGワード
  const seen = new Set();
  texts.forEach(({ where, label, t }) => {
    const n = normText(t);
    if (!n) return;
    NG_RULES.forEach(r => r.words.forEach(w => {
      if (!n.includes(normText(w))) return;
      const key = where + w;
      if (seen.has(key)) return; seen.add(key);
      add('ng', where, `${label}に「${w}」（${r.cat}）。${r.msg}`);
    }));
  });
  // 体裁
  if (!st.title.trim()) add('warn', -1, 'タイトルが未入力です（「無題の4コマ」と表示されます）。');
  st.panels.forEach((p, i) => {
    const has = p.narr.trim() || (p.cast.includes('A') && p.lineA.trim()) || (p.cast.includes('B') && p.lineB.trim());
    if (!has) add('warn', i, 'セリフもナレーションも入っていません。');
    if (!p.cast.includes('A') && p.lineA.trim()) add('warn', i, 'Aは登場しないので、Aのセリフは表示されません。');
    if (!p.cast.includes('B') && p.lineB.trim()) add('warn', i, 'Bは登場しないので、Bのセリフは表示されません。');
    if (rep.small.has(i)) add('warn', i, 'セリフが長く、文字が小さくなっています。短くすると読みやすくなります。');
  });
  // ヒアリング内容の反映漏れ
  const pr = st.brief.product.trim(), cta = st.brief.cta.trim();
  const all = normText([st.title, ...st.panels.flatMap(p => [p.narr, p.lineA, p.lineB])].join('|'));
  if (pr && !all.includes(normText(pr))) add('warn', -1, `商品名「${pr}」が、台本のどこにも出てきません。`);
  if (cta) {
    const last = st.panels[3];
    if (!normText([last.narr, last.lineA, last.lineB].join('|')).includes(normText(cta))) add('warn', 3, '「行動を促す一言」が、最終コマに入っていません。');
  }
  return out;
}

function renderChecks() {
  lastChecks = runChecks(state, lastRep);
  const ng = lastChecks.filter(c => c.lv === 'ng').length;
  const pill = $('#checkPill');
  pill.className = 'pill ' + (ng ? 'bad' : lastChecks.length ? 'warn' : 'ok');
  pill.textContent = ng ? `⛔ 要確認 ${lastChecks.length}件` : lastChecks.length ? `⚠ 確認 ${lastChecks.length}件` : '✅ チェックOK';
  const ul = $('#checkList'); ul.textContent = '';
  const mk = (c, withPanel) => {
    const li = document.createElement('li'); li.className = c.lv;
    li.textContent = (withPanel && c.panel >= 0 ? `${c.panel + 1}コマ目：` : '') + c.text;
    return li;
  };
  if (!lastChecks.length) { const li = document.createElement('li'); li.className = 'okline'; li.textContent = '✅ 問題は見つかりませんでした。'; ul.appendChild(li); }
  lastChecks.forEach(c => ul.appendChild(mk(c, true)));
  $$('.panel-card').forEach(card => {
    const box = card.querySelector('.issues'); if (!box) return;
    box.textContent = '';
    lastChecks.filter(c => c.panel === Number(card.dataset.panel)).forEach(c => box.appendChild(mk(c, false)));
  });
}
$('#checkPill').addEventListener('click', () => {
  setTab('edit');
  $('#checkCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

/* ---- 入力イベント ---- */
document.addEventListener('input', e => {
  const el = e.target.closest('[data-bind]');
  if (!el) return;
  setPath(state, el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value);
  changed();
});
document.addEventListener('change', e => {
  const el = e.target.closest('select[data-bind]');
  if (el) { setPath(state, el.dataset.bind, el.value); changed(); }
});
document.addEventListener('click', e => {
  const s = e.target.closest('[data-set]');
  if (s) {
    let v = s.dataset.v;
    if (/\.color$/.test(s.dataset.set)) v = Number(v);
    setPath(state, s.dataset.set, v);
    if (/\.sfx$/.test(s.dataset.set) && v) se('pon');
    changed();
    return;
  }
  const sm = e.target.closest('[data-sample]');
  if (sm) loadSample(Number(sm.dataset.sample));
});

/* ---- サンプル読込（元に戻せる） ---- */
function loadSample(i) {
  const prev = JSON.parse(JSON.stringify(state));
  const keep = { sound: state.sound, labels: state.labels, brief: state.brief };
  state = fromSample(SAMPLES[i]);
  state.sound = keep.sound; state.labels = keep.labels; state.brief = keep.brief;
  changed();
  se('pon');
  toast(`「${SAMPLES[i].name}」を読み込みました`, '元に戻す', () => { state = sanitize(prev); changed(); });
  if (innerWidth <= 860) $('#paneEdit').scrollTop = 0;
}

$('#resetBtn').addEventListener('click', () => {
  if (!confirm('台本をぜんぶクリアします。よろしいですか？')) return;
  const prev = JSON.parse(JSON.stringify(state));
  const b = blankState(); b.sound = state.sound; b.layout = state.layout; b.chars = state.chars;
  state = b; changed();
  toast('台本をクリアしました', '元に戻す', () => { state = sanitize(prev); changed(); });
});

/* ---- タブ（スマホ） ---- */
function setTab(t) {
  $('#app').dataset.tab = t;
  if (t === 'preview') $('#panePreview').scrollTop = 0;
}
$$('.tab[data-tab]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

/* ---- トースト ---- */
let toastTimer = 0;
function toast(msg, actLabel, act) {
  const t = $('#toast');
  t.textContent = msg;
  if (actLabel) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = actLabel;
    b.addEventListener('click', () => { act(); t.classList.remove('show'); });
    t.appendChild(b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), actLabel ? 5000 : 2600);
}

/* ---- 効果音（控えめ・ON/OFF付き） ---- */
let actx = null;
function tone(f, t0, dur, vol, type) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + .01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(actx.destination);
  o.start(t0); o.stop(t0 + dur + .02);
}
function se(kind) {
  if (!state.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime;
    if (kind === 'pon') { tone(520, t, .14, .07); tone(780, t + .03, .16, .05, 'triangle'); }
    else if (kind === 'done') { [523, 659, 784].forEach((f, i) => tone(f, t + i * .09, .22, .06)); }
  } catch (e) { /* 音が出せない環境では何もしない */ }
}
$('#soundBtn').addEventListener('click', () => {
  state.sound = !state.sound; changed();
  if (state.sound) se('pon');
});

/* ---- PNG書き出し ---- */
function savePng() {
  if (lastChecks.length) {
    const list = lastChecks.slice(0, 6).map(c => '・' + (c.panel >= 0 ? `${c.panel + 1}コマ目：` : '') + c.text).join('\n');
    const more = lastChecks.length > 6 ? `\n…ほか${lastChecks.length - 6}件` : '';
    if (!confirm(`保存前チェックで ${lastChecks.length} 件の確認事項があります。\n\n${list}${more}\n\nこのまま保存しますか？`)) return;
  }
  const sc = 2;
  const L = layoutInfo(state.layout);
  const c = document.createElement('canvas');
  c.width = L.W * sc; c.height = L.H * sc;
  renderComic(c.getContext('2d'), state, sc);
  c.toBlob(blob => {
    if (!blob) { toast('画像の生成に失敗しました'); return; }
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const name = (state.title.trim() || '4koma').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 24);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    se('done');
    toast(`PNG画像を保存しました（${c.width}×${c.height}px）`);
  }, 'image/png');
}
['#saveBtn', '#saveBtn2', '#saveBtn3'].forEach(s => $(s).addEventListener('click', savePng));

/* ---- 起動 ---- */
buildUI();
syncUI();
redraw();
