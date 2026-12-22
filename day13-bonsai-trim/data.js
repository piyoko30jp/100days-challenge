'use strict';
/* ===== 文言（日本語 / 英語） ===== */
const TEXT = {
  ja: {
    title: '盆栽カット道場 | BONSAI TRIM!!',
    portal: '作品一覧へ', home: 'ステージ選択', retry: 'やり直す', sound: '効果音',
    total: '合計', done: '完成！', mei: '銘', save: '鑑定書を保存', again: 'もう一度', next: '次へ', list: '一覧へ',
    clear: '合格', fail: 'もう一歩', far: '修行中', loss: '減点ポイント', noLoss: '減点なし！', look: '見る', left: '切り残し', keyCut: '大事な枝を切った', close: '閉じる', newStage: '新ステージ解放！', start: 'いらない枝をチョキン！',
    snip: 'チョキン！', oops: '大事な枝！', combo: 'まとめ切り！', allDone: 'スッキリ！', missed: '切り残し',
    cond: { clears: '合格', total: '合計' },
    axes: ['剪定', '樹形', '余白'],
    cert: '盆栽鑑定書', certSub: 'BONSAI TRIM!!', cuts: '残りカット', locked: '未解放',
  },
  en: {
    title: 'BONSAI TRIM!! | 盆栽カット道場',
    portal: 'All works', home: 'Stages', retry: 'Retry', sound: 'Sound',
    total: 'TOTAL', done: 'DONE', mei: 'NAME', save: 'SAVE CARD', again: 'RETRY', next: 'NEXT', list: 'STAGES',
    clear: 'CLEAR', fail: 'SO CLOSE', far: 'NOT YET', loss: 'POINTS LOST', noLoss: 'NO POINTS LOST!', look: 'VIEW', left: 'missed', keyCut: 'Key branch cut', close: 'Close', newStage: 'NEW STAGE!', start: 'Snip the odd ones!',
    snip: 'SNIP!', oops: 'KEY BRANCH!', combo: 'COMBO!', allDone: 'ALL CLEAN!', missed: 'MISSED',
    cond: { clears: 'CLEAR', total: 'TOTAL' },
    axes: ['Trimming', 'Balance', 'Space'],
    cert: 'BONSAI CERTIFICATE', certSub: '盆栽カット道場', cuts: 'Cuts left', locked: 'Locked',
  },
};

/* 忌み枝 */
const TYPES = {
  up:    { ja: '立ち枝',     en: 'Upward Branch', sub: 'Tachi-eda / 立ち枝' },
  bar:   { ja: 'カンヌキ枝', en: 'Bar Branch',    sub: 'Kannuki-eda / カンヌキ枝' },
  cross: { ja: '交差枝',     en: 'Cross Branch',  sub: 'Kōsa-eda / 交差枝' },
  droop: { ja: '垂れ枝',     en: 'Droop Branch',  sub: 'Tare-eda / 垂れ枝' },
  inner: { ja: '懐枝',       en: 'Inner Branch',  sub: 'Futokoro-eda / 懐枝' },
};
const TYPE_ORDER = ['up', 'bar', 'cross', 'droop', 'inner'];

/* 減点の理由 */
const WHY = {
  up:    { ja: '真上に伸びて、形を乱す', en: 'Shoots straight up, breaking the shape' },
  bar:   { ja: '左右が同じ高さで、単調に見える', en: 'Same height on both sides looks stiff' },
  cross: { ja: '主枝と交わって、ごちゃつく', en: 'Crosses a key branch and looks messy' },
  droop: { ja: '下に垂れて、勢いがなくなる', en: 'Hangs down and loses energy' },
  inner: { ja: '幹のそばで混み合い、風が通らない', en: 'Crowds the trunk and blocks the air' },
  main:  { ja: '形をつくる太い枝。残すのが正解', en: 'It shapes the tree. Keep it!' },
};

/* 師匠コメント */
const COMMENTS = {
  perfect: { ja: '完璧じゃ！もう教えることはない！', en: 'Perfect! You are the master now!' },
  great:   { ja: '見事！いい風が吹いとる。', en: 'Splendid! I can feel the breeze.' },
  good:    { ja: 'うむ、合格じゃ！', en: 'Mm-hm. You pass!' },
  trim:    { ja: 'まだ余分な枝が残っとるぞ。', en: 'Some odd branches remain.' },
  balance: { ja: '大事な枝まで切っとる！', en: 'You cut the key branches!' },
  space:   { ja: 'もっと余白をつくるのじゃ。', en: 'Let it breathe. More space!' },
  none:    { ja: 'はさみが泣いとるぞ…', en: 'Your scissors are crying…' },
};

