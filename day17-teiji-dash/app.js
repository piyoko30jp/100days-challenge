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
   2. マスコット（まめっこ社員たち）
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
function mascot(o = {}) {
  o = { fur: '#F7E6CB', belly: '#FFF8EA', ear: '#F0BDB2', dir: 'front', mood: 'normal', look: 0, ...o };
  const arm = (side) => `<g class="arm${side < 0 ? 'L' : 'R'}">${P(`M${side * 23} -34Q${side * 37} -30 ${side * 34} -19Q${side * 29} -12 ${side * 22} -20Z`, o.fur)}</g>`;
  const bag = o.bag ? `<g class="frontv">${line('M-19 -37Q0 -22 20 -14')}${box(12, -21, 21, 17, '#C98F62', 5)}${line('M13 -15h19', 'ln nf thin')}</g><g class="backv">${line('M19 -37Q0 -22 -20 -14')}</g>` : '';
  const tie = o.tie ? `<g class="frontv">${P('M-5 -33h10l-3 6l5 13l-7 7l-7 -7l5 -13Z', o.tie)}</g>` : '';
  const badge = o.badge ? `<g class="frontv">${line('M-12 -36L0 -21L12 -36', 'ln nf', `style="stroke:${o.badge};stroke-width:3.5"`)}${box(-7, -22, 14, 11, '#fff', 3, 'ln thin')}</g>` : '';
  const mug = o.mug ? `<g class="frontv">${box(-41, -30, 16, 17, '#DDEBF0', 4, 'ln thin')}${line('M-41 -26q-7 3 0 8', 'ln nf thin')}${line('M-36 -35q-3 -4 0 -7M-30 -35q3 -4 0 -7', 'ln nf', 'style="stroke-width:1.8;opacity:.6"')}</g>` : '';
  const tuft = o.tuft === 'leaf' ? P('M0 -94Q-15 -101 -13 -109Q-1 -109 0 -96Q3 -110 15 -107Q14 -97 0 -94Z', '#A9BF9C')
    : o.tuft === 'curl' ? line('M-9 -94q-2 -13 7 -12q7 2 2 7M2 -95q4 -11 11 -7')
    : o.tuft === 'bow' ? P('M17 -91q-13 -10 -13 2q1 9 13 -2q11 -12 13 0q1 10 -13 -2Z', '#E9A9A0') : '';
  const w = o.wide || 1;
  return `<g class="mas ${o.cls || ''}" data-mood="${o.mood}" data-dir="${o.dir}">
    <g class="feet"><g class="fL">${blob(-13, -3, 10, 6, o.fur)}</g><g class="fR">${blob(13, -3, 10, 6, o.fur)}</g></g>
    <g class="up">
      <g transform="scale(${w} 1)">${P('M-23 -38Q-32 -14 -23 -5Q0 3 23 -5Q32 -14 23 -38Z', o.fur)}
      <g class="frontv"><path d="${blobD(0, -17, 15, 12)}" fill="${o.belly}"/></g></g>
      <g class="backv">${blob(0, -10, 8, 7, o.belly)}</g>
      ${tie}${badge}${bag}${arm(-1)}${arm(1)}${mug}
      ${blob(-26, -86, 11, 11, o.fur)}${blob(26, -86, 11, 11, o.fur)}
      <g class="frontv"><path d="${blobD(-26, -86, 5.5, 5.5)}" fill="${o.ear}"/><path d="${blobD(26, -86, 5.5, 5.5)}" fill="${o.ear}"/></g>
      ${P('M-39 -59C-40 -84 -20 -95 0 -95C20 -95 40 -84 39 -59C38 -36 20 -30 0 -30C-20 -30 -38 -36 -39 -59Z', o.fur)}
      ${tuft}
      <g class="frontv"><g class="face" transform="translate(${o.look} 0)">${face(o)}</g></g>
      ${o.extra || ''}
    </g></g>`.replace(/(\.\d)00/g, '$1');
}
const HERO = { fur: '#F9E8CC', tuft: 'leaf', bag: true, look: 7 };
const BOSS = { fur: '#D3B08C', belly: '#F0DCC0', ear: '#C98F7E', glasses: true, tie: '#5F86A0', wide: 1.14 };
const SENIOR = { fur: '#BFD3DB', belly: '#EDF5F6', ear: '#E3B4B4', tuft: 'curl', mug: true, badge: '#C9625A' };
const JUNIOR = { fur: '#C3D3B4', belly: '#EEF4E4', ear: '#E9B9AC', tuft: 'leaf', badge: '#EE9A5B' };
const MATE = { fur: '#EDC4BB', belly: '#FBE9E3', ear: '#D98F87', tuft: 'bow', badge: '#5F86A0' };
const MATE2 = { fur: '#E6D3F0'.replace('E6D3F0', 'DCD0E0'), belly: '#F5EFF6', ear: '#D9A5B5', tuft: 'curl', badge: '#A9BF9C' };

/* =========================================================
   3. オフィス家具
   ========================================================= */
const desk = (w = 120, c = '#D9B48A') => box(-w / 2 + 6, -44, 9, 44, '#C49A6C', 3) + box(w / 2 - 15, -44, 9, 44, '#C49A6C', 3) + box(w / 2 - 42, -42, 32, 28, '#CFA678', 5) + line(`M${w / 2 - 30} -28h9`, 'ln nf thin') + box(-w / 2, -52, w, 12, c, 6);
const monitor = (x = 0) => box(x - 5, -64, 10, 13, '#C9CFD0', 3) + box(x - 26, -98, 52, 36, '#8FAFBD', 7) + box(x - 20, -92, 40, 24, '#DDEBF0', 4, 'ln thin') + line(`M${x - 13} -84h18M${x - 13} -77h25`, 'ln nf', 'style="stroke-width:2;opacity:.5"');
const papers = (x, n = 3) => Array.from({ length: n }, (_, i) => box(x - 15, -58 - i * 5, 30, 6, i % 2 ? '#FFF' : '#F6EBD8', 2, 'ln thin')).join('');
const shadow = (w) => `<ellipse cx="0" cy="1" rx="${w}" ry="7" fill="#4A3B32" opacity=".13"/>`;
const pot = (c = '#DE9A78') => P('M-20 -34H20L15 0H-15Z', c) + box(-23, -40, 46, 10, c, 5);
const leaf = (x, y, a, l = 34, c = '#9DB98E') => `<g transform="translate(${x} ${y}) rotate(${a})">${P(`M0 0Q-13 ${-l * .55} 0 ${-l}Q13 ${-l * .55} 0 0Z`, c)}${line(`M0 -3V${-l * .6}`, 'ln nf', 'style="stroke-width:1.8;opacity:.5"')}</g>`;
const DECOR = {
  desk: () => shadow(62) + desk() + monitor(-20) + papers(32, 2),
  desk2: () => shadow(62) + G(4, -8, mascot({ ...MATE2, dir: 'back' }), '', .82) + desk() + monitor(-28) + box(25, -66, 13, 15, '#EE9A5B', 3, 'ln thin'),
  shelf: () => shadow(44) + box(-42, -104, 84, 104, '#D9B48A', 7) + [-70, -36].map((y) => line(`M-38 ${y}H38`)).join('') +
    ['#E9A9A0', '#A9BF9C', '#BCD6DE', '#F3D48E', '#E9A9A0'].map((c, i) => box(-33 + i * 12, -97, 10, 26, c, 3, 'ln thin')).join('') + ['#BCD6DE', '#F3D48E', '#A9BF9C'].map((c, i) => box(-10 + i * 13, -62, 11, 25, c, 3, 'ln thin')).join('') + box(-30, -24, 58, 18, '#F3E3CB', 5, 'ln thin'),
  water: () => shadow(24) + box(-20, -58, 40, 58, '#F2EFE8', 8) + P('M-14 -60Q-19 -92 -8 -98H8Q19 -92 14 -60Z', '#C6E1EA') + box(-7, -42, 14, 8, '#8FAFBD', 3, 'ln thin'),
  plant: () => shadow(24) + leaf(-4, -38, -38, 40) + leaf(4, -38, 38, 40) + leaf(0, -38, 0, 52, '#B4CBA4') + pot('#EBD7BC'),
  locker: () => shadow(40) + [-38, 0].map((x) => box(x, -100, 38, 100, '#B9CCD3', 6) + line(`M${x + 11} -86h16M${x + 11} -79h16`, 'ln nf thin') + `<circle cx="${x + 30}" cy="-48" r="2.5" fill="${INK}"/>`).join('')
};
const FRONT = {
  part: () => box(-54, -64, 108, 58, '#C9D9C2', 10) + line('M-40 -50h80M-40 -38h52', 'ln nf', 'style="stroke-width:2;opacity:.35"') + box(-44, -9, 12, 9, '#C49A6C', 3) + box(32, -9, 12, 9, '#C49A6C', 3),
  box: () => box(-52, -34, 54, 34, '#D9B48A', 5) + line('M-25 -33v12', 'ln nf thin') + box(-2, -58, 54, 58, '#E3C39C', 5) + line('M25 -57v17', 'ln nf thin') + box(-46, -60, 42, 26, '#EBD0AC', 5),
  green: () => [-42, -14, 14, 42].map((x, i) => leaf(x, -22, (i - 1.5) * 9, 42, i % 2 ? '#B4CBA4' : '#9DB98E')).join('') + box(-58, -27, 116, 27, '#E3C39C', 8)
};

