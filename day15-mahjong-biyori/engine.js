// 牌の並びから、面子・アガリ形・待ち牌を求めるロジック
const Engine = (() => {
  const SUITS = 'mpsz';
  const ALL = [...'mps'].flatMap(s => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => n + s)).concat([1, 2, 3, 4, 5, 6, 7].map(n => n + 'z'));

  // "123m 55z" → ['1m','2m','3m','5z','5z']
  const parse = str => [...str.matchAll(/(\d+)([mpsz])/g)].flatMap(m => [...m[1]].map(n => n + m[2]));
  const order = t => SUITS.indexOf(t[1]) * 10 + +t[0];
  const sort = list => [...list].sort((a, b) => order(a) - order(b));
  const next = (t, d) => (+t[0] + d) + t[1];

  const without = (list, remove) => {
    const rest = [...list];
    for (const t of remove) {
      const i = rest.indexOf(t);
      if (i < 0) return null;
      rest.splice(i, 1);
    }
    return rest;
  };

  // 3枚の種類：'run'（順子）/ 'triplet'（刻子）/ null
  const meldType = three => {
    const [a, b, c] = sort(three);
    if (a === b && b === c) return 'triplet';
    if (a[1] !== 'z' && b === next(a, 1) && c === next(a, 2)) return 'run';
    return null;
  };

  // すべて面子に分ける分け方を列挙する
  const splitMelds = list => {
    if (!list.length) return [[]];
    const s = sort(list), a = s[0], out = [];
    const tries = [[a, a, a]];
    if (a[1] !== 'z' && +a[0] <= 7) tries.push([a, next(a, 1), next(a, 2)]);
    for (const m of tries) {
      const rest = without(s, m);
      if (rest) for (const tail of splitMelds(rest)) out.push([m, ...tail]);
    }
    return out;
  };

  // アガリ形（4面子1雀頭 または 七対子）の分け方を列挙する
  const winForms = list => {
    const out = [], kinds = [...new Set(sort(list))];
    for (const t of kinds) {
      const rest = without(list, [t, t]);
      if (rest) for (const melds of splitMelds(rest)) out.push([...melds, [t, t]]);
    }
    if (!out.length && list.length === 14 && kinds.length === 7 && kinds.every(t => list.filter(x => x === t).length === 2)) {
      out.push(kinds.map(t => [t, t]));
    }
    return out;
  };

  const waits = hand => ALL.filter(t => hand.filter(x => x === t).length < 4 && winForms([...hand, t]).length);

  // アガリ牌がどの組を完成させたか。両面で説明できる分け方を優先する
  const explainWin = (hand, win) => {
    let best = null;
    for (const groups of winForms([...hand, win])) {
      groups.forEach((g, i) => {
        if (!g.includes(win)) return;
        const type = meldType(g), pos = g.indexOf(win);
        let rank = 1;
        if (type === 'run') rank = pos === 1 || (pos === 2 && g[0][0] === '1') || (pos === 0 && g[2][0] === '9') ? 2 : 4;
        else if (type === 'triplet') rank = 3;
        if (!best || rank > best.rank) best = { rank, groups, index: i };
      });
    }
    return best;
  };

  // ---- ゴールまでの距離（シャンテン数）----
  // 1種類分の牌を、完成した組 m・ペア p ごとに「あと1枚の組 t」が最多になるよう分ける。g は分け方
  const memo = new Map();
  const suitTable = (c, suit) => {
    const key = suit + c.join('');
    if (memo.has(key)) return memo.get(key);
    const best = {}, i = c.findIndex(n => n > 0);
    if (i < 0) best['0,0'] = { m: 0, p: 0, t: 0, g: [] };
    else {
      const id = k => (k + 1) + suit, num = suit !== 'z';
      const use = (idx, m, p, t) => {
        const rest = [...c];
        for (const k of idx) if (!(rest[k]-- > 0)) return;
        for (const x of Object.values(suitTable(rest, suit))) {
          const y = { m: x.m + m, p: x.p + p, t: x.t + t, g: [idx.map(id), ...x.g] };
          if (y.p > 1) continue;
          const k = y.m + ',' + y.p;
          if (!best[k] || y.t > best[k].t) best[k] = y;
        }
      };
      use([i, i, i], 1, 0, 0);
      if (num && i < 7) use([i, i + 1, i + 2], 1, 0, 0);
      use([i, i], 0, 1, 0);
      use([i, i], 0, 0, 1);
      if (num && i < 8) use([i, i + 1], 0, 0, 1);
      if (num && i < 7) use([i, i + 2], 0, 0, 1);
      use([i], 0, 0, 0);
    }
    memo.set(key, best);
    return best;
  };

  // shanten：-1 アガリ / 0 あと1枚 / 1 あと2枚… groups：いちばんゴールに近い分け方
  const analyze = list => {
    let mix = [{ m: 0, p: 0, t: 0, g: [] }];
    for (const suit of SUITS) {
      const c = Array(suit === 'z' ? 7 : 9).fill(0);
      for (const t of list) if (t[1] === suit) c[t[0] - 1]++;
      const next = {};
      for (const a of mix) for (const b of Object.values(suitTable(c, suit))) {
        if (a.p + b.p > 1) continue;
        const y = { m: a.m + b.m, p: a.p + b.p, t: a.t + b.t, g: [...a.g, ...b.g] }, k = y.m + ',' + y.p;
        if (!next[k] || y.t > next[k].t) next[k] = y;
      }
      mix = Object.values(next);
    }
    let out = null;
    for (const x of mix) {
      const shanten = 8 - 2 * x.m - Math.min(x.t, 4 - x.m) - x.p;
      if (!out || shanten < out.shanten) out = { shanten, groups: x.g };
    }
    // 七対子の方が近ければそちらを使う
    const kinds = [...new Set(sort(list))], count = t => list.filter(x => x === t).length;
    const pairs = kinds.filter(t => count(t) > 1).length;
    const seven = 6 - pairs + Math.max(0, 7 - kinds.length);
    if (seven < out.shanten) {
      out = { shanten: seven, groups: kinds.flatMap(t => count(t) > 1 ? [[t, t], ...Array(count(t) - 2).fill([t])] : [[t]]) };
    }
    return out;
  };

  // 14枚から捨てる牌のおすすめ。ゴールが遠のかず、役に立つ牌がいちばん多く残るもの
  const bestDiscard = (hand, river) => {
    const seen = t => hand.filter(x => x === t).length + river.filter(x => x === t).length;
    const all = [...new Set(hand)].map(t => { const rest = without(hand, [t]); return { t, rest, s: analyze(rest).shanten }; });
    const min = Math.min(...all.map(x => x.s));
    return all.filter(x => x.s === min).map(x => ({
      t: x.t, useful: ALL.reduce((sum, d) => sum + (seen(d) < 4 && analyze([...x.rest, d]).shanten < min ? 4 - seen(d) : 0), 0)
    })).sort((a, b) => b.useful - a.useful)[0];
  };

  // 鳴かずに自分で引いてアガったときの役（このアプリで扱う役だけ）
  const tsumoYaku = (hand, win, riichi) => {
    const all = [...hand, win], honorYaku = t => '12567'.includes(t[0]) && t[1] === 'z';
    const base = [...(riichi ? ['riichi'] : []), 'tsumo'];
    if (all.every(t => t[1] !== 'z' && t[0] > 1 && t[0] < 9)) base.push('tanyao');
    let best = [];
    for (const g of winForms(all)) {
      const y = [...base], runs = g.filter(x => meldType(x) === 'run'), pair = g[g.length - 1];
      if (g.length === 7) y.push('chiitoi');
      else {
        if (g.some(x => x.length === 3 && x[0] === x[1] && honorYaku(x[0]))) y.push('yakuhai');
        if (!runs.length) y.push('suuankou');
        if (runs.length === 4 && !honorYaku(pair[0]) && runs.some(x => (x[0] === win && x[2][0] !== '9') || (x[2] === win && x[0][0] !== '1'))) y.push('pinfu');
      }
      if (y.length > best.length) best = y;
    }
    return best;
  };

  return { analyze, bestDiscard, tsumoYaku, ALL, parse, sort, next, without, meldType, splitMelds, winForms, waits, explainWin };
})();
