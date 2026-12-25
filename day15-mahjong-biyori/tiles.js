// 麻雀牌の自作SVG。牌は "5m"（萬子）"5p"（筒子）"5s"（索子）"1z"〜"7z"（東南西北白發中）で表す
const Tiles = (() => {
  const BLUE = '#2f4f77', GREEN = '#3c7a4e', RED = '#b8433b', INK = '#2e2a28', IVORY = '#fffdf6';
  const KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const HONOR = ['', '東', '南', '西', '北', '白', '發', '中'];
  const YOMI = ['', 'トン', 'ナン', 'シャー', 'ペー', 'ハク', 'ハツ', 'チュン'];
  const SUIT = { m: '萬', p: '筒', s: '索' };

  const text = (s, x, y, size, color) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle" class="tile-kanji">${s}</text>`;

  // ---- 筒子 ----
  const dot = (x, y, r, c) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="none" stroke="${IVORY}" stroke-width="${r * .2}"/>`;
  const PIN = {
    2: [[30, 21, 13.5, GREEN], [30, 59, 13.5, BLUE]],
    3: [[16, 17, 11.5, BLUE], [30, 40, 11.5, RED], [46, 65, 11.5, GREEN]],
    4: [[17, 21, 12, BLUE], [43, 21, 12, GREEN], [17, 59, 12, GREEN], [43, 59, 12, BLUE]],
    5: [[14, 16, 11, BLUE], [46, 16, 11, GREEN], [30, 40, 11, RED], [14, 64, 11, GREEN], [46, 64, 11, BLUE]],
    6: [[17, 14, 11, GREEN], [43, 14, 11, GREEN], [17, 41, 11, RED], [43, 41, 11, RED], [17, 66, 11, RED], [43, 66, 11, RED]],
    7: [[13, 12, 8.5, GREEN], [30, 18, 8.5, GREEN], [49, 25, 8.5, GREEN], [18, 46, 9.8, RED], [42, 46, 9.8, RED], [18, 68, 9.8, RED], [42, 68, 9.8, RED]],
    8: [11, 30, 49, 68].flatMap(y => [[18, y, 9, BLUE], [42, y, 9, BLUE]]),
    9: [[14, GREEN], [40, RED], [66, BLUE]].flatMap(([y, c]) => [[11, y, 9.2, c], [30, y, 9.2, c], [49, y, 9.2, c]])
  };
  const onePin = () => {
    let petals = '';
    for (let i = 0; i < 12; i++) petals += `<ellipse cx="30" cy="22.500" rx="3" ry="5.500" fill="${IVORY}" transform="rotate(${i * 30} 30 40)"/>`;
    return `<circle cx="30" cy="40" r="26" fill="${GREEN}"/>${petals}<circle cx="30" cy="40" r="11" fill="${RED}"/><circle cx="30" cy="40" r="5" fill="${IVORY}"/>`;
  };

  // ---- 索子 ----
  const stick = (x, y, h, c, rot = 0, w = 9) => {
    const t = y - h / 2;
    return `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - w / 2}" y="${t}" width="${w}" height="${h / 2 - .8}" rx="${w * .42}" fill="${c}"/>` +
      `<rect x="${x - w / 2}" y="${y + .8}" width="${w}" height="${h / 2 - .8}" rx="${w * .42}" fill="${c}"/>` +
      `<path d="M${x} ${t + 3.500}V${y - 4}M${x} ${y + 4}V${y + h / 2 - 3.500}" stroke="${IVORY}" stroke-width="1.500" stroke-linecap="round"/></g>`;
  };
  const SOU = {
    2: [[30, 21, 32, GREEN], [30, 59, 32, BLUE]],
    3: [[30, 21, 32, GREEN], [16, 59, 32, BLUE], [44, 59, 32, BLUE]],
    4: [[16, 21, 32, BLUE], [44, 21, 32, GREEN], [16, 59, 32, GREEN], [44, 59, 32, BLUE]],
    5: [[12, 21, 32, GREEN], [48, 21, 32, BLUE], [30, 40, 32, RED], [12, 59, 32, BLUE], [48, 59, 32, GREEN]],
    6: [12, 30, 48].flatMap(x => [[x, 21, 32, GREEN], [x, 59, 32, BLUE]]),
    7: [[30, 13, 23, RED], ...[12, 30, 48].flatMap(x => [[x, 40, 23, GREEN], [x, 67, 23, BLUE]])],
    8: [[8, 20, 32, GREEN], [52, 20, 32, GREEN], [22, 20, 29, GREEN, -32], [38, 20, 29, GREEN, 32],
        [8, 60, 32, BLUE], [52, 60, 32, BLUE], [22, 60, 29, BLUE, 32], [38, 60, 29, BLUE, -32]],
    9: [13, 40, 67].flatMap(y => [[11, y, 23, GREEN], [30, y, 23, RED], [49, y, 23, BLUE]])
  };
  // 一索は小鳥
  const oneSou = () =>
    `<path d="M22 50C12 58 9 68 10 76M25 53C18 61 17 69 19 77M29 54C26 62 26 69 29 76" stroke="${GREEN}" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `<path d="M36 56V71M43 53V69M32 72H40M39 70H47" stroke="${RED}" stroke-width="2.600" stroke-linecap="round"/>` +
    `<path d="M15 47C15 32 28 30 32 20C35 10 50 10 51 22C52 32 53 38 48 47C41 60 16 62 15 47Z" fill="${GREEN}"/>` +
    `<path d="M20 45C24 36 34 36 40 42C37 53 24 54 20 45Z" fill="${BLUE}" stroke="${IVORY}" stroke-width="1.800"/>` +
    `<path d="M50 19L59 23L50 27Z" fill="${RED}"/><path d="M36 13C34 8 35 5 37 3M41 11C41 7 42 5 45 3" stroke="${RED}" stroke-width="2.600" stroke-linecap="round" fill="none"/>` +
    `<circle cx="43" cy="21" r="3.600" fill="${IVORY}"/><circle cx="44" cy="21" r="1.900" fill="${INK}"/>`;

  const art = (n, s) => {
    if (s === 'm') return text(KANJI[n], 30, 37, 37, INK) + text('萬', 30, 75, 35, RED);
    if (s === 'p') return n === 1 ? onePin() : PIN[n].map(a => dot(...a)).join('');
    if (s === 's') return n === 1 ? oneSou() : SOU[n].map(([x, y, h, c, rot]) => stick(x, y, h, c, rot, n < 5 ? 13 : n < 7 ? 11 : 9)).join('');
    if (n === 5) return `<rect x="7" y="8" width="46" height="64" rx="5" fill="none" stroke="#8ba0b8" stroke-width="3"/><rect x="13" y="14" width="34" height="52" rx="2" fill="none" stroke="#8ba0b8" stroke-width="1.300"/>`;
    return text(HONOR[n], 30, 59, 54, n === 6 ? GREEN : n === 7 ? RED : INK);
  };

  let numbers = true;
  const name = t => t[1] === 'z' ? HONOR[t[0]] : t[0] + SUIT[t[1]];
  const svg = t => {
    const n = +t[0], s = t[1], num = numbers && s !== 'z';
    const face = num
      ? `<text x="3" y="14" font-size="17" class="tile-num" fill="${{ m: RED, p: BLUE, s: GREEN }[s]}">${n}</text><g transform="translate(9 13.500) scale(.82)">${art(n, s)}</g>`
      : `<g transform="translate(2.400 3.200) scale(.92)">${art(n, s)}</g>`;
    return `<svg viewBox="0 0 60 80" aria-hidden="true">${face}</svg>`;
  };
  const html = (t, cls = '') => `<span class="tile ${cls}" role="img" aria-label="${name(t)}">${svg(t)}</span>`;

  return { svg, html, name, yomi: t => YOMI[t[0]], setNumbers: v => { numbers = v; } };
})();
