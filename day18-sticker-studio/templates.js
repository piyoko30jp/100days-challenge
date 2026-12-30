/* LINEスタンプ制作スタジオ：テーマ・ポーズ・キャラなどのデータ */

/* ポーズ辞書　キー: [日本語, 英語プロンプト] */
const POSES = {
  peekWave:   ['下からひょっこり出て手をふる', 'peeking up from the bottom edge, only the head and one waving hand visible, cheerful smile'],
  peekSide:   ['横からひょっこり顔を出す', 'peeking in from the left side, curious wide-open eyes, small smile'],
  peekBow:    ['顔だけ出してぺこり', 'peeking up from the bottom edge and bowing its head politely, eyes gently closed'],
  peekOk:     ['すみっこで小さくOKサイン', 'low in the frame, making a small OK sign beside its face, confident gentle smile'],
  peekSorry:  ['半分かくれてごめんね', 'half hidden below the bottom edge, only eyes and hands visible, apologetic look with a small sweat drop'],
  lieFlat:    ['ぺたんと横にのびる', 'lying flat on its belly stretched out horizontally, relaxed sleepy face'],
  rollSide:   ['ごろんと横に寝ころぶ', 'lying on its side in a long horizontal pose, resting its cheek on one hand, content smile'],
  runSide:    ['横向きにとことこ走る', 'running sideways in a low horizontal pose, tiny motion lines behind, determined cute face'],
  crawlTired: ['へとへとで床をはう', 'crawling flat on the floor completely exhausted, droopy eyes, tiny soul-like puff leaving its mouth'],
  wave:       ['片手をあげてにっこり', 'raising one hand in a friendly wave, bright smile'],
  bow:        ['両手をそろえてお辞儀', 'bowing politely with both hands together in front, soft grateful smile'],
  thanks:     ['胸に手をあてて感謝', 'holding both hands to its chest with a warm thankful smile, a few tiny sparkles'],
  okSign:     ['指でOKサイン', 'making a clear OK sign with one hand, reassuring smile'],
  thumbs:     ['親指をぐっと立てる', 'giving a confident thumbs up, winking'],
  salute:     ['びしっと敬礼', 'standing straight and saluting with a serious but cute expression'],
  tea:        ['湯のみを持ってほっとひと息', 'holding a warm teacup with both hands, eyes closed in relief, gentle steam rising'],
  flowers:    ['小さな花束をさし出す', 'offering a small bouquet of soft-colored flowers with both hands, kind smile'],
  cheer:      ['両手をあげて応援', 'raising both arms with small pom-poms, energetic cheering face'],
  sorry:      ['手をあわせてごめん', 'pressing both palms together in apology, eyes squeezed shut, small sweat drop'],
  think:      ['あごに手をあてて考える', 'tilting its head with a hand on its chin, thoughtful expression'],
  phone:      ['スマホを見ながら待つ', 'sitting and looking at a smartphone, waiting patiently'],
  sleep:      ['おふとんでぐっすり', 'sleeping peacefully under a fluffy blanket, relaxed closed eyes'],
  melt:       ['とろけて液体になる', 'melting into a soft puddle on the floor, blissfully blank expression'],
  blank:      ['無表情でまっすぐ見る', 'standing still and staring straight ahead with a completely blank deadpan face, dot eyes'],
  faceDown:   ['うつぶせで動かない', 'lying face down on the floor, motionless, arms limp at its sides'],
  shrug:      ['肩をすくめて知らんぷり', 'shrugging both shoulders with a deadpan sideways glance'],
  slowNod:    ['うすい目でゆっくりうなずく', 'nodding slowly with half-closed eyes and a tiny flat mouth'],
  float:      ['ふわふわ宙に浮く', 'floating weightlessly with limbs dangling, empty peaceful expression'],
  shock:      ['口をあけて固まる', 'frozen in shock with mouth open and wide blank white eyes'],
  jump:       ['ぴょんとジャンプ', 'jumping happily with both arms up, big open smile'],
  hug:        ['両手をひろげてぎゅっ', 'opening both arms wide for a hug, tender smile, rosy cheeks'],
  cry:        ['大粒の涙でうるうる', 'tearing up with big round watery eyes, touched expression'],
  laugh:      ['おなかをかかえて笑う', 'laughing hard while holding its belly, eyes squeezed shut'],
  umbrella:   ['傘をさして心配そう', 'holding a small umbrella, looking a little worried and caring'],
  bag:        ['かばんを持っておでかけ', 'walking out with a small bag over its shoulder, cheerful expression'],
  desk:       ['ノートパソコンに向かう', 'working at a small laptop with a focused face'],
  clap:       ['ぱちぱち拍手', 'clapping its hands with sparkling eyes'],
  kotatsu:    ['こたつでぬくぬく', 'snuggled deep inside a Japanese kotatsu table with only the upper body visible, blissful face'],
  mikan:      ['こたつでみかんを食べる', 'sitting at a Japanese kotatsu and peeling a mandarin orange, happy relaxed face'],
  mochi:      ['おもちをびよーん', 'eating a grilled rice cake that stretches out long, surprised delighted face'],
  kimono:     ['着物で新年のごあいさつ', 'wearing a simple Japanese kimono and bowing formally on its knees, gentle smile'],
  scarf:      ['マフラーぐるぐるで寒そう', 'wrapped up in a big fluffy scarf, shivering slightly, rosy nose'],
  cleaning:   ['はたきで大掃除', 'wearing a headscarf and holding a duster, enthusiastic year-end cleaning pose'],
  sunrise:    ['初日の出に手をあわせる', 'putting both palms together with eyes closed, a small simple rising sun beside it'],
  nabe:       ['おなべをかこむ', 'sitting beside a small steaming hot pot, holding chopsticks, excited face'],
  gift:       ['プレゼントをさし出す', 'holding out a small ribboned gift box with both hands, bright smile'],
  blanket:    ['毛布にくるまる', 'wrapped in a blanket like a cocoon with only the face showing, sleepy content smile']
};

