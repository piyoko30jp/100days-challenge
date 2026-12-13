/* =========================================================
   Day 7 うさうさチョコっと大作戦
   80年代携帯型LCDゲーム機風 — Canvas + Web Audio のみで完結
   ========================================================= */
(() => {
  "use strict";

  // ---------- 盤面 ----------
  // # 壁 / . 小さなチョコ / o いちごショートケーキ / P モモちゃん / M ネズミの巣
  const MAP = [
    "#############",
    "#o...#.#...o#",
    "#.#.......#.#",
    "#.#.##.##.#.#",
    "#...........#",
    "##.#.#M#.#.##",
    "#...........#",
    "#.#.##.##.#.#",
    "#.#...P...#.#",
    "#o...#.#...o#",
    "#############",
  ];
  const COLS = 13, ROWS = 11, C = 30;
  const W = 400, H = 390, OX = 5, OY = 54;
  const INK = "rgb(20,25,18)";
  const LIT_A = 0.86, SHADOW_A = 0.15, GHOST_A = 0.08;
  const FONT = '"Zen Maru Gothic", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
  const DPR = Math.min(window.devicePixelRatio || 1, 3);

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: "down", down: "up", left: "right", right: "left" };
  const DIR_KEYS = Object.keys(DIRS);

  let START = { x: 6, y: 8 }, HOME = { x: 6, y: 5 };
  const DOT_CELLS = [], CAKE_CELLS = [], WALK = [];
  MAP.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== "#") WALK.push({ x, y });
    if (ch === ".") DOT_CELLS.push(y * COLS + x);
    if (ch === "o") CAKE_CELLS.push(y * COLS + x);
    if (ch === "P") START = { x, y };
    if (ch === "M") HOME = { x, y };
  }));
  const isWall = (x, y) => x < 0 || y < 0 || x >= COLS || y >= ROWS || MAP[y][x] === "#";
  const canGo = (x, y, d) => d && !isWall(x + DIRS[d][0], y + DIRS[d][1]);
  const px = (x) => OX + x * C;
  const py = (y) => OY + y * C;

  // ---------- キャンバス ----------
  const canvas = document.getElementById("lcd");
  const ctx = canvas.getContext("2d");
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  const hiCanvas = document.getElementById("hiCanvas");
  const hctx = hiCanvas.getContext("2d");
  const HW = 92, HH = 22;
  hiCanvas.width = HW * DPR;
  hiCanvas.height = HH * DPR;

  // ---------- 図形ヘルパ ----------
  function ell(g, x, y, rx, ry, rot = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    g.fill();
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function poly(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  }
  // 穴あけ（液晶セグメントの「抜き」）
  function cut(g, fn) {
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.strokeStyle = "#000";
    fn(g);
    g.restore();
  }
  function heartPath(g, cx, cy, s) {
    g.beginPath();
    g.moveTo(cx, cy + s * 0.42);
    g.bezierCurveTo(cx - s * 0.62, cy - s * 0.02, cx - s * 0.5, cy - s * 0.55, cx, cy - s * 0.24);
    g.bezierCurveTo(cx + s * 0.5, cy - s * 0.55, cx + s * 0.62, cy - s * 0.02, cx, cy + s * 0.42);
    g.closePath();
  }

  function makeSprite(fn, { flip = false, vflip = false, size = C } = {}) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = Math.ceil(size * DPR);
    const g = cv.getContext("2d");
    g.scale(DPR, DPR);
    if (flip) { g.translate(size, 0); g.scale(-1, 1); }
    if (vflip) { g.translate(0, size); g.scale(1, -1); }
    g.fillStyle = INK;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineJoin = "round";
    fn(g);
    return cv;
  }

  // ---------- キャラクター（LCDセグメント絵） ----------
  // モモちゃん：ear 0=ピン / 1=ぴょこん、mouth 0=とじ / 1=パカッ
  function drawRabbit(g, ear, mouth, opts = {}) {
    // 耳
    if (ear === 0) {
      ell(g, 11, 8, 2.6, 7, -0.18);
      ell(g, 17.5, 7.6, 2.6, 7, 0.22);
    } else {
      ell(g, 10, 9.4, 2.6, 6.2, -0.55);
      ell(g, 17.4, 9.6, 2.6, 4.2, 0.12);
      ell(g, 20.6, 6.4, 2.1, 3.3, 1.15);
    }
    // 頭・からだ
    ell(g, 14, 19.5, 9.5, 8);
    ell(g, 4.2, 21, 2.7, 2.7);
    ell(g, 9.5, 27.4, 3.3, 1.8);
    ell(g, 18.5, 27.4, 3.3, 1.8);
    // 耳の内側
    if (ear === 0) {
      cut(g, (c) => { ell(c, 11, 8.6, 0.9, 4.4, -0.18); ell(c, 17.4, 8.2, 0.9, 4.4, 0.22); });
    } else {
      cut(g, (c) => ell(c, 10.2, 9.6, 0.9, 3.8, -0.55));
    }
    // リボン（すき間を抜いてから描く）
    const bow = (c) => {
      c.beginPath();
      c.moveTo(22.6, 11.6); c.lineTo(19.6, 9.2); c.lineTo(19.6, 14); c.closePath();
      c.moveTo(22.6, 11.6); c.lineTo(25.6, 9.2); c.lineTo(25.6, 14); c.closePath();
    };
    cut(g, (c) => { bow(c); c.lineWidth = 2.6; c.stroke(); c.fill(); });
    bow(g); g.fill();
    ell(g, 22.6, 11.6, 1.3, 1.3);
    // 目とお口
    if (opts.dizzy) {
      cut(g, (c) => {
        c.lineWidth = 0.9;
        c.beginPath();
        for (let a = 0; a < Math.PI * 4.2; a += 0.25) {
          const r = 0.25 + a * 0.2;
          const x = 17.4 + Math.cos(a + opts.spin) * r;
          const y = 17.6 + Math.sin(a + opts.spin) * r;
          a ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.stroke();
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(16, 23.2); c.lineTo(17.6, 22.2); c.lineTo(19.2, 23.2); c.lineTo(20.8, 22.2);
        c.stroke();
      });
      return;
    }
    cut(g, (c) => ell(c, 17.6, 17.4, 1.75, 1.9));
    g.beginPath(); ell(g, 18.1, 16.8, 0.55, 0.55); // ひとみのハイライト（残し）
    if (mouth) {
      cut(g, (c) => poly(c, [[15.8, 21], [25.5, 15.2], [25.5, 27]]));
      // ちいさな前歯
      g.fillRect(17.6, 18.6, 1.6, 1.8);
    } else {
      cut(g, (c) => {
        c.lineWidth = 1.05;
        c.beginPath(); c.arc(19.4, 22.2, 1.1, 0, Math.PI); c.stroke();
        c.beginPath(); c.arc(21.6, 22.2, 1.1, 0, Math.PI); c.stroke();
        ell(c, 20.6, 20.6, 0.75, 0.6);
      });
    }
  }

  // ぜんまいネズミロボ：frame=ゼンマイの向き、mode normal|scared|dazed
  function drawMouse(g, frame, mode) {
    // ドーム型のボディ
    g.beginPath();
    g.moveTo(4, 23);
    g.ellipse(14, 23, 10, 10.5, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill();
    rrect(g, 3.4, 22, 22, 3.2, 1.3); g.fill();
    // 耳
    cut(g, (c) => { c.lineWidth = 1.4; c.beginPath(); c.arc(9, 12.6, 4.1, 0, Math.PI * 2); c.stroke(); });
    ell(g, 9, 12.6, 3.5, 3.5);
    ell(g, 15.6, 10.8, 3.5, 3.5);
    cut(g, (c) => { ell(c, 9, 12.4, 1.5, 1.5); ell(c, 15.6, 10.6, 1.5, 1.5); });
    // 鼻先
    poly(g, [[21.5, 15.2], [28.4, 20.2], [21.5, 23]]);
    ell(g, 28.2, 20, 1.5, 1.5);
    // ひげ
    g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(25, 17.6); g.lineTo(29.4, 15.6); g.moveTo(25.4, 18.8); g.lineTo(29.8, 18.4); g.stroke();
    // パネルの継ぎ目・リベット
    cut(g, (c) => {
      c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(6, 20.2); c.lineTo(17, 20.2); c.stroke();
      ell(c, 8, 17.4, 0.7, 0.7); ell(c, 11.6, 16, 0.7, 0.7);
    });
    // 目
    if (mode === "dazed") {
      cut(g, (c) => {
        c.lineWidth = 1;
        c.beginPath(); c.moveTo(18, 15.6); c.lineTo(20.8, 18.4); c.moveTo(20.8, 15.6); c.lineTo(18, 18.4); c.stroke();
      });
    } else if (mode === "scared") {
      cut(g, (c) => ell(c, 19.4, 17, 2.2, 2.5));
      ell(g, 19.9, 17.8, 0.9, 0.9);
      // あせ
      g.beginPath();
      g.moveTo(24, 6); g.quadraticCurveTo(26.4, 9.6, 24, 10.8); g.quadraticCurveTo(21.6, 9.6, 24, 6);
      g.fill();
    } else {
      cut(g, (c) => ell(c, 19.3, 17.2, 1.5, 1.7));
    }
    // 車輪
    ell(g, 9, 27.2, 2.5, 2.5);
    ell(g, 19.4, 27.2, 2.5, 2.5);
    cut(g, (c) => {
      c.lineWidth = 0.8;
      [9, 19.4].forEach((wx) => {
        c.beginPath();
        if (frame) { c.moveTo(wx - 1.4, 27.2); c.lineTo(wx + 1.4, 27.2); }
        else { c.moveTo(wx, 25.8); c.lineTo(wx, 28.6); }
        c.stroke();
      });
    });
    // しっぽ
    g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(3.6, 24.4); g.quadraticCurveTo(0.6, 25, 1.6, 28.4); g.stroke();
    // 背中のゼンマイ
    g.fillRect(1.6, 16.8, 3, 2.2);
    if (frame === 0) {
      ell(g, 1.9, 14.2, 1.7, 2.6);
      ell(g, 1.9, 21.6, 1.7, 2.6);
      cut(g, (c) => { ell(c, 1.9, 14, 0.6, 1.1); ell(c, 1.9, 21.8, 0.6, 1.1); });
    } else {
      ell(g, 2.2, 15, 0.8, 2.2);
      ell(g, 2.2, 20.8, 0.8, 2.2);
    }
  }

  function drawChoco(g) {
    rrect(g, 11, 12, 8, 6.4, 1.3); g.fill();
    cut(g, (c) => {
      c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(15, 12.6); c.lineTo(15, 17.8); c.moveTo(11.6, 15.2); c.lineTo(18.4, 15.2); c.stroke();
    });
  }

  function drawCake(g) {
    // スポンジ（くさび形）
    poly(g, [[5.5, 25], [25, 25], [25, 14.6], [5.5, 19.6]]);
    cut(g, (c) => {
      c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(5.5, 21.6); c.lineTo(25, 20.6); c.stroke();
      ell(c, 13, 23.2, 0.9, 0.9); ell(c, 20, 23, 0.9, 0.9); // スライスいちご
    });
    // ホイップ
    ell(g, 9.6, 16.4, 2, 1.8);
    // いちご
    g.beginPath();
    g.moveTo(19.2, 14.4);
    g.bezierCurveTo(15.2, 11, 15.6, 6.8, 19.2, 7.2);
    g.bezierCurveTo(22.8, 6.8, 23.2, 11, 19.2, 14.4);
    g.fill();
    cut(g, (c) => { ell(c, 18.2, 9.6, 0.45, 0.6); ell(c, 20.3, 9.8, 0.45, 0.6); ell(c, 19.2, 11.8, 0.45, 0.6); });
    poly(g, [[16.8, 4.6], [19.2, 6.6], [21.6, 4.6], [19.2, 5.6]]);
    // おさら
    rrect(g, 3.6, 26.4, 23, 1.8, 0.9); g.fill();
  }

  function drawHeart(g, s = 30) {
    heartPath(g, s / 2, s / 2 + 1, s * 0.92);
    g.fill();
  }
  function drawStar(g, cx, cy, r) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
    g.fill();
  }

  // スプライトを事前生成
  const SPR = { rabbit: [[], []], dizzy: [], stars: [], mouse: [[], []], flipped: [] };
  for (let face = 0; face < 2; face++) {
    for (let ear = 0; ear < 2; ear++) {
      SPR.rabbit[face][ear] = [0, 1].map((m) => makeSprite((g) => drawRabbit(g, ear, m), { flip: face === 0 }));
    }
    for (let fr = 0; fr < 2; fr++) {
      SPR.mouse[face][fr] = {
        normal: makeSprite((g) => drawMouse(g, fr, "normal"), { flip: face === 0 }),
        scared: makeSprite((g) => drawMouse(g, fr, "scared"), { flip: face === 0 }),
      };
    }
    SPR.flipped[face] = makeSprite((g) => drawMouse(g, 0, "dazed"), { flip: face === 0, vflip: true });
  }
  SPR.dizzy = [0, 1].map((i) => makeSprite((g) => drawRabbit(g, 1, 0, { dizzy: true, spin: i * 1.6 })));
  SPR.stars = [0, 1].map((i) => makeSprite((g) => {
    if (i === 0) { drawStar(g, 4, 5, 3); drawStar(g, 26, 9, 2.2); }
    else { drawStar(g, 6, 9, 2.2); drawStar(g, 26.5, 4.5, 3); }
  }));
  SPR.choco = makeSprite(drawChoco);
  SPR.cake = makeSprite(drawCake);
  SPR.heart = makeSprite((g) => drawHeart(g));
  SPR.ghostRabbit = makeSprite((g) => { drawRabbit(g, 0, 0); drawRabbit(g, 1, 1); });

  // ---------- 7セグメント ----------
  const SEG_BITS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  function sevenPath(g, x, y, w, h, mask) {
    const t = w * 0.24, gp = t * 0.2;
    g.save();
    g.translate(x + h * 0.08, y);
    g.transform(1, 0, -0.08, 1, 0, 0);
    g.beginPath();
    const hs = (cy) => {
      const xa = gp, xb = w - gp;
      g.moveTo(xa, cy); g.lineTo(xa + t / 2, cy - t / 2); g.lineTo(xb - t / 2, cy - t / 2);
      g.lineTo(xb, cy); g.lineTo(xb - t / 2, cy + t / 2); g.lineTo(xa + t / 2, cy + t / 2); g.closePath();
    };
    const vs = (cx, ya, yb) => {
      g.moveTo(cx, ya); g.lineTo(cx + t / 2, ya + t / 2); g.lineTo(cx + t / 2, yb - t / 2);
      g.lineTo(cx, yb); g.lineTo(cx - t / 2, yb - t / 2); g.lineTo(cx - t / 2, ya + t / 2); g.closePath();
    };
    if (mask & 1) hs(t / 2);
    if (mask & 2) vs(w - t / 2, t / 2 + gp, h / 2 - gp);
    if (mask & 4) vs(w - t / 2, h / 2 + gp, h - t / 2 - gp);
    if (mask & 8) hs(h - t / 2);
    if (mask & 16) vs(t / 2, h / 2 + gp, h - t / 2 - gp);
    if (mask & 32) vs(t / 2, t / 2 + gp, h / 2 - gp);
    if (mask & 64) hs(h / 2);
    g.fill();
    g.restore();
  }
  // 数値を描画（leading=true で先頭のゼロは消灯）
  function drawNumber(g, value, digits, x, y, w, h, gap, { ghost = false, alpha = LIT_A, zeros = false } = {}) {
    const str = String(Math.max(0, Math.floor(value))).padStart(digits, "0").slice(-digits);
    for (let i = 0; i < digits; i++) {
      const dx = x + i * (w + gap);
      if (ghost) { sevenPath(g, dx, y, w, h, 127); continue; }
      const leading = !zeros && i < digits - 1 && str.slice(0, i + 1) === "0".repeat(i + 1);
      if (leading) continue;
      litOn(g, () => sevenPath(g, dx, y, w, h, SEG_BITS[+str[i]]), alpha);
    }
  }

  // 点灯セグメント（背面反射板に落ちる影つき）
  function litOn(g, fn, alpha = LIT_A) {
    g.save();
    g.fillStyle = INK;
    g.globalAlpha = SHADOW_A * (alpha / LIT_A);
    g.translate(1.1, 1.6);
    fn();
    g.restore();
    g.save();
    g.fillStyle = INK;
    g.globalAlpha = alpha;
    fn();
    g.restore();
  }
  function litSprite(img, x, y, alpha = LIT_A, size = C) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = SHADOW_A * (alpha / LIT_A);
    ctx.drawImage(img, x + 1.1, y + 1.6, size, size);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y, size, size);
    ctx.globalAlpha = 1;
  }
  function segText(g, text, x, y, size, align = "left", weight = 900) {
    g.font = `${weight} ${size}px ${FONT}`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillText(text, x, y);
  }

  // ---------- HUD配置（ゴーストと点灯で共用） ----------
  const HUD = {
    score: { x: 10, y: 18, w: 13, h: 24, gap: 4, n: 5 },
    modeA: { x: 116, y: 31 },
    modeB: { x: 136, y: 31 },
    stage: { x: 160, y: 18, w: 11, h: 24, gap: 3, n: 2 },
    super: { x: 196, y: 31 },
    superHeart: { x: 244, y: 22, s: 17 },
    note: { x: 276, y: 30 },
    hearts: [300, 326, 352].map((x) => ({ x, y: 18, s: 24 })),
  };

  // ---------- 背面プリント＋ゴーストのレイヤー ----------
  let staticLayer = null;
  function buildStatic() {
    const cv = document.createElement("canvas");
    cv.width = W * DPR;
    cv.height = H * DPR;
    const g = cv.getContext("2d");
    g.scale(DPR, DPR);

    // 反射型液晶のベース
    const grd = g.createLinearGradient(0, 0, W * 0.3, H);
    grd.addColorStop(0, "#A5AE99");
    grd.addColorStop(0.45, "#9EA792");
    grd.addColorStop(1, "#8F9982");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);

    // ---- うっすらカラー印刷されたバックプリント ----
    g.save();
    g.globalCompositeOperation = "multiply";

    // HUD帯
    g.fillStyle = "rgba(244,114,182,0.16)";
    rrect(g, 4, 4, W - 8, 44, 7); g.fill();
    g.fillStyle = "rgba(190,24,93,0.5)";
    segText(g, "SCORE", 10, 11, 8, "left", 700);
    segText(g, "GAME", 116, 11, 8, "left", 700);
    segText(g, "STAGE", 160, 11, 8, "left", 700);
    segText(g, "POWER", 196, 11, 8, "left", 700);
    segText(g, "SOUND", 266, 11, 8, "left", 700);
    segText(g, "LIFE", 300, 11, 8, "left", 700);

    // ギンガムチェックのテーブルクロス
    g.fillStyle = "rgba(251,113,133,0.07)";
    for (let x = OX; x < OX + COLS * C; x += 15) g.fillRect(x, OY, 7.5, ROWS * C);
    for (let y = OY; y < OY + ROWS * C; y += 15) g.fillRect(OX, y, COLS * C, 7.5);

    // 通路の枠線（壁）— 別キャンバスでふちどりしてから重ねる
    const wc = document.createElement("canvas");
    wc.width = W * DPR; wc.height = H * DPR;
    const w = wc.getContext("2d");
    w.scale(DPR, DPR);
    const wallPass = (inset, color, r) => {
      w.fillStyle = color;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (!isWall(x, y)) continue;
        const l = isWall(x - 1, y) && x > 0 ? 0 : inset;
        const rt = isWall(x + 1, y) && x < COLS - 1 ? 0 : inset;
        const t = isWall(x, y - 1) && y > 0 ? 0 : inset;
        const b = isWall(x, y + 1) && y < ROWS - 1 ? 0 : inset;
        // 角は「両側とも外に面しているとき」だけ丸める
        const x0 = px(x) + l, y0 = py(y) + t, x1 = px(x) + C - rt, y1 = py(y) + C - b;
        const rad = (a, bb) => (a && bb ? r : 0);
        const tl = rad(l, t), tr = rad(rt, t), br = rad(rt, b), bl = rad(l, b);
        w.beginPath();
        w.moveTo(x0 + tl, y0);
        w.lineTo(x1 - tr, y0); if (tr) w.arcTo(x1, y0, x1, y0 + tr, tr);
        w.lineTo(x1, y1 - br); if (br) w.arcTo(x1, y1, x1 - br, y1, br);
        w.lineTo(x0 + bl, y1); if (bl) w.arcTo(x0, y1, x0, y1 - bl, bl);
        w.lineTo(x0, y0 + tl); if (tl) w.arcTo(x0, y0, x0 + tl, y0, tl);
        w.closePath();
        w.fill();
      }
    };
    wallPass(3, "#DB2777", 7);
    wallPass(5, "#F9A8D4", 5);
    g.globalAlpha = 0.42;
    g.drawImage(wc, 0, 0, W, H);
    g.globalAlpha = 1;

    // カラースプレー（左右の壁）
    const colors = ["rgba(16,185,129,0.45)", "rgba(234,179,8,0.5)", "rgba(59,130,246,0.38)", "rgba(120,53,15,0.4)"];
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let y = 1; y < ROWS - 1; y++) {
      [0, COLS - 1].forEach((x) => {
        for (let k = 0; k < 3; k++) {
          g.save();
          g.translate(px(x) + 8 + rnd() * 14, py(y) + 6 + rnd() * 18);
          g.rotate(rnd() * Math.PI);
          g.fillStyle = colors[Math.floor(rnd() * colors.length)];
          rrect(g, -3, -1, 6, 2, 1); g.fill();
          g.restore();
        }
      });
    }
    // 上下の枠にロゴ印刷
    g.fillStyle = "rgba(120,53,15,0.42)";
    segText(g, "♥  MOMO-CHAN'S SWEETS KITCHEN  ♥", W / 2, py(0) + 15, 10, "center", 900);
    segText(g, "CHOCOLATE ・ STRAWBERRY ・ TEA TIME", W / 2, py(ROWS - 1) + 15, 9, "center", 700);

    // ティーカップとケーキスタンド
    const teacup = (cx, cy) => {
      g.fillStyle = "rgba(45,212,191,0.32)";
      g.strokeStyle = "rgba(120,53,15,0.55)";
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(cx - 8, cy - 5); g.lineTo(cx + 6, cy - 5);
      g.quadraticCurveTo(cx + 5, cy + 5, cx - 1, cy + 5);
      g.quadraticCurveTo(cx - 7, cy + 5, cx - 8, cy - 5);
      g.fill(); g.stroke();
      g.beginPath(); g.arc(cx + 6.6, cy - 1, 2.6, -Math.PI / 2, Math.PI / 2); g.stroke();
      g.beginPath(); g.ellipse(cx - 1, cy + 6.6, 10, 1.6, 0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "rgba(244,114,182,0.6)";
      g.beginPath(); g.moveTo(cx - 4, cy - 7); g.quadraticCurveTo(cx - 6, cy - 9, cx - 4, cy - 11); g.stroke();
      g.beginPath(); g.moveTo(cx + 1, cy - 7); g.quadraticCurveTo(cx - 1, cy - 9, cx + 1, cy - 11); g.stroke();
    };
    const cakeStand = (cx, cy) => {
      g.strokeStyle = "rgba(120,53,15,0.55)";
      g.lineWidth = 1.3;
      g.fillStyle = "rgba(251,113,133,0.4)";
      g.beginPath(); g.arc(cx, cy + 1, 6.5, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "rgba(225,29,72,0.55)";
      g.beginPath(); g.arc(cx, cy - 7, 1.9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx, cy + 2, 11, 1.8, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(cx, cy + 3.8); g.lineTo(cx, cy + 8); g.stroke();
      g.beginPath(); g.ellipse(cx, cy + 8.6, 5, 1.2, 0, 0, Math.PI * 2); g.stroke();
    };
    teacup(px(5), py(3) + 15);
    cakeStand(px(8), py(3) + 13);
    cakeStand(px(5), py(7) + 13);
    teacup(px(8), py(7) + 15);

    // ネズミの巣（アーチ）
    g.fillStyle = "rgba(120,53,15,0.22)";
    g.beginPath();
    g.moveTo(px(HOME.x) + 6, py(HOME.y) + 27);
    g.arc(px(HOME.x) + 15, py(HOME.y) + 18, 9, Math.PI, 0);
    g.lineTo(px(HOME.x) + 24, py(HOME.y) + 27);
    g.closePath();
    g.fill();
    g.restore();

    // ---- 未点灯セグメントのゴースト ----
    g.save();
    g.globalAlpha = GHOST_A;
    WALK.forEach(({ x, y }) => {
      g.drawImage(SPR.ghostRabbit, px(x), py(y), C, C);
      const key = y * COLS + x;
      if (CAKE_CELLS.includes(key)) g.drawImage(SPR.cake, px(x), py(y), C, C);
      else if (DOT_CELLS.includes(key)) g.drawImage(SPR.choco, px(x), py(y), C, C);
    });
    g.restore();

    g.save();
    g.fillStyle = "rgba(20,25,18,0.08)";
    const s = HUD.score, st = HUD.stage;
    for (let i = 0; i < s.n; i++) sevenPath(g, s.x + i * (s.w + s.gap), s.y, s.w, s.h, 127);
    for (let i = 0; i < st.n; i++) sevenPath(g, st.x + i * (st.w + st.gap), st.y, st.w, st.h, 127);
    segText(g, "A", HUD.modeA.x, HUD.modeA.y, 17);
    segText(g, "B", HUD.modeB.x, HUD.modeB.y, 17);
    segText(g, "SUPER", HUD.super.x, HUD.super.y, 12);
    segText(g, "♪", HUD.note.x, HUD.note.y, 20);
    g.globalAlpha = 1;
    heartPath(g, HUD.superHeart.x + HUD.superHeart.s / 2, HUD.superHeart.y + HUD.superHeart.s / 2, HUD.superHeart.s); g.fill();
    HUD.hearts.forEach((hp) => { heartPath(g, hp.x + hp.s / 2, hp.y + hp.s / 2, hp.s); g.fill(); });
    g.restore();

    staticLayer = cv;
  }

  // ---------- サウンド（Web Audio） ----------
  const NOTE = {
    C4: 261.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77,
    C6: 1046.5, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, A6: 1760, B6: 1975.53, C7: 2093, E7: 2637,
  };
  let muted = localStorage.getItem("usausa-muted") === "1";
  let actx = null, master = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.2;
      master.connect(actx.destination);
    }
    if (actx.state !== "running") actx.resume().catch(() => {});
    return actx;
  }
  // iPhone対策：マナーモードでも鳴るよう無音メディアで音声セッションを「再生」扱いにする
  let silentMedia = null;
  function startSilentMedia() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* 非対応 */ }
    try {
      if (!silentMedia) {
        const rate = 8000, samples = 800;
        const bytes = new Uint8Array(44 + samples * 2);
        const view = new DataView(bytes.buffer);
        const text = (o, v) => [...v].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
        text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true); text(8, "WAVEfmt ");
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true);
        view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, samples * 2, true);
        silentMedia = new Audio(URL.createObjectURL(new Blob([bytes], { type: "audio/wav" })));
        silentMedia.loop = true;
        silentMedia.setAttribute("playsinline", "");
      }
      if (silentMedia.paused) silentMedia.play().catch(() => {});
    } catch (e) { /* 無視 */ }
  }
  function unlockAudio() {
    const a = audio();
    if (!a) return;
    startSilentMedia();
    try {
      const src = a.createBufferSource();
      src.buffer = a.createBuffer(1, 1, 22050);
      src.connect(a.destination);
      src.start(0);
    } catch (e) { /* 無視 */ }
  }
  ["touchend", "click", "keydown"].forEach((n) => document.addEventListener(n, unlockAudio, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && actx && actx.state !== "running") actx.resume().catch(() => {});
  });

  function tone(freq, at, dur, type = "square", vol = 0.4, endFreq = 0) {
    if (muted) return;
    const a = audio();
    if (!a) return;
    const t = a.currentTime + 0.01 + at;
    const o = a.createOscillator();
    const gn = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.linearRampToValueAtTime(vol, t + 0.004);
    gn.gain.setValueAtTime(vol, t + Math.max(0.005, dur * 0.75));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn);
    gn.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  // [音名, 拍] の並びを鳴らす
  function melody(list, beat, type = "square", vol = 0.4) {
    let at = 0;
    list.forEach(([n, b]) => {
      if (n) tone(NOTE[n], at, beat * b * 0.9, type, vol);
      at += beat * b;
    });
    return at;
  }
  const SFX = {
    button: () => tone(1500, 0, 0.018, "square", 0.18),
    fanfare: () => melody([["C6", 1], ["E6", 1], ["G6", 1], ["C7", 2], [null, 1], ["G6", 1], ["C7", 3]], 0.085),
    step: () => tone(2600, 0, 0.012, "square", 0.12),
    eat: () => { tone(1568, 0, 0.032, "square", 0.32); tone(2349, 0.036, 0.045, "square", 0.3); },
    power: () => melody([["E6", 1], ["C6", 1], ["E6", 1], ["C6", 1], ["G6", 1], ["E6", 1], ["G6", 1], ["C7", 2]], 0.055, "square", 0.38),
    powerTick: (n) => tone(n % 2 ? NOTE.A5 : NOTE.E6, 0, 0.045, "triangle", 0.42),
    flip: () => {
      tone(500, 0, 0.16, "square", 0.32, 2400);
      melody([[null, 3], ["C7", 1], ["E7", 1], ["C7", 1], ["E7", 2]], 0.055, "square", 0.3);
    },
    miss: () => {
      const seq = [1975, 1864, 1760, 1661, 1568, 1480, 1397, 1319, 1245, 1175];
      seq.forEach((f, i) => tone(f, i * 0.07, 0.06, "square", 0.32));
      tone(330, seq.length * 0.07 + 0.05, 0.45, "triangle", 0.5, 110);
    },
    clear: () => melody([["C6", 1], ["E6", 1], ["G6", 1], ["C7", 1], [null, 1], ["G6", 1], ["C7", 1], ["E7", 4]], 0.09),
    over: () => melody([["G5", 2], ["E5", 2], ["C5", 2], [null, 1], ["D5", 1], ["C5", 1], ["G4", 4]], 0.13, "square", 0.36),
  };

  // ---------- ゲーム状態 ----------
  let hiScore = parseInt(localStorage.getItem("usausa-hiscore") || "0", 10) || 0;
  let mode = "A";
  let stage = 1, score = 0, lives = 3;
  let state = "title", stateTime = 0, readyDur = 1500;
  let dots = new Set(), cakes = new Set();
  let player, mice = [];
  let power = 0, chain = 0, tickNo = 0, nextTick = 0, lastNow = 0;
  let popups = [];
  let newRecord = false;

  const conf = () => {
    const s = stage - 1;
    return mode === "A"
      ? { tick: Math.max(170, 300 - s * 12), mouse: Math.min(0.8, 0.5 + s * 0.04), chase: Math.min(0.7, 0.45 + s * 0.04), power: Math.max(16, 40 - s * 4) }
      : { tick: Math.max(120, 200 - s * 8), mouse: Math.min(0.92, 0.7 + s * 0.04), chase: Math.min(0.85, 0.68 + s * 0.03), power: Math.max(14, 32 - s * 4) };
  };

  function setState(s, now = performance.now()) {
    state = s;
    stateTime = now;
    document.getElementById("powerLed").classList.toggle("on", s !== "title");
    // あそんでいる間は、本体の上でスワイプしてもページがスクロールしないようにする
    document.body.classList.toggle("playing", s === "ready" || s === "play" || s === "dying" || s === "clear");
  }

  function resetPositions() {
    player = { x: START.x, y: START.y, prevX: START.x, prevY: START.y, dir: null, want: null, face: 1, anim: 0, movedAt: -1e9, movedTick: -1 };
    const count = mode === "A" && stage === 1 ? 2 : 3;
    const spots = [{ x: HOME.x, y: HOME.y - 1, wait: 3 }, { x: HOME.x, y: HOME.y, wait: 14 }, { x: HOME.x, y: HOME.y, wait: 28 }];
    mice = spots.slice(0, count).map((s, i) => ({
      x: s.x, y: s.y, prevX: s.x, prevY: s.y, dir: null, face: i % 2, frame: 0, pers: i,
      mode: "wait", wait: s.wait, scared: false, acc: 0, movedAt: -1e9, movedTick: -1,
    }));
    power = 0;
    chain = 0;
    popups = [];
  }

  function setupStage() {
    dots = new Set(DOT_CELLS);
    cakes = new Set(CAKE_CELLS);
    resetPositions();
  }

  function startGame(m) {
    mode = m;
    stage = 1;
    score = 0;
    lives = 3;
    newRecord = false;
    setupStage();
    readyDur = 1900;
    setState("ready");
    SFX.fanfare();
  }

  function toTitle() {
    saveHi();
    stage = 1;
    score = 0;
    lives = 3;
    setupStage();
    setState("title");
  }

  function addScore(v) {
    score = Math.min(99999, score + v);
    if (score > hiScore) {
      hiScore = score;
      newRecord = true;
      drawHi();
    }
  }
  function saveHi() {
    try { localStorage.setItem("usausa-hiscore", String(hiScore)); } catch (e) { /* 無視 */ }
    document.getElementById("hiNote").textContent = String(hiScore);
  }

  // ---------- 1コマ進める ----------
  function tick(now) {
    tickNo++;
    const p = player;
    const cf = conf();
    let ate = false;

    if (p.want && canGo(p.x, p.y, p.want)) p.dir = p.want;
    if (p.dir && canGo(p.x, p.y, p.dir)) {
      p.prevX = p.x; p.prevY = p.y;
      p.x += DIRS[p.dir][0]; p.y += DIRS[p.dir][1];
      p.movedAt = now; p.movedTick = tickNo;
      p.anim ^= 1;
      if (DIRS[p.dir][0]) p.face = DIRS[p.dir][0] > 0 ? 1 : 0;
      const key = p.y * COLS + p.x;
      if (dots.has(key)) {
        dots.delete(key);
        addScore(10);
        SFX.eat();
        ate = true;
      } else if (cakes.has(key)) {
        cakes.delete(key);
        addScore(50);
        startPower(cf);
        ate = true;
      } else if (power <= 0 && tickNo % 2 === 0) {
        SFX.step();
      }
    } else {
      p.anim = 0;
    }

    if (checkHit(now)) return;
    mice.forEach((m) => updateMouse(m, now, cf));
    if (checkHit(now)) return;

    if (power > 0) {
      power--;
      if (!ate) SFX.powerTick(tickNo);
      if (power === 0) mice.forEach((m) => { m.scared = false; });
    }

    if (dots.size === 0) {
      addScore(500);
      saveHi();
      setState("clear", now);
      SFX.clear();
    }
  }

  function startPower(cf) {
    power = cf.power;
    chain = 0;
    mice.forEach((m) => {
      if (m.mode === "flipped") return;
      m.scared = true;
      if (m.dir && canGo(m.x, m.y, OPP[m.dir])) m.dir = OPP[m.dir];
    });
    SFX.power();
  }

  function updateMouse(m, now, cf) {
    if (m.mode === "wait") {
      if (--m.wait <= 0) m.mode = "active";
      return;
    }
    if (m.mode === "flipped") {
      if (--m.wait <= 0) {
        Object.assign(m, { mode: "wait", wait: 10, x: HOME.x, y: HOME.y, prevX: HOME.x, prevY: HOME.y, dir: null, scared: false, acc: 0 });
      }
      return;
    }
    m.acc += m.scared ? 0.4 : cf.mouse;
    if (m.acc < 1) return;
    m.acc -= 1;
    const d = chooseDir(m, cf);
    if (!d) return;
    m.prevX = m.x; m.prevY = m.y;
    m.x += DIRS[d][0]; m.y += DIRS[d][1];
    m.dir = d;
    m.frame ^= 1;
    m.movedAt = now;
    m.movedTick = tickNo;
    if (DIRS[d][0]) m.face = DIRS[d][0] > 0 ? 1 : 0;
  }

  function chooseDir(m, cf) {
    let opts = DIR_KEYS.filter((d) => canGo(m.x, m.y, d) && d !== OPP[m.dir]);
    if (!opts.length) opts = DIR_KEYS.filter((d) => canGo(m.x, m.y, d));
    if (!opts.length) return null;
    const p = player;
    let tx = p.x, ty = p.y;
    if (m.pers === 1 && p.dir) { tx += DIRS[p.dir][0] * 3; ty += DIRS[p.dir][1] * 3; }
    const dist = (d) => {
      const nx = m.x + DIRS[d][0], ny = m.y + DIRS[d][1];
      return (nx - tx) ** 2 + (ny - ty) ** 2;
    };
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    if (m.scared) {
      if (Math.random() < 0.75) return opts.reduce((a, b) => (dist(b) > dist(a) ? b : a));
      return pick(opts);
    }
    const chase = cf.chase - (m.pers === 2 ? 0.25 : 0);
    if (Math.random() < chase) {
      const best = Math.min(...opts.map(dist));
      return pick(opts.filter((d) => dist(d) === best));
    }
    return pick(opts);
  }

  function checkHit(now) {
    const p = player;
    for (const m of mice) {
      if (m.mode !== "active") continue;
      const same = m.x === p.x && m.y === p.y;
      const swapped = m.movedTick === tickNo && p.movedTick === tickNo &&
        m.x === p.prevX && m.y === p.prevY && m.prevX === p.x && m.prevY === p.y;
      if (!same && !swapped) continue;
      if (m.scared) {
        const bonus = [200, 400, 800, 1600][Math.min(chain, 3)];
        chain++;
        addScore(bonus);
        m.mode = "flipped";
        m.scared = false;
        m.wait = 12;
        m.x = p.x; m.y = p.y;
        popups.push({ x: p.x, y: p.y, value: bonus, until: now + 1300 });
        SFX.flip();
      } else {
        setState("dying", now);
        SFX.miss();
        return true;
      }
    }
    return false;
  }

  // ---------- 入力 ----------
  function setDir(d) {
    if (!player) return;
    player.want = d;
    if (state !== "play") return;
    // 曲がれる方向を押したら、次のコマを待たずにすぐ動く（反応を良くする）
    const p = player, now = performance.now(), t = conf().tick;
    if (d !== p.dir && canGo(p.x, p.y, d) && now - p.movedAt > t * 0.45) {
      tick(now);
      nextTick = now + t;
    }
  }
  function doAction(a) {
    if (a === "gameA") startGame("A");
    else if (a === "gameB") startGame("B");
    else if (a === "sound") {
      muted = !muted;
      try { localStorage.setItem("usausa-muted", muted ? "1" : "0"); } catch (e) { /* 無視 */ }
      document.getElementById("btnSound").classList.toggle("off", muted);
      if (!muted) SFX.eat();
    } else if (a === "reset") toTitle();
  }

  document.querySelectorAll("button[data-dir], button[data-action]").forEach((btn) => {
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
    if (btn.dataset.action) {
      const release = () => btn.classList.remove("pressed");
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        unlockAudio();
        btn.classList.add("pressed");
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ }
        SFX.button();
        doAction(btn.dataset.action);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => btn.addEventListener(n, release));
    }
    // キーボードの Enter/Space でボタンを押したとき（フォーカス時）
    btn.addEventListener("click", (e) => {
      if (e.detail !== 0) return;
      if (btn.dataset.dir) setDir(btn.dataset.dir);
      else doAction(btn.dataset.action);
    });
  });
  document.getElementById("btnSound").classList.toggle("off", muted);

  const KEY_DIR = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right",
  };
  const KEY_ACT = { Enter: "gameA", " ": "gameA", b: "gameB", B: "gameB", m: "sound", M: "sound", r: "reset", R: "reset" };
  const btnFor = (k) => KEY_DIR[k]
    ? document.querySelector(`.dkey[data-dir="${KEY_DIR[k]}"]`)
    : document.querySelector(`[data-action="${KEY_ACT[k]}"]`);
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEY_DIR[e.key]) {
      e.preventDefault();
      setDir(KEY_DIR[e.key]);
      btnFor(e.key)?.classList.add("pressed");
    } else if (KEY_ACT[e.key]) {
      if (document.activeElement && document.activeElement.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
      e.preventDefault();
      if (e.repeat) return;
      btnFor(e.key)?.classList.add("pressed");
      SFX.button();
      doAction(KEY_ACT[e.key]);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (KEY_DIR[e.key] || KEY_ACT[e.key]) btnFor(e.key)?.classList.remove("pressed");
  });

  const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));

  // 十字キー：押したまま指をすべらせても方向が切り替わる（中央・すき間も反応）
  const dpadZone = document.querySelector(".dpad-wrap");
  const dpad = document.querySelector(".dpad");
  let dpadPointer = null, dpadDir = null;
  function dpadUpdate(e) {
    const r = dpad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 8) return;
    const d = dirOf(dx, dy);
    if (d === dpadDir) return;
    dpadDir = d;
    document.querySelectorAll(".dkey").forEach((k) => k.classList.toggle("pressed", k.dataset.dir === d));
    setDir(d);
  }
  function dpadRelease() {
    dpadPointer = null;
    dpadDir = null;
    document.querySelectorAll(".dkey").forEach((k) => k.classList.remove("pressed"));
  }
  dpadZone.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    unlockAudio();
    dpadPointer = e.pointerId;
    try { dpadZone.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ }
    dpadUpdate(e);
  });
  dpadZone.addEventListener("pointermove", (e) => { if (e.pointerId === dpadPointer) dpadUpdate(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => dpadZone.addEventListener(n, dpadRelease));
  dpadZone.addEventListener("contextmenu", (e) => e.preventDefault());

  // スワイプ：ゲーム機本体のどこでもOK（画面の下でスワイプすれば指でキャラが隠れない）
  // 画面上のタップは、モモちゃんから見てタップした方向へ
  const consoleEl = document.getElementById("console");
  let swipe = null;
  consoleEl.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, .dpad-wrap, a")) return;
    e.preventDefault();
    unlockAudio();
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, onScreen: e.target === canvas };
    try { consoleEl.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ }
  });
  consoleEl.addEventListener("pointermove", (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.hypot(dx, dy) < 16) return;
    setDir(dirOf(dx, dy));
    Object.assign(swipe, { x: e.clientX, y: e.clientY, moved: true });
  });
  consoleEl.addEventListener("pointerup", (e) => {
    if (swipe && e.pointerId === swipe.id && !swipe.moved && swipe.onScreen && player) {
      const r = canvas.getBoundingClientRect();
      const lx = ((e.clientX - r.left) / r.width) * W, ly = ((e.clientY - r.top) / r.height) * H;
      const dx = lx - (px(player.x) + C / 2), dy = ly - (py(player.y) + C / 2);
      if (Math.hypot(dx, dy) > 12) setDir(dirOf(dx, dy));
    }
    swipe = null;
  });
  consoleEl.addEventListener("pointercancel", () => { swipe = null; });

  // ---------- 描画 ----------
  function afterglow(sprite, item, now) {
    const t = now - item.movedAt;
    if (t < 110 && (item.prevX !== item.x || item.prevY !== item.y)) {
      litSprite(sprite, px(item.prevX), py(item.prevY), LIT_A * 0.55 * (1 - t / 110));
    }
  }

  function render(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1;
    if (staticLayer) ctx.drawImage(staticLayer, 0, 0, W, H);

    const playing = state === "play";
    const since = now - stateTime;

    // チョコ
    dots.forEach((k) => litSprite(SPR.choco, px(k % COLS), py(Math.floor(k / COLS))));
    // ケーキ（点滅）
    const cakeOn = !playing || Math.floor(now / 280) % 2 === 0;
    if (cakeOn) cakes.forEach((k) => litSprite(SPR.cake, px(k % COLS), py(Math.floor(k / COLS))));

    // ネズミロボ
    const drawn = new Set();
    mice.forEach((m) => {
      const key = m.y * COLS + m.x;
      // 気絶中はモモちゃんが見えるよう、同じマスのネズミロボは消灯
      if (state === "dying" && m.x === player.x && m.y === player.y) return;
      if (m.mode === "wait") {
        if (drawn.has(key)) return;
        drawn.add(key);
        const fr = Math.floor(now / 350) % 2;
        litSprite(SPR.mouse[m.face][fr][m.scared ? "scared" : "normal"], px(m.x), py(m.y));
        return;
      }
      if (m.mode === "flipped") {
        litSprite(SPR.flipped[m.face], px(m.x), py(m.y));
        return;
      }
      const warn = power > 0 && power < 9 && Math.floor(now / 140) % 2 === 0;
      const look = m.scared && !warn ? "scared" : "normal";
      const spr = SPR.mouse[m.face][m.frame][look];
      afterglow(spr, m, now);
      litSprite(spr, px(m.x), py(m.y));
    });

    // モモちゃん
    const p = player;
    if (state === "dying") {
      const fr = Math.floor(since / 160) % 2;
      litSprite(SPR.dizzy[fr], px(p.x), py(p.y));
      litSprite(SPR.stars[fr], px(p.x), py(p.y) - 8);
    } else {
      let spr;
      if (state === "title" || state === "ready" || state === "over") {
        const e = Math.floor(now / 420) % 2;
        spr = SPR.rabbit[p.face][e][state === "title" ? e : 0];
      } else {
        spr = SPR.rabbit[p.face][p.anim][p.anim];
      }
      let visible = true;
      if (state === "clear") visible = Math.floor(since / 160) % 2 === 0;
      if (power > 0 && playing) visible = Math.floor(now / 90) % 4 !== 3;
      if (visible) {
        if (playing) afterglow(spr, p, now);
        litSprite(spr, px(p.x), py(p.y));
      }
      // 予約中の方向（次に曲がれるところで曲がる）を小さな矢印で表示
      if (playing && p.want && p.want !== p.dir) {
        const [vx, vy] = DIRS[p.want];
        const cx = px(p.x) + C / 2 + vx * 19, cy = py(p.y) + C / 2 + vy * 19;
        litOn(ctx, () => {
          ctx.beginPath();
          ctx.moveTo(cx + vx * 5, cy + vy * 5);
          ctx.lineTo(cx - vx * 2 + vy * 5, cy - vy * 2 + vx * 5);
          ctx.lineTo(cx - vx * 2 - vy * 5, cy - vy * 2 - vx * 5);
          ctx.closePath();
          ctx.fill();
        }, LIT_A * 0.8);
      }
      // スーパーモモちゃんのハート演出
      if (power > 0 && playing) {
        const ph = Math.floor(now / 130) % 2;
        const spots = ph ? [[-7, -6], [25, 14]] : [[24, -7], [-6, 16]];
        spots.forEach(([dx, dy]) => litSprite(SPR.heart, px(p.x) + dx, py(p.y) + dy, LIT_A, 12));
      }
    }

    // ボーナス表示
    popups = popups.filter((pp) => pp.until > now);
    popups.forEach((pp) => {
      const s = String(pp.value);
      const dw = 6, dh = 11, gap = 2;
      const total = s.length * (dw + gap) - gap;
      const x0 = px(pp.x) + C / 2 - total / 2, y0 = py(pp.y) - 12;
      ctx.save();
      ctx.fillStyle = "#9EA792";
      rrect(ctx, x0 - 3, y0 - 2, total + 6, dh + 4, 2);
      ctx.fill();
      ctx.restore();
      [...s].forEach((ch, i) => litOn(ctx, () => sevenPath(ctx, x0 + i * (dw + gap), y0, dw, dh, SEG_BITS[+ch])));
    });

    drawHUD(now);
    drawMessage(now, since);
  }

  function drawHUD(now) {
    const s = HUD.score, st = HUD.stage;
    drawNumber(ctx, score, s.n, s.x, s.y, s.w, s.h, s.gap);
    drawNumber(ctx, stage, st.n, st.x, st.y, st.w, st.h, st.gap);
    if (state !== "title") {
      const m = mode === "A" ? HUD.modeA : HUD.modeB;
      litOn(ctx, () => segText(ctx, mode, m.x, m.y, 17));
    }
    if (power > 0 && (power > 8 || Math.floor(now / 120) % 2 === 0)) {
      litOn(ctx, () => segText(ctx, "SUPER", HUD.super.x, HUD.super.y, 12));
      const hs = HUD.superHeart;
      litOn(ctx, () => { heartPath(ctx, hs.x + hs.s / 2, hs.y + hs.s / 2, hs.s); ctx.fill(); });
    }
    if (!muted) litOn(ctx, () => segText(ctx, "♪", HUD.note.x, HUD.note.y, 20));
    HUD.hearts.forEach((hp, i) => {
      let on = i < lives;
      if (state === "dying" && i === lives - 1) on = Math.floor(now / 180) % 2 === 0;
      if (on) litOn(ctx, () => { heartPath(ctx, hp.x + hp.s / 2, hp.y + hp.s / 2, hp.s); ctx.fill(); });
    });
  }

  function panel(x, y, w, h) {
    ctx.save();
    const grd = ctx.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, "#A2AB96");
    grd.addColorStop(1, "#97A08B");
    ctx.fillStyle = grd;
    rrect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.restore();
    litOn(ctx, () => {
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      rrect(ctx, x + 4, y + 4, w - 8, h - 8, 7);
      ctx.stroke();
    });
  }

  function drawMessage(now, since) {
    const cx = W / 2;
    const blink = Math.floor(now / 450) % 2 === 0;
    if (state === "title") {
      panel(cx - 132, 150, 264, 118);
      litOn(ctx, () => {
        segText(ctx, "うさうさ", cx, 176, 16, "center");
        segText(ctx, "チョコっと大作戦", cx, 204, 25, "center");
      });
      if (blink) litOn(ctx, () => segText(ctx, "ゲームA・B でスタート", cx, 240, 13, "center", 700));
    } else if (state === "ready") {
      panel(cx - 96, 166, 192, 76);
      litOn(ctx, () => {
        segText(ctx, `STAGE ${stage}`, cx, 188, 13, "center", 700);
        segText(ctx, "よーい…スタート！", cx, 216, 19, "center");
      });
    } else if (state === "clear") {
      panel(cx - 112, 166, 224, 76);
      litOn(ctx, () => {
        segText(ctx, "ステージクリア！", cx, 194, 22, "center");
        segText(ctx, "ボーナス 500", cx, 222, 12, "center", 700);
      });
    } else if (state === "over") {
      panel(cx - 120, 146, 240, 126);
      litOn(ctx, () => {
        segText(ctx, "おしまい", cx, 178, 28, "center");
        segText(ctx, "GAME OVER", cx, 208, 16, "center");
      });
      if (newRecord) litOn(ctx, () => segText(ctx, "♥ ハイスコア更新！ ♥", cx, 232, 12, "center", 700));
      if (blink) litOn(ctx, () => segText(ctx, "ゲームA・B でもういちど", cx, 252, 11, "center", 700));
    }
  }

  function drawHi() {
    hctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    hctx.clearRect(0, 0, HW, HH);
    hctx.fillStyle = INK;
    hctx.globalAlpha = GHOST_A;
    for (let i = 0; i < 5; i++) sevenPath(hctx, 9 + i * 15, 3.5, 10, 15, 127);
    hctx.globalAlpha = 1;
    drawNumber(hctx, hiScore, 5, 9, 3.5, 10, 15, 5, { zeros: true });
    document.getElementById("hiNote").textContent = String(hiScore);
  }

  // ---------- メインループ ----------
  function frame(now) {
    if (now - lastNow > 400 && state === "play") nextTick = now; // タブ復帰時の暴走防止
    const since = now - stateTime;
    if (state === "ready" && since > readyDur) {
      setState("play", now);
      nextTick = now + conf().tick;
    } else if (state === "play") {
      let guard = 0;
      while (now >= nextTick && state === "play" && guard++ < 4) {
        tick(now);
        nextTick += conf().tick;
      }
    } else if (state === "dying" && since > 2100) {
      lives--;
      if (lives <= 0) {
        saveHi();
        setState("over", now);
        SFX.over();
      } else {
        resetPositions();
        readyDur = 1000;
        setState("ready", now);
      }
    } else if (state === "clear" && since > 2300) {
      stage++;
      setupStage();
      readyDur = 1300;
      setState("ready", now);
      SFX.fanfare();
    }
    render(now);
    lastNow = now;
    requestAnimationFrame(frame);
  }

  // ---------- 起動 ----------
  setupStage();
  buildStatic();
  drawHi();
  saveHi();
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load(`900 16px "Zen Maru Gothic"`, "うさチョコABC"),
      document.fonts.load(`700 16px "Zen Maru Gothic"`, "ゲームスタート"),
    ]).then(buildStatic).catch(() => {});
  }
  // 動作確認用（?debug のときだけ）
  if (/[?&]debug/.test(location.search)) {
    window.__usausa = {
      get: () => ({ state, score, lives, stage, power, dots: dots.size, player, mice }),
      warp: (x, y) => { Object.assign(player, { x, y, prevX: x, prevY: y }); },
      clearDots: (n) => { [...dots].slice(0, dots.size - n).forEach((k) => dots.delete(k)); },
    };
  }

  requestAnimationFrame((t) => { lastNow = t; stateTime = t; frame(t); });
})();