/* =========================================================
   4. お手伝い（全9種）
   art：原点は床。.before / .after を切り替える
   ========================================================= */
const bf = (s, c = '') => `<g class="before ${c}">${s}</g>`;
const af = (s, c = '') => `<g class="after ${c}">${s}</g>`;
const cup = (x, y, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${box(-8, -17, 16, 17, c, 4, 'ln thin')}${line('M8 -13q8 3 0 9', 'ln nf thin')}</g>`;
const umb = (x, a, c) => `<g transform="translate(${x} -8) rotate(${a})">${P('M0 0L-8 -46Q0 -52 8 -46Z', c)}${line('M0 -49V-64Q0 -73 8 -71Q12 -69 10 -64')}</g>`;
const MISSIONS = {
  cup: {
    pt: 15, act: 'コップを\n片付ける', say: 'スッキリ!', name: 'コップ片付け',
    art: () => shadow(48) + desk(96) + bf(cup(-26, -52, '#F3D48E') + cup(2, -60, '#BCD6DE', 90) + cup(28, -52, '#E9A9A0', -12) + line('M-32 -76q4 -4 0 -8', 'ln nf thin')) +
      af(box(-34, -58, 68, 7, '#A9BF9C', 3, 'ln thin') + cup(-20, -58, '#F3D48E') + cup(2, -58, '#BCD6DE') + cup(24, -58, '#E9A9A0') + spark(-34, -84) + spark(38, -80, 10)),
    diary: ['コップを片付けたら、流しまで気持ちよさそうに光った。', '置きっぱなしのコップを洗い場へ。明日の朝のコーヒーが、きっとおいしい。']
  },
  plant: {
    pt: 10, act: '水を\nあげる', say: '葉っぱがピンッ♪', name: '植物の水やり', fx: 'note',
    art: () => shadow(24) + bf(leaf(-6, -38, -112, 36, '#C2BE8B') + leaf(6, -38, 112, 36, '#C2BE8B') + leaf(0, -38, -62, 40, '#CFC898')) + af(leaf(-4, -38, -36, 42) + leaf(4, -38, 36, 42) + leaf(0, -38, 0, 56, '#B4CBA4') + drop(-32, -78) + drop(34, -72), 'perk') + pot(),
    diary: ['しょんぼりしていた観葉植物に、水をひと吹き。葉っぱがピンッとして、こっちまで背すじが伸びた。', '植物に水をあげたら、うれしそうに葉を広げてくれた。']
  },
  board: {
    pt: 15, act: 'ボードを消して\n消灯', say: 'エコだね!', name: 'ボード消し・消灯',
    art: () => shadow(50) + line('M-34 -36L-42 0M34 -36L42 0') + box(-52, -98, 104, 62, '#FFF', 7) +
      bf(line('M-38 -82q8 -8 14 0t14 0M-38 -68h38M-38 -55h24', 'ln nf', 'style="stroke:#5F86A0"') + line('M14 -56l9 -18l8 9l9 -20', 'ln nf', 'style="stroke:#C9625A"') + `<circle cx="70" cy="-88" r="34" fill="#FFE58F" opacity=".45"/>`) +
      line('M70 -4V-76M58 -2h24') + bf(P('M56 -76L62 -98H78L84 -76Z', '#FFE58F')) + af(P('M56 -76L62 -98H78L84 -76Z', '#C9CFD0')) +
      af(leaf(0, -52, 24, 30) + spark(-32, -76) + spark(36, -58, 7)),
    diary: ['会議室のボードを消して、電気もパチッ。明日いちばんに使う人が、気持ちよく始められますように。', '会議室の電気を消した。小さなエコだけど、なんだか誇らしい。']
  },
  tidy: {
    pt: 15, act: '', say: '地味にうれしい', name: '', stamp: true,
    variants: [
      { act: '傘立てを\n整える', name: '傘立ての整理', art: () => shadow(30) + bf(umb(-14, -30, '#BCD6DE') + umb(2, 14, '#E9A9A0') + umb(14, 42, '#A9BF9C')) + af(umb(-15, 0, '#BCD6DE') + umb(1, 0, '#E9A9A0') + umb(17, 0, '#A9BF9C') + spark(-34, -66)) + box(-30, -34, 62, 34, '#C9CFD0', 6) + line('M-24 -20h50', 'ln nf thin'),
        diary: ['傘立ての傘を、そっとまっすぐに。だれも気づかないかもしれないけれど、それがいい。'] },
      { act: 'ブラインドを\n直す', name: 'ブラインドの調整', art: () => shadow(44) + box(-42, -112, 84, 86, '#FCD9A8', 6) + line('M-34 -26v26M34 -26v26') + bf(`<g transform="rotate(11 0 -106)">${[0, 1, 2, 3, 4].map((i) => box(-40, -106 + i * 13, 80, 9, '#EEF3F1', 3, 'ln thin')).join('')}</g>`) + af([0, 1, 2, 3].map((i) => box(-40, -108 + i * 11, 80, 8, '#EEF3F1', 3, 'ln thin')).join('') + spark(48, -112)) ,
        diary: ['傾いていたブラインドを直したら、夕日がきれいに差しこんだ。'] }
    ]
  },
  lost: {
    pt: 25, act: '落とし物を\n届ける', say: '見つけてくれたんだ!', name: '落とし物のお届け',
    art: () => shadow(62) + `<g class="who" transform="translate(18 -6) scale(.85)">${mascot({ ...MATE, mood: 'worry' })}</g>` + desk(112) +
      bf(`<g transform="translate(-40 6)">${box(-14, -14, 28, 18, '#E9A9A0', 5)}${line('M-14 -7h28', 'ln nf thin')}<circle cx="0" cy="-5" r="2.5" fill="#F3D48E" class="ln" style="stroke-width:1.5"/><g class="blink">${spark(18, -20, 7)}</g></g>`) +
      af(G(-26, -52, box(-14, -18, 28, 18, '#E9A9A0', 5) + line('M-14 -11h28', 'ln nf thin') + spark(-16, -28, 10))),
    diary: ['落ちていたお財布を机に返したら、「見つけてくれたんだ!」と目がまんまるに。届けてよかった。', '落とし物を持ち主のところへ。ほっとした顔が、今日いちばんのごほうび。']
  },
  snack: {
    pt: 20, act: 'お菓子を\n配る', say: 'ありがとう!', name: '差し入れ配り', fx: 'heart',
    art: () => shadow(62) + `<g class="who" transform="translate(20 -6) scale(.85)">${mascot({ ...MATE2 })}</g>` + desk(112) +
      G(-28, -52, box(-22, -16, 44, 16, '#F3D48E', 4) + bf([-12, 0, 12].map((x, i) => blob(x, -18, 7, 6, ['#C98F62', '#E9A9A0', '#C98F62'][i], 'ln thin')).join(''))) + af(blob(24, -58, 8, 7, '#C98F62', 'ln thin') + heart(56, -100, .9)),
    diary: ['差し入れのお菓子を配って回った。甘いものがあると、みんなの声が半音くらい高くなる。', 'お菓子を手渡したら、笑顔の「ありがとう!」が返ってきた。']
  },
  junior: {
    pt: 30, hold: .95, act: '書類を\n手伝う', say: '助かりました!', name: '後輩の書類お手伝い', fx: 'heart',
    art: () => shadow(62) + `<g class="who" transform="translate(14 -6) scale(.8)">${mascot({ ...JUNIOR, mood: 'worry', cls: 'shakeme' })}</g>` + desk(116) +
      bf(`<g transform="translate(-32 -52)">${[[-6, -4, -14], [6, -9, 11], [-3, -15, -7], [5, -21, 17], [-4, -28, -12]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${box(-15, -4, 30, 8, '#FFF', 2, 'ln thin')}</g>`).join('')}</g>`) + af(papers(-34, 4) + spark(-58, -82)),
    diary: ['後輩の書類を一緒にそろえた。「助かりました!」と跳ねる姿に、入社したころの自分を思い出した。', '後輩の書類の山が、ふたりならあっという間。頼ってもらえるのって、うれしい。']
  },
  parcel: {
    pt: 20, hold: .75, act: '荷物を\n運ぶ', say: 'ナイス運搬!', name: '宅配便の運搬', stamp: true, carry: true,
    art: () => shadow(40) + line('M36 -8V-74h12') + box(-36, -14, 74, 9, '#8FAFBD', 4) + `<circle cx="-24" cy="-2" r="5" fill="#C9CFD0" class="ln"/><circle cx="26" cy="-2" r="5" fill="#C9CFD0" class="ln"/>` + bf(box(-28, -58, 54, 44, '#E3C39C', 5) + line('M-1 -57v14', 'ln nf thin') + box(-20, -34, 18, 12, '#FFF', 3, 'ln thin')),
    diary: ['宅配便をよいしょと運んだ。ちょっと腕がぷるぷるしたけれど、「ナイス運搬!」で元気回復。', '重たい荷物を運ぶ役を引き受けた。帰り道の足取りは、むしろ軽い。']
  },
  copier: {
    pt: 25, hold: .85, act: '紙詰まりを\n直す', say: 'たすかった〜!', name: 'コピー機の紙詰まり直し',
    art: () => shadow(46) + box(-42, -72, 84, 72, '#EDEAE2', 9) + box(-46, -86, 92, 17, '#B9CCD3', 7) + line('M-30 -36h60M-30 -18h60M-6 -27h12M-6 -9h12', 'ln nf thin') + box(-34, -62, 40, 14, '#C9CFD0', 4, 'ln thin') +
      bf(P('M-28 -58l7 -14l8 8l9 -10l5 18Z', '#FFF', 'ln thin') + `<circle class="ln thin blink" cx="26" cy="-56" r="7" fill="#E5554B"/>`) + af(box(-28, -57, 28, 14, '#FFF', 2, 'ln thin') + '<circle class="ln thin" cx="26" cy="-56" r="7" fill="#7DBE76"/>' + spark(44, -98)),
    diary: ['コピー機の紙詰まりを救出。赤いランプが緑に変わった瞬間、小さくガッツポーズ。', 'コピー機の用紙を補充した。次に使う人が、すっと使えたらいい。']
  }
};

