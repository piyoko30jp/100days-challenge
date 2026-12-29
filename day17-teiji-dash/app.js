/* #今日も定時で帰りたい｜徳積みオフィス・ステルスゲーム（無料） */
'use strict';
const $ = (id) => document.getElementById(id);
const INK = '#4A3B32';
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* =========================================================
   1. 手描きタッチの部品（少しだけ形がゆらぐ丸と四角）
   ========================================================= */
let seed = 7;
const wob = (n) => { seed = (seed * 16807) % 2147483647; return ((seed / 2147483647) - 0.5) * 2 * n; };
const f1 = (n) => Math.round(n * 10) / 10;

function blobD(cx, cy, rx, ry, j = 0.03) {
  const n = 8, p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = 1 + wob(j);
    p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n], t = 0.18;
    d += `C${f1(b[0] + (c[0] - a[0]) * t)} ${f1(b[1] + (c[1] - a[1]) * t)} ${f1(c[0] - (e[0] - b[0]) * t)} ${f1(c[1] - (e[1] - b[1]) * t)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d + 'Z';
}
function boxD(x, y, w, h, r = 8, j = 1.3) {
  r = Math.min(r, w / 2, h / 2);
  const q = () => wob(j);
  const l = x + q(), t = y + q(), R = x + w + q(), b = y + h + q();
  return `M${f1(l + r)} ${f1(t)}Q${f1((l + R) / 2)} ${f1(t + q())} ${f1(R - r)} ${f1(t + q() / 2)}Q${f1(R)} ${f1(t)} ${f1(R)} ${f1(t + r)}` +
    `Q${f1(R + q())} ${f1((t + b) / 2)} ${f1(R)} ${f1(b - r)}Q${f1(R)} ${f1(b)} ${f1(R - r)} ${f1(b)}Q${f1((l + R) / 2)} ${f1(b + q())} ${f1(l + r)} ${f1(b)}` +
    `Q${f1(l)} ${f1(b)} ${f1(l)} ${f1(b - r)}Q${f1(l + q())} ${f1((t + b) / 2)} ${f1(l)} ${f1(t + r)}Q${f1(l)} ${f1(t)} ${f1(l + r)} ${f1(t)}Z`;
}
const P = (d, fill = 'none', cls = 'ln', ex = '') => `<path d="${d}" fill="${fill}" class="${cls}" ${ex}/>`;
const blob = (cx, cy, rx, ry, fill, cls = 'ln', ex = '') => P(blobD(cx, cy, rx, ry), fill, cls, ex);
const box = (x, y, w, h, fill, r = 8, cls = 'ln', ex = '') => P(boxD(x, y, w, h, r), fill, cls, ex);
const line = (d, cls = 'ln nf', ex = '') => P(d, 'none', cls, ex);
const G = (x, y, inner, ex = '', s = 1) => `<g transform="translate(${x} ${y})${s !== 1 ? ` scale(${s})` : ''}" ${ex}>${inner}</g>`;
const T = (x, y, s, size = 16, ex = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" ${ex}>${s}</text>`;

const spark = (x, y, s = 8, c = '#F6C95C') => P(`M${x} ${y - s}Q${x + s * .18} ${y - s * .18} ${x + s} ${y}Q${x + s * .18} ${y + s * .18} ${x} ${y + s}Q${x - s * .18} ${y + s * .18} ${x - s} ${y}Q${x - s * .18} ${y - s * .18} ${x} ${y - s}Z`, c, 'ln', 'style="stroke-width:1.8"');
const heart = (x, y, s = 1, c = '#EE8E88', cls = 'ln') => G(x, y, P('M0 9C-14 0 -11 -11 -4.5 -10Q-1 -9.5 0 -5Q1 -9.5 4.5 -10C11 -11 14 0 0 9Z'.replace(/(\.\d)00/g, '$1'), c, cls, 'style="stroke-width:2.2"'), '', s);
const note = (x, y, c = '#5F86A0') => G(x, y, blob(-4, 7, 5, 4, c, 'ln', 'style="stroke-width:2"') + line('M1 6V-9Q3 -4 9 -3', 'ln nf thin'));
const drop = (x, y, s = 1) => G(x, y, P('M0 -7Q7 2 0 6Q-7 2 0 -7Z', '#A9D3E6', 'ln', 'style="stroke-width:2"'), '', s);

/* =========================================================
   2. 会社の人たち（2頭身）
   原点は足もと。高さはおよそ105。
   ========================================================= */
function face(o) {
  const eye = (x) => blob(x, -60, 4.4, 5.6, '#33271F', '') + `<circle cx="${x + 1.5}" cy="-62.4" r="1.9" fill="#fff"/><circle cx="${x - 1.4}" cy="-57.6" r=".9" fill="#fff" opacity=".8"/>`;
  const cheek = (x) => `<ellipse class="cheek" cx="${x}" cy="-50" rx="7" ry="4.6" fill="#EE9A94"/>`;
  const smile = line('M-5.5 -53q2.7 4.6 5.5 .4q2.8 4.2 5.5 -.4', 'ln nf', 'style="stroke-width:2.4"');
  const glasses = o.glasses
    ? `<circle cx="-13" cy="-60" r="11.5" fill="#fff" fill-opacity=".38" class="ln thin"/><circle cx="13" cy="-60" r="11.5" fill="#fff" fill-opacity=".38" class="ln thin"/>${line('M-2 -61q2 -2.5 4 0', 'ln nf thin')}`
    : '';
  const glint = o.glasses
    ? `<g class="shine"><path d="M-20 -55l9 -11M-14 -53l7 -9M6 -55l9 -11M12 -53l7 -9" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${spark(22, -70, 15, '#FFF6CF')}${spark(-20, -71, 9, '#FFF6CF')}</g>`
    : `<g class="shine">${spark(24, -76, 12, '#FFF6CF')}</g>`;
  const gx = o.glasses ? 13 : 12;
  return cheek(-23) + cheek(23) +
    `<g class="f-normal">${eye(-gx)}${eye(gx)}${smile}</g>` +
    `<g class="f-happy">${line(`M${-gx - 5} -58q5 -7 10 0M${gx - 5} -58q5 -7 10 0`)}${P('M-5.5 -53.500q5.5 1.5 11 0q-1 7.5 -5.5 7.500q-4.5 0 -5.5 -7.500Z', '#E58C86', 'ln', 'style="stroke-width:2.2"')}</g>` +
    `<g class="f-worry">${eye(-gx)}${eye(gx)}${line(`M${-gx - 5} -70q5 -4 9 -2M${gx + 5} -70q-5 -4 -9 -2M-5 -49.500q2.5 -3 5 0q2.5 3 5 0`, 'ln nf', 'style="stroke-width:2.4"')}<g class="sweat">${drop(33, -76, 1.15)}</g></g>` +
    glasses + glint;
}
// 髪型：back＝頭の後ろ、front＝前髪、rear＝後ろ姿のときに頭をおおう髪
const CAP = 'M-39 -56C-45 -92 -20 -102 0 -102C20 -102 45 -92 39 -56Q34 -64 32 -75';
const REAR = 'M-39 -58C-43 -92 -20 -102 0 -102C20 -102 43 -92 39 -58C38 -44 28 -37 0 -37C-28 -37 -38 -44 -39 -58Z';
const HAIR = {
  short: { front: (c) => P(CAP + 'Q17 -72 7 -83Q-6 -72 -30 -76Q-34 -66 -39 -56Z', c) + line('M4 -101q-2 -11 8 -12') },
  part: { front: (c) => P(CAP + 'Q8 -76 -17 -90Q-22 -78 -32 -75Q-34 -66 -39 -56Z', c) + line('M-17 -90q-2 -6 2 -10', 'ln nf thin') },
  curl: { front: (c) => [[-33, -72, 11], [-27, -88, 13], [-10, -96, 13], [9, -97, 13], [26, -89, 13], [34, -73, 11]].map(([x, y, r]) => blob(x, y, r, r, c)).join('') + `<path d="M-32 -76Q-28 -98 0 -99Q28 -98 32 -76Q16 -84 0 -80Q-16 -84 -32 -76Z" fill="${c}"/>`, rear: (c) => [[-31, -48, 11], [31, -48, 11], [-14, -40, 11], [14, -40, 11]].map(([x, y, r]) => blob(x, y, r, r, c)).join('') },
  bob: { back: (c) => P('M-42 -62C-46 -96 -20 -103 0 -103C20 -103 46 -96 42 -62Q46 -40 38 -29Q20 -24 0 -26Q-20 -24 -38 -29Q-46 -40 -42 -62Z', c), front: (c) => P('M-41 -44C-47 -92 -20 -102 0 -102C20 -102 47 -92 41 -44Q34 -50 32 -74Q12 -80 0 -75Q-14 -80 -32 -74Q-34 -50 -41 -44Z', c), rear: (c) => P('M-42 -62C-46 -96 -20 -103 0 -103C20 -103 46 -96 42 -62Q46 -40 38 -29Q20 -24 0 -26Q-20 -24 -38 -29Q-46 -40 -42 -62Z', c) },
  tail: { back: (c) => P('M26 -88Q58 -92 55 -62Q54 -42 43 -36Q44 -56 30 -68Z', c), front: (c) => P(CAP + 'Q20 -86 -4 -84Q-22 -80 -32 -72Q-34 -64 -39 -56Z', c) + blob(33, -87, 6, 6, '#E9877E', 'ln thin'), rear: (c) => P('M-9 -84Q-19 -50 0 -26Q19 -50 9 -84Z', c) + blob(0, -84, 8, 6, '#E9877E', 'ln thin') },
  bun: { back: (c) => blob(0, -107, 15, 13, c), front: (c) => P(CAP + 'Q14 -80 0 -91Q-14 -80 -32 -75Q-34 -66 -39 -56Z', c), rear: (c) => blob(0, -100, 15, 13, c) }
};
function mascot(o = {}) {
  o = { skin: '#FBE0C8', hair: '#6B4E3D', style: 'short', top: '#8FB3C6', legs: '#6F7F92', dir: 'front', mood: 'normal', look: 0, ...o };
  const h = HAIR[o.style], w = o.wide || 1;
  const leg = (s) => P(`M${s * 5} -14L${s * 4} -3H${s * 20}L${s * 20} -14Z`, o.legs) + blob(s * 13, -2, 10, 5.5, '#7A5A47');
  const arm = (s) => `<g class="arm${s < 0 ? 'L' : 'R'}">${blob(s * 31, -17, 6, 6, o.skin)}${P(`M${s * 20} -36Q${s * 34} -34 ${s * 37} -21L${s * 26} -17Q${s * 25} -22 ${s * 20} -23Z`, o.top)}</g>`;
  const collar = o.suit
    ? P('M-11 -35L0 -13L11 -35Z', '#FFF', 'ln thin') + line('M-13 -36L-1 -12V-8M13 -36L1 -12', 'ln nf thin')
    : P('M-11 -36L-3 -26L0 -31L3 -26L11 -36Z', '#FFF', 'ln thin');
  const tie = o.tie ? P('M-4 -33h8l-2 5l4 10l-6 6l-6 -6l4 -10Z', o.tie, 'ln thin') : '';
  const badge = o.badge ? line('M-12 -36L0 -19L12 -36', 'ln nf', `style="stroke:${o.badge};stroke-width:3.5"`) + box(-7, -21, 14, 11, '#fff', 3, 'ln thin') : '';
  const bag = o.bag ? `<g class="frontv">${line('M-19 -36Q0 -22 20 -14')}${box(12, -21, 21, 17, '#C98F62', 5)}${line('M13 -15h19', 'ln nf thin')}</g><g class="backv">${line('M19 -36Q0 -22 -20 -12')}</g>` : '';
  const mug = o.mug ? `<g class="frontv">${box(-45, -31, 16, 17, '#FFF6E4', 4, 'ln thin')}${line('M-45 -27q-7 3 0 8', 'ln nf thin')}${line('M-40 -36q-3 -4 0 -7M-34 -36q3 -4 0 -7', 'ln nf', 'style="stroke-width:1.8;opacity:.6"')}</g>` : '';
  return `<g class="mas ${o.cls || ''}" data-mood="${o.mood}" data-dir="${o.dir}">
    <g class="feet"><g class="fL">${leg(-1)}</g><g class="fR">${leg(1)}</g></g>
    <g class="up">
      <g class="frontv">${h.back ? h.back(o.hair) : ''}</g>
      <g transform="scale(${w} 1)">${P('M-20 -38Q-27 -22 -24 -10Q0 -5 24 -10Q27 -22 20 -38Z', o.top)}</g>
      <g class="frontv">${collar}${tie}${badge}</g>${bag}
      <g transform="scale(${w} 1)">${arm(-1)}${arm(1)}</g>${mug}
      ${blob(-38, -57, 6, 8, o.skin)}${blob(38, -57, 6, 8, o.skin)}
      ${P('M-37 -59C-38 -84 -20 -95 0 -95C20 -95 38 -84 37 -59C36 -38 20 -31 0 -31C-20 -31 -36 -38 -37 -59Z', o.skin)}
      <g class="frontv">${h.front(o.hair)}<g class="face" transform="translate(${o.look} 0)">${face(o)}</g></g>
      <g class="backv">${P(REAR, o.hair)}${h.rear ? h.rear(o.hair) : ''}</g>
      ${o.extra || ''}
    </g></g>`;
}
const HERO = { hair: '#7A5642', style: 'short', top: '#F2A766', legs: '#7C8BA0', bag: true, look: 7 };
const BOSS = { skin: '#F5D3B5', hair: '#8D8984', style: 'part', top: '#56718A', legs: '#4C6177', suit: true, glasses: true, tie: '#C9625A', wide: 1.16 };
const SENIOR = { hair: '#57453C', style: 'curl', top: '#8CC0D6', legs: '#8A7462', mug: true, badge: '#C9625A' };
const JUNIOR = { hair: '#B98554', style: 'part', top: '#A9C79B', legs: '#7C8BA0', badge: '#EE9A5B' };
const MATE = { hair: '#8A5B45', style: 'bob', top: '#F0B2AA', legs: '#8A7462', badge: '#5F86A0' };
const SENPAI = { skin: '#F2CDAA', hair: '#4F403A', style: 'bun', top: '#F0CF7E', legs: '#6F7F92', badge: '#A9BF9C' };
const MATE2 = { hair: '#5E463B', style: 'tail', top: '#C9B8DC', legs: '#7C8BA0', badge: '#A9BF9C' };
const STAFF = [MATE2, MATE, SENPAI, JUNIOR, { ...SENIOR, mug: false, top: '#D8E2C6' }];