/* w = 省スペース向きの横長構図 */
const THEMES = [
  {
    id: 'peek', name: '省スペース × ゆるマスコット', sub: '細長い・ひょっこり。トークの邪魔をしない', size: 'wide', tone: 'bold', color: '#A9B8A0',
    mood: 'gentle, cute, laid-back mascot',
    phrases: [
      ['了解です', 'peekOk'], ['ありがとう', 'peekBow'], ['おはよう', 'peekWave'], ['おつかれさま', 'lieFlat'],
      ['ごめんね', 'peekSorry'], ['いま向かってます', 'runSide'], ['いいね', 'peekSide'], ['おやすみ', 'rollSide'],
      ['ちらっ', 'peekSide'], ['へとへと…', 'crawlTired'], ['よろしくね', 'peekWave'], ['あとで見るね', 'rollSide'], ['助かります', 'peekBow'], ['OK', 'peekOk']
    ],
    titles: ['ひょっこり{c}の省スペース', '{c}のちょこっと省スペース', 'すみっこからひょっこり毎日ことば'],
    en: ['Peekaboo {c} Compact Stickers', 'Small, space-saving stickers of a laid-back {c} peeking into your chat. Easy to use every day.'],
    desc: '{c}が画面のすみからひょっこり。トークの邪魔をしない、細長い省スペースタイプです。',
    tags: ['省スペース', 'ひょっこり', 'ゆるい', '毎日使える']
  },
  {
    id: 'surreal', name: 'ゆるかわ × 脱力・シュール', sub: 'がんばらない。真顔でじわじわくる', size: 'normal', tone: 'line', color: '#C9B79C',
    mood: 'deadpan, surreal, effortless and quietly funny',
    phrases: [
      ['りょ', 'slowNod'], ['無理です', 'faceDown'], ['ありがたい', 'float'], ['おつかれ…', 'melt'],
      ['なるほど', 'blank'], ['えっ', 'shock'], ['おふとんが呼んでる', 'sleep'], ['知らんけど', 'shrug'],
      ['虚無', 'blank'], ['溶けました', 'melt'], ['それな', 'slowNod'], ['ごめんて', 'sorry'], ['いま起きた', 'faceDown'], ['帰りたい', 'float']
    ],
    titles: ['がんばらない{c}', '脱力{c}のシュールな毎日', 'ゆるくて真顔な脱力ことば'],
    en: ['Effortless Deadpan {c}', 'A deadpan {c} that never tries too hard. Quietly funny stickers for lazy everyday chats.'],
    desc: 'がんばらない{c}の、脱力スタンプ。ゆるい真顔で、じわじわくる返事ができます。',
    tags: ['シュール', '脱力', '真顔', 'おもしろい']
  },
  {
    id: 'calm', name: 'くすみカラー × 大人女子', sub: '気づかいが伝わる、やさしい言葉', size: 'normal', tone: 'water', color: '#D4A5A0',
    mood: 'calm, elegant, considerate, muted dusty color palette',
    phrases: [
      ['ありがとうございます', 'thanks'], ['おつかれさまです', 'tea'], ['承知しました', 'okSign'], ['無理しないでね', 'flowers'],
      ['お手すきのときに', 'phone'], ['助かりました', 'bow'], ['楽しみにしてます', 'jump'], ['ゆっくり休んでね', 'sleep'],
      ['大丈夫ですか？', 'umbrella'], ['お気になさらず', 'wave'], ['おめでとう', 'gift'], ['確認しますね', 'think'], ['すてきです', 'clap'], ['気をつけてね', 'umbrella']
    ],
    titles: ['くすみカラーの{c}', '大人の気づかい{c}', 'くすみカラーのやさしい気づかい'],
    en: ['Muted Color {c} for Kind Words', 'A calm {c} in soft muted colors. Polite and caring stickers for friends, family and work.'],
    desc: 'くすみカラーの{c}が、気づかいの言葉をやさしく届けます。お仕事にもお友だちにも。',
    tags: ['大人かわいい', 'くすみカラー', '気づかい', '敬語']
  },
  {
    id: 'winter', name: '年末年始・冬ごもり', sub: '年の瀬のごあいさつと、ぬくぬくの毎日', size: 'normal', tone: 'water', color: '#B8A0A8',
    mood: 'cozy, warm winter and Japanese New Year atmosphere',
    phrases: [
      ['あけましておめでとう', 'kimono'], ['今年もよろしくね', 'bow'], ['よいお年を', 'wave'], ['さむい〜', 'scarf'],
      ['こたつから出られない', 'kotatsu'], ['大掃除中です', 'cleaning'], ['あったかくしてね', 'blanket'], ['お鍋しよ', 'nabe'],
      ['メリークリスマス', 'gift'], ['おもち食べすぎた', 'mochi'], ['みかんどうぞ', 'mikan'], ['いい一年になりますように', 'sunrise'], ['冬ごもり中', 'blanket'], ['おやすみ', 'sleep']
    ],
    titles: ['{c}の年末年始と冬ごもり', 'ぬくぬく{c}の冬ごもり', '年末年始のごあいさつと冬ごもり'],
    en: ['Cozy Winter and New Year {c}', 'A cozy {c} for the year-end holidays, New Year greetings and warm winter days at home.'],
    desc: '{c}と過ごす年末年始。新年のごあいさつから、こたつでぬくぬくの冬の毎日まで使えます。',
    tags: ['冬', '年末年始', 'お正月', 'あいさつ']
  },
  {
    id: 'work', name: 'お仕事 × ていねい返信', sub: '職場のグループにも送りやすい敬語', size: 'normal', tone: 'line', color: '#9DADB5',
    mood: 'polite, friendly and professional office atmosphere',
    phrases: [
      ['承知しました', 'salute'], ['確認いたします', 'desk'], ['おつかれさまです', 'bow'], ['ありがとうございます', 'thanks'],
      ['少々お待ちください', 'phone'], ['完了しました', 'thumbs'], ['申し訳ありません', 'sorry'], ['お先に失礼します', 'bag'],
      ['よろしくお願いします', 'bow'], ['会議中です', 'desk'], ['検討します', 'think'], ['さすがです', 'clap'], ['在宅勤務です', 'desk'], ['休憩します', 'tea']
    ],
    titles: ['お仕事{c}のていねい返信', '{c}の毎日つかえる敬語', '毎日つかえるお仕事ていねい返信'],
    en: ['Polite {c} for Work Chats', 'A friendly {c} with polite phrases for work chats. Clear and easy to read every day.'],
    desc: '{c}がお仕事の連絡をていねいにお手伝い。職場のグループでも使いやすい敬語セットです。',
    tags: ['敬語', '仕事', 'ていねい', 'あいさつ']
  },
  {
    id: 'family', name: '家族 × 毎日の連絡', sub: '帰るコールもごはんも、これひとつ', size: 'normal', tone: 'bold', color: '#D9BE94',
    mood: 'warm, homely, cheerful family life',
    phrases: [
      ['いまから帰るね', 'bag'], ['ごはんなに？', 'think'], ['ついたよ', 'wave'], ['買い物いくよ', 'bag'],
      ['ありがとう', 'thanks'], ['だいすき', 'hug'], ['がんばって', 'cheer'], ['おやすみ', 'sleep'],
      ['迎えにいくね', 'umbrella'], ['ちょっと遅れる', 'sorry'], ['電話して', 'phone'], ['やったー', 'jump'], ['おはよう', 'wave'], ['おいしかった', 'laugh']
    ],
    titles: ['{c}の家族れんらく帳', '毎日つかえる{c}の家族連絡', '毎日つかえる家族のれんらく帳'],
    en: ['Everyday Family Chat {c}', 'A cheerful {c} for everyday family messages: heading home, dinner plans and good night.'],
    desc: '帰るコールやごはんの相談など、{c}が家族の毎日の連絡をあたたかく届けます。',
    tags: ['家族', '連絡', '毎日使える', 'かわいい']
  }
];