/* =========================================================
   5. ステージ設定
   goal：この時刻までに打刻すると「定時退社」あつかい
   ========================================================= */
const STAGES = [
  { day: '月曜', title: '部長だけの日', len: 1950, n: [2, 3], goal: 15, par: 32, boss: { away: [2.8, 4.3], warn: [.95, 1.15], look: [1.2, 1.6] } },
  { day: '水曜', title: '話が長い先輩も', len: 2350, n: [2, 4], goal: 21, par: 30, boss: { away: [2.6, 4.1], warn: [.75, 1.15], look: [1.2, 1.7], again: .25 }, senior: { away: [4, 6.5], warn: [.9, 1.15], look: [1.1, 1.4] } },
  { day: '金曜', title: '電話も鳴る', len: 2750, n: [3, 4], goal: 25, par: 45, boss: { away: [2, 3.3], warn: [.62, 1.05], look: [1.1, 1.7], again: .35 }, senior: { away: [3.6, 5.6], warn: [.8, 1.1], look: [1.1, 1.4] }, phone: [8, 12] }
];
const START_MIN = 17 * 60 + 30, MIN_PER_SEC = 1 / 3, GOOD_PT = 20;
// 罰：見つかるたびに残業書類が1枚。3枚で残業確定（徳が GOOD_PT 以上なら部長が見送ってくれる）
const MAX_DOC = 3, DOC_PT = 10, DOC_MIN = 4, DOC_SLOW = .13;
// ごほうび：振り向く直前まで動いて止まると得点
const THRILL = .42, THRILL_PT = 5, EARLY_PT = 3;
const SPEED = 112, NEAR = 74, GRACE = .24;
const hhmm = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

/* =========================================================
   6. 保存（日記コレクション・進みぐあい）
   ========================================================= */
const SAVE_KEY = 'teijiDash.v1';
const save = { diaries: {}, best: {}, cleared: 0, told2: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* 壊れていたら最初から */ }
if (!save.diaries || typeof save.diaries !== 'object') save.diaries = {};
if (!save.best || typeof save.best !== 'object') save.best = {};
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 保存できなくても遊べる */ } };

/* =========================================================
   7. ゲーム本体
   ========================================================= */
const scene = $('scene');
let g = null;            // 進行中のゲーム
let view = { w: 400, h: 800, top: -120 };
const input = { keys: new Set(), pointers: new Set(), act: false };
const holding = () => input.keys.size > 0 || input.pointers.size > 0;

function resize() {
  const a = innerWidth / Math.max(1, innerHeight);
  const h = Math.max(600, 400 / a);
  view = { w: h * a, h, top: -(h - 600) * .6 };
  scene.setAttribute('viewBox', `0 ${f1(view.top)} ${f1(view.w)} ${f1(h)}`);
}