/* ランク */
const RANKS = [
  { min: 95, id: 'S', ja: '神業', en: 'LEGEND' },
  { min: 80, id: 'A', ja: '名匠', en: 'MASTER' },
  { min: 60, id: 'B', ja: '見習い', en: 'APPRENTICE' },
  { min: 0,  id: 'C', ja: '修行中', en: 'ROOKIE' },
];

/* ===== ステージ =====
   座標系は 720 x 820。
   main  : [幹番号, 幹上の位置t, [[dx,dy]...], 太さ, [dx,dy,rx,ry]（葉）]
   cells : 1マスにつき1本の忌み枝が、候補からランダムに出る
     ['up'|'droop', 主枝番号, 位置t, 長さ]
     ['bar', 主枝番号, 長さ]  … 主枝と同じ高さの反対側
     ['cross', 主枝番号, 根元のずれ] … 主枝をまたぐ
     ['inner', 位置t, 向き, 幹番号]
   n: 出るマスの数 / spare: 余裕カット数 / kids: カンヌキ枝に生える立ち枝の数 / tell: 若枝の見分けやすさ */
const STAGES = [
  {
    ja: '黒松', jaSub: '直幹', en: 'Black Pine', enSub: 'Formal Upright · Chokkan', sp: 'pine', bg: { sky: ['#6f9dbd', '#cfe0df', '#f7ecd2'], sun: [520, 205, 62], fuji: [250, 300, 1.05, '#7ea3bd', '#fbf6ea'], wave: ['#8fb2c4', '#eef1e6'] }, accent: '#cb3a26',
    pot: { x: 360, y: 668, w: 270, h: 84, c: '#23508c', c2: '#f6f0e0', pat: 'wave' },
    trunks: [{ p: [[360, 680], [357, 520], [363, 350], [360, 190]], w: [48, 11], pad: [360, 172, 96, 50] }],
    mains: [
      [0, .27, [[-70, -8], [-178, 10]], 24, [-172, -4, 92, 38]],
      [0, .42, [[80, -10], [184, 4]], 22, [182, -8, 88, 36]],
      [0, .58, [[-60, -10], [-142, 0]], 19, [-140, -10, 76, 33]],
      [0, .72, [[50, -10], [118, -4]], 16, [120, -12, 68, 30]],
      [0, .84, [[-40, -6], [-86, -4]], 13, [-90, -10, 54, 26]],
    ],
    cells: [
      [['up', 0, .5, 92], ['bar', 1, 145], ['inner', .36, -1, 0]],
      [['up', 1, .55, 84], ['bar', 2, 135], ['cross', 1, -.13]],
      [['droop', 1, .62, 100], ['inner', .2, 1, 0]],
      [['up', 2, .5, 70], ['bar', 3, 112], ['cross', 2, -.13]],
      [['up', 3, .55, 66], ['droop', 0, .6, 78]],
    ],
    n: 5, spare: 2, kids: 0, tell: 1,
    mei: [['疾風の黒松', 'Gale of Pine'], ['若武者の松', 'Young Samurai Pine'], ['寝ぐせ松', 'Bed-Head Pine']],
  },
  {
    ja: 'もみじ', jaSub: '模様木', en: 'Maple', enSub: 'Informal Upright · Moyōgi', sp: 'maple', bg: { sky: ['#e2bd63', '#f0dba3', '#faf0d6'], torii: [505, 330, 1, '#dc8a68'], haze: '#fbf3dc', wave: ['#dfbe74', '#faf0d6'] }, accent: '#3d8b93',
    pot: { x: 355, y: 668, w: 280, h: 78, c: '#2a3a58', c2: '#dfb44e', pat: 'check' },
    trunks: [{ p: [[350, 680], [412, 570], [330, 440], [400, 310], [352, 185]], w: [46, 10], pad: [350, 168, 86, 46] }],
    mains: [
      [0, .26, [[80, -22], [172, -12]], 23, [168, -20, 88, 42]],
      [0, .47, [[-80, -20], [-182, -2]], 22, [-178, -12, 92, 44]],
      [0, .73, [[70, -10], [152, -2]], 18, [152, -12, 80, 40]],
      [0, .86, [[-60, -5], [-122, 4]], 14, [-126, -4, 62, 32]],
    ],
    cells: [
      [['up', 0, .55, 92], ['cross', 0, -.13]],
      [['up', 1, .5, 78], ['bar', 2, 122], ['cross', 1, -.13]],
      [['droop', 1, .6, 100], ['bar', 0, 130]],
      [['bar', 1, 108], ['inner', .38, 1, 0]],
      [['up', 2, .55, 66], ['droop', 2, .6, 74]],
    ],
    n: 5, spare: 2, kids: 0, tell: .8,
    mei: [['紅蓮もみじ', 'Crimson Flame'], ['夕焼け小町', 'Sunset Maple'], ['おてんば紅葉', 'Wild Red']],
  },
  {
    ja: '梅', jaSub: '斜幹', en: 'Plum', enSub: 'Slanting · Shakan', sp: 'plum', bg: { sky: ['#1f3f70', '#3f6a99', '#9dbdcb'], sun: [215, 215, 72], sunC: '#f6e7b8', stars: 1, haze: 'rgba(246,231,184,.28)' }, accent: '#c04a6b',
    pot: { x: 325, y: 668, w: 270, h: 84, c: '#b23a2a', c2: '#f3dc9a', pat: 'dots' },
    trunks: [{ p: [[285, 680], [330, 560], [400, 430], [450, 300], [500, 200]], w: [48, 10], pad: [502, 178, 78, 48] }],
    mains: [
      [0, .3, [[-80, -30], [-180, -26]], 23, [-182, -44, 88, 46]],
      [0, .45, [[80, 6], [172, -8]], 21, [172, -28, 82, 42]],
      [0, .65, [[-80, -26], [-180, -20]], 19, [-182, -38, 84, 42]],
      [0, .8, [[52, 0], [112, -10]], 14, [122, -24, 60, 34]],
      [0, .87, [[-60, -26], [-118, -34]], 13, [-122, -48, 58, 34]],
    ],
    cells: [
      [['up', 0, .5, 76], ['cross', 0, -.13], ['bar', 1, 128]],
      [['droop', 1, .6, 96], ['bar', 0, 130]],
      [['up', 1, .55, 74], ['bar', 2, 108], ['inner', .54, 1, 0]],
      [['up', 2, .5, 66], ['cross', 2, -.13]],
      [['droop', 0, .55, 92], ['inner', .17, -1, 0]],
      [['droop', 4, .6, 62], ['droop', 2, .6, 60]],
    ],
    n: 5, spare: 1, kids: 1, tell: .6,
    mei: [['春一番', 'First Bloom'], ['香りの早咲き', 'Early Blossom'], ['つぼみ寝坊', 'Sleepy Bud']],
  },
  {
    ja: '真柏', jaSub: '吹流し', en: 'Juniper', enSub: 'Windswept · Fukinagashi', sp: 'juniper', bg: { sky: ['#f2d3b0', '#f8ead0', '#dfe9e2'], sun: [505, 200, 66], wave: ['#4f86a6', '#edf2ea'], haze: '#fdf7ea' }, accent: '#23508c',
    pot: { x: 280, y: 668, w: 270, h: 80, c: '#23508c', c2: '#f6f0e0', pat: 'stripe' },
    trunks: [{ p: [[235, 680], [235, 560], [290, 450], [385, 385], [490, 352]], w: [52, 11], pad: [555, 346, 96, 34] }],
    mains: [
      [0, .25, [[100, -14], [225, 4]], 22, [255, 0, 98, 32]],
      [0, .48, [[110, 18], [235, 16]], 18, [272, 8, 92, 30]],
      [0, .5, [[0, -110], [84, -205]], 20, [150, -212, 100, 32]],
      [0, .36, [[-42, -120], [-20, -265], [48, -342]], 19, [112, -350, 88, 30]],
    ],
    cells: [
      [['bar', 0, 118], ['droop', 0, .45, 66]],
      [['up', 0, .48, 48], ['cross', 0, -.13]],
      [['bar', 1, 124], ['inner', .1, -1, 0]],
      [['droop', 2, .82, 74], ['inner', .66, -1, 0]],
      [['up', 2, .72, 66], ['cross', 2, .13]],
      [['droop', 1, .6, 46], ['up', 1, .62, 46]],
    ],
    n: 6, spare: 1, kids: 1, tell: .5,
    mei: [['風神の舞', 'Dance of the Wind God'], ['追い風', 'Tailwind'], ['むかい風', 'Headwind']],
  },
  {
    ja: '姫リンゴ', jaSub: '実もの', en: 'Crabapple', enSub: 'Fruiting · Mimono', sp: 'apple', bg: { sky: ['#f0b9c0', '#f8dcdc', '#fbf1e6'], fuji: [470, 330, .9, '#a9b9cf', '#fdf9f0'], petal: '#fdf6f2', haze: '#fdf3ee' }, accent: '#bf2f24', unlock: ['clears', 2],
    pot: { x: 365, y: 668, w: 270, h: 88, c: '#f6f0e0', c2: '#23508c', pat: 'wave' },
    trunks: [{ p: [[372, 680], [330, 560], [385, 430], [355, 310], [370, 205]], w: [48, 11], pad: [370, 182, 100, 54] }],
    mains: [
      [0, .28, [[-80, -34], [-172, -40]], 23, [-168, -56, 88, 46]],
      [0, .42, [[90, -26], [186, -26]], 22, [186, -40, 90, 46]],
      [0, .62, [[-80, -24], [-172, -26]], 19, [-172, -40, 80, 42]],
      [0, .74, [[80, -20], [160, -24]], 17, [166, -36, 76, 40]],
    ],
    cells: [
      [['up', 0, .5, 72], ['bar', 1, 120]],
      [['droop', 0, .6, 90], ['inner', .15, -1, 0]],
      [['droop', 1, .55, 96], ['bar', 0, 130]],
      [['up', 1, .5, 78], ['cross', 1, -.13], ['bar', 2, 120]],
      [['up', 2, .5, 62], ['cross', 2, -.13], ['bar', 3, 105]],
      [['inner', .83, 1, 0], ['inner', .86, -1, 0]],
    ],
    n: 6, spare: 1, kids: 1, tell: .45,
    mei: [['宝玉りんご', 'Ruby Harvest'], ['ほっぺ姫', 'Rosy Cheeks'], ['すっぱ娘', 'Sour Princess']],
  },
  {
    ja: '寄せ植え', jaSub: '小さな森', en: 'Little Forest', enSub: 'Group Planting · Yose-ue', sp: 'forest', bg: { sky: ['#a9c3b4', '#dbe5d0', '#f7f0dc'], pagoda: [545, 330, 1.05, '#c98f7c'], sun: [175, 200, 50], haze: '#f6f3e2', hill: '#b9c492' }, accent: '#6f8a3c', unlock: ['clears', 4],
    pot: { x: 372, y: 672, w: 540, h: 52, c: '#2a3a58', c2: '#dfb44e', pat: 'check' },
    trunks: [
      { p: [[370, 684], [378, 500], [366, 330], [372, 195]], w: [36, 9], pad: [372, 172, 90, 52] },
      { p: [[262, 684], [258, 540], [243, 410], [250, 315]], w: [27, 8], pad: [248, 292, 74, 44] },
      { p: [[478, 684], [484, 540], [500, 410], [500, 315]], w: [28, 8], pad: [504, 288, 74, 44] },
      { p: [[178, 684], [160, 600], [142, 535]], w: [20, 7], pad: [138, 512, 64, 38] },
      { p: [[568, 684], [588, 600], [602, 535]], w: [20, 7], pad: [606, 512, 64, 38] },
    ],
    mains: [
      [0, .55, [[48, -10], [88, -6]], 14, [92, -14, 48, 26]],
      [0, .63, [[-42, -8], [-80, -2]], 13, [-82, -10, 44, 25]],
      [1, .55, [[-40, -10], [-80, -6]], 12, [-84, -14, 44, 25]],
      [2, .55, [[42, -10], [82, -6]], 12, [87, -14, 45, 25]],
    ],
    cells: [
      [['bar', 2, 74], ['inner', .36, 1, 1]],
      [['bar', 0, 74], ['inner', .28, -1, 0]],
      [['bar', 3, 74], ['droop', 0, .7, 62], ['inner', .3, -1, 2]],
      [['up', 3, .55, 58], ['cross', 3, -.13]],
      [['up', 2, .55, 58], ['cross', 2, -.13]],
      [['inner', .17, -1, 1], ['inner', .2, 1, 0]],
      [['inner', .8, 1, 0], ['inner', .8, -1, 0]],
    ],
    n: 6, spare: 1, kids: 0, tell: .4,
    mei: [['妖精の森', 'Fairy Grove'], ['木もれ日の道', 'Sunbeam Trail'], ['迷いの森', 'Lost Woods']],
  },
  {
    ja: '懸崖', jaSub: '崖の松', en: 'Cliff Pine', enSub: 'Cascade · Kengai', sp: 'cascade', bg: { sky: ['#2f6592', '#a9c7cf', '#f6e8cc'], fuji: [400, 270, 1.15, '#d98468', '#fdf6ea'], haze: '#f8efdc', wave: ['#7fa8bd', '#eef1e6'] }, accent: '#23508c', unlock: ['total', 500],
    pot: { x: 205, y: 335, w: 170, h: 165, c: '#6f9f95', c2: '#f6f0e0', pat: 'wave', tall: true },
    trunks: [{ p: [[205, 348], [250, 240], [365, 222], [445, 330], [492, 470], [552, 640]], w: [50, 11], pad: [562, 672, 64, 34] }],
    mains: [
      [0, .2, [[-30, -60], [20, -130]], 22, [28, -146, 96, 42]],
      [0, .4, [[70, -18], [152, -12]], 21, [158, -24, 82, 36]],
      [0, .6, [[70, -10], [142, 4]], 19, [150, -8, 72, 33]],
      [0, .71, [[-56, 0], [-108, 16]], 16, [-112, 6, 54, 28]],
      [0, .81, [[55, 0], [115, 12]], 15, [122, 2, 58, 30]],
      [0, .9, [[-50, 8], [-98, 22]], 13, [-104, 14, 50, 26]],
    ],
    cells: [
      [['up', 1, .5, 74], ['cross', 1, .1]],
      [['bar', 2, 118], ['inner', .5, -1, 0]],
      [['droop', 1, .7, 56], ['up', 2, .5, 54]],
      [['up', 4, .5, 56], ['cross', 4, -.13], ['droop', 4, .55, 50]],
      [['bar', 4, 100], ['droop', 3, .6, 56]],
      [['droop', 5, .55, 78], ['inner', .93, 1, 0]],
      [['droop', 2, .55, 60], ['inner', .3, 1, 0]],
    ],
    n: 6, spare: 1, kids: 1, tell: .35,
    mei: [['龍の滝', 'Dragon Falls'], ['崖っぷち翁', 'Cliffhanger'], ['すべり台', 'The Slide']],
  },
  {
    ja: '苔玉', jaSub: '双幹・草もの', en: 'Kokedama', enSub: 'Moss Ball · Twin Trunk (Sōkan)', sp: 'moss', bg: { sky: ['#2a4a7c', '#6683ab', '#d9b8c4'], sun: [525, 215, 68], sunC: '#f6e7b8', stars: 1, petal: '#f4cfd6' }, accent: '#23508c', unlock: ['total', 620],
    pot: { x: 362, y: 640, ball: 98, c: '#b23a2a', c2: '#2a2f42' },
    trunks: [
      { p: [[338, 600], [298, 470], [330, 335], [298, 215]], w: [34, 9], pad: [296, 192, 86, 46] },
      { p: [[386, 600], [442, 490], [426, 385], [474, 305]], w: [28, 8], pad: [482, 284, 74, 40] },
    ],
    mains: [
      [0, .36, [[-62, -18], [-132, -8]], 17, [-136, -18, 68, 35]],
      [0, .7, [[-60, -16], [-122, -12]], 14, [-126, -22, 60, 31]],
      [1, .4, [[62, -14], [130, -4]], 15, [134, -14, 66, 34]],
      [1, .72, [[50, -2], [104, 8]], 12, [112, 0, 52, 26]],
    ],
    cells: [
      [['up', 0, .5, 66], ['cross', 0, -.13]],
      [['droop', 0, .6, 84], ['inner', .22, -1, 0]],
      [['droop', 2, .6, 84], ['inner', .2, 1, 1]],
      [['bar', 0, 90], ['inner', .5, -1, 1]],
      [['up', 1, .5, 52], ['cross', 1, -.13]],
      [['bar', 1, 72], ['inner', .84, 1, 0]],
      [['up', 2, .45, 44], ['cross', 2, -.13]],
    ],
    n: 6, spare: 1, kids: 0, tell: .4,
    mei: [['双子の月見', 'Twin Moon'], ['もふもふ日和', 'Fluffy Day'], ['ころころ丸', 'Rolly Polly']],
  },
];