/* =========================================================
   3. オフィス家具（1マス＝100。原点は手前のまんなか）
   ========================================================= */
const desk = (w = 108, c = '#D9B48A') => box(-w / 2 + 5, -40, 9, 40, '#C49A6C', 3) + box(w / 2 - 14, -40, 9, 40, '#C49A6C', 3) + box(w / 2 - 42, -38, 32, 27, '#CFA678', 5) + line(`M${w / 2 - 31} -25h10`, 'ln nf thin') + box(-w / 2, -50, w, 13, c, 6);
const monitor = (x = 0) => box(x - 5, -62, 10, 13, '#C9CFD0', 3) + box(x - 26, -96, 52, 36, '#8FAFBD', 7) + box(x - 20, -90, 40, 24, '#DDEBF0', 4, 'ln thin');
const papers = (x, n = 3) => Array.from({ length: n }, (_, i) => box(x - 17, -57 - i * 7, 34, 8, i % 2 ? '#FFF' : '#F6EBD8', 2, 'ln thin')).join('');
const shadow = (w) => `<ellipse cx="0" cy="1" rx="${w}" ry="7" fill="#4A3B32" opacity=".13"/>`;
const pot = (c = '#DE9A78') => P('M-22 -34H22L16 0H-16Z', c) + box(-26, -41, 52, 11, c, 5);
const leaf = (x, y, a, l = 34, c = '#9DB98E') => `<g transform="translate(${x} ${y}) rotate(${a})">${P(`M0 0Q-13 ${-l * .55} 0 ${-l}Q13 ${-l * .55} 0 0Z`, c)}${line(`M0 -3V${-l * .6}`, 'ln nf', 'style="stroke-width:1.8;opacity:.5"')}</g>`;
const books = (y, cs, x0 = -36) => cs.map((c, i) => box(x0 + i * 14, y - 27, 12, 27, c, 3, 'ln thin')).join('');
const WALLS = {
  shelf: () => box(-48, -102, 96, 102, '#D9B48A', 7) + books(-66, ['#E9A9A0', '#A9BF9C', '#BCD6DE', '#F3D48E', '#E9A9A0']) + line('M-44 -65H44') + books(-32, ['#BCD6DE', '#F3D48E', '#A9BF9C', '#E9A9A0'], -22) + line('M-44 -31H44') + box(-34, -25, 68, 19, '#F3E3CB', 5, 'ln thin'),
  locker: () => [-48, 0].map((x) => box(x, -100, 48, 100, '#B9CCD3', 6) + line(`M${x + 14} -85h20M${x + 14} -77h20`, 'ln nf thin') + `<circle cx="${x + 38}" cy="-46" r="3" fill="${INK}"/>`).join(''),
  part: () => box(-49, -86, 98, 80, '#C9D9C2', 10) + box(-36, -72, 30, 24, '#FFFBF2', 3, 'ln thin') + heart(-21, -60, .7) + box(4, -66, 26, 32, '#F7E3A8', 3, 'ln thin') + box(-42, -8, 12, 8, '#C49A6C', 3) + box(30, -8, 12, 8, '#C49A6C', 3),
  desk: () => desk(100) + monitor(-16) + papers(32, 2),
  busy: () => G(14, -22, mascot({ ...pick(STAFF), dir: 'back' }), '', .72) + desk(100) + monitor(-20),
  green: () => [-30, 0, 30].map((x, i) => leaf(x - 5, -30, -20 + i * 6, 46, '#9DB98E') + leaf(x + 5, -30, 14 + i * 6, 50, '#B4CBA4')).join('') + box(-48, -36, 96, 36, '#E3C39C', 9),
  boxes: () => box(-46, -44, 50, 44, '#D9B48A', 5) + line('M-21 -43v14', 'ln nf thin') + box(4, -60, 44, 60, '#E3C39C', 5) + line('M26 -59v16', 'ln nf thin') + box(-40, -80, 40, 36, '#EBD0AC', 5) + line('M-20 -79v12', 'ln nf thin')
};

/* =========================================================
   4. お手伝い（全9種）
   .before / .after を切り替える。to があるものは相手に届ける
   ========================================================= */
