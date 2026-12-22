'use strict';
/* ===== 描画（すべて Canvas で自作） ===== */
const INK = '#1d2438';
const FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI","Meiryo","Arial Rounded MT Bold",system-ui,sans-serif';
const TAU = Math.PI * 2;
const VW = 720, VH = 820;

const WOOD = ['#80533b', '#b08361', '#573628'];
const SPECIES = {
  pine:    { wood: WOOD, leaf: ['#1f4d3e', '#3c7a58', '#a9c987'] },
  maple:   { wood: ['#6f4a3d', '#a37a66', '#4a2f28'], leaf: ['#98281f', '#cf4027', '#eba53f'] },
  plum:    { wood: ['#6b4c4c', '#a07f7a', '#493234'], leaf: ['#c04a6b', '#e78ba2', '#fbdfe4'] },
  juniper: { wood: ['#95603f', '#f6e6c8', '#63402c'], leaf: ['#1d4f58', '#3a8182', '#b3d4b4'] },
  apple:   { wood: WOOD, leaf: ['#4a6a34', '#7d9c48', '#d2d98c'] },
  forest:  { wood: ['#7d6350', '#ad927b', '#574334'], leaf: ['#5a702f', '#92a64a', '#e0e09b'] },
  cascade: { wood: WOOD, leaf: ['#1f4b4b', '#407c6e', '#b3d1a1'] },
  moss:    { wood: ['#7a5c44', '#a98a6b', '#553e2e'], leaf: ['#66752c', '#9daa4b', '#e3df97'] },
};