function rollMissions(st) {
  // 合計点が低すぎると「見送り」に届かないので、届く組み合わせになるまで引き直す
  for (;;) {
    const n = st.n[0] + Math.floor(Math.random() * (st.n[1] - st.n[0] + 1));
    const ids = shuffle(Object.keys(MISSIONS)).slice(0, n);
    if (ids.reduce((s, k) => s + MISSIONS[k].pt, 0) > GOOD_PT + 19) return ids;
  }
}

function startStage(i) {
  Sound.unlock();
  const st = STAGES[i];
  seed = 1 + Math.floor(Math.random() * 99999);
  const ids = rollMissions(st);
  const span = (st.len - 330 - 330) / ids.length;
  const items = ids.map((id, k) => {
    const m = { ...MISSIONS[id] };
    if (m.variants) Object.assign(m, pick(m.variants));
    return { id, m, x: 330 + span * k + rnd(span * .25, span * .75), done: false, prog: 0 };
  });
  g = {
    i, st, items, x: 70, cam: 0, t: 0, extra: 0, walk: 0, moving: false, stopT: 9, pts: 0, helped: [], carry: null,
    mode: 'play', near: null, talked: 0, close: 0, combo: 0, docs: 0, backAt: -9, caught: null, freeze: 0, busyT: 0, stepT: 0, started: false,
    boss: { kind: 'boss', s: 'away', t: 3.4, x: 0, cfg: st.boss },
    senior: st.senior ? { kind: 'senior', s: 'away', t: 5.5, x: 0, cfg: st.senior } : null,
    phoneT: st.phone ? rnd(5, 8) : Infinity, props: []
  };
  $('hint').textContent = '';
  buildScene();
  document.body.dataset.screen = 'play';
  document.body.classList.remove('late');
  document.activeElement && document.activeElement.blur();
  input.keys.clear(); input.pointers.clear(); input.act = false;
  $('hudDay').textContent = st.day;
  $('hudGoal').textContent = `定時 ${hhmm(START_MIN + st.goal)}まで`;
  drawCard();
  Sound.chime();
  resize();
  last = performance.now();
  render();
}

function buildScene() {
  const { st, items } = g, L = st.len;
  const wallL = -400, wallR = L + 1500;
  // 壁：窓の部分をくり抜いて、奥の夕焼け空を見せる
  let holes = '', frames = '';
  for (let x = -180; x < wallR; x += 270) {
    if (x > L - 330 && x < L + 330) continue;
    const d = boxD(x, 62, 196, 168, 16);
    holes += d;
    frames += line(d, 'ln nf', 'style="stroke:#A9825E;stroke-width:9"') + line(d) + line(`M${x + 98} 66V226M${x + 4} 146H${x + 192}`, 'ln nf', 'style="stroke:#A9825E;stroke-width:5"') + box(x - 9, 228, 214, 12, '#D9B48A', 5);
  }
  let sky = '';
  for (let x = -60, k = 0; x < 2600; k++) {
    const w = 60 + ((k * 37) % 50), h = 40 + ((k * 53) % 80);
    sky += `<rect x="${x}" y="${240 - h}" width="${w - 6}" height="${h}" rx="6" fill="#8D93A8" opacity=".55"/>`;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) sky += `<rect class="lit" x="${x + 14 + c * 20}" y="${252 - h + r * 18}" width="9" height="9" rx="2" fill="#FFE9A8" opacity="0"/>`;
    x += w;
  }
  const lamps = [];
  for (let x = 60; x < wallR; x += 270) lamps.push(line(`M${x} -400V-6`, 'ln nf thin') + P(`M${x - 30} 14Q${x} -30 ${x + 30} 14Z`, '#F3D48E') + blob(x, 16, 9, 5, '#FFF6CF', 'ln thin'));
  const posters = [];
  for (let x = 51, k = 0; x < L - 300; x += 540, k++) posters.push(G(x, 150, box(-26, -36, 52, 66, '#FFFBF2', 5, 'ln thin') + (k % 2 ? heart(0, -10, 1.3) + T(0, 20, '感謝', 14) : leaf(0, 2, 8, 30) + T(0, 22, 'のんびり', 11))));

  g.props = [];
  const add = (x, y, art, layer, w, cls = '') => { const p = { x, y, art, layer, w, cls }; g.props.push(p); return p; };
  add(70, 430, shadow(62) + desk(128) + monitor(-18) + box(30, -66, 14, 15, '#E9A9A0', 3, 'ln thin') + T(0, -108, 'わたしの席', 13), 'back', 90);
  items.forEach((it) => { it.p = add(it.x, 430, `<g class="mis">${it.m.art()}</g>`, 'back', 90); });
  // 家具：お手伝いと重ならない場所にだけ置く
  const kinds = Object.keys(DECOR); let prev = '';
  for (let x = 215; x < L - 190; x += 142) {
    if (items.some((it) => Math.abs(it.x - x) < 132)) continue;
    const k = pick(kinds.filter((q) => q !== prev)); prev = k;
    add(x, 430, DECOR[k](), 'back', 80);
  }
  g.covers = [];
  for (let x = 300; x < L - 260; x += rnd(330, 470)) {
    if (items.some((it) => Math.abs(it.x - x) < 135)) continue;
    g.covers.push(x);
    add(x, 572, FRONT[pick(Object.keys(FRONT))](), 'front', 80);
  }
  // 出口：エレベーターとタイムカード
  add(L + 95, 360, box(-92, -236, 184, 240, '#C9CFD0', 10) + box(-74, -206, 148, 208, '#EEF0EC', 6) + line('M0 -205V1') + box(-34, -232, 68, 20, '#4A3B32', 6) + `<text x="0" y="-217" font-size="14" text-anchor="middle" style="fill:#FFE58F">▼ 出口</text>`, 'back', 130);
  add(L + 6, 430, shadow(28) + box(-8, -44, 16, 44, '#B08A62', 4) + box(-30, -112, 60, 70, '#5F86A0', 9) + `<circle cx="0" cy="-88" r="15" fill="#FFFBF2" class="ln"/>` + line('M0 -88V-97M0 -88l6 4', 'ln nf thin') + box(-19, -62, 38, 9, '#33271F', 4, 'ln thin') + box(-13, -70, 26, 12, '#FFFBF2', 2, 'ln thin') + T(0, -122, 'タイムカード', 14), 'back', 60);

  const planks = [];
  for (let x = wallL; x < wallR; x += 180) planks.push(`<path d="M${x} 398L${x - 90} 900" stroke="#DCC5A2" stroke-width="3"/>`);
  scene.innerHTML = `
    <defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop id="sk1" offset="0"/><stop id="sk2" offset="1"/></linearGradient></defs>
    <rect id="sky" x="-10" y="40" width="3000" height="210" fill="url(#skyG)"/>
    <circle id="sun" r="30" fill="#FFF0C2"/>
    <g id="city">${sky}</g>
    <g id="world1">
      <path d="M${wallL} -500H${wallR}V340H${wallL}Z${holes}" fill="#FBF3E4" fill-rule="evenodd"/>
      <rect x="${wallL}" y="268" width="${wallR - wallL}" height="72" fill="#EBDCC4"/>
      <path d="M${wallL} 268H${wallR}" class="ln thin"/>
      ${frames}${posters.join('')}${lamps.join('')}
      <rect x="${wallL}" y="338" width="${wallR - wallL}" height="600" fill="#F0DFC3"/>
      <path d="M${wallL} 338H${wallR}" class="ln"/>${planks.join('')}
      <rect x="${wallL}" y="338" width="${wallR - wallL}" height="58" fill="#C7D8DB"/><path d="M${wallL} 397H${wallR}" class="ln thin" opacity=".5"/>
    </g>
    <g id="bubs"></g><path id="coneB" fill="#FFD766" opacity="0"/><path id="coneS" fill="#8FC1D6" opacity="0"/>
    <g id="bossG">${shadow(46)}<g class="body">${mascot({ ...BOSS, dir: 'back' })}</g><g class="mark"></g></g>
    ${g.senior ? `<g id="seniorG">${shadow(36)}<g class="body">${mascot({ ...SENIOR, dir: 'back' })}</g><g class="mark"></g></g>` : ''}
    <g id="world2">${g.props.map((p, k) => p.layer === 'back' ? `<g id="p${k}" transform="translate(${f1(p.x)} ${p.y})">${p.art}</g>` : '').join('')}</g>
    <g id="heroG"><g class="shadowg">${shadow(32)}</g><g class="body">${mascot(HERO)}<g id="paper" display="none">${box(6, -44, 30, 22, '#FFF', 3)}${line('M12 -37h18M12 -30h12', 'ln nf', 'style="stroke-width:2;opacity:.6"')}</g><g id="docs"></g><g id="load" display="none">${box(4, -50, 46, 38, '#E3C39C', 5)}${line('M27 -49v12', 'ln nf thin')}</g></g></g>
    <g id="world3">${g.props.map((p, k) => p.layer === 'front' ? `<g id="p${k}" transform="translate(${f1(p.x)} ${p.y})">${p.art}</g>` : '').join('')}<g id="fxs"></g></g>
    <rect id="dusk" x="-10" y="-600" width="4000" height="2000" fill="#EE8A4A" opacity="0" style="mix-blend-mode:multiply" pointer-events="none"/>`.replace(/(\.\d)00"/g, '$1"');

  g.props.forEach((p, k) => { p.el = $('p' + k); p.vis = true; });
  items.forEach((it) => { it.el = it.p.el.querySelector('.mis'); });
  $('bubs').innerHTML = items.map((it, k) => `<g transform="translate(${f1(it.x)} 292)"><g class="bub" id="b${k}">${blob(0, 0, 19, 18, '#FFFBF2')}${P('M-5 16L0 25L6 16Z', '#FFFBF2')}<rect x="-8" y="10" width="16" height="7" fill="#FFFBF2"/>${it.m.hold ? drop(0, 1, 1.5) : heart(0, 1, 1)}</g></g>`).join('');
  const q = (s) => scene.querySelector(s);
  g.el = {
    w1: $('world1'), w2: $('world2'), w3: $('world3'), bubs: $('bubs'), city: $('city'), sun: $('sun'), sk1: $('sk1'), sk2: $('sk2'), dusk: $('dusk'),
    hero: $('heroG'), heroB: q('#heroG .body'), heroM: q('#heroG .mas'), fL: q('#heroG .fL'), fR: q('#heroG .fR'), paper: $('paper'), load: $('load'), lit: scene.querySelectorAll('.lit')
  };
  for (const w of [g.boss, g.senior]) if (w) {
    const r = $(w.kind + 'G');
    w.el = r; w.body = r.querySelector('.body'); w.mas = r.querySelector('.mas'); w.face = r.querySelector('.face'); w.mark = r.querySelector('.mark');
    w.cone = $(w.kind === 'boss' ? 'coneB' : 'coneS'); w.shown = '';
  }
}

