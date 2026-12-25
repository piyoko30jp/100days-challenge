(() => {
  const { parse, sort, without, meldType, waits, explainWin, analyze, bestDiscard, tsumoYaku } = Engine;
  const $ = (s, el = document) => el.querySelector(s);
  const main = $('#main');
  const KEY = 'mahjong-biyori-v1', SET = 5;
  const BANK = { 1: PUZZLES, 2: HANDS, 3: WAITS };

  // ---- 記録 ----
  // best：最高正解数 / miss：復習する問題 "ステップ:id" / recent：前回出した問題
  const store = Object.assign({ best: {}, miss: [], recent: {}, solo: { wins: 0 }, sound: true, nums: true }, (() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* 保存できない環境でも遊べる */ } };

  // ---- 効果音 ----
  const Sound = (() => {
    let ctx;
    const note = (freq, at, len, vol, type = 'sine') => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + len + .02);
    };
    const play = fn => {
      if (!store.sound) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        fn();
      } catch { /* 音が出せない環境では無音 */ }
    };
    const pluck = (f, at) => { note(f, at, .7, .09, 'triangle'); note(f * 2, at, .3, .025); };
    return {
      tap: () => play(() => { note(1150, 0, .05, .07, 'triangle'); note(420, 0, .07, .08); }),
      ok: () => play(() => { pluck(587.33, 0); pluck(880, .11); }),
      ng: () => play(() => { note(293.66, 0, .28, .07, 'triangle'); note(246.94, .13, .4, .06, 'triangle'); }),
      end: () => play(() => [587.33, 659.25, 880, 1174.66].forEach((f, i) => pluck(f, i * .13)))
    };
  })();

  // ---- 小道具 ----
  const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const tile = Tiles.html, name = Tiles.name;
  const names = list => list.map(name).join('・');
  const isRun = g => meldType(g) === 'run';
  const groupLabel = g => g.length === 2 ? 'ペア' : isRun(g) ? '続き番号' : '同じ3枚';
  const MARU = '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="10"/></svg>';
  const SANKAKU = '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 5 24 23H4z" stroke-linejoin="round"/></svg>';

  const stamp = best => {
    if (best === undefined) return '<svg class="stamp empty" viewBox="0 0 60 60" role="img" aria-label="まだ遊んでいません"><circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 5"/></svg>';
    const full = best === SET;
    let ring = '<circle cx="30" cy="30" r="25" fill="none" stroke="currentColor" stroke-width="2.500"/>';
    if (full) {
      ring = '';
      for (let i = 0; i < 8; i++) ring += `<path d="M22 11A8.500 8.500 0 0 1 38 11" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" transform="rotate(${i * 45} 30 30)"/>`;
    }
    return `<svg class="stamp" viewBox="0 0 60 60" role="img" aria-label="ベスト ${best}問正解${full ? '・満点' : ''}"><g transform="rotate(-8 30 30)">${ring}<text x="30" y="${full ? 35 : 28}">${full ? '満点' : best >= 3 ? 'クリア' : '練習中'}</text>${full ? '' : `<text x="30" y="44" style="font-size:13px">${best}/${SET}</text>`}</g></svg>`;
  };

  const soloStamp = () => store.solo.wins
    ? `<svg class="stamp" viewBox="0 0 60 60" role="img" aria-label="${store.solo.wins}回アガリ"><g transform="rotate(-8 30 30)"><circle cx="30" cy="30" r="25" fill="none" stroke="currentColor" stroke-width="2.500"/><text x="30" y="28" style="font-size:13px">アガリ</text><text x="30" y="44" style="font-size:13px">${store.solo.wins}回</text></g></svg>` : stamp();

  // ---- 出題 ----
  const pick = (list, n, step) => {
    const seen = store.recent[step] || [];
    return shuffle(list).sort((a, b) => seen.includes(a.id) - seen.includes(b.id)).slice(0, n);
  };
  const mastered = step => store.best[step] === SET;
  const newSet = step => {
    const lv = n => pick(BANK[step].filter(q => q.lv === n), 1, step);
    let list;
    if (step === 2) {
      const pool = HANDS.filter(h => mastered(2) || !h.hard), judge = pool.filter(h => !h.vs);
      const none = pick(judge.filter(h => !h.yaku), 2, 2), yes = pick(judge.filter(h => h.yaku), 1, 2);
      const j = shuffle([...none, ...yes]), v = pick(pool.filter(h => h.vs), 2, 2);
      list = [j[0], v[0], j[1], v[1], j[2]];
    } else if (step === 3 && !mastered(3)) {
      // 満点をとるまでは、基本の待ちだけを出す
      const [a, b] = pick(BANK[3].filter(q => q.lv === 1), 2, 3);
      list = [a, ...lv(2), ...lv(3), b, ...lv(4)];
    } else list = [1, 2, 3, 4, 5].flatMap(lv);
    store.recent[step] = list.map(q => q.id);
    save();
    return list.map(q => ({ step, id: q.id }));
  };

  // 萬子・筒子・索子（ステップ3は数字の左右も）を入れ替えて、同じ問題でも見た目を変える
  const remap = flip => {
    const to = shuffle([...'mps']), map = { m: to[0], p: to[1], s: to[2] };
    return t => t[1] === 'z' ? t : (flip ? 10 - t[0] : t[0]) + map[t[1]];
  };

  const build = ({ step, id }) => {
    const src = BANK[step].find(q => q.id === id);
    const re = remap(step === 3 && Math.random() < .5);
    const tiles = s => parse(s).map(re);
    const q = { step, id, src, done: false, ok: true };
    if (step === 1) {
      q.n = src.n || 1;
      q.pool = shuffle(tiles(src.t)).map(t => ({ t, used: false }));
      q.boxes = Array.from({ length: q.n }, () => []);
      q.at = 0; q.note = ''; q.warn = false; q.hint = -1;
    } else if (step === 2) {
      q.sets = src.sets.map(tiles);
      q.win = re(src.win[1]);
      q.open = src.open || [];
      const closed = q.sets.flatMap((g, i) => q.open.includes(i) ? [] : g);
      q.hand = sort(without(closed, [q.win]));
      q.choices = src.vs
        ? shuffle([src.yaku, src.vs]).map(k => ({ key: k, label: YAKU[k], sub: YAKU_SHORT[k] }))
        : [{ key: 'yes', label: '役がある', sub: 'アガれる' }, { key: 'no', label: '役がない', sub: 'アガれない' }];
      q.split = !mastered(2);
      q.right = src.vs ? src.yaku : src.yaku ? 'yes' : 'no';
    } else {
      q.hand = sort(tiles(src.t));
      q.waits = waits(q.hand);
      q.choices = waitChoices(q);
      q.sel = []; q.show = 0;
      q.split = !mastered(3);
    }
    return q;
  };

  // 当たり牌に、まぎらわしい近くの牌と手牌の牌を足して6枚にする
  const waitChoices = q => {
    const near = q.waits.flatMap(w => w[1] === 'z'
      ? [1, 2, 3, 4, 5, 6, 7].map(n => n + 'z')
      : [-3, -2, -1, 1, 2, 3].map(d => +w[0] + d).filter(n => n > 0 && n < 10).map(n => n + w[1]));
    const wrong = [...new Set([...shuffle(near), ...shuffle(q.hand)])].filter(t => !q.waits.includes(t));
    return sort([...q.waits, ...wrong.slice(0, 6 - q.waits.length)]);
  };

  // ---- 画面 ----
  const sessions = {};            // 遊びかけのセット（ナビで移動しても続きから）
  let view = 0, cur = null;       // cur：表示中のセッション

  const setTab = (n, title) => {
    view = n;
    document.querySelectorAll('.tabs button').forEach(b => +b.dataset.go === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    $('#topTitle').textContent = title;
  };
  const show = html => { main.innerHTML = html; main.scrollTop = 0; };

  const SCENE = () => {
    const t = (x, y, r, id) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-1" y="6" width="62" height="82" rx="8" fill="#7f9667"/><rect width="60" height="80" rx="7" fill="#fffdf6" stroke="#cfc3a8"/><svg width="60" height="80" viewBox="0 0 60 80">${Tiles.svg(id).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`;
    return `<svg class="scene" viewBox="0 0 290 128" aria-hidden="true"><ellipse cx="145" cy="116" rx="138" ry="10" fill="#e4d9c2"/>
      ${t(14, 34, -5, '1s')}${t(80, 28, 0, '5p')}${t(147, 30, 4, '7z')}
      <path d="M232 46c-5-8 5-12 0-20M250 46c-5-8 5-12 0-20" fill="none" stroke="#b9ab90" stroke-width="3" stroke-linecap="round"/>
      <path d="M214 58h54v26c0 20-10 30-27 30s-27-10-27-30z" fill="#b5675c"/><ellipse cx="241" cy="58" rx="27" ry="7" fill="#8fa56f" stroke="#c98379" stroke-width="3"/>
      <path d="M216 82c16 6 34 6 50 0" stroke="#d9a59b" stroke-width="3" fill="none"/></svg>`;
  };

  const home = () => {
    setTab(0, '');
    cur = null; intro = null;
    const next = store.intro && [1, 2, 3].find(s => store.best[s] === undefined);
    const start = store.intro
      ? '<button type="button" class="btn quiet" data-act="intro">はじめての体験をもう一度</button>'
      : '<button type="button" class="btn primary first" data-act="intro">はじめての方はこちら<small>牌を触りながら3分で体験</small></button>';
    const mini = { 1: '345m', 2: '55z', 3: '46p' };
    show(`
      <div class="hero">${SCENE()}
        <h1>麻雀びより<span>はじめての麻雀ルール・役・待ち牌入門</span></h1>
        <p>${store.intro ? '1セット5問、1〜2分。好きなところからどうぞ。' : 'ルールを知らなくて大丈夫。触って覚えましょう。'}</p>
      </div>
      ${store.intro ? '' : start}
      <ul class="steps">${[1, 2, 3].map(s => {
        const l = LESSONS[s], best = store.best[s];
        return `<li><button type="button" class="step-card ${s === next ? 'next' : ''}" data-go="${s}">
          <span class="mini">${parse(mini[s]).map(t => tile(t)).join('')}</span>
          <span><em class="tag">ステップ${s}${sessions[s] ? '・つづきから' : s === next ? '・つぎはここ' : ''}</em><strong>${l.name}</strong><em>${l.lead}</em></span>
          ${stamp(best)}</button></li>`;
      }).join('')}
        <li><button type="button" class="step-card" data-go="4">
          <span class="mini">${parse('123m').map(t => tile(t)).join('')}</span>
          <span><em class="tag">実際に遊ぶ${store.solo.game ? '・つづきから' : ''}</em><strong>ひとり麻雀</strong><em>${store.solo.wins ? `最短 ${store.solo.best}枚目でアガリ` : '毎回ちがう牌でアガリをめざす'}</em></span>
          ${soloStamp()}</button></li></ul>
      <div class="home-more">
        ${store.miss.length ? `<button type="button" class="btn" data-act="review">まちがえた問題をおさらい（${store.miss.length}問）</button>` : ''}
        <button type="button" class="btn quiet" data-act="guide">早見表を見る</button>
        ${store.intro ? start : ''}
      </div>`);
  };

  const lesson = step => {
    const l = LESSONS[step];
    setTab(step, `ステップ${step}　${l.name}`);
    cur = null; intro = null;
    show(`
      <div class="lesson-head"><h1>${l.lead}</h1></div>
      <ul class="points">${l.points.map(p => `<li class="${p.ok ? '' : 'ng'}"><span class="row">${p.tiles.split(' ').map(s => parse(s).map(t => tile(t)).join('')).join('<span class="gap"></span>')}</span><span><strong>${p.title}</strong><p>${p.text}</p></span></li>`).join('')}</ul>
      <div class="lesson-foot"><p>${l.how}</p><button type="button" class="btn primary" data-act="start" data-step="${step}">5問はじめる</button></div>`);
  };

  const begin = (key, list, review) => {
    sessions[key] = { key, list, review, i: 0, results: [], q: build(list[0]) };
    cur = sessions[key];
    render();
  };
  const go = n => {
    if (!n) return home();
    if (n === 4) return store.solo.game ? renderSolo() : newSolo();
    if (sessions[n]) { cur = sessions[n]; render(); } else lesson(n);
  };

  const progress = () => `<div class="progress"><ol aria-hidden="true">${cur.list.map((_, i) =>
    `<li class="${i < cur.results.length ? (cur.results[i] ? 'ok' : 'ng') : i === cur.i ? 'now' : ''}"></li>`).join('')}</ol><span>${cur.i + 1} / ${cur.list.length}問</span></div>`;

  const answer = (ok, title, text) => `<div class="answer ${ok ? '' : 'ng'}" role="status"><h2>${ok ? MARU : SANKAKU}<span>${title}</span></h2><p>${text}</p></div>
    <button type="button" class="btn primary" data-act="next">${cur.i + 1 < cur.list.length ? 'つぎの問題へ' : '結果を見る'}</button>`;

  const groupsHtml = (groups, mark, bad, win, winAt) => `<div class="groups">${groups.map((g, i) => {
    let left = i === winAt ? 1 : 0;
    return `<div class="group ${mark.includes(i) ? (bad ? 'bad' : 'good') : ''}"><div class="row">${g.map(t => tile(t, left && t === win ? (left = 0, 'win') : '')).join('')}</div><small>${groups.length === 7 ? 'ペア' : groupLabel(g)}</small></div>`;
  }).join('')}</div>`;

  const render = () => {
    const q = cur.q;
    intro = null;
    setTab(cur.review ? 0 : q.step, cur.review ? 'おさらい' : `ステップ${q.step}　${LESSONS[q.step].name}`);
    const [ask, stage, zone] = [null, render1, render2, render3][q.step](q);
    show(`${progress()}<div class="ask">${ask}</div><div class="stage">${stage}</div><div class="zone">${zone}</div>`);
    if (q.done) $('[data-act="next"]').focus({ preventScroll: true });
    else if (q.step === 2) swipe($('.card.swipe'));
  };

  // 採点して記録する。q.ok は「1回で正解できたか」
  const finish = q => {
    q.done = true;
    cur.results[cur.i] = q.ok;
    const id = `${q.step}:${q.id}`;
    store.miss = store.miss.filter(x => x !== id);
    if (!q.ok) store.miss.push(id);
    save();
  };

  // ---- ステップ1 ----
  const render1 = q => {
    const goal = q.src.goal;
    const title = goal === 'run' ? '続き番号の3枚をさがそう' : goal === 'triplet' ? '同じ牌3枚をさがそう' : `全部使って3枚セットを${q.n}つ作ろう`;
    const boxes = `<div class="boxes" data-n="${q.n}">${q.boxes.map((b, i) => {
      const cls = i < q.at ? 'done' : i === q.at ? (q.warn ? 'now miss' : 'now') : '';
      return `<div class="box ${cls}">${[0, 1, 2].map(k => b[k] === undefined ? '<span class="cell"></span>' : tile(q.pool[b[k]].t)).join('')}</div>`;
    }).join('')}</div>`;
    const note = q.done ? '' : `<p class="box-name ${q.warn ? 'warn' : ''}" role="status">${q.note || (q.boxes[q.at].length ? 'えらんだ牌をもう一度タップすると戻せます' : '下の牌を3枚タップ')}</p>`;
    const pool = `<div class="pool" style="--per:${{ 6: 3, 7: 4, 8: 4, 9: 5 }[q.pool.length]}">${q.pool.map((p, i) => {
      const chosen = !q.done && q.boxes[q.at].includes(i);
      return `<button type="button" class="pick ${q.hint === i ? 'hint' : ''}" data-pool="${i}" ${p.used ? 'disabled' : ''} ${chosen ? 'aria-pressed="true" style="opacity:.35"' : ''}>${tile(p.t)}</button>`;
    }).join('')}</div>`;
    const kinds = q.done && [...new Set(q.boxes.map(b => meldType(b.map(i => q.pool[i].t)) === 'run' ? '続き番号' : '同じ3枚'))].join('と');
    return [`<h1>${title}</h1>`, boxes + note,
      q.done ? answer(true, `${kinds}、できました`, q.src.tip) : `${pool}<button type="button" class="btn quiet" data-act="hint">ヒントを見る</button>`];
  };

  // なぜ面子にならないかを、選んだ3枚に合わせて1行で伝える
  const whyNot = three => {
    const s = sort(three), nums = s.map(t => +t[0]), kinds = new Set(s.map(t => t[1]));
    if (kinds.has('z')) return kinds.size > 1 ? '文字の牌と数字の牌は、いっしょのセットにできません' : '文字の牌に順番はありません。同じ牌3枚ならOK';
    if (kinds.size > 1) return '絵柄がまざっています。同じ絵柄でそろえましょう';
    if (new Set(nums).size === 2) return 'おしい！ 3枚とも同じか、3つ続く数字にしましょう';
    if ([['1', '2', '9'], ['1', '8', '9']].some(w => w.join() === nums.join())) return '9と1はつながりません。8-9-1や9-1-2はNGです';
    return `${nums.join('-')}は数字が飛んでいます。ぴったり続く3枚を`;
  };

  const tapPool = i => {
    const q = cur.q, box = q.boxes[q.at], p = q.pool[i];
    if (q.done || p.used) return;
    if (q.warn) { q.warn = false; q.note = ''; if (box.length === 3) box.length = 0; }
    q.hint = -1;
    const at = box.indexOf(i);
    Sound.tap();
    if (at >= 0) { box.splice(at, 1); return render(); }
    box.push(i);
    if (box.length < 3) return render();
    const three = box.map(k => q.pool[k].t), type = meldType(three);
    if (!type) {
      q.ok = false; q.warn = true; q.note = whyNot(three);
      Sound.ng();
      render();
      // 選んだ3枚を少し見せてから戻す（説明文は残す）
      setTimeout(() => {
        if (q.done || q.boxes[q.at] !== box || !q.warn) return;
        box.length = 0; render(); $('.box.now').classList.remove('miss');
      }, 1100);
      return;
    }
    box.sort((a, b) => sort([q.pool[a].t, q.pool[b].t])[0] === q.pool[a].t ? -1 : 1);
    box.forEach(k => { q.pool[k].used = true; });
    q.at++;
    q.note = '';
    Sound.ok();
    if (q.at === q.n) finish(q); else q.note = `できました。あと${q.n - q.at}セット`;
    render();
  };

  const hint = () => {
    const q = cur.q, box = q.boxes[q.at], rest = q.pool.map((p, i) => i).filter(i => !q.pool[i].used);
    if (q.warn) box.length = 0;
    const find = () => {
      for (const a of rest) for (const b of rest) for (const c of rest) {
        if (a >= b || b >= c || !meldType([a, b, c].map(i => q.pool[i].t))) continue;
        if (box.every(i => [a, b, c].includes(i))) return [a, b, c];
      }
    };
    let set = find();
    if (!set) { box.length = 0; set = find(); }
    q.ok = false; q.warn = false;
    q.hint = set.find(i => !box.includes(i));
    q.note = `枠のついた「${name(q.pool[q.hint].t)}」を使います`;
    Sound.tap();
    render();
  };

  // ---- ステップ2 ----
  const render2 = q => {
    const rule = `<div class="table-rule"><span>役になる文字</span>${parse('12567z').map(t => tile(t)).join('')}</div>`;
    const ask = `<h1>${q.src.vs ? 'この手の役はどっち？' : '役はある？ ない？'}</h1>${q.done ? '' : '<p>リーチは言っていません</p>'}`;
    if (q.done) {
      const bad = !q.src.yaku;
      const label = q.src.yaku ? `役は「${YAKU[q.src.yaku]}」` : '役なしの手です';
      const title = q.ok ? `正解！ ${label}` : `おしい！ ${label}`;
      return [ask, `<div class="card">${groupsHtml(q.sets, q.src.mark, bad, q.win, q.src.win[0])}</div>`, answer(q.ok, title, q.src.why)];
    }
    const melds = q.open.length ? `<div class="melds">${q.open.map(i => `<div><p class="hand-label">もらって作ったセット</p><div class="set">${q.sets[i].map(t => tile(t)).join('')}</div></div>`).join('')}</div>` : '';
    return [ask,
      `<div class="card swipe">${rule}${q.split ? groupsHtml(q.sets, [], false, q.win, -1) : `<div class="hand">${q.hand.map(t => `<span class="slot">${tile(t)}</span>`).join('')}<span class="slot">${tile(q.win, 'win')}<i>最後の1枚</i></span></div>${melds}`}</div>`,
      `<button type="button" class="btn quiet" data-act="yaku">役の一覧を見る</button>
       <div class="two">${q.choices.map((c, i) => `<button type="button" class="btn" data-choice="${i}">${c.label}${c.sub ? `<small>${c.sub}</small>` : ''}</button>`).join('')}</div>`];
  };

  const choose = i => {
    const q = cur.q;
    if (q.done) return;
    q.ok = q.choices[i].key === q.right;
    Sound[q.ok ? 'ok' : 'ng']();
    finish(q);
    render();
  };

  const swipe = card => {
    let from = null, dx = 0;
    card.addEventListener('pointerdown', e => { from = e.clientX; dx = 0; card.classList.remove('back'); card.setPointerCapture(e.pointerId); });
    card.addEventListener('pointermove', e => {
      if (from === null) return;
      dx = e.clientX - from;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`;
      document.querySelectorAll('.two .btn').forEach((b, i) => b.classList.toggle('primary', i === 0 ? dx < -70 : dx > 70));
    });
    const end = ok => () => {
      if (from === null) return;
      from = null;
      if (ok && Math.abs(dx) > 70) return choose(dx < 0 ? 0 : 1);
      card.classList.add('back'); card.style.transform = '';
      document.querySelectorAll('.two .btn').forEach(b => b.classList.remove('primary'));
    };
    card.addEventListener('pointerup', end(true));
    card.addEventListener('pointercancel', end(false));
  };

  // ---- ステップ3 ----
  const waitText = q => {
    const w = q.waits, num = t => +t[0], n = num(w[0]), count = t => q.hand.filter(x => x === t).length;
    switch (q.src.kind) {
      case 'ryanmen': return `${n + 1}-${n + 2}の両どなり、${names(w)}のどちらでも続き番号が完成。2種類でアガれる、うれしい形です。（両面待ち）`;
      case 'kanchan': return `${n - 1}と${n + 1}のあいだ、${name(w[0])}だけがあてはまります。（カンチャン待ち）`;
      case 'penchan': return `${n === 3 ? '1-2' : '8-9'}につながるのは${name(w[0])}だけ。9と1はつながりません。（ペンチャン待ち）`;
      case 'tanki': return `3枚セット4つは完成ずみ。${name(w[0])}がもう1枚くれば、ペアができてゴールです。（単騎待ち）`;
      case 'chiitoi': return `ペアが6つあるので、残った${name(w[0])}をもう1枚。ペア7つでアガる「チートイツ」の形です。`;
      case 'shanpon': return `ペアが2つあるので、どちらかが3枚になればセット完成。残った方がペアになります。（シャンポン待ち）`;
      case 'nobetan': return `4枚続きは、どちらの端もペアになれます。残りの3枚は続き番号。${names(w)}の2種類でアガれます。（ノベタン）`;
      case 'sanmen': return `5枚続きは、両端と真ん中の3種類があてはまります。3種類でアガれる強い形です。（三面待ち）`;
      case 'pairplus': {
        const d = w.find(t => count(t) === 2);
        return `${name(d)}の2枚をペアと見ると、残りの2枚の両どなりがほしい牌に。${names(w)}の2種類でアガれます。`;
      }
      default: {
        const lone = w.find(t => count(t) === 1), rest = w.filter(t => t !== lone);
        return `少し上級編。3枚ある牌を1セットと見れば、ほしいのは${name(lone)}。2枚だけペアと見れば、ほしいのは${names(rest)}です。`;
      }
    }
  };

  // 13枚をセットに分け、まだそろっていない組を目立たせる
  const splitHand = q => {
    const ex = explainWin(q.hand, q.waits[0]);
    const groups = ex.groups.map((g, i) => i === ex.index ? without(g, [q.waits[0]]) : g);
    const need = groups.map((g, i) => i === ex.index || (q.src.kind === 'shanpon' && g.length === 2));
    const rest = groups.map((g, i) => i).sort((a, b) => need[a] - need[b]);
    return `<div class="card"><div class="groups">${rest.map(i => `<div class="group ${need[i] ? 'need' : ''}"><div class="row">${groups[i].map(t => tile(t)).join('')}</div><small>${need[i] ? 'あと1枚' : 'OK'}</small></div>`).join('')}</div></div>`;
  };

  const render3 = q => {
    const n = q.waits.length;
    if (q.done) {
      const w = q.waits[q.show], ex = explainWin(q.hand, w);
      const tabs = n > 1 ? `<div class="wait-tabs">${q.waits.map((t, i) => `<button type="button" data-show="${i}" aria-pressed="${i === q.show}">${name(t)}なら</button>`).join('')}</div>` : `<p class="stage-note">${name(w)}でアガると、この形</p>`;
      const mine = q.ok ? '' : `えらんだ牌は${names(sort(q.sel))}。`;
      return ['<h1>あと1枚！ どの牌がほしい？</h1>', `<div class="card">${tabs}${groupsHtml(ex.groups, [ex.index], false, w, ex.index)}</div>`,
        answer(q.ok, `${q.ok ? '正解！' : 'おしい！'} ほしい牌は${names(q.waits)}`, mine + waitText(q))];
    }
    return [`<h1>あと1枚！ どの牌がほしい？</h1><p>${n > 1 ? `正解は${n}種類。${n}つともえらんでね` : '正解は1種類です'}</p>`,
      q.split ? splitHand(q) : `<div class="card"><p class="hand-label">あなたの牌（13枚）</p><div class="hand">${q.hand.map(t => tile(t)).join('')}</div></div><button type="button" class="btn quiet split-btn" data-act="split">セットに分けて見る</button>`,
      `<div class="choices">${q.choices.map((t, i) => `<button type="button" class="pick" data-wait="${i}" aria-pressed="${q.sel.includes(t)}">${tile(t)}</button>`).join('')}</div>
       ${n > 1 ? `<p class="ask" style="margin:0" role="status">${q.sel.length} / ${n} えらびました</p>` : ''}`];
  };

  const tapWait = i => {
    const q = cur.q, t = q.choices[i];
    if (q.done) return;
    q.sel = q.sel.includes(t) ? q.sel.filter(x => x !== t) : [...q.sel, t];
    if (q.sel.length < q.waits.length) { Sound.tap(); return render(); }
    q.ok = q.sel.every(x => q.waits.includes(x));
    Sound[q.ok ? 'ok' : 'ng']();
    finish(q);
    render();
  };

  // ---- 進行と結果 ----
  const nextQuestion = () => {
    if (++cur.i < cur.list.length) { cur.q = build(cur.list[cur.i]); return render(); }
    result();
  };

  const result = () => {
    const s = cur, score = s.results.filter(Boolean).length, all = score === s.list.length, step = s.list[0].step;
    delete sessions[s.key];
    const before = store.best[step];
    if (!s.review) { store.best[step] = Math.max(before || 0, score); save(); }
    Sound.end();
    const missed = s.list.filter((_, i) => !s.results[i]);
    const head = all ? '花まる、ぜんぶ正解です' : score >= s.list.length * .6 ? 'いい調子です' : '練習ひとつ、おつかれさま';
    const memo = m => {
      const src = BANK[m.step].find(q => q.id === m.id);
      if (m.step === 1) return ['3枚セット', src.tip];
      if (m.step === 2) return [src.yaku ? YAKU[src.yaku] : '役なしの手', src.why];
      return WAIT_MEMO[src.kind];
    };
    const next = step + 1;
    show(`<div class="result">${s.review ? (all ? stamp(SET) : '') : stamp(score)}
        <h1>${head}</h1>
        <p class="score">${s.list.length}問中 ${score}問を1回で正解${!s.review && before !== undefined && score > before ? '。ベスト更新です' : ''}</p>
        ${missed.length ? `<section class="missed"><h2>おさらいメモ</h2><ul>${missed.map(m => { const [a, b] = memo(m); return `<li><strong>${a}</strong>${b}</li>`; }).join('')}</ul></section>` : ''}
      </div>
      <div class="result-foot">
        ${missed.length ? `<button type="button" class="btn primary" data-act="review">まちがえた問題をおさらい</button>` : ''}
        ${s.review ? `<button type="button" class="btn ${missed.length ? '' : 'primary'}" data-go="0">ホームへ</button>` : `
        <button type="button" class="btn ${missed.length ? '' : 'primary'}" data-go="${next}">${next < 4 ? `ステップ${next}へすすむ` : 'ひとり麻雀へすすむ'}</button>
        <button type="button" class="btn quiet" data-act="start" data-step="${step}">もう1セット（ちがう5問）</button>`}
      </div>`);
    cur = null;
  };
  const WAIT_MEMO = {
    ryanmen: ['両面待ち', '続いた2枚の両どなりが当たり。待ちは2種類です。'],
    kanchan: ['カンチャン待ち', '4と6なら5、のように、あいだの1種類だけが当たりです。'],
    penchan: ['ペンチャン待ち', '1-2は3だけ、8-9は7だけ。9と1はつながりません。'],
    tanki: ['単騎待ち', '3枚セットが4つできていたら、残り1枚と同じ牌が当たりです。'],
    chiitoi: ['チートイツの待ち', 'ペアが6つできていたら、残り1枚と同じ牌が当たりです。'],
    shanpon: ['シャンポン待ち', 'ペアが2つあるときは、そのどちらも当たりです。'],
    nobetan: ['ノベタン', '4-5-6-7のような4枚続きは、両端の4と7が当たりです。'],
    sanmen: ['三面待ち', '3-4-5-6-7のような5枚続きは、2・5・8の3種類が当たりです。'],
    pairplus: ['ペアがまざった形', '4-4-5-6は、4-4をペアと見て4と7が当たりです。'],
    tripletplus: ['同じ3枚がまざった形', '4-4-4-5は、3・5・6の3種類が当たりです。']
  };

  const review = () => begin('review', shuffle(store.miss).slice(0, SET).map(x => { const [step, id] = x.split(':'); return { step: +step, id }; }), true);

  // ---- はじめての体験 ----
  let intro = null;   // { at, done, note, warn, turn, drawn, groups }
  const introPage = at => {
    intro = { at, done: false, note: '', warn: false };
    if (INTRO[at].game) Object.assign(intro, { turn: 0, drawn: false, groups: INTRO_GAME.start.map(parse) });
    cur = null;
    renderIntro();
  };
  const renderIntro = () => {
    const p = INTRO[intro.at], last = intro.at === INTRO.length - 1;
    setTab(0, 'はじめての体験');
    let stage = '', act = '', ready = true;
    if (p.scene) stage = TABLE();
    if (p.rows) stage = `<div class="kinds">${p.rows.map(([t, x]) => `<div><b>${t}</b><span>${parse(x).map(k => tile(k)).join('')}</span></div>`).join('')}</div>`;
    if (p.groups) {
      ready = intro.done;
      stage = `<div class="groups ${p.groups.length === 1 ? 'big' : ''}">${p.groups.map(g => {
        const open = g.endsWith('?');
        return `<div class="group ${open ? (intro.done ? 'good' : 'need') : ''}"><div class="row">${parse(g).map(t => tile(t)).join('')}${open ? (intro.done ? tile(p.right, 'win') : '<span class="tile blank">？</span>') : ''}</div>${p.groups.length > 1 ? `<small>${parse(g).length === 3 ? '3枚セット' : 'ペア'}</small>` : ''}</div>`;
      }).join('')}</div>`;
      if (!ready) act = `<div class="choices">${p.options.split(' ').map(t => `<button type="button" class="pick" data-intro="${t}">${tile(t)}</button>`).join('')}</div>`;
    }
    if (p.game) {
      ready = intro.done;
      const t = INTRO_GAME.turns[intro.turn];
      stage = `<div class="groups play">${intro.groups.map((g, i) => {
        const fresh = intro.drawn && (t.join === i || (t.join === undefined && i === intro.groups.length - 1));
        const cls = intro.done ? 'good' : g.length === 1 ? 'need' : '';
        return `<div class="group ${cls}"><div class="row">${g.map((x, k) => {
          const face = tile(x, fresh && k === g.length - 1 ? 'win' : '');
          return intro.drawn && !intro.done ? `<button type="button" class="pick" data-throw="${i}">${face}</button>` : face;
        }).join('')}</div></div>`;
      }).join('')}</div>`;
      if (!ready) act = intro.drawn ? '<p class="ask">いらない牌を、上からタップして捨てます</p>' : '<button type="button" class="btn primary" data-act="draw">1枚引く</button>';
    }
    if (p.call) stage = `<div class="call">「リーチ！」</div>`;
    if (p.list) stage = `<ol class="recap">${p.list.map(x => `<li>${x}</li>`).join('')}</ol>`;
    const note = intro.note || p.note || '';
    show(`<div class="progress"><ol aria-hidden="true">${INTRO.map((_, i) => `<li class="${i < intro.at ? 'ok' : i === intro.at ? 'now' : ''}"></li>`).join('')}</ol><span>${intro.at + 1} / ${INTRO.length}</span></div>
      <div class="ask intro"><h1>${p.title}</h1><p>${p.text}</p></div>
      <div class="stage">${stage}<p class="box-name ${intro.warn ? 'warn' : ''}" role="status">${note}</p></div>
      <div class="zone">${act}${ready ? `<button type="button" class="btn primary" data-act="intro-next">${last ? 'ステップ1をやってみる' : 'つぎへ'}</button>` : ''}
      ${intro.at ? '<button type="button" class="btn quiet" data-act="intro-back">ひとつ戻る</button>' : ''}</div>`);
  };
  const introPick = t => {
    const p = INTRO[intro.at];
    intro.done = t === p.right;
    intro.warn = !intro.done;
    intro.note = intro.done ? p.ok : p.ng[t];
    Sound[intro.done ? 'ok' : 'ng']();
    renderIntro();
  };
  const introDraw = () => {
    const t = INTRO_GAME.turns[intro.turn];
    intro.drawn = true; intro.warn = false;
    if (t.join === undefined) intro.groups.push([t.draw]); else intro.groups[t.join].push(t.draw);
    intro.note = t.win || (t.join === undefined ? `${name(t.draw)}を引きました。仲間がいないようです` : `${name(t.draw)}を引いて、ペアができました！`);
    intro.done = !!t.win;
    Sound[t.join === undefined ? 'tap' : t.win ? 'end' : 'ok']();
    renderIntro();
  };
  const introThrow = i => {
    const t = INTRO_GAME.turns[intro.turn];
    intro.warn = intro.groups[i][0] !== t.discard;
    if (intro.warn) {
      intro.note = 'それは仲間がいる牌。ひとりぼっちの牌を捨てましょう';
      Sound.ng();
      return renderIntro();
    }
    intro.groups.splice(i, 1);
    intro.note = t.after; intro.drawn = false; intro.turn++;
    Sound.tap();
    renderIntro();
  };
  // 4人で卓を囲む絵
  const TABLE = () => {
    const seat = (r, c) => `<g transform="rotate(${r} 120 110)"><circle cx="120" cy="196" r="17" fill="${c}"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${79 + i * 12}" y="152" width="10" height="14" rx="2" fill="#fffdf6" stroke="#cfc3a8"/>`).join('')}</g>`;
    return `<svg class="table-art" viewBox="0 0 240 220" role="img" aria-label="4人で卓を囲んでいる絵"><rect x="45" y="35" width="150" height="150" rx="14" fill="#7f9667" stroke="#8a6a4c" stroke-width="7"/>${seat(0, '#b5675c')}${seat(90, '#a8977c')}${seat(180, '#8ba0b8')}${seat(270, '#c9a457')}<text x="120" y="201" font-size="12" fill="#fff" text-anchor="middle">自分</text></svg>`;
  };

  // ---- ひとり麻雀 ----
  // game：{ hand 13枚, draw 引いた牌, wall 山, river 捨てた牌, count 何枚目, state, note, warn, riichi, skip, hint }
  // state：'toss' 捨てる番 / 'ask' リーチするか選ぶ / 'riichi' 引くだけ / 'win' / 'end' 山がなくなった
  const SOLO_LUCK = .15;
  let soloUndo = null;
  const newSolo = () => {
    const all = Engine.ALL.flatMap(t => [t, t, t, t]);
    let wall, hand, s;
    // 「あと3枚」か「あと4枚」の配牌になるまで配り直す。ペアばかりの配牌は時間がかかるので避ける
    const target = 2 + Math.floor(Math.random() * 2);
    const pairs = h => new Set(h.filter((t, i) => h.indexOf(t) !== i)).size;
    do { wall = shuffle(all); hand = sort(wall.splice(0, 13)); s = analyze(hand).shanten; } while (s !== target || pairs(hand) > 3);
    store.solo.game = { hand, wall, river: [], count: 0, note: '仲間がいない牌から捨てていきましょう' };
    soloUndo = null;
    soloDraw(true);
  };
  const soloLeft = g => waits(g.hand).map(t => [t, 4 - [...g.hand, ...g.river].filter(x => x === t).length]);
  const soloDraw = first => {
    const g = store.solo.game;
    if (!g.wall.length) { g.state = 'end'; g.draw = null; return soloSave(); }
    // 本番は他の3人の捨て牌でもアガれる。その分として、ほしい牌をときどき山の上へ持ってくる
    if (Math.random() < SOLO_LUCK) {
      const now = analyze(g.hand).shanten;
      const i = g.wall.findIndex(t => analyze([...g.hand, t]).shanten < now);
      if (i >= 0) g.wall.push(...g.wall.splice(i, 1));
    }
    g.draw = g.wall.pop(); g.count++; g.hint = null;
    if (Engine.winForms([...g.hand, g.draw]).length) {
      g.state = 'win';
      const rec = store.solo;
      g.record = rec.wins > 0 && g.count < rec.best;
      rec.wins++; rec.best = Math.min(rec.best || 999, g.count);
      soloUndo = null;
      Sound.end();
    } else {
      g.state = g.riichi ? 'riichi' : 'toss';
      if (!first && !g.warn) g.note = `${name(g.draw)}を引きました`;
      if (g.riichi) g.note = 'リーチ中。はずれの牌は、そのまま捨てます';
    }
    soloSave();
  };
  const soloSave = () => { save(); renderSolo(); };

  const toss = t => {
    const g = store.solo.game;
    if (g.state !== 'toss') return;
    soloUndo = JSON.stringify(g);
    const all = [...g.hand, g.draw], before = analyze(all).shanten;
    g.hand = sort(without(all, [t]));
    g.draw = null; g.river.push(t); g.hint = null;
    g.warn = analyze(g.hand).shanten > before;
    if (g.warn) g.note = `${name(t)}を捨てて、ゴールが遠くなりました。「ひとつ戻す」でやり直せます`;
    Sound.tap();
    if (!g.skip && soloLeft(g).some(([, n]) => n > 0)) { g.state = 'ask'; return soloSave(); }
    soloDraw();
  };

  const SOLO_ACTS = {
    'solo-new': () => { Sound.tap(); newSolo(); },
    'solo-riichi': () => { const g = store.solo.game; g.riichi = true; soloUndo = null; Sound.ok(); soloDraw(); },
    'solo-skip': () => { const g = store.solo.game; g.skip = true; g.warn = false; Sound.tap(); soloDraw(); },
    'solo-draw': () => { const g = store.solo.game; g.river.push(g.draw); Sound.tap(); soloDraw(); },
    'solo-undo': () => { if (!soloUndo) return; store.solo.game = JSON.parse(soloUndo); soloUndo = null; Sound.tap(); soloSave(); },
    'solo-flat': () => { store.solo.flat = !store.solo.flat; Sound.tap(); soloSave(); },
    'solo-hint': () => {
      const g = store.solo.game, all = [...g.hand, g.draw], { t, useful } = bestDiscard(all, g.river);
      const friend = without(all, [t]).some(x => x === t || (x[1] === t[1] && t[1] !== 'z' && Math.abs(x[0] - t[0]) <= 2));
      g.hint = t; g.warn = false;
      g.note = `おすすめは${name(t)}。${friend ? `捨てても、ほしい牌がいちばん多く残ります（${useful}枚）` : '近くに仲間がいない牌です'}`;
      Sound.tap();
      soloSave();
    }
  };

  const renderSolo = () => {
    const g = store.solo.game;
    cur = null; intro = null;
    setTab(4, 'ひとり麻雀');
    if (g.state === 'win' || g.state === 'end') return soloResult(g);
    const all = g.state === 'toss' ? [...g.hand, g.draw] : g.hand;
    const info = analyze(all), can = g.state === 'toss';
    let marked = false, hinted = false;
    const face = t => {
      const fresh = can && !marked && t === g.draw, hint = can && !hinted && t === g.hint;
      if (fresh) marked = true;
      if (hint) hinted = true;
      const html = tile(t, fresh ? 'win' : '');
      return can ? `<button type="button" class="pick ${hint ? 'hint' : ''}" data-toss="${t}">${html}</button>` : html;
    };
    const rank = x => x.length === 3 ? 0 : x.length === 2 ? 1 : 2;
    const groups = [...info.groups].sort((a, b) => rank(a) - rank(b));
    const hand = store.solo.flat
      ? `<div class="hand">${sort(all).map(face).join('')}</div>`
      : `<div class="groups solo-groups">${groups.map(x => `<div class="group ${x.length === 3 ? 'good' : ''}"><div class="row">${x.map(face).join('')}</div></div>`).join('')}</div>`;
    const left = g.state === 'toss' ? [] : soloLeft(g);
    const want = left.map(([t, n]) => `<span>${tile(t)}<small>残り${n}枚</small></span>`).join('');
    const act = g.state === 'ask'
      ? '<button type="button" class="btn primary" data-act="solo-riichi">「リーチ！」と言う<small>あとは引くだけ。役が1つ増えます</small></button><button type="button" class="btn quiet" data-act="solo-skip">言わずにつづける</button>'
      : g.state === 'riichi' ? '<button type="button" class="btn primary" data-act="solo-draw">捨てて、つぎを引く</button>'
      : `<div class="solo-tools"><button type="button" class="btn quiet" data-act="solo-hint">ヒント</button><button type="button" class="btn quiet" data-act="solo-undo" ${soloUndo ? '' : 'disabled'}>ひとつ戻す</button><button type="button" class="btn quiet" data-act="solo-flat">${store.solo.flat ? '分けて見る' : '順に並べる'}</button></div>`;
    const drawn = g.state === 'riichi' ? `<div class="want drawn"><p>引いた牌</p><div><span>${tile(g.draw, 'win')}<small>はずれ</small></span></div></div>` : '';
    show(`<div class="solo-head"><p>ゴールまで あと<b>${info.shanten + 1}</b>枚</p><span>${g.count}枚目</span></div>
      <div class="stage"><p class="hand-label">捨てた牌</p><div class="river">${g.river.slice(can ? -20 : -10).map(t => tile(t)).join('')}</div>
        ${g.river.length ? '' : '<p class="solo-help">練習用に、ほしい牌が少し出やすくなっています</p>'}
        <div class="wants">${want ? `<div class="want"><p>${drawn ? 'ほしい牌' : 'あと1枚！ この牌がくればアガリ'}</p><div>${want}</div></div>` : ''}${drawn}</div></div>
      <div class="zone solo-zone"><p class="box-name ${g.warn ? 'warn' : ''}" role="status">${g.state === 'ask' ? '' : g.note}</p>
        ${hand}${can ? '<p class="solo-help">いらない牌をタップして捨てる</p>' : ''}${act}</div>`);
  };

  const soloResult = g => {
    if (g.state === 'end') {
      show(`<div class="result"><h1>山の牌がなくなりました</h1><p class="score">こういう回もあります。つぎの配牌でまた遊びましょう。</p></div>
        <div class="result-foot"><button type="button" class="btn primary" data-act="solo-new">もう1回あそぶ</button></div>`);
      return;
    }
    const ex = explainWin(g.hand, g.draw), yaku = tsumoYaku(g.hand, g.draw, g.riichi);
    show(`<div class="result"><h1 class="solo-win">アガリ！</h1>
        <p class="score">${g.count}枚目で完成${g.record ? '。最短記録です' : ''}</p>
        <div class="card">${groupsHtml(ex.groups, ex.groups.map((_, i) => i), false, g.draw, ex.index)}</div>
        <section class="missed"><h2>ついた役</h2><ul>${yaku.map(k => `<li><strong>${SOLO_YAKU[k][0]}</strong>${SOLO_YAKU[k][1]}</li>`).join('')}</ul></section>
        </div>
      <div class="result-foot"><button type="button" class="btn primary" data-act="solo-new">もう1回あそぶ</button><button type="button" class="btn quiet" data-act="solo-close">ホームへ</button></div>`);
  };
  SOLO_ACTS['solo-close'] = () => { store.solo.game = null; save(); Sound.tap(); home(); };

  // ---- 早見表と設定 ----
  const guide = $('#guide');
  const fillGuide = () => guide.querySelectorAll('[data-tiles]').forEach(el => {
    el.innerHTML = parse(el.dataset.tiles).map(t => el.classList.contains('named') ? `<figure>${tile(t)}<figcaption>${Tiles.yomi(t)}</figcaption></figure>` : tile(t)).join('');
  });
  const openGuide = () => { guide.showModal(); $('.guide-body').scrollTop = 0; $('.guide-body').focus(); };
  $('#guideClose').onclick = () => guide.close();
  guide.addEventListener('click', e => { if (e.target === guide) guide.close(); });
  $('#guideBtn').onclick = openGuide;
  $('#numToggle').checked = store.nums;
  $('#numToggle').onchange = e => {
    store.nums = e.target.checked; save();
    Tiles.setNumbers(store.nums); fillGuide();
    // 開いている画面の牌も描き直す
    if (view === 4) renderSolo(); else if (cur) render(); else if (intro) renderIntro(); else if (!view) home();
  };
  const soundBtn = $('#soundBtn');
  const paintSound = () => soundBtn.setAttribute('aria-pressed', store.sound);
  soundBtn.onclick = () => { store.sound = !store.sound; save(); paintSound(); Sound.tap(); };

  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !b.closest('.app')) return;
    const d = b.dataset;
    if (d.go !== undefined) { Sound.tap(); return go(+d.go); }
    if (d.pool !== undefined) return tapPool(+d.pool);
    if (d.choice !== undefined) return choose(+d.choice);
    if (d.wait !== undefined) return tapWait(+d.wait);
    if (d.show !== undefined) { cur.q.show = +d.show; Sound.tap(); return render(); }
    if (d.act === 'start') { Sound.tap(); return begin(+d.step, newSet(+d.step), false); }
    if (d.act === 'next') { Sound.tap(); return nextQuestion(); }
    if (d.act === 'hint') return hint();
    if (d.act === 'review') { Sound.tap(); return review(); }
    if (d.act === 'guide') return openGuide();
    if (d.toss !== undefined) return toss(d.toss);
    if (SOLO_ACTS[d.act]) return SOLO_ACTS[d.act]();
    if (d.act === 'yaku') { openGuide(); $('#yakuList').scrollIntoView(); return; }
    if (d.act === 'split') { cur.q.split = true; Sound.tap(); return render(); }
    if (d.act === 'intro') { Sound.tap(); return introPage(0); }
    if (d.act === 'draw') return introDraw();
    if (d.act === 'intro-back') { Sound.tap(); return introPage(intro.at - 1); }
    if (d.act === 'intro-next') {
      Sound.tap();
      if (intro.at + 1 < INTRO.length) return introPage(intro.at + 1);
      store.intro = true; save();
      return go(1);
    }
    if (d.intro !== undefined) return introPick(d.intro);
    if (d.throw !== undefined) return introThrow(+d.throw);
  });

  Tiles.setNumbers(store.nums);
  fillGuide();
  paintSound();
  // データ変更で消えた問題が復習に残らないようにする
  store.miss = store.miss.filter(x => { const [s, id] = x.split(':'); return BANK[s] && BANK[s].some(q => q.id === id); });
  home();
})();