/* 自分で追加したセリフに合うポーズを推測する */
const POSE_GUESS = [
  [/ありがと|感謝|助か/, 'thanks'], [/おはよ|こんにちは|こんばんは|やあ|またね|ばいばい|バイバイ/, 'wave'],
  [/おやすみ|ねむ|眠|寝/, 'sleep'], [/ごめん|すみません|申し訳|遅れ/, 'sorry'], [/了解|承知|OK|オッケー|りょ/i, 'okSign'],
  [/おつかれ|お疲れ|休憩|お茶/, 'tea'], [/がんば|頑張|ファイト|応援/, 'cheer'], [/おめでと|祝/, 'gift'],
  [/好き|すき|ぎゅ|会いた/, 'hug'], [/泣|つら|悲/, 'cry'], [/笑|ウケ|w{2,}/, 'laugh'], [/やった|うれし|嬉|楽し/, 'jump'],
  [/寒|さむ/, 'scarf'], [/雨|気をつけ|大丈夫/, 'umbrella'], [/すごい|さすが|すてき|素敵/, 'clap'], [/仕事|会議|作業/, 'desk'],
  [/帰|行く|いく|向か|出発/, 'bag'], [/？|\?|なに|どう/, 'think'], [/無理|だめ|疲れ/, 'faceDown'], [/えっ|まさか|びっくり/, 'shock'], [/お願い|よろしく/, 'bow']
];