const mulberry = (a) => () => {
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => {
  const x = hex(a), y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/* Catmull-Rom で滑らかな折れ線にする */
function smooth(P, per = 14) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c;
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  out.push(P[P.length - 1].slice());
  return out;
}
const at = (pl, t) => {
  const f = Math.max(0, Math.min(1, t)) * (pl.length - 1), i = Math.min(pl.length - 2, Math.floor(f)), k = f - i;
  return [pl[i][0] + (pl[i + 1][0] - pl[i][0]) * k, pl[i][1] + (pl[i + 1][1] - pl[i][1]) * k];
};
const widthAt = (o, t) => o.w0 + (o.w1 - o.w0) * t;

/* ===== 木を組み立てる ===== */
function buildTree(st, rnd, withBad = true) {
  const trunks = st.trunks.map((t, i) => ({ trunk: true, i, pl: smooth(t.p), w0: t.w[0], w1: t.w[1], pads: [t.pad.slice()] }));
  const mains = st.mains.map(([ti, t, pts, w, pad], i) => {
    const r = at(trunks[ti].pl, t);
    return {
      id: i, kind: 'main', par: trunks[ti], pt: t, side: Math.sign(pts[pts.length - 1][0]) || 1, root: r,
      pl: smooth([r, ...pts.map((q) => [r[0] + q[0], r[1] + q[1]])], 12), w0: w, w1: w * .4,
      pads: [[r[0] + pad[0], r[1] + pad[1], pad[2], pad[3]]], kids: [], skip: widthAt(trunks[ti], t) / 2 - 3,
    };
  });
  const all = [...mains], bads = [];
  const add = (kind, par, pt, root, pts, w, tufts) => {
    const b = {
      id: all.length, kind, par, pt, root, pl: smooth([root, ...pts], 12), w0: w, w1: w * .5, kids: [],
      pads: tufts, skip: widthAt(par, pt) / 2 - 3, bad: true,
    };
    if (!par.trunk) par.kids.push(b);
    all.push(b); bads.push(b);
    return b;
  };
  const make = (s) => {
    const [k] = s;
    if (k === 'up' || k === 'droop') {
      const m = mains[s[1]], r = at(m.pl, s[2]), d = k === 'up' ? -1 : 1, L = s[3], g = m.side;
      const pts = k === 'up'
        ? [[r[0] + g * 5, r[1] - L * .5], [r[0], r[1] - L]]
        : [[r[0] + g * 15, r[1] + L * .4], [r[0] + g * 9, r[1] + L]];
      const e = pts[1];
      return add(k, m, s[2], r, pts, 11, [[e[0], e[1] + d * 6, 22, 17]]);
    }
    if (k === 'bar') {
      const m = mains[s[1]], r = m.root, g = -m.side, L = s[2];
      return add('bar', m.par, m.pt, r, [[r[0] + g * L * .5, r[1] - 1], [r[0] + g * L, r[1] - 2]], 14, [[r[0] + g * (L + 6), r[1] - 5, 25, 18]]);
    }
    if (k === 'cross') {
      const m = mains[s[1]], pt = Math.max(.02, m.pt + s[2]), r = at(m.par.pl, pt), c = at(m.pl, .45);
      // 主枝に対して垂直方向へ突き抜けさせ、はっきり「X」に見せる
      const a = at(m.pl, .36), b = at(m.pl, .54), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      let n = [-u[1], u[0]];
      if ((r[0] - c[0]) * n[0] + (r[1] - c[1]) * n[1] > 0) n = [-n[0], -n[1]];
      const e = [c[0] + n[0] * 56 + u[0] * 38, c[1] + n[1] * 56 + u[1] * 38];
      const mid = [(r[0] + c[0]) / 2 - n[0] * 3, (r[1] + c[1]) / 2 - n[1] * 3];
      return add('cross', m.par, pt, r, [mid, c, e], 12, [[e[0], e[1] - 3, 22, 17]]);
    }
    const [, t, g, ti] = s, tr = trunks[ti], r = at(tr.pl, t), h = widthAt(tr, t) / 2;
    const a = [r[0] + g * (h + 14), r[1] - 14], e = [r[0] + g * (h + 24), r[1] - 38];
    const b = add('inner', tr, t, r, [a, e], 9, [[e[0] + g * 2, e[1] - 4, 15, 12], [a[0] + g * 26, a[1] - 5, 15, 12]]);
    b.twig = [a, [a[0] + g * 24, a[1] - 3]];
    return b;
  };
  let roots = [];
  if (withBad) {
    let picks;
    for (let tries = 0; tries < 40; tries++) {
      const cells = st.cells.map((c, i) => [rnd(), i, c]).sort((a, b) => a[0] - b[0]).slice(0, st.n).sort((a, b) => a[1] - b[1]);
      picks = cells.map(([, , c]) => c[Math.floor(rnd() * c.length)]);
      if (new Set(picks.map((p) => p[0])).size >= 4 && (!st.kids || picks.some((p) => p[0] === 'bar'))) break;
    }
    roots = picks.map(make);
    roots.filter((b) => b.kind === 'bar').slice(0, st.kids).forEach((b) => {
      const r = at(b.pl, .62);
      add('up', b, .62, r, [[r[0] + 2, r[1] - 22], [r[0], r[1] - 42]], 9, [[r[0], r[1] - 46, 17, 14]]);
    });
  }
  return { st, trunks, mains, all, bads, minCuts: roots.length };
}

/* ===== 枝・葉 ===== */
function taper(c, o, from, col, glow) {
  const pl = o.pl, n = pl.length, L = [], R = [];
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const a = pl[Math.max(0, i - 1)], b = pl[Math.min(n - 1, i + 1)];
    if (i) acc += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
    if (acc < from) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = widthAt(o, i / (n - 1)) / 2;
    L.push([pl[i][0] - dy / l * h, pl[i][1] + dx / l * h]);
    R.push([pl[i][0] + dy / l * h, pl[i][1] - dx / l * h]);
  }
  if (!L.length) return;
  c.beginPath();
  L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  R.reverse().forEach((p) => c.lineTo(p[0], p[1]));
  c.lineJoin = c.lineCap = 'round';
  if (glow) { c.strokeStyle = glow; c.lineWidth = 22; c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  c.fillStyle = col[0]; c.fill();
  // 片側に影、反対側に光
  c.save(); c.clip();
  const line = (P, color, w) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
  const vertical = Math.abs(pl[n - 1][1] - pl[0][1]) > Math.abs(pl[n - 1][0] - pl[0][0]);
  const right = vertical ? (L[0][0] > R[R.length - 1][0] ? L : R) : (L[0][1] > R[R.length - 1][1] ? L : R);
  line(right, col[2], o.w0 * .5);
  line(right === L ? R : L, col[1], o.w0 * .28);
  c.restore();
}

function puffs(pad, sp) {
  const [x, y, rx, ry] = pad, n = Math.max(3, Math.round(rx / ry * 1.6) + 2), out = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : i / (n - 1) * 2 - 1;
    let r = ry * (.52 + .34 * Math.sqrt(1 - u * u * .9));
    let cy = y + ry * .55 - r;
    if (sp === 'juniper') { r = ry * (.86 - .26 * (u + 1)); cy = y + ry * .2 - r * .6 + u * 5; }
    out.push([x + u * (rx - r), cy, r]);
  }
  if (rx > 34 && sp !== 'juniper') for (let i = 0; i < n - 2; i++) {
    const u = (n - 2 === 1) ? 0 : i / (n - 3) * 2 - 1, r = ry * .5;
    out.push([x + u * (rx * .5), y - ry * .42 - (1 - u * u) * ry * .22, r]);
  }
  return out;
}
const disc = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const fillAll = (c, arr, grow, color) => { c.beginPath(); arr.forEach(([x, y, r]) => disc(c, x, y, r + grow)); c.fillStyle = color; c.fill(); };

