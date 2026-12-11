/* =========================================================
   Day 06 — AI NEWS ANCHOR
   実写リップシンク・AIニューススタジオ
   Canvas / Web Speech API / Web Audio API（外部ライブラリなし）
   ========================================================= */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const W = 1280;
  const H = 720;
  const canvas = $('#studio');
  const ctx = canvas.getContext('2d');
  const wave = $('#wave');
  const wctx = wave.getContext('2d');
  const DEBUG = /[?&]debug/.test(location.search);

  /* ---------------------------------------------------------
     1. 実写画像のランドマーク（画像全体に対する比率）
     --------------------------------------------------------- */
  const LM = {
    mouth: { x: 0.5, y: 0.3392, w: 0.0395, top: 0.3322, bot: 0.3545 },
    eyes: [
      { x: 0.4779, y: 0.2509, w: 0.0185, h: 0.0118 },
      { x: 0.5240, y: 0.2519, w: 0.0185, h: 0.0118 },
    ],
    person: { x0: 0.30, x1: 0.70, y0: 0.05, y1: 0.98 },
  };
  const VIEW = { zoom: 1.28, cx: 0.5, cy: 0.44 }; // 放送カメラの寄り
  const PAD = 8; // 呼吸の揺れでも端が見えないよう少し大きく描く

  const img = new Image();
  let imgOk = false;
  let geo = null;

  img.onload = () => {
    try {
      buildGeometry();
      imgOk = true;
    } catch (e) {
      console.warn(e);
      imgOk = false;
      $('#fallbackNote').hidden = false;
    }
  };
  img.onerror = () => {
    imgOk = false;
    $('#fallbackNote').hidden = false;
  };
  img.src = 'anchor.jpg';

  function buildGeometry() {
    const IW = img.naturalWidth;
    const IH = img.naturalHeight;
    let sw = IW / VIEW.zoom;
    let sh = (sw * H) / W;
    if (sh > IH) { sh = IH; sw = (sh * W) / H; }
    const sx = clamp(VIEW.cx * IW - sw / 2, 0, IW - sw);
    const sy = clamp(VIEW.cy * IH - sh / 2, 0, IH - sh);
    const kx = (W + PAD * 2) / sw;
    const ky = (H + PAD * 2) / sh;
    const X = (nx) => -PAD + (nx * IW - sx) * kx;
    const Y = (ny) => -PAD + (ny * IH - sy) * ky;

    geo = { IW, IH, sx, sy, sw, sh, kx, ky, X, Y };
    geo.toSrcX = (cx) => sx + (cx + PAD) / kx;
    geo.toSrcY = (cy) => sy + (cy + PAD) / ky;

    const m = LM.mouth;
    const mw = m.w * IW * kx;
    geo.mouth = { x: X(m.x), y: Y(m.y), w: mw, top: Y(m.top), bot: Y(m.bot) };
    geo.eyes = LM.eyes.map((e) => ({ x: X(e.x), y: Y(e.y), w: e.w * IW * kx, h: e.h * IH * ky }));

    const p = LM.person;
    geo.person = makeLayer(X(p.x0), Y(p.y0), X(p.x1) - X(p.x0), Y(p.y1) - Y(p.y0), 'person');
    geo.jaw = makeLayer(geo.mouth.x - mw * 1.05, geo.mouth.y, mw * 2.1, mw * 1.25, 'jaw');
    geo.upper = makeLayer(geo.mouth.x - mw * 1.0, geo.mouth.y - mw * 0.45, mw * 2.0, mw * 0.45, 'upper');
    geo.lids = geo.eyes.map((e) =>
      makeLayer(e.x - e.w * 0.75, e.y - e.h * 1.9, e.w * 1.5, e.h * 1.1, 'plain')
    );
    geo.vignette = makeVignette();
  }

  // 画像の一部を切り出し、ふちをなめらかにぼかしたレイヤーを作る（getImageData不要＝file://でも動作）
  function makeLayer(x, y, w, h, kind) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    const g = c.getContext('2d');
    g.drawImage(img, geo.toSrcX(x), geo.toSrcY(y), w / geo.kx, h / geo.ky, 0, 0, c.width, c.height);
    if (kind !== 'plain') {
      g.globalCompositeOperation = 'destination-in';
      g.save();
      let cx, cy, r, sy, inner;
      if (kind === 'person') { cx = c.width / 2; cy = c.height / 2; r = c.width / 2; sy = c.height / c.width; inner = 0.72; }
      else if (kind === 'jaw') { cx = c.width / 2; cy = 0; r = c.width / 2; sy = c.height / r; inner = 0.5; }
      else { cx = c.width / 2; cy = c.height; r = c.width / 2; sy = c.height / r; inner = 0.5; }
      g.translate(cx, cy);
      g.scale(1, sy);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(inner, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(-r * 2, -r * 2 / sy, r * 4, (r * 4) / sy);
      g.restore();
    }
    return { c, x, y, w: c.width, h: c.height };
  }

  function makeVignette() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, W * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(2,6,20,0.55)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    return c;
  }

  /* ---------------------------------------------------------
     2. 口の形（母音ビゼーム）とタイムライン
     --------------------------------------------------------- */
  const SHAPES = {
    a: { open: 1.0, wide: 1.0 },
    i: { open: 0.32, wide: 1.16 },
    u: { open: 0.38, wide: 0.74 },
    e: { open: 0.62, wide: 1.1 },
    o: { open: 0.78, wide: 0.8 },
    n: { open: 0.06, wide: 0.95 },
    pause: { open: 0, wide: 1 },
  };
  const KANA_ROWS = {
    a: 'あかさたなはまやらわがざだばぱぁゃゎ',
    i: 'いきしちにひみりぎじぢびぴぃ',
    u: 'うくすつぬふむゆるぐずづぶぷぅゅゔ',
    e: 'えけせてねへめれげぜでべぺぇ',
    o: 'おこそとのほもよろをごぞどぼぽぉょ',
  };
  const KANA = {};
  for (const [v, row] of Object.entries(KANA_ROWS)) {
    for (const ch of row) {
      KANA[ch] = v;
      KANA[String.fromCharCode(ch.charCodeAt(0) + 0x60)] = v; // カタカナ
    }
  }
  const SMALL = 'ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ';
  const LATIN = { a: 'e', b: 'i', c: 'i', d: 'i', e: 'i', f: 'u', g: 'i', h: 'i', i: 'a', j: 'e', k: 'e', l: 'u', m: 'u', n: 'u', o: 'o', p: 'i', q: 'u', r: 'a', s: 'u', t: 'i', u: 'u', v: 'i', w: 'u', x: 'u', y: 'a', z: 'e' };
  const VOWELS = ['a', 'i', 'u', 'e', 'o'];
  const BASE_MORA = 0.122; // 秒（rate 1.0 のとき）

  function buildTimeline(text, rate) {
    const items = [];
    const base = BASE_MORA / rate;
    let t = 0;
    const push = (i, v, d) => { items.push({ i, v, t, d }); t += d; };
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if ('、，,・'.includes(ch)) push(i, 'pause', 0.24 / rate);
      else if ('。．.！!？?…'.includes(ch)) push(i, 'pause', 0.34 / rate);
      else if (' 　「」『』（）()"\''.includes(ch)) push(i, 'pause', 0.03);
      else if (ch === 'ー' || ch === '～' || ch === '〜') { if (items.length) { items[items.length - 1].d += base; t += base; } }
      else if (ch === 'っ' || ch === 'ッ') push(i, 'n', base * 0.8);
      else if (ch === 'ん' || ch === 'ン') push(i, 'n', base);
      else if (SMALL.includes(ch)) { if (items.length) items[items.length - 1].v = KANA[ch] || 'a'; }
      else if (KANA[ch]) push(i, KANA[ch], base);
      else if (/[0-9０-９]/.test(ch)) { push(i, VOWELS[(ch.charCodeAt(0) * 3) % 5], base); push(i, VOWELS[(ch.charCodeAt(0) * 7) % 5], base); }
      else if (/[a-zA-Z]/.test(ch)) push(i, LATIN[ch.toLowerCase()] || 'a', base * 0.9);
      else if (/[一-鿿㐀-䶿々]/.test(ch)) {
        const c = ch.charCodeAt(0);
        push(i, VOWELS[c % 5], base);
        push(i, VOWELS[(c >> 3) % 5], base);
      } else push(i, 'a', base * 0.6);
    }
    return { items, total: t };
  }

  function chunkSentence(text) {
    // 字幕テロップ用：読点で区切り、1行に収まる長さにまとめる
    const parts = text.split(/(?<=[、，])/);
    const chunks = [];
    let cur = '';
    let start = 0;
    let pos = 0;
    for (const p of parts) {
      if (cur && (cur + p).length > 28) {
        chunks.push({ text: cur, start });
        start = pos;
        cur = '';
      }
      cur += p;
      pos += p.length;
    }
    if (cur) chunks.push({ text: cur, start });
    // さらに長すぎる塊は強制分割
    const out = [];
    for (const c of chunks) {
      if (c.text.length <= 34) { out.push(c); continue; }
      for (let k = 0; k < c.text.length; k += 30) out.push({ text: c.text.slice(k, k + 30), start: c.start + k });
    }
    return out;
  }

  /* ---------------------------------------------------------
     3. アニメーション状態
     --------------------------------------------------------- */
  const face = {
    open: 0, wide: 1,          // 現在の口
    tOpen: 0, tWide: 1,        // 目標
    blink: 0, nextBlink: 1.5, blinkT: -1, doubleBlink: false,
    energy: 0,
  };

  if (DEBUG) window.__face = face;

  const live = {
    id: 0,
    state: 'idle', // idle | jingle | speaking | ending
    paused: false,
    segments: [],
    seg: -1,
    timeline: null,
    chunks: [],
    chunkIdx: -1,
    elapsed: 0,
    clockOn: false,
    simulated: false,
    cal: 1,
    utter: null,
    pendingNext: null,
    title: '',
    tag: '',
    style: 'evening',
  };

  function updateFace(dt, now) {
    // ---- 口の目標値
    if (live.state === 'speaking' && live.clockOn && !live.paused && live.timeline) {
      const el = live.elapsed / live.cal;
      const items = live.timeline.items;
      let it = null;
      if (el <= live.timeline.total) {
        // 二分探索
        let lo = 0, hi = items.length - 1;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (items[mid].t <= el) lo = mid; else hi = mid - 1;
        }
        it = items[lo];
      }
      if (it) {
        const p = clamp((el - it.t) / it.d, 0, 1);
        const s = SHAPES[it.v];
        const env = it.v === 'pause' ? 0 : 0.55 + 0.45 * Math.sin(Math.PI * p);
        face.tOpen = s.open * env * (0.82 + 0.18 * Math.sin(now * 0.013));
        face.tWide = s.wide;
        updateCaption(it.i);
      } else if (!live.simulated) {
        // 推定より発話が長い場合：自然なおしゃべり運動を継続
        const k = Math.floor(now / 120);
        const v = VOWELS[(k * 7 + 3) % 5];
        const p = (now % 120) / 120;
        face.tOpen = SHAPES[v].open * (0.5 + 0.4 * Math.sin(Math.PI * p));
        face.tWide = SHAPES[v].wide;
      } else {
        face.tOpen = 0; face.tWide = 1;
      }
    } else if (face.hold) {
      face.tOpen = face.hold.open; face.tWide = face.hold.wide;
    } else {
      face.tOpen = 0;
      face.tWide = 1;
    }
    const k = 1 - Math.exp(-dt * 22);
    face.open = lerp(face.open, face.tOpen, k);
    face.wide = lerp(face.wide, face.tWide, 1 - Math.exp(-dt * 16));
    face.energy = lerp(face.energy, face.tOpen, 1 - Math.exp(-dt * 12));

    // ---- まばたき
    face.nextBlink -= dt;
    if (face.blinkT < 0 && face.nextBlink <= 0) {
      face.blinkT = 0;
      face.doubleBlink = Math.random() < 0.18;
    }
    if (face.blinkT >= 0) {
      face.blinkT += dt;
      const T = face.blinkT;
      const close = 0.07, hold = 0.04, open = 0.1;
      if (T < close) face.blink = T / close;
      else if (T < close + hold) face.blink = 1;
      else if (T < close + hold + open) face.blink = 1 - (T - close - hold) / open;
      else {
        face.blink = 0;
        face.blinkT = -1;
        if (face.doubleBlink) { face.doubleBlink = false; face.nextBlink = 0.12; }
        else face.nextBlink = 2.4 + Math.random() * 3.6;
      }
    }
  }

  /* ---------------------------------------------------------
     4. 描画
     --------------------------------------------------------- */
  function drawPhotoScene(breath) {
    ctx.drawImage(img, geo.sx, geo.sy, geo.sw, geo.sh, -PAD, -PAD, W + PAD * 2, H + PAD * 2);
    ctx.save();
    ctx.translate(0, breath);
    const P = geo.person;
    ctx.drawImage(P.c, P.x, P.y);
    drawMouth();
    drawEyes();
    ctx.restore();
    ctx.drawImage(geo.vignette, 0, 0);
    if (DEBUG && /debug=box/.test(location.search)) drawDebug();
  }

  function drawWarp(L, disp, anchorTop, xs) {
    const strip = 2;
    const dw = L.w * xs;
    const dx = L.x + (L.w - dw) / 2;
    for (let y = 0; y < L.h; y += strip) {
      const s = y / L.h;
      const f = anchorTop ? 0.5 * (1 + Math.cos(Math.PI * s)) : 0.5 * (1 - Math.cos(Math.PI * s));
      const hh = Math.min(strip, L.h - y);
      ctx.drawImage(L.c, 0, y, L.w, hh, dx, L.y + y + disp * f, dw, hh + 0.8);
    }
  }

  function drawMouth() {
    const m = geo.mouth;
    const lipH = m.bot - m.top;
    const gap = face.open * lipH * 0.78;
    if (gap < 0.35) return;
    const up = gap * 0.22;
    const down = gap - up;
    const xs = 1 + (face.wide - 1) * 0.45;
    const rx = m.w * 0.43 * face.wide;

    // 口内（レンズ形）
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(m.x - rx, m.y);
    ctx.quadraticCurveTo(m.x, m.y - up * 2.1, m.x + rx, m.y);
    ctx.quadraticCurveTo(m.x, m.y + down * 2.1, m.x - rx, m.y);
    ctx.closePath();
    ctx.clip();
    const grad = ctx.createRadialGradient(m.x, m.y + down * 0.4, 0, m.x, m.y, rx);
    grad.addColorStop(0, '#16050a');
    grad.addColorStop(0.6, '#2c0b10');
    grad.addColorStop(1, '#5c1d22');
    ctx.fillStyle = grad;
    ctx.fillRect(m.x - rx - 2, m.y - up - 2, rx * 2 + 4, gap + 6);
    // 上の歯
    const teeth = clamp((face.open - 0.22) * 2.4, 0, 1);
    if (teeth > 0) {
      const tg = ctx.createLinearGradient(0, m.y - up, 0, m.y - up + gap * 0.42);
      tg.addColorStop(0, `rgba(226,214,204,${0.78 * teeth})`);
      tg.addColorStop(1, `rgba(150,120,112,${0.5 * teeth})`);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y - up, rx * 0.66, gap * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 舌
    const tongue = clamp((face.open - 0.45) * 2, 0, 1);
    if (tongue > 0) {
      ctx.fillStyle = `rgba(160,62,70,${0.7 * tongue})`;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + down * 1.05, rx * 0.6, gap * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 上唇を少し持ち上げ、下唇＋あごを下げる
    drawWarp(geo.upper, -up, false, xs);
    drawWarp(geo.jaw, down, true, xs);

    // 唇の内側の陰影
    ctx.save();
    ctx.strokeStyle = `rgba(60,16,20,${clamp(gap / 6, 0, 0.45)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(m.x - rx, m.y);
    ctx.quadraticCurveTo(m.x, m.y - up * 2.1, m.x + rx, m.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawEyes() {
    const b = face.blink;
    if (b <= 0.02) return;
    geo.eyes.forEach((e, idx) => {
      const lid = geo.lids[idx];
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, e.w * 0.62, e.h * 0.85, 0, 0, Math.PI * 2);
      ctx.clip();
      const top = e.y - e.h * 0.95;
      const lidH = b * e.h * 1.85;
      // まぶたの肌を引き下ろす
      ctx.drawImage(lid.c, 0, 0, lid.w, lid.h, e.x - e.w * 0.75, top, e.w * 1.5, lidH);
      ctx.restore();
      // まつげのライン
      const edge = top + lidH;
      ctx.save();
      ctx.strokeStyle = `rgba(48,30,28,${0.55 * b})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const half = e.w * 0.58;
      ctx.moveTo(e.x - half, e.y + (edge - e.y) * 0.3);
      ctx.quadraticCurveTo(e.x, edge + e.h * 0.25 * b, e.x + half, e.y + (edge - e.y) * 0.3);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawDebug() {
    ctx.save();
    ctx.strokeStyle = '#0f0';
    ctx.lineWidth = 1;
    const m = geo.mouth;
    ctx.strokeRect(m.x - m.w / 2, m.top, m.w, m.bot - m.top);
    ctx.beginPath(); ctx.moveTo(m.x - m.w, m.y); ctx.lineTo(m.x + m.w, m.y); ctx.stroke();
    geo.eyes.forEach((e) => { ctx.beginPath(); ctx.ellipse(e.x, e.y, e.w / 2, e.h / 2, 0, 0, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
  }

  // ---- 画像が読めない時のスタジオイラスト
  function drawFallbackScene(breath, now) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c1a3a');
    bg.addColorStop(1, '#050a16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // 背景モニター（世界地図風グリッド）
    ctx.save();
    ctx.fillStyle = 'rgba(37,99,235,0.18)';
    ctx.fillRect(80, 70, 460, 300);
    ctx.fillRect(760, 90, 440, 270);
    ctx.strokeStyle = 'rgba(56,189,248,0.25)';
    ctx.lineWidth = 1;
    for (let x = 80; x <= 540; x += 46) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, 370); ctx.stroke(); }
    for (let y = 70; y <= 370; y += 30) { ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(540, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(56,189,248,0.35)';
    for (let i = 0; i < 40; i++) {
      const x = 790 + ((i * 97) % 380), y = 120 + ((i * 53) % 210);
      ctx.beginPath(); ctx.arc(x, y, 6 + (i % 4) * 3, 0, Math.PI * 2); ctx.fill();
    }
    // 光のスイープ
    const sw = ((now / 30) % (W + 400)) - 200;
    const lg = ctx.createLinearGradient(sw - 120, 0, sw + 120, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // アナウンサー
    ctx.save();
    ctx.translate(0, breath);
    const cx = W / 2;
    // 髪（後ろ）
    ctx.fillStyle = '#1a1414';
    ctx.beginPath(); ctx.ellipse(cx, 250, 112, 150, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 112, 250, 224, 120);
    // 体
    ctx.fillStyle = '#1c2a4a';
    ctx.beginPath();
    ctx.moveTo(cx - 250, H); ctx.quadraticCurveTo(cx - 240, 420, cx - 70, 395);
    ctx.lineTo(cx + 70, 395); ctx.quadraticCurveTo(cx + 240, 420, cx + 250, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f1e6d6';
    ctx.beginPath(); ctx.moveTo(cx - 55, 395); ctx.lineTo(cx, 520); ctx.lineTo(cx + 55, 395); ctx.closePath(); ctx.fill();
    // 首・顔
    ctx.fillStyle = '#e8c3a6';
    ctx.fillRect(cx - 32, 320, 64, 85);
    ctx.beginPath(); ctx.ellipse(cx, 250, 86, 108, 0, 0, Math.PI * 2); ctx.fill();
    // 前髪
    ctx.fillStyle = '#1a1414';
    ctx.beginPath(); ctx.ellipse(cx - 20, 168, 98, 48, -0.25, 0, Math.PI * 2); ctx.fill();
    // 目
    const eh = 9 * (1 - face.blink * 0.92);
    ctx.fillStyle = '#2a1a16';
    [-34, 34].forEach((dx) => { ctx.beginPath(); ctx.ellipse(cx + dx, 245, 11, Math.max(0.8, eh), 0, 0, Math.PI * 2); ctx.fill(); });
    // 口
    const mo = face.open * 18;
    const mw = 26 * face.wide;
    ctx.fillStyle = '#7a2a30';
    ctx.beginPath(); ctx.ellipse(cx, 305 + mo / 3, mw, Math.max(2.2, mo / 1.6 + 2), 0, 0, Math.PI * 2); ctx.fill();
    if (mo > 3) { ctx.fillStyle = '#2a0b0f'; ctx.beginPath(); ctx.ellipse(cx, 305 + mo / 3, mw * 0.8, mo / 2, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();

    // デスク
    const dg = ctx.createLinearGradient(0, 560, 0, H);
    dg.addColorStop(0, '#3a2a1e');
    dg.addColorStop(1, '#1a120c');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.moveTo(0, 600); ctx.quadraticCurveTo(W / 2, 540, W, 600); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(56,189,248,0.5)';
    ctx.fillRect(0, 596, W, 2);
  }

  // ---- 音声波形
  let analyser = null;
  let analyserData = null;
  let jingleUntil = 0;
  function drawWave(now) {
    const w = wave.width, h = wave.height;
    wctx.clearRect(0, 0, w, h);
    // グリッド
    wctx.strokeStyle = 'rgba(148,163,184,0.12)';
    wctx.lineWidth = 1;
    for (let x = 0; x < w; x += 30) { wctx.beginPath(); wctx.moveTo(x, 0); wctx.lineTo(x, h); wctx.stroke(); }
    wctx.beginPath(); wctx.moveTo(0, h / 2); wctx.lineTo(w, h / 2); wctx.stroke();

    const N = 90;
    const values = new Array(N);
    const usingJingle = analyser && performance.now() < jingleUntil;
    if (usingJingle) {
      analyser.getByteFrequencyData(analyserData);
      for (let i = 0; i < N; i++) {
        const idx = Math.floor((i / N) * analyserData.length * 0.6);
        values[i] = analyserData[idx] / 255;
      }
    } else {
      const e = face.energy;
      const t = now / 1000;
      for (let i = 0; i < N; i++) {
        const x = i / N;
        const env = Math.sin(Math.PI * x) ** 0.7;
        const osc = 0.5 + 0.5 * Math.sin(x * 26 + t * 9) * Math.sin(x * 9 - t * 5.3) + 0.25 * Math.sin(x * 61 + t * 17);
        values[i] = clamp(0.03 + e * env * (0.45 + 0.6 * osc) + Math.random() * 0.04 * (e + 0.2), 0, 1);
      }
    }
    const bw = w / N;
    const grad = wctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.5, '#a5f3fc');
    grad.addColorStop(1, '#38BDF8');
    wctx.fillStyle = grad;
    wctx.shadowColor = 'rgba(56,189,248,0.8)';
    wctx.shadowBlur = 8;
    for (let i = 0; i < N; i++) {
      const bh = Math.max(2, values[i] * (h - 8));
      wctx.fillRect(i * bw + 1.5, (h - bh) / 2, bw - 3, bh);
    }
    wctx.shadowBlur = 0;
  }

  // ---- メインループ
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (live.clockOn && !live.paused) live.elapsed += dt;
    updateFace(dt, now);
    if (live.state === 'speaking' && live.simulated && live.clockOn && !live.paused && live.timeline &&
        live.elapsed >= live.timeline.total) {
      live.clockOn = false;
      const id = live.id;
      const seg = live.seg;
      setTimeout(() => { if (id === live.id) nextSegment(seg + 1); }, 200);
    }
    // 呼吸：4.2秒周期で上下 1.4px
    const breath = Math.sin((now / 1000) * ((2 * Math.PI) / 4.2)) * 1.4 + Math.sin(now / 1700) * 0.3;
    if (imgOk && geo) drawPhotoScene(breath);
    else drawFallbackScene(breath, now);
    drawWave(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------------------------------------------------------
     5. 時計
     --------------------------------------------------------- */
  const pad2 = (n) => String(n).padStart(2, '0');
  function tickClock() {
    const d = new Date();
    $('#clock').textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------------------------------------------------------
     6. ニュース原稿の自動構成
     --------------------------------------------------------- */
  const STYLES = {
    evening: { ja: 'イブニング報道ニュース', en: 'EVENING NEWS', pitch: 0.95, rate: 0.95 },
    morning: { ja: 'モーニング情報番組', en: 'MORNING SHOW', pitch: 1.15, rate: 1.08 },
    radio: { ja: '深夜のラジオ＆ポッドキャスト', en: 'MIDNIGHT RADIO', pitch: 0.9, rate: 0.88 },
  };

  const SAMPLES = {
    mine: '今日は朝から近所のパン屋さんに行って、焼きたてのクロワッサンを買った。帰り道に古い友人とばったり会って、30分も立ち話をしてしまった。何気ない一日だったけれど、とても嬉しい出来事だった。',
    weather: '今日は朝から冷たい北風が吹いていて、すっかり冬らしい空気になった。夕方には街路樹のイルミネーションが点灯し、多くの人が足を止めて写真を撮っていた。週末はさらに冷え込む見込みなので、温かい服装で出かけたい。',
    challenge: '100日チャレンジは今日で6日目を迎えた。今回はAIアナウンサーがニュースを読み上げるアプリを作った。口の動きと音声を合わせる仕組みに苦労したが、毎日少しずつ形にできている手応えがある。',
  };
  const SAMPLE_TITLES = {
    mine: '焼きたてクロワッサンと旧友との再会',
    weather: '冬の到来　街にイルミネーション点灯',
    challenge: '100日チャレンジ　6日目に到達',
  };

  const TAGS = [
    { re: /天気|雨|晴|雪|風|気温|寒|暑|季節|桜|紅葉|台風|冬|夏|春|秋|イルミネーション/, tag: '天気・季節' },
    { re: /チャレンジ|日目|進捗|アプリ|開発|プログラム|学習|勉強|AI/, tag: '特集' },
    { re: /食|パン|カフェ|ランチ|料理|ラーメン|スイーツ|ケーキ/, tag: 'グルメ' },
    { re: /試合|勝|優勝|野球|サッカー|マラソン|運動/, tag: 'スポーツ' },
    { re: /旅|観光|電車|駅|空港/, tag: 'おでかけ' },
  ];

  function detectTag(text) {
    for (const t of TAGS) if (t.re.test(text)) return t.tag;
    return 'くらし';
  }

  function splitSentences(text) {
    return text
      .replace(/\r/g, '')
      .split(/(?<=[。！？!?])|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const stripEnd = (s) => s.replace(/[。．.！!？?\s]+$/, '');

  function makeTitle(text) {
    const first = stripEnd(splitSentences(text)[0] || '');
    let t = first.replace(/^(今日は|きょうは|昨日は|今朝は|今夜は|本日は|先日)、?/, '');
    if (t.length > 22) {
      const cut = t.split('、')[0];
      t = cut.length >= 6 ? cut : t.slice(0, 20);
    }
    t = t.replace(/て$/, 'た').replace(/で$/, 'だ');
    if (t.length > 24) t = t.slice(0, 22) + '…';
    return t;
  }

  const SUBJECT = { evening: '投稿者の方', morning: '投稿者さん', radio: 'リスナーさん' };

  function convertSentence(s, style, isLast) {
    let body = stripEnd(s);
    if (!body) return '';
    body = body.replace(/^(私|わたし|僕|ぼく|俺|おれ|自分)(は|が)/, `${SUBJECT[style]}$2`);
    body = body.replace(/(私|わたし|僕|ぼく|俺)(の)/g, `${SUBJECT[style]}$2`);
    const polite = /(です|ます|でした|ました|ません|でしょう)$/.test(body);
    const nounDa = /[^ん]だ$/.test(body) && !/(んだ|いだ|った|うだ)$/.test(body);
    const noun = /[一-鿿゠-ヿA-Za-z0-9]$/.test(body);
    const base = nounDa ? body.slice(0, -1) : body;

    if (style === 'evening') {
      if (polite) return body + '。';
      if (isLast) return (nounDa || noun ? base + 'だ' : base) + 'と伝えられています。';
      if (nounDa || noun) return base + 'とのことです。';
      return body + 'ということです。';
    }
    if (style === 'morning') {
      if (polite) return body + '！';
      if (nounDa || noun) return base + 'なんです！';
      return body + 'んです！';
    }
    // radio
    if (polite) return body + '。';
    if (nounDa || noun) return base + 'だそうです。';
    return body + 'そうです。';
  }

  function buildScript(text, style, title) {
    const d = new Date();
    const md = `${d.getMonth() + 1}月${d.getDate()}日`;
    const wd = '日月火水木金土'[d.getDay()];
    const sentences = splitSentences(text);
    const body = sentences.map((s, i) => convertSentence(s, style, i === sentences.length - 1)).filter(Boolean);
    const t = title || makeTitle(text) || '今日の話題';
    let lines = [];
    if (style === 'evening') {
      lines = [
        `こんばんは。${md}、イブニングニュースの時間です。`,
        `次のニュースです。「${t}」についてお伝えします。`,
        ...body,
        'この話題、今後も引き続き注目が集まりそうです。',
        '以上、イブニングニュースでした。穏やかな夜をお過ごしください。',
      ];
    } else if (style === 'morning') {
      lines = [
        `おはようございます！${md}、${wd}曜日の朝です。`,
        `続いてのトピックはこちらです！「${t}」！`,
        ...body,
        'なんだか元気をもらえるニュースですね！',
        '今日も素敵な一日になりますように。いってらっしゃい！',
      ];
    } else {
      lines = [
        'こんばんは、静かな夜のひととき、いかがお過ごしでしょうか。',
        `今夜は、こんな話題をお届けします。テーマは「${t}」。`,
        ...body,
        '日々の小さな出来事にこそ、物語があるのかもしれませんね。',
        'それでは、また次の夜にお会いしましょう。おやすみなさい。',
      ];
    }
    return lines.join('\n');
  }

  /* ---------------------------------------------------------
     7. UI 連携
     --------------------------------------------------------- */
  const sourceText = $('#sourceText');
  const headlineInput = $('#headlineInput');
  const scriptText = $('#scriptText');
  let headlineTouched = false;

  const currentStyle = () => document.querySelector('input[name="style"]:checked').value;

  function regenerate() {
    const text = sourceText.value.trim();
    if (!headlineTouched) headlineInput.value = text ? makeTitle(text) : '';
    scriptText.value = text ? buildScript(text, currentStyle(), headlineInput.value.trim()) : '';
    applyStyleLabels();
  }

  function applyStyleLabels() {
    const st = STYLES[currentStyle()];
    if (live.state === 'idle') $('#programName').textContent = st.ja;
  }

  sourceText.addEventListener('input', regenerate);
  headlineInput.addEventListener('input', () => {
    headlineTouched = headlineInput.value.trim() !== '';
    const text = sourceText.value.trim();
    if (text) scriptText.value = buildScript(text, currentStyle(), headlineInput.value.trim());
  });
  document.querySelectorAll('input[name="style"]').forEach((r) =>
    r.addEventListener('change', () => {
      const st = STYLES[r.value];
      setSlider('pitch', st.pitch);
      setSlider('rate', st.rate);
      regenerate();
    })
  );
  document.querySelectorAll('[data-sample]').forEach((b) =>
    b.addEventListener('click', () => {
      const key = b.dataset.sample;
      sourceText.value = SAMPLES[key];
      headlineInput.value = SAMPLE_TITLES[key];
      headlineTouched = true;
      regenerate();
    })
  );

  function setSlider(id, v) {
    const el = $('#' + id);
    el.value = v;
    $('#' + id + 'Out').textContent = Number(v).toFixed(2);
  }
  ['pitch', 'rate', 'volume'].forEach((id) => {
    const el = $('#' + id);
    el.addEventListener('input', () => { $('#' + id + 'Out').textContent = Number(el.value).toFixed(2); });
  });

  // ---- 音声一覧
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const voiceSelect = $('#voiceSelect');
  let voices = [];
  function loadVoices() {
    if (!synth) {
      voiceSelect.innerHTML = '<option>音声合成に非対応のブラウザです</option>';
      voiceSelect.disabled = true;
      $('#ttsNote').textContent = 'このブラウザは音声読み上げに対応していないため、字幕と口パクのみで放送します。';
      return;
    }
    const all = synth.getVoices();
    const ja = all.filter((v) => /^ja/i.test(v.lang));
    voices = ja.length ? ja : all;
    const prev = voiceSelect.value;
    voiceSelect.innerHTML = '';
    if (!voices.length) {
      voiceSelect.innerHTML = '<option value="">（標準の音声）</option>';
      return;
    }
    voices.forEach((v, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = `${v.name}（${v.lang}）${v.localService ? '' : ' ☁'}`;
      voiceSelect.appendChild(o);
    });
    if (prev && voices[Number(prev)]) voiceSelect.value = prev;
    $('#ttsNote').textContent = ja.length
      ? ''
      : '日本語(ja-JP)の音声が見つかりませんでした。OSの設定で日本語音声を追加すると、より自然に読み上げます。';
  }
  loadVoices();
  if (synth && 'onvoiceschanged' in synth) synth.addEventListener('voiceschanged', loadVoices);

  /* ---------------------------------------------------------
     8. Web Audio：オープニング・ジングル
     --------------------------------------------------------- */
  let actx = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      analyser = actx.createAnalyser();
      analyser.fftSize = 512;
      analyserData = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function bell(ac, out, midi, t, dur, gain, bright = 1) {
    const f = NOTE(midi);
    const partials = [[1, 1], [2.0, 0.35 * bright], [2.76, 0.22 * bright], [5.4, 0.08 * bright]];
    partials.forEach(([mul, g]) => {
      const o = ac.createOscillator();
      const v = ac.createGain();
      o.type = 'sine';
      o.frequency.value = f * mul;
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(gain * g, t + 0.008);
      v.gain.exponentialRampToValueAtTime(0.0001, t + dur / (mul > 1 ? mul * 0.7 : 1));
      o.connect(v).connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  function pad(ac, out, midis, t, dur, gain, type = 'sawtooth') {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(400, t);
    lp.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.4);
    lp.Q.value = 0.7;
    const v = ac.createGain();
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(gain, t + 0.25);
    v.gain.setValueAtTime(gain, t + dur * 0.6);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(v).connect(out);
    midis.forEach((m, i) => {
      [-6, 6].forEach((det) => {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = NOTE(m);
        o.detune.value = det + i;
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.05);
      });
    });
  }

  function whoosh(ac, out, t, dur, gain) {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(5000, t + dur);
    const v = ac.createGain();
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(gain, t + dur * 0.8);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(v).connect(out);
    src.start(t);
  }

  function boom(ac, out, t, gain) {
    const o = ac.createOscillator();
    const v = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.5);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    o.connect(v).connect(out);
    o.start(t);
    o.stop(t + 0.9);
  }

  // 戻り値：ジングルの長さ（秒）
  function playJingle(style, ending = false) {
    const ac = audio();
    if (!ac) return 0;
    const out = ac.createGain();
    out.gain.value = 0.55 * Number($('#volume').value || 1);
    out.connect(analyser);
    const t = ac.currentTime + 0.05;
    let len;
    if (ending) {
      [72, 76, 79, 84].forEach((m, i) => bell(ac, out, m, t + i * 0.09, 1.4, 0.16));
      len = 1.5;
    } else if (style === 'morning') {
      whoosh(ac, out, t, 0.45, 0.12);
      const arp = [72, 76, 79, 83, 86, 88];
      arp.forEach((m, i) => bell(ac, out, m, t + 0.4 + i * 0.09, 0.9, 0.17, 1.2));
      pad(ac, out, [60, 64, 67, 71, 74], t + 0.95, 1.7, 0.035, 'square');
      [84, 88, 91].forEach((m) => bell(ac, out, m, t + 1.0, 1.8, 0.12, 1.3));
      boom(ac, out, t + 0.95, 0.4);
      len = 2.7;
    } else if (style === 'radio') {
      const seq = [[62, 0], [69, 0.35], [72, 0.7], [76, 1.05]];
      seq.forEach(([m, dt]) => bell(ac, out, m, t + dt, 2.4, 0.15, 0.5));
      pad(ac, out, [50, 57, 64, 69], t + 0.2, 3.0, 0.025, 'triangle');
      len = 3.1;
    } else {
      // evening：報道らしい緊張感のある電子チャイム和音
      whoosh(ac, out, t, 0.6, 0.14);
      boom(ac, out, t + 0.6, 0.55);
      [67, 72, 76, 79].forEach((m, i) => bell(ac, out, m, t + 0.6 + i * 0.12, 1.2, 0.18));
      pad(ac, out, [48, 55, 60, 64, 71], t + 1.1, 1.8, 0.04);
      [72, 76, 79, 84].forEach((m) => bell(ac, out, m, t + 1.15, 2.0, 0.12));
      boom(ac, out, t + 1.15, 0.5);
      len = 2.9;
    }
    jingleUntil = performance.now() + len * 1000 + 200;
    return len;
  }

  /* ---------------------------------------------------------
     9. 放送制御
     --------------------------------------------------------- */
  const lamp = $('#onairLamp');
  const lampText = $('#lampText');
  const caption = $('#caption');
  const btnOnAir = $('#btnOnAir');
  const btnPause = $('#btnPause');
  const btnStop = $('#btnStop');

  function setLamp(mode) {
    lamp.classList.toggle('is-live', mode === 'live');
    lamp.classList.toggle('is-paused', mode === 'paused');
    lampText.textContent = mode === 'live' ? 'ON AIR' : mode === 'paused' ? 'PAUSED' : 'STANDBY';
    $('#screen').classList.toggle('is-live', mode === 'live');
  }

  function setCaption(text) {
    if (caption.textContent === text) return;
    caption.textContent = text;
    caption.classList.remove('swap');
    void caption.offsetWidth;
    caption.classList.add('swap');
  }

  function updateCaption(charIndex) {
    if (!live.chunks.length) return;
    let idx = 0;
    for (let k = 0; k < live.chunks.length; k++) if (live.chunks[k].start <= charIndex) idx = k;
    if (idx !== live.chunkIdx) {
      live.chunkIdx = idx;
      setCaption(live.chunks[idx].text);
    }
  }

  function setProgress() {
    const n = live.segments.length;
    const i = clamp(live.seg + 1, 0, n);
    $('#progressText').textContent = `${i} / ${n}`;
    $('#progressBar').style.width = n ? `${(i / n) * 100}%` : '0%';
  }

  function startBroadcast(entry) {
    let script = entry ? entry.script : scriptText.value.trim();
    if (!script) {
      if (!sourceText.value.trim()) {
        sourceText.focus();
        setCaption('まずは出来事やメモを入力してください');
        return;
      }
      regenerate();
      script = scriptText.value.trim();
    }
    stopBroadcast(true);
    const style = entry ? entry.style : currentStyle();
    const title = entry ? entry.title : (headlineInput.value.trim() || makeTitle(sourceText.value) || '今日の話題');
    const tag = entry ? entry.tag : detectTag(sourceText.value + title);
    if (!entry) saveArchive({ style, title, tag, script });

    live.id++;
    const id = live.id;
    live.state = 'jingle';
    live.paused = false;
    live.style = style;
    live.title = title;
    live.tag = tag;
    live.segments = splitSentences(script);
    live.seg = -1;
    live.cal = live.cal || 1;
    setProgress();

    const st = STYLES[style];
    $('#programName').textContent = st.ja;
    $('#tcKicker').textContent = st.en;
    $('#tcSub').textContent = st.ja;
    $('#headlineText').textContent = title;
    $('#topicTag').textContent = tag;
    setCaption(`${st.ja}　まもなく放送開始`);
    setLamp('live');
    btnOnAir.disabled = true;
    btnPause.disabled = false;
    btnStop.disabled = false;
    btnPause.textContent = '一時停止';

    if (synth) { synth.cancel(); if (synth.paused) synth.resume(); }
    $('#titleCard').classList.add('show');
    const len = playJingle(style);
    setTimeout(() => {
      if (id !== live.id) return;
      $('#titleCard').classList.remove('show');
    }, Math.max(1200, len * 1000 - 300));
    setTimeout(() => {
      if (id !== live.id) return;
      live.state = 'speaking';
      waitIfPaused(() => nextSegment(0));
    }, len * 1000 + 250);
  }

  function waitIfPaused(fn) {
    if (live.paused) live.pendingNext = fn;
    else fn();
  }

  function nextSegment(i) {
    const id = live.id;
    if (id !== live.id || live.state !== 'speaking') return;
    if (i >= live.segments.length) { finishBroadcast(); return; }
    live.seg = i;
    setProgress();
    const text = live.segments[i];
    const rate = Number($('#rate').value);
    live.timeline = buildTimeline(text, rate);
    live.chunks = chunkSentence(text);
    live.chunkIdx = -1;
    live.elapsed = 0;
    live.clockOn = false;
    updateCaption(0);
    $('#breaking').classList.toggle('show', live.style === 'evening' && text.includes(`「${live.title}」`));

    const fallbackSim = () => {
      if (id !== live.id || live.seg !== i) return;
      live.simulated = true;
      live.elapsed = 0;
      live.clockOn = true;
    };

    if (!synth) { fallbackSim(); return; }

    live.simulated = false;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    const v = voices[Number(voiceSelect.value)];
    if (v) u.voice = v;
    u.pitch = Number($('#pitch').value);
    u.rate = rate;
    u.volume = Number($('#volume').value);
    let started = false;
    let startAt = 0;
    u.onstart = () => {
      if (id !== live.id) return;
      started = true;
      startAt = performance.now();
      live.elapsed = 0;
      live.clockOn = true;
    };
    u.onboundary = (e) => {
      if (id !== live.id || typeof e.charIndex !== 'number') return;
      // 単語境界で口の動きのタイミングを補正
      const it = live.timeline.items.find((x) => x.i >= e.charIndex);
      if (it) {
        const target = it.t * live.cal;
        if (Math.abs(live.elapsed - target) > 0.12) live.elapsed = lerp(live.elapsed, target, 0.7);
      }
    };
    u.onend = () => {
      if (id !== live.id) return;
      live.clockOn = false;
      if (started && live.timeline.total > 0.4) {
        // 実際の発話時間から口パク速度を学習
        const actual = (performance.now() - startAt) / 1000;
        const ratio = clamp(actual / live.timeline.total, 0.6, 1.8);
        live.cal = lerp(live.cal, ratio, 0.5);
      }
      setTimeout(() => { if (id === live.id) waitIfPaused(() => nextSegment(i + 1)); }, 260);
    };
    u.onerror = (e) => {
      if (id !== live.id) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      console.warn('speech error', e.error);
      fallbackSim();
    };
    live.utter = u; // GC対策で参照を保持
    setTimeout(() => {
      if (id !== live.id) return;
      synth.speak(u);
      // 一定時間発話が始まらなければ、無音で口パク＋字幕のみ進行
      setTimeout(() => {
        if (id === live.id && live.seg === i && !started && !live.paused && !live.simulated) {
          synth.cancel();
          fallbackSim();
          $('#ttsNote').textContent = '音声の再生が始まらなかったため、字幕と口パクで放送を続けています。';
        }
      }, 4000);
    }, 60);
  }

  function finishBroadcast() {
    const id = live.id;
    live.state = 'ending';
    live.clockOn = false;
    $('#breaking').classList.remove('show');
    setCaption('以上、AI NEWS ANCHOR がお伝えしました');
    live.seg = live.segments.length - 1;
    setProgress();
    playJingle(live.style, true);
    setTimeout(() => {
      if (id !== live.id) return;
      resetToIdle('放送終了 ── アーカイブからいつでも再放送できます');
    }, 2200);
  }

  function resetToIdle(msg) {
    live.state = 'idle';
    live.paused = false;
    live.clockOn = false;
    live.timeline = null;
    live.chunks = [];
    live.pendingNext = null;
    setLamp('idle');
    btnOnAir.disabled = false;
    btnPause.disabled = true;
    btnStop.disabled = true;
    btnPause.textContent = '一時停止';
    $('#breaking').classList.remove('show');
    $('#titleCard').classList.remove('show');
    $('#topicTag').textContent = 'STANDBY';
    setCaption(msg);
    applyStyleLabels();
  }

  function stopBroadcast(silent) {
    live.id++;
    if (synth) synth.cancel();
    if (!silent) resetToIdle('放送を停止しました');
  }

  function togglePause() {
    if (live.state === 'idle') return;
    if (!live.paused) {
      live.paused = true;
      if (synth && synth.speaking) synth.pause();
      setLamp('paused');
      btnPause.textContent = '再開';
    } else {
      live.paused = false;
      if (synth && synth.paused) synth.resume();
      setLamp('live');
      btnPause.textContent = '一時停止';
      if (live.pendingNext) { const fn = live.pendingNext; live.pendingNext = null; fn(); }
    }
  }

  btnOnAir.addEventListener('click', () => startBroadcast(null));
  btnPause.addEventListener('click', togglePause);
  btnStop.addEventListener('click', () => stopBroadcast(false));
  window.addEventListener('beforeunload', () => { if (synth) synth.cancel(); });

  /* ---------------------------------------------------------
     10. 放送アーカイブ（localStorage）
     --------------------------------------------------------- */
  const KEY = 'day06-ai-news-archive';
  const loadArchive = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  };
  const storeArchive = (list) => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 容量超過などは無視 */ }
  };

  function saveArchive(entry) {
    const list = loadArchive().filter((e) => !(e.script === entry.script && e.style === entry.style));
    list.unshift({ ...entry, id: Date.now(), date: new Date().toISOString() });
    storeArchive(list.slice(0, 24));
    renderArchive();
  }

  function renderArchive() {
    const list = loadArchive();
    const ul = $('#archiveList');
    ul.innerHTML = '';
    $('#archiveEmpty').hidden = list.length > 0;
    $('#clearArchive').hidden = list.length === 0;
    list.forEach((e) => {
      const li = document.createElement('li');
      li.className = 'archive-item';
      const d = new Date(e.date);
      const meta = document.createElement('div');
      meta.className = 'ai-meta';
      const tag = document.createElement('span');
      tag.className = 'ai-tag';
      tag.textContent = e.tag || 'NEWS';
      const time = document.createElement('span');
      time.textContent = `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      meta.append(tag, time);
      const title = document.createElement('p');
      title.className = 'ai-title';
      title.textContent = e.title;
      const style = document.createElement('span');
      style.className = 'ai-style';
      style.textContent = (STYLES[e.style] || STYLES.evening).ja;
      const actions = document.createElement('div');
      actions.className = 'ai-actions';
      const replay = document.createElement('button');
      replay.type = 'button';
      replay.className = 'replay';
      replay.textContent = '▶ 再放送';
      replay.addEventListener('click', () => {
        scriptText.value = e.script;
        const radio = document.querySelector(`input[name="style"][value="${e.style}"]`);
        if (radio) radio.checked = true;
        headlineInput.value = e.title;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        startBroadcast(e);
      });
      const load = document.createElement('button');
      load.type = 'button';
      load.textContent = '原稿を開く';
      load.addEventListener('click', () => {
        scriptText.value = e.script;
        headlineInput.value = e.title;
        headlineTouched = true;
        const radio = document.querySelector(`input[name="style"][value="${e.style}"]`);
        if (radio) radio.checked = true;
        applyStyleLabels();
        scriptText.focus();
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = '削除';
      del.setAttribute('aria-label', `「${e.title}」を削除`);
      del.addEventListener('click', () => {
        storeArchive(loadArchive().filter((x) => x.id !== e.id));
        renderArchive();
      });
      actions.append(replay, load, del);
      li.append(meta, title, style, actions);
      ul.appendChild(li);
    });
  }

  $('#clearArchive').addEventListener('click', () => {
    if (confirm('放送アーカイブをすべて削除しますか？')) {
      storeArchive([]);
      renderArchive();
    }
  });

  renderArchive();
  applyStyleLabels();
})();