/* キャラクター名の英訳（長い語から順に照合する） */
const CHARACTERS = [
  ['オカメインコ', 'cockatiel with round orange cheeks'], ['ハムスター', 'hamster'], ['ハリネズミ', 'hedgehog'], ['シマエナガ', 'long-tailed tit, a tiny fluffy white bird'],
  ['カワウソ', 'otter'], ['レッサーパンダ', 'red panda'], ['ペンギン', 'penguin'], ['アザラシ', 'baby seal'], ['フクロウ', 'owl'], ['しろくま', 'polar bear'], ['シロクマ', 'polar bear'],
  ['ひよこ', 'chick'], ['ヒヨコ', 'chick'], ['黒猫', 'black cat'], ['黒ねこ', 'black cat'], ['三毛猫', 'calico cat'], ['ねこ', 'cat'], ['ネコ', 'cat'], ['猫', 'cat'],
  ['柴犬', 'Shiba Inu dog'], ['しばいぬ', 'Shiba Inu dog'], ['いぬ', 'dog'], ['イヌ', 'dog'], ['犬', 'dog'], ['うさぎ', 'rabbit'], ['ウサギ', 'rabbit'], ['パンダ', 'panda'], ['くま', 'bear'], ['クマ', 'bear'], ['熊', 'bear'],
  ['インコ', 'parakeet'], ['かえる', 'frog'], ['カエル', 'frog'], ['きつね', 'fox'], ['キツネ', 'fox'], ['たぬき', 'raccoon dog (tanuki)'], ['タヌキ', 'raccoon dog (tanuki)'], ['ひつじ', 'sheep'], ['羊', 'sheep'],
  ['女の子', 'girl'], ['男の子', 'boy'], ['おばあちゃん', 'grandmother'], ['おじいちゃん', 'grandfather'], ['お母さん', 'mother'], ['お父さん', 'father'], ['赤ちゃん', 'baby'], ['女性', 'young woman'], ['男性', 'young man'],
  ['おばけ', 'friendly little ghost'], ['恐竜', 'baby dinosaur'], ['おもち', 'round rice-cake mascot'], ['もち', 'round rice-cake mascot']
];
const CHARACTER_CHIPS = ['ひよこ', 'ねこ', 'うさぎ', '柴犬', 'くま', 'オカメインコ', 'シマエナガ', '女の子'];

const TONES = [
  { id: 'water', name: 'くすみ水彩・細線', sub: 'やわらかく上品に', en: 'soft muted watercolor style with delicate thin outlines, dusty desaturated pastel colors, gentle hand-painted texture inside the character only' },
  { id: 'bold', name: 'ゆるかわ手描き太線', sub: '小さくても見やすい', en: 'cute loose hand-drawn doodle style with thick slightly wobbly dark brown outlines, flat simple colors, rounded chubby proportions' },
  { id: 'line', name: 'シンプル線画', sub: 'すっきりシュールに', en: 'minimal clean line-art style with uniform dark brown lines, almost no shading, one or two flat accent colors' }
];