function mapleLeaf(c, x, y, s, rot, fill, lw = 3) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  const A = [-90, -40, 8, 52, 128, 172, 220], Rr = [1, .92, .8, .5, .5, .8, .92];
  A.forEach((a, i) => {
    const b = A[(i + 1) % 7] + (i === 6 ? 360 : 0), m = (a + b) / 2 * Math.PI / 180, q = a * Math.PI / 180;
    c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * s * Rr[i], Math.sin(q) * s * Rr[i]);
    c.lineTo(Math.cos(m) * s * .4, Math.sin(m) * s * .4);
  });
  c.closePath(); c.lineJoin = 'round';
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
  c.fillStyle = fill; c.fill(); c.restore();
}
function flower(c, x, y, s, rot, fill, core = '#dfb44e') {
  if (s < .5) return;
  c.save(); c.translate(x, y); c.rotate(rot);
  const P = [0, 1, 2, 3, 4].map((i) => [Math.cos(i * TAU / 5) * s * .56, Math.sin(i * TAU / 5) * s * .56, s * .48]);
  fillAll(c, P, 3, INK); fillAll(c, P, 0, fill);
  c.beginPath(); disc(c, 0, 0, s * .3); c.fillStyle = core; c.fill(); c.restore();
}
function apple(c, x, y, r, k) {
  c.beginPath(); disc(c, x, y, r); c.fillStyle = mix('#c6ce72', '#c92e25', k); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
  c.beginPath(); disc(c, x - r * .35, y - r * .35, r * .25); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.moveTo(x, y - r * .7); c.lineTo(x + 3, y - r * 1.45); c.lineWidth = 3.5; c.stroke();
}

function drawPad(c, pad, sp, col, seed, bloom, glow) {
  const [x, y, rx, ry] = pad, rnd = mulberry(seed * 977 + 13), big = rx > 34;
  c.lineCap = c.lineJoin = 'round';
  if (sp === 'plum') {
    // 梅は葉のかわりに小枝とつぼみ。高得点で花が開く
    const n = big ? Math.round(rx / 8) : 4, base = [x, y + ry * .7], pts = [];
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * 2 - 1;
      pts.push([x + u * rx * .92, y + (i % 2 ? -.55 : .12) * ry * (big ? 1 : .8) + (rnd() - .5) * ry * .35]);
    }
    const twig = (w, s) => { c.beginPath(); pts.forEach((p) => { c.moveTo(base[0], base[1]); c.quadraticCurveTo((base[0] + p[0]) / 2, base[1] - 4, p[0], p[1]); }); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
    if (glow) twig(24, glow);
    if (big && bloom > 0) { c.globalAlpha = bloom * .55; fillAll(c, puffs(pad, sp), 4, '#ffd0de'); c.globalAlpha = 1; }
    twig(big ? 9 : 7, INK); twig(big ? 4 : 3, SPECIES.plum.wood[1]);
    pts.forEach((p, i) => {
      const r = big ? 9 : 7;
      c.beginPath(); disc(c, p[0], p[1], r + 3); c.fillStyle = INK; c.fill();
      c.beginPath(); disc(c, p[0], p[1], r); c.fillStyle = col[1]; c.fill();
      c.beginPath(); disc(c, p[0] - 2.5, p[1] - 3, r * .35); c.fillStyle = col[2]; c.fill();
      if (big) {
        flower(c, p[0], p[1], 22 * bloom, i, i % 3 ? '#eea3b5' : '#fff');
        flower(c, p[0] + 12, p[1] + 17, 15 * bloom, i * 2, i % 2 ? '#fff' : '#d9668a');
      }
    });
    return;
  }
  const P = puffs(pad, sp);
  if (glow) fillAll(c, P, 11, glow);
  fillAll(c, P, 4, INK);
  fillAll(c, P, 0, col[0]);
  fillAll(c, P.map(([a, b, r]) => [a - r * .05, b - r * .17, r * .83]), 0, col[1]);
  fillAll(c, P.map(([a, b, r]) => [a - r * .22, b - r * .46, r * (big ? .3 : .36)]), 0, col[2]);
  const spots = (k) => Array.from({ length: k }, (_, i) => [x + ((i + .5) / k * 2 - 1) * rx * .8, y + (rnd() - .55) * ry * .8, rnd()]);
  if (sp === 'pine' || sp === 'cascade') {
    c.strokeStyle = INK; c.lineWidth = big ? 3 : 2.5; c.beginPath();
    spots(big ? Math.round(rx / 11) : 2).forEach(([a, b]) => {
      const s = big ? 10 : 7;
      [-.7, 0, .7].forEach((q) => { c.moveTo(a, b + s * .4); c.lineTo(a + Math.sin(q) * s, b + s * .4 - Math.cos(q) * s); });
    });
    c.stroke();
  } else if (sp === 'maple') {
    spots(big ? Math.round(rx / 11) : 2).forEach(([a, b, q], i) => mapleLeaf(c, a, b, big ? 17 : 11, q * 1.6 - .8, i % 3 === 0 ? '#dfb44e' : i % 3 === 1 ? '#d9552f' : col[0], big ? 4 : 3));
  } else if (sp === 'juniper') {
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath();
    spots(big ? 5 : 1).forEach(([a, b]) => { c.moveTo(a - 9, b + 2); c.quadraticCurveTo(a, b - 7, a + 10, b - 2); });
    c.stroke();
  } else if (sp === 'apple' && big) {
    spots(Math.round(rx / 24) + 1).forEach(([a, b], i) => apple(c, a, b + ry * .35 + (i % 2) * 8, 9 + 6 * bloom, bloom));
  } else if (sp === 'moss' || sp === 'forest') {
    c.beginPath(); spots(big ? 7 : 2).forEach(([a, b]) => disc(c, a, b, 2.6)); c.fillStyle = INK; c.fill();
    if (sp === 'moss' && big) spots(4).forEach(([a, b], i) => flower(c, a, b, 13 * bloom, i, i % 2 ? '#fff' : '#eea9ba'));
  }
}