const bf = (s, c = '') => `<g class="before ${c}">${s}</g>`;
const af = (s, c = '') => `<g class="after ${c}">${s}</g>`;
const cup = (x, y, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${box(-11, -22, 22, 22, c, 5, 'ln thin')}${line('M11 -17q10 4 0 12', 'ln nf thin')}</g>`;
const umb = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})">${P('M0 0L-10 -48Q0 -55 10 -48Z', c)}${line('M0 -51V-66Q0 -77 10 -75Q15 -72 12 -66')}</g>`;
const wallet = (x, y, s = 1) => G(x, y, box(-19, -26, 38, 26, '#E9877E', 6) + line('M-19 -16h38', 'ln nf thin') + `<circle cx="0" cy="-14" r="4" fill="#F6C95C" class="ln" style="stroke-width:2"/>`, '', s);
const donut = (x, y, s = 1) => G(x, y, blob(0, 0, 15, 13, '#D9A56C') + P('M-14 -2Q-12 -14 0 -13Q13 -13 14 -2Q8 4 3 0Q-3 6 -7 0Q-12 4 -14 -2Z', '#F0A9B4', 'ln thin') + blob(0, -2, 4, 3.4, '#FFFBF2', 'ln thin'), '', s);
const carton = (x, y, s = 1) => G(x, y, box(-28, -46, 56, 46, '#E3C39C', 5) + line('M0 -45v15', 'ln nf thin') + box(-20, -21, 18, 12, '#FFF', 3, 'ln thin'), '', s);
const mate = (who, x, mood, s = .78) => `<g class="who" transform="translate(${x} -25) scale(${s})">${mascot({ ...who, mood })}</g>`;
const plantFace = (sad) => `<g transform="translate(0 -18)"><ellipse cx="-9" cy="0" rx="2.8" ry="3.4" fill="#33271F"/><ellipse cx="9" cy="0" rx="2.8" ry="3.4" fill="#33271F"/>${line(sad ? 'M-4 8q4 -5 8 0' : 'M-5 5q5 6 10 0', 'ln nf', 'style="stroke-width:2.4"')}</g>`;
const MISSIONS = {
  cup: {
    pt: 15, sec: .35, say: 'スッキリ!', icon: () => cup(-2, 12, '#F3D48E'),
    art: () => box(-48, -50, 96, 50, '#DDEBF0', 7) + box(-38, -40, 34, 30, '#F2F6F5', 5, 'ln thin') + box(4, -40, 34, 30, '#F2F6F5', 5, 'ln thin') + box(-50, -58, 100, 13, '#C9CFD0', 6) +
      bf(cup(-24, -57, '#F3D48E') + cup(-20, -78, '#BCD6DE', -8) + cup(-26, -98, '#E9A9A0', 10) + cup(20, -67, '#C3D3B4', 90) + line('M36 -84q5 -5 0 -10', 'ln nf thin')) +
      af(cup(-30, -57, '#F3D48E') + cup(-2, -57, '#BCD6DE') + cup(26, -57, '#E9A9A0') + spark(-32, -94, 11) + spark(34, -92, 9)),
    diary: ['ぐらぐらのコップの塔を片付けたら、流しまで気持ちよさそうに光った。', '置きっぱなしのコップを洗い場へ。明日の朝のコーヒーが、きっとおいしい。']
  },
  plant: {
    pt: 10, sec: .35, say: 'シャキーン♪', fx: 'note', icon: () => drop(0, 1, 1.9),
    art: () => bf(leaf(-10, -38, -118, 44, '#C9BE86') + leaf(10, -38, 118, 44, '#C9BE86') + leaf(0, -38, -58, 44, '#D6CC9A')) +
      af(leaf(-6, -38, -46, 52) + leaf(6, -38, 46, 52) + leaf(-2, -38, -14, 62, '#B4CBA4') + leaf(4, -38, 18, 60, '#B4CBA4') + blob(0, -92, 9, 9, '#F0A9B4', 'ln thin'), 'perk') + G(0, 0, pot(), '', 1.25) + bf(plantFace(true)) + af(plantFace(false)),
    diary: ['しょんぼりしていた鉢植えに、水をひと吹き。シャキーンとして、こっちまで背すじが伸びた。', '植物に水をあげたら、うれしそうに花を咲かせてくれた。']
  },
  board: {
    pt: 15, sec: .45, say: 'まっさら!', icon: () => box(-13, -8, 26, 15, '#8FAFBD', 4, 'ln thin') + line('M-13 1h26', 'ln nf thin'),
    art: () => line('M-34 -24L-42 0M34 -24L42 0') + box(-49, -96, 98, 72, '#FFF', 7) +
      bf(line('M-37 -80q9 -9 16 0t16 0M-37 -64h40M-37 -49h28', 'ln nf', 'style="stroke:#5F86A0"') + line('M12 -42l9 -20l8 10l9 -24', 'ln nf', 'style="stroke:#C9625A"')) +
      af([0, 1, 2, 3, 4, 5, 6, 7].map((i) => line(`M${f1(Math.cos(i * .785) * 15)} ${f1(-60 + Math.sin(i * .785) * 15)}a7 7 0 1 1 ${f1(Math.cos((i + 1) * .785) * 15 - Math.cos(i * .785) * 15)} ${f1(Math.sin((i + 1) * .785) * 15 - Math.sin(i * .785) * 15)}`, 'ln nf', 'style="stroke:#D9695F"')).join('') + line('M0 -60a3 3 0 1 1 4 3a7 7 0 1 1 3 -9', 'ln nf', 'style="stroke:#D9695F"') + spark(-32, -80, 10) + spark(34, -42, 9)) + box(-20, -26, 40, 7, '#C9CFD0', 3, 'ln thin'),
    diary: ['会議のあとのボードをきれいに消して、はしっこに花まるを描いた。気づいてくれるかな。', '会議室のボードをまっさらに。明日いちばんに使う人が、気持ちよく始められますように。']
  },
  tidy: {
    pt: 15, sec: .4, say: '地味にうれしい', stamp: true, icon: () => G(-2, 26, umb(0, 0, 14, '#E9877E'), '', .58),
    art: () => bf(umb(-42, -8, 62, '#E9877E') + umb(40, -2, -72, '#7FB0C4') + umb(6, -10, 24, '#A9BF9C')) + af(umb(-19, -12, -5, '#E9877E') + umb(1, -12, 0, '#A9BF9C') + umb(21, -12, 5, '#7FB0C4') + spark(-40, -76, 10)) +
      box(-34, -40, 68, 40, '#C98F62', 8) + line('M-28 -26h56M-28 -14h56', 'ln nf thin'),
    diary: ['倒れていた傘を、傘立てにそっと並べた。だれも気づかないかもしれないけれど、それがいい。']
  },
  lost: {
    pt: 25, sec: .3, say: '見つけてくれたんだ!', carry: 'wallet', icon: () => wallet(0, 11, .85), pick: '落とし主はどこ？',
    art: () => box(-34, -14, 9, 14, '#C49A6C', 3) + box(25, -14, 9, 14, '#C49A6C', 3) + blob(0, -24, 44, 14, '#A9BF9C') + bf(wallet(0, -28, 1.15) + `<g class="blink">${spark(32, -62, 11)}</g>`),
    to: () => mate(MATE, 0, 'worry') + desk(100) + bf(G(42, -98, T(0, 8, '？', 28))) + af(wallet(28, -50, .9)),
    diary: ['落ちていたお財布を持ち主へ。「見つけてくれたんだ!」と、ぱあっと笑顔に。走ってよかった。', '落とし物の持ち主をさがして届けた。ほっとした顔が、今日いちばんのごほうび。']
  },
  snack: {
    pt: 20, sec: .35, say: 'おいし〜い!', fx: 'heart', icon: () => donut(0, 1, 1.05),
    art: () => mate(MATE2, 0, 'worry') + desk(100) + bf(T(34, -106, 'ぐ〜', 22, 'class="outl"')) + af(donut(-28, -62, 1) + donut(28, -62, 1) + heart(40, -98, 1)),
    diary: ['おなかを鳴らしていた同僚に、ドーナツをおすそわけ。甘いものがあると、声が半音くらい高くなる。', '差し入れを手渡したら、「おいし〜い!」と、とけそうな笑顔。']
  },
  junior: {
    pt: 30, sec: 1.1, say: '助かりました!', fx: 'heart', icon: () => box(-10, -13, 20, 26, '#FFF', 3, 'ln thin') + line('M-5 -5h10M-5 1h10M-5 7h6', 'ln nf', 'style="stroke-width:2"'),
    art: () => mate({ ...JUNIOR, cls: 'shakeme' }, 0, 'worry', .7) + desk(100) +
      bf([[-32, 0, -9], [-27, -9, 8], [-34, -18, -6], [-28, -27, 12], [-32, -37, -10], [33, 0, 7], [29, -9, -10], [34, -18, 9]].map(([x, y, r]) => `<g transform="translate(${x} ${y - 52}) rotate(${r})">${box(-16, -5, 32, 9, '#FFF', 2, 'ln thin')}</g>`).join('')) + af(papers(34, 3) + spark(-38, -74, 11)),
    diary: ['書類の山に埋もれていた後輩を救出。「助かりました!」と跳ねる姿に、入社したころの自分を思い出した。', '後輩の書類の山が、ふたりならあっという間。頼ってもらえるのって、うれしい。']
  },
  parcel: {
    pt: 20, sec: .6, say: 'ナイス運搬!', stamp: true, carry: 'box', icon: () => carton(0, 13, .52), pick: 'よいしょ… どこへ届ける？',
    art: () => line('M42 -10V-84h-10') + box(-42, -16, 88, 10, '#8FAFBD', 4) + `<circle cx="-28" cy="-3" r="7" fill="#C9CFD0" class="ln"/><circle cx="30" cy="-3" r="7" fill="#C9CFD0" class="ln"/>` + bf(carton(-4, -16, 1.25)),
    to: () => mate(SENPAI, 0, 'normal') + desk(100) + bf(T(0, -113, '荷物まだ〜？', 19, 'class="outl"')) + af(carton(30, -50, .7)),
    diary: ['重たい荷物を、待っている人のところまで運んだ。「ナイス運搬!」のひと言で元気回復。', '宅配便をよいしょと運んだ。腕はぷるぷる、足取りは軽い。']
  },
  copier: {
    pt: 25, sec: .9, say: 'たすかった〜!', icon: () => T(0, 10, '!', 28, 'style="fill:#D8463D"'),
    art: () => box(-44, -72, 88, 72, '#EDEAE2', 9) + box(-48, -86, 96, 18, '#B9CCD3', 7) + line('M-32 -32h64M-32 -16h64M-7 -24h14', 'ln nf thin') + box(-36, -62, 44, 18, '#8C8378', 4, 'ln thin') +
      bf(P('M-34 -50l5 -34l9 13l7 -26l9 21l9 -15l3 41Z', '#FFF') + `<circle class="ln thin blink" cx="27" cy="-54" r="9" fill="#E5554B"/>` + line('M-26 -106q-7 -6 0 -12M4 -106q-7 -6 0 -12', 'ln nf thin')) + af(box(-31, -58, 34, 22, '#FFF', 2, 'ln thin') + '<circle class="ln thin" cx="27" cy="-54" r="9" fill="#7DBE76"/>' + spark(40, -100, 11)),
    diary: ['コピー機の紙詰まりを救出。赤いランプが緑に変わった瞬間、小さくガッツポーズ。', 'くしゃくしゃの紙を引っぱり出したら、コピー機がうれしそうに動きだした。']
  }
};

/* =========================================================
   5. ステージ設定（時間は秒、距離はマス）
   goal：この分数までに打刻すると「定時退社」あつかい
   ========================================================= */
const STAGES = [
  { day: '月曜', title: '部長だけの日', size: 9, n: [2, 3], goal: 11, par: 22, open: .36,
    boss: { speed: 1.35, turn: .65, range: 5, spot: .5, peek: .35 } },
  { day: '水曜', title: '話が長い先輩も', size: 11, n: [3, 4], goal: 16, par: 28, open: .24,
    boss: { speed: 1.5, turn: .55, range: 5.6, spot: .42, peek: .45 }, senior: { speed: 1.25, turn: .6, range: 4.6, spot: .46, peek: .4 } },
  { day: '金曜', title: '電話も鳴る', size: 13, n: [4, 4], goal: 20, par: 32, open: .2, phone: [9, 14], shuffle: true,
    boss: { speed: 1.75, turn: .48, range: 6.2, spot: .36, peek: .5 }, senior: { speed: 1.45, turn: .52, range: 5.2, spot: .4, peek: .45 } }
];
const START_MIN = 17 * 60 + 30, MIN_PER_SEC = 1 / 3, GOOD_PT = 20;
// 罰：見つかるたびに残業書類が1枚。3枚で残業確定（徳が GOOD_PT 以上なら部長が見送ってくれる）
const MAX_DOC = 3, DOC_PT = 10, DOC_MIN = 4, DOC_SLOW = .1;
// ごほうび：近くを死角でやりすごす、または気づかれかけて逃げ切ると得点
const THRILL_PT = 5, THRILL_MAX = 8, EARLY_PT = 3;
const SPEED = 2.15, FOV = .56, TILE = 100, WALL = 172;
const hhmm = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/* =========================================================
   6. 保存（日記コレクション・進みぐあい）
   ========================================================= */
const SAVE_KEY = 'teijiDash.v1';
const save = { diaries: {}, best: {}, cleared: 0, told3: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* 壊れていたら最初から */ }
if (!save.diaries || typeof save.diaries !== 'object') save.diaries = {};
// 迷路になる前の点数は比べられないので、新しい記録にする
if (!save.maze) { save.maze = 1; save.best = {}; }
if (!save.best || typeof save.best !== 'object') save.best = {};
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 保存できなくても遊べる */ } };

/* =========================================================
   7. フロア（迷路）
   偶数マス＝通路の交差点、奇数どうし＝柱がわりの家具。
   全部つながった迷路を作ってから、壁を抜いて回り道を増やす
   ========================================================= */
function genFloor(st) {
  const land = innerWidth > innerHeight, W = land ? st.size : 7, H = land ? 7 : st.size;
  const solid = Array.from({ length: H }, () => Array(W).fill(true));
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const stack = [[0, 0]]; solid[0][0] = false;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nx = shuffle(DIRS).find(([a, b]) => inside(x + a * 2, y + b * 2) && solid[y + b * 2][x + a * 2]);
    if (!nx) { stack.pop(); continue; }
    solid[y + nx[1]][x + nx[0]] = false; solid[y + nx[1] * 2][x + nx[0] * 2] = false;
    stack.push([x + nx[0] * 2, y + nx[1] * 2]);
  }
  const f = { W, H, solid, inside };
  f.free = (x, y) => inside(x, y) && !solid[y][x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2 && solid[y][x] && Math.random() < st.open) solid[y][x] = false;
  // 行き止まりは逃げ場がなくなるので、2か所だけ残して抜く
  let dead = 0;
  for (const [x, y] of shuffle(nodesOf(f))) {
    const exits = DIRS.filter(([a, b]) => f.free(x + a, y + b));
    if (exits.length > 1 || ++dead <= 2) continue;
    const c = pick(DIRS.filter(([a, b]) => inside(x + a, y + b) && solid[y + b][x + a]));
    solid[y + c[1]][x + c[0]] = false;
  }
  const left = Math.random() < .5;
  f.start = [left ? 0 : W - 1, H - 1]; f.exit = [left ? W - 1 : 0, 0];
  return f;
}
const nodesOf = (f) => { const a = []; for (let y = 0; y < f.H; y += 2) for (let x = 0; x < f.W; x += 2) a.push([x, y]); return a; };
function distMap(f, [sx, sy]) {
  const d = Array.from({ length: f.H }, () => Array(f.W).fill(-1)), q = [[sx, sy]]; d[sy][sx] = 0;
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [a, b] of DIRS) if (f.free(x + a, y + b) && d[y + b][x + a] < 0) { d[y + b][x + a] = d[y][x] + 1; q.push([x + a, y + b]); } }
  return d;
}
function pathTo(f, from, to) {
  const d = distMap(f, to), p = []; let [x, y] = from;
  if (d[y][x] < 0) return p;
  while (d[y][x] > 0) { const n = DIRS.find(([a, b]) => f.free(x + a, y + b) && d[y + b][x + a] === d[y][x] - 1); x += n[0]; y += n[1]; p.push([x, y]); }
  return p;
}
const cellOf = (o) => [Math.round(o.x), Math.round(o.y)];
const sees = (f, x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / .07); for (let i = 1; i < n; i++) if (!f.free(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n))) return false; return true; };
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function placeItems(f, st) {
  const ds = distMap(f, f.start), far = ([a, b], [c, d]) => Math.abs(a - c) + Math.abs(b - d);
  const spots = shuffle(f.solid.flatMap((row, y) => row.map((s, x) => [x, y, s])).filter(([x, y, s]) => s && DIRS.some(([a, b]) => f.free(x + a, y + b)) && far([x, y], f.start) > 2 && far([x, y], f.exit) > 1).map(([x, y]) => [x, y]));
  for (;;) {
    // 合計点が低すぎると「見送り」に届かないので引き直す
    const n = st.n[0] + Math.floor(Math.random() * (st.n[1] - st.n[0] + 1));
    const ids = shuffle(Object.keys(MISSIONS)).slice(0, n);
    if (ids.reduce((s, k) => s + MISSIONS[k].pt, 0) < 40 || ids.filter((k) => MISSIONS[k].to).length > 1 + (st.size > 11)) continue;
    const used = [];
    const take = (min, from) => { const s = spots.find((p) => used.every((u) => far(u, p) >= min) && (!from || far(from, p) >= 4)); if (s) used.push(s); return s; };
    const items = ids.map((id) => { const m = MISSIONS[id], at = take(3), to = m.to && at ? take(2, at) : null; return { id, m, at, to, done: false, prog: 0, held: false }; });
    if (items.every((it) => it.at && (!it.m.to || it.to))) return items;
  }
}
function makeWatcher(f, kind, cfg, zone, items) {
  const ds = distMap(f, f.start);
  const ns = shuffle(nodesOf(f).filter(([x, y]) => ds[y][x] > 4 && zone(x, y)));
  // お手伝いの場所と出口のそばを優先して見まわる（ただ避けて通れないように）
  const hot = [f.exit, ...items.flatMap((it) => (it.to ? [it.at, it.to] : [it.at]))];
  const heat = ([x, y]) => (hot.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= 2) ? 0 : 1);
  ns.sort((a, b) => heat(a) - heat(b));
  const route = [];
  for (const n of ns) if (route.length < 4 && route.every((r) => Math.abs(r[0] - n[0]) + Math.abs(r[1] - n[1]) >= 3)) route.push(n);
  while (route.length < 2) route.push(ns.find((n) => !route.includes(n)) || f.exit);
  return { kind, cfg, route, ri: 0, x: route[0][0], y: route[0][1], path: [], s: 'walk', t: 0, ang: Math.PI / 2, va: Math.PI / 2, next: 0, meter: 0, peak: 0, nearT: 0, calm: 0, step: 0, shown: '' };
}