/* ---------- 演出 ---------- */
function fx(x, y, inner, long) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  e.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`);
  e.innerHTML = `<g class="fx${long ? ' long' : ''}">${inner}</g>`;
  $('fxs').appendChild(e);
  setTimeout(() => e.remove(), long ? 2150 : 1550);
}
function bits(x, y, kind, n = 9) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  e.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`);
  const art = { note: () => note(0, 0, pick(['#5F86A0', '#A9BF9C', '#E9A9A0'])), heart: () => heart(0, 0, rnd(.7, 1.1)), mix: () => pick([spark(0, 0, rnd(7, 12)), heart(0, 0, .8), note(0, 0)]) };
  e.innerHTML = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, r = rnd(48, 88);
    return `<g class="bit" style="--dx:${f1(Math.cos(a) * r)}px;--dy:${f1(Math.sin(a) * r * .8 - 25)}px">${i % 2 ? spark(0, 0, rnd(7, 12)) : art[kind]()}</g>`;
  }).join('');
  $('fxs').appendChild(e);
  setTimeout(() => e.remove(), 1100);
}
const label = (s, size = 21, c = '') => T(0, 0, s, size, c ? `style="fill:${c}"` : '');
const stampLabel = (s) => { const w = s.length * 20 + 26; return `<g transform="rotate(-7)">${box(-w / 2, -21, w, 34, '#FFFBF2', 9, 'ln', 'style="stroke:#C9625A"')}<text y="4" font-size="19" text-anchor="middle" style="fill:#C9625A;stroke:none">${s}</text></g>`; };

const docStack = (n) => Array.from({ length: n }, (_, i) => box(-24 + (i % 2 ? 4 : -2), -108 - i * 10, 46, 10, i % 2 ? '#F6EBD8' : '#FFF', 3)).join('');
const score = () => g.pts + g.close * THRILL_PT;
function drawCard(fresh = -1, hit = false) {
  const good = g.pts >= GOOD_PT;
  $('stampCard').innerHTML = g.items.map((_, k) => `<svg viewBox="-16 -14 32 28" class="${k < g.helped.length ? 'got' : ''}${k === fresh ? ' new' : ''}" aria-hidden="true"><path class="h" d="M0 11C-17 0 -13 -13 -5.5 -12Q-1 -11 0 -6Q1 -11 5.5 -12C13 -13 17 0 0 11Z"/></svg>`).join('') +
    `<b>${score()}点</b><span class="mood${hit ? ' hit' : ''}">残業書類<i class="sheets">${Array.from({ length: MAX_DOC }, (_, i) => `<i class="${i < g.docs ? 'on' : ''}"></i>`).join('')}</i></span>` +
    `<span class="mood${good ? ' good' : ''}">部長 ${good ? '♪' : '…'}</span>`;
}

/* ---------- お手伝い ---------- */
function award(it, x) {
  const was = g.pts;
  g.pts += it.m.pt; g.helped.push(it.id);
  if (it.m.variants) g.variantDiary = it.m.diary;
  it.told = it.m;
  Sound.help();
  bits(x, 400, it.m.fx || 'mix', 11);
  fx(x, 338, it.m.stamp ? stampLabel(it.m.say) : label(it.m.say, 22), true);
  fx(x, 300, label(`+${it.m.pt}pt!`, 27, '#D8642F'), true);
  drawCard(g.helped.length - 1);
  if (was < GOOD_PT && g.pts >= GOOD_PT) setTimeout(() => { if (g && g.mode === 'play') hint('徳がたまった！ 部長が味方に♪', 2); }, 700);
}
function finishItem(it) {
  it.done = true;
  it.el.classList.add('done');
  $('b' + g.items.indexOf(it)).setAttribute('display', 'none');
  const who = it.el.querySelector('.who .mas');
  if (who) { who.dataset.mood = 'happy'; who.classList.remove('shake'); who.querySelector('.up').classList.add('hop'); }
  input.act = false;
  Sound.pop();
  if (it.m.carry) { g.carry = { it, left: 170 }; fx(it.x, 330, label('よいしょ…')); }
  else award(it, it.x);
}
function pressAct() {
  if (!g || g.mode !== 'play' || g.freeze > 0 || !g.near) return;
  g.started = true;
  if (g.near.m.hold) { input.act = true; return; }
  g.busyT = .3;
  if (!seen()) finishItem(g.near);
}