function leafColors(st, b) {
  const L = SPECIES[st.sp].leaf;
  if (!b || !b.bad) return L;
  const y = { maple: '#ffe27a', plum: '#ffe7a0', cascade: '#c9f58a' }[st.sp] || '#efe58c', k = st.tell;
  return [mix(L[0], y, k * .5), mix(L[1], y, k * .62), mix(L[2], '#ffffff', k * .4)];
}
function drawBranch(c, st, b, bloom, glow) {
  const S = SPECIES[st.sp], w = b.bad ? S.wood.map((x) => mix(x, '#ffe2b0', .22 * st.tell)) : S.wood;
  taper(c, b, Math.max(0, b.skip), w, glow);
  if (b.twig) taper(c, { pl: smooth(b.twig, 6), w0: 7, w1: 4 }, 0, w, glow);
  const col = leafColors(st, b);
  b.pads.forEach((p, i) => drawPad(c, p, st.sp, col, b.id * 7 + i + 1, bloom, glow));
}

/* ===== 鉢 ===== */
function drawPot(c, st, front) {
  const p = st.pot;
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8;
  if (p.ball) {
    if (!front) {
      // 皿と苔玉
      c.beginPath(); c.ellipse(p.x, 744, 190, 30, 0, 0, TAU); c.fillStyle = p.c2; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(p.x, 736, 166, 19, 0, 0, TAU); c.fillStyle = p.c; c.fill();
      const rnd = mulberry(5), B = [];
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; B.push([p.x + Math.cos(a) * p.ball * .92, p.y + Math.sin(a) * p.ball * .92, 14]); }
      B.push([p.x, p.y, p.ball]);
      fillAll(c, B, 4, INK); fillAll(c, B, 0, '#5c7033');
      c.save(); c.beginPath(); disc(c, p.x, p.y, p.ball + 6); c.clip();
      fillAll(c, [[p.x - 12, p.y - 16, p.ball * .92]], 0, '#8a9e48');
      fillAll(c, [[p.x - 34, p.y - 40, p.ball * .42]], 0, '#c5cc78');
      c.restore();
      c.lineWidth = 3; c.beginPath();
      for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * p.ball * .85, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; c.moveTo(x - 4, y - 5); c.lineTo(x, y); c.lineTo(x + 4, y - 5); }
      c.stroke();
    } else {
      [[-66, -50, -46], [-52, -62, -18], [58, -58, 20], [72, -44, 48], [44, -66, 2]].forEach(([dx, dy, l], i) => {
        const x = p.x + dx, y = p.y + dy;
        c.beginPath(); c.moveTo(x - 6, y + 8); c.quadraticCurveTo(x + l * .2, y - 34, x + l, y - 46 - i * 3); c.quadraticCurveTo(x + l * .5, y - 24, x + 7, y + 8); c.closePath();
        c.lineWidth = 6; c.stroke(); c.fillStyle = i % 2 ? '#5b8a5a' : '#a3b55c'; c.fill();
      });
    }
    return;
  }
  if (front) {
    // 幹の足元の苔
    const n = Math.round(p.w / 34), B = [];
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; B.push([p.x + u * (p.w / 2 - 26), p.y + 2, 15 + (1 - u * u) * 5 + (i % 2) * 3]); }
    c.save(); c.beginPath(); c.rect(0, 0, VW, p.y + 1); c.clip();
    fillAll(c, B, 4, INK); fillAll(c, B, 0, '#7b9145'); fillAll(c, B.map(([x, y, r]) => [x - 3, y - 6, r * .5]), 0, '#c8cf80');
    c.restore();
  }
  const top = p.y, hw = p.w / 2, taperW = p.tall ? 22 : 24;
  if (!front) {
    // 台
    const ty = top + p.h + 14, x0 = p.x - hw - (p.tall ? 26 : 34), x1 = p.x + hw + (p.tall ? 26 : 34), bottom = 806;
    c.beginPath(); c.ellipse(p.x, bottom + 2, (x1 - x0) / 2 + 24, 10, 0, 0, TAU); c.fillStyle = 'rgba(27,34,71,.16)'; c.fill();
    if (bottom - ty > 24) {
      c.fillStyle = '#6b2a22';
      [x0 + 14, x1 - 34].forEach((x) => { c.beginPath(); c.rect(x, ty + 8, 20, bottom - ty - 8); c.stroke(); c.fill(); });
      if (p.tall) { c.beginPath(); c.rect(x0 + 34, ty + 74, x1 - x0 - 68, 16); c.stroke(); c.fill(); }
    }
    c.beginPath(); c.roundRect(x0, ty, x1 - x0, 20, 8); c.stroke(); c.fillStyle = '#96382b'; c.fill();
    // 鉢の足
    c.fillStyle = mix(p.c, INK, .3);
    [-1, 1].forEach((s) => { c.beginPath(); c.rect(p.x + s * (hw - taperW - 28) - 17, top + p.h - 4, 34, 17); c.stroke(); c.fill(); });
    return;
  }
  const body = () => { c.beginPath(); c.moveTo(p.x - hw + 10, top + 16); c.lineTo(p.x + hw - 10, top + 16); c.lineTo(p.x + hw - taperW, top + p.h); c.lineTo(p.x - hw + taperW, top + p.h); c.closePath(); };
  body(); c.stroke(); c.fillStyle = p.c; c.fill();
  c.save(); body(); c.clip();
  const my = top + 22, mh = p.h - 22;
  c.fillStyle = c.strokeStyle = p.c2;
  if (p.pat === 'wave') {
    c.lineWidth = 4; const r = 21;
    for (let j = 0; j * r * .62 < mh + r; j++) for (let x = p.x - hw - r + (j % 2) * r; x < p.x + hw + r; x += r * 2) {
      const y = my + 16 + j * r * .62;
      c.beginPath(); disc(c, x, y, r); c.fillStyle = p.c; c.fill();
      [r - 2, r - 10].forEach((q) => { c.beginPath(); c.arc(x, y, q, Math.PI, 0); c.stroke(); });
    }
  } else if (p.pat === 'check') {
    const s = 18; for (let j = 0; j < 2; j++) for (let i = 0; i < p.w / s; i++) if ((i + j) % 2) c.fillRect(p.x - hw + i * s, top + p.h * .5 - s + 6 + j * s, s, s);
  } else if (p.pat === 'dots') {
    c.beginPath(); for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) disc(c, p.x - hw + i * 24 + (j % 2) * 12, top + 32 + j * 20, 5); c.fill();
  } else {
    c.lineWidth = 11; for (let x = p.x - hw - 60; x < p.x + hw; x += 32) { c.beginPath(); c.moveTo(x, top + p.h); c.lineTo(x + 60, top); c.stroke(); }
  }
  c.fillStyle = 'rgba(27,34,71,.2)'; c.fillRect(p.x + hw * .55, top, hw, p.h);
  c.restore();
  // ふち
  c.strokeStyle = INK; c.lineWidth = 8;
  c.beginPath(); c.roundRect(p.x - hw, top, p.w, 22, 7); c.stroke(); c.fillStyle = mix(p.c, '#ffffff', .22); c.fill();
}

