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
  // made：鳴いてできあがっている組の数
  const analyze = (list, made = 0) => {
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
      const m = Math.min(4, x.m + made), t = Math.min(x.t, 4 - m);
      // まだ1枚もない組の数が、余っている牌より多いときは、その分だけ遠い
      const seeds = x.g.filter(g => g.length === 1).length + x.t - t, empty = 5 - m - t - x.p;
      const shanten = 8 - 2 * m - t - x.p + Math.max(0, empty - seeds);
      if (!out || shanten < out.shanten) out = { shanten, groups: x.g };
    }
    if (made) return out;
    // 七対子の方が近ければそちらを使う
    const kinds = [...new Set(sort(list))], count = t => list.filter(x => x === t).length;
    const pairs = kinds.filter(t => count(t) > 1).length;
    const seven = 6 - pairs + Math.max(0, 7 - kinds.length);
    if (seven < out.shanten) {
      out = { shanten: seven, groups: kinds.flatMap(t => count(t) > 1 ? [[t, t], ...Array(count(t) - 2).fill([t])] : [[t]]) };
    }
    return out;
  };

  // ---- 役 ----
  // 前提：東場・自分は南家。役になる文字は東南白發中
  const isHonor = t => t[1] === 'z', isEnd = t => isHonor(t) || t[0] === '1' || t[0] === '9';
  const isYakuTile = t => isHonor(t) && '12567'.includes(t[0]);
  const HAN = { iipeikou: 1, sanshoku: 2, ittsu: 2, chanta: 2, chiitoi: 2, toitoi: 2, sanankou: 2, doukou: 2, honroutou: 2, shousangen: 2, honitsu: 3, chinitsu: 6, suuankou: 99, daisangen: 99 };

  // hand：アガリ牌を含む手の中の牌 / melds：鳴いた組 / 戻り値は役の名前の配列（なければ空）
  const yakuOf = ({ hand, melds = [], win, tsumo = false, riichi = false }) => {
    const all = [...hand, ...melds.flat()], closed = !melds.length, base = [];
    if (closed && riichi) base.push('riichi');
    if (closed && tsumo) base.push('tsumo');
    if (!all.some(isEnd)) base.push('tanyao');
    const suits = new Set(all.filter(t => !isHonor(t)).map(t => t[1]));
    if (suits.size === 1) base.push(all.some(isHonor) ? 'honitsu' : 'chinitsu');
    if (all.every(isEnd)) base.push('honroutou');
    let best = null, top = -1;
    for (const form of winForms(hand)) {
      if (form.length === 7) {
        best = [...base, 'chiitoi']; top = 0;
        continue;
      }
      const pair = form[form.length - 1], inner = form.slice(0, -1);
      // アガリ牌がどの組に入ったかで、ピンフと暗刻の数が変わる
      form.forEach((into, at) => {
        if (!into.includes(win)) return;
        const y = [...base], sets = [...inner, ...melds.map(sort)];
        const runs = sets.filter(g => g[0] !== g[1]), trips = sets.filter(g => g[0] === g[1]).map(g => g[0]);
        const has = (n, s) => runs.some(g => g[0] === n + s);
        if (trips.some(isYakuTile)) y.push('yakuhai');
        if (closed && runs.length === 4 && !isYakuTile(pair[0]) && at < inner.length
          && ((into[0] === win && into[2][0] !== '9') || (into[2] === win && into[0][0] !== '1'))) y.push('pinfu');
        if (closed && new Set(runs.map(g => g[0])).size < runs.length) y.push('iipeikou');
        if ([1, 2, 3, 4, 5, 6, 7].some(n => [...'mps'].every(s => has(n, s)))) y.push('sanshoku');
        if ([...'mps'].some(s => [1, 4, 7].every(n => has(n, s)))) y.push('ittsu');
        if ([1, 2, 3, 4, 5, 6, 7, 8, 9].some(n => [...'mps'].every(s => trips.includes(n + s)))) y.push('doukou');
        if (runs.length && [...sets, pair].every(g => g.some(isEnd))) y.push('chanta');
        const hidden = inner.filter((g, i) => g[0] === g[1] && (tsumo || i !== at)).length;
        if (hidden === 4) y.push('suuankou');
        else {
          if (trips.length === 4) y.push('toitoi');
          if (hidden === 3) y.push('sanankou');
        }
        const dragons = trips.filter(t => isHonor(t) && t[0] > 4).length;
        if (dragons === 3) y.push('daisangen');
        if (dragons === 2 && isHonor(pair[0]) && pair[0][0] > 4) y.push('shousangen');
        const han = y.reduce((sum, k) => sum + (HAN[k] || 1), 0);
        if (han > top) { top = han; best = y; }
      });
    }
    if (!best) return [];
    const big = best.filter(k => HAN[k] === 99);
    return big.length ? big : best;
  };

  // ---- 役まで考えたゴールまでの距離 ----
  // 鳴いていなければリーチが使えるので形だけでよい。鳴いたら、作りやすい役（役牌・タンヤオ・トイトイ）のどれかを通る道で測る
  const distance = (hand, melds = []) => {
    if (!melds.length) return { ...analyze(hand), plan: null };
    const made = melds.length, plans = [], count = t => hand.filter(x => x === t).length;
    if (melds.some(g => isYakuTile(g[0]))) plans.push({ ...analyze(hand, made), plan: 'yakuhai' });
    else for (const n of '12567') {
      const t = n + 'z', c = Math.min(3, count(t));
      const x = analyze(without(hand, Array(c).fill(t)), made + 1);
      plans.push({ shanten: x.shanten + 3 - c, groups: c ? [Array(c).fill(t), ...x.groups] : x.groups, plan: 'yakuhai', aim: t });
    }
    if (!melds.flat().some(isEnd)) {
      const x = analyze(hand.filter(t => !isEnd(t)), made);
      plans.push({ shanten: x.shanten, groups: [...x.groups, ...sort(hand.filter(isEnd)).map(t => [t])], plan: 'tanyao' });
    }
    if (melds.every(g => g[0] === g[1])) {
      const kinds = [...new Set(sort(hand))], m = made + kinds.filter(t => count(t) > 2).length, p = kinds.filter(t => count(t) === 2).length;
      plans.push({ shanten: 8 - 2 * m - Math.min(p, 5 - m), plan: 'toitoi',
        groups: kinds.flatMap(t => count(t) === 4 ? [[t, t, t], [t]] : [Array(count(t)).fill(t)]) });
    }
    // どの役にもつながらない鳴き方は、遠いものとして扱う
    if (!plans.length) return { ...analyze(hand, made), shanten: 9, plan: null };
    return plans.reduce((a, b) => b.shanten < a.shanten ? b : a);
  };

  // 捨てる牌のおすすめ。ゴールが遠のかず、役に立つ牌がいちばん多く残るもの。gone：見えている牌、ban：捨てられない牌
  const bestDiscard = (hand, melds, gone, ban = []) => {
    const seen = {};
    for (const t of [...hand, ...melds.flat(), ...gone]) seen[t] = (seen[t] || 0) + 1;
    const all = [...new Set(hand)].filter(t => !ban.includes(t)).map(t => { const rest = without(hand, [t]); return { t, rest, s: distance(rest, melds).shanten }; });
    if (!all.length) return null;
    const min = Math.min(...all.map(x => x.s));
    return all.filter(x => x.s === min).map(x => ({
      t: x.t, s: x.s, useful: ALL.reduce((sum, d) => sum + ((seen[d] || 0) < 4 && distance([...x.rest, d], melds).shanten < min ? 4 - (seen[d] || 0) : 0), 0)
    })).sort((a, b) => b.useful - a.useful)[0];
  };

  // 相手の捨て牌：手が遠のかない牌のうち、仲間のいない牌・端の牌から捨てる
  const rivalDiscard = hand => {
    const single = analyze(hand).groups.filter(g => g.length === 1).map(g => g[0]);
    const lonely = single.length ? single : analyze(hand).groups.filter(g => g.length === 2).flat();
    const worth = t => isHonor(t) ? (isYakuTile(t) ? 1 : 0) : 2 + Math.min(t[0] - 1, 9 - t[0]);
    return (lonely.length ? lonely : hand).reduce((a, b) => worth(b) < worth(a) ? b : a);
  };

  return { analyze, distance, bestDiscard, rivalDiscard, yakuOf, ALL, parse, sort, next, without, meldType, splitMelds, winForms, waits, explainWin };
})();