/* ---------- 視線 ---------- */
const watchers = () => (g.senior ? [g.boss, g.senior] : [g.boss]);
const seen = () => watchers().find((w) => w.s === 'look' && w.age > GRACE);
function stepWatcher(w, dt) {
  w.t -= dt; w.age = (w.age || 0) + dt;
  if (w.t > 0) return;
  w.age = 0;
  if (w.s === 'away') {
    w.s = 'warn'; w.t = rnd(...w.cfg.warn);
    w.kind === 'boss' ? Sound.warn() : Sound.warnSenior();
  } else if (w.s === 'warn') { w.s = 'look'; w.t = rnd(...w.cfg.look); w.checked = false; }
  else {
    w.s = 'away'; w.t = rnd(...w.cfg.away);
    // 二度見：安心して歩きだしたところを、もう一度（合図は必ず出る）
    if (w.cfg.again && !w.twice && Math.random() < w.cfg.again) { w.t = .55; w.twice = true; } else w.twice = false;
  }
}

function hint(s, sec = 0) { $('hint').textContent = s; if (g) g.hintT = sec || Infinity; }

function tick(dt) {
  if (!g) return;
  if (g.mode === 'approach') { approach(dt); return; }
  if (g.mode !== 'play') return;

  // 先輩の立ち話
  if (g.freeze > 0) {
    g.freeze -= dt; g.t += dt;
    if (g.freeze <= 0) {
      g.extra += 3;
      Object.assign(g.senior, { s: 'away', t: rnd(5, 7), age: 0 });
      Object.assign(g.boss, { s: 'away', t: rnd(2.5, 3.5), age: 0 });
      fx(g.x + 20, 330, label('じゃあ、またね〜！ +3分', 19), true);
    }
    return;
  }

  g.t += dt; g.busyT -= dt; g.hintT -= dt;
  if (g.hintT <= 0) { $('hint').textContent = ''; g.hintT = Infinity; }

  // 近くのお手伝い
  const near = g.carry ? null : g.items.find((it) => !it.done && Math.abs(it.x - g.x) < NEAR) || null;
  if (near !== g.near) { g.near = near; input.act = false; }

  // お手伝い中は足を止める
  const helping = !!(input.act && g.near && g.near.m.hold);
  g.moving = holding() && !helping;
  if (g.moving) g.started = true;

  // 電話（金曜）：鳴ると部長がすぐ振り向く
  g.phoneT -= dt;
  if (g.phoneT <= 0) {
    if (g.boss.s === 'away' && g.boss.t > .7) {
      Object.assign(g.boss, { t: .45 });
      g.phoneT = rnd(...g.st.phone);
      Sound.phone();
      fx(clamp(g.cam + view.w * .5, 0, 1e5), 275, G(0, 0, `<g class="ring3">${box(-24, -14, 48, 24, '#E9A9A0', 8)}${P('M-28 -14Q0 -36 28 -14L20 -6Q0 -20 -20 -6Z', '#C9625A')}</g>`) + T(0, 36, 'プルルル！', 21), true);
    } else g.phoneT = .6;
  }

  if (g.started) watchers().forEach((w) => stepWatcher(w, dt));

  if (helping) {
    const it = g.near, before = it.prog;
    it.prog += dt / it.m.hold;
    if (Math.floor(it.prog * 8) !== Math.floor(before * 8)) Sound.charge(it.prog);
  }
  if (g.moving) {
    const v = SPEED * (g.carry ? .62 : 1) * (1 - DOC_SLOW * g.docs);
    g.x += v * dt; g.walk += v * dt; g.stopT = 0;
    g.stepT -= dt;
    if (g.stepT <= 0) { Sound.step(); g.stepT = g.carry ? .4 : .27; }
    if (g.carry && (g.carry.left -= v * dt) <= 0) { const it = g.carry.it; g.carry = null; award(it, g.x); }
  } else { g.stopT += dt; g.stepT = 0; }

  // 見つかった？
  const eye = seen();
  if (eye && (g.moving || helping || g.busyT > .22)) { caught(eye); return; }
  if (eye && !eye.checked) {
    eye.checked = true;
    if (g.stopT < THRILL) {
      g.close++; g.combo++;
      Sound.safe(); bits(g.x, 440, 'mix', 6);
      fx(g.x + 10, 385, label(`ギリギリ！ +${THRILL_PT}`, 23, '#41667F') + (g.combo > 1 ? `<g transform="translate(0 25)">${label(`${g.combo}連続`, 17)}</g>` : ''));
      drawCard();
    } else g.combo = 0;
  }
  if (helping && g.near && g.near.prog >= 1) finishItem(g.near);

  if (g.x >= g.st.len) reachExit();
}

function caught(w) {
  input.act = false; g.moving = false;
  if (w.kind === 'senior') {
    g.talked++; g.freeze = 2.3;
    Sound.chat();
    fx(g.x + 60, 325, label(pick(['そういえばさ〜', 'ちょっと聞いてよ〜', '昨日のドラマがね〜']), 21), true);
    return;
  }
  g.mode = 'approach'; g.apT = 0; g.docs++; g.combo = 0;
  g.caught = g.docs < MAX_DOC ? 'strike' : g.pts >= GOOD_PT ? 'miokuri' : 'zangyo';
  $('hint').textContent = '';
  g.boss.s = 'look';
  Sound.gaan();
  $('play').classList.remove('hit'); void $('play').offsetWidth; $('play').classList.add('hit');
  drawCard(-1, true);
  if (g.caught === 'miokuri') setTimeout(() => Sound.happy(), 500);
  fx(g.x + 40, 352, g.docs < MAX_DOC ? stampLabel('見つかった！') : stampLabel('書類3枚…！'), true);
}
function approach(dt) {
  g.apT += dt;
  if (g.caught !== 'strike') { if (g.apT > 1.7) { g.mode = 'talk'; openTalk(); } return; }
  if (g.apT < 1.5) return;
  // 書類を1枚渡されて、つづきから
  const lost = Math.min(DOC_PT, g.pts);
  g.pts -= lost; g.extra += DOC_MIN; g.caught = null; g.mode = 'play'; g.apT = 0; g.backAt = g.t;
  Object.assign(g.boss, { s: 'away', t: rnd(2.2, 3.2), age: 0, twice: false });
  if (g.senior) Object.assign(g.senior, { s: 'away', t: rnd(4, 6), age: 0 });
  scene.insertBefore(g.boss.el, g.el.w2);
  fx(g.x + 78, 350, label('「これもお願い！」', 20) + `<g transform="translate(0 27)">${label(`${lost ? `徳 -${lost}　` : ''}+${DOC_MIN}分　足が重い…`, 18, '#B4463D')}</g>`, true);
  $('docs').innerHTML = docStack(g.docs);
  drawCard();
}
function reachExit() {
  if (g.carry) { const it = g.carry.it; g.carry = null; award(it, g.x); }
  g.x = g.st.len; g.mode = 'exit'; g.moving = false; g.near = null;
  watchers().forEach((w) => { w.s = 'away'; });
  Sound.pop();
  setTimeout(() => { if (g && g.mode === 'exit') openTimecard(); }, 550);
}