/* =========================================================
   8. ゲーム本体
   ========================================================= */
const scene = $('scene');
let g = null;            // 進行中のゲーム
let view = { s: 1, ox: 0, oy: 0 };
const input = { dirs: [], act: false, pointer: null, px: 0, py: 0 };
const holding = () => input.pointer !== null || input.dirs.length > 0 || input.act;
const letGo = () => { input.dirs = []; input.act = false; input.pointer = null; };

function resize() {
  if (!g) return;
  const { W, H } = g.f, land = innerWidth > innerHeight;
  const top = 66, bottom = land ? 8 : 66, w = W * TILE + 36, h = H * TILE + WALL + 24;
  const s = Math.min(innerWidth / w, (innerHeight - top - bottom) / h);
  view = { s, ox: (innerWidth - W * TILE * s) / 2, oy: top + Math.max(0, (innerHeight - top - bottom - h * s) / 2) + WALL * s };
  scene.setAttribute('viewBox', `${f1(-view.ox / s)} ${f1(-view.oy / s)} ${f1(innerWidth / s)} ${f1(innerHeight / s)}`);
}

function startStage(i) {
  Sound.unlock();
  const st = STAGES[i];
  seed = 1 + Math.floor(Math.random() * 99999);
  const f = genFloor(st), items = placeItems(f, st);
  const two = !!st.senior, long = f.W > f.H;
  // 二人の日は、持ち場を分ける（部長は出口側、先輩は手前側）
  const near = ([x, y]) => long ? Math.abs(x - f.exit[0]) / (f.W - 1) : y / (f.H - 1);
  g = {
    i, st, f, items, x: f.start[0], y: f.start[1], look: [0, -1], t: 0, extra: 0, walk: 0, moving: false, stopT: 9, stepT: 0,
    pts: 0, helped: [], carry: null, near: null, helping: null, mode: 'play', talked: 0, close: 0, docs: 0, caught: null, freeze: 0, started: false,
    phoneT: st.phone ? rnd(6, 9) : Infinity, phone: null, happyT: 0
  };
  g.boss = makeWatcher(f, 'boss', st.boss, (x, y) => !two || near([x, y]) < .6, items);
  g.senior = two ? makeWatcher(f, 'senior', st.senior, (x, y) => near([x, y]) >= .4, items) : null;
  buildScene();
  document.body.dataset.screen = 'play';
  document.body.classList.remove('late');
  document.activeElement && document.activeElement.blur();
  letGo();
  $('hint').textContent = '';
  $('hudDay').textContent = st.day;
  $('hudGoal').textContent = `定時 ${hhmm(START_MIN + st.goal)}まで`;
  drawCard();
  Sound.chime();
  resize();
  last = performance.now();
  render();
}

const at = (x, y, inner, ex = '', s = 1) => G(f1((x + .5) * TILE), f1((y + 1) * TILE - 7), inner, ex, s);
function buildScene() {
  const { f, items } = g, R = f.W * TILE, B = f.H * TILE, FAR = 3000;
  // 奥の壁：窓の外が、定時に近づくほど夕焼けになる
  const ex = (f.exit[0] + .5) * TILE, tcx = ex + (f.exit[0] ? -98 : 98);
  let wins = '';
  for (let x = -FAR + 45; x < FAR; x += 230) {
    if (x + 190 > Math.min(ex, tcx) - 72 && x < Math.max(ex, tcx) + 72) continue;
    wins += P(boxD(x, -148, 180, 92, 14), 'url(#skyG)', 'ln', 'style="stroke:#A9825E;stroke-width:9"') + `<rect x="${x + 22}" y="-92" width="34" height="32" rx="4" fill="#8D93A8" opacity=".5"/><rect x="${x + 104}" y="-106" width="44" height="46" rx="4" fill="#8D93A8" opacity=".5"/>` + line(`M${x + 90} -146V-58`, 'ln nf', 'style="stroke:#A9825E;stroke-width:5"') + box(x - 8, -58, 196, 11, '#D9B48A', 5);
  }
  const exitArt = G(ex, -2, box(-56, -146, 112, 146, '#C9CFD0', 9) + box(-44, -118, 88, 118, '#EEF0EC', 5) + line('M0 -117V0') + box(-30, -143, 60, 20, '#4A3B32', 6) + `<text x="0" y="-128" font-size="15" text-anchor="middle" style="fill:#FFE58F">出口</text>`) +
    G(tcx, -22, box(-30, -86, 60, 74, '#5F86A0', 9) + `<circle cx="0" cy="-60" r="16" fill="#FFFBF2" class="ln"/>` + line('M0 -60V-70M0 -60l7 4', 'ln nf thin') + box(-19, -34, 38, 10, '#33271F', 4, 'ln thin') + T(0, -96, 'タイムカード', 14));

  // 家具：1マスずつ。足もとの敷物で「通れない場所」を見せる
  const special = new Map();
  items.forEach((it) => { special.set(it.at.join(), [it, 'at']); if (it.to) special.set(it.to.join(), [it, 'to']); });
  let mats = '', rows = Array.from({ length: f.H }, () => ''); const kinds = Object.keys(WALLS); let prev = '';
  const free = (x, y) => f.free(x, y);
  for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) {
    if (free(x, y)) continue;
    mats += `<rect x="${x * TILE + 1}" y="${y * TILE + 1}" width="98" height="98" rx="16" fill="#D8BF98"/>`;
    if (!free(x + 1, y) && x + 1 < f.W) mats += `<rect x="${x * TILE + 60}" y="${y * TILE + 1}" width="80" height="98" fill="#D8BF98"/>`;
    if (!free(x, y + 1) && y + 1 < f.H) mats += `<rect x="${x * TILE + 1}" y="${y * TILE + 60}" width="98" height="80" fill="#D8BF98"/>`;
    const sp = special.get(x + ',' + y);
    if (sp) rows[y] += at(x, y, `<g class="mis" id="${sp[1]}${items.indexOf(sp[0])}">${sp[1] === 'at' ? sp[0].m.art() : sp[0].m.to()}</g>`, '', .9);
    else { const k = pick(kinds.filter((q) => q !== prev)); prev = k; rows[y] += at(x, y, WALLS[k](), '', .9); }
  }
  let tiles = '';
  for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) if ((x + y) % 2 && free(x, y)) tiles += `<rect x="${x * TILE}" y="${y * TILE}" width="100" height="100" fill="#EBD8B8" opacity=".55"/>`;

  const who = (id, o, sh) => `<g id="${id}G" class="actor">${shadow(sh)}<g class="body">${mascot(o)}</g><g class="mark"></g></g>`;
  scene.innerHTML = `
    <defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop id="sk1" offset="0"/><stop id="sk2" offset="1"/></linearGradient></defs>
    <rect x="${-FAR}" y="-3000" width="${FAR * 2}" height="3000" fill="#FBF3E4"/><rect x="${-FAR}" y="-44" width="${FAR * 2}" height="44" fill="#EBDCC4"/><path d="M${-FAR} -44H${FAR}" class="ln thin"/>
    ${wins}
    <rect x="${-FAR}" y="0" width="${FAR * 2}" height="5000" fill="#C7D8DB"/>
    <rect x="-12" y="-1" width="${R + 24}" height="${B + 13}" rx="18" fill="#F3E3C8" class="ln"/>${tiles}${mats}
    ${exitArt}<rect x="${ex - 40}" y="5" width="80" height="40" rx="10" fill="#A9BF9C" class="ln thin"/>${T(ex, 32, '▲', 20, 'style="fill:#FFFBF2"')}
    <path id="ghostB" class="ghost" display="none"/><path id="ghostS" class="ghost" display="none"/>
    <path id="coneB" fill="#FFC94D"/><path id="coneS" fill="#6FB6D6"/>
    <g id="goalG" display="none"><circle r="26" fill="none" class="goalring"/></g>
    ${rows.map((r, y) => `<g id="row${y}">${r}</g>`).join('')}
    ${who('boss', { ...BOSS, dir: 'back' }, 42)}${g.senior ? who('senior', { ...SENIOR, dir: 'back' }, 34) : ''}
    <g id="heroG" class="actor">${shadow(32)}<g class="body">${mascot(HERO)}<g id="paper" display="none">${box(6, -44, 30, 22, '#FFF', 3)}${line('M12 -37h18M12 -30h12', 'ln nf', 'style="stroke-width:2;opacity:.6"')}</g><g id="docs"></g><g id="load"></g></g></g>
    <g id="phoneG"></g><g id="bubs"></g><g id="fxs"></g>
    <rect id="dusk" x="${-FAR}" y="-3000" width="${FAR * 2}" height="8000" fill="#EE8A4A" opacity="0" style="mix-blend-mode:multiply" pointer-events="none"/>`;

  $('bubs').innerHTML = items.map((it, k) => `<g id="b${k}"><g class="bub">${blob(0, 0, 27, 25, '#FFFBF2')}${P('M-7 23L0 35L8 23Z', '#FFFBF2')}<rect x="-10" y="14" width="20" height="9" fill="#FFFBF2"/><g class="ic">${it.m.icon()}</g></g><circle class="gauge" r="32" pathLength="100"/></g>`).join('');
  items.forEach((it, k) => { it.el = $('at' + k); it.toEl = it.to ? $('to' + k) : null; it.bub = $('b' + k); it.ring = it.bub.querySelector('.gauge'); placeBubble(it); });
  const hero = $('heroG');
  g.el = { sk1: $('sk1'), sk2: $('sk2'), dusk: $('dusk'), hero, heroB: hero.querySelector('.body'), heroM: hero.querySelector('.mas'), face: hero.querySelector('.face'), fL: hero.querySelector('.fL'), fR: hero.querySelector('.fR'), paper: $('paper'), load: $('load'), goal: $('goalG') };
  for (const w of watchers()) {
    const r = $(w.kind + 'G');
    Object.assign(w, { el: r, body: r.querySelector('.body'), mas: r.querySelector('.mas'), face: r.querySelector('.face'), mark: r.querySelector('.mark'), fL: r.querySelector('.fL'), fR: r.querySelector('.fR'), cone: $(w.kind === 'boss' ? 'coneB' : 'coneS'), ghost: $(w.kind === 'boss' ? 'ghostB' : 'ghostS') });
  }
  scene.querySelectorAll('.shakeme').forEach((e) => e.classList.add('shake'));
}
const spotOf = (it) => (it.held ? it.to : it.at);
function placeBubble(it) { const [x, y] = spotOf(it); it.bub.setAttribute('transform', `translate(${(x + .5) * TILE} ${y * TILE - 24})`); }

