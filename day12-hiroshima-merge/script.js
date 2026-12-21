/* ひろしま名物・どんどん合体！ — 自前2D円形剛体物理エンジン版 */
(() => {
  'use strict';

  // ===== ワールド定数 =====
  const W = 400, H = 620;
  const WALL = 14;
  const LEFT = WALL, RIGHT = W - WALL, FLOOR = H - WALL;
  const BOX_TOP = 96;
  const DEADLINE = 122;
  const DROP_Y = 54;
  const GRAVITY = 1500;
  const SUBSTEP = 1 / 240;
  const ITER = 6;
  const RESTITUTION = 0.12;
  const FRICTION = 0.12;
  const OVER_LIMIT = 3.0; // ライン超え許容秒
  const DROP_COOLDOWN = 0.55;

  // ===== アイテム定義（すべて一般名称） =====
  const ITEMS = [
    { name: 'はっさく大福', r: 13, colors: ['#ffb347', '#ffffff', '#ffd59a'], desc: 'ふわふわ白餅に、甘ずっぱい柑橘をまるごと包んだ和菓子。' },
    { name: '広島レモン', r: 18, colors: ['#ffe02e', '#fff7a0', '#7cc243'], desc: '瀬戸内の陽ざしをたっぷり浴びた、香りさわやかなレモン。' },
    { name: 'もみじ饅頭', r: 24, colors: ['#e9a04f', '#c46a28', '#ffd9a0'], desc: '楓の葉のかたちに焼き上げた、こんがり香ばしいお饅頭。' },
    { name: 'おむすび', r: 30, colors: ['#ffffff', '#1f2d22', '#e8f0e0'], desc: 'ぎゅっとにぎった三角おむすびを、パリッと海苔でまるごとくるんで。' },
    { name: 'クリームパン', r: 37, colors: ['#f0b45a', '#fff1c4', '#c4782d'], desc: 'ふっくら焼いた生地に、とろ〜りカスタードがたっぷり。' },
    { name: 'レモン焼き牡蠣', r: 46, colors: ['#fff6e8', '#ffe02e', '#a89888'], desc: 'ぷっくり大粒の牡蠣を殻ごと焼いて、レモンをきゅっと。' },
    { name: '醤油ラーメン', r: 56, colors: ['#c8352b', '#d9944a', '#f3cf6b'], desc: '豚骨醤油のスープに背脂、なるととねぎをのせた一杯。' },
    { name: '汁なし担々麺', r: 66, colors: ['#e2361d', '#5fae3c', '#fffbe9'], desc: 'しびれる花椒と赤いラー油を、よーく混ぜて食べる麺。' },
    { name: '広島お好み焼き', r: 78, colors: ['#7a3d12', '#ffffff', '#ffcc33'], desc: 'キャベツとそばを重ね焼き。濃厚ソースと目玉焼きで。' },
    { name: '朱色の大鳥居', r: 92, colors: ['#e64a19', '#f5c542', '#3aa6c9'], desc: '海に浮かぶ朱色の大きな鳥居。最終進化のシンボル！' }
  ];
  const MAX_LV = ITEMS.length - 1;
  const CREATE_SCORE = ITEMS.map((_, i) => ((i + 1) * (i + 2)) / 2);
  const DROP_WEIGHTS = [30, 27, 20, 14, 9];

  // ===== DOM =====
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const stage = $('stage');
  const nextCanvas = $('nextCanvas');
  const scoreEl = $('score');
  const bestEl = $('best');
  const hintEl = $('hint');
  const evoEl = $('evo');

  // ===== 保存データ =====
  const LS = { best: 'd12_hiroshima_best', dex: 'd12_hiroshima_dex', sound: 'd12_hiroshima_sound' };
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* noop */ } };

  let bestScore = load(LS.best, 0) | 0;
  let dex = load(LS.dex, null);
  if (!Array.isArray(dex) || dex.length !== ITEMS.length) dex = ITEMS.map(() => 0);
  let soundOn = load(LS.sound, true) !== false;

  // ===== 乱数（テクスチャ用シード） =====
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

  // =====================================================
  //  イラスト描画（半径1の単位座標で描く）
  // =====================================================
  const TAU = Math.PI * 2;

  function ellipse(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function radial(c, x, y, r0, r1, stops, cx = 0, cy = 0) {
    const g = c.createRadialGradient(x, y, r0, cx, cy, r1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  function linear(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  function shadowOn(c, px) {
    c.shadowColor = 'rgba(70,40,15,.38)';
    c.shadowBlur = Math.max(2, px * 0.2);
    c.shadowOffsetY = px * 0.08;
  }
  function shadowOff(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; }
  function gloss(c, x, y, rx, ry, a = 0.7, rot = -0.5) {
    c.save();
    c.fillStyle = `rgba(255,255,255,${a})`;
    ellipse(c, x, y, rx, ry, rot);
    c.fill();
    c.restore();
  }
  function smoothClosed(c, pts) {
    const n = pts.length;
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    c.beginPath();
    const m0 = mid(pts[n - 1], pts[0]);
    c.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], m = mid(p, pts[(i + 1) % n]);
      c.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    c.closePath();
  }
  function roundPoly(c, pts, rad) {
    const n = pts.length;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      if (i === 0) c.moveTo((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
      c.arcTo(p1[0], p1[1], (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, rad);
    }
    c.closePath();
  }
  function polarPath(c, n, fn) {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * TAU, r = fn(t);
      const x = Math.cos(t) * r, y = Math.sin(t) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  // かわいい顔
  function face(c, x, y, s, mood = 'smile', ink = '#3a2418') {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = 'rgba(255,110,120,.42)';
    ellipse(c, -0.44, 0.14, 0.14, 0.085); c.fill();
    ellipse(c, 0.44, 0.14, 0.14, 0.085); c.fill();
    c.fillStyle = ink;
    if (mood === 'happy') {
      c.strokeStyle = ink; c.lineWidth = 0.06; c.lineCap = 'round';
      c.beginPath(); c.arc(-0.25, 0.02, 0.08, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.beginPath(); c.arc(0.25, 0.02, 0.08, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    } else {
      ellipse(c, -0.25, -0.02, 0.075, 0.1); c.fill();
      ellipse(c, 0.25, -0.02, 0.075, 0.1); c.fill();
      c.fillStyle = '#fff';
      circle(c, -0.27, -0.06, 0.03); c.fill();
      circle(c, 0.23, -0.06, 0.03); c.fill();
    }
    c.strokeStyle = ink;
    c.lineWidth = 0.05;
    c.lineCap = 'round';
    if (mood === 'open' || mood === 'happy') {
      c.fillStyle = '#d9534f';
      c.beginPath(); c.moveTo(-0.1, 0.1); c.quadraticCurveTo(0, 0.3, 0.1, 0.1); c.closePath(); c.fill(); c.stroke();
    } else {
      c.beginPath(); c.arc(0, 0.06, 0.1, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    c.restore();
  }

  const DRAW = [
    // 1. はっさく大福
    (c, px) => {
      shadowOn(c, px);
      c.fillStyle = radial(c, -0.3, -0.4, 0.05, 1.15, ['#ffffff', '#f8f3ec', '#dcd0c1'], 0, 0);
      ellipse(c, 0, 0.04, 0.97, 0.92); c.fill();
      shadowOff(c);
      c.save();
      ellipse(c, 0, 0.04, 0.97, 0.92); c.clip();
      // 柑橘の断面
      c.fillStyle = '#fff3dc';
      ellipse(c, 0, -0.44, 0.7, 0.42); c.fill();
      c.fillStyle = radial(c, 0, -0.5, 0.05, 0.62, ['#ffd27a', '#ffa53a', '#f07b1a'], 0, -0.44);
      ellipse(c, 0, -0.44, 0.6, 0.34); c.fill();
      c.strokeStyle = 'rgba(255,240,205,.9)';
      c.lineWidth = 0.035;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        c.beginPath(); c.moveTo(0, -0.44);
        c.lineTo(Math.cos(a) * 0.58, -0.44 + Math.sin(a) * 0.32); c.stroke();
      }
      c.fillStyle = '#fff3dc'; ellipse(c, 0, -0.44, 0.07, 0.05); c.fill();
      c.restore();
      gloss(c, -0.55, 0.05, 0.13, 0.25, 0.75, 0.3);
      face(c, 0, 0.34, 0.9, 'smile');
    },
    // 2. 広島レモン
    (c, px) => {
      c.save();
      c.rotate(-0.25);
      shadowOn(c, px);
      c.beginPath();
      c.moveTo(-0.98, 0);
      c.quadraticCurveTo(-0.92, -0.14, -0.78, -0.3);
      c.bezierCurveTo(-0.5, -0.88, 0.5, -0.88, 0.78, -0.3);
      c.quadraticCurveTo(0.92, -0.14, 0.98, 0);
      c.quadraticCurveTo(0.92, 0.14, 0.78, 0.3);
      c.bezierCurveTo(0.5, 0.88, -0.5, 0.88, -0.78, 0.3);
      c.quadraticCurveTo(-0.92, 0.14, -0.98, 0);
      c.fillStyle = radial(c, -0.3, -0.35, 0.05, 1.05, ['#fffbc0', '#ffe52e', '#f0b000'], 0, 0);
      c.fill();
      shadowOff(c);
      const rnd = rng(22);
      c.fillStyle = 'rgba(210,150,0,.25)';
      for (let i = 0; i < 26; i++) {
        const a = rnd() * TAU, d = rnd() * 0.65;
        circle(c, Math.cos(a) * d * 1.1, Math.sin(a) * d * 0.7, 0.018); c.fill();
      }
      gloss(c, -0.38, -0.34, 0.28, 0.12, 0.7, -0.3);
      c.restore();
      // 葉っぱ
      c.save();
      c.translate(0.12, -0.7);
      c.rotate(-0.6);
      c.fillStyle = linear(c, -0.35, 0, 0.35, 0, ['#4f9e2f', '#8fd14f']);
      c.beginPath(); c.moveTo(-0.02, 0); c.quadraticCurveTo(0.2, -0.24, 0.5, 0); c.quadraticCurveTo(0.2, 0.18, -0.02, 0); c.fill();
      c.strokeStyle = '#3f7d25'; c.lineWidth = 0.03;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0.42, 0); c.stroke();
      c.restore();
      face(c, 0, 0.1, 0.85, 'smile');
    },
    // 3. もみじ饅頭（ふっくら・なだらかな楓型）
    (c, px) => {
      // 5枚の丸い葉先。谷は浅く、下の2枚は少し小ぶり
      const leafR = (t) => {
        const phi = t + Math.PI / 2;
        const lobe = Math.pow((1 + Math.cos(5 * phi)) / 2, 0.62);
        const lower = Math.max(0, Math.sin(t));
        return (0.71 + 0.26 * lobe * (1 - 0.2 * lower) + 0.01 * Math.cos(15 * phi)) * (1 - 0.04 * lower);
      };
      // 生地は一色。陰影（内側の影と光）でふっくらした立体感を出す
      const leafShape = (withHole) => {
        c.beginPath();
        if (withHole) c.rect(-3, -3, 6, 6);
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * TAU, r = leafR(t);
          if (i === 0) c.moveTo(Math.cos(t) * r, Math.sin(t) * r); else c.lineTo(Math.cos(t) * r, Math.sin(t) * r);
        }
        c.closePath();
      };
      shadowOn(c, px);
      leafShape(false);
      c.fillStyle = radial(c, -0.22, -0.3, 0.05, 1.05, ['#f0bb6c', '#d7944a', '#b8732f'], 0, 0.05);
      c.fill();
      shadowOff(c);
      c.save();
      leafShape(false); c.clip();
      // 右下のふちに焼き色の影
      c.shadowColor = 'rgba(110,52,12,.6)';
      c.shadowBlur = px * 0.22;
      c.shadowOffsetX = -px * 0.06; c.shadowOffsetY = -px * 0.09;
      leafShape(true); c.fillStyle = '#000'; c.fill('evenodd');
      // 左上のふちに光
      c.shadowColor = 'rgba(255,236,190,.75)';
      c.shadowBlur = px * 0.16;
      c.shadowOffsetX = px * 0.05; c.shadowOffsetY = px * 0.07;
      leafShape(true); c.fill('evenodd');
      c.restore();
      // 焼き印の葉脈（控えめなくぼみ＋ハイライト）
      const hub = [0, 0.3];
      c.lineCap = 'round';
      [['rgba(255,226,175,.3)', 0.018], ['rgba(100,48,14,.32)', 0]].forEach(([col, off]) => {
        c.strokeStyle = col; c.lineWidth = 0.03;
        for (let i = 0; i < 5; i++) {
          const t = -Math.PI / 2 + (i * TAU) / 5;
          const ux = Math.cos(t), uy = Math.sin(t);
          const len = leafR(t) * 0.68;
          const sx = hub[0] + ux * 0.14, sy = hub[1] + uy * 0.14;
          const ex = ux * len, ey = uy * len;
          c.beginPath(); c.moveTo(sx + off, sy + off); c.lineTo(ex + off, ey + off); c.stroke();
        }
      });
      gloss(c, -0.38, -0.4, 0.2, 0.08, 0.45);
      face(c, 0, -0.02, 0.62, 'happy');
    },
    // 4. おむすび（全面海苔巻き）
    (c, px) => {
      const tri = [[0, -0.95], [0.95, 0.74], [-0.95, 0.74]];
      shadowOn(c, px);
      roundPoly(c, tri, 0.34);
      c.fillStyle = radial(c, -0.25, -0.35, 0.05, 1.1, ['#3d5442', '#223226', '#111a13'], 0, 0.1);
      c.fill();
      shadowOff(c);
      c.save();
      roundPoly(c, tri, 0.34); c.clip();
      // 海苔の繊維っぽいムラ
      const rnd = rng(44);
      for (let i = 0; i < 60; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(90,130,95,.22)' : 'rgba(0,0,0,.25)';
        ellipse(c, (rnd() - 0.5) * 1.8, (rnd() - 0.55) * 1.6, 0.05 + rnd() * 0.05, 0.012, rnd() * 3); c.fill();
      }
      // 巻き終わりの合わせ目
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.025;
      c.beginPath(); c.moveTo(-0.95, 0.42); c.quadraticCurveTo(0, 0.5, 0.95, 0.42); c.stroke();
      c.strokeStyle = 'rgba(140,180,145,.18)';
      c.beginPath(); c.moveTo(-0.95, 0.445); c.quadraticCurveTo(0, 0.525, 0.95, 0.445); c.stroke();
      // ふちのつや
      c.strokeStyle = 'rgba(160,200,165,.28)'; c.lineWidth = 0.05;
      roundPoly(c, [[0, -0.9], [0.9, 0.7], [-0.9, 0.7]], 0.3); c.stroke();
      c.restore();
      gloss(c, -0.3, -0.3, 0.16, 0.06, 0.3);
      gloss(c, -0.42, -0.12, 0.06, 0.025, 0.25);
      face(c, 0, 0.08, 0.8, 'smile', '#fff8e8');
    },
    // 5. クリームパン
    (c, px) => {
      shadowOn(c, px);
      ellipse(c, 0, 0.03, 0.97, 0.9);
      c.fillStyle = radial(c, -0.25, -0.4, 0.05, 1.1, ['#ffe9b0', '#f2b45c', '#c4782d'], 0, 0);
      c.fill();
      shadowOff(c);
      // 下の切り込み
      c.fillStyle = '#fff1c4';
      [-0.42, 0, 0.42].forEach((x) => {
        c.beginPath();
        c.moveTo(x - 0.1, 0.92 - Math.abs(x) * 0.25);
        c.quadraticCurveTo(x, 0.62 - Math.abs(x) * 0.25, x + 0.1, 0.92 - Math.abs(x) * 0.25);
        c.closePath(); c.fill();
      });
      // 上の割れ目からとろ〜りクリーム
      c.fillStyle = '#c4782d';
      ellipse(c, 0, -0.5, 0.36, 0.13); c.fill();
      c.fillStyle = radial(c, -0.05, -0.55, 0.01, 0.36, ['#fffbe0', '#ffe38a'], 0, -0.5);
      ellipse(c, 0, -0.5, 0.3, 0.09); c.fill();
      gloss(c, -0.5, -0.2, 0.2, 0.1, 0.55, -0.8);
      gloss(c, 0.45, -0.55, 0.1, 0.05, 0.4, 0.6);
      face(c, 0, 0.12, 0.85, 'open');
    },
    // 6. レモン焼き牡蠣
    (c, px) => {
      shadowOn(c, px);
      polarPath(c, 72, (t) => 0.96 + 0.035 * Math.sin(t * 9) + 0.025 * Math.sin(t * 5 + 1));
      c.fillStyle = radial(c, -0.3, -0.3, 0.1, 1.1, ['#d6cabd', '#a89888', '#6f6155'], 0, 0);
      c.fill();
      shadowOff(c);
      c.strokeStyle = 'rgba(80,65,55,.35)'; c.lineWidth = 0.03;
      for (let k = 0; k < 3; k++) {
        polarPath(c, 60, (t) => 0.9 - k * 0.05 + 0.02 * Math.sin(t * 11 + k)); c.stroke();
      }
      // 殻の内側
      c.fillStyle = radial(c, -0.2, -0.1, 0.05, 0.85, ['#ffffff', '#efe8e0', '#cfc4b8'], 0, 0.04);
      ellipse(c, 0, 0.04, 0.78, 0.66); c.fill();
      // 身
      c.fillStyle = radial(c, -0.2, -0.05, 0.05, 0.7, ['#fffaf0', '#f3e3c8', '#d9bf9c'], -0.05, 0.06);
      polarPath(c, 48, (t) => 0.6 + 0.03 * Math.sin(t * 13));
      c.save(); c.translate(-0.05, 0.06); c.scale(1, 0.82); c.fill(); c.restore();
      c.save(); c.translate(-0.05, 0.06); c.scale(1, 0.82);
      c.strokeStyle = '#5b4a3c'; c.lineWidth = 0.055;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = Math.PI * 0.05 + (i / 40) * Math.PI * 0.9;
        const r = 0.6 + 0.04 * Math.sin(t * 22);
        const x = Math.cos(t) * r, y = Math.sin(t) * r;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();
      // 焼き目
      c.fillStyle = 'rgba(160,100,40,.35)';
      ellipse(c, 0.18, -0.12, 0.12, 0.07, 0.4); c.fill();
      ellipse(c, -0.35, 0.25, 0.09, 0.05, -0.3); c.fill();
      gloss(c, -0.3, -0.18, 0.16, 0.07, 0.75);
      // レモン
      c.save();
      c.translate(0.5, -0.5);
      c.rotate(0.6);
      c.fillStyle = '#e0b400';
      c.beginPath(); c.arc(0, 0, 0.36, Math.PI, TAU); c.closePath(); c.fill();
      c.fillStyle = '#fff7b0';
      c.beginPath(); c.arc(0, 0, 0.3, Math.PI, TAU); c.closePath(); c.fill();
      c.fillStyle = '#ffe234';
      for (let i = 0; i < 4; i++) {
        const a0 = Math.PI + (i / 4) * Math.PI + 0.06, a1 = Math.PI + ((i + 1) / 4) * Math.PI - 0.06;
        c.beginPath(); c.moveTo(0, -0.02); c.arc(0, -0.02, 0.26, a0, a1); c.closePath(); c.fill();
      }
      c.restore();
      face(c, -0.06, 0.1, 0.72, 'happy');
    },
    // 7. 醤油ラーメン（どんぶり上から）
    (c, px) => {
      shadowOn(c, px);
      circle(c, 0, 0, 0.97);
      c.fillStyle = radial(c, -0.3, -0.3, 0.1, 1.05, ['#e8574a', '#c8352b', '#8f1f18'], 0, 0);
      c.fill();
      shadowOff(c);
      // 白い縁＋模様
      c.strokeStyle = '#fff7ee'; c.lineWidth = 0.09;
      circle(c, 0, 0, 0.86); c.stroke();
      c.strokeStyle = '#c8352b'; c.lineWidth = 0.025;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        c.beginPath(); c.arc(0, 0, 0.86, a, a + 0.18); c.stroke();
      }
      // スープ
      c.save();
      circle(c, 0, 0, 0.79); c.clip();
      c.fillStyle = radial(c, -0.2, -0.25, 0.05, 0.85, ['#e6a35a', '#b56b2a', '#7d4416'], 0, 0);
      c.fillRect(-1, -1, 2, 2);
      // 麺
      for (let k = 0; k < 6; k++) {
        c.beginPath();
        for (let x = -0.8; x <= 0.8; x += 0.04) {
          const y = 0.12 + k * 0.1 + 0.045 * Math.sin(x * 15 + k * 1.7);
          if (x === -0.8) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.strokeStyle = '#c99a3c'; c.lineWidth = 0.075; c.stroke();
        c.strokeStyle = '#f7d97c'; c.lineWidth = 0.045; c.stroke();
      }
      // 背脂
      const rnd = rng(77);
      c.fillStyle = 'rgba(255,250,235,.9)';
      for (let i = 0; i < 40; i++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.76;
        circle(c, Math.cos(a) * d, Math.sin(a) * d, 0.018 + rnd() * 0.02); c.fill();
      }
      c.restore();
      // チャーシュー
      c.fillStyle = '#9a5a3a'; circle(c, -0.36, -0.3, 0.27); c.fill();
      c.fillStyle = '#e8b09a'; circle(c, -0.36, -0.3, 0.21); c.fill();
      c.fillStyle = '#d98f78'; circle(c, -0.38, -0.32, 0.1); c.fill();
      // なると
      c.save();
      c.translate(0.32, -0.32);
      polarPath(c, 32, (t) => 0.19 + 0.015 * Math.sin(t * 16));
      c.fillStyle = '#fffaf5'; c.fill();
      c.strokeStyle = '#ff6f9a'; c.lineWidth = 0.035; c.lineCap = 'round';
      c.beginPath();
      for (let t = 0; t < Math.PI * 4; t += 0.15) {
        const r = 0.012 * t;
        if (t === 0) c.moveTo(0, 0); else c.lineTo(Math.cos(t) * r, Math.sin(t) * r);
      }
      c.stroke();
      c.restore();
      // メンマ
      c.fillStyle = '#c9963c';
      [[0.48, 0.12, 0.4], [0.55, 0.22, 0.1], [0.42, 0.28, -0.3]].forEach(([x, y, r]) => {
        c.save(); c.translate(x, y); c.rotate(r); c.fillRect(-0.13, -0.035, 0.26, 0.07); c.restore();
      });
      // ねぎ
      const rn2 = rng(7);
      for (let i = 0; i < 12; i++) {
        const x = -0.02 + (rn2() - 0.5) * 0.36, y = -0.22 + (rn2() - 0.5) * 0.26;
        c.fillStyle = '#d9f0a8'; circle(c, x, y, 0.045); c.fill();
        c.strokeStyle = '#4f9e2f'; c.lineWidth = 0.022; c.stroke();
      }
      gloss(c, -0.6, -0.55, 0.16, 0.07, 0.5);
      face(c, -0.05, 0.38, 0.68, 'smile');
    },
    // 8. 汁なし担々麺（黒どんぶり）
    (c, px) => {
      shadowOn(c, px);
      circle(c, 0, 0, 0.97);
      c.fillStyle = radial(c, -0.3, -0.35, 0.1, 1.05, ['#5a5a5a', '#2a2a2a', '#111'], 0, 0);
      c.fill();
      shadowOff(c);
      c.strokeStyle = '#3d3d3d'; c.lineWidth = 0.05; circle(c, 0, 0, 0.86); c.stroke();
      c.save();
      circle(c, 0, 0, 0.8); c.clip();
      c.fillStyle = '#e8c27a'; c.fillRect(-1, -1, 2, 2);
      // 麺
      for (let k = 0; k < 9; k++) {
        c.beginPath();
        for (let x = -0.8; x <= 0.8; x += 0.04) {
          const y = -0.7 + k * 0.17 + 0.05 * Math.sin(x * 12 + k * 2.1);
          if (x === -0.8) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.strokeStyle = '#f7dc98'; c.lineWidth = 0.05; c.stroke();
      }
      // ラー油
      polarPath(c, 60, (t) => 0.66 + 0.06 * Math.sin(t * 5) + 0.04 * Math.sin(t * 9 + 2));
      c.fillStyle = radial(c, -0.15, -0.2, 0.05, 0.8, ['rgba(250,90,40,.78)', 'rgba(214,40,20,.82)', 'rgba(150,20,10,.85)'], 0, 0);
      c.fill();
      // ひき肉
      const rnd = rng(88);
      c.fillStyle = '#7a3a1a';
      for (let i = 0; i < 34; i++) {
        const a = rnd() * TAU, d = 0.3 + rnd() * 0.3;
        ellipse(c, Math.cos(a) * d, Math.sin(a) * d, 0.04, 0.03, rnd() * 3); c.fill();
      }
      c.restore();
      // 青ねぎの山
      const rn2 = rng(9);
      for (let i = 0; i < 26; i++) {
        const a = rn2() * TAU, d = Math.sqrt(rn2()) * 0.3;
        const x = Math.cos(a) * d, y = -0.08 + Math.sin(a) * d * 0.85;
        c.fillStyle = '#c4ea86'; circle(c, x, y, 0.05); c.fill();
        c.strokeStyle = '#3f8f26'; c.lineWidth = 0.025; c.stroke();
      }
      // 白ごま
      const rn3 = rng(33);
      for (let i = 0; i < 30; i++) {
        const a = rn3() * TAU, d = Math.sqrt(rn3()) * 0.7;
        c.fillStyle = '#fffbe9';
        ellipse(c, Math.cos(a) * d, Math.sin(a) * d, 0.028, 0.016, rn3() * 3); c.fill();
      }
      gloss(c, -0.6, -0.55, 0.16, 0.07, 0.35);
      face(c, 0, 0.45, 0.66, 'open');
    },
    // 9. 広島お好み焼き
    (c, px) => {
      shadowOn(c, px);
      circle(c, 0, 0, 0.97);
      c.fillStyle = radial(c, -0.2, -0.2, 0.1, 1.0, ['#f5c873', '#e0a24f', '#b9772e'], 0, 0);
      c.fill();
      shadowOff(c);
      // そば
      for (let k = 0; k < 3; k++) {
        polarPath(c, 90, (t) => 0.83 + k * 0.045 + 0.015 * Math.sin(t * 34 + k * 2));
        c.strokeStyle = k === 1 ? '#f7d36a' : '#e8b84a'; c.lineWidth = 0.028; c.stroke();
      }
      // キャベツ
      const rnd = rng(99);
      for (let i = 0; i < 16; i++) {
        const a = rnd() * TAU, d = 0.84 + rnd() * 0.08;
        c.fillStyle = rnd() > 0.5 ? '#c8e89a' : '#e8f6c8';
        ellipse(c, Math.cos(a) * d, Math.sin(a) * d, 0.07, 0.035, a); c.fill();
      }
      // ソース
      polarPath(c, 60, (t) => 0.77 + 0.03 * Math.sin(t * 7) + 0.015 * Math.sin(t * 13));
      c.fillStyle = radial(c, -0.25, -0.3, 0.05, 0.85, ['#a5551c', '#6e3410', '#401c06'], 0, 0);
      c.fill();
      c.save();
      polarPath(c, 60, (t) => 0.75); c.clip();
      // マヨネーズ
      c.strokeStyle = '#fffdf2'; c.lineWidth = 0.04; c.lineJoin = 'round';
      for (let y = -0.62; y <= 0.66; y += 0.2) {
        c.beginPath();
        for (let x = -0.8, s = 0; x <= 0.8; x += 0.12, s++) {
          const yy = y + (s % 2 ? 0.07 : -0.07);
          if (s === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
        }
        c.stroke();
      }
      // 青のり
      c.fillStyle = '#3e8a2c';
      const rn2 = rng(5);
      for (let i = 0; i < 40; i++) {
        const a = rn2() * TAU, d = Math.sqrt(rn2()) * 0.72;
        circle(c, Math.cos(a) * d, Math.sin(a) * d, 0.014); c.fill();
      }
      c.restore();
      // 目玉焼き
      c.save();
      c.translate(0.06, -0.14);
      polarPath(c, 40, (t) => 0.4 * (1 + 0.12 * Math.sin(t * 3) + 0.06 * Math.cos(t * 5)));
      c.fillStyle = radial(c, -0.1, -0.1, 0.05, 0.45, ['#ffffff', '#fbf6ea', '#ece0c8'], 0, 0);
      c.fill();
      c.fillStyle = radial(c, 0.02, -0.06, 0.01, 0.2, ['#ffe680', '#ffb81c', '#f08c00'], 0.05, -0.02);
      circle(c, 0.05, -0.02, 0.18); c.fill();
      gloss(c, 0.0, -0.08, 0.06, 0.035, 0.85);
      c.restore();
      gloss(c, -0.55, -0.45, 0.14, 0.06, 0.35);
      face(c, -0.02, 0.45, 0.62, 'happy');
    },
    // 10. 朱色の大鳥居
    (c, px) => {
      shadowOn(c, px);
      circle(c, 0, 0, 0.97);
      c.fillStyle = '#f5c542'; c.fill();
      shadowOff(c);
      c.save();
      circle(c, 0, 0, 0.9); c.clip();
      c.fillStyle = linear(c, 0, -0.9, 0, 0.4, ['#ffe9b8', '#ffc98a', '#ff9e6e']);
      c.fillRect(-1, -1, 2, 1.4);
      c.fillStyle = 'rgba(255,248,215,.85)';
      circle(c, 0, -0.08, 0.34); c.fill();
      // 海
      c.fillStyle = linear(c, 0, 0.38, 0, 0.95, ['#4fb6d6', '#2a86b3', '#1d5f8a']);
      c.fillRect(-1, 0.38, 2, 0.7);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.025; c.lineCap = 'round';
      [[0.5, -0.6, 0.6], [0.62, -0.2, 0.75], [0.74, -0.7, 0.4], [0.82, -0.3, 0.5]].forEach(([y, x0, x1]) => {
        c.beginPath();
        for (let x = x0; x <= x1; x += 0.05) {
          const yy = y + 0.015 * Math.sin(x * 25);
          if (x === x0) c.moveTo(x, yy); else c.lineTo(x, yy);
        }
        c.stroke();
      });
      const torii = (alpha) => {
        c.globalAlpha = alpha;
        const red = '#e64a19';
        // 袖柱
        c.fillStyle = '#c83d12';
        [-0.62, 0.62].forEach((x) => c.fillRect(x - 0.035, -0.08, 0.07, 0.48));
        c.fillRect(-0.62, -0.04, 0.24, 0.045); c.fillRect(0.38, -0.04, 0.24, 0.045);
        c.fillRect(-0.62, 0.18, 0.24, 0.045); c.fillRect(0.38, 0.18, 0.24, 0.045);
        // 主柱
        c.fillStyle = linear(c, -0.1, 0, 0.1, 0, ['#c83d12', red, '#c83d12']);
        [-0.4, 0.4].forEach((x) => { c.save(); c.translate(x, 0); c.fillRect(-0.065, -0.48, 0.13, 0.88); c.restore(); });
        c.fillStyle = '#2a1c16';
        [-0.4, 0.4].forEach((x) => c.fillRect(x - 0.07, 0.34, 0.14, 0.06));
        // 貫
        c.fillStyle = red; c.fillRect(-0.68, -0.27, 1.36, 0.08);
        // 額束
        c.fillStyle = '#3a2a20'; c.fillRect(-0.075, -0.43, 0.15, 0.16);
        c.strokeStyle = '#f5c542'; c.lineWidth = 0.02; c.strokeRect(-0.075, -0.43, 0.15, 0.16);
        // 笠木
        c.fillStyle = red;
        c.beginPath();
        c.moveTo(-0.86, -0.7); c.quadraticCurveTo(0, -0.5, 0.86, -0.7);
        c.lineTo(0.8, -0.56); c.quadraticCurveTo(0, -0.38, -0.8, -0.56); c.closePath(); c.fill();
        c.strokeStyle = '#2a1c16'; c.lineWidth = 0.05;
        c.beginPath(); c.moveTo(-0.86, -0.7); c.quadraticCurveTo(0, -0.5, 0.86, -0.7); c.stroke();
        c.globalAlpha = 1;
      };
      torii(1);
      // 水面のゆらぎ反射
      c.save();
      c.beginPath(); c.rect(-1, 0.4, 2, 0.6); c.clip();
      c.translate(0, 0.8); c.scale(1, -0.5); c.translate(0, -0.8);
      torii(0.28);
      c.restore();
      c.restore();
      // 金の縁
      c.strokeStyle = linear(c, -1, -1, 1, 1, ['#fff2b0', '#e8a92a', '#fff2b0']);
      c.lineWidth = 0.08; circle(c, 0, 0, 0.93); c.stroke();
      // キラキラ
      c.fillStyle = '#fffbe0';
      [[-0.62, -0.62, 0.09], [0.66, -0.5, 0.07], [0.7, 0.18, 0.05]].forEach(([x, y, s]) => {
        c.beginPath();
        c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s);
        c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
      });
    }
  ];

  function drawItemToCanvas(cv, lv, locked = false) {
    const c = cv.getContext('2d');
    const s = cv.width;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, s, s);
    const r = s * 0.42;
    c.save();
    c.translate(s / 2, s / 2 - s * 0.02);
    c.scale(r, r);
    DRAW[lv](c, r);
    c.restore();
    if (locked) {
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#b9ab98';
      c.fillRect(0, 0, s, s);
      c.globalCompositeOperation = 'source-over';
    }
  }

  // ===== スプライトキャッシュ =====
  const SPR_PAD = 1.3;
  let sprites = [];
  let bgCanvas = null;
  let viewScale = 1, dpr = 1, K = 1;

  function buildSprites() {
    sprites = ITEMS.map((it, lv) => {
      const worldSize = it.r * 2 * SPR_PAD;
      const px = Math.ceil(worldSize * K);
      const cv = document.createElement('canvas');
      cv.width = cv.height = px;
      const c = cv.getContext('2d');
      const pr = it.r * K;
      c.translate(px / 2, px / 2);
      c.scale(pr, pr);
      DRAW[lv](c, pr);
      return { cv, worldSize };
    });
  }

  function buildBackground() {
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.ceil(W * K);
    bgCanvas.height = Math.ceil(H * K);
    const c = bgCanvas.getContext('2d');
    c.scale(K, K);
    // 箱の中（ガラス越しの瀬戸内）
    const inner = c.createLinearGradient(0, BOX_TOP, 0, FLOOR);
    inner.addColorStop(0, 'rgba(255,252,242,.9)');
    inner.addColorStop(0.7, 'rgba(255,246,226,.92)');
    inner.addColorStop(1, 'rgba(236,246,246,.95)');
    c.fillStyle = inner;
    c.fillRect(LEFT, BOX_TOP, RIGHT - LEFT, FLOOR - BOX_TOP);
    // 薄い波もよう
    c.strokeStyle = 'rgba(120,190,210,.16)';
    c.lineWidth = 2;
    for (let y = FLOOR - 90; y < FLOOR; y += 22) {
      c.beginPath();
      for (let x = LEFT; x <= RIGHT; x += 6) {
        const yy = y + Math.sin(x / 18 + y) * 4;
        if (x === LEFT) c.moveTo(x, yy); else c.lineTo(x, yy);
      }
      c.stroke();
    }
    // 木枠
    const wood = (x, y, w, h, vertical) => {
      const g = vertical ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#dca36a');
      g.addColorStop(0.45, '#c98b4f');
      g.addColorStop(1, '#94592b');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      c.save();
      c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.strokeStyle = 'rgba(110,60,20,.28)';
      c.lineWidth = 1;
      const r = rng(Math.round(x * 7 + y * 3));
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        if (vertical) {
          const xx = x + 2 + r() * (w - 4);
          c.moveTo(xx, y);
          for (let yy = y; yy <= y + h; yy += 20) c.lineTo(xx + Math.sin(yy / 40 + i) * 1.5, yy);
        } else {
          const yy = y + 2 + r() * (h - 4);
          c.moveTo(x, yy);
          for (let xx = x; xx <= x + w; xx += 20) c.lineTo(xx, yy + Math.sin(xx / 40 + i) * 1.5);
        }
        c.stroke();
      }
      c.restore();
    };
    wood(0, BOX_TOP - 6, WALL, H - BOX_TOP + 6, true);
    wood(RIGHT, BOX_TOP - 6, WALL, H - BOX_TOP + 6, true);
    wood(0, FLOOR, W, WALL, false);
    // 柱の頭
    c.fillStyle = '#e6b27a';
    [[0, BOX_TOP - 10], [RIGHT, BOX_TOP - 10]].forEach(([x, y]) => {
      c.beginPath(); c.roundRect ? c.roundRect(x - 2, y, WALL + 4, 10, 4) : c.rect(x - 2, y, WALL + 4, 10); c.fill();
    });
    // 内側の影
    c.fillStyle = 'rgba(90,50,20,.12)';
    c.fillRect(LEFT, BOX_TOP, 4, FLOOR - BOX_TOP);
    c.fillRect(LEFT, FLOOR - 4, RIGHT - LEFT, 4);
    // 釘
    c.fillStyle = '#7a4a22';
    [BOX_TOP + 20, (BOX_TOP + FLOOR) / 2, FLOOR - 20].forEach((y) => {
      circle(c, WALL / 2, y, 2); c.fill();
      circle(c, RIGHT + WALL / 2, y, 2); c.fill();
    });
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const sw = Math.max(100, rect.width), sh = Math.max(100, rect.height);
    viewScale = Math.min(sw / W, sh / H);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    K = viewScale * dpr;
    canvas.style.width = `${Math.floor(W * viewScale)}px`;
    canvas.style.height = `${Math.floor(H * viewScale)}px`;
    canvas.width = Math.ceil(W * K);
    canvas.height = Math.ceil(H * K);
    buildSprites();
    buildBackground();
  }

  // =====================================================
  //  サウンド（Web Audio API）
  // =====================================================
  let actx = null, master = null;
  function ensureAudio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.5;
      master.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume();
  }
  function tone(freq, dur, { type = 'sine', vol = 0.3, when = 0, slideFrom = null, attack = 0.005 } = {}) {
    if (!soundOn || !actx) return;
    const t0 = actx.currentTime + when;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    if (slideFrom) {
      o.frequency.setValueAtTime(slideFrom, t0);
      o.frequency.exponentialRampToValueAtTime(freq, t0 + Math.min(0.06, dur * 0.4));
    } else {
      o.frequency.setValueAtTime(freq, t0);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const sfx = {
    drop() { tone(150, 0.14, { type: 'sine', vol: 0.35, slideFrom: 340 }); },
    merge(lv) {
      const f = 392 * Math.pow(2, SCALE[lv] / 12);
      tone(f, 0.22, { type: 'sine', vol: 0.4, slideFrom: f * 0.55 });
      tone(f * 2, 0.12, { type: 'triangle', vol: 0.12, when: 0.01 });
    },
    combo(n) { tone(880 + n * 60, 0.1, { type: 'square', vol: 0.06, when: 0.06 }); },
    fanfare() {
      const notes = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.54], [1047, 0.66]];
      notes.forEach(([f, w]) => {
        tone(f, 0.28, { type: 'triangle', vol: 0.3, when: w });
        tone(f / 2, 0.28, { type: 'square', vol: 0.05, when: w });
      });
      [523, 659, 784, 1047].forEach((f) => tone(f, 1.2, { type: 'triangle', vol: 0.16, when: 0.86, attack: 0.03 }));
    },
    vanish() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.18, when: i * 0.07 })); },
    over() { [[392, 0], [330, 0.18], [262, 0.36], [196, 0.56]].forEach(([f, w]) => tone(f, 0.35, { type: 'triangle', vol: 0.25, when: w })); },
    warn() { tone(660, 0.08, { type: 'square', vol: 0.05 }); }
  };

  // =====================================================
  //  ゲーム状態
  // =====================================================
  let bodies = [], particles = [], popups = [], rings = [];
  let nextId = 1;
  let score = 0, maxLvGame = 0, bestAtStart = 0;
  let current = 0, next = 0;
  let aimX = W / 2;
  let aiming = false;
  let cooldown = 0;
  let overT = 0, warnLevel = 0, warnBeepT = 0;
  let combo = 0, comboT = 0;
  let gameOver = false;
  let firstDropDone = false;
  let time = 0;
  let mergeQueue = [];
  let shake = 0;

  function randDrop() {
    const total = DROP_WEIGHTS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < DROP_WEIGHTS.length; i++) { r -= DROP_WEIGHTS[i]; if (r < 0) return i; }
    return 0;
  }

  function resetGame() {
    bodies = []; particles = []; popups = []; rings = []; mergeQueue = [];
    score = 0; maxLvGame = 0; bestAtStart = bestScore;
    current = randDrop(); next = randDrop();
    cooldown = 0.2; overT = 0; combo = 0; comboT = 0;
    gameOver = false;
    aimX = W / 2;
    updateHud();
    drawNext();
    renderEvo();
  }

  function makeBody(lv, x, y, vx = 0, vy = 0, startR = null) {
    const tr = ITEMS[lv].r;
    return { id: nextId++, lv, x, y, vx, vy, r: startR ?? tr, tr, ang: (Math.random() - 0.5) * 0.4, w: 0, age: 0, dead: false, dropping: false, contact: false };
  }

  // ===== 物理 =====
  function physicsStep(dt) {
    for (const b of bodies) {
      b.age += dt;
      if (b.r < b.tr) b.r = Math.min(b.tr, b.r + b.tr * dt * 5);
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.contact = false;
    }
    const n = bodies.length;
    for (let it = 0; it < ITER; it++) {
      for (let i = 0; i < n; i++) {
        const a = bodies[i];
        if (a.dead) continue;
        for (let j = i + 1; j < n; j++) {
          const b = bodies[j];
          if (b.dead) continue;
          collide(a, b);
          if (a.dead) break;
        }
      }
      for (const b of bodies) if (!b.dead) walls(b);
    }
    for (const b of bodies) {
      b.vx *= 0.9995; b.vy *= 0.9995;
      if (b.contact) b.w += (b.vx / b.r - b.w) * 0.15;
      else b.w *= 0.998;
      b.ang += b.w * dt;
    }
  }

  function collide(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const rs = a.r + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rs * rs) return;
    if (a.lv === b.lv && !gameOver) {
      a.dead = true; b.dead = true;
      mergeQueue.push([a, b]);
      return;
    }
    const d = Math.sqrt(d2) || 0.0001;
    const nx = dx / d, ny = dy / d;
    const overlap = rs - d;
    const ia = 1 / (a.r * a.r), ib = 1 / (b.r * b.r), sum = ia + ib;
    const corr = Math.max(overlap - 0.02, 0) / sum * 0.6;
    a.x -= nx * corr * ia; a.y -= ny * corr * ia;
    b.x += nx * corr * ib; b.y += ny * corr * ib;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const j = (-(1 + RESTITUTION) * vn) / sum;
      a.vx -= j * nx * ia; a.vy -= j * ny * ia;
      b.vx += j * nx * ib; b.vy += j * ny * ib;
      const tx = -ny, ty = nx;
      const vt = rvx * tx + rvy * ty;
      let jt = -vt / sum;
      const maxF = FRICTION * j;
      jt = Math.max(-maxF, Math.min(maxF, jt));
      a.vx -= jt * tx * ia; a.vy -= jt * ty * ia;
      b.vx += jt * tx * ib; b.vy += jt * ty * ib;
    }
    a.contact = b.contact = true;
    a.dropping = false; b.dropping = false;
  }

  function walls(b) {
    if (b.x - b.r < LEFT) { b.x = LEFT + b.r; if (b.vx < 0) b.vx = -b.vx * 0.2; b.contact = true; }
    if (b.x + b.r > RIGHT) { b.x = RIGHT - b.r; if (b.vx > 0) b.vx = -b.vx * 0.2; b.contact = true; }
    if (b.y + b.r > FLOOR) {
      b.y = FLOOR - b.r;
      if (b.vy > 0) b.vy = -b.vy * 0.15;
      b.vx *= 0.985;
      b.contact = true;
      b.dropping = false;
    }
  }

  function processMerges() {
    if (!mergeQueue.length) return;
    const born = [];
    for (const [a, b] of mergeQueue) {
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      const lv = a.lv;
      if (comboT > 0) combo++; else combo = 1;
      comboT = 1.1;
      if (lv === MAX_LV) {
        // 大鳥居どうし → 光になって消える
        const pts = 300;
        addScore(pts, x, y, '#e64a19');
        burst(x, y, MAX_LV, 60);
        rings.push({ x, y, r: 20, max: 220, life: 0.9, t: 0, color: '#f5c542' });
        popups.push({ x: W / 2, y: H * 0.38, text: '大鳥居が光になった！', life: 1.8, t: 0, size: 24, color: '#e64a19', big: true });
        sfx.vanish();
        shake = 10;
        continue;
      }
      const nlv = lv + 1;
      const nb = makeBody(nlv, x, y, (a.vx + b.vx) * 0.3, Math.min((a.vy + b.vy) * 0.3, 0), ITEMS[lv].r);
      nb.ang = (a.ang + b.ang) / 2;
      born.push(nb);
      const base = CREATE_SCORE[nlv];
      const bonus = combo > 1 ? Math.round(base * 0.5 * (combo - 1)) : 0;
      addScore(base + bonus, x, y - ITEMS[nlv].r * 0.6, ITEMS[nlv].colors[0]);
      if (combo > 1) {
        popups.push({ x, y: y - ITEMS[nlv].r - 18, text: `${combo}連鎖！ +${bonus}`, life: 1.1, t: 0, size: 15, color: '#ff5f6d' });
        sfx.combo(combo);
      }
      burst(x, y, nlv, 14 + nlv * 4);
      rings.push({ x, y, r: ITEMS[lv].r, max: ITEMS[nlv].r * 1.9, life: 0.45, t: 0, color: ITEMS[nlv].colors[0] });
      sfx.merge(nlv);
      registerMade(nlv);
      if (nlv === MAX_LV) {
        sfx.fanfare();
        popups.push({ x: W / 2, y: H * 0.36, text: '朱色の大鳥居 完成！', life: 2.4, t: 0, size: 28, color: '#e64a19', big: true });
        burst(x, y, MAX_LV, 90);
        shake = 12;
      } else if (nlv >= 6) {
        shake = Math.max(shake, nlv - 3);
      }
    }
    mergeQueue = [];
    bodies = bodies.filter((b) => !b.dead).concat(born);
  }

  function registerMade(lv) {
    if (lv > maxLvGame) maxLvGame = lv;
    const wasNew = dex[lv] === 0;
    dex[lv]++;
    save(LS.dex, dex);
    if (wasNew && lv > 0) {
      const stacked = popups.filter((p) => p.big).length;
      popups.push({ x: W / 2, y: H * 0.46 + stacked * 30, text: `図鑑に登録：${ITEMS[lv].name}`, life: 1.8, t: 0, size: 16, color: '#2c8f6a', big: true });
    }
    renderEvo();
  }

  function addScore(pts, x, y, color) {
    score += pts;
    if (score > bestScore) { bestScore = score; save(LS.best, bestScore); }
    popups.push({ x, y, text: `+${pts}`, life: 0.9, t: 0, size: 18, color });
    updateHud();
  }

  function burst(x, y, lv, count) {
    const cols = ITEMS[lv].colors.concat(['#fff6a8', '#ffffff']);
    const sp = 120 + lv * 30;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, v = sp * (0.35 + Math.random());
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.55 + Math.random() * 0.5, t: 0,
        size: 2.5 + Math.random() * (3 + lv * 0.5),
        color: cols[(Math.random() * cols.length) | 0],
        star: Math.random() < 0.55, rot: Math.random() * TAU
      });
    }
  }

  // ===== ドロップ =====
  function heldRadius() { return ITEMS[current].r; }
  function clampAim(x) { const r = heldRadius(); return Math.max(LEFT + r + 1, Math.min(RIGHT - r - 1, x)); }

  function dropNow() {
    if (gameOver || cooldown > 0) return;
    ensureAudio();
    const x = clampAim(aimX);
    const b = makeBody(current, x, DROP_Y, 0, 60);
    b.dropping = true;
    bodies.push(b);
    if (current > maxLvGame) maxLvGame = current;
    if (current === 0 && dex[0] === 0) { dex[0] = 1; save(LS.dex, dex); }
    else if (current === 0) { dex[0]++; save(LS.dex, dex); }
    sfx.drop();
    current = next;
    next = randDrop();
    cooldown = DROP_COOLDOWN;
    drawNext();
    renderEvo();
    if (!firstDropDone) { firstDropDone = true; hintEl.classList.add('hide'); }
  }

  function landingY(x, r) {
    let y = FLOOR - r;
    for (const b of bodies) {
      const dx = Math.abs(b.x - x), rs = b.r + r;
      if (dx < rs) {
        const cy = b.y - Math.sqrt(rs * rs - dx * dx);
        if (cy < y) y = cy;
      }
    }
    return y;
  }

  // ===== 入力 =====
  function toWorldX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * W;
  }
  stage.addEventListener('pointerdown', (e) => {
    if (gameOver) return;
    ensureAudio();
    aiming = true;
    aimX = toWorldX(e.clientX);
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    e.preventDefault();
  });
  stage.addEventListener('pointermove', (e) => {
    if (aiming || e.pointerType === 'mouse') aimX = toWorldX(e.clientX);
  });
  stage.addEventListener('pointerup', (e) => {
    if (!aiming) return;
    aiming = false;
    aimX = toWorldX(e.clientX);
    dropNow();
  });
  stage.addEventListener('pointercancel', () => { aiming = false; });
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('.modal.show')) return;
    if (e.key === 'ArrowLeft') { aimX -= 14; e.preventDefault(); }
    else if (e.key === 'ArrowRight') { aimX += 14; e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { dropNow(); e.preventDefault(); }
  });

  // ===== 更新 =====
  let acc = 0, last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    time += dt;
    if (!gameOver) {
      acc += dt;
      let steps = 0;
      while (acc >= SUBSTEP && steps < 12) {
        physicsStep(SUBSTEP);
        processMerges();
        acc -= SUBSTEP;
        steps++;
      }
      if (steps >= 12) acc = 0;
      if (cooldown > 0) cooldown -= dt;
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
      checkDeadline(dt);
    }
    updateEffects(dt);
    render();
    requestAnimationFrame(frame);
  }

  function checkDeadline(dt) {
    let over = false, near = false;
    for (const b of bodies) {
      if (b.age < 1.0 || b.dropping) continue;
      const top = b.y - b.r;
      if (top < DEADLINE) over = true;
      else if (top < DEADLINE + 55) near = true;
    }
    if (over) overT += dt; else overT = Math.max(0, overT - dt * 1.5);
    warnLevel = over ? 2 : near ? 1 : 0;
    if (over) {
      warnBeepT -= dt;
      if (warnBeepT <= 0) { sfx.warn(); warnBeepT = 0.5; }
    }
    if (overT >= OVER_LIMIT) endGame();
  }

  function updateEffects(dt) {
    for (const p of particles) {
      p.t += dt;
      p.vy += 380 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += dt * 6;
    }
    particles = particles.filter((p) => p.t < p.life);
    for (const p of popups) { p.t += dt; if (!p.big) p.y -= 40 * dt; }
    popups = popups.filter((p) => p.t < p.life);
    for (const r of rings) r.t += dt;
    rings = rings.filter((r) => r.t < r.life);
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
  }

  // ===== 描画 =====
  function star(c, x, y, s, rot) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s * 0.38 : s;
      const a = (i / 8) * TAU;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    ctx.setTransform(K, 0, 0, K, sx * K, sy * K);
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    // 危険ゾーンの赤み
    if (warnLevel === 2) {
      const a = 0.12 + 0.1 * Math.sin(time * 14);
      const g = ctx.createLinearGradient(0, BOX_TOP, 0, DEADLINE + 60);
      g.addColorStop(0, `rgba(255,60,60,${a + 0.1})`);
      g.addColorStop(1, 'rgba(255,60,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(LEFT, BOX_TOP, RIGHT - LEFT, DEADLINE + 60 - BOX_TOP);
    }

    // デッドライン
    ctx.save();
    let la = 0.45, lw = 2;
    if (warnLevel === 1) { la = 0.5 + 0.4 * Math.abs(Math.sin(time * 6)); lw = 2.5; }
    if (warnLevel === 2) { la = 0.6 + 0.4 * Math.abs(Math.sin(time * 12)); lw = 3.5; }
    ctx.strokeStyle = `rgba(230,40,40,${la})`;
    ctx.lineWidth = lw;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -time * 20;
    ctx.beginPath(); ctx.moveTo(LEFT, DEADLINE); ctx.lineTo(RIGHT, DEADLINE); ctx.stroke();
    ctx.restore();
    if (warnLevel === 2) {
      const remain = Math.max(0, OVER_LIMIT - overT);
      ctx.save();
      ctx.font = 'bold 15px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e62828';
      ctx.fillText(`あぶない！ ${remain.toFixed(1)}`, RIGHT - 6, DEADLINE - 6);
      ctx.restore();
    }

    // ガイド線＋持っているアイテム
    if (!gameOver) {
      const r = heldRadius();
      const x = clampAim(aimX);
      const ready = cooldown <= 0;
      const ly = landingY(x, r);
      ctx.save();
      ctx.strokeStyle = ready ? 'rgba(44,111,143,.45)' : 'rgba(44,111,143,.18)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 7]);
      ctx.beginPath(); ctx.moveTo(x, DROP_Y + r + 4); ctx.lineTo(x, ly + r); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(44,111,143,.18)';
      ellipse(ctx, x, ly + r, r * 0.7, 3); ctx.fill();
      ctx.restore();
      const spr = sprites[current];
      ctx.save();
      ctx.globalAlpha = ready ? 1 : 0.35;
      const bob = ready ? Math.sin(time * 4) * 1.5 : 0;
      ctx.translate(x, DROP_Y + bob);
      ctx.drawImage(spr.cv, -spr.worldSize / 2, -spr.worldSize / 2, spr.worldSize, spr.worldSize);
      ctx.restore();
    }

    // リング
    for (const r of rings) {
      const k = r.t / r.life;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 6 * (1 - k) + 1;
      circle(ctx, r.x, r.y, r.r + (r.max - r.r) * k);
      ctx.stroke();
      ctx.restore();
    }

    // アイテム
    for (const b of bodies) {
      const spr = sprites[b.lv];
      const s = b.r / b.tr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.ang);
      if (s < 1) ctx.scale(s, s);
      ctx.drawImage(spr.cv, -spr.worldSize / 2, -spr.worldSize / 2, spr.worldSize, spr.worldSize);
      ctx.restore();
    }

    // パーティクル
    for (const p of particles) {
      const k = p.t / p.life;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = p.color;
      if (p.star) star(ctx, p.x, p.y, p.size * (1 - k * 0.4), p.rot);
      else { circle(ctx, p.x, p.y, p.size * 0.6 * (1 - k * 0.5)); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    // ポップアップ
    for (const p of popups) {
      const k = p.t / p.life;
      const a = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
      const pop = p.big ? 1 + Math.max(0, 0.3 - p.t) * 1.5 : 1 + Math.max(0, 0.15 - p.t) * 3;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.scale(pop, pop);
      ctx.font = `900 ${p.size}px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = p.big ? 7 : 5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color === '#ffffff' ? '#e5532a' : p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }

  // ===== HUD =====
  function updateHud() {
    scoreEl.textContent = score;
    bestEl.textContent = bestScore;
  }

  function drawNext() { drawItemToCanvas(nextCanvas, next); }

  const evoCanvases = [];
  function buildEvo() {
    evoEl.innerHTML = '';
    ITEMS.forEach((it, lv) => {
      const d = document.createElement('div');
      d.className = 'evo-item';
      d.title = `${lv + 1}. ${it.name}`;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 80;
      drawItemToCanvas(cv, lv);
      const n = document.createElement('span');
      n.className = 'num';
      n.textContent = lv + 1;
      d.append(cv, n);
      evoEl.append(d);
      evoCanvases.push(d);
    });
  }
  function renderEvo() {
    let topLv = -1;
    for (const b of bodies) if (b.lv > topLv) topLv = b.lv;
    evoCanvases.forEach((d, lv) => {
      d.classList.toggle('locked', dex[lv] === 0);
      d.classList.toggle('held', lv === current);
      d.classList.toggle('top', lv === topLv && lv > 0);
    });
  }

  // ===== 図鑑 =====
  function openDex() {
    const grid = $('dexGrid');
    grid.innerHTML = '';
    let found = 0;
    ITEMS.forEach((it, lv) => {
      const got = dex[lv] > 0;
      if (got) found++;
      const card = document.createElement('div');
      card.className = 'dex-card' + (got ? '' : ' locked') + (lv === MAX_LV ? ' final' : '');
      const cv = document.createElement('canvas');
      cv.width = cv.height = 108;
      drawItemToCanvas(cv, lv, !got);
      const info = document.createElement('div');
      info.innerHTML = `<span class="no">No.${lv + 1}${lv < 5 ? '<i class="tag">落ちてくる</i>' : ''}</span>
        <span class="nm">${got ? it.name : '？？？'}</span>
        <span class="ds">${got ? it.desc : (lv === 0 ? '落とすと登録されます。' : `${ITEMS[lv - 1].name}どうしを合体させると…？`)}</span>
        ${got ? `<span class="ct">${lv === 0 ? '落とした' : '作った'}回数：${dex[lv]}</span>` : ''}`;
      card.append(cv, info);
      grid.append(card);
    });
    $('dexProgress').textContent = `発見した名物：${found} / ${ITEMS.length}　｜　ベストスコア：${bestScore}`;
    $('dexModal').classList.add('show');
  }

  // ===== ゲームオーバー =====
  function endGame() {
    if (gameOver) return;
    gameOver = true;
    aiming = false;
    sfx.over();
    const isNew = score > bestAtStart;
    if (score > bestScore) { bestScore = score; save(LS.best, bestScore); }
    updateHud();
    setTimeout(() => {
      $('resultScore').textContent = score;
      $('resultBest').textContent = bestScore;
      $('newBadge').classList.toggle('show', isNew && score > 0);
      $('resultTopName').textContent = ITEMS[maxLvGame].name;
      $('resultTopRank').textContent = `ランク ${maxLvGame + 1} / ${ITEMS.length}`;
      drawItemToCanvas($('resultIcon'), maxLvGame);
      $('resultModal').classList.add('show');
    }, 900);
  }

  // ===== ボタン =====
  function setSoundBtn() {
    const b = $('btnSound');
    b.textContent = soundOn ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(soundOn));
  }
  $('btnSound').addEventListener('click', () => {
    soundOn = !soundOn;
    save(LS.sound, soundOn);
    setSoundBtn();
    if (soundOn) { ensureAudio(); tone(784, 0.12, { type: 'triangle', vol: 0.2 }); }
  });
  $('btnDex').addEventListener('click', openDex);
  $('btnRetry').addEventListener('click', () => {
    if (gameOver || bodies.length === 0 || window.confirm('最初からやり直しますか？')) {
      $('resultModal').classList.remove('show');
      resetGame();
    }
  });
  $('btnAgain').addEventListener('click', () => {
    $('resultModal').classList.remove('show');
    ensureAudio();
    resetGame();
  });
  $('btnResultDex').addEventListener('click', openDex);
  document.querySelectorAll('[data-close]').forEach((b) => {
    b.addEventListener('click', () => $(b.dataset.close).classList.remove('show'));
  });
  $('dexModal').addEventListener('click', (e) => { if (e.target.id === 'dexModal') e.currentTarget.classList.remove('show'); });

  // ===== 起動 =====
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  setSoundBtn();
  resize();
  buildEvo();
  resetGame();
  requestAnimationFrame((t) => { last = t; frame(t); });

  // デバッグ用（ブラウザ確認向け）
  window.__d12 = { get bodies() { return bodies; }, get score() { return score; }, dropAt(x) { aimX = x; cooldown = 0; dropNow(); }, items: ITEMS, drawItemToCanvas, end: () => endGame() };
})();