/* ---------- 描画 ---------- */
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const ramp = (cs, t) => { const p = clamp(t, 0, .9999) * (cs.length - 1), i = Math.floor(p); return mix(cs[i], cs[i + 1], p - i); };
const clockMin = () => START_MIN + g.t * MIN_PER_SEC + g.extra;

function render() {
  if (!g) return;
  const { el, st } = g, now = g.t;
  const px = Math.min(view.w * .25, 270);
  g.cam += (g.x - px - g.cam) * (g.camInit ? .2 : 1); g.camInit = true;
  const cam = g.cam, tr = `translate(${f1(-cam)} 0)`;
  el.w1.setAttribute('transform', tr); el.w2.setAttribute('transform', tr); el.w3.setAttribute('transform', tr); el.bubs.setAttribute('transform', tr);
  el.city.setAttribute('transform', `translate(${f1(-cam * .25)} 0)`);
  for (const p of g.props) { const v = p.x > cam - p.w - 40 && p.x < cam + view.w + p.w + 40; if (v !== p.vis) { p.vis = v; p.el.setAttribute('display', v ? 'inline' : 'none'); } }

  // 窓の外：定時に近づくほど夕焼けに
  const dusk = clamp((clockMin() - START_MIN) / (st.goal + 4), 0, 1);
  el.sk1.setAttribute('stop-color', ramp(['#A9D3E6', '#BCCBDD', '#D59AA0', '#8C7FA8'], dusk));
  el.sk2.setAttribute('stop-color', ramp(['#E4F1EE', '#FCE0AE', '#F6A765', '#EE8A5B'], dusk));
  el.sun.setAttribute('transform', `translate(${f1(view.w * .62)} ${f1(95 + dusk * 120)})`);
  el.sun.setAttribute('fill', ramp(['#FFF6D8', '#FFE09A', '#F9793F'], dusk));
  el.dusk.setAttribute('opacity', f1(dusk * 20) / 100);
  const lit = dusk > .55 ? 1 : 0;
  if (lit !== g.lit) { g.lit = lit; el.lit.forEach((e, i) => e.setAttribute('opacity', lit && i % 3 ? .9 : 0)); }

  // 主人公
  const hx = g.x - cam;
  const cover = !g.moving && !input.act && g.mode === 'play' && g.covers.find((c) => Math.abs(c - g.x) < 46);
  const hideTo = cover && g.stopT > .06 ? 1 : 0;
  g.hide = (g.hide || 0) + (hideTo - (g.hide || 0)) * .3;
  const ph = g.walk / 26, bounce = g.moving ? Math.abs(Math.sin(ph)) : 0;
  const breathe = g.moving ? 0 : Math.sin(now * 3) * .012;
  const land = g.moving ? 1 - bounce : (g.stopT < .16 ? 1 : 0);
  const sy = 1 + bounce * .06 - land * .07 - g.hide * .1 + breathe, sx = 2 - sy;
  el.hero.setAttribute('transform', `translate(${f1(hx)} ${f1(526 + g.hide * 32)})`);
  el.heroB.setAttribute('transform', `translate(0 ${f1(-bounce * 9)}) rotate(${g.moving ? f1(Math.sin(ph) * 3.5) : 0}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
  const s = g.moving ? Math.sin(ph) * 7 : 0;
  el.fL.setAttribute('transform', `translate(${f1(s)} ${f1(-Math.max(0, s) * .6)})`);
  el.fR.setAttribute('transform', `translate(${f1(-s)} ${f1(-Math.max(0, -s) * .6)})`);
  const helping = !!(input.act && g.near);
  el.paper.setAttribute('display', !g.moving && !g.carry && !helping && !cover && g.started && g.mode === 'play' && g.freeze <= 0 ? 'inline' : 'none');
  el.load.setAttribute('display', g.carry ? 'inline' : 'none');
  const looked = watchers().some((w) => w.s === 'look');
  let mood = 'normal';
  if (g.busyT > -.8 && g.helped.length && g.busyT < .3 || g.mode === 'exit' || g.caught === 'miokuri') mood = 'happy';
  if (helping || g.freeze > 0 || looked && g.mode === 'play' || g.caught === 'zangyo' || g.caught === 'strike') mood = 'worry';
  if (el.heroM.dataset.mood !== mood) el.heroM.dataset.mood = mood;
  el.heroM.classList.toggle('shake', helping || looked && g.mode === 'play');

  for (const it of g.items) {
    const m = it.el.querySelector('.shakeme');
    if (m && !it.done && !m.classList.contains('shake')) m.classList.add('shake');
  }

  // 部長・先輩
  drawWatcher(g.boss, hx + clamp(view.w * .3, 122, 330), 368, 1.27, hx);
  if (g.senior) drawWatcher(g.senior, hx + clamp(view.w * .62, 246, 640), 368, 1.02, hx);

  // 画面の数字とボタン
  const m = clockMin();
  const tx = hhmm(m);
  if (tx !== g.clockTx) { g.clockTx = tx; $('hudClock').textContent = tx; document.body.classList.toggle('late', Math.floor(m) > START_MIN + st.goal); }
  $('hudBar').style.transform = `scaleX(${clamp((g.x - 70) / (st.len - 70), 0, 1).toFixed(3)})`;
  const btn = $('actBtn'), show = !!g.near && g.mode === 'play' && g.freeze <= 0;
  if (btn.hidden === show) { btn.hidden = !show; $('hint').hidden = show; }
  if (show) {
    if (g.btnFor !== g.near) { g.btnFor = g.near; $('actLabel').textContent = g.near.m.act + (g.near.m.hold ? '\n（長押し）' : ''); }
    $('actRing').style.opacity = g.near.prog > 0 ? 1 : 0; $('actRing').style.strokeDashoffset = 100 - clamp(g.near.prog, 0, 1) * 100;
  }
  g.items.forEach((it, k) => { if (!it.done) { const b = $('b' + k); const o = it.x < g.x - NEAR ? .25 : 1; if (b.getAttribute('opacity') !== String(o)) b.setAttribute('opacity', o); } });
}

function drawWatcher(w, tx, ty, sc, hx) {
  let x = tx, y = ty, dir = 'back', mood = 'normal', look = 0, mark = '', flash = false;
  const walking = g.moving && w.s === 'away';
  if (w.s === 'warn') { dir = 'front'; look = 13; flash = true; mark = 'warn'; }
  if (w.s === 'look') { dir = 'front'; look = -9; mark = 'look'; }
  if (g.mode === 'approach' || g.mode === 'talk') {
    if (w.kind === 'boss') {
      const e = clamp(g.apT / .9, 0, 1), k = e * e * (3 - 2 * e);
      x = tx + (hx + 100 - tx) * k; y = ty + 146 * k;
      look = -9; mark = g.caught; mood = g.caught === 'miokuri' ? 'happy' : 'normal'; dir = 'front';
    } else { dir = 'back'; mark = ''; look = 0; flash = false; }
  }
  // 書類を渡した部長は、歩いて持ち場へもどる
  if (w.kind === 'boss' && g.mode === 'play' && g.t - g.backAt < .7) { const k = 1 - (g.t - g.backAt) / .7; x += (hx + 100 - tx) * k; y += 146 * k; }
  if (g.freeze > 0) {
    if (w.kind === 'senior') { const k = clamp((2.3 - g.freeze) / .4, 0, 1) * clamp(g.freeze / .35, 0, 1); x = tx + (hx + 95 - tx) * k; y = ty + 146 * k; mood = 'happy'; dir = 'front'; look = -8; mark = ''; }
    else { dir = 'back'; mark = ''; look = 0; flash = false; }
  }
  const hop = walking || (g.mode === 'approach' && g.apT < .9 && w.kind === 'boss') ? Math.abs(Math.sin((g.walk + g.t * 40 + (g.apT || 0) * 260) / 30)) : 0;
  const turn = w.s !== 'away' && w.age < .14 ? .07 : 0;
  w.el.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) scale(${sc})`);
  w.body.setAttribute('transform', `translate(0 ${f1(-hop * 5)}) scale(${(1 + turn - hop * .02).toFixed(3)} ${(1 - turn + hop * .03 + Math.sin(g.t * 2.4) * .008).toFixed(3)})`);
  const key = dir + mood + look + mark + flash;
  if (key !== w.shown) {
    w.shown = key;
    w.mas.dataset.dir = dir; w.mas.dataset.mood = mood; w.mas.classList.toggle('flash', flash);
    w.face.setAttribute('transform', `translate(${look} 0)`);
    const say = (s, c = INK) => `<g class="bub">${blob(0, -124, 19, 17, '#FFFBF2')}<text y="-116" font-size="24" text-anchor="middle" style="fill:${c}">${s}</text></g>`;
    w.mark.innerHTML = mark === 'warn' ? say('!', '#D8642F') : mark === 'look' ? T(0, -106, 'じー…', 18, 'class="outl"') : mark === 'miokuri' ? say('♪', '#41667F') : mark === 'zangyo' || mark === 'strike' ? say('？') : '';
    // 重なったときは手前に来た人を前へ出す
    if (g.mode === 'approach' && w.kind === 'boss') scene.insertBefore(w.el, g.el.hero);
  }
  const on = w.s === 'look' && g.mode === 'play' && g.freeze <= 0;
  w.cone.setAttribute('opacity', on ? .5 : w.s === 'warn' && g.freeze <= 0 ? .13 : 0);
  if (w.s !== 'away') w.cone.setAttribute('d', `M${f1(x - 14)} ${f1(y - 62 * sc)}L${f1(hx - 78)} 540Q${f1(hx)} 565 ${f1(hx + 78)} 540L${f1(x + 10)} ${f1(y - 58 * sc)}Z`);
  // 立ち話のあとは元の重なり順へ
  if (w.kind === 'senior') {
    const front = g.freeze > 0;
    if (front !== !!w.front) { w.front = front; scene.insertBefore(w.el, front ? g.el.hero : g.el.w2); }
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (g && document.body.dataset.screen === 'play') { tick(dt); render(); }
  requestAnimationFrame(loop);
}

/* =========================================================
   8. ラスト：部長との会話 / タイムカード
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
   9. 日記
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
  else if (g.close >= 2 && !g.caught) L.push('部長と目が合いそうになって、何度もギリギリで止まった。いつも見ていてくれる証拠だ。');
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
  return { rank, total, detail: `徳${g.pts} ＋ ギリギリ${g.close}回で${thrill} ＋ 早帰り${early}`, next };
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
   10. ホーム・コレクション・あそびかた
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
    ${G(395, 208, mascot({ ...BOSS, dir: 'back' }), '', 1.2)}${G(70, 226, DECOR.plant(), '', .95)}${G(492, 226, DECOR.shelf(), '', .95)}
    ${G(298, 236, `<g class="who">${mascot({ ...JUNIOR, mood: 'happy' })}</g>`, '', .85)}${heart(337, 142, 1)}
    ${G(180, 254, mascot({ ...HERO, mood: 'happy' }), '', 1.12)}${line('M92 222h18M84 238h20M96 252h12')}</svg>`;
  const sv = (s) => `<svg viewBox="0 0 104 78" aria-hidden="true">${s}</svg>`;
  $('howList').innerHTML = [
    [sv(G(56, 72, mascot(HERO), '', .62) + line('M8 40h13M5 52h15M10 64h10')), '画面を長押しで進む', '出口のタイムカードを目指そう。'],
    [sv(G(48, 76, mascot({ ...BOSS, look: 9, cls: 'flash' }), '', .66) + T(90, 26, '!', 24, 'style="fill:#D8642F"')), '光ったら、指をはなす！', `見つかると残業書類が1枚。${MAX_DOC}枚で残業確定！`],
    [sv(G(52, 74, mascot({ ...HERO, mood: 'worry', extra: docStack(1) }), '', .58) + spark(14, 24, 9) + spark(92, 40, 7)), 'ギリギリで止まると高得点', '振り向く直前まで粘ってみよう。'],
    [sv(G(34, 74, mascot({ ...HERO, mood: 'happy' }), '', .56) + G(80, 74, mascot({ ...JUNIOR, mood: 'happy' }), '', .5) + heart(58, 14, .9)), 'お手伝いで徳を積む', `オレンジのボタンで。徳が${GOOD_PT}ptあれば、いざという時に部長が助けてくれる♪`]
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
   11. 操作
   ========================================================= */
$('days').addEventListener('click', (e) => {
  const b = e.target.closest('.day'); if (!b || b.disabled) return;
  Sound.unlock();
  if (!save.told2) openHow(+b.dataset.i); else { startStage(+b.dataset.i); firstHint(); }
});
function firstHint() { hint(g.i === 0 ? '長押しで進む' : g.i === 1 ? '先輩の「!」にも注意' : '電話が鳴ったら、すぐ止まろう', g.i ? 3 : 0); }
$('howOk').onclick = () => $('howDlg').close();
$('howDlg').addEventListener('close', () => { save.told2 = true; store(); if (pending >= 0) { const i = pending; pending = -1; startStage(i); firstHint(); } });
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

const play = $('play'), act = $('actBtn');
play.addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('button')) return;
  Sound.unlock();
  input.pointers.add(e.pointerId);
  if (g && g.i === 0 && g.hintT === Infinity) hint('はなすと止まる', 2.5);
});
const release = (e) => { input.pointers.delete(e.pointerId); if (e.pointerId === actPointer) { input.act = false; actPointer = null; } };
let actPointer = null;
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
act.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); Sound.unlock(); actPointer = e.pointerId; pressAct(); });
play.addEventListener('contextmenu', (e) => e.preventDefault());

const MOVE = ['Space', 'ArrowRight', 'KeyD'], HELP = ['Enter', 'ArrowDown', 'KeyE'];
addEventListener('keydown', (e) => {
  // 長押しのキーリピートで、開いたばかりのボタンを押してしまわないように
  if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return; }
  if (document.body.dataset.screen !== 'play' || document.querySelector('dialog[open]')) return;
  const onBtn = document.activeElement && document.activeElement.closest('.hud button,.mute');
  if (onBtn && (e.code === 'Enter' || e.code === 'Space')) return;
  if (MOVE.includes(e.code)) { e.preventDefault(); Sound.unlock(); input.keys.add(e.code); if (g && g.i === 0 && g.hintT === Infinity) hint('はなすと止まる', 2.5); }
  if (HELP.includes(e.code) && !e.repeat) { e.preventDefault(); pressAct(); }
  if (e.code === 'KeyM') $('muteBtn').click();
});
addEventListener('keyup', (e) => { input.keys.delete(e.code); if (HELP.includes(e.code)) input.act = false; });
const letGo = () => { input.keys.clear(); input.pointers.clear(); input.act = false; };
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
addEventListener('resize', resize);

resize(); homeArt(); drawHome(); showMute();
requestAnimationFrame(loop);
