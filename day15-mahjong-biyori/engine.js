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

  return { ALL, parse, sort, next, without, meldType, splitMelds, winForms, waits, explainWin };
})();
