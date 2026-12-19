/* =========================================================
   Day 11 : ストーリー4コマ制作スタジオ
   オカメインコの案内役1羽で、広告感なく物語として伝える4コマ
   ========================================================= */
(() => {
  'use strict';

  // ---------- 定数 ----------
  const STORAGE_KEY = 'okame4koma.v1';
  const CHAR_KEY = 'okame4koma.char.v1';
  const ITEM_KEY = (i) => `okame4koma.item.v1.${i}`;
  const SHEET_SRC = 'assets/cockatiel_sheet.png';
  const FONT = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Meiryo", sans-serif';
  const INK = '#4A3728';

  const EXPRS = [
    { id: 'normal', label: 'ふつう' },
    { id: 'happy', label: 'うれしい' },
    { id: 'idea', label: 'ひらめき' },
    { id: 'surprise', label: 'びっくり' },
    { id: 'worry', label: 'なやむ' },
    { id: 'relax', label: 'のんびり' },
  ];
  // assets/cockatiel_sheet.png（1260×920、3列×2行）の各表情の範囲
  const DEFAULT_BOXES = [
    [61, 8, 297, 444], [445, 8, 369, 444], [895, 9, 310, 443],
    [40, 468, 340, 444], [468, 468, 323, 444], [886, 468, 327, 444],
  ];
  const POSITIONS = [
    { id: 'left', label: '左寄り' }, { id: 'center', label: '中央' }, { id: 'right', label: '右寄り' },
  ];
  const SIZES = [
    { id: 'long', label: '引き' }, { id: 'bust', label: 'バストアップ' }, { id: 'up', label: 'ドアップ' },
  ];
  const BGS = [
    { id: 'white', label: '白', cls: 'sw-white' },
    { id: 'cream', label: 'やわらかいクリーム', cls: 'sw-cream' },
    { id: 'blue', label: '淡いブルー（朝・静か）', cls: 'sw-blue' },
    { id: 'dusk', label: '夕暮れ（回想）', cls: 'sw-dusk' },
    { id: 'focus', label: '集中線', cls: 'sw-focus' },
    { id: 'gloom', label: '縦線（しょんぼり）', cls: 'sw-gloom' },
    { id: 'mint', label: 'やわらかいミント（爽やか）', cls: 'sw-mint' },
    { id: 'pink', label: '淡いピンク（ごほうび）', cls: 'sw-pink' },
    { id: 'dots', label: 'ドット柄（ポップ）', cls: 'sw-dots' },
    { id: 'stripe', label: '斜めストライプ（リズム）', cls: 'sw-stripe' },
  ];
  const BUBBLES = [
    { id: 'round', label: '丸' }, { id: 'cloud', label: 'もくもく' },
    { id: 'spiky', label: 'ギザギザ' }, { id: 'square', label: '四角' },
  ];
  const ITEM_POS = [
    { id: 'tl', label: '左上' }, { id: 'tr', label: '右上' }, { id: 'center', label: '中央（主役）' },
    { id: 'bl', label: '左下' }, { id: 'br', label: '右下' },
  ];
  const ITEM_STYLES = [
    { id: 'plain', label: 'そのまま' }, { id: 'sticker', label: '白フチステッカー' }, { id: 'card', label: '角丸カード' },
  ];
  const STAGES = [
    { kanji: '起', name: '日常のひとコマ', hint: 'ふとした瞬間や、季節の気づきから静かに始める' },
    { kanji: '承', name: 'あるある・寄り道', hint: 'ささやかな悩みや、つい共感してしまう行動' },
    { kanji: '転', name: 'ちいさな発見', hint: '商品・サービスとのさりげない出会い（売り込みすぎない）' },
    { kanji: '結', name: '余韻・オチ', hint: 'ちょっと嬉しくなった変化や、クスッとするオチ' },
  ];
  const STAMPS = ['ふぅ…', 'ハッ！', 'ぽかぽか', 'あ…', 'ほっこり', 'きらーん', 'ドキッ', 'じーん',
    'キラキラ', 'もぐもぐ', 'なるほど！', 'すっきり', 'じわ〜', 'わぁ！'];

  const defaultItem = () => ({ on: true, pos: 'br', size: 45, style: 'sticker' });
  const p = (expr, pos, size, bg, narration, dialogue, stamp, bubble = 'round') =>
    ({ expr, pos, size, bg, narration, dialogue, stamp, bubble, item: defaultItem() });

  function normalizePanel(pn) {
    const d = p('normal', 'center', 'bust', 'white', '', '', '');
    const out = Object.assign(d, pn || {});
    out.item = Object.assign(defaultItem(), (pn && pn.item) || {});
    if (!BUBBLES.some((b) => b.id === out.bubble)) out.bubble = 'round';
    if (!BGS.some((b) => b.id === out.bg)) out.bg = 'white';
    return out;
  }

  const TEMPLATES = [
    {
      name: '忙しい朝の小さな発見', tag: '時短・食品系イメージ',
      title: '忙しい朝の小さな発見',
      credit: { provider: '提供：ことりフーズ株式会社', memo: '作中のスープ：お湯をそそぐだけの「朝ポタ」', sns: '@kotori_foods' },
      panels: [
        p('relax', 'center', 'long', 'blue', '月曜日の朝。カーテンのすきまから光', 'ふぁ…あと5分だけ…', 'ふぅ…'),
        p('worry', 'left', 'bust', 'gloom', '気づけば、出発の20分前', '朝ごはん…今日もぬきかなぁ', 'あ…'),
        p('idea', 'right', 'bust', 'focus', '棚のおくに、もらったスープ', 'お湯をそそぐだけ…？', 'ハッ！'),
        p('happy', 'center', 'bust', 'cream', '3分後', 'あったかいって、それだけでちょっと元気', 'ぽかぽか'),
      ],
    },
    {
      name: 'なんとなくモヤモヤする日', tag: '雑貨・癒やし系イメージ',
      title: 'なんとなくモヤモヤする日',
      credit: { provider: '制作：ことり舎', memo: '作中のキャンドル：ひのきの香り「しずく灯」', sns: '@kotorisha_zakka' },
      panels: [
        p('normal', 'center', 'long', 'blue', '雨の日曜日', 'なにもしてないのに、なんだかつかれた', 'ふぅ…'),
        p('worry', 'left', 'bust', 'gloom', 'スマホをながめて、気づけば1時間', '…目がしょぼしょぼする', ''),
        p('idea', 'right', 'bust', 'cream', '引き出しの奥に、前に買ったキャンドル', 'そういえば、これ使ってなかった', 'あ…'),
        p('relax', 'center', 'long', 'dusk', '灯りをひとつ、ともしてみる', 'モヤモヤ、ちょっとだけ溶けたかも', 'ほっこり'),
      ],
    },
    {
      name: '知っていたようで知らなかったこと', tag: 'サービス・解説系イメージ',
      title: '知っていたようで知らなかったこと',
      credit: { provider: '提供：ことりポイント', memo: '紹介したもの：カードをまとめられるポイントアプリ', sns: '@kotori_point' },
      panels: [
        p('normal', 'center', 'bust', 'white', '財布の中は、ポイントカードでいっぱい', 'いつか使うつもりなんだよね', ''),
        p('worry', 'left', 'bust', 'cream', 'でも、レジではいつも', '…あ、また出しそびれた', 'あ…'),
        p('surprise', 'center', 'up', 'focus', 'アプリにまとめられるらしい', 'えっ、カード持ち歩かなくてよかったの！？', 'ハッ！'),
        p('happy', 'right', 'long', 'cream', 'その夜', 'お財布すっきり！…次はレシートの整理かな', 'ほっこり'),
      ],
    },
    {
      name: 'ちょっとした失敗からのリカバリー', tag: '日常・便利グッズ系イメージ',
      title: 'ちょっとした失敗からのリカバリー',
      credit: { provider: '提供：ことり生活雑貨', memo: '作中のアイテム：ポーチに入るしみ抜きペン', sns: '@kotori_seikatsu' },
      panels: [
        p('happy', 'left', 'bust', 'cream', 'お気に入りのマグで、朝のコーヒー', '今日はいい日になりそう♪', 'ぽかぽか'),
        p('surprise', 'center', 'up', 'focus', '…と思った、次の瞬間', 'あっ、シャツにこぼした！', 'ドキッ'),
        p('idea', 'right', 'bust', 'blue', '出かける前、ポーチをごそごそ', 'そうだ、しみ抜きペン入れてたんだった', 'あ…'),
        p('normal', 'center', 'long', 'white', 'トントン、と1分', 'ピンチのあとのほうが、ちょっと得意げ', 'ほっこり'),
      ],
    },
    {
      name: '週末のごほうび・お取り寄せ', tag: 'お取り寄せ・スイーツ系イメージ',
      title: '金曜日のごほうび',
      credit: { provider: '提供：ことり洋菓子店', memo: '作中のケーキ：冷凍でお届けする「ひとくちチーズケーキ」', sns: '@kotori_sweets' },
      panels: [
        p('relax', 'center', 'long', 'dusk', '金曜日の夜。今週もよくがんばった', '…なにか、ごほうびほしいなぁ', 'ふぅ…', 'cloud'),
        p('worry', 'left', 'bust', 'gloom', 'コンビニに行くのも、ちょっとめんどう', 'でも甘いもの…食べたい…', '', 'cloud'),
        p('idea', 'right', 'bust', 'focus', '先週お取り寄せしたチーズケーキ', '冷凍庫に入れてたんだった！', 'ハッ！', 'spiky'),
        p('happy', 'center', 'bust', 'pink', '解凍して30分', '来週も、がんばれる気がする', 'もぐもぐ'),
      ],
    },
    {
      name: '季節の変わり目・ケア／美容', tag: 'ケア・美容系イメージ',
      title: '季節の変わり目のゆらぎ',
      credit: { provider: '提供：ことりコスメ', memo: '作中のクリーム：ゆずの香りの保湿クリーム「ゆずほわ」', sns: '@kotori_cosme' },
      panels: [
        p('normal', 'center', 'long', 'mint', '朝晩、すこし肌寒くなってきた', 'もう秋のにおいがする', ''),
        p('worry', 'left', 'bust', 'gloom', '鏡を見て', '…なんだか肌がカサカサ？', 'あ…', 'cloud'),
        p('idea', 'right', 'bust', 'cream', 'すすめられた、ゆずの保湿クリーム', '香りだけでも、気分が上がるかも', 'じわ〜'),
        p('happy', 'center', 'bust', 'pink', '1週間後', '季節の変わり目も、わりと好きになってきた', 'キラキラ'),
      ],
    },
    {
      name: '仕事がちょっとラクになる', tag: 'IT・SaaS系イメージ',
      title: '月末の集計がこわい',
      credit: { provider: '提供：ことりクラウド', memo: '紹介したもの：表をまとめて自動集計できるクラウドサービス', sns: '@kotori_cloud' },
      panels: [
        p('normal', 'center', 'bust', 'white', '月末。いつもの集計作業', '表が…3つもある…', ''),
        p('worry', 'left', 'bust', 'gloom', 'コピーして、貼って、また確認', 'どこかで数字がずれてる気がする', 'ふぅ…', 'cloud'),
        p('surprise', 'center', 'up', 'focus', '同僚が見せてくれた、自動集計の画面', 'えっ、ボタンひとつで！？', 'わぁ！', 'spiky'),
        p('relax', 'right', 'long', 'stripe', '定時の5分前', '今日は、あたたかいお茶でも飲んで帰ろう', 'すっきり'),
      ],
    },
    {
      name: '地元のお店・カフェ立ち寄り', tag: '地域・カフェ系イメージ',
      title: 'いつもの道の、知らないお店',
      credit: { provider: '制作：ことり商店街', memo: '作中のお店：駅前の小さなカフェ「とまりぎ」', sns: '@kotori_shotengai' },
      panels: [
        p('normal', 'center', 'long', 'blue', '休日のさんぽ道', 'この道、毎日通ってるのにな', ''),
        p('idea', 'left', 'bust', 'dots', 'ふと見ると、小さな看板', '…こんなところにカフェあったっけ？', 'あ…', 'cloud'),
        p('happy', 'right', 'bust', 'cream', '店主さんおすすめの焼きたてスコーン', 'わぁ、まだあったかい！', 'キラキラ'),
        p('relax', 'center', 'long', 'dusk', '帰り道', 'いつもの道が、ちょっとだけ特別になった', 'ほっこり'),
      ],
    },
  ];

  const clone = (o) => JSON.parse(JSON.stringify(o));

  function stateFromTemplate(t) {
    return {
      title: t.title,
      layout: 'vertical',
      creditOn: true,
      credit: clone(t.credit),
      panels: clone(t.panels),
    };
  }

  function emptyState() {
    return {
      title: '',
      layout: state ? state.layout : 'vertical',
      creditOn: false,
      credit: { provider: '', memo: '', sns: '' },
      panels: [0, 1, 2, 3].map(() => p('normal', 'center', 'bust', 'white', '', '', '')),
    };
  }

  // ---------- 状態 ----------
  let state = null;
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && Array.isArray(s.panels) && s.panels.length === 4) {
          s.panels = s.panels.map(normalizePanel);
          return s;
        }
      }
    } catch (e) { /* noop */ }
    return stateFromTemplate(TEMPLATES[0]);
  }
  state = loadState();

  // ---------- DOM ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const canvas = $('#comicCanvas');
  const workspace = $('.workspace');
  const toastEl = $('#toast');
  const saveStateEl = $('#saveState');

  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2600);
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // =========================================================
  //  キャラクター（スプライト）
  // =========================================================
  // sprite: { img, sx, sy, sw, sh, url, iw, ih }
  let sprites = [];
  let charLabel = '標準：オカメインコ';

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function loadDefaultCharacter() {
    try {
      const img = await loadImage(SHEET_SRC);
      sprites = DEFAULT_BOXES.map(([sx, sy, sw, sh]) => ({
        img, sx, sy, sw, sh, url: SHEET_SRC, iw: img.naturalWidth, ih: img.naturalHeight,
      }));
      charLabel = '標準：オカメインコ';
    } catch (e) {
      await loadFallbackCharacter();
      toast('表情シート画像が見つからないため、簡易イラストで表示しています');
    }
  }

  async function loadFallbackCharacter() {
    const list = [];
    for (const ex of EXPRS) {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fallbackSvg(ex.id));
      const img = await loadImage(url);
      list.push({ img, sx: 0, sy: 0, sw: 400, sh: 440, url, iw: 400, ih: 440 });
    }
    sprites = list;
    charLabel = '簡易イラスト（画像差し替え可）';
  }

  // 画像が無い場合のSVGオカメインコ
  function fallbackSvg(expr) {
    const o = '#6B4A3A';
    let eyes = '', mouth = '', extra = '', wings = '';
    const dot = (x) => `<circle cx="${x}" cy="200" r="11" fill="${o}"/><circle cx="${x + 4}" cy="196" r="3.5" fill="#fff"/>`;
    switch (expr) {
      case 'happy':
        eyes = `<path d="M138 204 q14 -18 28 0 M234 204 q14 -18 28 0" stroke="${o}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
        mouth = `<path d="M188 236 q12 14 24 0" fill="#F08F86" stroke="${o}" stroke-width="4"/>`;
        extra = `<path d="M70 120 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z M330 110 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5z" fill="#F7C948"/>`;
        wings = `<path d="M110 300 q-50 -40 -70 -10 q30 30 70 40z M290 300 q50 -40 70 -10 q-30 30 -70 40z" fill="#FFF6D2" stroke="${o}" stroke-width="6"/>`;
        break;
      case 'idea':
        eyes = dot(152) + dot(248);
        mouth = `<path d="M190 238 q10 10 20 0" fill="none" stroke="${o}" stroke-width="5" stroke-linecap="round"/>`;
        extra = `<g transform="translate(300 40)"><circle cx="30" cy="30" r="24" fill="#FFF3A6" stroke="${o}" stroke-width="5"/><rect x="20" y="52" width="20" height="14" rx="3" fill="#C9CED6" stroke="${o}" stroke-width="4"/><path d="M30 -8v-10 M-6 8l-8-6 M66 8l8-6" stroke="#F2C230" stroke-width="5" stroke-linecap="round"/></g>`;
        break;
      case 'surprise':
        eyes = `<circle cx="152" cy="200" r="15" fill="#fff" stroke="${o}" stroke-width="6"/><circle cx="248" cy="200" r="15" fill="#fff" stroke="${o}" stroke-width="6"/>`;
        mouth = `<ellipse cx="200" cy="244" rx="12" ry="15" fill="#F08F86" stroke="${o}" stroke-width="4"/>`;
        extra = `<path d="M60 160 l-24 -8 M58 190 l-26 4 M340 160 l24 -8 M342 190 l26 4" stroke="#7BB6D9" stroke-width="6" stroke-linecap="round"/>`;
        break;
      case 'worry':
        eyes = dot(152) + dot(248) + `<path d="M132 168 l34 10 M268 168 l-34 10" stroke="${o}" stroke-width="6" stroke-linecap="round"/>`;
        mouth = `<path d="M186 244 q7 -8 14 0 q7 8 14 0" fill="none" stroke="${o}" stroke-width="5" stroke-linecap="round"/>`;
        extra = `<text x="300" y="110" font-size="70" font-weight="900" fill="#8CC7D2" font-family="sans-serif">?</text>`;
        break;
      case 'relax':
        eyes = `<path d="M138 200 q14 12 28 0 M234 200 q14 12 28 0" stroke="${o}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
        mouth = `<path d="M192 238 q8 6 16 0" fill="none" stroke="${o}" stroke-width="5" stroke-linecap="round"/>`;
        extra = `<path d="M320 120 c0 -14 22 -14 22 0 c0 -14 22 -14 22 0 c0 16 -22 26 -22 30 c0 -4 -22 -14 -22 -30z" fill="#F6A6B5"/>`;
        break;
      default:
        eyes = dot(152) + dot(248);
        mouth = `<path d="M190 238 q10 10 20 0" fill="none" stroke="${o}" stroke-width="5" stroke-linecap="round"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440" viewBox="0 0 400 440">
      ${extra}
      <path d="M195 70 q-10 -60 30 -60 q-30 30 -10 60z" fill="#F7DC6F" stroke="${o}" stroke-width="6" stroke-linejoin="round"/>
      ${wings}
      <path d="M100 330 q-40 40 -60 40 q60 10 90 -10z M300 330 q40 40 60 40 q-60 10 -90 -10z" fill="#FFF3C4" stroke="${o}" stroke-width="6" stroke-linejoin="round"/>
      <ellipse cx="200" cy="320" rx="108" ry="92" fill="#FFF3C4" stroke="${o}" stroke-width="6"/>
      <path d="M160 408 l-8 18 M176 408 l0 20 M232 408 l8 18 M224 408 l0 20" stroke="#F2A7A0" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="200" cy="200" rx="112" ry="104" fill="#F9E27D" stroke="${o}" stroke-width="6"/>
      <circle cx="128" cy="232" r="22" fill="#F6A89A" opacity=".8"/><circle cx="272" cy="232" r="22" fill="#F6A89A" opacity=".8"/>
      ${eyes}
      <path d="M182 214 q18 -12 36 0 q-2 18 -18 22 q-16 -4 -18 -22z" fill="#F4B9A6" stroke="${o}" stroke-width="5" stroke-linejoin="round"/>
      ${mouth}
    </svg>`;
  }

  // ----- アップロード画像の処理 -----
  function imageToCanvas(img, maxSide) {
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  // 枠の外周から連続する白っぽい部分を透過
  function removeWhiteBackground(c) {
    const ctx = c.getContext('2d');
    const { width: w, height: h } = c;
    const im = ctx.getImageData(0, 0, w, h);
    const d = im.data;
    const isBg = (i) => {
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 20) return true;
      return r > 232 && g > 232 && b > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 22;
    };
    const seen = new Uint8Array(w * h);
    const stack = [];
    const push = (x, y) => {
      const k = y * w + x;
      if (seen[k]) return;
      seen[k] = 1;
      if (isBg(k * 4)) stack.push(k);
    };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (stack.length) {
      const k = stack.pop();
      d[k * 4 + 3] = 0;
      const x = k % w, y = (k - x) / w;
      if (x > 0) push(x - 1, y);
      if (x < w - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < h - 1) push(x, y + 1);
    }
    // 境界をなじませる
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const k = y * w + x, i = k * 4;
        if (d[i + 3] === 0) continue;
        if (d[i - 1] === 0 || d[i + 7] === 0 || d[i - w * 4 + 3] === 0 || d[i + w * 4 + 3] === 0) {
          const light = (d[i] + d[i + 1] + d[i + 2]) / 3;
          if (light > 215) d[i + 3] = 110;
        }
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  function trimCanvas(c) {
    const ctx = c.getContext('2d');
    const { width: w, height: h } = c;
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 24) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return c;
    const pad = 4;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  function canvasSprite(c) {
    return { img: c, sx: 0, sy: 0, sw: c.width, sh: c.height, url: c.toDataURL('image/png'), iw: c.width, ih: c.height };
  }

  async function applyCustomCharacter(dataUrl, mode, removeWhite) {
    const img = await loadImage(dataUrl);
    const base = imageToCanvas(img, 1800);
    const cells = [];
    if (mode === 'sheet') {
      const cw = base.width / 3, ch = base.height / 2;
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 3; col++) {
          const c = document.createElement('canvas');
          c.width = Math.round(cw); c.height = Math.round(ch);
          c.getContext('2d').drawImage(base, col * cw, r * ch, cw, ch, 0, 0, c.width, c.height);
          cells.push(c);
        }
      }
    } else {
      cells.push(base);
    }
    const processed = cells.map((c) => {
      if (removeWhite) removeWhiteBackground(c);
      return canvasSprite(trimCanvas(c));
    });
    sprites = mode === 'sheet' ? processed : EXPRS.map(() => processed[0]);
    charLabel = mode === 'sheet' ? 'カスタム：6表情シート' : 'カスタム：単体画像';
  }

  function thumbHtml(sprite, size) {
    if (!sprite) return `<span class="thumb" style="width:${size}px;height:${size}px"></span>`;
    const k = size / Math.max(sprite.sw, sprite.sh);
    const ox = (size - sprite.sw * k) / 2 - sprite.sx * k;
    const oy = (size - sprite.sh * k) / 2 - sprite.sy * k;
    return `<span class="thumb" style="width:${size}px;height:${size}px;background-image:url('${sprite.url}');background-size:${sprite.iw * k}px ${sprite.ih * k}px;background-position:${ox}px ${oy}px"></span>`;
  }

  function refreshCharacterUI() {
    $('#charSource').textContent = charLabel;
    $('#charStrip').innerHTML = EXPRS.map((ex, i) =>
      `<figure>${thumbHtml(sprites[i], 64)}<figcaption>${ex.label}</figcaption></figure>`).join('');
    $$('.expr-chip').forEach((btn) => {
      const i = EXPRS.findIndex((e) => e.id === btn.dataset.expr);
      btn.querySelector('.thumb').outerHTML = thumbHtml(sprites[i], 40);
    });
  }

  // =========================================================
  //  商品・アイテム画像（コマごと）
  // =========================================================
  const itemImgs = [null, null, null, null];

  async function loadSavedItems() {
    for (let i = 0; i < 4; i++) {
      let src = null;
      try { src = localStorage.getItem(ITEM_KEY(i)); } catch (e) { /* noop */ }
      if (!src) continue;
      try { itemImgs[i] = await loadImage(src); } catch (e) { itemImgs[i] = null; }
    }
  }

  // 保存容量を抑えるため、長辺を縮めてから保存する
  async function prepareItemImage(file) {
    const raw = await readAsDataUrl(file);
    const img = await loadImage(raw);
    const isJpeg = file.type === 'image/jpeg';
    let side = 720, url = '';
    for (let tries = 0; tries < 4; tries++) {
      const c = imageToCanvas(img, side);
      url = isJpeg ? c.toDataURL('image/jpeg', 0.85) : c.toDataURL('image/png');
      if (url.length < 700000) break;
      if (!isJpeg && tries >= 1) { url = c.toDataURL('image/webp', 0.88); if (url.startsWith('data:image/webp') && url.length < 700000) break; }
      side = Math.round(side * 0.78);
    }
    return url;
  }

  async function setItemImage(i, file) {
    try {
      const url = await prepareItemImage(file);
      itemImgs[i] = await loadImage(url);
      state.panels[i].item.on = true;
      let saved = true;
      try { localStorage.setItem(ITEM_KEY(i), url); } catch (e) { saved = false; }
      toast(saved ? `${i + 1}コマ目に画像を差し込みました` : '差し込みました（保存容量が足りないため、再読み込み後は消えます）');
    } catch (e) {
      console.error(e);
      toast('画像を読み込めませんでした');
    }
  }

  function removeItemImage(i) {
    itemImgs[i] = null;
    try { localStorage.removeItem(ITEM_KEY(i)); } catch (e) { /* noop */ }
  }

  const getPath = (obj, path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
  function setPath(obj, path, val) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], obj);
    target[last] = val;
  }

  // =========================================================
  //  エディタUI
  // =========================================================
  function buildTemplates() {
    $('#templateGrid').innerHTML = TEMPLATES.map((t, i) =>
      `<button type="button" class="template-btn" data-template="${i}">
        <strong>${i + 1}. ${escapeHtml(t.name)}</strong><span>${escapeHtml(t.tag)}</span>
      </button>`).join('');
  }

  function buildPanelEditors() {
    $('#panelEditors').innerHTML = STAGES.map((st, i) => `
      <div class="card panel-card" data-panel="${i}">
        <div class="panel-head">
          <span class="panel-num">${i + 1}</span>
          <div>
            <h3><em>${st.kanji}</em>${st.name}</h3>
            <p>${st.hint}</p>
          </div>
        </div>
        <label class="label">状況・ナレーション <span class="opt">（任意・枠の上の小さなモノローグ）</span>
          <input type="text" class="field" data-field="narration" maxlength="40">
        </label>
        <label class="label">キャラのセリフ（吹き出し）
          <textarea class="field" data-field="dialogue" rows="2" maxlength="60" placeholder="Enterで改行すると、吹き出しの改行位置を指定できます"></textarea>
        </label>
        <label class="label">描き文字スタンプ <span class="opt">（任意）</span>
          <input type="text" class="field" data-field="stamp" maxlength="10" placeholder="自由入力もできます">
        </label>
        <div class="stamp-chips">
          <button type="button" class="chip none" data-stamp="">なし</button>
          ${STAMPS.map((s) => `<button type="button" class="chip" data-stamp="${s}">${s}</button>`).join('')}
        </div>
        <p class="subsection-title">表情</p>
        <div class="expr-chips">
          ${EXPRS.map((ex) => `<button type="button" class="expr-chip" data-expr="${ex.id}"><span class="thumb"></span>${ex.label}</button>`).join('')}
        </div>
        <div class="opt-grid">
          <div class="label">配置
            <div class="segmented small" data-group="pos">
              ${POSITIONS.map((o) => `<button type="button" data-val="${o.id}">${o.label}</button>`).join('')}
            </div>
          </div>
          <div class="label">サイズ
            <div class="segmented small" data-group="size">
              ${SIZES.map((o) => `<button type="button" data-val="${o.id}">${o.label}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="label">吹き出しの形
          <div class="segmented small full" data-group="bubble">
            ${BUBBLES.map((o) => `<button type="button" data-val="${o.id}">${o.label}</button>`).join('')}
          </div>
        </div>
        <p class="subsection-title">背景トーン</p>
        <div class="bg-swatches">
          ${BGS.map((b) => `<button type="button" class="bg-swatch" data-bg="${b.id}"><i class="${b.cls}"></i>${b.label}</button>`).join('')}
        </div>
        <p class="subsection-title">商品・アイテム画像 <span class="opt">（任意・PNG/JPG）</span></p>
        <div class="item-box is-empty">
          <div class="item-row">
            <span class="item-thumb" data-item-thumb>なし</span>
            <div class="item-actions">
              <label class="btn btn-ghost file-btn btn-sm">画像を選ぶ<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-item-upload></label>
              <label class="switch item-only"><input type="checkbox" data-item-on><span class="switch-track"></span><span class="switch-label">表示</span></label>
              <button type="button" class="btn btn-text item-only" data-item-delete>削除</button>
            </div>
          </div>
          <div class="item-controls item-only">
            <div class="label">配置
              <div class="segmented small full" data-group="item.pos">
                ${ITEM_POS.map((o) => `<button type="button" data-val="${o.id}">${o.label}</button>`).join('')}
              </div>
            </div>
            <label class="label">サイズ <span class="opt">小 ←→ 大</span>
              <input type="range" class="range" min="10" max="100" step="1" data-item-size>
            </label>
            <div class="label">縁取り・フレーム
              <div class="segmented small full" data-group="item.style">
                ${ITEM_STYLES.map((o) => `<button type="button" data-val="${o.id}">${o.label}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>`).join('');
  }

  function syncEditorFromState() {
    $('#titleInput').value = state.title || '';
    $('#creditOn').checked = !!state.creditOn;
    $('#creditProvider').value = state.credit.provider || '';
    $('#creditMemo').value = state.credit.memo || '';
    $('#creditSns').value = state.credit.sns || '';
    $('#creditFields').classList.toggle('is-off', !state.creditOn);
    $$('.panel-card').forEach((card) => syncPanelCard(card));
    syncLayoutButtons();
  }

  function syncPanelCard(card) {
    const pn = state.panels[+card.dataset.panel];
    $$('[data-field]', card).forEach((el) => {
      if (document.activeElement !== el) el.value = pn[el.dataset.field] || '';
    });
    $$('[data-stamp]', card).forEach((b) => b.classList.toggle('is-active', b.dataset.stamp === (pn.stamp || '')));
    $$('[data-expr]', card).forEach((b) => b.classList.toggle('is-active', b.dataset.expr === pn.expr));
    $$('[data-group]', card).forEach((seg) => {
      const v = getPath(pn, seg.dataset.group);
      $$('button', seg).forEach((b) => b.classList.toggle('is-active', b.dataset.val === v));
    });
    $$('[data-bg]', card).forEach((b) => b.classList.toggle('is-active', b.dataset.bg === pn.bg));
    const i = +card.dataset.panel;
    const img = itemImgs[i];
    $('.item-box', card).classList.toggle('is-empty', !img);
    $('.item-box', card).classList.toggle('is-hidden', !!img && !pn.item.on);
    const thumb = $('[data-item-thumb]', card);
    thumb.style.backgroundImage = img ? `url("${img.src}")` : '';
    thumb.textContent = img ? '' : 'なし';
    $('[data-item-on]', card).checked = !!pn.item.on;
    const range = $('[data-item-size]', card);
    if (document.activeElement !== range) range.value = pn.item.size;
  }

  function syncLayoutButtons() {
    $$('[data-layout]').forEach((b) => b.classList.toggle('is-active', b.dataset.layout === state.layout));
    workspace.dataset.layout = state.layout;
  }

  function hasContent() {
    return state.panels.some((pn) => (pn.dialogue || pn.narration || '').trim());
  }

  function bindEvents() {
    $('#titleInput').addEventListener('input', (e) => { state.title = e.target.value; changed(); });
    $('#creditOn').addEventListener('change', (e) => {
      state.creditOn = e.target.checked;
      $('#creditFields').classList.toggle('is-off', !state.creditOn);
      changed();
    });
    [['#creditProvider', 'provider'], ['#creditMemo', 'memo'], ['#creditSns', 'sns']].forEach(([sel, key]) => {
      $(sel).addEventListener('input', (e) => { state.credit[key] = e.target.value; changed(); });
    });

    $('#templateGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-template]');
      if (!btn) return;
      const t = TEMPLATES[+btn.dataset.template];
      if (hasContent() && !confirm(`「${t.name}」で4コマを上書きします。よろしいですか？`)) return;
      const layout = state.layout;
      const items = state.panels.map((pn) => pn.item);
      state = stateFromTemplate(t);
      state.layout = layout;
      state.panels.forEach((pn, i) => { pn.item = items[i]; });
      syncEditorFromState();
      changed();
      toast(`テンプレート「${t.name}」を入力しました`);
    });

    const panelsRoot = $('#panelEditors');
    panelsRoot.addEventListener('input', (e) => {
      if (e.target.matches('[data-item-size]')) {
        const card = e.target.closest('.panel-card');
        state.panels[+card.dataset.panel].item.size = +e.target.value;
        changed();
        return;
      }
      const el = e.target.closest('[data-field]');
      if (!el) return;
      const card = el.closest('.panel-card');
      state.panels[+card.dataset.panel][el.dataset.field] = el.value;
      if (el.dataset.field === 'stamp') syncPanelCard(card);
      changed();
    });
    panelsRoot.addEventListener('click', (e) => {
      const card = e.target.closest('.panel-card');
      if (!card) return;
      const pn = state.panels[+card.dataset.panel];
      const stampBtn = e.target.closest('[data-stamp]');
      const exprBtn = e.target.closest('[data-expr]');
      const segBtn = e.target.closest('[data-group] button');
      const bgBtn = e.target.closest('[data-bg]');
      if (stampBtn) pn.stamp = stampBtn.dataset.stamp;
      else if (exprBtn) pn.expr = exprBtn.dataset.expr;
      else if (segBtn) setPath(pn, segBtn.parentElement.dataset.group, segBtn.dataset.val);
      else if (bgBtn) pn.bg = bgBtn.dataset.bg;
      else if (e.target.closest('[data-item-delete]')) {
        removeItemImage(+card.dataset.panel);
        toast(`${+card.dataset.panel + 1}コマ目の画像を削除しました`);
      }
      else return;
      syncPanelCard(card);
      changed();
    });

    panelsRoot.addEventListener('change', async (e) => {
      const card = e.target.closest('.panel-card');
      if (!card) return;
      const i = +card.dataset.panel;
      if (e.target.matches('[data-item-upload]')) {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast('画像ファイルを選んでください'); return; }
        await setItemImage(i, file);
      } else if (e.target.matches('[data-item-on]')) {
        state.panels[i].item.on = e.target.checked;
      } else return;
      syncPanelCard(card);
      changed();
    });

    $$('[data-layout]').forEach((b) => b.addEventListener('click', () => {
      state.layout = b.dataset.layout;
      syncLayoutButtons();
      changed();
    }));

    $$('.mobile-tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
      $$('.mobile-tabs [data-tab]').forEach((x) => x.classList.toggle('is-active', x === b));
      workspace.dataset.view = b.dataset.tab;
      window.scrollTo({ top: 0 });
      requestRender();
    }));

    ['#exportBtn', '#exportBtn2'].forEach((s) => $(s).addEventListener('click', exportPng));
    ['#copyScriptBtn', '#copyScriptBtn2'].forEach((s) => $(s).addEventListener('click', copyScript));

    $('#clearAll').addEventListener('click', () => {
      if (!confirm('タイトル・4コマの台本・クレジットをすべて空にします。よろしいですか？')) return;
      const items = state.panels.map((pn) => pn.item);
      state = emptyState();
      state.panels.forEach((pn, i) => { pn.item = items[i]; });
      syncEditorFromState();
      changed();
      toast('台本をクリアしました');
    });

    // キャラ画像
    let upMode = 'sheet';
    $$('[data-upmode]').forEach((b) => b.addEventListener('click', () => {
      upMode = b.dataset.upmode;
      $$('[data-upmode]').forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    $('#charUpload').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('画像ファイルを選んでください'); return; }
      try {
        const rawUrl = await readAsDataUrl(file);
        const shrunk = imageToCanvas(await loadImage(rawUrl), 1800);
        const dataUrl = shrunk.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92);
        const removeWhite = $('#removeWhite').checked;
        await applyCustomCharacter(dataUrl, upMode, removeWhite);
        refreshCharacterUI();
        requestRender();
        try {
          localStorage.setItem(CHAR_KEY, JSON.stringify({ dataUrl, mode: upMode, removeWhite }));
          toast('キャラクター画像を差し替えました');
        } catch (err) {
          toast('差し替えました（画像が大きいため、再読み込み後は標準に戻ります）');
        }
      } catch (err) {
        console.error(err);
        toast('画像を読み込めませんでした');
      }
    });
    $('#charReset').addEventListener('click', async () => {
      localStorage.removeItem(CHAR_KEY);
      await loadDefaultCharacter();
      refreshCharacterUI();
      requestRender();
      toast('標準のオカメインコに戻しました');
    });

    // プレビューのサイズ追従
    if ('ResizeObserver' in window) new ResizeObserver(() => requestRender()).observe($('.canvas-wrap'));
    else window.addEventListener('resize', requestRender);
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  // ---------- 自動保存 ----------
  let saveTimer = 0;
  function changed() {
    requestRender();
    saveStateEl.textContent = '保存中…';
    saveStateEl.classList.add('is-saving');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        const d = new Date();
        saveStateEl.textContent = `下書き保存済み ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      } catch (e) {
        saveStateEl.textContent = '保存できませんでした';
      }
      saveStateEl.classList.remove('is-saving');
    }, 400);
  }

  // =========================================================
  //  漫画の描画（プレビュー・書き出し共通）
  // =========================================================
  function hasCredit() {
    const c = state.credit;
    return state.creditOn && !!((c.provider || '').trim() || (c.memo || '').trim() || (c.sns || '').trim());
  }

  function getMetrics() {
    const credit = hasCredit();
    const hasTitle = !!(state.title || '').trim();
    if (state.layout === 'grid') {
      const W = 1080, pad = 40, gap = 22;
      const pw = (W - pad * 2 - gap) / 2, ph = pw;
      const titleH = hasTitle ? 118 : pad;
      const rects = [0, 1, 2, 3].map((i) => ({
        x: pad + (i % 2) * (pw + gap), y: titleH + Math.floor(i / 2) * (ph + gap), w: pw, h: ph,
      }));
      const panelsBottom = titleH + ph * 2 + gap;
      const creditH = credit ? 84 : 0;
      return { W, H: panelsBottom + creditH + pad, pad, rects, titleH, fs: 21, titleFs: 42, creditY: panelsBottom, creditH, grid: true };
    }
    const W = 800, pad = 32, gap = 20, pw = W - pad * 2, ph = 430;
    const titleH = hasTitle ? 104 : pad;
    const rects = [0, 1, 2, 3].map((i) => ({ x: pad, y: titleH + i * (ph + gap), w: pw, h: ph }));
    const panelsBottom = titleH + ph * 4 + gap * 3;
    const creditH = credit ? 80 : 0;
    return { W, H: panelsBottom + creditH + pad, pad, rects, titleH, fs: 24, titleFs: 34, creditY: panelsBottom, creditH, grid: false };
  }

  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const NO_LINE_START = '、。，．・：；？！ー〜…」』）】ぁぃぅぇぉっゃゅょァィゥェォッャュョ♪';
  function wrapText(ctx, text, maxW) {
    const lines = [];
    String(text).split('\n').forEach((para) => {
      let line = '';
      for (const ch of Array.from(para)) {
        const test = line + ch;
        if (line && ctx.measureText(test).width > maxW && !NO_LINE_START.includes(ch)) {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      lines.push(line);
    });
    return lines.filter((l, i, arr) => l !== '' || (i > 0 && i < arr.length - 1));
  }

  // 行数を変えずに、できるだけ各行の長さをそろえる
  function wrapBalanced(ctx, text, maxW) {
    const base = wrapText(ctx, text, maxW);
    if (base.length <= 1) return base;
    let lo = maxW * 0.35, hi = maxW;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (wrapText(ctx, text, mid).length <= base.length) hi = mid; else lo = mid;
    }
    return wrapText(ctx, text, hi);
  }

  function renderComic(ctx, scale) {
    const m = getMetrics();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.textBaseline = 'middle';

    // 紙面
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, m.W, m.H);
    const rnd = mulberry32(7);
    ctx.fillStyle = 'rgba(120, 90, 60, 0.035)';
    for (let i = 0; i < 900; i++) ctx.fillRect(rnd() * m.W, rnd() * m.H, 1.4, 1.4);

    // タイトル
    const title = (state.title || '').trim();
    if (title) {
      ctx.font = `900 ${m.titleFs}px ${FONT}`;
      let fs = m.titleFs;
      while (ctx.measureText(title).width > m.W - m.pad * 2 - 20 && fs > 18) {
        fs -= 1;
        ctx.font = `900 ${fs}px ${FONT}`;
      }
      const tw = ctx.measureText(title).width;
      const cy = m.titleH / 2 + 4;
      ctx.fillStyle = '#FFE9A3';
      roundRectPath(ctx, m.W / 2 - tw / 2 - 10, cy + fs * 0.05, tw + 20, fs * 0.5, fs * 0.25);
      ctx.fill();
      ctx.fillStyle = '#3E2C22';
      ctx.textAlign = 'center';
      ctx.fillText(title, m.W / 2, cy);
      // 小さな飾り
      ctx.fillStyle = '#F2C94C';
      [[-1, 0], [1, 0]].forEach(([s]) => {
        const x = m.W / 2 + s * (tw / 2 + 30);
        drawSparkle(ctx, x, cy - 2, fs * 0.22);
      });
    }

    state.panels.forEach((pn, i) => drawPanel(ctx, pn, m.rects[i], i, m));

    if (hasCredit()) drawCredit(ctx, m);
  }

  function drawSparkle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }

  function charGeometry(pn, w, h, sprite, hasBubble) {
    const conf = {
      long: { k: 0.6, fy: 1.0, ty: h - 12 },
      bust: { k: 1.16, fy: 0.4, ty: h * 0.56 },
      up: { k: 1.75, fy: 0.36, ty: h * 0.6 },
    }[pn.size] || { k: 1.16, fy: 0.4, ty: h * 0.56 };
    const ch = Math.min(conf.k * h, pn.size === 'up' ? w * 1.35 : w * 1.05);
    const aspect = sprite ? sprite.sw / sprite.sh : 0.75;
    const cw = ch * aspect;
    let fx = { left: 0.28, center: 0.5, right: 0.72 }[pn.pos] ?? 0.5;
    if (pn.size === 'up') fx = { left: 0.36, center: 0.5, right: 0.64 }[pn.pos] ?? 0.5;
    if (pn.pos === 'center' && hasBubble && pn.size !== 'up') fx -= 0.08;
    const cx = w * fx;
    const top = conf.ty - conf.fy * ch;
    return { cx, top, cw, ch, faceX: cx, faceY: Math.max(h * 0.18, Math.min(h * 0.75, top + ch * 0.32)) };
  }

  function drawPanel(ctx, pn, r, idx, m) {
    const { x, y, w, h } = r;
    const fs = m.fs;
    const sprite = sprites[Math.max(0, EXPRS.findIndex((e) => e.id === pn.expr))];
    const dialogue = (pn.dialogue || '').trim();
    const narration = (pn.narration || '').trim();
    const stamp = (pn.stamp || '').trim();
    const g = charGeometry(pn, w, h, sprite, !!dialogue);

    ctx.save();
    ctx.translate(x, y);
    roundRectPath(ctx, 0, 0, w, h, 6);
    ctx.save();
    ctx.clip();

    // ----- テキスト配置（先に計算） -----
    const margin = Math.round(fs * 0.7);
    let narrBox = null;
    if (narration) narrBox = layoutNarration(ctx, narration, w, fs, m.grid);

    let bubble = null;
    if (dialogue) {
      const shape = pn.bubble || 'round';
      const PAD = { round: [0.95, 0.75], square: [0.9, 0.7], cloud: [1.7, 1.35], spiky: [2.1, 1.8] }[shape] || [0.95, 0.75];
      ctx.font = `700 ${fs}px ${FONT}`;
      const maxTextW = w * (m.grid ? 0.5 : 0.42) * (shape === 'cloud' || shape === 'spiky' ? 0.82 : 1);
      const lines = wrapBalanced(ctx, dialogue, maxTextW);
      const lh = fs * 1.45;
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const th = lines.length * lh - (lh - fs);
      const bw = tw + fs * PAD[0] * 2, bh = th + fs * PAD[1] * 2;
      const side = pn.pos === 'right' ? 'left' : 'right';
      const edge = shape === 'cloud' || shape === 'spiky' ? margin * 0.4 : margin;
      let bx = side === 'right' ? w - bw - edge : edge;
      let by = edge;
      if (narrBox && bx < narrBox.w + 6) by = narrBox.h + fs * (shape === 'round' || shape === 'square' ? 0.6 : 0.2);
      by = Math.min(by, h - bh - margin);
      bubble = { x: bx, y: by, w: bw, h: bh, lines, lh, th, side, shape };
    }

    // ----- 重なり順：背景 → 商品[背景] → キャラ → 商品[手前] → 文字類 -----
    drawBackground(ctx, pn.bg, w, h, idx, g);

    const itemOn = pn.item && pn.item.on && itemImgs[idx];
    if (itemOn && pn.item.pos === 'center') drawItem(ctx, pn.item, itemImgs[idx], w, h, fs, m, narrBox, idx);

    if (sprite) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sprite.img, sprite.sx, sprite.sy, sprite.sw, sprite.sh, g.cx - g.cw / 2, g.top, g.cw, g.ch);
    }

    if (itemOn && pn.item.pos !== 'center') drawItem(ctx, pn.item, itemImgs[idx], w, h, fs, m, narrBox, idx);

    if (stamp) drawStamp(ctx, stamp, w, h, fs, bubble, narrBox, g, idx, margin);
    if (bubble) drawBubble(ctx, bubble, g, fs);
    if (narrBox) drawNarration(ctx, narrBox, fs);

    ctx.restore(); // clip

    // 枠線
    roundRectPath(ctx, 0, 0, w, h, 6);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (m.grid) {
      // 読む順番の番号バッジ（左下）
      const br = 17, bx = 12 + br, by = h - 12 - br;
      ctx.beginPath();
      ctx.arc(bx, by, br + 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.fillStyle = '#FFF1B8';
      ctx.font = `900 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), bx, by + 1);
    }
    ctx.restore();
  }

  function drawItem(ctx, it, img, w, h, fs, m, narrBox, idx) {
    const s = Math.max(0.1, Math.min(1, (it.size || 45) / 100));
    const base = Math.min(w, h);
    const maxD = it.pos === 'center' ? base * (0.32 + 0.6 * s) : base * (0.14 + 0.44 * s);
    const k = maxD / Math.max(img.naturalWidth, img.naturalHeight);
    const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    const style = it.style || 'plain';
    const pad = style === 'card' ? Math.max(7, maxD * 0.06) : style === 'sticker' ? Math.max(4, maxD * 0.04) : 0;
    const ow = iw + pad * 2, oh = ih + pad * 2;
    const mg = fs * 0.75;
    const badge = m.grid ? 44 : 0; // 2×2の番号バッジを避ける
    const topY = narrBox ? narrBox.h + fs * 0.4 : mg;
    let cx, cy;
    switch (it.pos) {
      case 'tl': cx = mg + ow / 2; cy = topY + oh / 2; break;
      case 'tr': cx = w - mg - ow / 2; cy = mg + oh / 2; break;
      case 'bl': cx = mg + badge + ow / 2; cy = h - mg - oh / 2; break;
      case 'center': cx = w / 2; cy = h * 0.52; break;
      default: cx = w - mg - ow / 2; cy = h - mg - oh / 2;
    }
    const rot = it.pos === 'center' ? 0 : (style === 'sticker' ? (idx % 2 ? 0.06 : -0.06) : style === 'card' ? (idx % 2 ? -0.025 : 0.025) : 0);
    const scale = ctx.getTransform().a || 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (style === 'sticker') {
      // 画像の形に沿った白フチを作る
      const sc = scale;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil(ow * sc));
      off.height = Math.max(1, Math.ceil(oh * sc));
      const o = off.getContext('2d');
      const pw = pad * sc;
      for (let a = 0; a < 24; a++) {
        const t = (a / 24) * Math.PI * 2;
        o.drawImage(img, pw + Math.cos(t) * pw, pw + Math.sin(t) * pw, iw * sc, ih * sc);
      }
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#FFFFFF';
      o.fillRect(0, 0, off.width, off.height);
      o.globalCompositeOperation = 'source-over';
      o.drawImage(img, pw, pw, iw * sc, ih * sc);
      ctx.shadowColor = 'rgba(60, 40, 30, 0.22)';
      ctx.shadowBlur = 8 * scale;
      ctx.shadowOffsetY = 2 * scale;
      ctx.drawImage(off, -ow / 2, -oh / 2, ow, oh);
    } else if (style === 'card') {
      const r = Math.min(14, maxD * 0.08);
      ctx.shadowColor = 'rgba(60, 40, 30, 0.25)';
      ctx.shadowBlur = 12 * scale;
      ctx.shadowOffsetY = 4 * scale;
      roundRectPath(ctx, -ow / 2, -oh / 2, ow, oh, r);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(74,55,40,0.18)';
      ctx.stroke();
      ctx.save();
      roundRectPath(ctx, -iw / 2, -ih / 2, iw, ih, Math.max(2, r - pad * 0.6));
      ctx.clip();
      ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
    } else {
      ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    }
    ctx.restore();
  }

  function drawBackground(ctx, bg, w, h, idx, g) {
    const rnd = mulberry32(31 + idx * 101);
    switch (bg) {
      case 'mint': {
        const lg = ctx.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, '#D9F2E8');
        lg.addColorStop(1, '#F6FCF9');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          ctx.arc(rnd() * w, rnd() * h, 4 + rnd() * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case 'pink': {
        const lg = ctx.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, '#FBDDE6');
        lg.addColorStop(1, '#FFF4F7');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let i = 0; i < 9; i++) {
          const hx = rnd() * w, hy = rnd() * h, r = 5 + rnd() * 6;
          ctx.beginPath();
          ctx.moveTo(hx, hy + r * 0.9);
          ctx.bezierCurveTo(hx - r * 1.4, hy - r * 0.2, hx - r * 0.6, hy - r * 1.2, hx, hy - r * 0.4);
          ctx.bezierCurveTo(hx + r * 0.6, hy - r * 1.2, hx + r * 1.4, hy - r * 0.2, hx, hy + r * 0.9);
          ctx.fill();
        }
        break;
      }
      case 'dots': {
        ctx.fillStyle = '#FFF8E4';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(242, 196, 76, 0.42)';
        const sp = 28;
        for (let yy = 0, row = 0; yy < h + sp; yy += sp * 0.866, row++) {
          for (let xx = (row % 2) * sp / 2; xx < w + sp; xx += sp) {
            ctx.beginPath();
            ctx.arc(xx, yy, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'stripe': {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(91, 107, 130, 0.11)';
        const sw = 14, gapS = 30;
        for (let xx = -h; xx < w + h; xx += gapS) {
          ctx.beginPath();
          ctx.moveTo(xx, h);
          ctx.lineTo(xx + h, 0);
          ctx.lineTo(xx + h + sw, 0);
          ctx.lineTo(xx + sw, h);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'cream': {
        ctx.fillStyle = '#FFF5DD';
        ctx.fillRect(0, 0, w, h);
        const rg = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, Math.max(w, h) * 0.7);
        rg.addColorStop(0, 'rgba(255,255,255,0.7)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(242, 201, 76, 0.18)';
        for (let i = 0; i < 26; i++) {
          ctx.beginPath();
          ctx.arc(rnd() * w, rnd() * h, 2 + rnd() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'blue': {
        const lg = ctx.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, '#D8E8F6');
        lg.addColorStop(1, '#F7FAFD');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
        // 窓からの光
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        for (let i = 0; i < 3; i++) {
          const x0 = w * (0.55 + i * 0.13);
          ctx.beginPath();
          ctx.moveTo(x0, 0);
          ctx.lineTo(x0 + w * 0.06, 0);
          ctx.lineTo(x0 - w * 0.22, h);
          ctx.lineTo(x0 - w * 0.3, h);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'dusk': {
        const lg = ctx.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, '#F4C2A1');
        lg.addColorStop(0.55, '#F2D5DF');
        lg.addColorStop(1, '#FFF3E4');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
        const rg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
        rg.addColorStop(0, 'rgba(255,250,240,0)');
        rg.addColorStop(1, 'rgba(255,250,240,0.85)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 14; i++) {
          ctx.beginPath();
          ctx.arc(rnd() * w, rnd() * h * 0.6, 1.5 + rnd() * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'focus': {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        const cx = g.faceX, cy = g.faceY;
        const R = Math.hypot(w, h);
        const inner = Math.min(w, h) * 0.36;
        ctx.fillStyle = '#3A2A20';
        const n = 110;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rnd() * 0.04;
          const spread = 0.006 + rnd() * 0.012;
          const r0 = inner * (0.85 + rnd() * 0.55);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          ctx.lineTo(cx + Math.cos(a - spread) * R, cy + Math.sin(a - spread) * R);
          ctx.lineTo(cx + Math.cos(a + spread) * R, cy + Math.sin(a + spread) * R);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'gloom': {
        const lg = ctx.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, '#E3E8EF');
        lg.addColorStop(1, '#F6F7FA');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
        const sg = ctx.createLinearGradient(0, 0, 0, h * 0.8);
        sg.addColorStop(0, 'rgba(70, 82, 102, 0.75)');
        sg.addColorStop(1, 'rgba(70, 82, 102, 0)');
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let x = 2; x < w; x += 4.5 + rnd() * 2.5) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h * (0.3 + rnd() * 0.5));
        }
        ctx.stroke();
        break;
      }
      default:
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
    }
  }

  function layoutNarration(ctx, text, w, fs, grid) {
    const nfs = Math.round(fs * 0.72);
    ctx.font = `700 ${nfs}px ${FONT}`;
    const lines = wrapBalanced(ctx, text, w * (grid ? 0.8 : 0.6));
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const lh = nfs * 1.45;
    const padX = nfs * 0.85, padY = nfs * 0.6;
    return { lines, nfs, lh, padX, padY, w: tw + padX * 2, h: lines.length * lh + padY * 2 - (lh - nfs) };
  }

  function drawNarration(ctx, b, fs) {
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(b.w, -2);
    ctx.lineTo(b.w, b.h - 6);
    ctx.quadraticCurveTo(b.w, b.h, b.w - 6, b.h);
    ctx.lineTo(-2, b.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 ${b.nfs}px ${FONT}`;
    ctx.textAlign = 'left';
    b.lines.forEach((l, i) => ctx.fillText(l, b.padX, b.padY + b.nfs / 2 + i * b.lh));
  }

  function drawBubble(ctx, b, g, fs) {
    const bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
    let dx = g.faceX - bcx, dy = g.faceY - bcy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;

    if (b.shape === 'cloud') drawCloudBubble(ctx, b, bcx, bcy, dx, dy, len, fs);
    else if (b.shape === 'spiky') drawSpikyBubble(ctx, b, bcx, bcy, dx, dy, len, fs);
    else if (b.shape === 'square') {
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 2);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else drawRoundBubble(ctx, b, bcx, bcy, dx, dy, len, fs);

    ctx.fillStyle = '#3A2A20';
    ctx.font = `${b.shape === 'spiky' ? 900 : 700} ${fs}px ${FONT}`;
    ctx.textAlign = 'center';
    const y0 = bcy - b.th / 2 + fs / 2;
    b.lines.forEach((l, i) => ctx.fillText(l, bcx, y0 + i * b.lh));
  }

  function drawRoundBubble(ctx, b, bcx, bcy, dx, dy, len, fs) {
    const r = Math.min(b.h / 2, fs * 1.5);
    const t = Math.min(Math.abs(dx) > 1e-3 ? (b.w / 2 - r * 0.3) / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-3 ? (b.h / 2) / Math.abs(dy) : 1e9);
    const ex = bcx + dx * t, ey = bcy + dy * t;
    const tailLen = Math.min(fs * 1.5, Math.max(0, len - t - fs * 2.2));
    const showTail = tailLen > fs * 0.4;
    const tipX = ex + dx * tailLen, tipY = ey + dy * tailLen;
    const px = -dy, py = dx;
    const baseW = fs * 0.5, inset = fs * 0.5;
    const b1x = ex - dx * inset + px * baseW, b1y = ey - dy * inset + py * baseW;
    const b2x = ex - dx * inset - px * baseW, b2y = ey - dy * inset - py * baseW;
    roundRectPath(ctx, b.x, b.y, b.w, b.h, r);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();
    if (showTail) {
      ctx.beginPath();
      ctx.moveTo(b1x, b1y);
      ctx.quadraticCurveTo((b1x + tipX) / 2 + px * 2, (b1y + tipY) / 2 + py * 2, tipX, tipY);
      ctx.quadraticCurveTo((b2x + tipX) / 2, (b2y + tipY) / 2, b2x, b2y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(b1x + dx * inset * 0.95, b1y + dy * inset * 0.95);
      ctx.quadraticCurveTo((b1x + tipX) / 2 + px * 2, (b1y + tipY) / 2 + py * 2, tipX, tipY);
      ctx.quadraticCurveTo((b2x + tipX) / 2, (b2y + tipY) / 2, b2x + dx * inset * 0.95, b2y + dy * inset * 0.95);
      ctx.stroke();
    }
  }

  // もくもく（心の声）：外周を小さな円で囲み、しっぽは小さな丸
  function drawCloudBubble(ctx, b, bcx, bcy, dx, dy, len, fs) {
    const r = fs * 0.62;
    const rx = b.w / 2 - r, ry = b.h / 2 - r;
    const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    const n = Math.max(9, Math.round(per / (r * 1.3)));
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (i % 2 ? 0.92 : 1.08);
      pts.push([bcx + rx * Math.cos(a), bcy + ry * Math.sin(a), rr]);
    }
    pts.forEach(([x, y, rr]) => { ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(bcx, bcy, rx, ry, 0, 0, Math.PI * 2);
    pts.forEach(([x, y, rr]) => { ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, Math.PI * 2); });
    ctx.fill();
    // しっぽ（小さな丸がふたつ）
    const t = Math.atan2(dy / ry, dx / rx);
    const ex = bcx + (rx + r) * Math.cos(t), ey = bcy + (ry + r) * Math.sin(t);
    const room = len - Math.hypot(ex - bcx, ey - bcy);
    if (room > fs * 2.2) {
      [[fs * 0.55, fs * 0.3], [fs * 1.25, fs * 0.19]].forEach(([d, cr]) => {
        ctx.beginPath();
        ctx.arc(ex + dx * d, ey + dy * d, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }

  // ギザギザ（強調・驚き）：トゲの1本を顔のほうへ伸ばす
  function drawSpikyBubble(ctx, b, bcx, bcy, dx, dy, len, fs) {
    const spike = fs * 0.85;
    const rxO = b.w / 2, ryO = b.h / 2, rxI = rxO - spike, ryI = ryO - spike;
    const n = Math.max(12, Math.round((b.w + b.h) / (fs * 1.0)));
    const faceT = Math.atan2(dy / ryO, dx / rxO);
    let best = 0, bestD = 1e9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const d = Math.abs(Math.atan2(Math.sin(a - faceT), Math.cos(a - faceT)));
      if (d < bestD) { bestD = d; best = i; }
    }
    const canTail = len - Math.hypot(rxO * Math.cos(faceT), ryO * Math.sin(faceT)) > fs * 1.8;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const jitter = 0.88 + 0.12 * Math.abs(Math.sin(i * 12.9898));
      let ox = bcx + rxO * jitter * Math.cos(a), oy = bcy + ryO * jitter * Math.sin(a);
      if (i === best && canTail) { ox += dx * fs * 1.3; oy += dy * fs * 1.3; }
      const a2 = ((i + 0.5) / n) * Math.PI * 2;
      const ix = bcx + rxI * Math.cos(a2), iy = bcy + ryI * Math.sin(a2);
      if (i === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.lineJoin = 'miter';
    ctx.fill();
    ctx.stroke();
    ctx.lineJoin = 'round';
  }

  function stampColor(s) {
    if (/ハッ|ドキ|わぁ|！|!/.test(s)) return '#D9573F';
    if (/ぽかぽか|ほっこり|きら|キラ|じーん|じわ|もぐ|♪/.test(s)) return '#E08A2E';
    if (/すっきり/.test(s)) return '#3E9C8A';
    return '#5A3B2B';
  }

  function drawStamp(ctx, text, w, h, fs, bubble, narrBox, g, idx, margin) {
    const sfs = Math.round(fs * (text.length > 5 ? 1.5 : 1.85));
    ctx.font = `900 ${sfs}px ${FONT}`;
    const tw = ctx.measureText(text).width;
    // 吹き出しの下、同じ側に置く。入らなければキャラの反対側の下へ
    let sx, sy;
    const sideRight = bubble ? bubble.side === 'right' : g.cx < w / 2;
    if (bubble && bubble.y + bubble.h + sfs * 1.6 < h - margin) {
      // しっぽと反対側に寄せる
      const awayRight = g.faceX < bubble.x + bubble.w / 2;
      sx = awayRight ? bubble.x + bubble.w - tw / 2 : bubble.x + tw / 2;
      sx = Math.max(margin + tw / 2 + 6, Math.min(w - margin - tw / 2 - 6, sx));
      sy = bubble.y + bubble.h + sfs * 0.95;
    } else {
      sx = sideRight ? w - margin - tw / 2 - 6 : margin + tw / 2 + 6;
      sy = h - margin - sfs * 0.6;
      if (bubble && sy - sfs / 2 < bubble.y + bubble.h) {
        sx = sideRight ? margin + tw / 2 + 6 : w - margin - tw / 2 - 6;
        sy = Math.max((narrBox ? narrBox.h : 0) + sfs, sfs * 1.2);
      }
    }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(idx % 2 ? 0.1 : -0.1);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = sfs * 0.32;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = stampColor(text);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function drawCredit(ctx, m) {
    const c = state.credit;
    const x = m.pad, w = m.W - m.pad * 2;
    const y = m.creditY + 18;
    const h = m.creditH - 22;
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = 'rgba(74,55,40,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.setLineDash([]);
    const fsz = m.grid ? 18 : 16;
    const provider = (c.provider || '').trim(), memo = (c.memo || '').trim(), sns = (c.sns || '').trim();
    ctx.fillStyle = '#8A7466';
    ctx.font = `700 ${fsz}px ${FONT}`;
    const row1 = y + h * 0.38, row2 = y + h * 0.78;
    const firstRow = provider || memo;
    const secondRow = provider ? memo : '';
    ctx.textAlign = 'left';
    if (firstRow) ctx.fillText(fitText(ctx, firstRow, w * (sns ? 0.68 : 1)), x + 2, secondRow ? row1 : (row1 + row2) / 2);
    if (secondRow) {
      ctx.font = `500 ${fsz - 1}px ${FONT}`;
      ctx.fillText(fitText(ctx, secondRow, w * 0.7), x + 2, row2);
    }
    if (sns) {
      ctx.font = `700 ${fsz}px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(fitText(ctx, sns, w * 0.3), x + w - 2, secondRow ? row1 : (row1 + row2) / 2);
    }
    ctx.restore();
  }

  function fitText(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  // ---------- プレビュー描画 ----------
  let rafId = 0;
  function requestRender() {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(renderPreview);
  }

  function renderPreview() {
    const m = getMetrics();
    const cssW = canvas.clientWidth || 520;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const scale = (cssW * dpr) / m.W;
    const pw = Math.round(m.W * scale), ph = Math.round(m.H * scale);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d');
    renderComic(ctx, scale);
    $('#previewMeta').textContent = `${m.grid ? '2×2グリッド' : '縦4コマ'}・書き出し ${m.W * 2}×${m.H * 2}px`;
  }

  // ---------- 書き出し ----------
  function exportPng() {
    const m = getMetrics();
    const scale = 2;
    const c = document.createElement('canvas');
    c.width = m.W * scale;
    c.height = m.H * scale;
    renderComic(c.getContext('2d'), scale);
    try {
      c.toBlob((blob) => {
        if (!blob) { toast('書き出しに失敗しました'); return; }
        const a = document.createElement('a');
        const d = new Date();
        const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
        const name = (state.title || 'story4koma').trim().replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 30);
        a.href = URL.createObjectURL(blob);
        a.download = `${name}_${m.grid ? 'grid' : 'tate'}_${stamp}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        toast(`PNGを書き出しました（${c.width}×${c.height}px）`);
      }, 'image/png');
    } catch (e) {
      console.error(e);
      toast('ローカルファイルとして開いていると書き出せません。公開ページかローカルサーバーで開いてください');
    }
  }

  // ---------- 台本コピー ----------
  function scriptText() {
    const label = (list, id) => (list.find((o) => o.id === id) || {}).label || '';
    const out = [];
    out.push(`【タイトル】${(state.title || '').trim() || '（未設定）'}`);
    out.push(`【レイアウト】${state.layout === 'grid' ? '2×2グリッド' : '縦4コマ'}`);
    out.push(`【案内役】オカメインコ（1羽）`);
    out.push('');
    state.panels.forEach((pn, i) => {
      const st = STAGES[i];
      out.push(`■ ${i + 1}コマ目（${st.kanji}：${st.name}）`);
      out.push(`ナレーション：${(pn.narration || '').trim() || '—'}`);
      out.push(`セリフ：${(pn.dialogue || '').trim() ? `「${pn.dialogue.trim()}」` : '—'}`);
      if ((pn.stamp || '').trim()) out.push(`描き文字：${pn.stamp.trim()}`);
      out.push(`演出：${label(EXPRS, pn.expr)}／${label(POSITIONS, pn.pos)}・${label(SIZES, pn.size)}／背景：${label(BGS, pn.bg)}／吹き出し：${label(BUBBLES, pn.bubble)}`);
      if (itemImgs[i] && pn.item.on) out.push(`商品画像：あり（${label(ITEM_POS, pn.item.pos)}・${label(ITEM_STYLES, pn.item.style)}・サイズ${pn.item.size}）`);
      out.push('');
    });
    if (hasCredit()) {
      const c = state.credit;
      out.push('【クレジット】');
      [c.provider, c.memo, c.sns].map((v) => (v || '').trim()).filter(Boolean).forEach((v) => out.push(v));
    }
    return out.join('\n').trim();
  }

  async function copyScript() {
    const text = scriptText();
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('台本テキストをコピーしました');
  }

  // =========================================================
  //  起動
  // =========================================================
  async function init() {
    buildTemplates();
    buildPanelEditors();
    syncEditorFromState();
    bindEvents();

    let custom = null;
    try { custom = JSON.parse(localStorage.getItem(CHAR_KEY) || 'null'); } catch (e) { /* noop */ }
    if (custom && custom.dataUrl) {
      try { await applyCustomCharacter(custom.dataUrl, custom.mode, custom.removeWhite); }
      catch (e) { await loadDefaultCharacter(); }
    } else {
      await loadDefaultCharacter();
    }
    await loadSavedItems();
    syncEditorFromState();
    refreshCharacterUI();
    requestRender();

    if (document.fonts) {
      try { await document.fonts.load(`900 30px "Zen Maru Gothic"`); await document.fonts.load(`700 20px "Zen Maru Gothic"`); } catch (e) { /* noop */ }
      document.fonts.ready.then(requestRender);
      document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', requestRender);
    }
    requestRender();
  }

  init();
})();
