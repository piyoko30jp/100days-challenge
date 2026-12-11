(() => {
  "use strict";

  const SETTINGS_KEY = "slide-puzzle:settings:v1";
  const BEST_KEY = "slide-puzzle:best:v1";
  const PICTURE_SIZE = 720;

  const SIZES = {
    3: { label: "入門", detail: "3×3（8パズル）" },
    4: { label: "標準", detail: "4×4（15パズル）" },
  };
  const THEMES = {
    number: { label: "数字パズル", picture: false },
    sun: { label: "絵柄：太陽と虹", picture: true },
    soda: { label: "絵柄：クリームソーダ", picture: true },
    daisy: { label: "絵柄：レトロ花柄", picture: true },
  };

  const $ = (id) => document.getElementById(id);
  const boardEl = $("board");
  const cellsEl = $("cells");
  const tilesEl = $("tiles");
  const messageEl = $("message");
  const dialog = $("clear-dialog");
  const cardCanvas = $("card-canvas");

  // ---------- 保存 ----------

  function readJson(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      return null;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) { /* 保存できない環境では、保存せずに続ける */ }
  }

  const saved = readJson(SETTINGS_KEY) || {};
  const settings = {
    size: saved.size === 4 ? 4 : 3,
    theme: THEMES[saved.theme] ? saved.theme : "number",
    guide: saved.guide === true,
    sound: saved.sound !== false,
  };
  const saveSettings = () => writeJson(SETTINGS_KEY, settings);

  function loadBest() {
    const best = readJson(BEST_KEY);
    return best && typeof best === "object" ? best : {};
  }

  // ---------- 状態 ----------

  let n = settings.size;
  let board = [];
  let moves = 0;
  let startedAt = 0;
  let elapsed = 0;
  let timerId = null;
  let solved = false;
  let hintTimer = null;
  let tileEls = [];

  const total = () => n * n;
  const solvedBoard = () => Array.from({ length: total() }, (_, i) => (i + 1) % total());
  const isSolved = (b) => b.every((v, i) => v === (i + 1) % total());

  // 完成形から有効な移動をランダムに100〜200回さかのぼる。必ず解ける盤面になる。
  function shuffledBoard() {
    let b;
    do {
      b = solvedBoard();
      let empty = total() - 1;
      let previous = -1;
      const steps = 100 + Math.floor(Math.random() * 101);
      for (let k = 0; k < steps; k++) {
        const options = neighbors(empty).filter((i) => i !== previous);
        const pick = options[Math.floor(Math.random() * options.length)];
        b[empty] = b[pick];
        b[pick] = 0;
        previous = empty;
        empty = pick;
      }
    } while (isSolved(b));
    return b;
  }

  function neighbors(index) {
    const r = Math.floor(index / n);
    const c = index % n;
    const list = [];
    if (r > 0) list.push(index - n);
    if (r < n - 1) list.push(index + n);
    if (c > 0) list.push(index - 1);
    if (c < n - 1) list.push(index + 1);
    return list;
  }

  // ---------- 効果音（Web Audio API） ----------

  let audioCtx = null;

  function audio() {
    if (!settings.sound) return null;
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state !== "running") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  // iPhone対策：マナーモードでも鳴らすため、無音のメディア再生で音声セッションを「再生」扱いにする
  let silentMedia = null;
  function startSilentMedia() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch (error) { /* 非対応なら無視 */ }
    try {
      if (!silentMedia) {
        const rate = 8000;
        const samples = 800;
        const bytes = new Uint8Array(44 + samples * 2);
        const view = new DataView(bytes.buffer);
        const text = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
        text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true); text(8, "WAVEfmt ");
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true);
        view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, samples * 2, true);
        silentMedia = new Audio(URL.createObjectURL(new Blob([bytes], { type: "audio/wav" })));
        silentMedia.loop = true;
        silentMedia.setAttribute("playsinline", "");
      }
      if (silentMedia.paused) silentMedia.play().catch(() => {});
    } catch (error) { /* 無視 */ }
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
    } catch (error) { /* 無視 */ }
  }
  ["touchend", "click", "keydown"].forEach((name) => document.addEventListener(name, unlockAudio, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && audioCtx && audioCtx.state !== "running") audioCtx.resume().catch(() => {});
  });

  // プラスチックのピースがぶつかる「カチャッ」
  function playClack(pitch = 1) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime;

    const length = Math.floor(a.sampleRate * 0.05);
    const buffer = a.createBuffer(1, length, a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    const noise = a.createBufferSource();
    noise.buffer = buffer;
    const band = a.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 2600 * pitch;
    band.Q.value = 1.1;
    const noiseGain = a.createGain();
    noiseGain.gain.value = 0.55;
    noise.connect(band).connect(noiseGain).connect(a.destination);
    noise.start(t);

    const tone = a.createOscillator();
    tone.type = "square";
    tone.frequency.setValueAtTime(1150 * pitch, t);
    tone.frequency.exponentialRampToValueAtTime(380 * pitch, t + 0.05);
    const toneGain = a.createGain();
    toneGain.gain.setValueAtTime(0.0001, t);
    toneGain.gain.exponentialRampToValueAtTime(0.16, t + 0.004);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    tone.connect(toneGain).connect(a.destination);
    tone.start(t);
    tone.stop(t + 0.09);
  }

  // クリア時のレトロな電子チャイム
  function playChime() {
    const a = audio();
    if (!a) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = a.currentTime + i * 0.15;
      const last = i === notes.length - 1;
      const length = last ? 1.1 : 0.32;
      [["triangle", 0.2], ["sine", 0.08]].forEach(([type, level], layer) => {
        const osc = a.createOscillator();
        osc.type = type;
        osc.frequency.value = freq * (layer === 0 ? 1 : 2);
        const gain = a.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(level, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        osc.connect(gain).connect(a.destination);
        osc.start(t);
        osc.stop(t + length + 0.05);
      });
    });
  }

  // ---------- 図案（Canvas） ----------

  const pictureCache = {};

  function pictureCanvas(theme) {
    if (!pictureCache[theme]) {
      const canvas = document.createElement("canvas");
      canvas.width = PICTURE_SIZE;
      canvas.height = PICTURE_SIZE;
      const ctx = canvas.getContext("2d");
      ({ sun: drawSun, soda: drawSoda, daisy: drawDaisy })[theme](ctx, PICTURE_SIZE);
      pictureCache[theme] = { canvas, url: canvas.toDataURL("image/png") };
    }
    return pictureCache[theme];
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 太陽と虹
  function drawSun(ctx, S) {
    const sky = ctx.createLinearGradient(0, 0, 0, S);
    sky.addColorStop(0, "#FDE68A");
    sky.addColorStop(1, "#FDBA74");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, S, S);

    const cx = S / 2;
    const cy = S * 0.36;
    const rays = 28;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = ((i + 1) / rays) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * S * 1.2, cy + Math.sin(a0) * S * 1.2);
      ctx.lineTo(cx + Math.cos(a1) * S * 1.2, cy + Math.sin(a1) * S * 1.2);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? "rgba(249, 115, 22, 0.5)" : "rgba(250, 204, 21, 0.55)";
      ctx.fill();
    }

    // 虹
    const colors = ["#DC2626", "#F97316", "#FACC15", "#16A34A", "#0EA5E9", "#7C3AED"];
    const band = S * 0.052;
    colors.forEach((color, i) => {
      ctx.beginPath();
      ctx.arc(cx, S * 1.02, S * 0.48 - i * band, Math.PI, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = band + 1;
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(cx, S * 1.02, S * 0.48 - 6 * band + band / 2, Math.PI, Math.PI * 2);
    ctx.fillStyle = "#FEF3C7";
    ctx.fill();

    // 太陽
    [["#EA580C", 0.19], ["#F97316", 0.165], ["#FACC15", 0.14], ["#FDE047", 0.11]].forEach(([color, r]) => {
      circle(ctx, cx, cy, S * r);
      ctx.fillStyle = color;
      ctx.fill();
    });
    ctx.strokeStyle = "#7C2D12";
    ctx.lineWidth = S * 0.012;
    ctx.lineCap = "round";
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.arc(cx + side * S * 0.045, cy - S * 0.02, S * 0.018, Math.PI, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(cx, cy + S * 0.01, S * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 雲
    ctx.fillStyle = "#FFFFFF";
    [[0.1, 0.99], [0.9, 0.99]].forEach(([x, y]) => {
      [[0, 0, 0.07], [0.06, -0.025, 0.06], [-0.06, -0.015, 0.05], [0.12, 0.005, 0.05]].forEach(([dx, dy, r]) => {
        circle(ctx, S * (x + dx * (x > 0.5 ? -1 : 1)), S * (y + dy), S * r);
        ctx.fill();
      });
    });
  }

  // クリームソーダ
  function drawSoda(ctx, S) {
    ctx.fillStyle = "#99F6E4";
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        circle(ctx, S * (0.05 + col * 0.11 + (row % 2) * 0.055), S * (0.04 + row * 0.1), S * 0.014);
        ctx.fill();
      }
    }

    // 背景のストライプとキラキラ
    ctx.fillStyle = "rgba(45, 212, 191, 0.35)";
    for (let i = 0; i < 6; i++) ctx.fillRect(S * (0.08 + i * 0.17), 0, S * 0.085, S * 0.88);
    ctx.fillStyle = "#FACC15";
    [[0.12, 0.2, 0.06], [0.88, 0.14, 0.05], [0.1, 0.6, 0.045], [0.9, 0.52, 0.065], [0.16, 0.8, 0.04], [0.86, 0.78, 0.045]].forEach(([x, y, r]) => {
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const radius = k % 2 ? r * S * 0.28 : r * S;
        const angle = (k / 8) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(S * x + Math.cos(angle) * radius, S * y + Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
    });

    // テーブル
    ctx.fillStyle = "#B45309";
    ctx.fillRect(0, S * 0.88, S, S * 0.12);
    ctx.fillStyle = "#D97706";
    ctx.fillRect(0, S * 0.88, S, S * 0.018);

    // コースター
    ctx.fillStyle = "#EA580C";
    ctx.beginPath();
    ctx.ellipse(S / 2, S * 0.885, S * 0.3, S * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FACC15";
    ctx.beginPath();
    ctx.ellipse(S / 2, S * 0.878, S * 0.25, S * 0.028, 0, 0, Math.PI * 2);
    ctx.fill();

    // グラス
    const glass = () => {
      ctx.beginPath();
      ctx.moveTo(S * 0.25, S * 0.3);
      ctx.lineTo(S * 0.75, S * 0.3);
      ctx.lineTo(S * 0.67, S * 0.86);
      ctx.quadraticCurveTo(S * 0.66, S * 0.89, S * 0.62, S * 0.89);
      ctx.lineTo(S * 0.38, S * 0.89);
      ctx.quadraticCurveTo(S * 0.34, S * 0.89, S * 0.33, S * 0.86);
      ctx.closePath();
    };
    glass();
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.fill();

    ctx.save();
    glass();
    ctx.clip();
    const soda = ctx.createLinearGradient(0, S * 0.3, 0, S * 0.9);
    soda.addColorStop(0, "#86EFAC");
    soda.addColorStop(1, "#16A34A");
    ctx.fillStyle = soda;
    ctx.fillRect(0, S * 0.34, S, S * 0.6);

    // 氷
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    [[0.4, 0.5, 0.11, -0.3], [0.58, 0.6, 0.1, 0.25], [0.46, 0.74, 0.1, 0.1]].forEach(([x, y, size, angle]) => {
      ctx.save();
      ctx.translate(S * x, S * y);
      ctx.rotate(angle);
      roundRect(ctx, -S * size / 2, -S * size / 2, S * size, S * size, S * 0.02);
      ctx.fill();
      ctx.restore();
    });
    // あわ
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = S * 0.006;
    [[0.32, 0.66, 0.018], [0.34, 0.5, 0.012], [0.66, 0.46, 0.016], [0.62, 0.8, 0.02], [0.5, 0.62, 0.012]].forEach(([x, y, r]) => {
      circle(ctx, S * x, S * y, S * r);
      ctx.stroke();
    });
    ctx.restore();

    // ストロー
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = S * 0.04;
    ctx.beginPath();
    ctx.moveTo(S * 0.45, S * 0.72);
    ctx.lineTo(S * 0.69, S * 0.07);
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.setLineDash([S * 0.035, S * 0.07]);
    ctx.beginPath();
    ctx.moveTo(S * 0.45, S * 0.72);
    ctx.lineTo(S * 0.69, S * 0.07);
    ctx.stroke();
    ctx.restore();

    // ガラスのふちとハイライト
    glass();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = S * 0.012;
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    roundRect(ctx, S * 0.285, S * 0.42, S * 0.022, S * 0.34, S * 0.011);
    ctx.fill();

    // アイスクリーム
    ctx.fillStyle = "#FEF3C7";
    ctx.beginPath();
    ctx.arc(S * 0.5, S * 0.3, S * 0.19, Math.PI, Math.PI * 2);
    // 下のふちは、とけかけのアイスのようにギザギザの半円を4つ並べる
    [0.6425, 0.5475, 0.4525, 0.3575].forEach((x) => {
      ctx.arc(S * x, S * 0.3, S * 0.0475, 0, Math.PI, false);
    });
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FDE68A";
    ctx.beginPath();
    ctx.arc(S * 0.5, S * 0.3, S * 0.19, Math.PI * 1.55, Math.PI * 1.95);
    ctx.arc(S * 0.5, S * 0.3, S * 0.15, Math.PI * 1.95, Math.PI * 1.55, true);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    circle(ctx, S * 0.42, S * 0.2, S * 0.025);
    ctx.fill();

    // さくらんぼ
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = S * 0.01;
    ctx.beginPath();
    ctx.moveTo(S * 0.53, S * 0.14);
    ctx.quadraticCurveTo(S * 0.56, S * 0.06, S * 0.62, S * 0.03);
    ctx.stroke();
    circle(ctx, S * 0.53, S * 0.14, S * 0.048);
    ctx.fillStyle = "#DC2626";
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    circle(ctx, S * 0.515, S * 0.125, S * 0.012);
    ctx.fill();
  }

  // レトロ花柄（マーガレット）
  function drawDaisy(ctx, S) {
    ctx.fillStyle = "#F97316";
    ctx.fillRect(0, 0, S, S);

    const spots = [];
    for (let row = -1; row <= 4; row++) {
      for (let col = -1; col <= 3; col++) {
        spots.push({
          x: S * (0.12 + (col + (row % 2 ? 0.5 : 0)) * 0.34),
          y: S * (0.1 + row * 0.27),
          kind: (row + col + 8) % 2,
        });
      }
    }

    // 葉
    spots.forEach((spot, i) => {
      [[0.17, 0.09], [-0.17, 0.09]].forEach(([dx, dy], side) => {
        ctx.save();
        ctx.translate(spot.x + S * dx * 0.55, spot.y + S * dy * 1.7);
        ctx.rotate(side ? -0.7 : 0.7);
        ctx.fillStyle = (i + side) % 2 ? "#65A30D" : "#A3E635";
        ctx.beginPath();
        ctx.ellipse(0, 0, S * 0.055, S * 0.022, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    });

    // 花
    spots.forEach(({ x, y, kind }) => {
      const petal = kind ? "#FDE047" : "#FFFFFF";
      const center = kind ? "#C2410C" : "#FACC15";
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((i / 12) * Math.PI * 2);
        ctx.fillStyle = petal;
        ctx.beginPath();
        ctx.ellipse(S * 0.085, 0, S * 0.07, S * 0.03, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      circle(ctx, x, y, S * 0.05);
      ctx.fillStyle = center;
      ctx.fill();
      ctx.fillStyle = kind ? "#FDBA74" : "#EA580C";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        circle(ctx, x + Math.cos(a) * S * 0.028, y + Math.sin(a) * S * 0.028, S * 0.006);
        ctx.fill();
      }
    });
  }

  // ---------- 盤面の描画 ----------

  const isPicture = () => THEMES[settings.theme].picture;

  function buildBoard() {
    boardEl.dataset.size = String(n);
    cellsEl.replaceChildren(...Array.from({ length: total() }, () => {
      const cell = document.createElement("div");
      cell.className = "cell";
      return cell;
    }));

    tileEls = [];
    for (let v = 1; v <= total(); v++) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.dataset.value = String(v);
      const home = v - 1;
      tile.style.setProperty("--hr", String(Math.floor(home / n)));
      tile.style.setProperty("--hc", String(home % n));
      if ((Math.floor(home / n) + (home % n)) % 2) tile.classList.add("tone-b");
      if (v === total()) tile.classList.add("is-last");

      const label = document.createElement("span");
      label.className = "tile-label";
      label.textContent = String(v);
      const guide = document.createElement("span");
      guide.className = "guide";
      guide.textContent = String(v);
      tile.append(label, guide);

      tile.addEventListener("click", () => onTileClick(v));
      tilesEl.append(tile);
      tileEls[v] = tile;
    }
    applyTheme();
    renderTiles();
  }

  function applyTheme() {
    const picture = isPicture();
    boardEl.classList.toggle("is-picture", picture);
    boardEl.classList.toggle("guide-on", settings.guide);
    const url = picture ? `url("${pictureCanvas(settings.theme).url}")` : "";
    tileEls.forEach((tile) => {
      if (tile) tile.style.backgroundImage = url;
    });
    $("guide-button").hidden = !picture;
    $("guide-button").setAttribute("aria-checked", String(settings.guide));
    tileEls.forEach((tile, v) => {
      if (tile) tile.setAttribute("aria-label", picture ? `絵柄のピース ${v}番` : `${v}番のピース`);
    });
  }

  function renderTiles() {
    for (let v = 1; v <= total(); v++) {
      const tile = tileEls[v];
      const index = v === total() && !solved ? total() - 1 : board.indexOf(v);
      const placed = index < 0 ? total() - 1 : index;
      tile.style.setProperty("--r", String(Math.floor(placed / n)));
      tile.style.setProperty("--c", String(placed % n));
      tile.classList.toggle("is-home", placed === v - 1);
    }
    boardEl.classList.toggle("is-solved", solved);
    tileEls.forEach((tile) => { if (tile) tile.disabled = solved || tile.classList.contains("is-last"); });
  }

  // ---------- 操作 ----------

  function say(text) {
    messageEl.textContent = text;
  }

  function clearHint() {
    clearTimeout(hintTimer);
    tileEls.forEach((tile) => tile && tile.classList.remove("is-hint"));
  }

  function move(index) {
    const empty = board.indexOf(0);
    const sameRow = Math.floor(index / n) === Math.floor(empty / n);
    const sameCol = index % n === empty % n;
    if (index === empty || (!sameRow && !sameCol)) return false;

    const step = sameRow ? (index > empty ? 1 : -1) : (index > empty ? n : -n);
    for (let i = empty; i !== index; i += step) board[i] = board[i + step];
    board[index] = 0;
    return true;
  }

  function onTileClick(value) {
    if (solved) return;
    const index = board.indexOf(value);
    clearHint();
    if (!move(index)) {
      const tile = tileEls[value];
      tile.classList.remove("is-shake");
      void tile.offsetWidth;
      tile.classList.add("is-shake");
      say("そのピースは動かせません。空きマスと同じ列か行のピースを選んでください。");
      return;
    }
    afterMove();
  }

  function moveByKey(key) {
    if (solved) return;
    const empty = board.indexOf(0);
    const r = Math.floor(empty / n);
    const c = empty % n;
    // 矢印の向きに、ピースが動く
    const from = { ArrowUp: [r + 1, c], ArrowDown: [r - 1, c], ArrowLeft: [r, c + 1], ArrowRight: [r, c - 1] }[key];
    if (!from || from[0] < 0 || from[0] >= n || from[1] < 0 || from[1] >= n) return;
    clearHint();
    move(from[0] * n + from[1]);
    afterMove();
  }

  function afterMove() {
    if (!startedAt) startTimer();
    moves += 1;
    $("moves").textContent = String(moves);
    say("");
    playClack();
    solved = isSolved(board);
    renderTiles();
    if (solved) finish();
  }

  // ---------- 時間 ----------

  function formatTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function startTimer() {
    startedAt = Date.now();
    timerId = setInterval(() => {
      elapsed = Math.floor((Date.now() - startedAt) / 1000);
      $("time").textContent = formatTime(elapsed);
    }, 250);
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
    if (startedAt) elapsed = Math.floor((Date.now() - startedAt) / 1000);
    $("time").textContent = formatTime(elapsed);
  }

  // ---------- 新しいゲーム ----------

  function newGame() {
    clearHint();
    stopTimer();
    startedAt = 0;
    elapsed = 0;
    moves = 0;
    solved = false;
    plan = new Map();
    board = shuffledBoard();
    $("moves").textContent = "0";
    $("time").textContent = "0:00";
    say("ピースをタップして動かしましょう。");
    renderTiles();
    renderBest();
  }

  const inProgress = () => moves > 0 && !solved;

  // ---------- ヒント（次の1手） ----------

  // 反復深化A*で、完成までの手順を丸ごと探す。まず最短を狙い、時間がかかる盤面は
  // 「少し遠回りでも早く見つかる」探し方に切り替える。見つからなければ null。
  function findPlan(start) {
    const dist = (v, i) => (v === 0 ? 0
      : Math.abs(Math.floor(i / n) - Math.floor((v - 1) / n)) + Math.abs((i % n) - ((v - 1) % n)));

    function attempt(weight, limit) {
      const b = start.slice();
      let empty = b.indexOf(0);
      const h0 = b.reduce((sum, v, i) => sum + dist(v, i), 0);
      let nodes = 0;
      const path = [];

      function search(g, h, previous, bound) {
        const f = g + weight * h;
        if (f > bound) return f;
        if (h === 0) return -1;
        if (++nodes > limit) return Infinity;
        let min = Infinity;
        for (const target of neighbors(empty)) {
          if (target === previous) continue;
          const v = b[target];
          const delta = dist(v, empty) - dist(v, target);
          const old = empty;
          b[old] = v;
          b[target] = 0;
          empty = target;
          const result = search(g + 1, h + delta, old, bound);
          b[target] = v;
          b[old] = 0;
          empty = old;
          if (result === -1) {
            path.push(target);
            return -1;
          }
          if (result < min) min = result;
        }
        return min;
      }

      let bound = weight * h0;
      for (;;) {
        const result = search(0, h0, -1, bound);
        if (result === -1) return path.reverse();
        if (result === Infinity) return null;
        bound = result;
      }
    }

    return attempt(1, 150000) || attempt(2.5, 300000) || attempt(5, 600000);
  }

  // 手順を「盤面 → 次に動かすピースの位置」の対応表にしておく。
  // ヒントどおりに進めても、いったん別の手を打っても、表にあればすぐ答えられる。
  let plan = new Map();

  function hintFor(current) {
    const key = current.join(",");
    if (!plan.has(key)) {
      const steps = findPlan(current);
      plan = new Map();
      if (steps) {
        const walk = current.slice();
        steps.forEach((target) => {
          const empty = walk.indexOf(0);
          plan.set(walk.join(","), target);
          walk[empty] = walk[target];
          walk[target] = 0;
        });
      }
    }
    return plan.get(key);
  }

  // 手順が見つからないときの予備：完成に最も近づく1手
  function greedyHint() {
    const empty = board.indexOf(0);
    const dist = (v, i) => Math.abs(Math.floor(i / n) - Math.floor((v - 1) / n)) + Math.abs((i % n) - ((v - 1) % n));
    return neighbors(empty).sort((a, b) =>
      (dist(board[a], empty) - dist(board[a], a)) - (dist(board[b], empty) - dist(board[b], b)))[0];
  }

  function showHint() {
    if (solved) return;
    const index = hintFor(board) ?? greedyHint();
    const value = board[index];
    clearHint();
    tileEls[value].classList.add("is-hint");
    say(isPicture()
      ? "光っているピースを、空きマスへ動かしてみましょう。"
      : `光っている「${value}」を、空きマスへ動かしてみましょう。`);
    hintTimer = setTimeout(() => tileEls[value] && tileEls[value].classList.remove("is-hint"), 4000);
  }

  // ---------- クリア ----------

  const PRAISE = {
    3: [
      "ひとつひとつ丁寧に考えた、すてきなクリアです。頭の体操、おみごと！",
      "最後まであきらめない姿勢が光りました。すばらしい集中力です！",
      "落ち着いて考えられましたね。気持ちのよい完成です、おめでとう！",
    ],
    4: [
      "4×4を完成させるなんて大したものです。集中力と粘り強さに拍手！",
      "むずかしい盤面を見事にクリア。ひらめきと根気の勝利です！",
      "最後までやりとげた、あなたの力に脱帽です。おめでとうございます！",
    ],
  };

  let lastResult = null;

  function finish() {
    stopTimer();
    clearHint();
    const best = loadBest();
    const key = String(n);
    const previous = best[key] || {};
    const newMoves = !previous.moves || moves < previous.moves;
    const newTime = !previous.time || elapsed < previous.time;
    best[key] = {
      moves: newMoves ? moves : previous.moves,
      time: newTime ? elapsed : previous.time,
    };
    writeJson(BEST_KEY, best);
    renderBest();

    lastResult = {
      n,
      theme: settings.theme,
      time: elapsed,
      moves,
      date: new Date(),
      newBest: Boolean(newMoves || newTime) && Boolean(previous.moves),
      firstClear: !previous.moves,
      praise: PRAISE[n][moves % PRAISE[n].length],
    };

    say("完成です！おめでとうございます！");
    setTimeout(playClack, 0, 1.3);
    setTimeout(playChime, 380);
    setTimeout(openClearDialog, 1100);
  }

  function renderBest() {
    const best = loadBest()[String(n)];
    $("best-moves").textContent = best ? `最少 ${best.moves}手` : "最少 ―";
    $("best-time").textContent = best ? `最速 ${formatTime(best.time)}` : "最速 ―";
  }

  async function openClearDialog() {
    if (!lastResult) return;
    $("record-note").textContent = lastResult.firstClear
      ? "このむずかしさの、はじめての記録です！"
      : lastResult.newBest ? "自己ベストを更新しました！" : "";
    if (!dialog.open) dialog.showModal();
    drawCard();
    await loadCardFonts();
    if (dialog.open) drawCard();
  }

  // ---------- 記念カード（Canvas） ----------

  const FONT_JA = '"Noto Sans JP", sans-serif';
  const FONT_NUM = '"Fredoka", "Noto Sans JP", sans-serif';

  async function loadCardFonts() {
    if (!document.fonts || !lastResult) return;
    const text = "脳トレ達成記念タイムふんびょう手数日付完成入門標準絵柄数字パズル太陽と虹クリームソーダレトロ花柄" +
      lastResult.praise + "0123456789年月日:×（）";
    try {
      await Promise.all([
        document.fonts.load(`900 40px "Noto Sans JP"`, text),
        document.fonts.load(`700 40px "Noto Sans JP"`, text),
        document.fonts.load(`700 40px Fredoka`, "0123456789:RETROPLASTICSLIDEPUZZLE"),
      ]);
    } catch (error) { /* 読み込めない場合は端末のフォントで描く */ }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    let line = "";
    let currentY = y;
    [...text].forEach((char) => {
      if (ctx.measureText(line + char).width > maxWidth && line) {
        if ("。、！？」）".includes(char)) {
          // 句読点などが行の先頭に来ないよう、前の行に入れる
          ctx.fillText(line + char, x, currentY);
          line = "";
        } else {
          ctx.fillText(line, x, currentY);
          line = char;
        }
        currentY += lineHeight;
      } else {
        line += char;
      }
    });
    if (line) ctx.fillText(line, x, currentY);
  }

  function drawCard() {
    const r = lastResult;
    if (!r) return;
    const ctx = cardCanvas.getContext("2d");
    const W = 1200;
    const H = 800;

    // 背景：サンバースト
    ctx.fillStyle = "#EA580C";
    ctx.fillRect(0, 0, W, H);
    const rays = 36;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = ((i + 1) / rays) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(900, 330);
      ctx.lineTo(900 + Math.cos(a0) * 1400, 330 + Math.sin(a0) * 1400);
      ctx.lineTo(900 + Math.cos(a1) * 1400, 330 + Math.sin(a1) * 1400);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? "#F97316" : "#FB923C";
      ctx.fill();
    }
    roundRect(ctx, 24, 24, W - 48, H - 48, 36);
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 10;
    ctx.stroke();

    // 左：濃紺のプレート
    roundRect(ctx, 66, 66, 640, 668, 28);
    ctx.fillStyle = "#1E293B";
    ctx.fill();
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    roundRect(ctx, 104, 104, 270, 56, 28);
    ctx.fillStyle = "#FACC15";
    ctx.fill();
    ctx.fillStyle = "#09090B";
    ctx.font = `900 30px ${FONT_JA}`;
    ctx.fillText("脳トレ達成記念", 128, 142);

    ctx.fillStyle = "#FFFFFF";
    let size = 54;
    const themeName = THEMES[r.theme].label;
    ctx.font = `900 ${size}px ${FONT_JA}`;
    while (ctx.measureText(themeName).width > 560 && size > 28) {
      size -= 2;
      ctx.font = `900 ${size}px ${FONT_JA}`;
    }
    ctx.fillText(themeName, 104, 238);

    ctx.fillStyle = "#FACC15";
    ctx.font = `700 32px ${FONT_JA}`;
    ctx.fillText(`${SIZES[r.n].label}　${SIZES[r.n].detail}`, 104, 292);

    ctx.fillStyle = "#475569";
    ctx.fillRect(104, 322, 564, 3);

    const rows = [
      ["タイム", formatTime(r.time), ""],
      ["手　数", String(r.moves), "手"],
    ];
    rows.forEach(([label, value, unit], i) => {
      const y = 398 + i * 92;
      ctx.fillStyle = "#94A3B8";
      ctx.font = `700 30px ${FONT_JA}`;
      ctx.fillText(label, 104, y);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 70px ${FONT_NUM}`;
      ctx.fillText(value, 260, y + 4);
      if (unit) {
        const width = ctx.measureText(value).width;
        ctx.font = `700 34px ${FONT_JA}`;
        ctx.fillText(unit, 260 + width + 8, y + 4);
      }
    });
    ctx.fillStyle = "#94A3B8";
    ctx.font = `700 30px ${FONT_JA}`;
    ctx.fillText("日　付", 104, 582);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 40px ${FONT_JA}`;
    const d = r.date;
    ctx.fillText(`${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`, 260, 584);

    roundRect(ctx, 96, 622, 580, 92, 16);
    ctx.fillStyle = "#FEF9C3";
    ctx.fill();
    ctx.fillStyle = "#7C2D12";
    ctx.font = `900 26px ${FONT_JA}`;
    wrapText(ctx, r.praise, 116, 658, 540, 34);

    // 右：完成した図案
    const px = 758;
    const py = 120;
    const ps = 372;
    roundRect(ctx, px + 10, py + 12, ps + 36, ps + 36, 26);
    ctx.fillStyle = "#7C2D12";
    ctx.fill();
    roundRect(ctx, px, py, ps + 36, ps + 36, 26);
    ctx.fillStyle = "#FACC15";
    ctx.fill();
    ctx.save();
    roundRect(ctx, px + 18, py + 18, ps, ps, 14);
    ctx.clip();
    if (THEMES[r.theme].picture) {
      ctx.drawImage(pictureCanvas(r.theme).canvas, px + 18, py + 18, ps, ps);
    } else {
      drawNumberThumb(ctx, px + 18, py + 18, ps, r.n);
    }
    ctx.restore();

    roundRect(ctx, px + 18, py + ps + 70, ps, 64, 32);
    ctx.fillStyle = "#22D3EE";
    ctx.fill();
    ctx.fillStyle = "#083344";
    ctx.font = `700 40px ${FONT_NUM}`;
    ctx.textAlign = "center";
    ctx.fillText("COMPLETE!", px + 18 + ps / 2, py + ps + 116);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 26px ${FONT_NUM}`;
    ctx.fillText("RETRO PLASTIC", px + 18 + ps / 2, 702);
    ctx.fillText("SLIDE PUZZLE · 1970s", px + 18 + ps / 2, 736);

    if (r.newBest) {
      ctx.save();
      ctx.translate(1110, 150);
      ctx.rotate(0.22);
      circle(ctx, 0, 0, 74);
      ctx.fillStyle = "#22D3EE";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();
      ctx.fillStyle = "#083344";
      ctx.font = `900 30px ${FONT_JA}`;
      ctx.fillText("自己", 0, -6);
      ctx.fillText("ベスト！", 0, 30);
      ctx.restore();
    }

    cardCanvas.setAttribute("aria-label",
      `脳トレ達成記念カード。${themeName}、${SIZES[r.n].label}。タイム${formatTime(r.time)}、${r.moves}手。`);
  }

  function drawNumberThumb(ctx, x, y, size, count) {
    ctx.fillStyle = "#27201C";
    ctx.fillRect(x, y, size, size);
    const gap = 8;
    const tile = (size - gap * (count + 1)) / count;
    for (let i = 0; i < count * count; i++) {
      const r = Math.floor(i / count);
      const c = i % count;
      const tx = x + gap + c * (tile + gap);
      const ty = y + gap + r * (tile + gap);
      roundRect(ctx, tx, ty, tile, tile, 10);
      ctx.fillStyle = "#22D3EE";
      ctx.fill();
      ctx.fillStyle = "#083344";
      ctx.font = `700 ${Math.round(tile * 0.55)}px ${FONT_NUM}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), tx + tile / 2, ty + tile / 2 + 3);
    }
    ctx.textBaseline = "alphabetic";
  }

  function saveCard() {
    const d = lastResult.date;
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const link = document.createElement("a");
    link.href = cardCanvas.toDataURL("image/png");
    link.download = `slide-puzzle-${stamp}.png`;
    document.body.append(link);
    link.click();
    link.remove();
  }

  // ---------- 設定の切り替え ----------

  function syncSettingsUi() {
    document.querySelectorAll("[data-size]").forEach((b) => {
      if (b.classList.contains("choice")) b.setAttribute("aria-pressed", String(Number(b.dataset.size) === n));
    });
    document.querySelectorAll("[data-theme]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.theme === settings.theme));
    });
    const on = settings.sound;
    $("sound-button").setAttribute("aria-pressed", String(on));
    $("sound-label").textContent = on ? "効果音 ON" : "効果音 OFF";
  }

  document.querySelectorAll(".choice[data-size]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = Number(button.dataset.size);
      if (next === n) return;
      if (inProgress() && !window.confirm("今のゲームをやめて、むずかしさを変えますか？")) return;
      n = next;
      settings.size = next;
      saveSettings();
      syncSettingsUi();
      tilesEl.replaceChildren();
      solved = false;
      buildBoard();
      newGame();
    });
  });

  // 図案は、進行中の盤面をそのままに着せ替える
  document.querySelectorAll(".choice[data-theme]").forEach((button) => {
    button.addEventListener("click", () => {
      settings.theme = button.dataset.theme;
      saveSettings();
      syncSettingsUi();
      applyTheme();
    });
  });

  $("guide-button").addEventListener("click", () => {
    settings.guide = !settings.guide;
    saveSettings();
    applyTheme();
  });

  $("sound-button").addEventListener("click", () => {
    settings.sound = !settings.sound;
    saveSettings();
    syncSettingsUi();
    if (settings.sound) playClack();
  });

  $("hint-button").addEventListener("click", showHint);
  $("shuffle-button").addEventListener("click", () => {
    if (inProgress() && !window.confirm("今のゲームをやめて、最初からやり直しますか？")) return;
    newGame();
  });

  $("save-button").addEventListener("click", saveCard);
  $("again-button").addEventListener("click", () => {
    dialog.close();
    newGame();
    window.scrollTo(0, 0);
  });
  $("close-button").addEventListener("click", () => dialog.close());

  document.addEventListener("keydown", (event) => {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    moveByKey(event.key);
  });

  // ---------- 開始 ----------

  syncSettingsUi();
  buildBoard();
  newGame();
})();