/* ===== 背景（浮世絵の丸窓：ぼかし空・富士・波・鳥居・月） ===== */
function drawBack(c, st) {
  const cx = 360, cy = 372, R = 292, base = cy + R, B = st.bg;
  const poly = (p, col) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill(); };
  const haze = (x, y, w, col, h = 20) => { c.strokeStyle = col; c.lineWidth = h; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.moveTo(x + w * .28, y - h * .85); c.lineTo(x + w * 1.2, y - h * .85); c.moveTo(x - w * .22, y + h * .85); c.lineTo(x + w * .6, y + h * .85); c.stroke(); };
  c.save();
  c.beginPath(); disc(c, cx, cy, R + 15); c.fillStyle = '#dfb44e'; c.fill();
  c.beginPath(); disc(c, cx, cy, R + 10); c.fillStyle = '#fbf6ea'; c.fill();
  c.beginPath(); disc(c, cx, cy, R); c.clip();
  const g = c.createLinearGradient(0, cy - R, 0, base);
  B.sky.forEach((k, i) => g.addColorStop(i / (B.sky.length - 1), k)); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  if (B.sun) { c.beginPath(); disc(c, ...B.sun); c.fillStyle = B.sunC || '#d4452c'; c.fill(); }
  if (B.stars) { const q = mulberry(9); c.beginPath(); for (let i = 0; i < 34; i++) disc(c, cx + (q() - .5) * 560, cy - 280 + q() * 330, 1.5 + q() * 2); c.fillStyle = '#f3dc9a'; c.fill(); }
  if (B.fuji) {
    const [x, y, s, col, snow] = B.fuji, P = (a) => a.map(([u, v]) => [x + u * s, y + v * s]);
    c.beginPath(); c.moveTo(x - 330 * s, y + 300 * s); c.quadraticCurveTo(x - 110 * s, y + 210 * s, x - 34 * s, y); c.lineTo(x + 34 * s, y); c.quadraticCurveTo(x + 110 * s, y + 210 * s, x + 330 * s, y + 300 * s); c.lineTo(x + 330 * s, base + 9); c.lineTo(x - 330 * s, base + 9); c.closePath(); c.fillStyle = col; c.fill();
    poly(P([[-34, 0], [34, 0], [62, 72], [44, 62], [30, 98], [12, 66], [-6, 108], [-22, 68], [-42, 94], [-62, 72]]), snow);
  }
  if (B.pagoda) {
    const [x, y, s, col] = B.pagoda;
    c.fillStyle = col; c.fillRect(x - 3 * s, y - 60 * s, 6 * s, 70 * s);
    for (let i = 0; i < 5; i++) { const u = (44 + i * 9) * s, v = y + i * 52 * s; poly([[x - u, v + 24 * s], [x - u * .5, v + 6 * s], [x + u * .5, v + 6 * s], [x + u, v + 24 * s], [x + u * .8, v + 28 * s], [x - u * .8, v + 28 * s]], col); c.fillRect(x - u * .5, v + 26 * s, u, 34 * s); }
  }
  if (B.hill) { c.beginPath(); c.ellipse(cx + 60, base + 40, 420, 128, 0, 0, TAU); c.fillStyle = B.hill; c.fill(); }
  if (B.torii) {
    const [x, y, s, col] = B.torii;
    c.fillStyle = col; [-1, 1].forEach((k) => poly([[x + k * 74 * s - 9 * s, y], [x + k * 74 * s + 9 * s, y], [x + k * 86 * s + 10 * s, y + 250 * s], [x + k * 86 * s - 10 * s, y + 250 * s]], col));
    c.fillRect(x - 104 * s, y + 44 * s, 208 * s, 15 * s); c.fillRect(x - 8 * s, y + 8 * s, 16 * s, 40 * s);
    c.beginPath(); c.moveTo(x - 136 * s, y - 24 * s); c.quadraticCurveTo(x, y - 2 * s, x + 136 * s, y - 24 * s); c.lineTo(x + 126 * s, y + 6 * s); c.quadraticCurveTo(x, y + 20 * s, x - 126 * s, y + 6 * s); c.closePath(); c.fill();
  }
  if (B.haze) { haze(120, 300, 130, B.haze); haze(450, 215, 120, B.haze); haze(430, 470, 130, B.haze); }
  if (B.wave) {
    const r = 34, [ink, pale] = B.wave;
    for (let j = 0; j < 7; j++) for (let x = 40 + (j % 2) * r; x < 700; x += r * 2) {
      const y = base - 92 + j * r * .5;
      [[r, ink], [r - 5, pale], [r - 12, ink], [r - 17, pale], [r - 24, ink]].forEach(([q, k]) => { c.beginPath(); disc(c, x, y, q); c.fillStyle = k; c.fill(); });
    }
  }
  if (B.petal) { const q = mulberry(3); c.fillStyle = B.petal; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(cx + (q() - .5) * 560, cy + (q() - .5) * 560, 8, 4.5, q() * 3, 0, TAU); c.fill(); } }
  c.restore();
  // 金の霞
  haze(22, 128, 92, '#ead29a', 15); haze(590, 612, 92, '#ead29a', 15);
}

