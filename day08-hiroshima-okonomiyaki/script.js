/* =========================================================
   Day 8 | 広島お好み焼き職人道場
   Canvas + インラインSVG + Web Audio のみで完結
   1. レシピデータ  2. 状態の計算  3. 鉄板の描画
   4. アニメーション  5. サウンド  6. 採点  7. 画面
   ========================================================= */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // =======================================================
  // 1. レシピデータ
  // =======================================================
  // ic = ボタンのアイコン(32x32)
  const RECIPE = [
    { id: "cut", w: 6, label: "キャベツを千切りにする", short: "千切り",
      tip: "ふんわり空気を含むように細く切る。ここの仕込みで甘みが決まるんよ。",
      ok: "トントントン…！細く切れたよ〜！", ng: "えっ、いまごろ切るんだっけ…！？",
      ic: '<path d="M4 25h24v3H4z" fill="#B5793F"/><path d="M5 24a9 9 0 0 1 17-5l1 5z" fill="#A7D36B"/><path d="M8 23a7 7 0 0 1 8-7M13 23a6 6 0 0 1 6-4" fill="none" stroke="#5E9A34" stroke-width="1.600"/><path d="M19 4l10 10-3 3L15 8z" fill="#CBD0D6"/><path d="M15 8l-5-4 3-2 6 2z" fill="#5B3418"/>' },
    { id: "batter", w: 10, label: "生地を丸くひく", short: "生地",
      tip: "おたまの底でくるくる、クレープみたいに薄〜く広げる。",
      ok: "くるくる〜っ。まんまるにひけた！", ng: "えっ、上から生地かけちゃった…！？",
      ic: '<ellipse cx="15" cy="23" rx="13" ry="6" fill="#E7C583"/><ellipse cx="15" cy="22" rx="11" ry="4.500" fill="#FBEBC0"/><path d="M17 18L28 3" stroke="#8B95A1" stroke-width="3" stroke-linecap="round"/><path d="M11 16a6 5 0 0 0 11 4z" fill="#B8C0C9"/>' },
    { id: "powder", w: 6, label: "魚粉（削り粉）をふる", short: "魚粉",
      tip: "生地が乾かんうちにパラリ。だしの香りの土台になる。",
      ok: "ぱらぱら〜。お魚のいい香り！", ng: "あれ、魚粉ってここだっけ…？",
      ic: '<g transform="rotate(28 18 10)"><rect x="11" y="3" width="14" height="13" rx="2" fill="#C98A4B"/><rect x="11" y="14" width="14" height="4" rx="1.500" fill="#7A4A25"/></g><g fill="#B57A3E"><circle cx="8" cy="20" r="1.500"/><circle cx="12" cy="24" r="1.500"/><circle cx="6" cy="26" r="1.500"/><circle cx="16" cy="28" r="1.500"/><circle cx="10" cy="29" r="1.300"/><circle cx="15" cy="21" r="1.300"/></g>' },
    { id: "cabbage", w: 9, label: "千切りキャベツを山盛りにのせる", short: "キャベツ",
      tip: "びっくりするくらい山盛りに。蒸されてちゃんと縮むけえ大丈夫。",
      ok: "もりもり山盛り！いい感じ〜！", ng: "キャベツのタイミング、違うかも…！",
      ic: '<path d="M3 27C5 12 12 6 16 6s11 6 13 21z" fill="#BFE08A"/><path d="M7 24c3-6 5-9 8-12M13 25c1-6 4-10 5-15M19 25c0-5-1-8 1-12M25 24c-1-4-4-7-5-11M10 17l6 4M17 18l6 3" fill="none" stroke="#6BA53A" stroke-width="1.700" stroke-linecap="round"/>' },
    { id: "toppings", w: 7, label: "天かす・もやし・ねぎをのせる", short: "天かす・もやし・ねぎ",
      tip: "天かすのコク、もやしの水分、ねぎの香り。この3つで蒸し上がりが変わる。",
      ok: "天かす、もやし、ねぎ。全部のせ〜！", ng: "具をのせる順番、これで合ってる…？",
      ic: '<path d="M5 24c5-9 12-11 19-9" fill="none" stroke="#E5DCC3" stroke-width="3.500" stroke-linecap="round"/><circle cx="25" cy="15" r="3" fill="#F2C94C"/><path d="M7 11c5 0 9 2 12 6" fill="none" stroke="#E5DCC3" stroke-width="3.500" stroke-linecap="round"/><circle cx="6" cy="10" r="3" fill="#F2C94C"/><g fill="none" stroke="#2F9E44" stroke-width="2.200"><circle cx="20" cy="25" r="3"/><circle cx="17" cy="7" r="2.600"/></g><circle cx="11" cy="28" r="2" fill="#D99A2B"/><circle cx="27" cy="22" r="2" fill="#D99A2B"/>' },
    { id: "pork", w: 8, label: "豚バラ肉をのせる（つなぎ生地）", short: "豚バラ",
      tip: "豚バラを広げて、つなぎの生地をたらり。これで返してもバラけん。",
      ok: "お肉ででっかいフタ！つなぎ生地もたらり♪", ng: "お肉、いま乗せてよかったのかな…！？",
      ic: '<path d="M3 11c6-5 9 4 14 0s8-3 12 0v11c-5-4-8 3-13 0s-8-4-13 0z" fill="#F09A93"/><path d="M3 14c6-5 9 4 14 0s8-3 12 0M3 19c6-5 9 4 13 0s8-3 13 0" fill="none" stroke="#FFF1EC" stroke-width="2.400"/>' },
    { id: "flip1", w: 10, label: "ヘラで一気にひっくり返す", short: "1回目の返し",
      tip: "ヘラ2本を奥まで差し込んで、迷わず手首でクルッ。",
      ok: "せーのっ…くるん！返せた〜っ！", ng: "わわっ、いま返しちゃった…！",
      ic: '<path d="M6 13a10 9 0 0 1 19-2" fill="none" stroke="#DC2626" stroke-width="3" stroke-linecap="round"/><path d="M28 5l-1 9-8-4z" fill="#DC2626"/><path d="M5 18h15l3 8H2z" fill="#AEB6BF"/><path d="M21 22l8-4" stroke="#7A4A25" stroke-width="3.500" stroke-linecap="round"/>' },
    { id: "noodle", w: 8, label: "中華麺（そば）を鉄板で炒める", short: "そば",
      tip: "本体を蒸しとる間に、横でそばをほぐして丸く整える。",
      ok: "ジュ〜ッ！そばの焼ける音、最高〜！", ng: "そば、もう焼いちゃうの…！？",
      ic: '<ellipse cx="16" cy="20" rx="13" ry="8" fill="#C98A2E"/><g fill="none" stroke="#F7D68A" stroke-width="2" stroke-linecap="round"><path d="M5 19c5-7 9 6 14-1s6 0 8 2"/><path d="M7 23c4-5 8 4 12-1s5 0 6 1"/><path d="M8 15c4-5 8 4 14 0"/></g><path d="M18 12L25 2M21 13l8-9" stroke="#7A4A25" stroke-width="2" stroke-linecap="round"/>' },
    { id: "merge", w: 8, label: "本体を麺の上に合体させる", short: "麺と合体",
      tip: "ヘラで本体をすくって、そばの真上にドッキング。",
      ok: "がった〜い！段々になってきたよ！", ng: "合体…できてる？これ…！？",
      ic: '<ellipse cx="16" cy="24" rx="13" ry="5" fill="#C98A2E"/><path d="M4 23c5-4 8 3 12 0s7-3 12 0" fill="none" stroke="#F7D68A" stroke-width="2"/><path d="M5 11a11 6 0 0 1 22 0v2a11 4 0 0 1-22 0z" fill="#EBC274"/><path d="M16 14v5M13 17l3 3 3-3" fill="none" stroke="#DC2626" stroke-width="2.400" stroke-linecap="round"/>' },
    { id: "egg", w: 7, label: "卵を鉄板に割って丸く広げる", short: "卵",
      tip: "黄身をくずして、本体と同じ大きさに手早くまるく。",
      ok: "パカッ！黄色いまんまる、かわいい〜！", ng: "えっ、卵ってもう割るんだっけ…！？",
      ic: '<path d="M4 22c-2-5 4-8 7-8s5-4 10-2 10 5 8 10-8 6-13 6-10-1-12-6z" fill="#FFFDF5" stroke="#E4D3B2" stroke-width="1"/><circle cx="16" cy="21" r="5.500" fill="#F59E0B"/><circle cx="14" cy="19" r="1.500" fill="#FFE2A0"/><path d="M6 9l3-6 3 3 3-3 3 4 2-2 1 4c-4 3-11 4-15 0z" fill="#F3DCC0" stroke="#D3B48E" stroke-width="1"/>' },
    { id: "onEgg", w: 7, label: "卵の上に本体をのせる", short: "卵にのせる",
      tip: "卵が半熟のうちに本体をオン。固まる前が勝負どころ。",
      ok: "卵のおふとんに、そーっと着地！", ng: "あわわ、卵とうまく重ならない…！",
      ic: '<ellipse cx="16" cy="25" rx="14" ry="4.500" fill="#FCD34D"/><path d="M5 19h22v4a11 3 0 0 1-22 0z" fill="#C98A2E"/><path d="M5 11a11 6 0 0 1 22 0v5a11 4 0 0 1-22 0z" fill="#EBC274"/>' },
    { id: "flip2", w: 7, label: "最後にもう一度ひっくり返す", short: "2回目の返し",
      tip: "卵を上にして完成形に。ここまで来たら自信を持って返す！",
      ok: "くるんっ！黄色いお月さまが出てきた！", ng: "もう返しちゃうの…！？あわわ…！",
      ic: '<path d="M5 14a11 9 0 0 1 21-2" fill="none" stroke="#DC2626" stroke-width="3" stroke-linecap="round"/><path d="M29 6l-1 9-8-4z" fill="#DC2626"/><ellipse cx="16" cy="24" rx="13" ry="5.500" fill="#E8B23A"/><ellipse cx="16" cy="22.500" rx="13" ry="5" fill="#FCD34D"/>' },
    { id: "sauce", w: 7, label: "ソース・青のりで仕上げ！", short: "ソース・青のり",
      tip: "ソースをたっぷり塗って青のりをパラリ。ヘラで食べりゃあ広島人！",
      ok: "ソースの焦げる香り〜！完成かなっ！？", ng: "えっ、もうソースかけちゃった…！？",
      ic: '<path d="M11 3h6l1 5c4 1 5 4 5 7v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V15c0-3 1-6 5-7z" fill="#451A03"/><rect x="5" y="16" width="18" height="8" fill="#FAF7F2"/><path d="M8 20h12" stroke="#DC2626" stroke-width="2.400"/><g fill="#15803D"><circle cx="28" cy="20" r="1.700"/><circle cx="27" cy="25" r="1.500"/><circle cx="29" cy="29" r="1.500"/></g>' },
  ];
  const TRAPS = [
    { id: "mix", pen: 30, label: "ボウルで生地と具を全部混ぜる",
      ic: '<path d="M3 14h26c0 9-5 14-13 14S3 23 3 14z" fill="#9AA5B1"/><ellipse cx="16" cy="14" rx="13" ry="4.500" fill="#F3DDA0"/><path d="M8 14l4 1M15 12l4 1M20 15l4-1" stroke="#6BA53A" stroke-width="2" stroke-linecap="round"/><path d="M17 14L24 2" stroke="#7A4A25" stroke-width="3" stroke-linecap="round"/>' },
    { id: "press", pen: 15, label: "ヘラでギューッと強く押し潰す",
      ic: '<path d="M14 2h4v9h-4z" fill="#7A4A25"/><path d="M7 11h18l2 8H5z" fill="#AEB6BF"/><ellipse cx="16" cy="25" rx="13" ry="3.500" fill="#EBC274"/><path d="M3 18l-2-3M29 18l2-3" stroke="#DC2626" stroke-width="2" stroke-linecap="round"/>' },
  ];
  const ACTIONS = [...RECIPE, ...TRAPS];
  const byId = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
  const IDX = Object.fromEntries(RECIPE.map((a, i) => [a.id, i]));

  // =======================================================
  // 2. 状態の計算（アクション → 鉄板の上の状態）
  // =======================================================
  // layers は下から上の順。side.noodle / side.egg は本体の横で焼いている具。
  const newState = () => ({
    layers: [], side: {}, cut: false, usedCabbage: false, usedBatter: false,
    crumbs: 0, pool: 0, juice: 0, flips: 0, n: 0, seed: 1, flags: {}, done: [],
  });
  const has = (s, t) => s.layers.some((l) => l.t === t);

  function apply(prev, id) {
    const s = JSON.parse(JSON.stringify(prev));
    const f = s.flags;
    s.n++;
    const seed = ++s.seed * 101;
    for (const k in s.side) s.side[k].age++;
    const empty = !s.layers.length;
    const push = (t, o) => s.layers.push(Object.assign({ t, seed }, o));
    const raw = () => s.flips === 0 || !has(s, "egg");

    if (id !== "sauce" && has(s, "sauce") && id !== "press" && id !== "mix") f.sauceEarly = true;

    switch (id) {
      case "cut":
        s.cut = true;
        if (s.usedCabbage) {
          f.cutLate = true;
          // 丸ごと置いたあとに刻むと、鉄板の上でざく切りになる
          s.layers.forEach((l) => { if (l.t === "whole") { l.t = "cabbage"; l.rough = true; s.crumbs += 26; } });
        }
        break;
      case "batter":
        s.usedBatter = true;
        if (!empty) { f.batterLate = true; s.pool += 0.4; }
        push("crepe", { raw: !empty });
        break;
      case "powder": push("powder"); if (empty) f.powderBare = true; break;
      case "cabbage":
        s.usedCabbage = true;
        if (s.cut) push("cabbage"); else { push("whole"); f.whole = true; }
        break;
      case "toppings": push("toppings"); break;
      case "pork": push("pork"); break;
      case "flip1":
      case "flip2": {
        if (empty) { f.flipAir = true; break; }
        s.flips++;
        const loose = s.layers.some((l) => ["cabbage", "whole", "toppings"].includes(l.t));
        if (loose && (!has(s, "crepe") || !has(s, "pork"))) { s.crumbs += 46; f.mess = true; }
        if (has(s, "sauce")) { s.pool += 0.8; f.sauceFlip = true; }
        s.layers.reverse();
        s.layers.forEach((l) => { l.cooked = true; l.raw = false; });
        break;
      }
      case "noodle": s.side.noodle = { seed, age: 0 }; break;
      case "egg":
        s.side.egg = { seed, age: 0, sunny: !has(s, "noodle") };
        if (s.n === 1) f.eggFirst = true;
        break;
      case "merge":
        if (s.side.noodle) {
          if (empty) f.mergeNoBody = true;
          s.layers.unshift({ t: "noodle", seed: s.side.noodle.seed, burnt: s.side.noodle.age > 4 });
          delete s.side.noodle;
        } else f.mergeAir = true;
        break;
      case "onEgg":
        if (s.side.egg) {
          if (empty) f.eggNoBody = true;
          s.layers.unshift({ t: "egg", seed: s.side.egg.seed, burnt: s.side.egg.age > 3 });
          delete s.side.egg;
        } else f.eggAir = true;
        break;
      case "sauce":
        if (empty) { f.sauceBare = true; s.pool += 1; } else if (raw()) { f.rawSauce = true; s.pool += 1; }
        push("sauce", { drip: empty || raw() });
        break;
      case "mix": {
        f.mix = true;
        const noodle = has(s, "noodle") || !!s.side.noodle;
        const sauce = has(s, "sauce");
        s.side = {};
        s.layers = [{ t: "mix", seed, noodle, sauce }];
        s.crumbs += 8;
        break;
      }
      case "press":
        if (empty) f.pressBare = true;
        else { s.layers.forEach((l) => { l.flat = true; }); s.juice = 1; s.crumbs += 14; }
        f.press = true;
        break;
    }
    s.done.push(id);
    return s;
  }

  // =======================================================
  // 3. 鉄板の描画（論理サイズ 720 x 440）
  // =======================================================
  const W = 720, H = 440;
  const BODY = { x: 360, y: 338, R: 148, RY: 54 };
  const SIDE = { noodle: { x: 614, y: 296, R: 88, RY: 33 }, egg: { x: 106, y: 296, R: 88, RY: 33 } };

  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[(r() * arr.length) | 0];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const TAU = Math.PI * 2;

  function makeCanvas(w, h, scale) {
    const c = document.createElement("canvas");
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const x = c.getContext("2d");
    x.scale(scale, scale);
    return [c, x];
  }
  function ell(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }

  // ----- 背景 -----
  function drawBackdrop(c) {
    // 奥の棚
    let g = c.createLinearGradient(0, 0, 0, 92);
    g.addColorStop(0, "#2a1c12"); g.addColorStop(1, "#4a301d");
    c.fillStyle = g; c.fillRect(0, 0, W, 100);
    c.fillStyle = "rgba(0,0,0,.25)";
    for (let x = 0; x < W; x += 72) c.fillRect(x, 0, 2, 92);
    // 鉄板
    g = c.createLinearGradient(0, 88, 0, 418);
    g.addColorStop(0, "#1b1b1e"); g.addColorStop(0.5, "#27272a"); g.addColorStop(1, "#18181b");
    c.fillStyle = g; c.fillRect(0, 88, W, 330);
    // 熱いツヤ
    g = c.createRadialGradient(360, 300, 20, 360, 300, 390);
    g.addColorStop(0, "rgba(255,170,90,.17)"); g.addColorStop(0.55, "rgba(255,150,80,.05)"); g.addColorStop(1, "rgba(0,0,0,.28)");
    c.fillStyle = g; c.fillRect(0, 88, W, 330);
    c.save();
    c.beginPath(); c.rect(0, 88, W, 330); c.clip();
    g = c.createLinearGradient(120, 0, 330, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.075)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.beginPath(); c.moveTo(250, 88); c.lineTo(340, 88); c.lineTo(230, 418); c.lineTo(60, 418); c.fill();
    // 使い込んだヘラ跡
    const r = rng(7);
    c.lineWidth = 1;
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = 96 + r() * 315, l = 20 + r() * 80;
      c.strokeStyle = `rgba(255,255,255,${0.015 + r() * 0.035})`;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 5 + r() * 10, x + l, y + r() * 12 - 6); c.stroke();
    }
    c.restore();
    // 奥と手前のステンレス枠
    g = c.createLinearGradient(0, 82, 0, 94);
    g.addColorStop(0, "#a9afb6"); g.addColorStop(1, "#4a4f55");
    c.fillStyle = g; c.fillRect(0, 84, W, 8);
    g = c.createLinearGradient(0, 416, 0, H);
    g.addColorStop(0, "#e3e6ea"); g.addColorStop(0.35, "#8f969e"); g.addColorStop(1, "#3d4147");
    c.fillStyle = g; c.fillRect(0, 416, W, 24);
  }

  function drawHead(c, x, y, r, rot, seed) {
    c.save();
    c.translate(x, y); c.rotate(rot);
    const g = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, "#dff2b4"); g.addColorStop(0.6, "#9fce62"); g.addColorStop(1, "#4f8a2c");
    ell(c, 0, 0, r, r * 0.94, g);
    c.strokeStyle = "rgba(240,252,215,.85)"; c.lineCap = "round";
    const rd = rng(seed);
    c.lineWidth = r * 0.07;
    c.beginPath(); c.moveTo(-r * 0.1, r * 0.85); c.quadraticCurveTo(-r * 0.25, 0, r * 0.1, -r * 0.8); c.stroke();
    c.lineWidth = r * 0.035;
    for (let i = 0; i < 5; i++) {
      const yy = r * (0.6 - i * 0.28);
      c.beginPath(); c.moveTo(-r * 0.12, yy); c.quadraticCurveTo(-r * 0.5, yy - r * 0.1, -r * (0.6 + rd() * 0.15), yy - r * 0.35); c.stroke();
      c.beginPath(); c.moveTo(-r * 0.1, yy - 2); c.quadraticCurveTo(r * 0.4, yy - r * 0.1, r * (0.55 + rd() * 0.15), yy - r * 0.35); c.stroke();
    }
    c.strokeStyle = "rgba(54,104,28,.6)"; c.lineWidth = r * 0.045;
    c.beginPath(); c.arc(r * 0.1, 0, r * 0.82, -1.2, 1.0); c.stroke();
    c.beginPath(); c.arc(-r * 0.4, r * 0.1, r * 0.95, -0.9, 0.5); c.stroke();
    c.restore();
  }

  // 奥の棚に置いた材料（使うと減る）
  function drawShelf(c, s) {
    ell(c, 112, 74, 60, 8, "rgba(0,0,0,.35)");
    if (!s.usedCabbage) {
      if (s.cut) {
        strands(c, 112, 60, 46, 11, 0, 26, 110, 4, CABBAGE, 12);
        c.fillStyle = "#c9ced4"; c.beginPath(); c.moveTo(56, 50); c.lineTo(168, 50); c.quadraticCurveTo(156, 80, 112, 80); c.quadraticCurveTo(68, 80, 56, 50); c.fill();
        c.fillStyle = "#eef1f4"; c.fillRect(54, 47, 116, 5);
      } else {
        c.fillStyle = "#b5793f"; c.fillRect(52, 70, 120, 9);
        c.fillStyle = "#8a5527"; c.fillRect(52, 76, 120, 3);
        drawHead(c, 112, 43, 31, 0.15, 3);
      }
    } else {
      c.fillStyle = "#c9ced4"; c.beginPath(); c.moveTo(56, 50); c.lineTo(168, 50); c.quadraticCurveTo(156, 80, 112, 80); c.quadraticCurveTo(68, 80, 56, 50); c.fill();
      ell(c, 112, 50, 57, 6, "#6e757d");
    }
    // 生地のボウル
    ell(c, 604, 74, 52, 8, "rgba(0,0,0,.35)");
    c.fillStyle = "#7b2d1e"; c.beginPath(); c.moveTo(554, 46); c.lineTo(654, 46); c.quadraticCurveTo(644, 80, 604, 80); c.quadraticCurveTo(564, 80, 554, 46); c.fill();
    ell(c, 604, 46, 50, 8, "#561c11");
    if (!s.usedBatter && !s.flags.mix) ell(c, 604, 48, 45, 6, "#f9e6b4");
    // ソース容器
    c.fillStyle = "#451a03"; c.beginPath(); c.roundRect(486, 30, 34, 50, 7); c.fill();
    c.fillStyle = "#dc2626"; c.beginPath(); c.moveTo(492, 30); c.lineTo(514, 30); c.lineTo(505, 12); c.lineTo(501, 12); c.fill();
    c.fillStyle = "#faf7f2"; c.fillRect(486, 46, 34, 20);
    c.fillStyle = "#dc2626"; c.font = "700 13px 'Shippori Mincho',serif"; c.textAlign = "center"; c.fillText("ひろ", 503, 61);
    // 青のり缶
    c.fillStyle = "#15803d"; c.fillRect(442, 44, 30, 36); c.fillStyle = "#d8dde2"; c.fillRect(440, 38, 34, 8);
    c.fillStyle = "#fff"; c.font = "700 10px 'Zen Maru Gothic',sans-serif"; c.fillText("青のり", 457, 66);
  }

  // ----- 重なりの描画 -----
  const CABBAGE = ["#e9f5c9", "#d3eaa6", "#b7dc80", "#93c859", "#f5fbe6", "#78b143"];
  const CABBAGE_C = ["#e8ecb9", "#d2dd92", "#b6c86c", "#9ab251", "#f0f0cf"];
  const NOODLE = ["#f2c063", "#dd9c38", "#f9dc94", "#c17f24", "#ecb250"];
  const NOODLE_B = ["#8a541c", "#6b3c12", "#a8702c", "#4f2a0d"];

  // ドーム面 (cx, base-h) に線状の具を散らす
  function strands(c, cx, y, R, RY, h0, bulge, n, seed, cols, len, wall = 0) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt(r()) * 1.02, th = r() * TAU;
      pts.push([q * Math.cos(th) * R, RY * q * Math.sin(th) - bulge * (1 - Math.min(1, q * q)), q * Math.sin(th)]);
    }
    for (let i = 0; i < wall; i++) {
      const th = r() * Math.PI;
      pts.push([Math.cos(th) * R * (0.98 + r() * 0.06), RY * Math.sin(th) + r() * h0, 1 + r()]);
    }
    pts.sort((a, b) => a[2] - b[2]);
    c.lineCap = "round";
    for (const [px, py] of pts) {
      const a = r() * Math.PI, l = len * (0.6 + r() * 0.7);
      const dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l * 0.28;
      c.strokeStyle = pick(r, cols);
      c.beginPath();
      c.moveTo(cx + px - dx, y + py - dy);
      c.quadraticCurveTo(cx + px + (r() - 0.5) * l * 0.6, y + py + (r() - 0.5) * l * 0.6, cx + px + dx, y + py + dy);
      c.stroke();
    }
  }

  // 側面＋ドーム天面のベース
  function slab(c, g, h, b, side, top, rf = 1) {
    const R = g.R * rf, RY = g.RY * rf;
    c.fillStyle = side;
    for (let i = 0; i <= 6; i++) ell(c, g.cx, g.base - g.H - (h * i) / 6, R, RY, side);
    const y = g.base - g.H - h, B = g.B + b;
    const gr = c.createRadialGradient(g.cx - R * 0.25, y - B - RY * 0.5, R * 0.1, g.cx, y - B * 0.4, R * 1.15);
    gr.addColorStop(0, top[0]); gr.addColorStop(1, top[1]);
    const n = B > 3 ? 20 : 1;
    for (let i = 0; i < n; i++) {
      const q = 1 - i / n;
      ell(c, g.cx, y - B * (1 - q * q), R * q, RY * q, gr);
    }
  }
  const onTop = (g, u, v, lift = 0) => [g.cx + g.R * u, g.base - g.H - lift - g.B * Math.max(0, 1 - u * u - v * v) + g.RY * v];

  // 布のように垂れる縁（生地・卵・ソース）
  function skirt(c, g, drop, fill, seed, wild = 0.35, rf = 1.02) {
    const r = rng(seed), N = 40, k1 = 5 + r() * 3, k2 = 9 + r() * 5, p1 = r() * 6, p2 = r() * 6;
    const R = g.R * rf, RY = g.RY * rf, y = g.base - g.H;
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(g.cx, y, R, RY, 0, Math.PI, 0);
    for (let i = 0; i <= N; i++) {
      const th = (Math.PI * i) / N;
      const d = drop * (1 - wild + wild * (Math.sin(th * k1 + p1) * 0.6 + Math.sin(th * k2 + p2) * 0.4)) * Math.pow(Math.sin(th), 0.25);
      c.lineTo(g.cx + R * Math.cos(th), y + RY * Math.sin(th) + d);
    }
    c.closePath(); c.fill();
  }

  const DRAW = {
    crepe(c, g, l) {
      if (g.H < 1) { // いちばん下：薄いクレープ
        ell(c, g.cx, g.base, g.R * 1.05, g.RY * 1.05, "#b8813b");
        ell(c, g.cx, g.base - 1, g.R * 1.045, g.RY * 1.04, l.cooked ? "#e2b565" : "#f0d594");
        const gr = c.createRadialGradient(g.cx - 30, g.base - 18, 10, g.cx, g.base, g.R);
        gr.addColorStop(0, "#fdf1cd"); gr.addColorStop(0.8, "#f7e3ae"); gr.addColorStop(1, "#ecca85");
        ell(c, g.cx, g.base - 1.5, g.R * 1.02, g.RY * 1.01, gr);
        c.strokeStyle = "rgba(214,170,96,.45)"; c.lineWidth = 2.5;
        for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(g.cx, g.base - 3, g.R * i * 0.25, g.RY * i * 0.25, 0, 0.3 * i, 5.2 + 0.2 * i); c.stroke(); }
        bubbles(c, g, l.seed, 26, "rgba(190,140,70,.45)");
        g.H += 1.5;
        return;
      }
      g.H += 1;
      const cooked = l.cooked;
      // 薄皮：縁はほとんど垂らさず、厚みもごくわずかに
      skirt(c, g, cooked ? 5 : 22, cooked ? "#d9a450" : "#f3dda2", l.seed, cooked ? 0.35 : 0.75, 1.03);
      slab(c, g, 1, 0, cooked ? "#d9a450" : "#f3dda2", cooked ? ["#f9dfa0", "#dfac58"] : ["#fff6da", "#f3dda2"], 1.03);
      g.H += 1;
      if (cooked) toast(c, g, l.seed, 34, "#a9662040"); else shine(c, g, 0.5);
    },
    powder(c, g, l) {
      const r = rng(l.seed);
      for (let i = 0; i < 190; i++) {
        const q = Math.sqrt(r()) * 0.94, th = r() * TAU;
        const [x, y] = onTop(g, q * Math.cos(th), q * Math.sin(th), 1);
        c.fillStyle = pick(r, ["#b57a3e", "#8f5a28", "#d29a5c", "#a56a33"]);
        ell(c, x, y, 1 + r() * 2.2, 0.8 + r() * 1.2, c.fillStyle);
      }
    },
    cabbage(c, g, l) {
      let h = l.cooked ? 20 : 26, b = l.cooked ? 22 : 48;
      if (l.flat) { h *= 0.4; b *= 0.25; }
      const cols = l.cooked || l.flat ? CABBAGE_C : CABBAGE;
      slab(c, g, h, b, cols[3], [cols[2], cols[3]], 0.99);
      g.H += h; g.B += b;
      c.lineWidth = l.rough ? 6 : 2.6;
      strands(c, g.cx, g.base - g.H, g.R * 0.99, g.RY * 0.99, h, g.B, l.rough ? 120 : 330, l.seed, cols, l.rough ? 24 : 30, l.rough ? 40 : 130);
    },
    whole(c, g, l) {
      const k = l.flat ? 0.75 : 1;
      const y = g.base - g.H;
      ell(c, g.cx, y, g.R * 0.75, g.RY * 0.7, "rgba(20,40,5,.35)");
      drawHead(c, g.cx - 62, y - 38 * k, 46 * k, -0.5, l.seed);
      drawHead(c, g.cx + 64, y - 36 * k, 44 * k, 0.7, l.seed + 1);
      drawHead(c, g.cx + 2, y - 30 * k, 52 * k, 0.1, l.seed + 2);
      if (l.flat) { c.strokeStyle = "#f4fbe0"; c.lineWidth = 3; c.beginPath(); c.moveTo(g.cx - 12, y - 66); c.lineTo(g.cx, y - 44); c.lineTo(g.cx - 8, y - 30); c.lineTo(g.cx + 6, y - 8); c.stroke(); }
      g.H += 66 * k; g.B = 12;
    },
    toppings(c, g, l) {
      const k = l.flat ? 0.4 : 1, y0 = g.H;
      g.H += 7 * k; g.B += 5 * k;
      c.lineWidth = 4;
      strands(c, g.cx, g.base - g.H, g.R * 0.93, g.RY * 0.93, g.H - y0, g.B, 74, l.seed, l.cooked ? ["#e9ddb5", "#d9c894", "#f1e8c9"] : ["#fbf7e8", "#efe6cb", "#fffdf4"], 30, 26);
      const r = rng(l.seed + 5);
      for (let i = 0; i < 130; i++) {
        const q = Math.sqrt(r()) * 0.93, th = r() * TAU;
        const [x, y] = onTop(g, q * Math.cos(th), q * Math.sin(th), 2);
        const kind = i % 3;
        if (kind === 0) { c.strokeStyle = pick(r, ["#2f9e44", "#51b356", "#1f7a33"]); c.lineWidth = 2; ell(c, x, y, 3.6, 2.6); c.stroke(); }
        else if (kind === 1) ell(c, x, y, 2.5 + r() * 2, 2 + r() * 1.5, pick(r, ["#e0a136", "#f0bd5a", "#c58220"]));
        else ell(c, x, y, 3, 2.4, "#f2c94c");
      }
    },
    pork(c, g, l) {
      const cooked = l.cooked;
      g.H += 3;
      const r = rng(l.seed);
      [-0.62, -0.2, 0.22, 0.64].forEach((v, i) => {
        const span = Math.sqrt(1 - v * v) * 1.04, off = (r() - 0.5) * 0.08;
        const path = (dy) => {
          c.beginPath();
          for (let k = 0; k <= 22; k++) {
            const u = -span + (2 * span * k) / 22 + off;
            const [x, y] = onTop(g, u, v, 0);
            const yy = y + dy + Math.sin(k * 0.95 + i * 2) * 3;
            if (k) c.lineTo(x, yy); else c.moveTo(x, yy);
          }
        };
        c.lineCap = "butt"; c.lineJoin = "round";
        path(3); c.lineWidth = 23; c.strokeStyle = cooked ? "#7f4526" : "#b65a53"; c.stroke();
        path(0); c.lineWidth = 22; c.strokeStyle = cooked ? "#bd7a50" : "#f09a93"; c.stroke();
        path(-5); c.lineWidth = 5; c.strokeStyle = cooked ? "#e6bd8d" : "#fff0eb"; c.stroke();
        path(4); c.lineWidth = 3.5; c.stroke();
        path(8); c.lineWidth = 2; c.strokeStyle = cooked ? "#99532f" : "#d9716a"; c.stroke();
      });
      if (!cooked) { // つなぎ生地
        c.strokeStyle = "rgba(253,243,212,.95)"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath();
        for (let k = 0; k <= 60; k++) {
          const a = k * 0.42, q = 0.12 + (k / 60) * 0.72;
          const [x, y] = onTop(g, q * Math.cos(a), q * Math.sin(a), 3);
          if (k) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.stroke();
      }
    },
    noodle(c, g, l) {
      const h = l.flat ? 11 : 22, cols = l.burnt ? NOODLE_B : NOODLE;
      slab(c, g, h, 2, l.burnt ? "#4a270c" : "#b8731f", l.burnt ? ["#8a541c", "#4a270c"] : ["#e2a648", "#b8731f"], 1.0);
      g.H += h; g.B += 2;
      c.lineWidth = 3.4 * Math.max(0.75, g.R / 148);
      strands(c, g.cx, g.base - g.H, g.R, g.RY, h, g.B, Math.round(190 * g.R / 148), l.seed, cols, 52 * g.R / 148 + 8, Math.round(95 * g.R / 148));
    },
    egg(c, g, l) {
      const burnt = l.burnt;
      const edge = burnt ? "#8a4b14" : "#e6a417";
      if (g.H < 1) { // 鉄板の上に広げた卵
        ell(c, g.cx, g.base + 2, g.R * 1.08, g.RY * 1.1, burnt ? "#5d3010" : "#fff3d2");
        ell(c, g.cx, g.base, g.R * 1.05, g.RY * 1.05, edge);
        g.H += 2;
        const gr = c.createRadialGradient(g.cx - 20, g.base - 12, 5, g.cx, g.base, g.R);
        gr.addColorStop(0, "#ffe07a"); gr.addColorStop(1, burnt ? "#c9821f" : "#fbbf24");
        ell(c, g.cx, g.base - 2, g.R, g.RY, gr);
        marble(c, g, l.seed);
        g.H += 3;
        return;
      }
      g.H += 1;
      skirt(c, g, 8, edge, l.seed, 0.4, 1.03);
      slab(c, g, 1, 0, edge, burnt ? ["#e6ab45", "#a9661c"] : ["#ffe27c", "#f8b62b"], 1.03);
      g.H += 1;
      marble(c, g, l.seed);
      toast(c, g, l.seed, burnt ? 40 : 14, burnt ? "#5d301066" : "#c9761a45");
    },
    sauce(c, g, l) {
      if (g.H < 1) { // 鉄板に直がけ
        blob(c, g.cx, g.base, g.R * 1.1, g.RY * 1.1, l.seed, "#2c0f02", 0.16);
        blob(c, g.cx, g.base - 2, g.R * 1.02, g.RY * 1.0, l.seed, "#451a03", 0.16);
        bubbles(c, g, l.seed, 46, "rgba(190,110,50,.5)");
        shine(c, g, 0.5); nori(c, g, l.seed, 0.9);
        g.H += 2;
        return;
      }
      const drip = l.drip;
      g.H += 1;
      skirt(c, g, drip ? 62 : 20, "#3a1502", l.seed, drip ? 0.85 : 0.75, 0.97);
      slab(c, g, 2, 0, "#3a1502", ["#8a3f10", "#451a03"], 0.97);
      g.H += 2;
      // ハケ目のツヤ
      c.lineCap = "round";
      for (let i = 0; i < 7; i++) {
        const v = -0.66 + i * 0.22, sp = Math.sqrt(1 - v * v) * 0.78;
        c.beginPath();
        for (let k = 0; k <= 12; k++) {
          const u = -sp + (2 * sp * k) / 12;
          const [x, y] = onTop(g, u, v + Math.sin(k + i) * 0.02, 0);
          if (k) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.lineWidth = 3; c.strokeStyle = i % 2 ? "rgba(190,96,36,.4)" : "rgba(25,8,0,.28)"; c.stroke();
      }
      shine(c, g, 0.75); nori(c, g, l.seed, 0.9);
      // 紅しょうが
      if (!drip) {
        const r = rng(l.seed + 9); c.lineWidth = 3.4;
        for (let i = 0; i < 20; i++) {
          const [x, y] = onTop(g, (r() - 0.5) * 0.24, (r() - 0.5) * 0.3, 4 + r() * 8);
          const a = r() * Math.PI;
          c.strokeStyle = pick(r, ["#dc2626", "#f05252", "#b91c1c"]);
          c.beginPath(); c.moveTo(x - Math.cos(a) * 8, y - Math.sin(a) * 4); c.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 4); c.stroke();
        }
      }
    },
    mix(c, g, l) {
      const h = l.flat ? 14 : 34, b = l.flat ? 2 : 9, ck = l.cooked;
      const s = l.sauce ? ["#b77b3a", "#8f5722", "#6f3f16"] : ck ? ["#e9bb66", "#c98d3a", "#a86c25"] : ["#f8e3ac", "#e7c57f", "#cfa35a"];
      slab(c, g, h, b, s[2], [s[0], s[1]], 1.0);
      g.H += h; g.B += b;
      const r = rng(l.seed);
      for (let i = 0; i < 170; i++) {
        let x, y;
        if (i < 120) { const q = Math.sqrt(r()) * 0.95, th = r() * TAU; [x, y] = onTop(g, q * Math.cos(th), q * Math.sin(th)); }
        else { const th = 0.1 + r() * (Math.PI - 0.2); x = g.cx + g.R * Math.cos(th); y = g.base - g.H + g.RY * Math.sin(th) + 4 + r() * (h - 6); }
        const k = i % 5, a = r() * Math.PI;
        c.lineCap = "round"; c.lineWidth = k === 3 ? 7 : 4;
        c.strokeStyle = k === 3 ? (ck ? "#b8714a" : "#ef9a92") : k === 4 && l.noodle ? "#f2c063" : k === 2 ? "#3f9b45" : pick(r, CABBAGE);
        const len = k === 4 && l.noodle ? 15 : k === 2 ? 2 : 7;
        c.beginPath(); c.moveTo(x - Math.cos(a) * len, y - Math.sin(a) * len * 0.4); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.4); c.stroke();
      }
      if (ck) toast(c, g, l.seed, 30, "#7a431566");
    },
  };

  function blob(c, x, y, rx, ry, seed, fill, w) {
    const r = rng(seed), p = [r() * 6, r() * 6, r() * 6];
    c.fillStyle = fill; c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (TAU * i) / 60, k = 1 + w * (Math.sin(a * 3 + p[0]) * 0.5 + Math.sin(a * 5 + p[1]) * 0.35 + Math.sin(a * 9 + p[2]) * 0.2);
      c.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
    }
    c.fill();
  }
  function bubbles(c, g, seed, n, col) {
    const r = rng(seed + 3); c.strokeStyle = col; c.lineWidth = 1.5;
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt(r()) * 0.9, th = r() * TAU, s = 1.5 + r() * 3.5;
      ell(c, g.cx + g.R * q * Math.cos(th), g.base - 3 + g.RY * q * Math.sin(th), s, s * 0.6); c.stroke();
    }
  }
  function toast(c, g, seed, n, col) {
    const r = rng(seed + 11);
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt(r()) * 0.9, th = r() * TAU;
      const [x, y] = onTop(g, q * Math.cos(th), q * Math.sin(th));
      blob(c, x, y, 4 + r() * 15, 2 + r() * 6, seed + i, col, 0.3);
    }
  }
  function marble(c, g, seed) {
    const r = rng(seed + 21);
    for (let i = 0; i < 12; i++) {
      const q = Math.sqrt(r()) * 0.8, th = r() * TAU;
      const [x, y] = onTop(g, q * Math.cos(th), q * Math.sin(th));
      const k = g.R / 148;
      blob(c, x, y, (8 + r() * 20) * k, (3 + r() * 6) * k, seed + i * 3, i % 3 ? "rgba(255,252,238,.72)" : "rgba(240,140,10,.45)", 0.45);
    }
  }
  function nori(c, g, seed, area) {
    const r = rng(seed + 31);
    for (let i = 0; i < 150; i++) {
      const q = Math.sqrt(r()) * area, th = r() * TAU;
      const [x, y] = onTop(g, q * Math.cos(th), q * Math.sin(th), 2);
      ell(c, x, y, 1 + r() * 2.4, 0.8 + r() * 1.3, pick(r, ["#15803d", "#1f9a4b", "#0f6630", "#3fae5c"]));
    }
  }
  function shine(c, g, a) {
    c.strokeStyle = `rgba(255,240,215,${a * 0.6})`; c.lineCap = "round"; c.lineWidth = 6; c.beginPath();
    for (let k = 0; k <= 12; k++) {
      const th = Math.PI * (1.08 + 0.36 * (k / 12));
      const [x, y] = onTop(g, 0.72 * Math.cos(th), 0.72 * Math.sin(th), 1);
      if (k) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
  }

  function drawStack(c, layers, at) {
    const g = { cx: at.x, base: at.y, R: at.R, RY: at.RY, H: 0, B: 0 };
    layers.forEach((l) => DRAW[l.t](c, g, l));
    return g;
  }
  function shadow(c, at, k = 1, a = 0.45) {
    ell(c, at.x, at.y + 8, at.R * 1.14 * k, at.RY * 1.18 * k, `rgba(0,0,0,${a})`);
  }

  // 鉄板にこぼれたもの
  function drawFloor(c, s) {
    const { x, y, R, RY } = BODY;
    c.save(); c.beginPath(); c.rect(0, 92, W, 324); c.clip();
    if (s.juice) { blob(c, x, y + 8, R * 1.34, RY * 1.36, 5, "rgba(190,200,120,.28)", 0.2); }
    if (s.pool) {
      const k = 1.12 + Math.min(1.6, s.pool) * 0.13, sc = s.layers.some((l) => l.t === "sauce" || l.sauce);
      blob(c, x, y + 8, R * k, RY * (k + 0.05), 9, sc ? "rgba(44,15,2,.95)" : "rgba(246,225,170,.95)", 0.22);
      if (sc) { blob(c, x + 4, y + 6, R * k * 0.95, RY * k * 0.95, 9, "#5a2608", 0.22); bubbles(c, { cx: x, base: y + 10, R: R * k, RY: RY * k }, 4, 40, "rgba(220,140,80,.4)"); }
    }
    if (s.crumbs) {
      const r = rng(77); c.lineCap = "round";
      for (let i = 0; i < Math.min(120, s.crumbs); i++) {
        const th = r() * TAU, q = 1.08 + r() * 0.55, a = r() * 3, l = 5 + r() * 9;
        const px = x + Math.cos(th) * R * q, py = y + 4 + Math.sin(th) * RY * q * 1.12;
        if (py > 408) continue;
        c.strokeStyle = i % 6 === 5 ? "#e0a136" : pick(r, s.flags.mix ? ["#eccf8e", "#b7dc80", "#e0b765"] : CABBAGE); c.lineWidth = 3;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l * 0.4); c.stroke();
      }
    }
    c.restore();
  }
  function drawSide(c, kind, o) {
    const at = SIDE[kind];
    shadow(c, at, 1, 0.4);
    if (kind === "noodle") drawStack(c, [{ t: "noodle", seed: o.seed, burnt: o.age > 4 }], at);
    else if (o.sunny) { // 早すぎた卵：目玉焼き状態
      const burnt = o.age > 3;
      blob(c, at.x, at.y + 2, at.R * 0.98, at.RY * 1.05, o.seed, burnt ? "#4a2509" : "#e3b565", 0.26);
      blob(c, at.x, at.y, at.R * 0.92, at.RY * 0.96, o.seed, burnt ? "#e9d2a5" : "#fffdf5", 0.26);
      const gr = c.createRadialGradient(at.x - 8, at.y - 20, 2, at.x, at.y - 8, 32);
      gr.addColorStop(0, "#ffe08a"); gr.addColorStop(0.5, "#f59e0b"); gr.addColorStop(1, burnt ? "#8a4b14" : "#d97706");
      ell(c, at.x + 4, at.y - 3, 31, 14, "rgba(190,120,20,.35)");
      ell(c, at.x + 2, at.y - 10, 28, 17, gr);
      ell(c, at.x - 8, at.y - 18, 7, 3, "rgba(255,255,255,.85)");
    } else drawStack(c, [{ t: "egg", seed: o.seed, burnt: o.age > 3 }], at);
  }

  // ----- スプライト化（毎フレーム描き直さない） -----
  const SP = { x0: 110, y0: 60, w: 500, h: 372 };
  const SCALE = 2;
  function bodySprite(s) {
    const [cv, c] = makeCanvas(SP.w, SP.h, SCALE);
    c.translate(-SP.x0, -SP.y0);
    drawStack(c, s.layers, BODY);
    return cv;
  }
  function sceneSprite(s) { // 本体以外（背景・こぼれ・横の具）
    const [cv, c] = makeCanvas(W, H, SCALE);
    c.drawImage(bg(), 0, 0, W, H);
    drawShelf(c, s); drawFloor(c, s);
    for (const k in s.side) drawSide(c, k, s.side[k]);
    return cv;
  }
  let bgCache = null;
  function bg() {
    if (!bgCache) { const [cv, c] = makeCanvas(W, H, SCALE); drawBackdrop(c); bgCache = cv; }
    return bgCache;
  }
  function drawStatic(c, s) {
    c.drawImage(bg(), 0, 0, W, H);
    drawShelf(c, s); drawFloor(c, s);
    for (const k in s.side) drawSide(c, k, s.side[k]);
    if (s.layers.length) { shadow(c, BODY); drawStack(c, s.layers, BODY); }
  }

  // ----- ヘラ -----
  function spatula(c, x, y, ang, flipX) {
    c.save(); c.translate(x, y); c.scale(flipX ? -1 : 1, 1); c.rotate(ang);
    const g = c.createLinearGradient(0, -8, 0, 10);
    g.addColorStop(0, "#f6f8fa"); g.addColorStop(1, "#9aa2ab");
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 34); c.lineTo(-74, 24); c.lineTo(-74, -24); c.closePath(); c.fill();
    c.fillStyle = "#7c8590"; c.fillRect(-104, -6, 32, 12);
    c.fillStyle = "#7a4a25"; c.beginPath(); c.roundRect(-176, -10, 76, 20, 8); c.fill();
    c.restore();
  }

  // =======================================================
  // 4. アニメーション
  // =======================================================
  const canvas = $("teppan");
  const ctx = canvas.getContext("2d");
  const dishCanvas = $("dishCanvas");
  const dishCtx = dishCanvas.getContext("2d");

  let shown = newState();       // いま画面に描いている状態
  let spr = null;               // { scene, body }
  let anim = null;              // 再生中のアニメーション
  let queue = [];
  let onIdle = null;            // 全部終わったら呼ぶ
  const refresh = (s) => ({ s, scene: sceneSprite(s), body: s.layers.length ? bodySprite(s) : null });

  const DUR = { cut: 1150, batter: 900, powder: 700, cabbage: 800, toppings: 800, pork: 750, flip1: 1150, flip2: 1150, noodle: 800, merge: 1100, egg: 750, onEgg: 1100, sauce: 950, mix: 1300, press: 900 };

  function startNext() {
    if (!queue.length) { anim = null; if (onIdle) { const fn = onIdle; onIdle = null; fn(); } return; }
    const id = queue.shift();
    const next = apply(shown, id);
    const r = rng(next.seed * 13);
    anim = {
      id, t: 0, dur: DUR[id] * (REDUCED ? 0.6 : 1), from: spr, to: refresh(next),
      bits: Array.from({ length: id === "pork" ? 4 : id === "cabbage" ? 70 : 46 }, () => ({ q: Math.sqrt(r()), th: r() * TAU, d: r() * 0.45, a: r() * 6, k: r(), v: r() })),
      fired: {},
    };
    shown = next;
    SFX.action(id, next);
  }

  function drawBody(c, sp, x = 0, y = 0, rot = 0, sx = 1, sy = 1, alpha = 1) {
    if (!sp.body) return;
    c.save();
    c.globalAlpha = alpha;
    const px = BODY.x, py = BODY.y - (rot ? 45 : 0);
    c.translate(px + x, py + y); c.rotate(rot); c.scale(sx, sy); c.translate(-px, -py);
    c.drawImage(sp.body, SP.x0, SP.y0, SP.w, SP.h);
    c.restore();
  }

  function fallingBits(c, a, p, target) {
    const whole = a.id === "cabbage" && a.to.s.layers.some((l) => l.t === "whole" && !l.cooked);
    if (whole) {
      const q = clamp(p / 0.5), y = -60 + (BODY.y - 20 + 60) * q * q;
      drawHead(c, BODY.x, y, 50, p * 5, 3); return;
    }
    for (const b of a.bits) {
      const q = clamp((p - b.d * 0.7) / 0.42);
      if (q <= 0 || q >= 1) continue;
      const tx = target.x + Math.cos(b.th) * b.q * target.R * 0.9;
      const ty = target.y - 40 + Math.sin(b.th) * b.q * target.RY * 0.9;
      const y = -20 + (ty + 20) * q * q, x = tx + (360 - tx) * 0.25 * (1 - q);
      const ang = b.a + q * 5;
      c.lineCap = "round";
      const line = (l, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.cos(ang) * l, y - Math.sin(ang) * l); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke(); };
      switch (a.id) {
        case "powder": ell(c, x, y, 2, 2, "#c98f52"); break;
        case "cabbage": line(14, 3.4, CABBAGE[(b.k * 6) | 0]); break;
        case "toppings": if (b.k < 0.4) line(13, 4.5, "#fbf7e8"); else if (b.k < 0.7) { c.strokeStyle = "#2f9e44"; c.lineWidth = 2.5; ell(c, x, y, 5, 4); c.stroke(); } else ell(c, x, y, 4, 4, "#e0a136"); break;
        case "pork": line(52, 22, "#f09a93"); line(50, 5, "#fff0eb"); break;
        case "noodle": line(19, 4, NOODLE[(b.k * 5) | 0]); break;
      }
    }
  }

  function drawAnim(c, a, now) {
    const p = clamp(a.t / a.dur), from = a.from, to = a.to;
    const fire = (k, at, fn) => { if (p >= at && !a.fired[k]) { a.fired[k] = 1; fn(); } };
    const mix = (q) => { // シーンのクロスフェード
      c.drawImage(from.scene, 0, 0, W, H);
      if (q > 0) { c.globalAlpha = clamp(q); c.drawImage(to.scene, 0, 0, W, H); c.globalAlpha = 1; }
    };
    const restShadow = (sp) => { if (sp.body) shadow(c, BODY); };

    switch (a.id) {
      case "flip1": case "flip2": {
        const q = clamp((p - 0.24) / 0.5), air = Math.sin(Math.PI * q);
        mix((p - 0.72) / 0.06);
        if (from.body) {
          shadow(c, BODY, 1 - air * 0.35, 0.45 - air * 0.2);
          const sc = 1 - air * 0.22;
          if (q < 0.5) drawBody(c, from, 0, -air * 78 - 4 * clamp(p / 0.24), q * Math.PI, sc, sc);
          else {
            const land = clamp((p - 0.74) / 0.26), bounce = Math.sin(land * Math.PI * 2) * (1 - land) * 0.09;
            drawBody(c, to, 0, -air * 78, (q - 1) * Math.PI, sc * (1 + bounce), sc * (1 - bounce));
          }
        }
        // ヘラ：左右から差し込んで跳ね上げる
        const s1 = ease(clamp(p / 0.22)), out = ease(clamp((p - 0.5) / 0.3));
        const sx = -190 + s1 * 176 - out * 230;
        const tilt = -0.18 - Math.sin(Math.PI * clamp((p - 0.2) / 0.4)) * 0.75;
        if (p < 0.82) {
          const top = BODY.y + 6 - air * 46;
          spatula(c, BODY.x - BODY.R + 36 + sx, top, tilt, false);
          spatula(c, BODY.x + BODY.R - 36 - sx, top, tilt, true);
        }
        fire("land", 0.74, () => { SFX.land(!!to.body); if (to.body) burst(BODY.x, BODY.y, 22); });
        break;
      }
      case "merge": case "onEgg": {
        const worked = to.s.layers.length !== from.s.layers.length;
        const dir = a.id === "merge" ? 1 : -1, reach = worked ? 196 : 34;
        const go = p < 0.5 ? ease(p / 0.5) : 1 - ease((p - 0.5) / 0.5);
        const hop = p < 0.5 ? Math.sin(Math.PI * clamp(p / 0.48)) * 74 : Math.sin(Math.PI * clamp((p - 0.52) / 0.48)) * 26;
        const sp = p < 0.5 ? from : to;
        c.drawImage(sp.scene, 0, 0, W, H);
        c.save(); c.translate(dir * reach * go, 0); if (sp.body) shadow(c, BODY, 1 - hop / 300, 0.4); c.restore();
        drawBody(c, sp, dir * reach * go, -hop);
        if (sp.body) spatula(c, BODY.x - dir * (BODY.R - 20) + dir * reach * go, BODY.y + 2 - hop, -0.25, dir < 0);
        if (worked) fire("land", 0.48, () => { SFX.land(true); burst(BODY.x + dir * reach, BODY.y, 16); });
        break;
      }
      case "cut": {
        mix((p - 0.82) / 0.15);
        restShadow(from); drawBody(c, p < 0.82 ? from : to);
        // まな板を手前に出して刻む
        const inn = ease(clamp(p / 0.14)) * (1 - ease(clamp((p - 0.84) / 0.16)));
        c.save(); c.translate(0, (1 - inn) * 330);
        ell(c, 360, 336, 220, 26, "rgba(0,0,0,.4)");
        c.fillStyle = "#8a5527"; c.beginPath(); c.roundRect(150, 262, 420, 66, 12); c.fill();
        c.fillStyle = "#c98f55"; c.beginPath(); c.roundRect(150, 250, 420, 66, 12); c.fill();
        c.strokeStyle = "rgba(122,74,37,.35)"; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(164, 262 + i * 14); c.lineTo(556, 264 + i * 13); c.stroke(); }
        const cp = clamp((p - 0.14) / 0.68), kx = 290 + cp * 190;
        // 残りの玉
        c.save(); c.beginPath(); c.rect(kx, 0, 400, 400); c.clip(); drawHead(c, 420, 222, 66, 0.1, 3); c.restore();
        if (kx < 484) { c.save(); c.beginPath(); c.ellipse(kx, 222, 11, Math.max(0, Math.sqrt(Math.max(0, 66 * 66 - (420 - kx) ** 2))), 0, 0, TAU); c.fillStyle = "#f0f8d8"; c.fill(); c.strokeStyle = "#93c859"; c.lineWidth = 3; c.stroke(); c.restore(); }
        c.lineWidth = 3; strands(c, 252, 276, 62 * (0.3 + cp * 0.8), 18, 8, 44 * cp, Math.round(170 * cp), 4, CABBAGE, 30);
        const kn = Math.abs(Math.sin(cp * Math.PI * 8)) * 62;
        c.save(); c.translate(kx, 290 - kn); c.rotate(0.06);
        c.fillStyle = "#d9dee3"; c.beginPath(); c.moveTo(-7, 0); c.lineTo(9, 0); c.lineTo(12, -116); c.lineTo(-18, -116); c.fill();
        c.fillStyle = "#f7f9fb"; c.fillRect(-7, -112, 5, 110);
        c.fillStyle = "#5b3418"; c.beginPath(); c.roundRect(-14, -176, 24, 64, 7); c.fill();
        c.restore(); c.restore();
        break;
      }
      case "batter": {
        mix(p);
        restShadow(p > 0.2 ? to : from); drawBody(c, from);
        const q = ease(clamp((p - 0.1) / 0.75));
        c.save(); c.beginPath(); c.ellipse(BODY.x, BODY.y - (from.body ? 60 : 0), BODY.R * 1.3 * q, (from.body ? 170 : BODY.RY * 1.5) * q, 0, 0, TAU); c.clip(); drawBody(c, to); c.restore();
        if (p < 0.92) {
          const g = from.body ? 70 : 0, an = q * 15, x = BODY.x + Math.cos(an) * BODY.R * 0.78 * q, y = BODY.y - 10 - g + Math.sin(an) * BODY.RY * 0.78 * q;
          c.strokeStyle = "#a9b1ba"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x + 74, y - 150); c.stroke();
          ell(c, x, y, 28, 15, "#8b949e"); ell(c, x, y - 6, 28, 11, "#d7dce1"); ell(c, x, y - 5, 22, 7, "#f9e6b4");
        }
        break;
      }
      case "egg": {
        mix(0);
        const q = clamp((p - 0.36) / 0.5), at = SIDE.egg;
        c.save(); c.beginPath(); c.ellipse(at.x, at.y, at.R * 1.4 * ease(q), at.RY * 2 * ease(q) + 12 * q, 0, 0, TAU); c.clip(); c.drawImage(to.scene, 0, 0, W, H); c.restore();
        restShadow(from); drawBody(c, from);
        if (p < 0.62) {
          const op = clamp((p - 0.2) / 0.2), y = 160;
          for (const d of [-1, 1]) {
            c.save(); c.translate(at.x + d * op * 22, y); c.rotate(d * op * 0.7);
            c.beginPath(); c.rect(d < 0 ? -40 : 0, -50, 40, 100); c.clip();
            ell(c, 0, 0, 26, 33, "#f3dcc0"); ell(c, -8, -12, 6, 9, "rgba(255,255,255,.7)"); c.restore();
          }
          if (op > 0.3) { const fy = y + (at.y - y) * clamp((p - 0.26) / 0.16); if (p < 0.44) { ell(c, at.x, fy, 18, 24, "rgba(255,253,245,.85)"); ell(c, at.x, fy, 12, 12, "#f59e0b"); } }
        }
        break;
      }
      case "sauce": {
        mix((p - 0.3) / 0.5);
        restShadow(from); drawBody(c, from);
        const q = clamp((p - 0.12) / 0.66);
        c.save(); c.beginPath(); c.rect(0, 0, BODY.x - 210 + 420 * q, H); c.clip(); drawBody(c, to); c.restore();
        if (p < 0.86) {
          const x = BODY.x - 150 + 300 * q, y = 92 + Math.sin(q * 26) * 12;
          if (q > 0 && q < 1) { c.strokeStyle = "#451a03"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 8, y + 60, x - 14, 235); c.stroke(); }
          c.save(); c.translate(x, y); c.rotate(Math.PI + 0.3);
          c.fillStyle = "#dc2626"; c.beginPath(); c.moveTo(-13, 24); c.lineTo(13, 24); c.lineTo(3, 0); c.lineTo(-3, 0); c.fill();
          c.fillStyle = "#451a03"; c.beginPath(); c.roundRect(-22, 22, 44, 78, 9); c.fill(); c.fillStyle = "#faf7f2"; c.fillRect(-22, 42, 44, 30); c.restore();
        }
        break;
      }
      case "mix": {
        mix((p - 0.6) / 0.2);
        restShadow(p < 0.5 ? from : to);
        if (p < 0.7) drawBody(c, from, 0, 0, 0, 1, 1, 1 - clamp((p - 0.1) / 0.3));
        if (p > 0.66) { const q = clamp((p - 0.66) / 0.3), b = Math.sin(q * Math.PI) * 0.12; drawBody(c, to, 0, 0, 0, 0.5 + 0.5 * ease(q) + b, 0.5 + 0.5 * ease(q) - b, clamp(q * 3)); }
        const yy = p < 0.62 ? (1 - ease(clamp(p / 0.18))) * -280 : -ease(clamp((p - 0.66) / 0.3)) * 330;
        c.save(); c.translate(360, 232 + yy); if (p > 0.6) c.rotate(Math.sin(clamp((p - 0.6) / 0.25) * Math.PI) * 0.5);
        ell(c, 0, 0, 138, 42, "#6b737c"); ell(c, 0, 4, 126, 34, "#f3dda2");
        c.save(); ell(c, 0, 4, 126, 34); c.clip();
        for (const b of a.bits) { const an = b.th + p * 17, r2 = b.q; c.strokeStyle = b.k < 0.55 ? CABBAGE[(b.v * 6) | 0] : b.k < 0.75 ? "#f09a93" : b.k < 0.88 ? "#f2c063" : "#2f9e44"; c.lineWidth = 6; c.lineCap = "round"; const x = Math.cos(an) * 116 * r2, y = 4 + Math.sin(an) * 29 * r2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.sin(an) * 14, y + Math.cos(an) * 5); c.stroke(); }
        c.restore();
        const gr = c.createLinearGradient(-138, 0, 138, 0); gr.addColorStop(0, "#8d969f"); gr.addColorStop(0.35, "#e3e7eb"); gr.addColorStop(1, "#737c86");
        c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, 138, 42, 0, 0, Math.PI); c.bezierCurveTo(-130, 92, -60, 110, 0, 110); c.bezierCurveTo(60, 110, 130, 92, 138, 0); c.fill();
        c.strokeStyle = "#f2f5f7"; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 138, 42, 0, 0, Math.PI); c.stroke();
        const sx = Math.cos(p * 17) * 64, sy = Math.sin(p * 17) * 14; c.strokeStyle = "#8a5527"; c.lineWidth = 13; c.lineCap = "round"; c.beginPath(); c.moveTo(sx, sy + 4); c.lineTo(sx * 0.6 + 46, -140); c.stroke();
        c.restore();
        fire("land", 0.7, () => { SFX.land(true); burst(BODY.x, BODY.y, 20); });
        break;
      }
      case "press": {
        mix((p - 0.4) / 0.2);
        const down = p < 0.4 ? ease(p / 0.4) : p < 0.72 ? 1 : 1 - ease((p - 0.72) / 0.28);
        const sq = p > 0.3 && p < 0.75 ? Math.sin(((p - 0.3) / 0.45) * Math.PI) : 0;
        restShadow(from);
        drawBody(c, p < 0.45 ? from : to, 0, 0, 0, 1 + sq * 0.12, 1 - sq * 0.36);
        const floor = from.body ? 232 : 316, y = -120 + (floor + 120) * down + Math.sin(p * 90) * sq * 3;
        c.fillStyle = "#7a4a25"; c.beginPath(); c.roundRect(346, y - 170, 28, 110, 9); c.fill();
        c.fillStyle = "#7c8590"; c.fillRect(352, y - 64, 16, 30);
        const gr = c.createLinearGradient(0, y - 36, 0, y + 16); gr.addColorStop(0, "#f3f6f8"); gr.addColorStop(1, "#9aa2ab");
        c.fillStyle = gr; c.beginPath(); c.moveTo(272, y - 36); c.lineTo(448, y - 36); c.lineTo(472, y + 16); c.lineTo(248, y + 16); c.fill();
        fire("land", 0.38, () => { SFX.squish(); burst(BODY.x, BODY.y, 30); });
        break;
      }
      default: { // 上から降ってくる具
        const target = a.id === "noodle" ? SIDE.noodle : BODY;
        const q = clamp((p - 0.42) / 0.4);
        mix(q);
        restShadow(q > 0 ? to : from);
        const b = Math.sin(clamp((p - 0.5) / 0.5) * Math.PI) * 0.05;
        if (a.id === "noodle") drawBody(c, from);
        else { if (q < 1) drawBody(c, from); drawBody(c, to, 0, 0, 0, 1 + b, 1 - b, q); }
        fallingBits(c, a, p, target);
        fire("land", 0.5, () => burst(target.x, target.y, a.id === "powder" ? 4 : 12));
      }
    }
  }

  // ----- 湯気と油はね -----
  const steamSprite = (() => {
    const [cv, c] = makeCanvas(64, 64, 1);
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.5, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    return cv;
  })();
  let steam = [], drops = [], steamAcc = 0;
  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      drops.push({ x: x + Math.cos(a) * 130, y: y + Math.sin(a) * 44, vx: Math.cos(a) * (40 + Math.random() * 90), vy: -80 - Math.random() * 130, life: 0.5 + Math.random() * 0.3 });
    }
    for (let i = 0; i < n / 2; i++) addSteam(x + (Math.random() - 0.5) * 260, y - 20, 1.5);
  }
  function addSteam(x, y, k = 1) {
    if (steam.length > 90) return;
    steam.push({ x, y, r: 24 + Math.random() * 26, vy: -(26 + Math.random() * 34) * k, ph: Math.random() * 6, t: 0, life: 2 + Math.random() * 1.6, k });
  }
  function stepParticles(dt) {
    steamAcc += dt * (shown.layers.length ? 13 : 5);
    while (steamAcc > 1) {
      steamAcc--;
      const spots = [];
      if (shown.layers.length) spots.push(BODY, BODY);
      for (const k in shown.side) spots.push(SIDE[k]);
      const s = spots.length ? spots[(Math.random() * spots.length) | 0] : { x: 360, y: 300, R: 330, RY: 60 };
      addSteam(s.x + (Math.random() - 0.5) * 2 * s.R, s.y - 10 - Math.random() * 60);
    }
    steam = steam.filter((p) => { p.t += dt; p.y += p.vy * dt; p.x += Math.sin(p.ph + p.t * 1.8) * 12 * dt; p.r += 13 * dt; return p.t < p.life; });
    drops = drops.filter((d) => { d.life -= dt; d.vy += 460 * dt; d.x += d.vx * dt; d.y += d.vy * dt; return d.life > 0; });
  }
  function drawParticles(c, now) {
    // じゅわじゅわ弾ける縁の油
    const sizzle = (at, n) => {
      for (let i = 0; i < n; i++) {
        const th = Math.random() * TAU, s = 1 + Math.random() * 2.4;
        c.fillStyle = "rgba(255,226,170,.6)";
        ell(c, at.x + Math.cos(th) * at.R * 1.09, at.y + 4 + Math.sin(th) * at.RY * 1.12, s, s * 0.7, c.fillStyle);
      }
    };
    if (!REDUCED) { if (shown.layers.length && !anim) sizzle(BODY, 9); for (const k in shown.side) sizzle(SIDE[k], 4); }
    for (const d of drops) ell(c, d.x, d.y, 2.2, 2.2, "rgba(255,220,150,.9)");
    for (const p of steam) {
      const a = Math.sin(Math.PI * clamp(p.t / p.life)) * 0.36 * p.k;
      c.globalAlpha = Math.min(0.75, a);
      c.drawImage(steamSprite, p.x - p.r, p.y - p.r * 1.25, p.r * 2, p.r * 2.5);
    }
    c.globalAlpha = 1;
  }

  // ----- ループ -----
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!spr) return;
    if (anim) {
      anim.t += dt * 1000 * (queue.length ? 2.2 : 1);
      if (anim.t >= anim.dur) {
        spr = anim.to;
        startNext();
      }
    } else if (queue.length) startNext();
    stepParticles(dt);

    const c = ctx;
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    if (anim) drawAnim(c, anim, now);
    else {
      c.drawImage(spr.scene, 0, 0, W, H);
      if (spr.body) {
        shadow(c, BODY);
        const wob = shown.layers.some((l) => l.t === "whole") && !REDUCED ? Math.sin(now / 520) : 0;
        drawBody(c, spr, wob * 5, 0, 0, 1, 1);
      }
      // 丸ごとキャベツは鉄板をゴロゴロ転がる
      if (shown.layers.some((l) => l.t === "whole")) {
        const x = 360 + Math.sin(now / 1500) * 250, r = 27;
        ell(c, x, 397, 26, 7, "rgba(0,0,0,.5)");
        drawHead(c, x, 374, r, (x - 360) / r, 8);
      }
    }
    drawParticles(c, now);
    if (!$("result").hidden) {
      dishCtx.setTransform(1, 0, 0, 1, 0, 0);
      dishCtx.drawImage(canvas, 0, 0, dishCanvas.width, dishCanvas.height);
    }
  }
  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    if (!w) return; // 結果画面の間は非表示なので触らない
    const cw = Math.max(720, Math.round(w * dpr));
    if (canvas.width !== cw) { canvas.width = cw; canvas.height = Math.round((cw * H) / W); }
  }
  canvas.width = dishCanvas.width = 1080;
  canvas.height = dishCanvas.height = 660;
  window.addEventListener("resize", fit);

  // =======================================================
  // 5. サウンド（Web Audio で合成）
  // =======================================================
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 保存できない環境 */ } },
  };
  let muted = store.get("okonomi-muted") === "1";
  let actx = null, master = null, noiseBuf = null, crackleBuf = null, ambient = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(actx.destination);
      const n = actx.sampleRate * 2;
      noiseBuf = actx.createBuffer(1, n, actx.sampleRate);
      crackleBuf = actx.createBuffer(1, n, actx.sampleRate);
      const a = noiseBuf.getChannelData(0), b = crackleBuf.getChannelData(0);
      let env = 0;
      for (let i = 0; i < n; i++) {
        a[i] = Math.random() * 2 - 1;
        if (Math.random() < 0.0016) env = 0.3 + Math.random() * 0.7; // パチパチ
        env *= 0.988;
        b[i] = a[i] * (0.16 + env);
      }
    }
    if (actx.state !== "running") actx.resume().catch(() => {});
    return actx;
  }
  // iPhone対策：マナーモードでも鳴るよう無音メディアで音声セッションを「再生」扱いにする
  let silentMedia = null;
  function startSilentMedia() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* 非対応 */ }
    try {
      if (!silentMedia) {
        const rate = 8000, samples = 800, bytes = new Uint8Array(44 + samples * 2), view = new DataView(bytes.buffer);
        const text = (o, v) => [...v].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
        text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true); text(8, "WAVEfmt ");
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true);
        view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, samples * 2, true);
        silentMedia = new Audio(URL.createObjectURL(new Blob([bytes], { type: "audio/wav" })));
        silentMedia.loop = true;
        silentMedia.setAttribute("playsinline", "");
      }
      if (silentMedia.paused) silentMedia.play().catch(() => {});
    } catch (e) { /* 無視 */ }
  }
  function unlockAudio() { if (!muted && audio()) startSilentMedia(); }
  ["touchend", "click", "keydown"].forEach((n) => document.addEventListener(n, unlockAudio, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (!actx) return;
    if (document.hidden) { actx.suspend().catch(() => {}); if (silentMedia) silentMedia.pause(); }
    else if (!muted) { actx.resume().catch(() => {}); startSilentMedia(); }
  });

  function noise({ at = 0, dur = 0.3, f = 4000, f2 = 0, q = 0.7, vol = 0.3, type = "bandpass", attack = 0.01, crackle = false }) {
    if (muted) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime + 0.01 + at;
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = crackle ? crackleBuf : noiseBuf; s.loop = true;
    fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tone(f, at, dur, vol, type = "sine", f2 = 0) {
    if (muted) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime + 0.01 + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.7);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  // 焼いている間ずっと小さく鳴る「ジュ〜」
  function setAmbient(on) {
    if (!actx && (!on || muted)) return;
    const a = audio(); if (!a) return;
    if (!ambient) {
      const s = a.createBufferSource(), fl = a.createBiquadFilter();
      ambient = a.createGain(); ambient.gain.value = 0;
      s.buffer = crackleBuf; s.loop = true; fl.type = "bandpass"; fl.frequency.value = 5200; fl.Q.value = 0.5;
      s.connect(fl); fl.connect(ambient); ambient.connect(master); s.start();
    }
    ambient.gain.setTargetAtTime(on ? 0.09 : 0, a.currentTime, 0.4);
  }
  const sizzle = (at = 0, dur = 1.3, vol = 0.5) => {
    noise({ at, dur, f: 6200, f2: 3400, q: 0.6, vol, attack: 0.04 });
    noise({ at, dur: dur * 1.3, f: 4200, q: 0.5, vol: vol * 0.9, attack: 0.05, crackle: true });
  };
  const clang = (at = 0, vol = 0.14) => {
    [2140, 3230, 4370, 5810].forEach((f, i) => tone(f, at, 0.28 - i * 0.04, vol / (1 + i * 0.5), "square"));
    noise({ at, dur: 0.09, f: 5200, q: 1.2, vol: 0.4, attack: 0.002 });
  };
  const taiko = (at, vol = 0.9, f = 130) => {
    tone(f, at, 0.6, vol, "sine", 52);
    noise({ at, dur: 0.1, f: 420, q: 0.8, vol: vol * 0.5, type: "lowpass", attack: 0.002 });
  };
  const hyoshigi = (at, vol = 0.4) => { tone(1480, at, 0.11, vol, "triangle"); tone(2210, at, 0.07, vol * 0.6, "triangle"); noise({ at, dur: 0.025, f: 2600, q: 2, vol: vol * 0.7, attack: 0.001 }); };
  const SFX = {
    tap: () => noise({ dur: 0.04, f: 1400, q: 3, vol: 0.35, attack: 0.001 }),
    good: () => { tone(1046, 0.02, 0.12, 0.09, "triangle"); tone(1568, 0.1, 0.18, 0.09, "triangle"); },
    bad: () => tone(330, 0.02, 0.34, 0.16, "triangle", 175),
    land: (on) => { clang(0, 0.12); if (on) sizzle(0.04, 1.2, 0.5); },
    squish: () => { noise({ dur: 0.4, f: 700, f2: 240, q: 1, vol: 0.6, type: "lowpass" }); sizzle(0.05, 1.8, 0.65); },
    action(id, s) {
      if (id === "cut") { for (let i = 0; i < 8; i++) { const t = 0.16 + i * 0.1; tone(230, t, 0.07, 0.5, "triangle", 110); noise({ at: t, dur: 0.045, f: 1900, q: 1, vol: 0.5, attack: 0.001 }); } }
      else if (id === "flip1" || id === "flip2") { clang(0.1, 0.16); noise({ at: 0.34, dur: 0.35, f: 500, f2: 1500, q: 1.2, vol: 0.22, attack: 0.12 }); }
      else if (id === "merge" || id === "onEgg") clang(0.04, 0.1);
      else if (id === "mix") for (let i = 0; i < 6; i++) { noise({ at: 0.15 + i * 0.12, dur: 0.1, f: 900, f2: 1700, q: 1.5, vol: 0.35, attack: 0.03 }); tone(780 + (i % 2) * 140, 0.15 + i * 0.12, 0.05, 0.08, "triangle"); }
      else if (id === "powder") noise({ at: 0.1, dur: 0.5, f: 7800, q: 1, vol: 0.18, attack: 0.1 });
      else if (id === "egg") { noise({ at: 0.12, dur: 0.05, f: 2600, q: 1, vol: 0.5, attack: 0.001 }); sizzle(0.3, 1.3, 0.5); }
      else if (id === "press") noise({ at: 0.05, dur: 0.25, f: 400, q: 1, vol: 0.2 });
      else sizzle(id === "batter" ? 0.1 : 0.3, id === "sauce" ? 1.9 : 1.4, id === "sauce" ? 0.65 : 0.5);
      setAmbient(!!(s.layers.length || s.side.noodle || s.side.egg));
    },
    drumroll() { for (let i = 0; i < 14; i++) taiko(i * 0.085, 0.16 + i * 0.022, 150); },
    finale(score) {
      if (score >= 75) { taiko(0, 1); taiko(0.2, 0.7); taiko(0.4, 1); hyoshigi(0.75); hyoshigi(0.98); taiko(1.2, 1, 110); [523, 659, 784, 1046].forEach((f, i) => tone(f, 1.2 + i * 0.07, 0.7, 0.12, "triangle")); }
      else if (score >= 40) { taiko(0, 0.9); hyoshigi(0.3); hyoshigi(0.5); taiko(0.75, 0.9); }
      else { taiko(0, 0.8); tone(392, 0.35, 0.22, 0.15, "triangle", 350); tone(294, 0.65, 0.6, 0.15, "triangle", 180); }
    },
  };

  // =======================================================
  // 6. 採点・称号・大将コメント
  // =======================================================
  const TITLES = [
    { id: "legend", seal: "極", name: "伝説の広島お好み焼きマイスター", desc: "非の打ちどころなし。鉄板が光って見える。", hint: "完璧な手順で100点を取る" },
    { id: "noren", seal: "暖", name: "のれん分け目前の一番弟子", desc: "あとほんのひと手間で、自分の店が持てる腕前。", hint: "90点以上を取る" },
    { id: "grad", seal: "巧", name: "ヘラさばき見習い卒業生", desc: "常連さんが「お、うまいのう」とつぶやくレベル。", hint: "75点以上を取る" },
    { id: "rookie", seal: "若", name: "がんばる鉄板ルーキー", desc: "形は見えてきた。のびしろは山盛りキャベツ級。", hint: "50点以上を取る" },
    { id: "lost", seal: "迷", name: "迷走の鉄板チャレンジャー", desc: "鉄板の上で道に迷った。でも焼き切った根性は本物。", hint: "迷いながらも最後まで焼き切る" },
    { id: "mix", seal: "混", name: "混ぜてしまった県外ビギナー", desc: "おいしいけど、それは別のお好み焼き。", hint: "広島では御法度の、あの行動を…" },
    { id: "cabbage", seal: "玉", name: "謎のキャベツ焼き職人", desc: "丸ごとキャベツを鉄板に転がした前代未聞の料理人。", hint: "仕込みを忘れたまま野菜をのせる" },
    { id: "eggfirst", seal: "卵", name: "いきなり目玉焼きの人", desc: "朝ごはんが始まってしまった。", hint: "第一手から黄色いアレを割る" },
    { id: "press", seal: "圧", name: "怒りのギュウギュウ圧縮王", desc: "空気も肉汁も、夢も希望も押し出した。", hint: "ヘラに力を込めすぎる" },
    { id: "desert", seal: "荒", name: "生地なき荒野の開拓者", desc: "土台なしで挑んだ、勇気ある具だけ焼き。", hint: "土台を忘れて具を焼く" },
    { id: "sauce", seal: "海", name: "ソースの海におぼれし者", desc: "返す前にソースをかけて、鉄板が黒い海に。", hint: "仕上げのアレを、返す前にかける" },
    { id: "noflip", seal: "不", name: "返さずの誓いを立てた者", desc: "ヘラは飾り。下は真っ黒、上は生。", hint: "一度もひっくり返さずに出す" },
    { id: "noodle", seal: "麺", name: "焼きそば置き去り犯", desc: "鉄板のすみで、そばがずっと待っている。", hint: "炒めた麺の存在を忘れる" },
    { id: "reverse", seal: "逆", name: "さかさま料理の仙人", desc: "ソースから始めてキャベツで終わる、時をかける職人。", hint: "もしも全部さかさまに作ったら…？" },
    { id: "zero", seal: "無", name: "無の境地・鉄板みつめ職人", desc: "何も焼かずに出した。鉄板はぴかぴか。", hint: "何もしない勇気" },
  ];

  function judge(s) {
    const seq = s.done.filter((id) => id in IDX).map((id) => IDX[id]);
    // 正しい順に並んでいる部分のうち、配点の合計がいちばん大きいものを「順番どおり」とする
    const best = [], from = [];
    let top = -1;
    seq.forEach((v, i) => {
      best[i] = RECIPE[v].w; from[i] = -1;
      for (let j = 0; j < i; j++) if (seq[j] < v && best[j] + RECIPE[v].w > best[i]) { best[i] = best[j] + RECIPE[v].w; from[i] = j; }
      if (top < 0 || best[i] > best[top]) top = i;
    });
    const good = new Set();
    for (let i = top; i >= 0; i = from[i]) good.add(seq[i]);
    const marks = RECIPE.map((r, i) => (good.has(i) ? "ok" : seq.includes(i) ? "late" : "miss"));
    let score = 0;
    RECIPE.forEach((r, i) => { score += marks[i] === "ok" ? r.w : marks[i] === "late" ? r.w * 0.4 : 0; });
    TRAPS.forEach((t) => { if (s.done.includes(t.id)) score -= t.pen; });
    score = clamp(Math.round(score), 0, 100);
    if (score === 100 && marks.some((m) => m !== "ok")) score = 99;
    const reverse = seq.length >= 10 && seq.every((v, i) => !i || v < seq[i - 1]);
    return { score, marks, seq, reverse, title: titleFor(s, score, reverse), comments: commentsFor(s, score, marks, reverse), mood: score >= 90 ? "laugh" : score >= 55 ? "smile" : score >= 25 ? "wry" : "shock" };
  }

  function titleFor(s, score, reverse) {
    const f = s.flags, did = (id) => s.done.includes(id);
    if (!s.done.length) return "zero";
    if (score === 100) return "legend";
    if (reverse) return "reverse";
    if (f.mix) return "mix";
    if (f.eggFirst) return "eggfirst";
    if (f.whole) return "cabbage";
    if (f.press) return "press";
    if (!did("batter") && (did("cabbage") || did("toppings") || did("pork"))) return "desert";
    if (did("sauce") && s.done.indexOf("sauce") < Math.min(...["flip1", "flip2"].map((k) => (did(k) ? s.done.indexOf(k) : 99)))) return "sauce";
    if (!did("flip1") && !did("flip2")) return "noflip";
    if (s.side.noodle) return "noodle";
    return score >= 90 ? "noren" : score >= 75 ? "grad" : score >= 50 ? "rookie" : "lost";
  }

  function commentsFor(s, score, marks, reverse) {
    const f = s.flags, m = (id) => marks[IDX[id]], did = (id) => s.done.includes(id);
    if (!s.done.length) return ["鉄板しか見えんのじゃが…！？ わしの目がおかしいんか？", "ええけえ、まずはキャベツを刻むところからやってみんさい。"];
    if (score === 100) return ["完璧じゃ！今日からうちの店に立てるで！", "キャベツは甘いし、そばは香ばしい。ぶちうまい！わしの若い頃よりええ腕しとるわ。", "よっしゃ、のれんの準備せんといけんのう！"];
    const out = [], covered = new Set();
    const say = (cond, ids, text) => { if (cond) { out.push(text); ids.forEach((i) => covered.add(i)); } };
    say(reverse, RECIPE.map((r) => r.id), "ちいと待て、全部さかさまじゃ！ 逆再生しとるんか！？ ある意味、天才かもしれんのう…。");
    say(f.mix, [], "ボウルで混ぜたら関西風じゃけぇ！ 広島は混ぜずに「重ねる」んよ。まあ、それはそれでうまいんじゃがの。");
    say(f.press, [], f.pressBare ? "何もない鉄板を押してどうするんじゃ！ 鉄板と力くらべしても勝てんで。" : "こりゃあ！ 軽う押さえるんはええが、ギュウギュウはいけん！ キャベツの空気が逃げて、ふんわり蒸せんじゃろうが。");
    say(f.eggFirst, ["egg"], "いきなり卵を割る人がおるか！ 朝ごはんの目玉焼きになっとるで。卵は終盤までとっときんさい。");
    say(f.whole && !did("cut"), ["cut", "cabbage"], "キャベツが丸ごと転がっとるじゃないか！ ボウリングじゃないんじゃけえ。まず千切りにしんさい。");
    say(f.cutLate, ["cut", "cabbage"], "鉄板の上でキャベツ刻みよる人、初めて見たわ…。仕込みは焼く前に済ませとくもんじゃ。");
    say(!did("batter") && s.done.length > 1 && !f.mix, ["batter"], did("cabbage") || did("toppings") || did("pork") ? "生地がないけえ、ただの野菜炒めになっとるで！ 薄うひいた生地が土台なんよ。" : "そもそも生地をひいとらんじゃないか！ 薄うひいた生地が土台なんよ。");
    say(f.batterLate && m("batter") !== "ok", ["batter"], "生地を上からかけてどうするんじゃ！ いちばん最初に、鉄板へ薄〜くひくんよ。");
    say(f.sauceBare, ["sauce"], "鉄板にソースを直がけ！？ 店中ええ匂いじゃが、掃除が大変なんじゃけえの。");
    say(f.rawSauce && m("sauce") !== "miss" && !did("flip1") && !did("flip2"), ["sauce", "flip1", "flip2"], "返しもせんとソースかけて、ドロドロじゃないか！ 沼かと思うたで。");
    say(did("sauce") && (f.sauceEarly || f.sauceFlip) && !covered.has("sauce"), ["sauce"], "ソースは最後の最後じゃ！ 先にかけたら鉄板で焦げてしまうけえのう。");
    say(!did("flip1") && !did("flip2") && !covered.has("flip1") && s.done.length > 1, ["flip1", "flip2"], "一回も返しとらんじゃないか！ 下は真っ黒、上は生じゃ。怖がらんでクルッといきんさい。");
    say(f.flipAir, ["flip1", "flip2"], "何もないとこでヘラを振っとったのう。素振りか？ 野球部か？");
    say(f.mess, ["flip1", "pork"], "返したとき具が飛び散っとるで！ 生地と豚バラのつなぎで閉じ込めてから返すんよ。");
    say(!did("powder"), ["powder"], "魚粉を忘れとるで、香りが足りんのう！ あのパラリが、だしの決め手なんじゃ。");
    say(s.side.noodle && !f.mix, ["noodle", "merge"], "そばが鉄板のすみで寂しそうにしとるで！ 本体とちゃんと合体させたらんと。");
    say(!did("noodle"), ["noodle", "merge"], "そばが入っとらんじゃないか！ 「肉玉そば」の、そばはどこ行ったんじゃ！");
    say(f.mergeAir && did("noodle"), ["noodle", "merge"], "麺がないのに合体しとったで。エアー合体じゃのう。先にそばを炒めんさい。");
    say(s.side.egg && !covered.has("egg") && !f.mix, ["egg", "onEgg"], "卵が置いてけぼりじゃ！ 本体をのせてもらうんを、ずっと待っとるで。");
    say(!did("egg"), ["egg", "onEgg"], "卵がないのう。あの黄色い満月が出てこんと、なんか寂しいんよ。");
    say(f.eggAir && did("egg") && !covered.has("onEgg"), ["egg", "onEgg"], "卵を割る前にのせとったのう。せっかちさんか！");
    say(!did("pork"), ["pork"], "肉がおらんで！ 肉玉そばの「肉」を忘れたらいけんじゃろ。");
    say(!did("cabbage"), ["cabbage", "cut"], "キャベツがないじゃと！？ 広島のお好み焼きは、ほぼキャベツでできとるんで！");
    say(!did("toppings"), ["toppings"], "天かす・もやし・ねぎが抜けとる。地味じゃが、ええ仕事する連中なんよ。");
    say(did("flip1") && !did("flip2") && !covered.has("flip2"), ["flip2"], "最後の返しを忘れとるで。卵を上にして、お月さんを見せてやらんと！");
    say(!did("sauce"), ["sauce"], "ソースがかかっとらんで！ お客さんがヘラ持ったまま固まっとるわ。");
    const rest = RECIPE.filter((r, i) => marks[i] !== "ok" && !covered.has(r.id)).map((r) => `「${r.short}」`);
    if (rest.length) out.push(`${rest.slice(0, 3).join("")}${rest.length > 3 ? "あたり" : ""}の${rest.length > 1 ? "順番がごちゃごちゃ" : "順番が惜しい"}じゃ。もういっぺん段取りを思い出してみんさい。`);
    const shownOut = out.slice(0, 4);
    if (score >= 75) shownOut.push("じゃが筋はええ！ あとちいとで一人前じゃ。また焼きに来んさいよ。");
    else if (score >= 40) shownOut.push("まあ、形は変わっとるが愛情は入っとる。わしは嫌いじゃないで。");
    else shownOut.push("…うん、食えんことはない。たぶん。失敗した数だけうまくなるけえ、もう一枚いこうや！");
    return shownOut;
  }

  function dishNameFor(s, r) {
    const f = s.flags;
    if (!s.done.length) return "本日の一品：熱々の鉄板（具なし）";
    if (r.score === 100) return "本日の一品：正真正銘の肉玉そば";
    if (f.mix) return "本日の一品：混ぜ焼き円盤・広島風味";
    if (s.layers.some((l) => l.t === "whole")) return "本日の一品：丸ごとキャベツのゴロゴロ焼き";
    if (!s.layers.length) return "本日の一品：すみっこだけ焼けた何か";
    if (f.rawSauce && !s.flips) return "本日の一品：ドロドロソース沼盛り";
    if (f.press) return "本日の一品：ぺったんこ圧縮焼き";
    if (r.score >= 75) return "本日の一品：ほぼ肉玉そば";
    return "本日の一品：へんてこ創作お好み焼き";
  }

  // =======================================================
  // 7. 画面
  // =======================================================
  const girl = $("girl"), bubble = $("bubble"), bubbleText = $("bubbleText");
  let plan = newState();   // 押した分だけ先に計算した状態（描画は順番待ちで追いつく）
  let finishing = false, idleTimer = 0;

  const SAVE = "okonomi-dojo-v1";
  const save = (() => {
    const d = { best: 0, plays: 0, titles: {} };
    try {
      const v = JSON.parse(store.get(SAVE) || "{}");
      if (Number.isFinite(v.best)) d.best = v.best;
      if (Number.isFinite(v.plays)) d.plays = v.plays;
      if (v.titles && typeof v.titles === "object") d.titles = v.titles;
    } catch (e) { /* 壊れた保存データは使わない */ }
    return d;
  })();

  function react(mood, text, ng = false) {
    girl.dataset.mood = mood;
    girl.classList.remove("jump", "shake");
    void girl.getBoundingClientRect();
    girl.classList.add(ng ? "shake" : "jump");
    bubbleText.textContent = text;
    bubble.classList.toggle("ng", ng);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (finishing) return;
      girl.dataset.mood = ng ? "think" : "idle";
    }, 5000);
  }

  let goodRun = 0, badRun = 0;
  function reactTo(id, before, after) {
    const f = after.flags, g = before.flags, fresh = (k) => f[k] && !g[k];
    const prevSteps = before.done.filter((d) => d in IDX);
    const prevIdx = prevSteps.length ? IDX[prevSteps[prevSteps.length - 1]] : -1;
    const ok = id in IDX && IDX[id] === prevIdx + 1 && !f.mix;
    if (ok) {
      goodRun++; badRun = 0;
      SFX.good();
      const cheer = goodRun >= 4 && goodRun % 4 === 0 ? `${goodRun}連続でいい感じ！ ` : "";
      react(goodRun % 2 ? "happy" : "sparkle", cheer + byId[id].ok);
      return;
    }
    goodRun = 0; badRun++;
    SFX.bad();
    let text = byId[id].ng, mood = ["panic", "cry", "dizzy"][(badRun - 1) % 3];
    if (id === "mix") { text = "ぜ、全部混ぜちゃった…！ これ、広島のやつだっけ…！？"; mood = "dizzy"; }
    else if (id === "press") { text = f.pressBare && !before.layers.length ? "なにもない鉄板を押しちゃった…あっつ！" : "ギューッ…あっ、キャベツがぺちゃんこに…！？"; mood = "cry"; }
    else if (f.mix && !g.mix) mood = "dizzy";
    else if (fresh("eggFirst")) text = "えっ、いきなり目玉焼き…！？ 朝ごはんじゃないのに！";
    else if (fresh("whole")) { text = "わわっ、丸ごとゴロゴロ転がってる〜！？"; mood = "dizzy"; }
    else if (fresh("cutLate")) text = "て、鉄板の上で刻んじゃった…！ あつつっ！";
    else if (fresh("sauceBare")) { text = "鉄板がソースまみれに！ ジュワ〜じゃないよ〜！"; mood = "cry"; }
    else if (fresh("rawSauce")) { text = "ど、ドロドロになっちゃった…！ あわわ、どうしよう！"; mood = "cry"; }
    else if (fresh("flipAir")) text = "すかっ…。ひっくり返すものがなかった…！";
    else if (fresh("mess")) { text = "きゃ〜っ！ 具が飛び散った〜！"; mood = "cry"; }
    else if (fresh("sauceFlip")) { text = "ソースが下にベチャッて…！ うわ〜ん！"; mood = "cry"; }
    else if (fresh("mergeAir")) text = "あれ？ 合体する麺がいない…！？";
    else if (fresh("eggAir")) text = "あれれ？ 卵がどこにもない…！？";
    else if (f.mix) text = "もう混ぜちゃったけど…これで巻き返せるかな…！？";
    react(mood, text, true);
  }

  function renderActions() {
    const list = ACTIONS.slice();
    for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
    // 偶然正解の並びに近くなりすぎないよう、先頭が正解の1手目なら入れ替える
    if (list[0].id === "cut") [list[0], list[7]] = [list[7], list[0]];
    $("actions").innerHTML = list.map((a) => `<button class="act" type="button" data-id="${a.id}"><svg viewBox="0 0 32 32" aria-hidden="true">${a.ic}</svg><span class="lb">${a.label}</span></button>`).join("");
  }

  $("actions").addEventListener("click", (e) => {
    const b = e.target.closest(".act");
    if (!b || b.disabled || finishing) return;
    const id = b.dataset.id;
    SFX.tap();
    const before = plan;
    plan = apply(plan, id);
    b.disabled = true;
    b.insertAdjacentHTML("beforeend", `<span class="order num"><span aria-hidden="true">${plan.done.length}</span></span>`);
    b.setAttribute("aria-label", `${byId[id].label}（${plan.done.length}手目に実行済み）`);
    $("stepCount").textContent = plan.done.length;
    reactTo(id, before, plan);
    queue.push(id);
  });

  function resetGame() {
    queue = []; anim = null; onIdle = null; finishing = false;
    shown = newState(); plan = newState(); spr = refresh(shown);
    steam = []; drops = []; goodRun = badRun = 0;
    $("stepCount").textContent = "0";
    $("finishBtn").disabled = $("resetBtn").disabled = false;
    renderActions();
    setAmbient(false);
    react("idle", pick(Math.random, [
      "よーし、焼くぞ〜！ 使わないカードもあるから気をつけなきゃ！",
      "大将に認めてもらうんだ！ いらないカードは押さないぞ〜！",
      "鉄板あつあつ！ 使わないカードもあるみたい。最初はどれ？",
    ]));
  }
  $("resetBtn").addEventListener("click", resetGame);

  $("finishBtn").addEventListener("click", () => {
    if (finishing) return;
    finishing = true;
    $("finishBtn").disabled = $("resetBtn").disabled = true;
    react(plan.done.length ? "sparkle" : "panic", plan.done.length ? "大将〜！ できました〜！" : "えっ、まだ何も焼いてないけど…大将〜！");
    const go = () => setTimeout(showResult, 700);
    if (anim || queue.length) onIdle = go; else go();
  });

  let countRaf = 0;
  function showResult() {
    const r = judge(shown), t = TITLES.find((x) => x.id === r.title);
    const newBest = r.score > save.best;
    save.plays++;
    save.best = Math.max(save.best, r.score);
    save.titles[t.id] = (save.titles[t.id] || 0) + 1;
    store.set(SAVE, JSON.stringify(save));
    setAmbient(false);

    $("kitchen").hidden = true;
    $("result").hidden = false;
    window.scrollTo(0, 0);
    $("taisho").dataset.mood = "wry";
    $("award").classList.remove("show");
    $("newBest").hidden = true;
    $("bestScore").textContent = save.best;
    $("awardTitle").textContent = t.name;
    $("awardDesc").textContent = t.desc;
    $("dishName").textContent = dishNameFor(shown, r);
    $("commentList").innerHTML = r.comments.map((x) => `<li${r.score === 100 ? ' class="praise"' : ""}>${x}</li>`).join("");

    const mk = { ok: "○", late: "△", miss: "×" }, word = { ok: "順番どおり", late: "順番ちがい", miss: "やっていない" };
    const rows = RECIPE.map((x, i) => {
      const n = shown.done.indexOf(x.id);
      return `<li><span class="num">${i ? "STEP" + i : "仕込み"}</span><span class="mk ${r.marks[i]}" role="img" aria-label="${word[r.marks[i]]}">${mk[r.marks[i]]}</span><span>${x.label}</span><span class="did">${n < 0 ? "なし" : n + 1 + "手目"}</span></li>`;
    });
    TRAPS.forEach((x) => { const n = shown.done.indexOf(x.id); if (n >= 0) rows.push(`<li><span class="num">罠</span><span class="mk trap" role="img" aria-label="減点">！</span><span>${x.label}（−${x.pen}点）</span><span class="did">${n + 1}手目</span></li>`); });
    $("checkList").innerHTML = rows.join("");
    updateZukan();

    // 点数のカウントアップ → 称号
    const el = $("score"), t0 = performance.now(), dur = REDUCED ? 10 : 1250;
    SFX.drumroll();
    const tick = (now) => {
      const p = clamp((now - t0) / dur);
      el.textContent = Math.round(r.score * ease(p));
      if (p < 1) { countRaf = requestAnimationFrame(tick); return; }
      $("taisho").dataset.mood = r.mood;
      $("award").classList.add("show");
      $("newBest").hidden = !newBest;
      SFX.finale(r.score);
    };
    cancelAnimationFrame(countRaf);
    countRaf = requestAnimationFrame(tick);
  }
  $("againBtn").addEventListener("click", () => {
    cancelAnimationFrame(countRaf);
    $("result").hidden = true;
    $("kitchen").hidden = false;
    window.scrollTo(0, 0);
    fit();
    resetGame();
  });

  // ----- お手本 -----
  let modelReady = false;
  function buildModel() {
    if (modelReady) return;
    modelReady = true;
    let s = newState();
    RECIPE.forEach((x, i) => {
      s = apply(s, x.id);
      const li = document.createElement("li");
      const [cv, c] = makeCanvas(W, H, 0.6);
      drawStatic(c, s);
      cv.setAttribute("aria-hidden", "true");
      li.append(cv);
      li.insertAdjacentHTML("beforeend", `<div><span class="no">${i ? "ステップ " + i : "仕込み"}</span><b>${x.label}</b><p>${x.tip}</p></div>`);
      $("modelList").append(li);
    });
  }
  $("modelBtn").addEventListener("click", () => { buildModel(); openSheet($("modelDialog")); });

  // ----- 図鑑 -----
  const got = () => TITLES.filter((t) => save.titles[t.id]).length;
  function updateZukan() {
    $("zukanCount").textContent = `${got()}/${TITLES.length}`;
    $("zBest").textContent = save.best;
    $("zPlays").textContent = save.plays;
    $("zukanList").innerHTML = TITLES.map((t) => {
      const n = Number(save.titles[t.id]) || 0;
      return n
        ? `<li class="got"><span class="seal" aria-hidden="true">${t.seal}</span><div><b>${t.name}</b><small>${t.desc}</small></div><span class="times num">×${n}</span></li>`
        : `<li><span class="seal" aria-hidden="true">？</span><div><b>？？？</b><small>ヒント：${t.hint}</small></div></li>`;
    }).join("");
  }
  function openSheet(d) { d.showModal(); d.scrollTop = 0; }
  document.querySelectorAll(".sheet").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); }));
  $("zukanBtn").addEventListener("click", () => openSheet($("zukanDialog")));
  $("zukanBtn2").addEventListener("click", () => openSheet($("zukanDialog")));

  // ----- ミュート -----
  function paintMute() { $("muteBtn").textContent = muted ? "音 OFF" : "音 ON"; $("muteBtn").setAttribute("aria-pressed", String(muted)); }
  $("muteBtn").addEventListener("click", () => {
    muted = !muted;
    store.set("okonomi-muted", muted ? "1" : "0");
    if (actx) master.gain.setTargetAtTime(muted ? 0 : 0.5, actx.currentTime, 0.02);
    if (muted && silentMedia) silentMedia.pause();
    if (!muted) { unlockAudio(); SFX.good(); setAmbient(!$("kitchen").hidden && !!(shown.layers.length || shown.side.noodle || shown.side.egg)); }
    paintMute();
  });

  paintMute();
  updateZukan();
  fit();
  resetGame();
  // 棚の文字はWebフォント読み込み後に描き直す
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!anim && !queue.length) spr = refresh(shown); });
  requestAnimationFrame(frame);
})();