/* ---------- 演出 ---------- */
const X = (x) => (x + .5) * TILE, Y = (y) => (y + .5) * TILE + 30;
function fx(x, y, inner, long) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  // 端のマスでも文字が画面からはみ出さないように寄せる
  const R = g.f.W * TILE;
  e.setAttribute('transform', `translate(${f1(clamp(x, Math.min(150, R / 2), Math.max(R - 150, R / 2)))} ${f1(Math.max(y, -70))})`);
  e.innerHTML = `<g class="fx${long ? ' long' : ''}">${inner}</g>`;
  $('fxs').appendChild(e);
  setTimeout(() => e.remove(), long ? 2150 : 1550);
}
function bits(x, y, kind, n = 9) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  e.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`);
  const art = { note: () => note(0, 0, pick(['#5F86A0', '#A9BF9C', '#E9A9A0'])), heart: () => heart(0, 0, rnd(1, 1.5)), mix: () => pick([spark(0, 0, rnd(9, 15)), heart(0, 0, 1.1), note(0, 0)]) };
  e.innerHTML = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, r = rnd(60, 105);
    return `<g class="bit" style="--dx:${f1(Math.cos(a) * r)}px;--dy:${f1(Math.sin(a) * r * .8 - 25)}px">${i % 2 ? spark(0, 0, rnd(9, 15)) : art[kind]()}</g>`;
  }).join('');
  $('fxs').appendChild(e);
  setTimeout(() => e.remove(), 1100);
}
const label = (s, size = 30, c = '') => T(0, 0, s, size, c ? `style="fill:${c}"` : '');
const stampLabel = (s) => { const w = s.length * 28 + 34; return `<g transform="rotate(-7)">${box(-w / 2, -29, w, 46, '#FFFBF2', 11, 'ln', 'style="stroke:#C9625A"')}<text y="4" font-size="27" text-anchor="middle" style="fill:#C9625A;stroke:none">${s}</text></g>`; };
const docStack = (n) => Array.from({ length: n }, (_, i) => box(-24 + (i % 2 ? 4 : -2), -108 - i * 10, 46, 10, i % 2 ? '#F6EBD8' : '#FFF', 3)).join('');
const score = () => g.pts + g.close * THRILL_PT;
function drawCard(fresh = -1, hit = false) {
  const good = g.pts >= GOOD_PT;
  $('stampCard').innerHTML = `<span class="hearts">${g.items.map((_, k) => `<svg viewBox="-16 -14 32 28" class="${k < g.helped.length ? 'got' : ''}${k === fresh ? ' new' : ''}" aria-hidden="true"><path class="h" d="M0 11C-17 0 -13 -13 -5.5 -12Q-1 -11 0 -6Q1 -11 5.5 -12C13 -13 17 0 0 11Z"/></svg>`).join('')}</span><b>${score()}点</b>` +
    `<span class="mood${hit ? ' hit' : ''}">残業書類<i class="sheets">${Array.from({ length: MAX_DOC }, (_, i) => `<i class="${i < g.docs ? 'on' : ''}"></i>`).join('')}</i></span>` +
    `<span class="mood${good ? ' good' : ''}">部長 ${good ? '♪' : '…'}</span>`;
}
function hint(s, sec = 0) { $('hint').textContent = s; if (g) g.hintT = sec || Infinity; }

/* ---------- お手伝い ---------- */
function award(it, [tx, ty]) {
  const was = g.pts, x = X(tx), y = ty * TILE;
  g.pts += it.m.pt; g.helped.push(it.id); it.told = true; g.happyT = 1;
  Sound.help();
  bits(x, y + 40, it.m.fx || 'mix', 11);
  fx(x, y - 22, it.m.stamp ? stampLabel(it.m.say) : label(it.m.say, 31), true);
  fx(x, y - 66, label(`+${it.m.pt}pt!`, 38, '#D8642F'), true);
  drawCard(g.helped.length - 1);
  if (was < GOOD_PT && g.pts >= GOOD_PT) setTimeout(() => { if (g && g.mode === 'play') hint('徳がたまった！ 部長が味方に♪', 2); }, 900);
}
function finishItem(it) {
  const spot = spotOf(it);
  Sound.pop();
  if (it.m.to && !it.held) {           // 拾った：次は相手のところへ
    it.held = true; it.prog = 0; g.carry = it;
    it.el.classList.add('done');
    placeBubble(it); it.bub.querySelector('.ic').innerHTML = heart(0, 3, 1.5);
    g.el.load.innerHTML = it.m.carry === 'box' ? carton(24, -10, .85) : wallet(24, -16, .9);
    fx(X(spot[0]), spot[1] * TILE - 20, label(it.m.pick, 27), true);
  } else {
    it.done = true; g.carry = g.carry === it ? null : g.carry;
    if (!g.carry) g.el.load.innerHTML = '';
    (it.toEl || it.el).classList.add('done');
    it.bub.setAttribute('display', 'none');
    award(it, spot);
  }
  const who = (it.done ? it.toEl || it.el : it.el).querySelector('.who .mas');
  if (who) { who.dataset.mood = 'happy'; who.classList.remove('shake'); who.querySelector('.up').classList.add('hop'); }
  // 同じ場所を押したままでも、次の行動が勝手に始まらないように
  g.lock = true;
}
const usable = (it) => !it.done && (!g.carry || g.carry === it);
const beside = (it) => { const [a, b] = spotOf(it), [x, y] = cellOf(g); return Math.abs(a - x) + Math.abs(b - y) === 1 && Math.hypot(g.x - x, g.y - y) < .3; };

/* ---------- 移動 ---------- */
// 角を斜めに抜けないよう、いまのマスの中心をとおって次のマスへ進む
function moveVia(o, next, dist) {
  const [cx, cy] = cellOf(o);
  const straight = next && (Math.abs(o.x - cx) < 1e-3 ? next[0] === cx : false) || next && (Math.abs(o.y - cy) < 1e-3 ? next[1] === cy : false);
  const [tx, ty] = next && straight ? next : [cx, cy];
  const d = Math.hypot(tx - o.x, ty - o.y);
  if (d < 1e-3) { o.x = tx; o.y = ty; return next && !straight ? moveVia(o, next, dist) : 0; }
  const m = Math.min(d, dist);
  if (o === g) g.look = [Math.sign(Math.round((tx - o.x) / d)), Math.sign(Math.round((ty - o.y) / d))];
  o.x += (tx - o.x) / d * m; o.y += (ty - o.y) / d * m;
  return m;
}
// 押している場所から「行き先のマス」と「手伝う相手」を決める
function aim() {
  const { f } = g;
  const wx = (input.px - view.ox) / view.s, wy = (input.py - view.oy) / view.s;
  const px = wx / TILE - .5, py = wy / TILE - .5;
  let it = g.items.find((q) => { if (!usable(q)) return false; const [a, b] = spotOf(q); return Math.abs(px - a) < .55 && Math.abs(py - b) < .55 || Math.hypot(wx - (a + .5) * TILE, wy - (b * TILE - 24)) < 40; });
  const ds = distMap(f, cellOf(g));
  let best = null, bd = 1e9;
  for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) {
    if (ds[y][x] < 0) continue;
    let d;
    if (it) { const [a, b] = spotOf(it); if (Math.abs(a - x) + Math.abs(b - y) !== 1) continue; d = ds[y][x]; }
    else d = Math.hypot(px - x, py - y) + ds[y][x] * .001;
    if (d < bd) { bd = d; best = [x, y]; }
  }
  return { it, cell: best };
}

/* ---------- 巡回と視線 ---------- */
const watchers = () => (g.senior ? [g.boss, g.senior] : [g.boss]);
function turnTo(w, a, then) { w.s = 'turn'; w.t = w.cfg.turn; w.next = a; w.then = then; if (Math.hypot(w.x - g.x, w.y - g.y) < 4.5) (w.kind === 'boss' ? Sound.warn : Sound.warnSenior)(); }
function stepWatcher(w, dt) {
  w.calm -= dt; w.moving = false;
  w.va += clamp(angDiff(w.ang, w.va), -9 * dt, 9 * dt);
  if (w.s === 'turn') { w.t -= dt; if (w.t <= 0) { w.ang = w.next; w.s = w.then; w.t = w.then === 'gaze' ? .8 : 0; } return; }
  if (w.s === 'gaze') { w.t -= dt; if (w.t <= 0) w.s = 'walk'; return; }
  if (!w.path.length) {
    if (w.busy) { w.busy = false; endPhone(); }
    w.ri = (w.ri + 1) % w.route.length;
    if (g.st.shuffle && w.ri === 0) w.route = shuffle(w.route);
    const here = cellOf(w);
    w.path = pathTo(g.f, here, w.route[w.ri]);
    if (!w.path.length) return;
    // ときどき、進む前に別の通路をのぞきこむ
    if (Math.random() < w.cfg.peek) {
      const o = DIRS.filter(([a, b]) => g.f.free(here[0] + a, here[1] + b) && !(here[0] + a === w.path[0][0] && here[1] + b === w.path[0][1])).map(([a, b]) => Math.atan2(b, a)).filter((a) => Math.abs(angDiff(a, w.ang)) > .2);
      if (o.length) { turnTo(w, pick(o), 'gaze'); return; }
    }
  }
  const n = w.path[0], [cx, cy] = cellOf(w), off = Math.hypot(w.x - cx, w.y - cy) > 1e-3;
  const straight = off ? (Math.abs(w.x - cx) > 1e-3 ? n[1] === cy : n[0] === cx) : true;
  const tgt = straight ? n : [cx, cy];
  const a = Math.atan2(tgt[1] - w.y, tgt[0] - w.x);
  if (Math.abs(angDiff(a, w.ang)) > .1) { turnTo(w, a, 'walk'); return; }
  const v = w.cfg.speed * (w.busy ? 1.45 : 1);
  w.step += moveVia(w, tgt, v * dt); w.moving = true;
  if (Math.hypot(w.x - n[0], w.y - n[1]) < 1e-3) { w.x = n[0]; w.y = n[1]; w.path.shift(); }
}
function inSight(w) {
  const d = Math.hypot(g.x - w.x, g.y - w.y);
  if (d > w.cfg.range || !sees(g.f, w.x, w.y, g.x, g.y)) return false;
  return d < .7 || Math.abs(angDiff(Math.atan2(g.y - w.y, g.x - w.x), w.va)) < FOV;
}
function thrill(w, s) {
  w.peak = 0; w.nearT = 0;
  if (g.close >= THRILL_MAX) return;
  g.close++;
  Sound.safe(); bits(X(g.x), Y(g.y) - 40, 'mix', 6);
  fx(X(g.x), Y(g.y) - 100, label(`${s} +${THRILL_PT}`, 30, '#41667F'));
  drawCard();
}
function watch(w, dt) {
  const seen = w.calm <= 0 && inSight(w), still = !g.moving && !g.helping;
  if (seen) {
    if (!w.meter) Sound.notice();
    // 止まって「仕事しているフリ」をすると、気づかれるのが遅くなる
    w.meter += dt / (w.cfg.spot * (still ? 2.6 : 1)); w.peak = Math.max(w.peak, w.meter);
    if (w.meter >= 1) { w.meter = 0; w.peak = 0; w.nearT = 0; caught(w); return true; }
  } else if (w.meter > 0) { w.meter = Math.max(0, w.meter - dt * 1.3); if (!w.meter && w.peak > .3) thrill(w, 'ギリギリ！'); else if (!w.meter) w.peak = 0; }
  const d = Math.hypot(g.x - w.x, g.y - w.y);
  if (d < 2.1 && !seen && w.calm <= 0) w.nearT += dt;
  else if (d > 3.1) { if (w.nearT > .5 && !w.meter) thrill(w, '死角でセーフ！'); w.nearT = 0; }
  return false;
}
function endPhone() { g.phone = null; $('phoneG').innerHTML = ''; }
function ring() {
  // 電話は部長から見て少し離れた席で鳴る。部長が小走りで取りに行く
  const { f } = g, ds = distMap(f, cellOf(g.boss));
  const c = shuffle(nodesOf(f)).find(([x, y]) => ds[y][x] >= 4 && ds[y][x] <= 9 && Math.hypot(x - g.x, y - g.y) > 2);
  if (!c || g.boss.s !== 'walk') { g.phoneT = .5; return; }
  g.phoneT = rnd(...g.st.phone); g.phone = c;
  g.boss.path = pathTo(f, cellOf(g.boss), c); g.boss.busy = true;
  Sound.phone();
  $('phoneG').innerHTML = G(X(c[0]), Y(c[1]) - 26, `<g class="ring3">${box(-28, -14, 56, 28, '#E9A9A0', 8)}${P('M-32 -14Q0 -40 32 -14L23 -5Q0 -22 -23 -5Z', '#C9625A')}</g>` + T(0, 38, 'プルルル！', 23, 'class="outl"'));
}

/* ---------- 毎フレーム ---------- */
function tick(dt) {
  if (!g) return;
  if (g.mode === 'approach') { approach(dt); return; }
  if (g.mode !== 'play') return;
  if (g.freeze > 0) {
    g.freeze -= dt; g.t += dt;
    if (g.freeze <= 0) { g.extra += 3; g.senior.calm = 4; fx(X(g.x), Y(g.y) - 110, label('じゃあ、またね〜！ +3分', 27), true); }
    return;
  }
  g.t += dt; g.happyT -= dt; g.hintT -= dt;
  if (g.hintT <= 0) { $('hint').textContent = ''; g.hintT = Infinity; }

  // 行き先を決めて動く
  let next = null, help = null; g.goal = null;
  if (!holding()) g.lock = false;
  if (input.pointer !== null && !g.lock) {
    const a = aim();
    if (a.it && beside(a.it)) help = a.it;
    else if (a.cell) { g.goal = a.cell; const c = cellOf(g); next = pathTo(g.f, c, a.cell)[0] || (Math.hypot(g.x - c[0], g.y - c[1]) > 1e-3 ? c : null); }
  } else if (input.act && !g.lock) help = g.items.find((it) => usable(it) && beside(it)) || null;
  else if (input.dirs.length) {
    const c = cellOf(g);
    for (const [a, b] of [...input.dirs].reverse()) if (g.f.free(c[0] + a, c[1] + b)) { next = [c[0] + a, c[1] + b]; break; }
    if (!next && Math.hypot(g.x - c[0], g.y - c[1]) > 1e-3) next = c;
  }
  g.helping = help; g.moving = !!next;
  if (next || help) g.started = true;
  if (next) {
    const v = SPEED * (g.carry && g.carry.m.carry === 'box' ? .72 : 1) * (1 - DOC_SLOW * g.docs), m = moveVia(g, next, v * dt);
    g.walk += m * TILE; g.stopT = 0; g.stepT -= dt;
    if (g.stepT <= 0) { Sound.step(); g.stepT = .26; }
  } else { g.stopT += dt; g.stepT = 0; }
  if (help) {
    const [a, b] = spotOf(help), before = help.prog; g.look = [a - Math.round(g.x), b - Math.round(g.y)];
    help.prog += dt / (help.held ? .3 : help.m.sec);
    if (Math.floor(help.prog * 6) !== Math.floor(before * 6)) Sound.charge(help.prog);
    if (help.prog >= 1) { finishItem(help); g.helping = null; }
  }

  if (g.started) {
    if (g.boss && (g.phoneT -= dt) <= 0) ring();
    for (const w of watchers()) { stepWatcher(w, dt); if (watch(w, dt)) return; }
  }
  if (Math.hypot(g.x - g.f.exit[0], g.y - g.f.exit[1]) < .12) reachExit();
}

function caught(w) {
  g.moving = false; g.helping = null; g.lock = true;
  if (w.kind === 'senior') {
    g.talked++; g.freeze = 2.3; w.from = [w.x, w.y];
    Sound.chat();
    fx(X(g.x), Y(g.y) - 110, label(pick(['そういえばさ〜', 'ちょっと聞いてよ〜', '昨日のドラマがね〜']), 30), true);
    return;
  }
  g.mode = 'approach'; g.apT = 0; g.docs++; w.from = [w.x, w.y];
  g.caught = g.docs < MAX_DOC ? 'strike' : g.pts >= GOOD_PT ? 'miokuri' : 'zangyo';
  $('hint').textContent = '';
  Sound.gaan();
  $('play').classList.remove('hit'); void $('play').offsetWidth; $('play').classList.add('hit');
  drawCard(-1, true);
  if (g.caught === 'miokuri') setTimeout(() => Sound.happy(), 500);
  fx(X(g.x), Y(g.y) - 125, stampLabel(g.docs < MAX_DOC ? '見つかった！' : '書類3枚…！'), true);
}
function approach(dt) {
  g.apT += dt;
  if (g.caught !== 'strike') { if (g.apT > 1.7) { g.mode = 'talk'; openTalk(); } return; }
  if (g.apT < 1.5) return;
  // 書類を1枚渡されて、つづきから。しばらくは部長も見のがしてくれる
  const lost = Math.min(DOC_PT, g.pts);
  g.pts -= lost; g.extra += DOC_MIN; g.caught = null; g.mode = 'play'; g.apT = 0; g.backAt = g.t;
  g.boss.calm = 3.5; if (g.senior) g.senior.calm = Math.max(g.senior.calm, 2);
  fx(X(g.x), Y(g.y) - 130, label('「これもお願い！」', 28) + `<g transform="translate(0 36)">${label(`${lost ? `徳 -${lost}　` : ''}+${DOC_MIN}分　足が重い…`, 25, '#B4463D')}</g>`, true);
  $('docs').innerHTML = docStack(g.docs);
  drawCard();
}
function reachExit() {
  [g.x, g.y] = g.f.exit; g.mode = 'exit'; g.moving = false; g.helping = null; g.look = [0, 1];
  Sound.pop();
  setTimeout(() => { if (g && g.mode === 'exit') openTimecard(); }, 550);
}

/* ---------- 描画 ---------- */
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const ramp = (cs, t) => { const p = clamp(t, 0, .9999) * (cs.length - 1), i = Math.floor(p); return mix(cs[i], cs[i + 1], p - i); };
const clockMin = () => START_MIN + g.t * MIN_PER_SEC + g.extra;
const setD = (e, on) => { const v = on ? 'inline' : 'none'; if (e.getAttribute('display') !== v) e.setAttribute('display', v); };

// 手前にいるものほど前に描く：足もとの行の家具より後ろ、次の行の家具より前に差しこむ
function sortActors() {
  const as = [{ el: g.el.hero, y: g.py }, ...watchers().map((w) => ({ el: w.el, y: w.py }))].sort((a, b) => a.y - b.y);
  const key = as.map((a) => a.el.id + clamp(Math.floor((a.y - 8) / TILE), 0, g.f.H - 1)).join();
  if (key === g.order) return;
  g.order = key;
  for (const a of as) $('row' + clamp(Math.floor((a.y - 8) / TILE), 0, g.f.H - 1)).appendChild(a.el);
}
function render() {
  if (!g) return;
  const { el, st } = g;
  const dusk = clamp((clockMin() - START_MIN) / (st.goal + 4), 0, 1);
  el.sk1.setAttribute('stop-color', ramp(['#A9D3E6', '#BCCBDD', '#D59AA0', '#8C7FA8'], dusk));
  el.sk2.setAttribute('stop-color', ramp(['#E4F1EE', '#FCE0AE', '#F6A765', '#EE8A5B'], dusk));
  el.dusk.setAttribute('opacity', f1(dusk * 18) / 100);

  // 主人公
  const ph = g.walk / 17, bounce = g.moving ? Math.abs(Math.sin(ph)) : 0, land = g.moving ? 1 - bounce : (g.stopT < .16 ? 1 : 0);
  const sy = 1 + bounce * .07 - land * .07 + (g.moving ? 0 : Math.sin(g.t * 3) * .012);
  g.py = Y(g.y);
  el.hero.setAttribute('transform', `translate(${f1(X(g.x))} ${f1(g.py)}) scale(.8)`);
  el.heroB.setAttribute('transform', `translate(0 ${f1(-bounce * 9)}) rotate(${g.moving ? f1(Math.sin(ph) * 3.5) : 0}) scale(${(2 - sy).toFixed(3)} ${sy.toFixed(3)})`);
  const s = g.moving ? Math.sin(ph) * 7 : 0;
  el.fL.setAttribute('transform', `translate(${f1(s)} ${f1(-Math.max(0, s) * .6)})`);
  el.fR.setAttribute('transform', `translate(${f1(-s)} ${f1(-Math.max(0, -s) * .6)})`);
  const noticed = g.mode === 'play' && watchers().some((w) => w.meter > 0);
  let mood = g.happyT > 0 || g.mode === 'exit' || g.caught === 'miokuri' ? 'happy' : 'normal';
  if (noticed || g.freeze > 0 || g.caught === 'zangyo' || g.caught === 'strike') mood = 'worry';
  const back = g.look[1] < 0 && (g.moving || g.helping), dir = back ? 'back' : 'front';
  if (el.heroM.dataset.mood !== mood) el.heroM.dataset.mood = mood;
  if (el.heroM.dataset.dir !== dir) el.heroM.dataset.dir = dir;
  el.face.setAttribute('transform', `translate(${g.look[0] * 8} 0)`);
  el.heroM.classList.toggle('shake', noticed || !!g.helping);
  setD(el.paper, !g.moving && !g.carry && !g.helping && g.started && g.mode === 'play' && g.freeze <= 0);
  setD(el.load, !!g.carry && !back);
  setD(el.goal, !!g.goal && g.mode === 'play');
  if (g.goal) el.goal.setAttribute('transform', `translate(${X(g.goal[0])} ${(g.goal[1] + .5) * TILE + 8})`);

  for (const w of watchers()) drawWatcher(w);
  sortActors();

  for (const it of g.items) if (!it.done) {
    // 吹き出しの下に人がいるときは、すけさせて隠さない
    const [a, b] = spotOf(it), under = [g, ...watchers()].some((p) => Math.abs(p.x - a) < .8 && Math.abs(p.y - (b - .85)) < .75);
    const o = !usable(it) ? .3 : under ? .4 : 1; if (it.op !== o) { it.op = o; it.bub.setAttribute('opacity', o); }
    it.ring.style.strokeDashoffset = 100 - clamp(it.prog, 0, 1) * 100; it.ring.style.opacity = it.prog > 0 ? 1 : 0;
  }
  const m = clockMin(), tx = hhmm(m);
  if (tx !== g.clockTx) { g.clockTx = tx; $('hudClock').textContent = tx; document.body.classList.toggle('late', Math.floor(m) > START_MIN + st.goal); }
  $('hudBar').style.transform = `scaleX(${clamp((m - START_MIN) / st.goal, 0, 1).toFixed(3)})`;
}

function conePath(w, a0) {
  let d = `M${f1(X(w.x))} ${f1((w.y + .5) * TILE)}`; const n = 30, f = g.f;
  for (let i = 0; i <= n; i++) {
    const a = a0 - FOV + (i / n) * FOV * 2, c = Math.cos(a), s = Math.sin(a); let r = 0;
    while (r < w.cfg.range && f.free(Math.round(w.x + c * (r + .06)), Math.round(w.y + s * (r + .06)))) r += .06;
    d += `L${f1((w.x + c * r + .5) * TILE)} ${f1((w.y + s * r + .5) * TILE)}`;
  }
  return d + 'Z';
}
function drawWatcher(w) {
  let x = w.x, y = w.y, mood = 'normal', mark = '', flash = false, a = w.va, k = 0;
  const boss = w.kind === 'boss';
  if (g.mode === 'approach' || g.mode === 'talk') { if (boss) { k = clamp(g.apT / .7, 0, 1); mark = g.caught === 'miokuri' ? '♪' : '？'; if (g.caught === 'miokuri') mood = 'happy'; } }
  else if (boss && g.t - (g.backAt ?? -9) < .6) k = 1 - (g.t - g.backAt) / .6;
  if (g.freeze > 0 && !boss) { k = clamp((2.3 - g.freeze) / .4, 0, 1) * clamp(g.freeze / .35, 0, 1); mood = 'happy'; }
  if (k > 0) {
    // 話しかけに来る：主人公の横に並ぶ（重ならない距離で止まる）
    const dx = w.x - g.x, dy = w.y - g.y, d = Math.hypot(dx, dy) || 1, e = k * k * (3 - 2 * k), stop = Math.min(d, .86);
    x = w.x + (g.x + (d > .05 ? dx / d : 1) * stop - w.x) * e; y = w.y + (g.y + dy / d * stop - w.y) * e; a = Math.atan2(-dy, -dx);
  } else if (g.mode === 'play') {
    if (w.meter > 0) mark = '？'; else if (w.s === 'turn') { mark = '!'; flash = true; }
  }
  const hop = w.moving || k > 0 && k < 1 ? Math.abs(Math.sin(w.step * 6 + k * 9)) : 0;
  const c = Math.cos(a), s = Math.sin(a), dir = s < -.6 && !flash && !k ? 'back' : 'front', look = Math.round(c * 9);
  w.py = Y(y);
  w.el.setAttribute('transform', `translate(${f1(X(x))} ${f1(w.py)}) scale(${boss ? .95 : .82})`);
  w.body.setAttribute('transform', `translate(0 ${f1(-hop * 6)}) scale(${(1 - hop * .02).toFixed(3)} ${(1 + hop * .03 + Math.sin(g.t * 2.4) * .008).toFixed(3)})`);
  const st = w.moving ? Math.sin(w.step * 6) * 6 : 0;
  w.fL.setAttribute('transform', `translate(${f1(st)} 0)`); w.fR.setAttribute('transform', `translate(${f1(-st)} 0)`);
  const key = dir + mood + look + mark + flash;
  if (key !== w.shown) {
    w.shown = key;
    w.mas.dataset.dir = dir; w.mas.dataset.mood = mood; w.mas.classList.toggle('flash', flash);
    w.face.setAttribute('transform', `translate(${look} 0)`);
    w.mark.innerHTML = mark ? `<g class="bub">${blob(0, -128, 25, 23, '#FFFBF2')}<text y="-117" font-size="32" text-anchor="middle" style="fill:${mark === '♪' ? '#41667F' : '#D8642F'}">${mark}</text><circle class="gauge" cx="0" cy="-128" r="30" pathLength="100"/></g>` : '';
    w.ring = w.mark.querySelector('.gauge');
  }
  if (w.ring) { w.ring.style.strokeDashoffset = 100 - w.meter * 100; w.ring.style.opacity = w.meter > 0 ? 1 : 0; }
  const on = g.mode === 'play' && g.freeze <= 0;
  setD(w.cone, on);
  if (on) { w.cone.setAttribute('d', conePath(w, w.va)); w.cone.setAttribute('opacity', w.calm > 0 ? .14 : w.meter > 0 ? .85 : .55); }
  // 振り向く先を、点線で先に見せる
  const gh = on && w.s === 'turn' && w.calm <= 0;
  setD(w.ghost, gh);
  if (gh && w.gFor !== w.next + ',' + cellOf(w)) { w.gFor = w.next + ',' + cellOf(w); w.ghost.setAttribute('d', conePath(w, w.next)); }
}

let last = performance.now();
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now;
  if (g && document.body.dataset.screen === 'play') { tick(dt); render(); }
  requestAnimationFrame(loop);
}

/* =========================================================
   9. ラスト：部長との会話 / タイムカード
   ========================================================= */
const TALK = {
  zangyo: [
    ['ちょっといい？ この資料、一緒に見てくれると助かるなあ。', '終わったら、あったかいお茶にしよう。'],
    ['書類、3枚もたまっちゃったね。少しだけ力を貸してくれる？', '「いつも頼りにしてるよ」と、チョコをひとつくれた。'],
    ['ちょっといい？ 明日の準備、先に済ませちゃおうか。', '二人でやったら、思ったより早く終わりそう。']
  ],
  miokuri: ['おっ、さっき手伝ってくれてたよな。ありがとう！ よし、早く帰って休めよ', '部長が笑顔で見送ってくれた！']
};
function openTalk() {
  const good = g.caught === 'miokuri';
  const t = good ? TALK.miokuri : pick(TALK.zangyo);
  g.talkIdx = good ? 0 : TALK.zangyo.indexOf(t);
  g.outMin = good ? clockMin() + 1 : clockMin() + 40 + Math.floor(rnd(0, 15));
  $('talkArt').innerHTML = `<svg viewBox="-95 -148 190 158">${G(0, 0, mascot({ ...BOSS, mood: good ? 'happy' : 'normal' }), '', 1.32)}${good ? spark(-72, -112, 12) + spark(76, -62, 9) + note(72, -118) + heart(-76, -50) : G(68, -112, blob(0, 0, 18, 17, '#FFF') + T(0, 8, '？', 21))}</svg>`;
  $('talkText').textContent = `「${t[0]}」`;
  $('talkNote').textContent = t[1];
  $('talkDlg').showModal();
}

function seal(n) {
  const c = ['#A9786C', '#C9625A', '#C9625A', '#D8773A', '#C08A1E'][n], pale = ['#FFFBF200', '#F9E1DC', '#F9E1DC', '#FCE3CB', '#FBEBB8'][n];
  const st = `style="stroke:${c};stroke-width:3"`;
  let s = '';
  if (n >= 2) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += `<circle cx="${f1(Math.cos(a) * 45)}" cy="${f1(Math.sin(a) * 45)}" r="11.5" fill="${pale}" ${st}/>`; } }
  s += `<circle r="45" fill="${n ? pale : '#FFF9E9'}" ${st}/><circle r="38" fill="none" style="stroke:${c};stroke-width:1.6"/>`;
  s += `<text y="-3" font-size="17" text-anchor="middle" style="fill:${c}">おつかれ</text><text y="17" font-size="17" text-anchor="middle" style="fill:${c}">さま</text>`;
  if (n >= 1) s += heart(0, 28, .62, c, '');
  if (n >= 3) s += leaf(-42, 38, -48, 26) + leaf(-34, 44, -14, 24, '#B4CBA4') + leaf(42, 38, 48, 26) + leaf(34, 44, 14, 24, '#B4CBA4') + blob(-37, 43, 6, 6, '#E9A9A0', 'ln thin') + blob(37, 43, 6, 6, '#E9A9A0', 'ln thin');
  if (n >= 4) s += P('M-20 -46L-24 -68L-10 -58L0 -73L10 -58L24 -68L20 -46Z', '#F6C95C') + spark(-50, -42, 11) + spark(52, -38, 13) + spark(54, 12, 8);
  return s;
}
function openTimecard() {
  g.outMin = clockMin();
  const n = g.helped.length;
  $('tcDlg').classList.remove('in', 'out', 'st');
  $('tcTitle').textContent = '出口に着いた！';
  $('tcArt').innerHTML = `<svg viewBox="0 0 290 250">
    <g class="cardg">${box(73, 8, 144, 150, '#FFFBF2', 8)}${T(145, 32, `${g.st.day}日のタイムカード`, 12)}${line('M86 42H204M86 74H204', 'ln nf', 'style="stroke-width:2;opacity:.4"')}
      <g class="print">${T(145, 66, `退社 ${hhmm(g.outMin)}`, 19, 'style="fill:#41667F"')}</g><g transform="translate(145 113) scale(.62)"><g class="stampg">${seal(n)}</g></g></g>
    ${box(38, 152, 214, 88, '#5F86A0', 14)}${box(62, 148, 166, 14, '#33271F', 7)}
    <circle cx="82" cy="203" r="24" fill="#FFFBF2" class="ln"/>${line('M82 203V188M82 203l9 6')}${box(124, 186, 104, 34, '#DDEBF0', 7)}${T(176, 210, hhmm(g.outMin), 21)}</svg>`;
  $('tcBtn').disabled = true;
  $('tcBtn').textContent = 'タイムカードを押す';
  $('tcDlg').showModal();
  // 走ってきた勢いのまま押してしまわないように、指やキーが離れてから有効にする
  const wait = () => {
    if (!$('tcDlg').open) return;
    if (holding()) { setTimeout(wait, 60); return; }
    $('tcBtn').disabled = false; $('tcBtn').focus({ preventScroll: true });
  };
  setTimeout(wait, 350);
}
function punch() {
  const d = $('tcDlg'), my = g;
  if ($('tcBtn').disabled) return;
  $('tcBtn').disabled = true; $('tcBtn').textContent = 'ガチャッ！';
  Sound.punch(); d.classList.add('in');
  setTimeout(() => { d.classList.remove('in'); d.classList.add('out'); }, 260);
  setTimeout(() => { d.classList.add('st'); Sound.stamp(); $('tcTitle').textContent = 'おつかれさまでした！'; }, 850);
  setTimeout(() => { if (g !== my) return; d.close(); finish(); }, 2100);
}

/* =========================================================
   10. 日記
   ========================================================= */
const ENDINGS = {
  legend: { name: '伝説の定時退社', c: '#FBE3A2', how: 'お手伝いを全部こなし、一度も見つからず定時に打刻' },
  miokuri: { name: 'ほっこり見送り', c: '#F7CFC6', how: `書類が3枚たまっても、徳が${GOOD_PT}pt以上ある` },
  ninja: { name: '忍者マスター', c: '#CBDCC3', how: 'お手伝いを残して、だれにも見つからず定時に打刻' },
  giri: { name: 'ギリギリ生還', c: '#C9E0E8', how: '見つかったり、定時を過ぎたりしても打刻' },
  zangyo: { name: '愛ある残業', c: '#E5D3EA', how: `徳が${GOOD_PT}pt未満で、書類が3枚たまる` }
};
function judge() {
  if (g.caught) return g.caught;
  if (Math.floor(g.outMin) > START_MIN + g.st.goal || g.talked || g.docs) return 'giri';
  return g.helped.length === g.items.length ? 'legend' : 'ninja';
}
function writeDiary(end) {
  const time = hhmm(g.outMin), L = [];
  L.push(pick({
    月曜: ['週のはじまり。体はちょっと重いけれど、窓の光がやさしかった。', '月曜日。「おはよう」の声がそろうと、よし、と思える。'],
    水曜: ['週のまんなか。先輩のおしゃべりが、今日も廊下に響いていた。', '水曜日。折り返し地点の空は、きれいな夕焼けだった。'],
    金曜: ['待ちに待った金曜日。電話もみんなも、なんだかにぎやか。', '華金！ 一週間がんばったみんなの顔が、少しほころんでいた。']
  }[g.st.day]));
  const done = g.items.filter((it) => it.told);
  const link = ['', 'それから、', 'さらに、', 'おまけに、'];
  done.forEach((it, i) => L.push(link[i] + pick(it.m.diary)));
  if (!done.length) L.push('今日はお手伝いの出番を見送ってしまった。そのぶん明日は、だれかの力になりたい。');
  if (g.docs && end === 'giri') L.push(`部長に見つかって、書類を${g.docs}枚あずかった。頼りにされている重さ、ということにしておこう。`);
  else if (g.talked && end !== 'zangyo') L.push('途中で先輩の立ち話につかまった。長いけれど、最後はいつも笑ってしまう。');
  else if (g.close >= 2 && !g.caught) L.push('棚のかげで部長をやりすごすこと、数回。いつも見ていてくれる証拠だ。');
  L.push(...{
    legend: [`${time}、タイムカードをガチャッ。やりたいことを全部やって、堂々の定時退社。`, '気持ちよく帰れるのは、この職場のみんなのおかげ。'],
    ninja: [`${time}、だれにも気づかれず、しゅっと退社。忍者みたいだった。`, 'でも部長の机に、心の中で「おつかれさまです」と一礼。'],
    giri: [`${time}、なんとかタイムカードをガチャッ。`, 'ばたばたしたけれど、にぎやかなこの職場がやっぱり好きだ。'],
    miokuri: [`帰りぎわ、部長に見つかった。でも「ありがとう！ 早く帰って休めよ」と、${time}に笑顔で見送ってくれた。`, 'ちゃんと見てくれている人がいる。それだけで明日もがんばれる。'],
    zangyo: [`部長の「ちょっといい？」で、少しだけ残業。帰りは${time}。`, ['一緒に飲んだお茶が、じんわりあたたかかった。', '帰りにもらったチョコが、とびきり甘かった。', '二人でやると早い。頼ってもらえるのも、悪くない。'][g.talkIdx || 0]]
  }[end]);
  return { end, day: g.st.day, time, lines: L, n: done.length, all: g.items.length, pts: g.pts, ...grade(end) };
}
// 点数：徳 + ギリギリ + 早帰り。目安は「お手伝い全部 + ステージごとの par」でS
function grade(end) {
  const out = end === 'miokuri' || end === 'zangyo';
  const early = out ? 0 : Math.max(0, START_MIN + g.st.goal - Math.floor(g.outMin)) * EARLY_PT;
  const thrill = g.close * THRILL_PT, total = g.pts + thrill + early;
  const par = g.items.reduce((s, it) => s + it.m.pt, 0) + g.st.par, q = total / par;
  const rank = out ? 'C' : q >= 1 && !g.docs ? 'S' : q >= .75 ? 'A' : q >= .45 ? 'B' : 'C';
  const next = { C: out ? '打刻できればB以上をねらえる' : `Bまで あと${Math.ceil(par * .45) - total}点`, B: `Aまで あと${Math.ceil(par * .75) - total}点`, A: g.docs ? '見つからなければSも' : `Sまで あと${par - total}点`, S: '最高ランク！' }[rank];
  return { rank, total, detail: `徳${g.pts} ＋ 死角${g.close}回で${thrill} ＋ 早帰り${early}`, next };
}
function finish() {
  const end = judge(), d = writeDiary(end), fresh = !save.diaries[end];
  g.mode = 'end';
  save.diaries[end] = d;
  const best = save.best[g.i];
  d.record = !!best && d.total > best.total;
  if (!best || d.total > best.total) save.best[g.i] = { total: d.total, rank: d.rank };
  // 自分でタイムカードを押せた日だけ、次の曜日が開く
  if (!g.caught) save.cleared = Math.max(save.cleared, g.i + 1);
  store();
  showDiary(d, fresh, true);
}
const DOODLE = {
  legend: () => G(48, 98, mascot({ ...HERO, mood: 'happy' }), '', .8) + spark(12, 26, 10) + spark(92, 18, 13) + spark(112, 62, 8),
  ninja: () => G(56, 98, mascot({ ...HERO, extra: P('M-39 -66Q0 -75 39 -66L38 -78Q0 -88 -37 -78Z', '#5F86A0') + P('M37 -74l17 -9l-3 11l9 6Z', '#5F86A0') }), '', .8) + line('M4 60h15M0 74h17M6 88h11'),
  giri: () => G(60, 98, mascot({ ...HERO, mood: 'worry' }), '', .8) + line('M4 60h15M0 74h17'),
  miokuri: () => G(42, 98, mascot({ ...HERO, mood: 'happy' }), '', .66) + G(108, 98, mascot({ ...BOSS, mood: 'happy' }), '', .8) + heart(73, 16, 1),
  zangyo: () => G(40, 98, mascot({ ...HERO }), '', .66) + G(108, 98, mascot({ ...BOSS }), '', .8) + cup(73, 98, '#BCD6DE') + line('M70 74q-3 -4 0 -8M76 74q3 -4 0 -8', 'ln nf thin')
};
function showDiary(d, fresh, after) {
  const e = ENDINGS[d.end];
  seed = 11;
  const n = $('note');
  n.className = 'note' + (after ? ' fresh' : '');
  n.style.animation = 'none'; void n.offsetWidth; n.style.animation = '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  n.innerHTML = `
    <svg class="coffee" viewBox="-60 -60 120 120" aria-hidden="true"><path d="${blobD(0, 0, 46, 45, .02)}" fill="none" stroke="#A9764A" stroke-width="7"/><path d="${blobD(1, 1, 41, 40, .03)}" fill="#C9986A" opacity=".25"/><circle cx="-54" cy="30" r="4" fill="#A9764A"/></svg>
    <div class="note-head"><div><p class="when">${esc(d.day)}日の日記${after && fresh ? '<span class="newtag">NEW</span>' : ''}</p><h2 id="dTitle">${e.name}</h2></div>
      <p class="sticky">${d.rank ? `ランク<b class="rank">${esc(d.rank)}</b>${+d.total}点` : `お手伝い<b>${+d.n}/${+d.all}</b>`}</p></div>
    <div class="lines">${d.lines.map((s) => `<p>${esc(s)}</p>`).join('')}</div>
    <div class="note-foot"><svg class="doodle" viewBox="0 0 150 104" aria-hidden="true">${DOODLE[d.end]()}</svg><svg class="seal" viewBox="-66 -76 132 142" role="img" aria-label="おつかれさま印">${seal(clamp(+d.n || 0, 0, 4))}</svg></div>`;
  $('noteScore').hidden = !after;
  if (after) $('noteScore').innerHTML = `${esc(d.detail)}<br><b>${d.record ? '自己ベスト更新！　' : ''}${esc(d.next)}</b>`;
  const b = $('noteBtns'); b.innerHTML = '';
  const btn = (t, cls, fn) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn ' + cls; x.textContent = t; x.onclick = fn; b.appendChild(x); return x; };
  const close = () => $('diaryDlg').close();
  if (after) {
    const i = g.i, next = !g.caught && i < 2;
    const play = (k) => () => { close(); startStage(k); };
    if (next) btn(`${STAGES[i + 1].day}日へ`, 'main', play(i + 1));
    btn('もう一回', next ? 'sub' : 'main', play(i));
    btn('ホームへ', 'sub', () => { close(); goHome(); });
  } else btn('とじる', 'main', close);
  $('diaryDlg').showModal();
  $('diaryDlg').scrollTop = 0;
  b.firstChild.focus({ preventScroll: true });
  Sound.page();
  if (after) setTimeout(() => { if ($('diaryDlg').open) Sound.stamp(); }, 780);
}

/* =========================================================
   11. ホーム・コレクション・あそびかた
   ========================================================= */
function goHome() {
  g = null; scene.innerHTML = '';
  document.body.dataset.screen = 'home';
  drawHome();
}
function drawHome() {
  $('collectNum').textContent = `${Object.keys(ENDINGS).filter((k) => save.diaries[k]).length}/5`;
  $('days').innerHTML = STAGES.map((s, i) => {
    const lock = i > save.cleared;
    return `<button type="button" class="day" data-i="${i}" ${lock ? 'disabled' : ''}><b>${s.day[0]}</b><span>${lock ? `${STAGES[i - 1].day}を<br>クリアで開く` : s.title}</span>${save.best[i] ? `<em>${save.best[i].rank}・${+save.best[i].total}点</em>` : ''}</button>`;
  }).join('');
}
function homeArt() {
  seed = 21;
  $('homeArt').innerHTML = `<svg viewBox="0 0 560 270"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D59AA0"/><stop offset="1" stop-color="#FBC177"/></linearGradient></defs>
    <rect width="560" height="270" fill="#FBF3E4"/>${[[34, 150], [214, 150], [394, 150]].map(([x, w]) => P(boxD(x, 22, w, 118, 14), 'url(#hs)', 'ln', 'style="stroke:#A9825E;stroke-width:8"') + line(`M${x + w / 2} 24V138`, 'ln nf', 'style="stroke:#A9825E;stroke-width:5"')).join('')}
    <circle cx="258" cy="104" r="19" fill="#F9793F"/><rect y="180" width="560" height="90" fill="#F0DFC3"/>${line('M0 180H560')}
    ${G(395, 208, mascot({ ...BOSS, dir: 'back' }), '', 1.2)}${G(70, 226, G(0, 0, WALLS.green(), '', .9), '', .95)}${G(492, 226, WALLS.shelf(), '', .95)}
    ${G(298, 236, `<g class="who">${mascot({ ...JUNIOR, mood: 'happy' })}</g>`, '', .85)}${heart(337, 142, 1)}
    ${G(180, 254, mascot({ ...HERO, mood: 'happy' }), '', 1.12)}${line('M92 222h18M84 238h20M96 252h12')}</svg>`;
  const sv = (s) => `<svg viewBox="0 0 104 78" aria-hidden="true">${s}</svg>`;
  const tile = (x, y, a, k = .4) => G(x, y, a, '', k);
  $('howList').innerHTML = [
    [sv(line('M58 60H88', 'ln nf', 'style="stroke-dasharray:1 9"') + `<circle cx="92" cy="60" r="8" class="goalring" fill="none"/>` + G(34, 72, mascot({ ...HERO, look: 10 }), '', .6)), '行きたい場所を長押し', 'はなすと止まるよ。出口はいちばん奥。'],
    [sv('<path d="M26 44L98 22V72Z" fill="#FFC94D" opacity=".6"/>' + tile(80, 76, WALLS.shelf(), .5) + G(26, 74, mascot({ ...BOSS, look: 11, cls: 'flash' }), '', .56)), '棚のかげは死角', '部長の視線は家具でさえぎれる。メガネが光ったら、向きを変える合図。'],
    [sv(G(52, 74, mascot({ ...HERO, mood: 'worry', extra: docStack(2) }), '', .56)), '見つかると残業書類', `${MAX_DOC}枚で残業確定！ 近くを死角でやりすごすと高得点。`],
    [sv(G(30, 74, mascot({ ...HERO, mood: 'happy' }), '', .54) + G(78, 74, mascot({ ...JUNIOR, mood: 'happy' }), '', .5) + heart(55, 14, .9)), '困りごとも長押し', `徳が${GOOD_PT}ptあれば、いざという時に部長が助けてくれる♪`]
  ].map(([a, b, c]) => `<li>${a}<div><b>${b}</b><span>${c}</span></div></li>`).join('');
}
function openCollect() {
  const ks = Object.keys(ENDINGS);
  $('colNum').textContent = `${ks.filter((k) => save.diaries[k]).length}/5`;
  $('colList').innerHTML = ks.map((k) => {
    const e = ENDINGS[k], d = save.diaries[k];
    return d ? `<button type="button" class="book" data-k="${k}" style="--c:${e.c}"><b>${e.name}</b><span>${d.day}・${d.time}<br>読み返す</span></button>`
      : `<button type="button" class="book" disabled><b>？？？</b><span>${e.how}</span></button>`;
  }).join('');
  if (!$('colDlg').open) $('colDlg').showModal();
}
let pending = -1;
function openHow(thenStage = -1) { pending = thenStage; $('howDlg').showModal(); }

/* =========================================================
   12. 操作
   ========================================================= */
$('days').addEventListener('click', (e) => {
  const b = e.target.closest('.day'); if (!b || b.disabled) return;
  Sound.unlock();
  if (!save.told3) openHow(+b.dataset.i); else { startStage(+b.dataset.i); firstHint(); }
});
function firstHint() { hint(['行きたい場所を長押し', '青い視線は、話が長い先輩', '電話が鳴ると、部長が走る！'][g.i], 4); }
$('howOk').onclick = () => $('howDlg').close();
$('howDlg').addEventListener('close', () => { save.told3 = true; store(); if (pending >= 0) { const i = pending; pending = -1; startStage(i); firstHint(); } });
$('howBtn').onclick = () => openHow();
$('collectBtn').onclick = () => { Sound.unlock(); openCollect(); };
$('colClose').onclick = () => $('colDlg').close();
$('colList').addEventListener('click', (e) => { const b = e.target.closest('.book'); if (b && b.dataset.k) showDiary(save.diaries[b.dataset.k], false, false); });
$('quitBtn').onclick = goHome;
$('talkOk').onclick = () => { $('talkDlg').close(); finish(); };
$('tcBtn').onclick = punch;
// 途中で閉じると話が途切れる画面は、Escで閉じないようにする
['talkDlg', 'tcDlg'].forEach((id) => $(id).addEventListener('cancel', (e) => e.preventDefault()));
$('diaryDlg').addEventListener('cancel', (e) => { if (g) { e.preventDefault(); $('diaryDlg').close(); goHome(); } });

const showMute = () => { $('muteBtn').setAttribute('aria-pressed', Sound.muted); $('muteBtn').setAttribute('aria-label', Sound.muted ? '音を出す' : '音を消す'); };
$('muteBtn').onclick = () => { Sound.unlock(); Sound.toggle(); showMute(); Sound.pop(); $('muteBtn').blur(); };

// 指やマウス：押している場所へ歩く。ずらすと行き先も変わる
const play = $('play');
play.addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('button') || input.pointer !== null) return;
  Sound.unlock();
  input.pointer = e.pointerId; input.px = e.clientX; input.py = e.clientY;
  if (g) g.lock = false;
});
addEventListener('pointermove', (e) => { if (e.pointerId === input.pointer) { input.px = e.clientX; input.py = e.clientY; } });
const release = (e) => { if (e.pointerId === input.pointer) input.pointer = null; };
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
play.addEventListener('contextmenu', (e) => e.preventDefault());

const KEYS = { ArrowRight: DIRS[0], KeyD: DIRS[0], ArrowDown: DIRS[1], KeyS: DIRS[1], ArrowLeft: DIRS[2], KeyA: DIRS[2], ArrowUp: DIRS[3], KeyW: DIRS[3] }, HELP = ['Space', 'Enter'];
addEventListener('keydown', (e) => {
  // 長押しのキーリピートで、開いたばかりのボタンを押してしまわないように
  if (e.repeat && HELP.includes(e.code)) { e.preventDefault(); return; }
  if (document.body.dataset.screen !== 'play' || document.querySelector('dialog[open]')) return;
  const onBtn = document.activeElement && document.activeElement.closest('.hud button,.mute');
  if (onBtn && HELP.includes(e.code)) return;
  if (KEYS[e.code]) { e.preventDefault(); Sound.unlock(); if (!input.dirs.includes(KEYS[e.code])) input.dirs.push(KEYS[e.code]); }
  if (HELP.includes(e.code)) { e.preventDefault(); input.act = true; if (g) g.lock = false; }
  if (e.code === 'KeyM') $('muteBtn').click();
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) input.dirs = input.dirs.filter((d) => d !== KEYS[e.code]); if (HELP.includes(e.code)) input.act = false; });
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
addEventListener('resize', resize);

homeArt(); drawHome(); showMute();
requestAnimationFrame(loop);