/* ===== 全体 ===== */
function drawTree(c, tree, o = {}) {
  const { st } = tree, bloom = o.bloom || 0;
  drawPot(c, st, false);
  const S = SPECIES[st.sp];
  tree.trunks.forEach((t) => {
    taper(c, t, 0, S.wood);
    // 幹の模様
    const n = t.pl.length;
    c.lineCap = 'round'; c.strokeStyle = S.wood[2]; c.lineWidth = 4;
    for (let k = 1; k < 7; k++) {
      const u = k / 8, q = at(t.pl, u), h = widthAt(t, u) * .22;
      if (h < 4) continue;
      c.beginPath(); c.arc(q[0] - h * .3, q[1], h, Math.PI * .15, Math.PI * .95); c.stroke();
    }
    if (st.sp === 'juniper') {
      const line = (w, col) => { c.beginPath(); for (let i = 2; i < n * .82; i++) { const q = t.pl[i]; c[i > 2 ? 'lineTo' : 'moveTo'](q[0] - 5 + Math.sin(i * .5) * 4, q[1]); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
      line(15, S.wood[2]); line(9, '#fff3dc');
    }
  });
  const show = (b) => !b.cut && drawBranch(c, st, b, bloom, o.aim && (o.aim === b || b.par === o.aim) ? '#fff04d' : null);
  tree.mains.forEach(show);
  tree.trunks.forEach((t, i) => t.pads.forEach((p) => drawPad(c, p, st.sp, S.leaf, 90 + i, bloom)));
  tree.all.forEach((b) => { // 切り口
    if (!b.cut || b.gone) return;
    const q = stumpPos(b);
    c.beginPath(); c.ellipse(q[0], q[1], b.w0 * .42 + 2, b.w0 * .42 + 2, 0, 0, TAU); c.fillStyle = '#f3dfb5'; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  });
  tree.bads.forEach(show);
  drawPot(c, st, true);
}
function stumpPos(b) {
  let acc = 0;
  for (let i = 1; i < b.pl.length; i++) {
    acc += Math.hypot(b.pl[i][0] - b.pl[i - 1][0], b.pl[i][1] - b.pl[i - 1][1]);
    if (acc >= b.skip + 5) return b.pl[i];
  }
  return b.root;
}

/* ===== はさみ ===== */
function drawScissors(c, x, y, s, open, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
  [1, -1].forEach((g) => {
    c.save(); c.rotate(g * open);
    c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, -4 * g); c.lineTo(46, 0); c.lineTo(6, 7 * g); c.closePath();
    c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.fillStyle = '#e9f3ff'; c.fill();
    c.beginPath(); c.ellipse(-26, -9 * g, 20, 11, g * .3, 0, TAU); c.lineWidth = 13; c.stroke();
    c.strokeStyle = '#cb3a26'; c.lineWidth = 6; c.stroke();
    c.restore();
  });
  c.beginPath(); disc(c, 2, 0, 4); c.fillStyle = '#dfb44e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  c.restore();
}

/* ===== 師匠 ===== */
function drawMaster(cv, mood) {
  const c = cv.getContext('2d'); c.setTransform(1.5, 0, 0, 1.5, 0, 9); c.clearRect(0, -10, 240, 260);
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 6;
  const f = (col) => { c.stroke(); c.fillStyle = col; c.fill(); };
  // 羽織
  c.beginPath(); c.moveTo(34, 246); c.quadraticCurveTo(36, 176, 90, 170); c.lineTo(150, 170); c.quadraticCurveTo(204, 176, 206, 246); c.closePath(); f('#cb3a26');
  c.fillStyle = '#dfb44e'; [[56, 214], [184, 214], [72, 234], [168, 234]].forEach(([x, y]) => { c.beginPath(); disc(c, x, y, 6); c.fill(); });
  c.beginPath(); c.moveTo(94, 172); c.lineTo(120, 226); c.lineTo(146, 172); c.closePath(); f('#23508c');
  // 耳・顔
  [58, 182].forEach((x) => { c.beginPath(); disc(c, x, 118, 13); f('#ffcfa6'); });
  c.beginPath(); c.ellipse(120, 110, 62, 58, 0, 0, TAU); f('#ffdcb8');
  // 頭の盆栽
  c.beginPath(); c.moveTo(114, 56); c.quadraticCurveTo(108, 40, 122, 30); c.lineTo(130, 32); c.quadraticCurveTo(120, 44, 128, 56); c.closePath(); f('#a8653a');
  const H = [[100, 28, 13], [120, 18, 16], [142, 26, 14], [122, 30, 12]];
  fillAll(c, H, 3.5, INK); fillAll(c, H, 0, '#457f5b'); fillAll(c, H.map(([x, y, r]) => [x - 3, y - 5, r * .45]), 0, '#b9cd86');
  // はちまき
  c.beginPath(); c.moveTo(62, 90); c.quadraticCurveTo(120, 62, 178, 90); c.lineTo(182, 74); c.quadraticCurveTo(120, 46, 60, 74); c.closePath(); f('#fff');
  c.beginPath(); disc(c, 120, 67, 8); c.fillStyle = '#cb3a26'; c.fill();
  // ひげ
  const B = [[80, 146, 17], [98, 162, 19], [120, 172, 21], [142, 162, 19], [160, 146, 17], [120, 152, 20]];
  fillAll(c, B, 3.5, INK); fillAll(c, B, 0, '#fff');
  // 口
  c.beginPath();
  if (mood === 2) { c.arc(120, 143, 14, 0, Math.PI); c.closePath(); f('#b5332a'); }
  else if (mood === 1) { c.lineWidth = 5; c.arc(120, 140, 11, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
  else { c.lineWidth = 5; c.arc(120, 154, 10, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
  // 丸サングラス
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(106, 108); c.lineTo(134, 108); c.stroke();
  [88, 152].forEach((x) => {
    c.beginPath(); disc(c, x, 110, 20); f(mood === 0 ? '#4a6fa5' : '#3d8b93');
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 9, 112); c.lineTo(x + 1, 101); c.stroke(); c.strokeStyle = INK; c.lineWidth = 6;
  });
  // まゆ・ほっぺ
  c.strokeStyle = INK; c.lineWidth = 7; const e = mood === 0 ? -6 : mood === 2 ? 4 : 0;
  c.beginPath(); c.moveTo(76, 86 - e / 2); c.lineTo(100, 84 + (mood === 0 ? -6 : 0)); c.moveTo(164, 86 - e / 2); c.lineTo(140, 84 + (mood === 0 ? -6 : 0)); c.stroke();
  c.fillStyle = '#ff9d86'; [[68, 132], [172, 132]].forEach(([x, y]) => { c.beginPath(); disc(c, x, y, 7); c.fill(); });
  if (mood === 0) { c.beginPath(); c.moveTo(186, 70); c.quadraticCurveTo(202, 92, 188, 96); c.quadraticCurveTo(174, 94, 186, 70); c.lineWidth = 4; f('#8fdcf2'); }
  if (mood === 2) [[24, 60], [214, 50], [214, 150]].forEach(([x, y], i) => sparkle(c, x, y, 12 + i * 2, '#dfb44e'));
}
function sparkle(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .35 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = col; c.fill();
}

/* ===== 鑑定書 ===== */
function popText(c, s, x, y, size, fill, { align = 'center', max = 1e4, stroke = INK, lw = size * .2, min = 20 } = {}) {
  let z = size;
  do { c.font = `900 ${z}px ${FONT}`; z -= 2; } while (c.measureText(s).width > max && z > min);
  c.textAlign = align; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  if (lw) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
function drawCard(cv, r) {
  const c = cv.getContext('2d'), W = 1080, H = 1350, T = TEXT[r.lang], st = r.tree.st, ja = r.lang === 'ja';
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = st.accent; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.2)';
  for (let y = 0; y < H; y += 36) for (let x = (y / 36 % 2) * 36; x < W; x += 72) c.fillRect(x, y, 36, 36);
  c.beginPath(); c.roundRect(40, 40, W - 80, H - 80, 46); c.lineWidth = 12; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fbf6ea'; c.fill();
  c.save(); c.clip(); c.fillStyle = 'rgba(232,67,46,.07)'; c.beginPath();
  for (let y = 60; y < H; y += 34) for (let x = 60 + (y / 34 % 2 | 0) * 17; x < W; x += 34) disc(c, x, y, 5);
  c.fill(); c.restore();
  popText(c, T.cert, W / 2, 142, 70, '#dfb44e', { max: 900 });
  c.save(); c.translate(172, 160); c.scale(1.02, .96); drawBack(c, st); drawTree(c, r.tree, { bloom: r.bloom }); c.restore();
  // 樹種
  popText(c, ja ? `${st.ja}・${st.jaSub}` : `${st.en} · ${st.enSub}`, W / 2, 990, 36, INK, { max: 820, lw: 10, stroke: '#fbf6ea' });
  // 銘
  c.beginPath(); c.moveTo(80, 1012); c.lineTo(W - 80, 1012); c.lineTo(W - 116, 1068); c.lineTo(W - 80, 1124); c.lineTo(80, 1124); c.lineTo(116, 1068); c.closePath();
  c.lineWidth = 12; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#cb3a26'; c.fill();
  popText(c, ja ? `「${r.mei}」` : `“${r.mei}”`, W / 2, 1092, 72, '#fff', { max: 800 });
  // 点数
  c.font = `900 112px ${FONT}`; const sw = c.measureText(String(r.score.total)).width;
  popText(c, String(r.score.total), 96, 1246, 112, '#dfb44e', { align: 'left', lw: 22 });
  popText(c, '/100', 114 + sw, 1246, 34, INK, { align: 'left', lw: 0 });
  // 3軸
  [['trim', 50, '#cb3a26'], ['balance', 30, '#23508c'], ['space', 20, '#3d8b93']].forEach(([k, m, col], i) => {
    const y = 1144 + i * 40;
    popText(c, T.axes[i], 472, y + 23, 26, INK, { align: 'left', lw: 0 });
    c.beginPath(); c.roundRect(616, y, 160, 26, 13); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill();
    c.save(); c.clip(); c.fillStyle = col; c.fillRect(616, y, 160 * r.score[k] / m, 26); c.restore();
  });
  // ランク印
  c.save(); c.translate(898, 1204); c.rotate(-.14);
  c.beginPath(); disc(c, 0, 0, 88); c.lineWidth = 10; c.strokeStyle = '#bf2f24'; c.fillStyle = 'rgba(255,248,230,.94)'; c.fill(); c.stroke();
  c.beginPath(); disc(c, 0, 0, 74); c.lineWidth = 4; c.stroke();
  popText(c, r.rank.id, 0, 18, 92, '#bf2f24', { lw: 0 });
  popText(c, r.rank[r.lang], 0, 52, 30, '#bf2f24', { lw: 0, max: 118, min: 14 });
  c.restore();
  popText(c, `${T.certSub}　${r.date}`, W / 2, 1290, 20, INK, { lw: 0 });
}
