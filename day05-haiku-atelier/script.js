(() => {
  "use strict";

  const STORAGE_KEY = "haiku-atelier:lookbook:v2";
  const MAX_ENTRIES = 24;
  const SOUND_KEY = "haiku-atelier:sound:v1";
  const PHOTO_W = 984;
  const PHOTO_H = 1116;
  const CARD_W = 1080;
  const CARD_H = 1350;
  const TAU = Math.PI * 2;

  const SEASONS = {
    spring: { en: "Spring", ja: "春" },
    summer: { en: "Summer", ja: "夏" },
    autumn: { en: "Autumn", ja: "秋" },
    winter: { en: "Winter", ja: "冬" },
    newyear: { en: "New Year", ja: "新年" },
  };
  const LIGHTS = {
    mist: { en: "Morning Mist", ja: "朝霧" },
    sun: { en: "Sunlight", ja: "木漏れ日" },
    golden: { en: "Golden Hour", ja: "夕暮れ" },
    moon: { en: "Moonlight", ja: "月夜" },
  };
  const SUBJECTS = {
    mountains: { en: "Mountains", ja: "山並み" },
    water: { en: "Waterside", ja: "水辺・海" },
    botanical: { en: "Botanical", ja: "花・木々" },
    sky: { en: "Sky & Clouds", ja: "空・雲" },
    garden: { en: "Garden", ja: "静寂の庭" },
  };

  const $ = (id) => document.getElementById(id);
  const form = $("haiku-form");
  const haikuInput = $("haiku");
  const penInput = $("pen");
  const message = $("form-message");
  const cardCanvas = $("card-canvas");
  const radarCanvas = $("radar-canvas");

  // =====================================================================
  // 俳句の解析（拍数の目安・行の分割）
  // =====================================================================

  const SMALL_KANA = "ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ";

  // 拍数の目安。漢字は読みが分からないので、1字を2拍として数える。
  function moraOf(ch) {
    if (/[\s、。，．,.!！?？・「」『』（）()〜~…―\-]/.test(ch)) return 0;
    if (SMALL_KANA.includes(ch)) return 0;
    if (/[一-鿿々〆]/.test(ch)) return 2;
    return 1;
  }

  const moraCount = (text) => [...text].reduce((sum, ch) => sum + moraOf(ch), 0);

  function splitHaiku(raw) {
    const parts = raw.trim().split(/[\n\r／/　 ]+/).filter(Boolean);
    if (parts.length === 3) return parts;

    const chars = [...raw.replace(/[\s／/]+/g, "")];
    const cut = (from, target) => {
      let sum = 0;
      let i = from;
      while (i < chars.length && sum < target) sum += moraOf(chars[i++]);
      while (i < chars.length && (SMALL_KANA.includes(chars[i]) || /[、。]/.test(chars[i]))) i++;
      return i;
    };
    const a = cut(0, 5);
    const b = cut(a, 7);
    return [chars.slice(0, a).join(""), chars.slice(a, b).join(""), chars.slice(b).join("")].filter(Boolean);
  }

  // =====================================================================
  // 審美スコア（POETIC SCORE）
  // =====================================================================

  const KIGO = {
    spring: ["春", "桜", "梅", "菜の花", "蛙", "蝶", "朧", "霞", "若草", "蕨", "燕", "雛", "花", "陽炎", "たんぽぽ", "チューリップ", "山笑", "うらら", "芽"],
    summer: ["夏", "蝉", "蛍", "涼", "風鈴", "向日葵", "緑", "若葉", "雲の峰", "夕立", "金魚", "ラムネ", "夏草", "滝", "青", "海", "浜", "麦", "薫"],
    autumn: ["秋", "月", "紅葉", "柿", "栗", "虫", "稲", "コスモス", "露", "鹿", "雁", "薄", "芒", "菊", "夜長", "枯", "落葉", "蜻蛉", "鰯"],
    winter: ["冬", "雪", "霜", "氷", "凩", "枯野", "炭", "寒", "吹雪", "息", "炬燵", "柚子", "snow", "白"],
    newyear: ["初日", "元日", "正月", "初詣", "初夢", "年", "去年今年", "門松", "鶴", "福", "新", "凧", "独楽", "初"],
  };

  const IMAGERY = ["山", "川", "海", "空", "雲", "風", "雨", "雪", "月", "日", "星", "花", "木", "草", "葉", "水", "光", "影", "音", "池", "波", "鳥", "蛙",
    "蝶", "桜", "梅", "霧", "霞", "朝", "夕", "夜", "庭", "石", "道", "窓", "街", "砂", "岸", "舟", "橋", "森", "野", "原", "滴", "露", "虹", "炎", "灯",
    "赤", "白", "青", "紅", "金", "銀", "碧", "紫", "桃", "琥珀", "朱", "藍", "淡", "ひかり", "かげ", "あお", "しろ", "あか"];

  const COLOR_WORDS = ["赤", "白", "青", "紅", "金", "銀", "碧", "紫", "桃", "琥珀", "藍", "朱", "黄", "緑", "あお", "しろ", "あか", "きいろ"];
  const QUIET_WORDS = ["静", "寂", "遠", "淡", "ひとり", "独", "夢", "影", "余韻", "音", "声", "しずか", "ひそ", "ゆる", "そっと", "忘", "待"];
  const KIREJI = ["や", "かな", "けり", "ぞ", "よ", "ぬ", "なり", "らん", "し"];

  const SEASON_LIGHT_FIT = {
    spring: { mist: 0.5, sun: 0.4, golden: 0.3, moon: 0.3 },
    summer: { mist: 0.2, sun: 0.4, golden: 0.5, moon: 0.3 },
    autumn: { mist: 0.3, sun: 0.5, golden: 0.5, moon: 0.4 },
    winter: { mist: 0.4, sun: 0.3, golden: 0.2, moon: 0.5 },
    newyear: { mist: 0.4, sun: 0.4, golden: 0.5, moon: 0.3 },
  };
  const SEASON_SUBJECT_FIT = {
    botanical: { spring: 0.2, summer: 0.1, autumn: 0.2, winter: 0.1, newyear: 0.2 },
    water: { spring: 0.1, summer: 0.2, autumn: 0.1, winter: 0.05, newyear: 0.05 },
    mountains: { spring: 0.1, summer: 0.1, autumn: 0.2, winter: 0.2, newyear: 0.2 },
    sky: { spring: 0.1, summer: 0.1, autumn: 0.1, winter: 0.15, newyear: 0.1 },
    garden: { spring: 0.2, summer: 0.2, autumn: 0.1, winter: 0.1, newyear: 0.1 },
  };
  // 取り合わせが意外なほど、独創性の加点を大きくする
  const SURPRISE = {
    water: { winter: 0.25, newyear: 0.2 },
    mountains: { summer: 0.15 },
    botanical: { winter: 0.1 },
    garden: { winter: 0.2, newyear: 0.15 },
    sky: { spring: 0.1 },
  };

  function hashString(text) {
    let h = 2166136261;
    for (const ch of text) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const jitter = (text, key, amount) => (((hashString(text + key) % 1000) / 1000) - 0.5) * 2 * amount;
  const clampScore = (x) => Math.round(Math.min(20, Math.max(2, ((x - 3.3) / 1.5) * 20)));
  const countHits = (text, words) => words.filter((w) => text.includes(w)).length;

  function evaluate(lines, spec) {
    const text = lines.join("");
    const counts = lines.map(moraCount);
    const deviation = Math.abs(counts[0] - 5) + Math.abs((counts[1] ?? 0) - 7) + Math.abs((counts[2] ?? 0) - 5);
    const key = text + spec.season + spec.light + spec.subject;

    // 言葉の響き：定型との近さ、切れ字、音の重なり
    const kana = [...text].filter((c) => /[ぁ-んァ-ヶ]/.test(c) && !"のはをにがとでもへ".includes(c));
    const repeats = new Set(kana.filter((c, i) => kana.indexOf(c) !== i)).size;
    let rhythm = 4.7 - 0.25 * deviation;
    rhythm += countHits(text, KIREJI) ? 0.1 : 0;
    rhythm += Math.min(3, repeats) * 0.07 + jitter(key, "r", 0.04);

    // 情景の鮮やかさ：目に浮かぶ名詞と色
    const imageryHits = countHits(text, IMAGERY);
    let imagery = 3.8 + 0.27 * Math.min(4, imageryHits);
    imagery += countHits(text, COLOR_WORDS) ? 0.12 : 0;
    imagery += jitter(key, "i", 0.05);

    // 季節感：季語と、選んだ季節・光・主役の取り合わせ
    const own = countHits(text, KIGO[spec.season]);
    const other = Object.entries(KIGO).filter(([s]) => s !== spec.season).reduce((n, [, w]) => n + countHits(text, w), 0);
    let seasonality = 3.8 + SEASON_LIGHT_FIT[spec.season][spec.light] + SEASON_SUBJECT_FIT[spec.subject][spec.season];
    seasonality += own ? 0.3 + Math.min(1, own - 1) * 0.1 : 0;
    seasonality -= other && !own ? 0.15 : 0;
    seasonality += jitter(key, "s", 0.04);

    // 情緒・余韻：切れ字、体言止め、静けさを帯びた言葉
    const last = text[text.length - 1] || "";
    let resonance = 3.9;
    resonance += countHits(text, KIREJI) ? 0.25 : 0;
    resonance += /[一-鿿]/.test(last) ? 0.2 : 0;
    resonance += Math.min(2, countHits(text, QUIET_WORDS)) * 0.15;
    resonance += spec.light === "moon" || spec.light === "mist" ? 0.1 : 0;
    resonance += jitter(key, "e", 0.05);

    // 独創性：言葉の多様さ、意外な取り合わせ
    const unique = new Set([...text]).size / Math.max(1, [...text].length);
    let originality = 3.8 + unique * 0.45;
    originality += (SURPRISE[spec.subject] && SURPRISE[spec.subject][spec.season]) || 0;
    originality += (text.match(/[一-鿿]/g) || []).length > 5 ? 0.1 : 0;
    originality += jitter(key, "o", 0.18);

    // 情景も季語も見当たらない句は、情景・季節感を厳しめに見る
    const bare = imageryHits === 0 && own === 0;
    if (bare) { imagery -= 0.3; seasonality -= 0.3; }

    const scores = {
      imagery: clampScore(imagery),
      resonance: clampScore(resonance),
      rhythm: clampScore(rhythm),
      seasonality: clampScore(seasonality),
      originality: clampScore(originality),
    };
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    return { scores, total, counts, deviation };
  }

  const AXES = [
    { key: "imagery", en: "Imagery", ja: "情景の鮮やかさ" },
    { key: "resonance", en: "Resonance", ja: "情緒・余韻" },
    { key: "rhythm", en: "Rhythm", ja: "言葉の響き" },
    { key: "seasonality", en: "Seasonality", ja: "季節感の深さ" },
    { key: "originality", en: "Originality", ja: "独創性・視点" },
  ];

  const RANKS = {
    master: { key: "master", ja: "才能アリ・特待生級", en: "TALENTED / MASTERPIECE", short: "特待生級" },
    talent: { key: "talent", ja: "才能アリ", en: "TALENTED", short: "才能アリ" },
    ordinary: { key: "ordinary", ja: "凡人", en: "ORDINARY", short: "凡人" },
    polish: { key: "polish", ja: "才能ナシ", en: "NEEDS POLISH", short: "才能ナシ" },
  };
  const rankOf = (total) => (total >= 85 ? RANKS.master : total >= 70 ? RANKS.talent : total >= 50 ? RANKS.ordinary : RANKS.polish);

  const STRONG = {
    imagery: "言葉の向こうに、ピントの合った風景がくっきりと立ち上がります。",
    resonance: "読み終えたあとに、静かな余白がやさしく残ります。",
    rhythm: "声に出したくなる、心地よい調べの運びです。",
    seasonality: "季節の空気が、一句の隅々まで行き渡っています。",
    originality: "誰にも似ていない、あなただけの視点が光っています。",
  };
  const WEAK_NOTE = {
    imagery: "情景の輪郭がややぼんやりしています。",
    resonance: "余韻がもう一歩、深まる余地があります。",
    rhythm: "調べにまだ引っかかりがあります。",
    seasonality: "季節の気配が薄めです。",
    originality: "どこかで見た景色に寄っています。",
  };
  const ADVICE = {
    imagery: "色・光・形のどれかひとつを、具体的な名詞で足してみてください。「きれいな」「美しい」を、見えるものに置き換えるのがコツです。",
    resonance: "結びを名詞で止める（体言止め）か、切れ字「や・かな」をひとつ入れると、余韻が一気に深まります。",
    rhythm: "指を折って五・七・五に整えましょう。字余りがあるなら、助詞をひとつ削るだけで調べがすっと通ります。",
    seasonality: "季語をひとつ据えましょう。季語を入れるだけで、一句の空気が季節ごと立ち上がります。",
    originality: "ありふれた言葉をひとつ、あなただけが見た細部に置き換えてみてください。視点が変わると句が化けます。",
  };
  const LIGHT_NOTE = {
    mist: "ほのかに霞む朝の光が、言葉の輪郭をやわらかくにじませました。",
    sun: "透き通る陽射しが、一句に軽やかな透明感を与えています。",
    golden: "黄金色の光が、一句の余韻をドラマチックに照らしました。",
    moon: "蒼い月明かりが、言葉の静けさをいっそう深めています。",
  };
  const OPENING = {
    master: "お見事です。文句なしの特待生級。素材も取り合わせも、思わず唸らされました。",
    talent: "才能アリです。感性がきちんと言葉になっています。ただし、まだ伸びしろが見えるのが惜しいところ。",
    ordinary: "悪くはありません。ただ、このままでは「よくある句」に埋もれてしまいます。",
    polish: "厳しいことを言います。いまは才能ナシ判定です。でも、直せるところがはっきり見えている句でもあります。",
  };
  const CLOSING = {
    master: "この調子で、次は季語の「ずらし」にも挑戦してみてください。",
    talent: "ここを直せば、特待生級に化けます！",
    ordinary: "ここを直せば、一気に才能アリに化けます！",
    polish: "ここを直すだけで、見違えるほど良くなります。諦めないで！",
  };

  function critique(result, spec) {
    const rank = rankOf(result.total);
    const ranked = AXES.map((a) => a.key).sort((a, b) => result.scores[b] - result.scores[a]);
    const best = ranked[0];
    const weakest = ranked[ranked.length - 1];
    const scene = `${SEASONS[spec.season].ja}の${LIGHTS[spec.light].ja}、${SUBJECTS[spec.subject].ja}。`;
    const counts = result.counts;
    const meter = result.deviation === 0 ? "五七五の定型もぴたりです。" : `拍数は ${counts.join("・")}（目安）で、定型から少しずれています。`;
    const advice = `${ADVICE[weakest]}${weakest === "rhythm" ? "" : ""}${CLOSING[rank.key]}`;
    return {
      head: rank.key === "master" ? "A rare, luminous haiku." : rank.key === "talent" ? "Real talent, still developing." : rank.key === "ordinary" ? "Pleasant, but ordinary." : "Raw material, ready to be polished.",
      body: `${OPENING[rank.key]}${STRONG[best]}${scene}${LIGHT_NOTE[spec.light]}${meter}`,
      weak: best === weakest ? "" : WEAK_NOTE[weakest],
      advice,
      weakest,
    };
  }

  // =====================================================================
  // 描画の道具
  // =====================================================================

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const makeCanvas = (w, h) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (rng, list) => list[Math.floor(rng() * list.length)];

  function disc(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
  }

  // やわらかい光の玉
  function glow(ctx, x, y, r, color, alpha, hard = 0) {
    const g = ctx.createRadialGradient(x, y, r * hard, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 縮小→拡大で、外部の機能に頼らずぼかす
  function blurCanvas(src, factor) {
    let cur = src;
    const targetW = Math.max(6, Math.round(src.width / factor));
    const targetH = Math.max(6, Math.round(src.height / factor));
    while (cur.width > targetW * 2) {
      const next = makeCanvas(Math.round(cur.width / 2), Math.round(cur.height / 2));
      next.getContext("2d").drawImage(cur, 0, 0, next.width, next.height);
      cur = next;
    }
    const small = makeCanvas(targetW, targetH);
    small.getContext("2d").drawImage(cur, 0, 0, targetW, targetH);
    const out = makeCanvas(src.width, src.height);
    const octx = out.getContext("2d");
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(small, 0, 0, src.width, src.height);
    return out;
  }

  // 中点変位で作る稜線
  function makeRidge(rng, W, base, amp, rough = 0.55) {
    const size = 128;
    const pts = new Array(size + 1).fill(0);
    pts[0] = (rng() - 0.5) * amp;
    pts[size] = (rng() - 0.5) * amp;
    let seg = size;
    let a = amp;
    while (seg > 1) {
      const half = seg / 2;
      for (let i = half; i < size; i += seg) pts[i] = (pts[i - half] + pts[i + half]) / 2 + (rng() - 0.5) * a;
      a *= rough;
      seg = half;
    }
    return (x) => {
      const f = Math.min(size - 0.001, Math.max(0, (x / W) * size));
      const i = Math.floor(f);
      const t = f - i;
      return base + pts[i] * (1 - t) + pts[i + 1] * t;
    };
  }

  function ridgePath(ctx, fn, W, H) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, fn(x));
    ctx.lineTo(W, H);
    ctx.closePath();
  }

  // 木々のかたまり：小さな玉を稜線の下にたくさん重ねて、森の質感を出す
  function forestBand(ctx, rng, fn, W, o) {
    for (let i = 0; i < o.count; i++) {
      const x = rng() * W;
      const depth = Math.pow(rng(), 1.4);
      const y = fn(x) + depth * o.depth;
      const r = lerp(o.rMin, o.rMax, depth) * (0.7 + rng() * 0.6);
      const base = pick(rng, o.colors);
      const shaded = mix(base, [10, 14, 24], depth * o.dark);
      const col = mix(shaded, o.haze, o.hazeAmount * (1 - depth * 0.5));
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, rgba(mix(col, o.light, 0.35), 0.95));
      g.addColorStop(1, rgba(col, 0.95));
      ctx.fillStyle = g;
      disc(ctx, x, y, r);
      ctx.fill();
    }
  }

  function pines(ctx, rng, fn, W, count, hMin, hMax, color, snow) {
    for (let i = 0; i < count; i++) {
      const x = rng() * W;
      const y = fn(x) + rng() * 40;
      const h = lerp(hMin, hMax, rng());
      const w = h * 0.34;
      for (let tier = 0; tier < 4; tier++) {
        const ty = y - h + (tier * h) / 4.2;
        const tw = w * (0.45 + tier * 0.25);
        ctx.fillStyle = rgba(color, 1);
        ctx.beginPath();
        ctx.moveTo(x, ty);
        ctx.lineTo(x - tw, ty + h / 3.4);
        ctx.lineTo(x + tw, ty + h / 3.4);
        ctx.closePath();
        ctx.fill();
        if (snow) {
          ctx.fillStyle = rgba(snow, 0.9);
          ctx.beginPath();
          ctx.moveTo(x, ty);
          ctx.lineTo(x - tw * 0.62, ty + h / 6.5);
          ctx.lineTo(x + tw * 0.62, ty + h / 6.5);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function grassBlades(ctx, rng, W, H, o) {
    ctx.lineCap = "round";
    for (let i = 0; i < o.count; i++) {
      const x = rng() * W;
      const h = lerp(o.hMin, o.hMax, Math.pow(rng(), 1.5));
      const sway = (rng() - 0.5) * o.sway;
      ctx.strokeStyle = rgba(mix(pick(rng, o.colors), [0, 0, 0], rng() * 0.3), 0.95);
      ctx.lineWidth = lerp(1.5, 4, rng());
      ctx.beginPath();
      ctx.moveTo(x, H + 4);
      ctx.quadraticCurveTo(x + sway * 0.2, H - h * 0.6, x + sway, H - h);
      ctx.stroke();
    }
  }

  function fogBand(ctx, W, y, height, color, alpha) {
    const g = ctx.createLinearGradient(0, y - height, 0, y + height);
    g.addColorStop(0, rgba(color, 0));
    g.addColorStop(0.5, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, y - height, W, height * 2);
  }

  // =====================================================================
  // 色の設計
  // =====================================================================

  const SKY = {
    mist: { top: [190, 190, 212], mid: [226, 214, 224], hor: [248, 232, 226], sun: [255, 238, 226], haze: [250, 240, 238] },
    sun: { top: [84, 146, 214], mid: [142, 190, 230], hor: [224, 236, 242], sun: [255, 248, 226], haze: [236, 244, 242] },
    golden: { top: [44, 52, 104], mid: [178, 102, 128], hor: [255, 174, 92], sun: [255, 216, 142], haze: [255, 196, 138] },
    moon: { top: [6, 14, 42], mid: [20, 40, 84], hor: [66, 100, 146], sun: [236, 242, 255], haze: [110, 142, 186] },
  };
  const SEASON_TINT = {
    spring: [255, 205, 222, 0.16],
    summer: [120, 200, 255, 0.1],
    autumn: [255, 184, 110, 0.14],
    winter: [205, 222, 245, 0.16],
    newyear: [255, 190, 165, 0.14],
  };
  const FOLIAGE = {
    spring: { trees: [[186, 206, 160], [160, 190, 140], [255, 200, 216], [240, 170, 196]], far: [214, 200, 214], ground: [170, 200, 140] },
    summer: { trees: [[28, 86, 58], [52, 120, 72], [92, 160, 84], [34, 70, 52]], far: [120, 156, 160], ground: [70, 130, 80] },
    autumn: { trees: [[150, 40, 28], [204, 88, 32], [232, 150, 50], [110, 70, 36], [176, 60, 30]], far: [168, 128, 120], ground: [170, 110, 50] },
    winter: { trees: [[236, 240, 248], [200, 212, 230], [120, 134, 160]], far: [184, 198, 222], ground: [240, 244, 252] },
    newyear: { trees: [[240, 242, 250], [208, 214, 230], [150, 140, 170], [196, 44, 66]], far: [196, 188, 214], ground: [244, 242, 250] },
  };
  const ROCK = {
    spring: [128, 134, 170],
    summer: [58, 98, 112],
    autumn: [112, 66, 62],
    winter: [120, 138, 176],
    newyear: [124, 128, 170],
  };
  const WATER_TINT = { mist: [150, 150, 175], sun: [30, 90, 120], golden: [90, 50, 70], moon: [8, 20, 50] };
  const CLOUD = {
    mist: { lit: [255, 244, 240], shade: [196, 188, 206] },
    sun: { lit: [255, 255, 255], shade: [140, 160, 190] },
    golden: { lit: [255, 200, 140], shade: [120, 80, 120] },
    moon: { lit: [170, 190, 225], shade: [20, 34, 70] },
  };

  function skyPalette(season, light) {
    const base = SKY[light];
    const t = SEASON_TINT[season];
    const tint = [t[0], t[1], t[2]];
    return {
      top: mix(base.top, tint, t[3] * 0.6),
      mid: mix(base.mid, tint, t[3]),
      hor: mix(base.hor, tint, t[3]),
      sun: base.sun,
      haze: mix(base.haze, tint, t[3]),
    };
  }

  function lightShade(e, color) {
    switch (e.spec.light) {
      case "moon": return mix(color, [10, 20, 50], 0.7);
      case "golden": return mix(color, [120, 60, 90], 0.35);
      case "mist": return mix(color, e.sky.haze, 0.2);
      default: return color;
    }
  }

  // =====================================================================
  // 空・太陽・月・雲
  // =====================================================================

  function sunPosition(e, hy) {
    const { W, H, rng, spec } = e;
    switch (spec.light) {
      case "mist": return { x: W * 0.68, y: Math.min(H * 0.3, hy - H * 0.08), r: 150 };
      case "sun": return { x: W * 0.24, y: -H * 0.02, r: 120 };
      case "golden": return { x: W * (0.5 + 0.2 * (rng() - 0.5)), y: Math.min(hy - H * 0.035, H * 0.5), r: 110 };
      default: return { x: W * 0.3, y: Math.min(H * 0.2, hy - H * 0.2), r: 70 };
    }
  }

  function drawSky(e, hy) {
    const { ctx, W, H, rng, sky, spec } = e;
    const g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, rgba(sky.top));
    g.addColorStop(0.55, rgba(sky.mid));
    g.addColorStop(1, rgba(sky.hor));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const s = sunPosition(e, hy);
    e.sun = s;

    if (spec.light === "moon") {
      for (let i = 0; i < 260; i++) {
        const y = Math.pow(rng(), 1.6) * hy;
        ctx.fillStyle = `rgba(255,255,255,${(0.2 + rng() * 0.7) * (1 - y / hy) * 0.9})`;
        disc(ctx, rng() * W, y, 0.5 + rng() * 1.3);
        ctx.fill();
      }
    }

    // 光の散乱
    glow(ctx, s.x, s.y, 760, sky.haze, spec.light === "moon" ? 0.5 : 0.6);
    glow(ctx, s.x, s.y, 300, sky.sun, 0.8);
    if (spec.light === "moon") {
      glow(ctx, s.x, s.y, 140, [255, 255, 255], 0.5);
      disc(ctx, s.x, s.y, s.r);
      const mg = ctx.createRadialGradient(s.x - s.r * 0.25, s.y - s.r * 0.25, s.r * 0.1, s.x, s.y, s.r);
      mg.addColorStop(0, "rgba(255,255,255,1)");
      mg.addColorStop(1, "rgba(206,218,240,1)");
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.fillStyle = "rgba(150,165,200,0.22)";
      [[-0.3, -0.1, 0.22], [0.25, 0.2, 0.17], [-0.05, 0.35, 0.13]].forEach(([dx, dy, r]) => {
        disc(ctx, s.x + dx * s.r, s.y + dy * s.r, r * s.r);
        ctx.fill();
      });
    } else {
      glow(ctx, s.x, s.y, s.r, [255, 255, 255], spec.light === "mist" ? 0.55 : 1, 0.25);
    }
  }

  function cloud(ctx, rng, cx, cy, w, h, lit, shade, alpha, sun) {
    const puffs = [];
    const n = Math.round(14 + w / 18);
    for (let i = 0; i < n; i++) {
      const px = cx + (rng() - 0.5) * w;
      const t = 1 - Math.abs(px - cx) / (w / 2);
      const py = cy + (rng() - 0.5) * h * (0.5 + t * 0.5) - t * h * 0.25;
      puffs.push([px, py, (h * 0.35 + rng() * h * 0.55) * (0.5 + t * 0.7)]);
    }
    puffs.forEach(([x, y, r]) => glow(ctx, x, y + r * 0.15, r, shade, alpha * 0.9, 0.2));
    const dx = sun.x - cx;
    const dy = sun.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    puffs.forEach(([x, y, r]) => glow(ctx, x + (dx / d) * r * 0.28, y + (dy / d) * r * 0.28, r * 0.78, lit, alpha * 0.85, 0.15));
  }

  function drawClouds(e, o) {
    const { ctx, rng, spec, sun } = e;
    const c = CLOUD[spec.light];
    const lit = mix(c.lit, e.sky.hor, 0.15);
    for (let i = 0; i < o.count; i++) {
      const t = rng();
      const w = lerp(o.wMin, o.wMax, t);
      cloud(ctx, rng, rng() * e.W, lerp(o.yMin, o.yMax, rng()), w, w * lerp(0.22, 0.34, rng()), lit, c.shade, o.alpha, sun);
    }
    // 薄くたなびく雲
    for (let i = 0; i < o.streaks; i++) {
      const y = lerp(o.yMin, o.yMax, rng());
      ctx.save();
      ctx.translate(rng() * e.W, y);
      ctx.scale(1, 0.06);
      glow(ctx, 0, 0, lerp(260, 560, rng()), lit, 0.35);
      ctx.restore();
    }
  }

  // =====================================================================
  // 風景：山並み
  // =====================================================================

  function sceneMountains(e) {
    const { ctx, W, H, rng, sky, fol, spec } = e;
    drawSky(e, H * 0.62);
    drawClouds(e, { count: 3, wMin: 360, wMax: 700, yMin: H * 0.08, yMax: H * 0.3, alpha: 0.55, streaks: 5 });

    const rock = lightShade(e, ROCK[spec.season]);
    const snowy = spec.season === "winter" || spec.season === "newyear";
    const layers = [];
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const fn = makeRidge(rng, W, H * (0.4 + f * 0.27), H * (0.17 - f * 0.1), 0.56 - f * 0.05);
      layers.push(fn);
      const far = 0.8 - f * 0.55;
      const top = mix(rock, sky.haze, far);
      const grad = ctx.createLinearGradient(0, H * (0.25 + f * 0.25), 0, H * (0.75 + f * 0.2));
      grad.addColorStop(0, rgba(top));
      grad.addColorStop(1, rgba(mix(top, sky.haze, 0.85)));
      ctx.fillStyle = grad;
      ridgePath(ctx, fn, W, H);
      ctx.fill();

      if (i < 4) {
        // 雪とリムライト
        const snowAmount = snowy ? 0.95 : spec.season === "spring" || spec.season === "autumn" ? (i < 2 ? 0.55 : 0) : 0;
        if (snowAmount) {
          ctx.save();
          ridgePath(ctx, fn, W, H);
          ctx.clip();
          let minY = H;
          for (let x = 0; x <= W; x += 8) minY = Math.min(minY, fn(x));
          const sg = ctx.createLinearGradient(0, minY, 0, minY + H * 0.12);
          sg.addColorStop(0, rgba(mix([248, 250, 255], sky.haze, 0.2 + f * 0.4), snowAmount));
          sg.addColorStop(1, rgba([248, 250, 255], 0));
          ctx.fillStyle = sg;
          ctx.fillRect(0, minY, W, H * 0.14);
          ctx.restore();
        }
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.strokeStyle = rgba(sky.sun, 0.38 - f * 0.2);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) (x ? ctx.lineTo(x, fn(x)) : ctx.moveTo(x, fn(x)));
        ctx.stroke();
        ctx.restore();
      }
      fogBand(ctx, W, H * (0.5 + f * 0.25), H * 0.07, sky.haze, spec.light === "mist" ? 0.6 : 0.34);
    }

    // 手前の丘の森
    const forest = {
      colors: fol.trees,
      haze: sky.haze,
      light: sky.sun,
    };
    const lightTrees = fol.trees.map((c) => lightShade(e, c));
    forest.colors = lightTrees;
    if (snowy) {
      pines(ctx, rng, layers[4], W, 90, 40, 80, mix(lightShade(e, [44, 62, 70]), sky.haze, 0.5), [246, 249, 255]);
      pines(ctx, rng, layers[5], W, 70, 70, 140, mix(lightShade(e, [30, 46, 56]), sky.haze, 0.15), [246, 249, 255]);
    } else {
      forestBand(ctx, rng, layers[4], W, { ...forest, count: 1700, depth: 120, rMin: 5, rMax: 11, dark: 0.35, hazeAmount: 0.45 });
      forestBand(ctx, rng, layers[5], W, { ...forest, count: 1400, depth: 150, rMin: 9, rMax: 20, dark: 0.5, hazeAmount: 0.12 });
    }

    // 前景
    const fg = makeRidge(rng, W, H * 0.9, H * 0.04, 0.5);
    ctx.fillStyle = rgba(mix(lightShade(e, snowy ? [236, 242, 250] : fol.ground), [8, 10, 20], snowy ? 0.1 : 0.5));
    ridgePath(ctx, fg, W, H);
    ctx.fill();
    grassBlades(ctx, rng, W, H, {
      count: 260,
      hMin: 40,
      hMax: 170,
      sway: 40,
      colors: snowy ? [[210, 220, 238], [236, 240, 248]] : fol.trees.map((c) => mix(lightShade(e, c), [0, 0, 0], 0.35)),
    });
  }

  // =====================================================================
  // 風景：水辺・海
  // =====================================================================

  function reflect(ctx, W, H, hy, strength, rng) {
    const src = makeCanvas(W, hy);
    src.getContext("2d").drawImage(ctx.canvas, 0, 0, W, hy, 0, 0, W, hy);
    const p1 = rng() * 6;
    const p2 = rng() * 6;
    for (let y = hy; y < H; y++) {
      const t = (y - hy) / (H - hy);
      const sy = Math.max(0, Math.min(hy - 1, hy - (y - hy) * 0.88 - 1));
      const wob = Math.sin(y * 0.09 + p1) * (2 + t * 9) + Math.sin(y * 0.031 + p2) * t * 14;
      ctx.drawImage(src, 0, sy, W, 1, wob - 14, y, W + 28, 1);
    }
    void strength;
  }

  function sceneWater(e) {
    const { ctx, W, H, rng, sky, fol, spec } = e;
    const hy = Math.round(H * 0.54);
    drawSky(e, hy);
    drawClouds(e, {
      count: spec.light === "golden" ? 5 : 3,
      wMin: 420,
      wMax: 820,
      yMin: H * 0.08,
      yMax: hy - 60,
      alpha: spec.light === "golden" ? 0.8 : 0.55,
      streaks: 6,
    });

    // 対岸の影
    const shore = makeRidge(rng, W, hy - 26, 46, 0.6);
    const shoreCol = mix(lightShade(e, fol.far), sky.haze, 0.55);
    ctx.fillStyle = rgba(shoreCol);
    ridgePath(ctx, shore, W, hy);
    ctx.fill();
    fogBand(ctx, W, hy - 6, 40, sky.haze, 0.55);
    ctx.fillStyle = rgba(mix(sky.hor, sky.haze, 0.5));
    ctx.fillRect(0, hy - 1, W, 2);

    // 水面：空を映し、さざ波で揺らす
    reflect(ctx, W, H, hy, 1, rng);
    const wt = WATER_TINT[spec.light];
    const wg = ctx.createLinearGradient(0, hy, 0, H);
    wg.addColorStop(0, rgba(wt, 0.06));
    wg.addColorStop(1, rgba(wt, spec.light === "moon" ? 0.6 : 0.45));
    ctx.fillStyle = wg;
    ctx.fillRect(0, hy, W, H - hy);

    // さざ波と光の道
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const s = e.sun;
    const strong = spec.light === "golden" || spec.light === "sun" || spec.light === "moon";
    for (let i = 0; i < 900; i++) {
      const t = Math.pow(rng(), 1.3);
      const y = hy + 4 + t * (H - hy - 4);
      const spread = 30 + t * 230;
      const x = s.x + (rng() + rng() + rng() - 1.5) * spread * (strong ? 1 : 2);
      const w = lerp(8, 60, rng()) * (0.4 + t);
      ctx.fillStyle = rgba(sky.sun, (strong ? 0.5 : 0.15) * (1 - t * 0.4) * rng());
      ctx.fillRect(x - w / 2, y, w, 1 + rng() * 2);
    }
    for (let i = 0; i < 160; i++) {
      const y = hy + 10 + rng() * (H - hy);
      ctx.fillStyle = `rgba(255,255,255,${0.03 + rng() * 0.05})`;
      ctx.fillRect(rng() * W, y, lerp(40, 220, rng()), 1);
    }
    ctx.restore();

    // 前景：岸の草と石
    const snowy = spec.season === "winter" || spec.season === "newyear";
    const bank = makeRidge(rng, W, H * 0.95, H * 0.03, 0.5);
    ctx.fillStyle = rgba(mix(lightShade(e, snowy ? [226, 234, 246] : fol.ground), [6, 8, 16], snowy ? 0.15 : 0.6));
    ridgePath(ctx, bank, W, H);
    ctx.fill();
    grassBlades(ctx, rng, W, H, {
      count: 320,
      hMin: 60,
      hMax: 280,
      sway: 70,
      colors: snowy ? [[200, 210, 228], [230, 236, 246]] : fol.trees.map((c) => mix(lightShade(e, c), [0, 0, 0], 0.45)),
    });
    // 水面に浮かぶもの
    if (spec.season === "spring" || spec.season === "autumn" || spec.season === "newyear") {
      const petal = spec.season === "autumn" ? [[220, 90, 40], [240, 160, 50]] : spec.season === "newyear" ? [[255, 236, 240], [214, 50, 80]] : [[255, 206, 222], [255, 236, 242]];
      for (let i = 0; i < 70; i++) {
        const t = rng();
        ctx.fillStyle = rgba(pick(rng, petal), 0.85);
        ctx.beginPath();
        ctx.ellipse(rng() * W, hy + 60 + t * (H - hy - 110), 3 + t * 9, 1.5 + t * 4, rng() * 0.6, 0, TAU);
        ctx.fill();
      }
    }
  }

  // =====================================================================
  // 風景：空・雲
  // =====================================================================

  function sceneSky(e) {
    const { ctx, W, H, rng, sky, fol, spec } = e;
    const hy = H * 0.8;
    drawSky(e, hy);
    drawClouds(e, { count: 9, wMin: 520, wMax: 1100, yMin: H * 0.06, yMax: hy - 80, alpha: spec.light === "mist" ? 0.7 : 0.85, streaks: 12 });
    drawClouds(e, { count: 6, wMin: 240, wMax: 480, yMin: hy - 220, yMax: hy - 30, alpha: 0.6, streaks: 4 });

    const snowy = spec.season === "winter" || spec.season === "newyear";
    fogBand(ctx, W, hy - 10, 70, sky.haze, 0.55);
    const ground = makeRidge(rng, W, hy, H * 0.035, 0.5);
    if (snowy) {
      const g = ctx.createLinearGradient(0, hy - 40, 0, H);
      g.addColorStop(0, rgba(mix([240, 246, 255], sky.haze, 0.3)));
      g.addColorStop(1, rgba(mix([170, 190, 225], sky.top, spec.light === "moon" ? 0.55 : 0.1)));
      ctx.fillStyle = g;
      ridgePath(ctx, ground, W, H);
      ctx.fill();
      // 雪原の陰影
      for (let i = 0; i < 9; i++) {
        const y = hy + 30 + i * (H - hy) / 9;
        const fn = makeRidge(rng, W, y, 18, 0.5);
        ctx.fillStyle = `rgba(120,150,200,${0.05 + i * 0.012})`;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 6) ctx.lineTo(x, fn(x));
        ctx.lineTo(W, H);
        ctx.fill();
      }
      pines(ctx, rng, ground, W, 26, 40, 110, mix(lightShade(e, [40, 56, 70]), sky.haze, 0.35), [246, 249, 255]);
    } else {
      ctx.fillStyle = rgba(mix(lightShade(e, fol.ground), [6, 10, 18], 0.65));
      ridgePath(ctx, ground, W, H);
      ctx.fill();
      forestBand(ctx, rng, ground, W, {
        colors: fol.trees.map((c) => mix(lightShade(e, c), [0, 0, 0], 0.45)),
        haze: sky.haze,
        light: sky.sun,
        count: 700,
        depth: 70,
        rMin: 6,
        rMax: 16,
        dark: 0.6,
        hazeAmount: 0.15,
      });
      grassBlades(ctx, rng, W, H, { count: 140, hMin: 30, hMax: 120, sway: 30, colors: [[16, 26, 20]] });
    }

    // 飛ぶ鳥
    if (spec.light === "sun" || spec.light === "golden") {
      ctx.strokeStyle = "rgba(30,30,40,0.7)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const x = W * (0.55 + rng() * 0.3);
        const y = H * (0.3 + rng() * 0.2);
        const s = 8 + rng() * 10;
        ctx.beginPath();
        ctx.moveTo(x - s, y);
        ctx.quadraticCurveTo(x - s / 2, y - s * 0.7, x, y);
        ctx.quadraticCurveTo(x + s / 2, y - s * 0.7, x + s, y);
        ctx.stroke();
      }
    }
  }

  // =====================================================================
  // 風景：花・木々（ボケと枝）
  // =====================================================================

  function petalFlower(ctx, x, y, r, rot, kind, rng, alpha = 1) {
    const [inner, outer] = kind === "ume" ? (rng() < 0.5 ? [[196, 30, 66], [240, 120, 140]] : [[255, 214, 222], [255, 255, 255]]) : [[240, 130, 170], [255, 236, 242]];
    for (let k = 0; k < 5; k++) {
      const a = rot + (k * TAU) / 5;
      const px = x + Math.cos(a) * r * 0.52;
      const py = y + Math.sin(a) * r * 0.52;
      const g = ctx.createRadialGradient(x, y, r * 0.05, px, py, r * 0.62);
      g.addColorStop(0, rgba(inner, alpha));
      g.addColorStop(1, rgba(outer, alpha));
      ctx.fillStyle = g;
      ctx.beginPath();
      if (kind === "ume") ctx.arc(px, py, r * 0.46, 0, TAU);
      else ctx.ellipse(px, py, r * 0.56, r * 0.4, a, 0, TAU);
      ctx.fill();
    }
    glow(ctx, x, y, r * 0.35, [255, 220, 120], alpha * 0.9, 0.3);
    ctx.strokeStyle = rgba([180, 60, 90], alpha * 0.7);
    ctx.lineWidth = Math.max(1, r * 0.03);
    for (let k = 0; k < 9; k++) {
      const a = rng() * TAU;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
      ctx.stroke();
    }
  }

  function leaf(ctx, x, y, len, rot, colorA, colorB, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, rgba(colorA, alpha));
    g.addColorStop(1, rgba(colorB, alpha));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.25, -len * 0.3, len * 0.75, -len * 0.26, len, 0);
    ctx.bezierCurveTo(len * 0.75, len * 0.26, len * 0.25, len * 0.3, 0, 0);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.22 * alpha})`;
    ctx.lineWidth = Math.max(1, len * 0.014);
    ctx.beginPath();
    ctx.moveTo(len * 0.04, 0);
    ctx.lineTo(len * 0.94, 0);
    ctx.stroke();
    ctx.restore();
  }

  function maple(ctx, x, y, r, rot, colorA, colorB, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    g.addColorStop(0, rgba(colorB, alpha));
    g.addColorStop(1, rgba(colorA, alpha));
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU - Math.PI / 2;
      const rr = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.7 : r * 0.42;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(mix(colorA, [60, 10, 10], 0.4), alpha);
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.1);
    ctx.lineTo(0, r * 1.15);
    ctx.stroke();
    ctx.restore();
  }

  // 季節ごとの「飾り」（花・葉）を1つ描く
  function ornament(e, ctx, x, y, size, alpha) {
    const { rng, spec } = e;
    const rot = rng() * TAU;
    switch (spec.season) {
      case "spring": petalFlower(ctx, x, y, size, rot, "cherry", rng, alpha); break;
      case "newyear": petalFlower(ctx, x, y, size * 0.9, rot, "ume", rng, alpha); break;
      case "summer": leaf(ctx, x, y, size * 2.2, rot, [24, 82, 52], [120, 190, 96], alpha); break;
      case "autumn": maple(ctx, x, y, size * 1.2, rot, pick(rng, [[170, 30, 28], [210, 80, 30], [190, 40, 36]]), [250, 180, 60], alpha); break;
      default: break;
    }
  }

  function branchPoints(rng, W, H, from) {
    const pts = [];
    const p0 = from === "left" ? [-W * 0.05, H * 0.1] : [W * 1.05, H * 0.08];
    const p1 = from === "left" ? [W * 0.3, H * 0.2] : [W * 0.7, H * 0.2];
    const p2 = from === "left" ? [W * 0.55, H * 0.42] : [W * 0.45, H * 0.4];
    const p3 = from === "left" ? [W * 0.86, H * 0.6] : [W * 0.14, H * 0.62];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1] + Math.sin(t * 9) * 6 * (rng() * 0.4 + 0.8),
      ]);
    }
    return pts;
  }

  function sceneBotanical(e) {
    const { ctx, W, H, rng, sky, fol, spec } = e;
    drawSky(e, H * 0.7);

    // ぼかした背景
    const back = makeCanvas(W, H);
    const bctx = back.getContext("2d");
    const wash = spec.season === "winter" || spec.season === "newyear" ? [[230, 236, 250], [200, 214, 240], [255, 220, 226]] : fol.trees;
    for (let i = 0; i < 26; i++) glow(bctx, rng() * W, H * (0.25 + rng() * 0.75), lerp(140, 380, rng()), lightShade(e, pick(rng, wash)), 0.55, 0.1);
    // 遠景の木立のシルエット
    const far = makeRidge(rng, W, H * 0.72, H * 0.08, 0.6);
    bctx.fillStyle = rgba(mix(lightShade(e, fol.trees[0]), sky.haze, 0.4), 0.85);
    ridgePath(bctx, far, W, H);
    bctx.fill();
    ctx.drawImage(blurCanvas(back, 14), 0, 0);

    // 玉ボケ
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const bokehColors = [sky.sun, sky.haze, spec.season === "spring" ? [255, 200, 220] : spec.season === "newyear" ? [255, 214, 120] : sky.sun];
    for (let i = 0; i < 90; i++) {
      const r = lerp(18, 110, Math.pow(rng(), 1.8));
      const x = rng() * W;
      const y = rng() * H;
      const c = pick(rng, bokehColors);
      const a = lerp(0.05, 0.22, rng());
      ctx.fillStyle = rgba(c, a);
      disc(ctx, x, y, r);
      ctx.fill();
      ctx.strokeStyle = rgba(c, a * 1.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // 枝：奥のぼけた枝 → 手前のくっきりした枝
    const bare = spec.season === "winter" || spec.season === "newyear";
    const woodColor = lightShade(e, bare ? [44, 40, 52] : [58, 40, 34]);
    const softLayer = makeCanvas(W, H);
    const sctx = softLayer.getContext("2d");
    const softPts = branchPoints(rng, W, H, "left");
    drawBranch(sctx, softPts, 26, mix(woodColor, sky.haze, 0.3));
    for (let i = 0; i < 34; i++) {
      const [x, y] = softPts[Math.floor(rng() * softPts.length)];
      ornament(e, sctx, x + (rng() - 0.5) * 120, y + (rng() - 0.5) * 120, lerp(50, 90, rng()), 0.85);
    }
    ctx.drawImage(blurCanvas(softLayer, 9), 0, 0);

    const pts = branchPoints(rng, W, H, "right");
    drawBranch(ctx, pts, 22, woodColor);
    // 小枝
    const twigs = [];
    for (let i = 0; i < 9; i++) {
      const idx = 8 + Math.floor(rng() * (pts.length - 16));
      const [x, y] = pts[idx];
      const dir = (rng() < 0.5 ? -1 : 1) * lerp(0.5, 1.2, rng());
      const len = lerp(90, 220, rng());
      const tp = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        tp.push([x + Math.cos(dir + 1.5) * len * t * dir * 0.7 + Math.sin(t * 3) * 8, y + Math.sin(dir + 1.5) * len * t * 0.8 + t * 30]);
      }
      drawBranch(ctx, tp, 7, woodColor);
      twigs.push(tp);
    }
    // 飾り（くっきり）
    const targets = [...pts.filter((_, i) => i % 4 === 0), ...twigs.flatMap((tp) => tp.filter((_, i) => i % 3 === 0))];
    targets.forEach(([x, y]) => {
      if (rng() < 0.62) {
        const cx = W * 0.4;
        const focus = Math.exp(-Math.pow((x - cx) / (W * 0.5), 2));
        ornament(e, ctx, x + (rng() - 0.5) * 40, y + (rng() - 0.5) * 40, lerp(22, 52, focus) * (0.7 + rng() * 0.6), 0.97);
      }
    });
    if (bare) {
      // 枝に積もった雪
      ctx.strokeStyle = "rgba(250,252,255,0.9)";
      ctx.lineCap = "round";
      ctx.lineWidth = 7;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 9) : ctx.moveTo(x, y - 9)));
      ctx.stroke();
      for (let i = 0; i < 140; i++) {
        glow(ctx, rng() * W, rng() * H, lerp(3, 12, rng()), [255, 255, 255], 0.9, 0.3);
      }
    }
    // 手前の大きなぼけ（ピントの外）
    const fgSoft = makeCanvas(W, H);
    const fctx = fgSoft.getContext("2d");
    for (let i = 0; i < 5; i++) {
      const x = rng() < 0.5 ? rng() * W * 0.25 : W * (0.75 + rng() * 0.3);
      const y = H * (0.6 + rng() * 0.45);
      if (bare) glow(fctx, x, y, lerp(120, 240, rng()), [236, 240, 250], 0.7, 0.2);
      else ornament(e, fctx, x, y, lerp(130, 220, rng()), 0.95);
    }
    ctx.drawImage(blurCanvas(fgSoft, 5), 0, 0);
  }

  function drawBranch(ctx, pts, startWidth, color) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < pts.length; i++) {
      const t = i / pts.length;
      ctx.strokeStyle = rgba(color, 1);
      ctx.lineWidth = Math.max(2, startWidth * (1 - t * 0.78));
      ctx.beginPath();
      ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
      ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    // 樹皮のハイライト
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x - 2, y - 3) : ctx.moveTo(x - 2, y - 3)));
    ctx.stroke();
  }

  // =====================================================================
  // 風景：静寂の庭
  // =====================================================================

  function sceneGarden(e) {
    const { ctx, W, H, rng, sky, fol, spec } = e;
    const hy = H * 0.5;
    drawSky(e, H * 0.56);
    const snowy = spec.season === "winter" || spec.season === "newyear";

    // 樹冠（頭上の木々）
    const canopy = makeRidge(rng, W, H * 0.26, H * 0.09, 0.55);
    if (snowy) {
      for (let b = 0; b < 4; b++) {
        const pts = [];
        const sx = b % 2 ? W * 1.05 : -W * 0.05;
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          pts.push([lerp(sx, W * (0.3 + rng() * 0.4), t) + Math.sin(t * 7 + b) * 22, H * (0.02 + b * 0.05) + t * H * (0.18 + rng() * 0.12)]);
        }
        drawBranch(ctx, pts, 20, lightShade(e, [44, 40, 52]));
        ctx.strokeStyle = "rgba(250,252,255,0.85)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 7) : ctx.moveTo(x, y - 7)));
        ctx.stroke();
      }
    } else {
      forestBand(ctx, rng, (x) => canopy(x) - H * 0.3, W, {
        colors: fol.trees.map((c) => lightShade(e, c)),
        haze: sky.haze,
        light: sky.sun,
        count: 1700,
        depth: H * 0.55,
        rMin: 18,
        rMax: 40,
        dark: 0.3,
        hazeAmount: 0.05,
      });
      // 透過光で明るく光る葉
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 40; i++) glow(ctx, rng() * W, rng() * H * 0.35, lerp(30, 90, rng()), sky.sun, 0.18);
      ctx.restore();
    }

    // 池：樹冠と空を映す
    const py = Math.round(hy);
    reflect(ctx, W, H, py, 1, rng);
    ctx.fillStyle = rgba(WATER_TINT[spec.light], 0.32);
    ctx.fillRect(0, py, W, H - py);
    // 池の奥の岸
    const lip = makeRidge(rng, W, py, 10, 0.5);
    ctx.fillStyle = rgba(mix(lightShade(e, snowy ? [236, 242, 250] : fol.ground), [4, 8, 6], snowy ? 0.05 : 0.55));
    ctx.beginPath();
    ctx.moveTo(0, py - 40);
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, lip(x) - 6);
    ctx.lineTo(W, py + 2);
    ctx.lineTo(0, py + 2);
    ctx.fill();

    // 木漏れ日の水面
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 34; i++) {
      const t = rng();
      ctx.save();
      ctx.translate(rng() * W, py + 40 + t * (H - py - 120));
      ctx.scale(1, 0.28);
      glow(ctx, 0, 0, lerp(30, 110, rng()), sky.sun, spec.light === "moon" ? 0.2 : 0.38);
      ctx.restore();
    }
    // 波紋
    for (let k = 0; k < 3; k++) {
      const cx = rng() * W * 0.7 + W * 0.15;
      const cy = py + 130 + rng() * (H - py - 330);
      for (let r = 1; r <= 5; r++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.28 - r * 0.045})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 34, r * 10, 0, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 浮かぶもの
    const floaters = spec.season === "autumn" ? [[210, 70, 36], [240, 160, 50]] : spec.season === "spring" ? [[255, 206, 222], [255, 238, 244]] : spec.season === "newyear" ? [[214, 50, 80], [255, 236, 240]] : spec.season === "summer" ? [[60, 130, 70], [90, 160, 80]] : null;
    if (floaters) {
      for (let i = 0; i < 46; i++) {
        const t = rng();
        ctx.fillStyle = rgba(pick(rng, floaters), 0.9);
        ctx.beginPath();
        ctx.ellipse(rng() * W, py + 40 + t * (H - py - 100), 6 + t * 16, 3 + t * 8, rng() * 3, 0, TAU);
        ctx.fill();
      }
    }

    // 苔むした石
    const stones = [[0.2, 0.74, 150, 90], [0.62, 0.82, 200, 120], [0.84, 0.7, 110, 70]];
    stones.forEach(([sx, sy, w, h]) => {
      const x = W * sx;
      const y = H * sy;
      glow(ctx, x, y + h * 0.5, w * 1.1, [0, 0, 0], 0.35, 0.3);
      const g = ctx.createRadialGradient(x - w * 0.2, y - h * 0.3, w * 0.1, x, y, w * 0.7);
      g.addColorStop(0, rgba(mix([150, 150, 156], sky.haze, 0.25)));
      g.addColorStop(1, rgba(mix([54, 54, 62], [10, 10, 20], spec.light === "moon" ? 0.6 : 0)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = snowy ? "rgba(250,252,255,0.96)" : rgba(mix([84, 128, 60], sky.sun, 0.12), 0.95);
      ctx.beginPath();
      ctx.ellipse(x, y - h * 0.18, w * 0.44, h * 0.3, 0, Math.PI, TAU);
      ctx.fill();
    });

    // 手前の草とぼけた葉
    grassBlades(ctx, rng, W, H, {
      count: 220,
      hMin: 50,
      hMax: 230,
      sway: 60,
      colors: snowy ? [[210, 220, 238], [238, 242, 250]] : fol.trees.map((c) => mix(lightShade(e, c), [0, 0, 0], 0.4)),
    });
    const fgSoft = makeCanvas(W, H);
    const fctx = fgSoft.getContext("2d");
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? W * (0.85 + rng() * 0.2) : -W * 0.05 + rng() * W * 0.2;
      glow(fctx, x, H * (0.05 + rng() * 0.3), lerp(160, 280, rng()), snowy ? [236, 240, 250] : mix(pick(rng, fol.trees), [0, 0, 0], 0.4), 0.85, 0.2);
    }
    ctx.drawImage(blurCanvas(fgSoft, 6), 0, 0);
  }

  // =====================================================================
  // 仕上げ：光・ボケ・フレア・ブルーム・粒子
  // =====================================================================

  function godRays(e) {
    const { ctx, W, H, rng, sky, spec, sun } = e;
    const strength = { mist: 0.06, sun: 0.09, golden: 0.12, moon: 0.035 }[spec.light];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 12; i++) {
      const angle = Math.PI / 2 + (rng() - 0.5) * 1.5;
      const spread = 0.02 + rng() * 0.05;
      const len = H * 1.4;
      const g = ctx.createLinearGradient(sun.x, sun.y, sun.x + Math.cos(angle) * len, sun.y + Math.sin(angle) * len);
      g.addColorStop(0, rgba(sky.sun, strength * (0.5 + rng())));
      g.addColorStop(1, rgba(sky.sun, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sun.x, sun.y);
      ctx.lineTo(sun.x + Math.cos(angle - spread) * len, sun.y + Math.sin(angle - spread) * len);
      ctx.lineTo(sun.x + Math.cos(angle + spread) * len, sun.y + Math.sin(angle + spread) * len);
      ctx.fill();
    }
    ctx.restore();
  }

  function bokehOverlay(e) {
    const { ctx, W, H, rng, sky, spec } = e;
    const count = { mist: 26, sun: 20, golden: 30, moon: 14 }[spec.light];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < count; i++) {
      const r = lerp(14, 64, Math.pow(rng(), 1.5));
      const c = spec.season === "spring" && rng() < 0.4 ? [255, 206, 226] : spec.season === "newyear" && rng() < 0.4 ? [255, 214, 130] : mix(sky.sun, [255, 255, 255], 0.3);
      const a = lerp(0.04, 0.13, rng());
      const x = rng() * W;
      const y = H * (0.45 + rng() * 0.6);
      ctx.fillStyle = rgba(c, a);
      disc(ctx, x, y, r);
      ctx.fill();
      ctx.strokeStyle = rgba(c, a * 1.6);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function lensFlare(e) {
    const { ctx, W, H, sky, sun } = e;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const cx = W / 2;
    const cy = H / 2;
    [[0.35, 70, [255, 170, 150]], [0.6, 40, [255, 230, 160]], [0.85, 90, [150, 210, 255]], [1.15, 55, [255, 160, 200]], [1.5, 120, [255, 220, 170]]].forEach(([t, r, c]) => {
      const x = sun.x + (cx - sun.x) * t;
      const y = sun.y + (cy - sun.y) * t;
      glow(ctx, x, y, r, c, 0.14, 0.7);
      ctx.strokeStyle = rgba(c, 0.18);
      ctx.lineWidth = 2;
      disc(ctx, x, y, r * 0.9);
      ctx.stroke();
    });
    ctx.translate(sun.x, Math.max(0, sun.y));
    ctx.scale(8, 0.1);
    glow(ctx, 0, 0, 160, sky.sun, 0.55);
    ctx.restore();
  }

  function bloom(e) {
    const { ctx, W, H } = e;
    const soft = blurCanvas(ctx.canvas, 12);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = e.spec.light === "moon" ? 0.2 : 0.3;
    ctx.drawImage(soft, 0, 0, W, H);
    ctx.restore();
  }

  function grade(e) {
    const { ctx, W, H, rng, spec } = e;
    // 色調整：光ごとに暖色・寒色を重ねる
    const tint = {
      mist: [[255, 220, 232], [225, 215, 245]],
      sun: [[255, 244, 210], [200, 225, 255]],
      golden: [[110, 70, 160], [255, 160, 80]],
      moon: [[60, 100, 200], [20, 30, 90]],
    }[spec.light];
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgba(tint[0], 0.55));
    g.addColorStop(1, rgba(tint[1], 0.55));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 黒を少し持ち上げて、フィルムらしい色にする
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgba(44,32,56,0.1)";
    ctx.fillRect(0, 0, W, H);

    // ライトリーク
    const side = rng() < 0.5;
    const leak = spec.light === "moon" ? [90, 120, 255] : spec.light === "golden" ? [255, 120, 70] : [255, 130, 150];
    glow(ctx, side ? -40 : W + 40, H * (0.15 + rng() * 0.3), 520, leak, spec.light === "moon" ? 0.12 : 0.24);
    ctx.restore();

    // 周辺減光
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.78);
    v.addColorStop(0, "rgba(255,255,255,1)");
    v.addColorStop(1, spec.light === "moon" ? "rgba(70,80,120,1)" : "rgba(120,104,130,1)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function filmGrain(e) {
    const { ctx, W, H, rng } = e;
    const image = ctx.getImageData(0, 0, W, H);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() + rng() + rng() - 1.5) * 20;
      d[i] += n;
      d[i + 1] += n * 0.96;
      d[i + 2] += n * 1.04;
    }
    ctx.putImageData(image, 0, 0);
  }

  const SCENES = { mountains: sceneMountains, water: sceneWater, botanical: sceneBotanical, sky: sceneSky, garden: sceneGarden };

  function renderScene(spec) {
    const canvas = makeCanvas(PHOTO_W, PHOTO_H);
    const ctx = canvas.getContext("2d");
    const e = {
      ctx,
      W: PHOTO_W,
      H: PHOTO_H,
      rng: mulberry32(spec.seed),
      spec,
      sky: skyPalette(spec.season, spec.light),
      fol: FOLIAGE[spec.season],
      sun: null,
    };
    SCENES[spec.subject](e);
    if (spec.light !== "moon" || spec.subject !== "garden") godRays(e);
    bokehOverlay(e);
    if (spec.light === "sun" || spec.light === "golden") lensFlare(e);
    bloom(e);
    grade(e);
    filmGrain(e);
    return canvas;
  }

  // =====================================================================
  // アートカード（1080×1350）
  // =====================================================================

  const VERTICAL_ROTATE = new Set("ー―〜（）()「」『』…－-".split(""));

  function drawVertical(ctx, lines, rightX, topY, size, gap, color) {
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 ${size}px "Shippori Mincho", "Noto Serif JP", serif`;
    const advance = size * 1.2;
    lines.forEach((line, i) => {
      const x = rightX - i * gap;
      [...line].forEach((ch, j) => {
        let cx = x;
        let cy = topY + j * advance + advance / 2;
        if (VERTICAL_ROTATE.has(ch)) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.PI / 2);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
          return;
        }
        if ("、。，．".includes(ch)) {
          cx += size * 0.5;
          cy -= size * 0.5;
        } else if (SMALL_KANA.includes(ch) || "っッ".includes(ch)) {
          cx += size * 0.1;
          cy -= size * 0.1;
        }
        ctx.fillText(ch, cx, cy);
      });
    });
  }

  function averageLuminance(canvas, x, y, w, h) {
    const probe = makeCanvas(16, 20);
    const pctx = probe.getContext("2d");
    pctx.drawImage(canvas, x, y, w, h, 0, 0, 16, 20);
    const d = pctx.getImageData(0, 0, 16, 20).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    return sum / (d.length / 4);
  }

  function spaced(ctx, text, x, y, spacing, align = "left") {
    const chars = [...text];
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = align === "right" ? x - total : align === "center" ? x - total / 2 : x;
    ctx.textAlign = "left";
    chars.forEach((c, i) => {
      ctx.fillText(c, cx, y);
      cx += widths[i] + spacing;
    });
    return total;
  }

  function drawCard(canvas, entry, scene) {
    const ctx = canvas.getContext("2d");
    const photo = { x: 48, y: 48, w: PHOTO_W, h: PHOTO_H };

    const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    bg.addColorStop(0, "#FBF9FD");
    bg.addColorStop(1, "#EFEAF5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.drawImage(scene, photo.x, photo.y);

    // 写真の上の小さなラベル
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "alphabetic";
    ctx.font = `600 17px "Plus Jakarta Sans", sans-serif`;
    spaced(ctx, `${LIGHTS[entry.light].en} · ${SUBJECTS[entry.subject].en}`.toUpperCase(), photo.x + 34, photo.y + 52, 4);
    ctx.font = `italic 500 30px "Cormorant Garamond", serif`;
    spaced(ctx, SEASONS[entry.season].en, photo.x + photo.w - 34, photo.y + 56, 1.5, "right");
    ctx.restore();

    // 縦書きの俳句（すりガラス風のパネルの上）
    const lines = entry.lines;
    const maxChars = Math.max(...lines.map((l) => [...l].length), 1);
    const size = Math.max(32, Math.min(54, (photo.h - 330) / (maxChars * 1.2)));
    const gap = size * 1.75;
    const panelW = gap * lines.length + size * 0.6;
    const panelH = maxChars * size * 1.2 + size * 1.6;
    const px = photo.x + photo.w - panelW - 44;
    const py = photo.y + 110;

    const bright = averageLuminance(scene, px - photo.x, py - photo.y, panelW, panelH) > 0.58;
    // 上のdrawImageはぼかしを写真の位置に重ねるための調整
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, panelW, panelH);
    ctx.clip();
    ctx.drawImage(blurCanvas(scene, 10), photo.x, photo.y);
    ctx.fillStyle = bright ? "rgba(255,255,255,0.34)" : "rgba(255,255,255,0.12)";
    ctx.fillRect(px, py, panelW, panelH);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px + 0.5, py + 0.5, panelW - 1, panelH - 1);

    ctx.save();
    ctx.shadowColor = bright ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 6;
    drawVertical(ctx, lines, px + panelW - size * 0.3 - gap / 2, py + size * 0.8, size, gap, bright ? "#18181B" : "#FFFFFF");
    ctx.restore();

    // 下のキャプション
    const baseY = photo.y + photo.h;
    ctx.fillStyle = "#18181B";
    ctx.textBaseline = "alphabetic";

    const stampX = 48;
    const stampY = baseY + 36;
    const rank = RANKS[entry.rank] || rankOf(entry.total);
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 2;
    ctx.strokeRect(stampX, stampY, 640, 100);
    ctx.fillStyle = "#18181B";
    ctx.font = `700 19px "Plus Jakarta Sans", sans-serif`;
    let tx = stampX + 22;
    tx += spaced(ctx, "HAIKU ATELIER — RANK: ", tx, stampY + 40, 2.6) + 2.6 + 4;
    ctx.fillStyle = entry.rank === "master" ? "#D97706" : "#18181B";
    ctx.font = `700 21px "Noto Sans JP", sans-serif`;
    tx += spaced(ctx, rank.ja, tx, stampY + 40, 1.5) + 12;
    ctx.fillStyle = "#18181B";
    ctx.font = `700 19px "Plus Jakarta Sans", sans-serif`;
    spaced(ctx, `(${entry.total} PTS)`, tx, stampY + 40, 2.2);
    ctx.fillRect(stampX + 22, stampY + 54, 596, 1);
    ctx.font = `italic 500 28px "Cormorant Garamond", serif`;
    const pen = entry.pen || "Anonymous Poet";
    let penText = pen;
    while (ctx.measureText(`${penText} / ${SEASONS[entry.season].en}`).width > 560 && penText.length > 3) penText = penText.slice(0, -2);
    ctx.fillText(`${penText === pen ? pen : `${penText}…`} / ${SEASONS[entry.season].en}`, stampX + 22, stampY + 84);

    // バーコード風の細い線
    const rng = mulberry32(entry.seed ^ 0x9e3779b1);
    let bx = 760;
    while (bx < 1030) {
      const w = 1 + Math.floor(rng() * 4);
      ctx.fillRect(bx, stampY + 6, w, 64);
      bx += w + 1 + Math.floor(rng() * 4);
    }
    ctx.font = `600 13px "Plus Jakarta Sans", sans-serif`;
    spaced(ctx, formatDate(entry.createdAt).toUpperCase(), 760, stampY + 96, 3);
  }

  function formatDate(time) {
    const d = new Date(time);
    return `${d.getDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getFullYear()}`;
  }

  // =====================================================================
  // レーダーチャート（Canvas）
  // =====================================================================

  function drawRadar(canvas, scores) {
    const ctx = canvas.getContext("2d");
    const S = canvas.width;
    ctx.clearRect(0, 0, S, S);
    const cx = S / 2;
    const cy = S / 2 + 6;
    const R = S * 0.31;
    const min = 0;
    const max = 20;
    const point = (i, value, extra = 0) => {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      const r = ((value - min) / (max - min)) * R + extra;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };

    // 目盛り
    [5, 10, 15, 20].forEach((level, li) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const [x, y] = point(i, level);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = li === 3 ? "rgba(24,24,27,0.3)" : "rgba(24,24,27,0.12)";
      ctx.lineWidth = li === 3 ? 1.6 : 1;
      ctx.stroke();
    });
    ctx.strokeStyle = "rgba(24,24,27,0.12)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const [x, y] = point(i, max);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    // データ
    const grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, "#E11D48");
    grad.addColorStop(1, "#7C3AED");
    ctx.beginPath();
    AXES.forEach((axis, i) => {
      const [x, y] = point(i, scores[axis.key]);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
    const fill = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    fill.addColorStop(0, "rgba(225,29,72,0.26)");
    fill.addColorStop(1, "rgba(124,58,237,0.26)");
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();

    AXES.forEach((axis, i) => {
      const [x, y] = point(i, scores[axis.key]);
      disc(ctx, x, y, 7);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // ラベル
    AXES.forEach((axis, i) => {
      const [x, y] = point(i, max, 58);
      ctx.textAlign = i === 0 ? "center" : x < cx ? "right" : "left";
      if (i === 0) ctx.textAlign = "center";
      const lx = i === 0 ? x : x < cx ? x + 26 : x - 26;
      ctx.fillStyle = "#18181B";
      ctx.font = `italic 500 38px "Cormorant Garamond", serif`;
      ctx.fillText(axis.en, lx, y - (i === 0 ? 16 : 4));
      ctx.fillStyle = "#71717A";
      ctx.font = `400 22px "Noto Sans JP", sans-serif`;
      ctx.fillText(`${axis.ja}  ${scores[axis.key]}`, lx, y + (i === 0 ? 14 : 24));
    });
  }

  // =====================================================================
  // 保存（ルックブック）
  // =====================================================================

  function loadEntries() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(list) ? list.filter((x) => x && x.id && x.scores && Array.isArray(x.lines)) : [];
    } catch (error) {
      return [];
    }
  }

  function saveEntries(list) {
    let items = list.slice(0, MAX_ENTRIES);
    // 容量がいっぱいのときは、古い作品から順に手放して保存する
    while (items.length) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        return true;
      } catch (error) {
        items = items.slice(0, -1);
      }
    }
    return false;
  }

  // =====================================================================
  // 画面
  // =====================================================================

  const selection = { season: "spring", light: "mist", subject: "botanical" };
  let current = null;
  let busy = false;

  document.querySelectorAll("fieldset[data-group]").forEach((group) => {
    const key = group.dataset.group;
    group.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        selection[key] = chip.dataset.value;
        group.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      });
    });
  });

  function updateCounter() {
    const raw = haikuInput.value;
    if (!raw.trim()) {
      $("counter").textContent = "";
      return;
    }
    const lines = splitHaiku(raw);
    const counts = lines.map(moraCount);
    const ok = lines.length === 3 && counts[0] === 5 && counts[1] === 7 && counts[2] === 5;
    $("counter").innerHTML = `拍数の目安　<b>${counts.join(" · ")}</b>　${ok ? "— 五七五です" : "— 五七五から少しずれていても、味わいです"}`;
  }

  haikuInput.addEventListener("input", () => {
    updateCounter();
    message.textContent = "";
  });

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 20)));

  async function loadFonts(text) {
    if (!document.fonts) return;
    const loads = Promise.all([
      document.fonts.load('500 40px "Shippori Mincho"', text),
      document.fonts.load('italic 500 40px "Cormorant Garamond"', "HAIKU ATELIER Anonymous Poet0123456789.Spring"),
      document.fonts.load('600 20px "Plus Jakarta Sans"', "HAIKU ATELIER — NO.05 POETIC SCORE"),
      document.fonts.load('400 20px "Noto Sans JP"', "情景の鮮やかさ情緒・余韻言葉の響き季節感の深さ独創性・視点"),
    ]).catch(() => {});
    await Promise.race([loads, new Promise((resolve) => setTimeout(resolve, 3500))]);
  }

  function makeThumb(canvas) {
    const thumb = makeCanvas(240, 300);
    thumb.getContext("2d").drawImage(canvas, 0, 0, 240, 300);
    return thumb.toDataURL("image/jpeg", 0.72);
  }

  async function show(entry, options = {}) {
    current = entry;
    $("result").hidden = false;
    await loadFonts(entry.lines.join("") + (entry.pen || ""));
    const scene = renderScene(entry);
    drawCard(cardCanvas, entry, scene);
    cardCanvas.setAttribute("aria-label",
      `${entry.pen || "Anonymous Poet"}の俳句「${entry.lines.join(" ")}」のアートカード。${SEASONS[entry.season].ja}、${LIGHTS[entry.light].ja}、${SUBJECTS[entry.subject].ja}。`);

    drawRadar(radarCanvas, entry.scores);
    radarCanvas.setAttribute("aria-label", AXES.map((a) => `${a.en} ${entry.scores[a.key]}点`).join("、"));
    showRank(entry);
    $("axis-list").replaceChildren(...AXES.map((axis) => {
      const li = document.createElement("li");
      li.className = "axis";
      const name = document.createElement("span");
      name.className = "axis-name";
      name.textContent = axis.en;
      const small = document.createElement("small");
      small.textContent = axis.ja;
      name.append(small);
      const score = document.createElement("span");
      score.className = "axis-score";
      const star = document.createElement("i");
      star.textContent = "◆";
      score.append(star, `${entry.scores[axis.key]} / 20`);
      li.append(name, score);
      return li;
    }));
    $("critique-head").textContent = entry.critique.head;
    $("critique-body").textContent = entry.critique.body + (entry.critique.weak || "");
    $("critique-advice").textContent = entry.critique.advice;

    if (options.save) {
      entry.thumb = makeThumb(cardCanvas);
      saveEntries([entry, ...loadEntries()]);
      renderArchive();
    }
    if (options.scroll) $("result").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- 効果音（Web Audio で合成） ----------

  let soundOn = true;
  try { soundOn = localStorage.getItem(SOUND_KEY) !== "off"; } catch (error) { /* 保存できなくても続行 */ }
  let audio = null;

  function syncSoundButton() {
    const toggle = $("sound-toggle");
    toggle.setAttribute("aria-pressed", String(soundOn));
    toggle.querySelector("b").textContent = soundOn ? "ON" : "OFF";
  }
  syncSoundButton();
  $("sound-toggle").addEventListener("click", () => {
    soundOn = !soundOn;
    try { localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off"); } catch (error) { /* 無視 */ }
    syncSoundButton();
  });

  function getAudio() {
    if (!soundOn) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audio) audio = new Ctx();
      if (audio.state !== "running") audio.resume().catch(() => {});
      return audio;
    } catch (error) {
      return null;
    }
  }

  // iPhone対策：マナーモードでも鳴らすため、無音のメディア再生で音声セッションを「再生」扱いにする
  let silentMedia = null;
  function startSilentMedia() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch (error) { /* 非対応なら無視 */ }
    try {
      if (!silentMedia) {
        const rate = 8000;
        const samples = 800;
        const bytes = new Uint8Array(44 + samples * 2);
        const view = new DataView(bytes.buffer);
        const text = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
        text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true); text(8, "WAVEfmt ");
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true);
        view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, samples * 2, true);
        silentMedia = new Audio(URL.createObjectURL(new Blob([bytes], { type: "audio/wav" })));
        silentMedia.loop = true;
        silentMedia.setAttribute("playsinline", "");
      }
      if (silentMedia.paused) silentMedia.play().catch(() => {});
    } catch (error) { /* 無視 */ }
  }

  function unlockAudio() {
    const a = getAudio();
    if (!a) return;
    startSilentMedia();
    try {
      const src = a.createBufferSource();
      src.buffer = a.createBuffer(1, 1, 22050);
      src.connect(a.destination);
      src.start(0);
    } catch (error) { /* 無視 */ }
  }
  ["touchend", "click", "keydown"].forEach((name) => document.addEventListener(name, unlockAudio, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && audio && audio.state !== "running") audio.resume().catch(() => {});
  });

  function noiseBuffer(ac, seconds) {
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // タララララ…：間隔が詰まり、音が大きくなるスネアロール
  function playRoll(ac, duration) {
    const t0 = ac.currentTime + 0.03;
    const noise = noiseBuffer(ac, 0.12);
    let t = 0;
    let i = 0;
    while (t < duration) {
      const k = t / duration;
      const src = ac.createBufferSource();
      src.buffer = noise;
      const band = ac.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 1700 + (i % 2) * 500;
      band.Q.value = 0.8;
      const gain = ac.createGain();
      const peak = 0.05 + 0.2 * k;
      gain.gain.setValueAtTime(0.0001, t0 + t);
      gain.gain.linearRampToValueAtTime(peak, t0 + t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + t + 0.06);
      src.connect(band).connect(gain).connect(ac.destination);
      src.start(t0 + t);
      src.stop(t0 + t + 0.08);
      t += 0.095 - 0.062 * k;
      i++;
    }
    const tom = ac.createOscillator();
    const tg = ac.createGain();
    tom.frequency.setValueAtTime(140, t0);
    tom.frequency.exponentialRampToValueAtTime(70, t0 + 0.25);
    tg.gain.setValueAtTime(0.35, t0);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    tom.connect(tg).connect(ac.destination);
    tom.start(t0);
    tom.stop(t0 + 0.32);
  }

  // ジャーン！：シンバルとチャイム（ランクで音色を変える）
  function playFinale(ac, rankKey) {
    const t0 = ac.currentTime + 0.02;
    const crash = ac.createBufferSource();
    crash.buffer = noiseBuffer(ac, 2.2);
    const high = ac.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = rankKey === "polish" ? 3000 : 5200;
    const cg = ac.createGain();
    cg.gain.setValueAtTime(rankKey === "polish" ? 0.18 : 0.34, t0);
    cg.gain.exponentialRampToValueAtTime(0.0001, t0 + (rankKey === "master" ? 2.1 : 1.4));
    crash.connect(high).connect(cg).connect(ac.destination);
    crash.start(t0);

    const notes = {
      master: [523.25, 659.25, 783.99, 1046.5, 1318.5],
      talent: [523.25, 659.25, 783.99, 1046.5],
      ordinary: [392, 523.25, 659.25],
      polish: [196, 146.83],
    }[rankKey];
    notes.forEach((freq, n) => {
      const start = t0 + n * (rankKey === "polish" ? 0.12 : 0.07);
      const osc = ac.createOscillator();
      osc.type = rankKey === "polish" ? "triangle" : "sine";
      osc.frequency.value = freq;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(rankKey === "polish" ? 0.22 : 0.16, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);
      osc.connect(g).connect(ac.destination);
      osc.start(start);
      osc.stop(start + 1.6);
    });
  }

  function showRank(entry, animate = false) {
    const rank = RANKS[entry.rank] || rankOf(entry.total);
    const badge = $("rank-badge");
    badge.className = `rank-badge rank-${rank.key}`;
    badge.setAttribute("aria-label", `認定ランク ${rank.ja}、${entry.total}点`);
    $("rank-en").textContent = rank.en;
    $("rank-ja").textContent = rank.ja;
    $("rank-pts").textContent = String(entry.total);
    if (animate) {
      void badge.offsetWidth;
      badge.classList.add("stamp");
    }
  }

  // ---------- 査定演出 ----------

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const JUDGE_MS = 1800;

  async function judgeSequence(entry, ac) {
    const count = $("judge-count");
    if (ac) playRoll(ac, JUDGE_MS / 1000);
    const start = performance.now();
    await new Promise((resolve) => {
      const timer = setInterval(() => {
        const elapsed = performance.now() - start;
        if (elapsed >= JUDGE_MS) {
          clearInterval(timer);
          resolve();
          return;
        }
        const settle = elapsed > JUDGE_MS - 350;
        count.textContent = String(settle ? entry.total : 10 + Math.floor(Math.random() * 90)).padStart(2, "0");
      }, 45);
    });
    count.textContent = String(entry.total).padStart(2, "0");
    if (ac) playFinale(ac, entry.rank);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    const raw = haikuInput.value.trim();
    if (!raw) {
      message.textContent = "俳句を入力してください。";
      haikuInput.focus();
      return;
    }
    busy = true;
    const ac = getAudio();
    startSilentMedia();
    const button = $("create-button");
    const judge = $("judge");
    button.disabled = true;
    judge.classList.remove("is-leaving");
    judge.hidden = false;
    $("judge-count").textContent = "00";
    await nextFrame();

    try {
      const lines = splitHaiku(raw);
      const spec = { ...selection };
      const evaluation = evaluate(lines, spec);
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        seed: (hashString(raw + spec.season + spec.light + spec.subject) ^ Math.floor(Math.random() * 4294967296)) >>> 0,
        lines,
        pen: penInput.value.trim(),
        ...spec,
        scores: evaluation.scores,
        total: evaluation.total,
        rank: rankOf(evaluation.total).key,
        critique: critique(evaluation, spec),
      };
      // 結果は演出の裏で先に仕上げておく
      await show(entry, { save: true });
      await judgeSequence(entry, ac);
      $("result").scrollIntoView({ block: "start" });
      showRank(entry, true);
      judge.classList.add("is-leaving");
      await wait(380);
    } catch (error) {
      message.textContent = "うまく描けませんでした。もう一度お試しください。";
      console.error(error);
    } finally {
      judge.hidden = true;
      busy = false;
      button.disabled = false;
    }
  });

  $("save-button").addEventListener("click", () => {
    if (!current) return;
    const d = new Date(current.createdAt);
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const link = document.createElement("a");
    link.href = cardCanvas.toDataURL("image/png");
    link.download = `haiku-atelier-${stamp}.png`;
    document.body.append(link);
    link.click();
    link.remove();
  });

  function renderArchive() {
    const entries = loadEntries();
    $("archive-empty").hidden = entries.length > 0;
    $("archive").replaceChildren(...entries.map((entry) => {
      const item = document.createElement("article");
      item.className = "look";

      const open = document.createElement("button");
      open.type = "button";
      open.className = "look-open";
      open.setAttribute("aria-label", `「${entry.lines.join(" ")}」を開く`);
      const img = document.createElement("img");
      img.src = entry.thumb || "";
      img.alt = "";
      img.loading = "lazy";
      const meta = document.createElement("span");
      meta.className = "look-meta";
      meta.textContent = entry.pen || "Anonymous Poet";
      const sub = document.createElement("span");
      sub.className = "look-sub";
      sub.textContent = `${(RANKS[entry.rank] || rankOf(entry.total)).short} · ${entry.total} PTS`;
      open.append(img, meta, sub);
      open.addEventListener("click", () => {
        if (busy) return;
        busy = true;
        show(entry, { scroll: true }).finally(() => { busy = false; });
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "look-delete";
      remove.textContent = "削除";
      remove.setAttribute("aria-label", `${entry.pen || "Anonymous Poet"}の作品を削除`);
      remove.addEventListener("click", () => {
        if (!window.confirm("この作品をルックブックから削除しますか？")) return;
        saveEntries(loadEntries().filter((x) => x.id !== entry.id));
        renderArchive();
      });

      item.append(open, remove);
      return item;
    }));
  }

  renderArchive();
})();