/* 書体は端末に入っているものだけを使う */
const FONTS = [
  { id: 'maru', name: '丸ゴシック', css: '"Hiragino Maru Gothic ProN","HGMaruGothicMPRO","HG丸ｺﾞｼｯｸM-PRO"', fb: 'sans-serif' },
  { id: 'gothic', name: 'ゴシック', css: '"Hiragino Sans","BIZ UDPGothic","Yu Gothic","Meiryo","Noto Sans CJK JP"', fb: 'sans-serif' },
  { id: 'mincho', name: '明朝', css: '"Hiragino Mincho ProN","BIZ UDPMincho","Yu Mincho","YuMincho","Noto Serif CJK JP"', fb: 'serif' },
  { id: 'kai', name: '楷書体', css: '"HGSeikaishotaiPRO","HG正楷書体-PRO","Klee","YuKyokasho","UD Digi Kyokasho N","UD Digi Kyokasho NP","UD Digi Kyokasho N-B","UD デジタル 教科書体 N"', fb: 'serif' }
];
const TEXT_COLORS = [['#4A3B32', 'こげ茶'], ['#33312E', 'チャコール'], ['#5F7360', 'セージ'], ['#B5706C', 'ダスティピンク'], ['#5B6F86', 'くすみブルー'], ['#B07A3C', 'キャメル']];

const SIZES = {
  normal: { name: '通常', w: 370, h: 320 },
  wide: { name: '省スペース', w: 370, h: 180 },
  slim: { name: 'さらに細長い', w: 370, h: 130 }
};

const TAG_RULES = [
  [/ありがと|感謝|助か/, 'ありがとう'], [/おはよ/, 'おはよう'], [/おやすみ|ゆっくり休/, 'おやすみ'], [/おつかれ|お疲れ/, 'おつかれさま'],
  [/ごめん|申し訳|すみません/, 'ごめんなさい'], [/了解|承知|OK|りょ/i, '了解'], [/おめでと/, 'お祝い'], [/がんば|応援/, '応援'], [/よろしく/, 'よろしく'],
  [/すき|好き/, '大好き'], [/帰|向か|つい/, '移動・帰宅'], [/無理しない|大丈夫|気をつけ|あったかく/, '心配・気づかい'], [/ごはん|食べ|鍋|おもち/, '食事'], [/さむ|寒|こたつ/, '寒い']
];

const CHECKS = [
  { id: 'count', label: '8個そろっている', auto: true },
  { id: 'alpha', label: '背景が透過されている', auto: true },
  { id: 'png', label: 'PNG形式・偶数ピクセル・1枚1MB以下', auto: true },
  { id: 'length', label: 'タイトルと説明文が文字数内におさまっている', auto: true },
  { id: 'read', label: '3種類のトーク背景で、文字がはっきり読める' },
  { id: 'typo', label: 'セリフと絵に、誤字・文字化け・不自然な部分がない' },
  { id: 'right', label: '著作権・肖像権に問題がない（既存キャラや有名人に似ていない）' },
  { id: 'ai', label: '画像にAIを使ったので、販売情報の「AIの使用」を正しく設定した' }
];

/* 2行にするときの自然な区切り。ここにない言葉はブラウザの単語判定で分ける */
const BREAKS = [
  'おつかれ|さま', 'ありがとう|ございます', 'いま|向かってます', 'おふとんが|呼んでる', '無理|しないでね', 'お手すきの|ときに', '楽しみに|してます',
  'ゆっくり|休んでね', '大丈夫|ですか', 'お気に|なさらず', '確認|しますね', '気を|つけてね', 'あけまして|おめでとう', '今年も|よろしくね', 'よい|お年を',
  'こたつから|出られない', '大掃除中|です', 'あったかく|してね', 'メリー|クリスマス', 'おもち|食べすぎた', 'みかん|どうぞ', 'いい一年に|なりますように', '承知|しました',
  '確認|いたします', '少々|お待ちください', '完了|しました', '申し訳|ありません', 'お先に|失礼します', 'よろしく|お願いします', 'いまから|帰るね', 'ごはん|なに',
  '買い物|いくよ', '迎えに|いくね', 'ちょっと|遅れる', 'おいし|かった', '助かり|ました', 'おめでとう|ございます', 'おはよう|ございます'
];
