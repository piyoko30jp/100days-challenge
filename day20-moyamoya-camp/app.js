'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==================== 内容 ==================== */
  const EXAMPLES = ['今日はもう疲れた', '返事がこない', '言い方が気になった', 'また断れなかった', '比べて落ち込んだ', 'うまく言えない'];
  const BLESSINGS = [
    'おつかれさまでした', 'それはもう\n手放して大丈夫', 'ここに置いていって\nいいですよ', 'よく持っていましたね',
    '煙といっしょに\n遠くへ行きました', '今夜はもう\n考えなくて大丈夫', 'ちゃんと\n光になりました', '肩の荷が\nひとつ減りました',
    '夜空が\n受け取りました', '書いてくれて\nありがとう', '少しだけ\n軽くなりますように', 'もう\n抱えていなくていいよ',
    'あたたかくして\n休みましょう', 'きれいに\n燃えました', 'その気持ちも\n星になりました', 'ゆっくり\n息をはいて'
  ];
  const WEIGHTS = { s: { pt: 10, burn: 3.3, sparks: 70 }, m: { pt: 25, burn: 3.7, sparks: 105 }, l: { pt: 50, burn: 4.2, sparks: 150 } };
  const LEVELS = [
    { at: 0, items: ['種火', '三日月'] },
    { at: 50, items: ['星空', 'マグカップ'], say: '星が増えて、あたたかい飲みものが届きました' },
    { at: 150, items: ['ランタン', '丸太の椅子'], say: 'ランタンと、丸太の椅子が置かれました' },
    { at: 300, items: ['流れ星', '安定した焚き火'], say: 'ときどき、流れ星が見えるようになりました' },
    { at: 500, items: ['猫', 'オーロラ'], say: '猫がとなりに来ました。空にはオーロラが' }
  ];
  const FIRE_SIZE = [0.46, 0.58, 0.68, 0.76, 0.82];

  /* ==================== 保存（数とアイテムだけ。本文は保存しない） ==================== */
  const KEY = 'day20-moyamoya-camp';
  const save = { released: 0, points: 0, items: [] };
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k of ['released', 'points']) if (Number.isFinite(d[k]) && d[k] > 0) save[k] = Math.floor(d[k]);
  } catch { /* 読めなければ初期状態 */ }
  const levelOf = p => LEVELS.filter(l => p >= l.at).length;
  let level = levelOf(save.points);
  let tonight = 0;
  const store = () => {
    save.items = LEVELS.slice(0, level).flatMap(l => l.items);
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 保存できなくても遊べる */ }
  };

  /* ==================== 風景の生成（SVG） ==================== */
  function seeded(a) {
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const LAND_X = 1600, LAND_Y = 420; // 焚き火の根元が来る位置
  (function buildLand() {
    const r = seeded(20);
    const tree = (x, base, h) => {
      const w = h * 0.34, tiers = 5; let L = '', R = '';
      for (let i = 1; i <= tiers; i++) {
        const y = base - h + h * 0.94 * i / tiers, ww = w * (0.22 + 0.78 * i / tiers) / 1.4;
        L = `L${(x - ww * 0.5).toFixed(1)} ${(y - h * 0.035).toFixed(1)}L${(x - ww).toFixed(1)} ${y.toFixed(1)}` .split('L').filter(Boolean).reverse().map(p => 'L' + p).join('') + L;
        R += `L${(x + ww).toFixed(1)} ${y.toFixed(1)}L${(x + ww * 0.5).toFixed(1)} ${(y - h * 0.035).toFixed(1)}`;
      }
      return `M${x} ${(base - h).toFixed(1)}${R}L${x} ${base + 8}${L}Z`;
    };
    const ridge = (y, amp, f, ph) => {
      let d = `M0 1600V${y}`;
      for (let x = 0; x <= 3200; x += 40) d += `L${x} ${(y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 2) * amp * 0.35).toFixed(1)}`;
      return d + 'V1600Z';
    };
    const row = (step, base, h0, h1) => {
      let d = '';
      for (let x = 0; x < 3200; x += step * (0.6 + r() * 0.8)) {
        const far = smooth(120, 760, Math.abs(x - LAND_X));
        d += tree(Math.round(x), base + r() * 8, lerp(h0, h1, far) * (0.65 + r() * 0.6));
      }
      return d;
    };
    $('land').innerHTML = `
      <defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131a35"/><stop offset=".22" stop-color="#0b1024"/><stop offset="1" stop-color="#070a18"/></linearGradient></defs>
      <path d="${ridge(290, 34, 0.0052, 1)}" fill="#2a3263"/>
      <path d="${ridge(330, 20, 0.0071, 4)}" fill="#1e2650"/>
      <path d="${row(30, 372, 52, 110)}" fill="#172044"/>
      <path d="${row(44, 390, 66, 215)}" fill="#0e1531"/>
      <path d="M0 1600V384Q800 372 1600 388T3200 382V1600Z" fill="url(#gr)"/>`;
  })();

  const sky = $('sky');
  (function buildStars() {
    const r = seeded(77);
    const dots = (n, big) => Array.from({ length: n }, () =>
      `<circle cx="${(r() * 100).toFixed(1)}%" cy="${(r() * 62).toFixed(1)}%" r="${(0.5 + r() * big).toFixed(2)}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`).join('');
    sky.innerHTML = `<g fill="#fff"><g class="tw">${dots(20, 0.9)}</g><g class="tw b">${dots(14, 0.9)}</g></g>
      <g class="more" id="moreStars" fill="#eef2ff"><g class="tw">${dots(85, 1.1)}</g><g class="tw b">${dots(75, 1.3)}</g></g><g id="wishes" fill="#ffdb8c"></g>`;
  })();
  // 手放した数だけ、夜空に小さな金色の星が残る
  function addWish(i, isNew) {
    if (i >= 150) return;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (4 + (0.31 + i * 0.6180339) % 1 * 92).toFixed(2) + '%');
    c.setAttribute('cy', (13 + (0.2 + i * 0.7548777) % 1 * 34).toFixed(2) + '%');
    c.setAttribute('r', 1.7);
    c.setAttribute('class', isNew ? 'wish new' : 'wish');
    $('wishes').append(c);
  }
  for (let i = 0; i < save.released; i++) { if (i >= 150) break; addWish(i); }

  /* ==================== 表示 ==================== */
  let shownPoints = save.points;
  function renderStats() {
    $('stReleased').textContent = save.released;
    $('stTonight').textContent = tonight ? `今夜 ${tonight}` : '';
    $('stPoints').textContent = Math.round(shownPoints);
    $('stLevel').textContent = level;
    const next = LEVELS[level];
    $('stNext').textContent = next ? `次まで ${Math.max(0, next.at - Math.round(shownPoints))}` : '';
  }
  function renderCamp() {
    document.querySelectorAll('.item').forEach(e => e.classList.toggle('on', level >= +e.dataset.need));
    $('moreStars').classList.toggle('on', level >= 2);
    $('aurora').classList.toggle('on', level >= 5);
  }
  let toastTimer;
  function toast(text) {
    $('toast').textContent = text; $('toast').classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 5200);
  }

  /* ==================== カメラ：風景と炎をまとめて動かす ==================== */
  const stage = $('stage'), fx = $('fx'), g = fx.getContext('2d');
  const desk = $('desk'), paper = $('paper'), memo = $('memo');
  let W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: 0, s: 1, tx: 0, ty: 0, ts: 1 };
  let watching = false, scene = null; // scene: 燃焼〜成仏の進行
  function aim(snap) {
    const side = H <= 520 && W > H;
    if (watching || scene) {
      cam.tx = W / 2; cam.ty = H * 0.76; cam.ts = clamp(Math.min(W / 420, H / 560), 0.5, 1.6);
    } else if (side) {
      cam.tx = W * 0.79; cam.ty = H * 0.8; cam.ts = clamp(Math.min(W * 0.42 / 420, H / 420), 0.45, 1);
    } else {
      cam.tx = W / 2; cam.ty = H - desk.offsetHeight - 52;
      cam.ts = clamp(Math.min(W / 420, (cam.ty - 90) / 290), 0.5, 1.25);
    }
    if (snap) { cam.x = cam.tx; cam.y = cam.ty; cam.s = cam.ts; }
  }
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
    aim(true); placeCamp();
  }
  function placeCamp() {
    const t = `translate(${cam.x.toFixed(2)}px,${cam.y.toFixed(2)}px) scale(${cam.s.toFixed(4)})`;
    $('camp').style.transform = $('campFront').style.transform = t;
    $('land').style.transform = `translate(${(cam.x - LAND_X).toFixed(2)}px,${(cam.y - LAND_Y).toFixed(2)}px)`;
  }

  /* ==================== ノイズ ==================== */
  const NS = 64, noiseTex = new Float32Array(NS * NS);
  { const r = seeded(5); for (let i = 0; i < noiseTex.length; i++) noiseTex[i] = r(); }
  function noise(x, y) {
    let xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const x0 = xi & 63, x1 = xi + 1 & 63, y0 = (yi & 63) * NS, y1 = (yi + 1 & 63) * NS;
    const a = noiseTex[y0 + x0], b = noiseTex[y0 + x1], c = noiseTex[y1 + x0], d = noiseTex[y1 + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* ==================== 炎：熱を上昇気流と渦で運び、冷えたら消す ==================== */
  const SW = 150, SH = 210, CELL = 2.1, SX = -SW * CELL / 2, SY = 8 - SH * CELL; // 計算範囲（焚き火の根元が原点）
  let hotA = new Float32Array(SW * SH), hotB = new Float32Array(SW * SH);
  const CG = 4, CW = Math.ceil(SW / CG) + 2, CH = Math.ceil(SH / CG) + 2;
  const psi = new Float32Array(CW * CH), flowU = new Float32Array(CW * CH), flowV = new Float32Array(CW * CH);
  const fireCv = document.createElement('canvas'); fireCv.width = SW; fireCv.height = SH;
  const fireG = fireCv.getContext('2d'), fireImg = fireG.createImageData(SW, SH);
  const bloomCv = document.createElement('canvas'); bloomCv.width = SW / 6; bloomCv.height = SH / 6;
  const bloomG = bloomCv.getContext('2d');
  const RAMP = new Uint8ClampedArray(256 * 3);
  {
    const stops = [[0, 96, 14, 4], [.16, 168, 36, 6], [.34, 226, 82, 12], [.54, 250, 136, 30], [.74, 255, 190, 74], [.9, 255, 226, 138], [1, 255, 244, 204]];
    for (let i = 0; i < 256; i++) {
      const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
      const a = stops[k], b = stops[k + 1], m = (t - a[0]) / (b[0] - a[0]);
      for (let c = 0; c < 3; c++) RAMP[i * 3 + c] = lerp(a[c + 1], b[c + 1], m);
    }
  }
  let heat = FIRE_SIZE[level - 1], simT = 20, simDebt = 0;
  // 任意の場所に熱を置く（薪・紙の燃える縁・手元の火）
  function putHeat(x, y, v) {
    const i = (x - SX) / CELL | 0, j = (y - SY) / CELL | 0;
    if (i < 1 || j < 1 || i > SW - 3 || j > SH - 3) return;
    const k = j * SW + i;
    if (hotA[k] < v) hotA[k] = v;
    if (hotA[k + 1] < v * 0.9) hotA[k + 1] = v * 0.9;
    if (hotA[k + SW] < v * 0.9) hotA[k + SW] = v * 0.9;
  }
  function stepFire(dt) {
    simT += dt;
    const t = simT, h = CG * CELL;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const x = i * h, y = j * h;
      psi[j * CW + i] = 1500 * noise(x / 46, (y + t * 95) / 46) + 760 * noise(x / 23 + 31, (y + t * 150) / 25);
    }
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const k = j * CW + i, up = j ? k - CW : k, dn = j < CH - 1 ? k + CW : k, l = i ? k - 1 : k, r = i < CW - 1 ? k + 1 : k;
      const grow = 0.3 + 0.7 * smooth(0, 70, -(SY + j * h));
      flowU[k] = (psi[dn] - psi[up]) / (2 * h) * grow; flowV[k] = -(psi[r] - psi[l]) / (2 * h) * grow;
    }
    const cool = 0.94 / heat * dt, c = dt / CELL;
    for (let j = 1; j < SH - 1; j++) {
      const y = SY + (j + 0.5) * CELL, fj = j / CG, cj = fj | 0, v = fj - cj;
      const pull = 1.15 * smooth(0, 30, -y) * (1 - smooth(110, 220, -y)), lid = smooth(1, 26, j);
      for (let i = 1; i < SW - 1; i++) {
        const k = j * SW + i, t0 = hotA[k];
        if (t0 === 0 && j < SH - 9 && hotA[k + SW * 3] === 0 && hotA[k + SW * 5 - 1] === 0 && hotA[k + SW * 5 + 1] === 0 && hotA[k + SW] === 0) { hotB[k] = 0; continue; }
        const x = SX + (i + 0.5) * CELL, fi = i / CG, ci = fi | 0, u = fi - ci, q = cj * CW + ci;
        const a = (1 - u) * (1 - v), b = u * (1 - v), d = (1 - u) * v, e = u * v;
        const fu = flowU[q] * a + flowU[q + 1] * b + flowU[q + CW] * d + flowU[q + CW + 1] * e - x * pull;
        const fv = flowV[q] * a + flowV[q + 1] * b + flowV[q + CW] * d + flowV[q + CW + 1] * e - 105 - 150 * t0;
        const sx = clamp(i - fu * c, 0, SW - 1.01), sy = clamp(j - fv * c, 0, SH - 1.01);
        const xi = sx | 0, yi = sy | 0, fx1 = sx - xi, fy1 = sy - yi, m = yi * SW + xi;
        let w = (hotA[m] * (1 - fx1) + hotA[m + 1] * fx1) * (1 - fy1) + (hotA[m + SW] * (1 - fx1) + hotA[m + SW + 1] * fx1) * fy1;
        if (w > 0) w = (w - cool * (0.15 + 1.75 * noise(x / 12 + 50, (y + t * 165) / 19))) * lid;
        hotB[k] = w > 0.004 ? w : 0;
      }
    }
    [hotA, hotB] = [hotB, hotA];
    // 薪の上の火元。息をするように強まったり弱まったりする
    const wide = 27 + 27 * heat, puff = 0.82 + 0.4 * noise(t * 3.1, 7.5);
    for (let x = -wide; x < wide; x += CELL) {
      const edge = 1 - (x / wide) ** 2, n = noise(x / 15 + 3, t * 1.8) * 0.62 + noise(x / 6 + 40, t * 4.2) * 0.38;
      const v = clamp(edge * 1.3 * puff * (0.38 + n), 0, 1) * (0.78 + 0.26 * heat);
      for (let y = -4; y > -15; y -= CELL) putHeat(x, y - edge * 5, v);
    }
  }
  function renderFire() {
    const d = fireImg.data, T = hotA;
    for (let j = 1; j < SH - 1; j++) for (let i = 1; i < SW - 1; i++) {
      const k = j * SW + i, o = k * 4, t = T[k];
      if (t < 0.02) { d[o + 3] = 0; continue; }
      // 炎は中身より「膜」が明るい。温度差の大きいところを光らせる
      const sheet = Math.min(0.34, (Math.abs(T[k + 1] - T[k - 1]) + Math.abs(T[k + SW] - T[k - SW])) * 0.85);
      const c = Math.min(255, (t * (0.56 + 0.44 * noise(i / 3.2 + 9, (j * CELL + simT * 210) / 21)) + sheet * smooth(0.06, 0.4, t)) * 255 | 0) * 3;
      d[o] = RAMP[c]; d[o + 1] = RAMP[c + 1]; d[o + 2] = RAMP[c + 2];
      d[o + 3] = 255 * Math.min(0.94, t * 1.25 + sheet) * smooth(0.02, 0.2, t);
    }
    fireG.putImageData(fireImg, 0, 0);
    bloomG.clearRect(0, 0, bloomCv.width, bloomCv.height); bloomG.drawImage(fireCv, 0, 0, bloomCv.width, bloomCv.height);
  }

  /* ==================== 光の素材 ==================== */
  function sprite(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; }
  const glowSprite = (rgb, core) => sprite(64, (c, s) => {
    const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    q.addColorStop(0, core); q.addColorStop(0.16, `rgba(${rgb},.9)`); q.addColorStop(0.42, `rgba(${rgb},.24)`); q.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = q; c.fillRect(0, 0, s, s);
  });
  const starSprite = (rgb, core) => sprite(64, (c, s) => {
    c.drawImage(glowSprite(rgb, core), 12, 12, 40, 40);
    c.translate(s / 2, s / 2); c.fillStyle = core; c.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); c.lineTo(Math.cos(a + Math.PI / 4) * 4, Math.sin(a + Math.PI / 4) * 4); }
    c.fill();
  });
  const SOULS = [['255,201,92', '#fff3cf'], ['255,236,190', '#fffdf4'], ['150,214,255', '#effaff']].map(a => [glowSprite(...a), starSprite(...a)]);
  const EMBER = glowSprite('255,122,30', '#ffe2a0');
  const SMOKE = glowSprite('128,128,146', 'rgba(128,128,146,.9)');
  const GLOW = sprite(256, (c, s) => {
    const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    q.addColorStop(0, 'rgba(255,164,72,.62)'); q.addColorStop(0.3, 'rgba(255,128,48,.25)'); q.addColorStop(0.65, 'rgba(226,90,40,.07)'); q.addColorStop(1, 'rgba(220,80,40,0)');
    c.fillStyle = q; c.fillRect(0, 0, s, s);
  });

  /* 粒子の座標は「焚き火の根元が原点・拡大前」 */
  let smokes = [], torch = null, embers = [], ashes = [], souls = [], emberDebt = 0;
  const addEmber = (x = rand(-34, 34), y = rand(-60, -8), pow = 1) => embers.push({ x, y, vx: rand(-12, 12), vy: -rand(45, 110) * pow, t: 0, life: rand(0.9, 2.3), r: rand(2.4, 5.4), p: rand(0, 9) });
  function addSoul(x, y, early) {
    souls.push({ x, y, vx: rand(-52, 52), vy: early ? -rand(20, 70) : -rand(80, 210), rise: -rand(62, 155), t: 0, life: rand(2.3, 4.1), r: rand(5, 15), p: rand(0, 9), sp: rand(3, 8), sway: rand(8, 26), img: pick(SOULS)[Math.random() < 0.45 ? 1 : 0] });
  }

  /* ==================== 紙：端から焦げて崩れる ==================== */
  const PW = 340, PH = 216, burnMap = new Float32Array(PW * PH);
  const burnCv = document.createElement('canvas'); burnCv.width = PW; burnCv.height = PH;
  const burnG = burnCv.getContext('2d'); const burnImg = burnG.createImageData(PW, PH);
  const AW = 114, AH = 72, slow = new Float32Array(AW * AH);
  const grain = new Float32Array(PW * PH), crease = new Float32Array(PW * PH), charLife = new Float32Array(PW * PH);
  let burnScale = 0, burnEnd = 0;
  const handFont = getComputedStyle(document.documentElement).getPropertyValue('--hand');
  function makePaper(text) {
    const c = document.createElement('canvas'); c.width = PW; c.height = PH;
    const p = c.getContext('2d', { willReadFrequently: true });
    const bg = p.createLinearGradient(0, 0, 0, PH); bg.addColorStop(0, '#f7edd8'); bg.addColorStop(1, '#eadbbd');
    p.fillStyle = bg; p.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 130; i++) { // 和紙の繊維
      const x = rand(0, PW), y = rand(0, PH), a = rand(0, 6.3), l = rand(6, 26);
      p.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(150,112,66,.16)';
      p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rand(-4, 4), y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); p.stroke();
    }
    // 枠に収まる文字サイズを探す
    let size = 34, lines;
    for (; ; size -= 2) {
      p.font = `${size}px ${handFont}`; lines = [];
      for (const para of text.split('\n')) {
        let line = '';
        for (const ch of para) { if (line && !'、。，．！？…」』）ー'.includes(ch) && p.measureText(line + ch).width > PW - 62) { lines.push(line); line = ''; } line += ch; }
        lines.push(line);
      }
      if (size <= 12 || lines.length * size * 1.45 <= PH - 30) break;
    }
    p.fillStyle = '#2b2522'; p.textAlign = 'center'; p.textBaseline = 'middle';
    lines.forEach((l, i) => p.fillText(l, PW / 2, PH / 2 + (i - (lines.length - 1) / 2) * size * 1.45));
    const px = p.getImageData(0, 0, PW, PH).data;
    const ox = rand(0, 50), oy = rand(0, 50);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const k = y * PW + x, fine = noise((x * 0.8 + y * 0.6) / 10 + ox, (y * 0.8 - x * 0.6) / 10 + oy) * 0.62 + noise((x * 0.5 - y * 0.87) / 4.3 + oy, (y * 0.5 + x * 0.87) / 4.3 + ox) * 0.38;
      grain[k] = fine; crease[k] = noise(x / 26 + oy, y / 19 + ox) - 0.5;
      charLife[k] = 0.025 + 0.15 * noise(x / 13 + ox, y / 13 + oy) * (0.45 + fine);
    }
    for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++)
      slow[y * AW + x] = 0.35 + 1.5 * noise(x / 13 + ox, y / 13 + oy) ** 1.5 + 0.8 * noise(x / 4 + oy, y / 4 + ox);
    burnMap.fill(9); burnScale = 0;
    return px;
  }
  // 火元から各点へ火が届くまでの時間。紙のむらで速さが変わり、上へは速く下へは遅く進む
  function spread(u, v) {
    const a = new Float32Array(AW * AH).fill(1e6);
    if (u === undefined) for (let x = AW * 0.25 | 0; x < AW * 0.75; x++) a[(AH - 1) * AW + x] = slow[x] * 5;
    else a[clamp(v * AH | 0, 0, AH - 1) * AW + clamp(u * AW | 0, 0, AW - 1)] = 0;
    const N = [[1, 0, 1], [-1, 0, 1], [0, 1, 0.68], [0, -1, 1.45], [1, 1, 1.02], [-1, 1, 1.02], [1, -1, 1.75], [-1, -1, 1.75], [1, 2, 1.62], [-1, 2, 1.62], [2, 1, 2.05], [-2, 1, 2.05], [2, -1, 2.5], [-2, -1, 2.5]];
    for (let pass = 0, moved = true; moved && pass < 24; pass++) {
      moved = false;
      for (let n = 0; n < a.length; n++) {
        const k = pass & 1 ? n : a.length - 1 - n, x = k % AW, y = k / AW | 0;
        for (const [dx, dy, c] of N) {
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= AW || Y >= AH) continue;
          const t = a[Y * AW + X] + c * slow[k]; if (t < a[k] - 1e-4) { a[k] = t; moved = true; }
        }
      }
    }
    // 格子の段差をならして、焦げ目をなめらかにする
    for (let n = 0; n < 4; n++) { const b = a.slice(); for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
      const l = Math.max(0, x - 1), r = Math.min(AW - 1, x + 1), o = y * AW, t = Math.max(0, y - 1) * AW, m = Math.min(AH - 1, y + 1) * AW;
      a[o + x] = (b[o + x] * 4 + (b[o + l] + b[o + r] + b[t + x] + b[m + x]) * 2 + b[t + l] + b[t + r] + b[m + l] + b[m + r]) / 16;
    } }
    return a;
  }
  // 火をつける。燃えている途中なら、火元を足す
  function kindle(u, v, now) {
    const a = spread(u, v);
    if (!burnScale) burnScale = 1 / a.reduce((m, t) => Math.max(m, t), 0);
    burnEnd = 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const fx1 = Math.min(x / PW * AW, AW - 1.01), fy1 = Math.min(y / PH * AH, AH - 1.01), xi = fx1 | 0, yi = fy1 | 0, p = fx1 - xi, q = fy1 - yi, m = yi * AW + xi, k = y * PW + x;
      const t = (a[m] * (1 - p) + a[m + 1] * p) * (1 - q) + (a[m + AW] * (1 - p) + a[m + AW + 1] * p) * q;
      burnMap[k] = Math.min(burnMap[k], now + t * burnScale + grain[k] * 0.02);
      if (burnMap[k] > burnEnd) burnEnd = burnMap[k];
    }
  }
  function renderPaper(px, p, t, pose, night) {
    const d = burnImg.data, cs = Math.cos(pose.rot), sn = Math.sin(pose.rot), unit = pose.w / PW / cam.s;
    const ox = (pose.x - cam.x) / cam.s, oy = (pose.y - cam.y) / cam.s;
    for (let y = 0; y < PH; y++) {
      const lit = lerp(1, 0.66 + 0.34 * y / PH, night); // 夜なので、下の火に照らされる
      for (let x = 0; x < PW; x++) {
        const k = y * PW + x, i = k * 4, q = burnMap[k] - p;
        if (q < 0.014 && q > -0.022 && (x * 5 + y * 3 + frame) % 7 === 0) { // 燃える縁から炎が立つ
          const X = (x - PW / 2) * unit, Y = (y - PH / 2) * unit;
          putHeat(ox + X * cs - Y * sn, oy + X * sn + Y * cs, 0.34 + 0.72 * noise(x / 24 + t * 1.3, y / 24 - t * 2.2));
        }
        if (q < 0) { // 炭になった紙。赤い火が這い、やがて崩れる
          const age = -q / charLife[k];
          if (age >= 1) { d[i + 3] = 0; continue; }
          const g1 = Math.max(0, 1 - age * 1.5) * smooth(0.4, 0.72, grain[k] + 0.16 * Math.sin(t * 7 + x * 0.16 + y * 0.1)), ash = 20 + 26 * age + crease[k] * 22;
          d[i] = ash + 225 * g1; d[i + 1] = ash * 0.93 + 74 * g1; d[i + 2] = ash * 0.93 + 8 * g1; d[i + 3] = 250 * (1 - smooth(0.72, 1, age));
          continue;
        }
        let j = i, shade = lit;
        if (q < 0.24) { // 熱で紙が波打ち、文字もゆがむ
          const near = (1 - q / 0.24) ** 2;
          const sx = clamp(x + (crease[k] * 15 + Math.sin(y * 0.07 + t * 2.6) * 3.5) * near | 0, 0, PW - 1), sy = clamp(y + (crease[k] * -11 + Math.sin(x * 0.06 + t * 3.1) * 3.5) * near | 0, 0, PH - 1);
          j = (sy * PW + sx) * 4; shade *= 1 + crease[k] * 0.75 * near;
        }
        let r = px[j] * shade, gg = px[j + 1] * shade * lerp(1, 0.93, night), b = px[j + 2] * shade * lerp(1, 0.8, night);
        if (q < 0.17) { // きつね色 → 焦げ茶 → 黒
          const w = q + (grain[k] - 0.5) * 0.02, m = smooth(0.15, 0.05, w), n = smooth(0.066, 0.016, w);
          r = lerp(r * lerp(1, 0.6, m), 20, n); gg = lerp(gg * lerp(1, 0.38, m), 13, n); b = lerp(b * lerp(1, 0.2, m), 11, n);
          if (q < 0.011) { const e = (1 - q / 0.011) * (0.5 + grain[k]); r = lerp(r, 255, Math.min(1, e * 1.4)); gg = lerp(gg, 150, Math.min(1, e)); b = lerp(b, 46, Math.min(1, e)); }
        }
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
    }
    burnG.putImageData(burnImg, 0, 0);
  }

  /* ==================== 進行：紙が来る → 火をつける場所を選ぶ → 燃える → 成仏 ==================== */
  const FLY = 0.75, RISE = 2.7, END = 3.9;
  const PAPER_W = 226, PAPER_H = PAPER_W * PH / PW;
  let lastBlessing = '';
  const reduce = calm ? 0.4 : 1;

  function offer() {
    if (scene) return;
    const text = memo.value.trim();
    if (!text) {
      paper.style.transform = '';
      hint('ひとことだけでも大丈夫。「たとえば」から選んでもいいですよ。');
      memo.focus(); return;
    }
    const w = WEIGHTS[new FormData(desk).get('w')] || WEIGHTS.m;
    const box = paper.getBoundingClientRect();
    scene = { phase: 'fly', t: 0, w, px: makePaper(text), bonus: Math.min(10, Math.floor([...text].length / 10)),
      from: { x: box.left + box.width / 2, y: box.top + box.height / 2, w: Math.min(box.width * 0.8, 330) }, done: 0, tail: 0 };
    memo.value = ''; // 本文はここで消す
    memo.blur(); hint();
    setAway(true); aim();
  }
  function setAway(v) { document.body.classList.toggle('away', v); desk.inert = v; }

  function paperPose() {
    const s = scene, hover = { x: cam.x, y: cam.y - 212 * cam.s, w: PAPER_W * cam.s };
    if (s.phase === 'fly') {
      const k = clamp(s.t / FLY, 0, 1), e = k * k * (3 - 2 * k);
      return { x: lerp(s.from.x, hover.x, e), y: lerp(s.from.y, hover.y, e), w: lerp(s.from.w, hover.w, e), rot: Math.sin(k * Math.PI) * 0.1 - 0.03 * e };
    }
    const k = s.phase === 'burn' ? Math.min(1, s.p) : 0;
    return { x: hover.x + Math.sin(clock * 1.5) * 2.5 * cam.s, y: hover.y + (Math.sin(clock * 1.9) * 2.5 + 46 * k * k) * cam.s, w: hover.w, rot: -0.03 + Math.sin(clock * 1.3) * 0.016 };
  }
  // 画面の位置 → 紙の上の位置（0〜1）。紙の外なら null
  function onPaper(cx, cy) {
    const p = paperPose(), dx = cx - p.x, dy = cy - p.y, c = Math.cos(p.rot), n = Math.sin(p.rot);
    const u = (dx * c + dy * n) / p.w + 0.5, v = (dy * c - dx * n) / (p.w * PH / PW) + 0.5;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v } : null;
  }
  function light(u, v) {
    const s = scene; if (!s) return;
    if (s.phase === 'aim') {
      kindle(u, v, 0); s.phase = 'burn'; s.t = 0; s.p = 0; s.fires = 1; choosing(false);
      sound.ignite(); sound.burn(s.w.burn + 0.6);
    } else if (s.phase === 'burn' && u !== undefined && s.fires < 5 && s.p < 0.8) { s.fires++; kindle(u, v, s.p); sound.ignite(0.45); }
  }
  function choosing(v) {
    document.body.classList.toggle('choosing', v); $('lightBtn').hidden = !v;
    $('guide').classList.toggle('on', v); if (v) { $('guide').textContent = '火をつけたい場所をタップ'; $('lightBtn').focus({ preventScroll: true }); }
  }

  function stepScene(dt) {
    const s = scene; s.t += dt;
    if (s.phase === 'fly' && s.t >= FLY) {
      s.phase = 'aim'; s.t = 0; choosing(true);
    } else if (s.phase === 'aim') {
      if (torch) for (let i = 0; i < 5; i++) putHeat((torch.x - cam.x) / cam.s + rand(-2.5, 2.5), (torch.y - cam.y) / cam.s - rand(0, 5), rand(0.6, 0.95)); // マウスの先の小さな火
    } else if (s.phase === 'burn') {
      s.p += dt / s.w.burn * lerp(0.5, 1.45, smooth(0, 0.45, s.p)); const p = s.p;
      // 炭になった紙が、はがれて舞い、崩れ落ちる
      const pose = paperPose(), cx = (pose.x - cam.x) / cam.s, cy = (pose.y - cam.y) / cam.s;
      for (let i = 0; i < 90; i++) {
        const k = Math.floor(Math.random() * burnMap.length), age = (p - burnMap[k]) / charLife[k];
        if (age > 0.5 && age < 1 && ashes.length < 240) {
          const up = Math.random() < 0.4;
          ashes.push({
            x: cx + (k % PW / PW - 0.5) * PAPER_W, y: cy + (Math.floor(k / PW) / PH - 0.5) * PAPER_H, up,
            vx: rand(-14, 14), vy: up ? -rand(30, 95) : rand(-22, 14), r: rand(0.6, 2.8), flat: rand(0.35, 1), a: rand(0, 6), va: rand(-4, 4), floor: rand(-14, 6), p: rand(0, 9), c: Math.random() < 0.7 ? '30,25,26' : '108,100,98', hot: Math.random() < 0.3 ? rand(0.2, 0.9) : 0, fade: 1
          });
        }
      }
      if (Math.random() < dt * 16) smokes.push({ x: cx + rand(-70, 70), y: cy - rand(20, 70), t: 0, life: rand(1.8, 3), r: rand(16, 30), vx: rand(-9, 9), p: rand(0, 9) });
      if (p >= burnEnd + 0.13) {
        s.phase = 'rise'; s.t = 0; s.px = null; burnImg.data.fill(0); burnG.clearRect(0, 0, PW, PH);
        // 灰の色が消え、その場所から光が生まれる
        ashes.forEach((a, i) => { a.out = true; if (i % 3 === 0) addSoul(a.x, a.y, true); });
        sound.chime();
        let m; do m = pick(BLESSINGS); while (m === lastBlessing); lastBlessing = m;
        $('blessing').style.whiteSpace = 'pre-line'; s.msg = m;
      }
    } else if (s.phase === 'rise') {
      const due = s.w.sparks * reduce * smooth(0, 1.15, s.t);
      while (s.done < due) { s.done++; addSoul(rand(-36, 36), rand(-76, -6)); }
      if (s.msg && s.t > 0.55) { $('blessing').textContent = s.msg; $('blessing').classList.add('on'); s.msg = null; }
      if (!s.paid && s.t >= RISE) { s.paid = true; reward(s); }
      if (s.t >= END) {
        $('blessing').classList.remove('on'); scene = null;
        if (!watching) setAway(false);
        aim();
      }
    }
  }

  function reward(s) {
    const gain = s.w.pt + s.bonus;
    save.released++; tonight++; save.points += gain;
    addWish(save.released - 1, true);
    const el = $('gain');
    el.textContent = `ぬくもり +${s.w.pt}` + (s.bonus ? `　ことば +${s.bonus}` : '');
    el.style.left = cam.x + 'px'; el.style.top = cam.y - 205 * cam.s + 'px';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 2600);
    const now = levelOf(save.points);
    if (now > level) { level = now; toast(LEVELS[now - 1].say); renderCamp(); }
    store(); renderStats();
  }

  /* ==================== 流れ星・オーロラ ==================== */
  let meteor = null, meteorWait = rand(3, 7);
  function drawMeteor(dt) {
    if (level < 4 || calm) return;
    if (!meteor) {
      if ((meteorWait -= dt) > 0) return;
      meteorWait = rand(8, 19); const dir = Math.random() < 0.5 ? -1 : 1;
      meteor = { x: W * rand(0.25, 0.75), y: H * rand(0.08, 0.2), vx: dir * rand(330, 480), vy: rand(110, 190), t: 0 };
    }
    const m = meteor; m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt;
    const a = Math.sin(clamp(m.t / 0.95, 0, 1) * Math.PI), tx = m.x - m.vx * 0.26, ty = m.y - m.vy * 0.26;
    const q = g.createLinearGradient(m.x, m.y, tx, ty); q.addColorStop(0, `rgba(255,250,228,${a})`); q.addColorStop(1, 'rgba(190,215,255,0)');
    g.strokeStyle = q; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(tx, ty); g.stroke();
    if (m.t > 0.95) meteor = null;
  }
  const auCv = $('aurora'), auG = auCv.getContext('2d'), auImg = auG.createImageData(160, 70);
  function renderAurora(t) {
    const d = auImg.data; d.fill(0);
    for (let x = 0; x < 160; x++) for (let b = 0; b < 2; b++) {
      const foot = 44 - b * 15 + Math.sin(x * 0.045 + t * 0.16 + b * 2) * 9 + Math.sin(x * 0.11 - t * 0.11) * 3.5;
      const ray = (0.35 + 0.65 * noise(x * 0.22 + b * 30, t * 0.28)) * (0.3 + 0.7 * noise(x * 0.04 + 9, t * 0.12 + b * 5)), tall = 20 + 15 * ray;
      for (let y = Math.max(0, foot - tall | 0); y < Math.min(70, foot + 4); y++) {
        const k = (foot - y) / tall, a = ray * (k < 0 ? 1 + (foot - y) / 4 : Math.pow(1 - clamp(k, 0, 1), 1.5)) * 190; if (a <= 0) continue;
        const i = (y * 160 + x) * 4;
        if (a > d[i + 3]) { const v = clamp(k * 1.4, 0, 1); d[i] = lerp(84, 160, v); d[i + 1] = lerp(236, 120, v); d[i + 2] = lerp(178, 232, v); d[i + 3] = a; }
      }
    }
    auG.putImageData(auImg, 0, 0);
  }

  /* ==================== 描画ループ ==================== */
  let last = 0, frame = 0, clock = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock += dt; frame++;
    if (scene) stepScene(dt);

    // カメラ
    const k = 1 - Math.exp(-dt * 3.6);
    if (Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) + Math.abs(cam.ts - cam.s) * 100 > 0.05) {
      cam.x = lerp(cam.x, cam.tx, k); cam.y = lerp(cam.y, cam.ty, k); cam.s = lerp(cam.s, cam.ts, k); placeCamp();
    }
    // 火の大きさ
    const base = FIRE_SIZE[level - 1];
    let goal = base;
    if (scene && scene.phase === 'burn') goal = Math.min(0.95, base + 0.16);
    else if (scene && scene.phase === 'rise') goal = base * 0.9;
    else if (dragHot) goal = base + 0.16;
    heat = lerp(heat, goal, 1 - Math.exp(-dt * 2.8));
    const wob = (noise(clock * 3.1, 2.5) - 0.5) * (level >= 4 ? 0.1 : 0.24) * (calm ? 0.3 : 1);

    if (shownPoints < save.points) { shownPoints = Math.min(save.points, shownPoints + dt * 34); renderStats(); }

    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    drawMeteor(dt);

    // 照り返し
    const s = cam.s, toWorld = () => g.setTransform(dpr * s, 0, 0, dpr * s, dpr * cam.x, dpr * cam.y);
    toWorld();
    const R = (185 + 185 * heat) * (1 + wob * 0.35) * (level >= 4 ? 1.12 : 1);
    g.globalAlpha = clamp(0.62 + wob + (level >= 4 ? 0.1 : 0), 0, 1);
    g.drawImage(GLOW, -R, -52 - R, R * 2, R * 2);
    g.globalAlpha = clamp(0.8 + wob, 0, 1);
    g.drawImage(GLOW, -R * 1.25, 8 - R * 0.22, R * 2.5, R * 0.44);
    g.globalAlpha = 1;

    // 熾火（おきび）
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const n = noise(i * 7.3, clock * 0.9 + i), r = 5 + 7 * n; g.globalAlpha = 0.25 + 0.6 * n; g.drawImage(EMBER, (i - 7.5) * 6.6 - r, -3 + (i * 5 % 4) * 2.2 - r * 0.7, r * 2, r * 1.4); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

    // 煙
    for (const m of smokes) {
      m.t += dt; const u = m.t / m.life, r = m.r * (1 + u * 2.2); m.y -= (78 - 26 * u) * dt; m.x += (m.vx + Math.sin(m.t * 1.6 + m.p) * 14) * dt;
      g.globalAlpha = 0.2 * Math.sin(Math.min(1, u) * Math.PI); g.drawImage(SMOKE, m.x - r, m.y - r, r * 2, r * 2);
    }
    smokes = smokes.filter(m => m.t < m.life); g.globalAlpha = 1;

    // 紙
    if (scene && scene.px) {
      const pose = paperPose(), h = pose.w * PH / PW;
      renderPaper(scene.px, scene.phase === 'burn' ? scene.p : 0, clock, pose, scene.phase === 'fly' ? clamp(scene.t / FLY, 0, 1) : 1);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.save(); g.translate(pose.x, pose.y); g.rotate(pose.rot);
      g.drawImage(burnCv, -pose.w / 2, -h / 2, pose.w, h); g.restore();
      toWorld();
    }

    // 炎（紙の縁から立つ火も同じ流れの中で揺れる）
    simDebt = Math.min(simDebt + dt * (calm ? 0.55 : 1), 0.05);
    while (simDebt >= 1 / 60) { stepFire(1 / 60); simDebt -= 1 / 60; }
    renderFire();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(fireCv, SX, SY, SW * CELL, SH * CELL);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3; g.drawImage(bloomCv, SX, SY, SW * CELL, SH * CELL);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

    // 灰
    for (const a of ashes) {
      if (a.out) a.fade -= dt * 1.7; else if (a.up) a.fade -= dt * 0.55;
      if (a.y < a.floor) { a.vy += (a.up ? 12 : 92) * dt; a.vx *= 1 - dt; a.x += (a.vx + Math.sin(clock * 4 + a.p) * 20) * dt; a.y += a.vy * dt; a.a += a.va * dt; }
      a.hot = Math.max(0, a.hot - dt);
      if (a.fade <= 0) continue;
      g.save(); g.globalAlpha = a.fade * 0.92; g.translate(a.x, a.y); g.rotate(a.a); g.scale(1, a.flat);
      g.fillStyle = a.hot > 0 ? '#f0722a' : `rgb(${a.c})`; g.beginPath(); g.moveTo(-a.r, -a.r * 0.4); g.lineTo(a.r * 0.5, -a.r * 0.7); g.lineTo(a.r, a.r * 0.4); g.lineTo(-a.r * 0.3, a.r * 0.6); g.fill(); g.restore();
    }
    ashes = ashes.filter(a => a.fade > 0);

    // 火の粉
    g.globalCompositeOperation = 'lighter';
    emberDebt += dt * (2 + heat * 9) * (scene && scene.phase === 'burn' ? 3.4 : 1) * reduce;
    while (emberDebt > 1) { emberDebt--; addEmber(); }
    for (const e of embers) {
      e.t += dt; e.x += (e.vx + Math.sin(e.t * 5 + e.p) * 26) * dt; e.y += e.vy * dt; e.vy *= 1 - dt * 0.25;
      g.globalAlpha = clamp((1 - e.t / e.life) * 1.5, 0, 1) * (0.7 + 0.3 * Math.sin(e.t * 22 + e.p)); g.drawImage(EMBER, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
    }
    embers = embers.filter(e => e.t < e.life);

    // 成仏の光
    if (scene && scene.phase === 'rise') { const a = Math.sin(clamp(scene.t / 1.6, 0, 1) * Math.PI); g.globalAlpha = a * 0.75; const r = 130 + 60 * a; g.drawImage(SOULS[1][0], -r, -60 - r, r * 2, r * 2); }
    for (const p of souls) {
      p.t += dt; const u = p.t / p.life;
      p.vx *= 1 - dt * 0.7; p.vy = lerp(p.vy, p.rise, 1 - Math.exp(-dt * 1.5));
      p.x += (p.vx + Math.sin(p.t * 1.9 + p.p) * p.sway) * dt; p.y += p.vy * dt;
      const r = p.r * (1.15 - u * 0.45);
      g.globalAlpha = smooth(0, 0.1, u) * (1 - smooth(0.6, 1, u)) * (0.62 + 0.38 * Math.sin(p.t * p.sp + p.p));
      g.drawImage(p.img, p.x - r, p.y - r, r * 2, r * 2);
    }
    souls = souls.filter(p => p.t < p.life);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

    if (level >= 5 && (frame % 3 === 0) && (!calm || frame < 5)) renderAurora(clock);
  }

  /* ==================== 音（Web Audio） ==================== */
  const sound = (() => {
    let ac, master, wet, noiseBuf, roar, on = false, timer, busyUntil = 0, chordNo = 0;
    function init() {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0;
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5;
      master.connect(lim).connect(ac.destination);
      const sr = ac.sampleRate;
      noiseBuf = ac.createBuffer(1, sr * 5, sr); const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      // 夜の残響
      const len = sr * 2.6, ir = ac.createBuffer(2, len, sr);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.34; wet.connect(rev).connect(master);
      // ゴーッ：低い炎の音。ゆっくり強弱をつける
      const brown = ac.createBuffer(1, sr * 9, sr), b = brown.getChannelData(0); let acc = 0;
      for (let i = 0; i < b.length; i++) { acc = (acc + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = acc * 3.5; }
      const fade = sr * 0.5 | 0; for (let i = 0; i < fade; i++) { const k = i / fade; b[i] = b[i] * Math.sqrt(k) + b[b.length - fade + i] * Math.sqrt(1 - k); } // 継ぎ目を消す
      const src = ac.createBufferSource(); src.buffer = brown; src.loop = true; src.loopEnd = (b.length - fade) / sr;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 55;
      roar = ac.createGain(); roar.gain.value = 0.34;
      src.connect(hp).connect(lp).connect(roar).connect(master); src.start();
      for (const [f, a] of [[0.13, 0.08], [0.37, 0.05]]) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f; og.gain.value = a; o.connect(og).connect(roar.gain); o.start(); }
      const air = ac.createBufferSource(); air.buffer = noiseBuf; air.loop = true; const ah = ac.createBiquadFilter(); ah.type = 'bandpass'; ah.frequency.value = 2600; ah.Q.value = 0.4;
      const ag = ac.createGain(); ag.gain.value = 0.006; air.connect(ah).connect(ag).connect(master); air.start();
      return true;
    }
    function burst(at, dur, freq, q, vol, type = 'bandpass', pan = 0) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
      s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
      v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(vol, at + 0.0012); v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      let out = v; if (ac.createStereoPanner) { out = ac.createStereoPanner(); out.pan.value = pan; v.connect(out); }
      s.connect(f).connect(v); out.connect(master); s.start(at, rand(0, 4.5), dur + 0.03);
      return f;
    }
    function crackle() { // パチパチ：まばらに、ときどき続けて
      if (!on) return;
      const t = ac.currentTime, hot = t < busyUntil;
      const many = Math.random() < (hot ? 0.55 : 0.2) ? 2 + Math.random() * 5 | 0 : 1;
      for (let i = 0, at = t + 0.02; i < many; i++, at += rand(0.015, 0.09)) burst(at, rand(0.008, 0.04), rand(1300, 5600), rand(0.8, 3), rand(0.05, 0.22) * (hot ? 1.25 : 1), 'bandpass', rand(-0.5, 0.5));
      if (Math.random() < 0.09) burst(t + 0.03, 0.08, rand(480, 900), 1.6, 0.3, 'bandpass', rand(-0.3, 0.3));
      timer = setTimeout(crackle, hot ? rand(40, 170) : rand(110, 620));
    }
    function bell(f, at, vol, dur) {
      for (const [m, a, d] of [[1, 1, 1], [2.005, 0.32, 0.6], [3.01, 0.16, 0.34], [5.43, 0.07, 0.16]]) {
        if (f * m > 14000) continue;
        const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f * m;
        v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(vol * a, at + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, at + dur * d);
        o.connect(v); v.connect(master); v.connect(wet); o.start(at); o.stop(at + dur * d + 0.05);
      }
    }
    const ready = () => on && ac;
    return {
      get on() { return on; },
      set(v) {
        if (v && !ac && !init()) return;
        on = v; clearTimeout(timer);
        if (v) { ac.resume(); crackle(); }
        if (ac) { const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(v ? 0.85 : 0, t, v ? 0.5 : 0.08); }
        $('soundBtn').setAttribute('aria-pressed', v); $('soundState').textContent = v ? 'ON' : 'OFF';
      },
      hide(h) { if (!ac || !on) return; clearTimeout(timer); if (h) ac.suspend(); else { ac.resume(); crackle(); } },
      ignite(gain = 1) { // ボッ！
        if (!ready()) return; const t = ac.currentTime + 0.01;
        const f = burst(t, 0.75, 260, 0.5, 0.01, 'lowpass'); f.frequency.exponentialRampToValueAtTime(1500, t + 0.09); f.frequency.exponentialRampToValueAtTime(160, t + 0.7);
        const s = ac.createBufferSource(), lf = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; lf.type = 'lowpass';
        lf.frequency.setValueAtTime(240, t); lf.frequency.exponentialRampToValueAtTime(1300, t + 0.1); lf.frequency.exponentialRampToValueAtTime(180, t + 0.8);
        v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.5 * gain, t + 0.07); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        s.connect(lf).connect(v).connect(master); s.start(t, 1, 0.9);
        const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.28);
        og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.42 * gain, t + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(og).connect(master); o.start(t); o.stop(t + 0.4);
      },
      burn(sec) { // パチパチ、ジュワッ
        if (!ready()) return; const t = ac.currentTime; busyUntil = t + sec; clearTimeout(timer); crackle();
        roar.gain.cancelScheduledValues(t); roar.gain.setTargetAtTime(0.62, t, 0.35); roar.gain.setTargetAtTime(0.34, t + sec, 0.7);
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.6;
        f.frequency.setValueAtTime(3000, t); f.frequency.linearRampToValueAtTime(6200, t + sec * 0.6); f.frequency.linearRampToValueAtTime(2200, t + sec);
        v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(0.03, t + 0.4); v.gain.linearRampToValueAtTime(0.085, t + sec * 0.55); v.gain.linearRampToValueAtTime(0.03, t + sec * 0.75); v.gain.linearRampToValueAtTime(0.0001, t + sec + 0.1);
        s.connect(f).connect(v).connect(master); s.start(t); s.stop(t + sec + 0.15);
      },
      chime() { // シャラン…♪ → ポロン
        if (!ready()) return; const t = ac.currentTime + 0.05;
        const chord = [[523.25, 659.25, 783.99, 1174.66], [440, 659.25, 830.61, 987.77], [587.33, 739.99, 880, 1318.51], [493.88, 622.25, 739.99, 1108.73]][chordNo++ % 4];
        for (let i = 0; i < 9; i++) bell(chord[i % 4] * (i < 4 ? 2 : i < 8 ? 4 : 8), t + i * 0.052 + rand(0, 0.014), 0.026 + 0.012 * Math.random(), 1.5);
        [[0, 0.75], [1, 0.93], [2, 1.11], [3, 1.36], [2, 1.95], [3, 2.2]].forEach(([n, d]) => bell(chord[n], t + d, 0.1, 2.5));
        bell(chord[0] / 2, t + 0.75, 0.06, 3);
      }
    };
  })();
  // 最初の操作で自然に鳴りはじめる（ボタン自身の操作は切り替えにまかせる）
  const wake = e => {
    if (e.type === 'keydown' && ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) return;
    removeEventListener('pointerup', wake, true); removeEventListener('keydown', wake, true);
    if (!e.target.closest?.('#soundBtn')) sound.set(true);
  };
  addEventListener('pointerup', wake, true); addEventListener('keydown', wake, true);
  $('soundBtn').addEventListener('click', () => sound.set(!sound.on));
  document.addEventListener('visibilitychange', () => sound.hide(document.hidden));

  /* ==================== 操作 ==================== */
  const NOTE = $('note').textContent;
  function hint(text) { $('note').textContent = text || NOTE; $('note').classList.toggle('hint', !!text); }
  memo.addEventListener('input', () => hint());
  $('chips').append(...EXAMPLES.map(t => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
    b.addEventListener('click', () => { const v = memo.value.trimEnd(); memo.value = (v ? v + '\n' + t : t).slice(0, 200); memo.scrollTop = memo.scrollHeight; hint(); });
    return b;
  }));
  desk.addEventListener('submit', e => { e.preventDefault(); offer(); });
  memo.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); offer(); } });

  // 紙をつまんで焚き火へ
  let drag = null, dragHot = false;
  paper.addEventListener('pointerdown', e => {
    if (e.target === memo || e.button || scene || drag) return;
    e.preventDefault(); memo.blur();
    const r = paper.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    paper.style.transformOrigin = `${e.clientX - r.left}px ${e.clientY - r.top}px`;
    paper.classList.remove('back'); paper.classList.add('drag'); paper.setPointerCapture(e.pointerId);
  });
  paper.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, far = Math.hypot(dx, dy);
    paper.style.transform = `translate(${dx}px,${dy}px) scale(${lerp(1, 0.5, smooth(0, 170, far))}) rotate(${clamp(dx * 0.02, -7, 7)}deg)`;
    dragHot = far > 30 && Math.abs(e.clientX - cam.x) < 125 * cam.s + 20 && e.clientY < cam.y + 34 && e.clientY > cam.y - 300 * cam.s;
  });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const hit = dragHot && e.type === 'pointerup'; drag = null; dragHot = false;
    paper.classList.remove('drag');
    if (hit) offer();
    if (scene) { setTimeout(() => { paper.style.transform = ''; }, 600); paper.style.opacity = 0; setTimeout(() => { paper.style.opacity = ''; }, 700); }
    else { paper.classList.add('back'); paper.style.transform = ''; }
  };
  paper.addEventListener('pointerup', drop); paper.addEventListener('pointercancel', drop);

  // 火をつける場所を選ぶ。燃えている途中にも足せる
  addEventListener('pointerdown', e => {
    if (!scene || e.button || e.target.closest?.('button, a')) return;
    const at = onPaper(e.clientX, e.clientY); if (at) light(at.u, at.v);
  });
  addEventListener('pointermove', e => { torch = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
  $('lightBtn').addEventListener('click', () => light());

  // 眺めるモード
  let quietTimer;
  function stir() { document.body.classList.remove('quiet'); clearTimeout(quietTimer); if (watching) quietTimer = setTimeout(() => document.body.classList.add('quiet'), 3500); }
  function watch(v) {
    watching = v; document.body.classList.toggle('watch', v); $('returnBtn').hidden = !v;
    if (!scene) setAway(v);
    aim(); stir(); (v ? $('returnBtn') : $('watchBtn')).focus({ preventScroll: true });
  }
  $('watchBtn').addEventListener('click', () => watch(true));
  $('returnBtn').addEventListener('click', () => watch(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && watching) watch(false); });
  ['pointermove', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, stir));

  // ブラウザの入力復元で前の本文が戻らないようにする
  addEventListener('pageshow', () => { memo.value = ''; });
  addEventListener('pagehide', () => { memo.value = ''; });

  memo.value = '';
  renderStats(); renderCamp(); resize();
  new ResizeObserver(resize).observe(stage);
  requestAnimationFrame(tick);
})();
