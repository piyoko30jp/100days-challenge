/* =====================================================================
   福、詰めました。｜全国おせち三段重　具材データ

   ■ 具材の追加方法
   1. 下の OSECHI_ITEMS に1つ書き足す（項目は次のとおり）
        id               英数字の名前（重複しないこと。図鑑の記録に使うので後から変えない）
        name             表記
        reading          ひらがな読み（漢字の上に自動でふりがなが付く）
        ruby             省略可。ふりがなの自動の分かれ方がおかしいときだけ、手で書く
        color            red / yellow / white / black / green
        recommendedTier  1（一の重） / 2（二の重） / 3（三の重）
        alsoOk           省略可。家庭や地域によって入れる、ほかの段（例：[1]）
        region           OSECHI_REGIONS の id
        area             省略可。くわしい土地の名前
        luck             money / health / work / family / study / guard
        meaning          縁起の意味
        mitate           省略可。true にすると「縁起は道場の見立て」と表示する
        trivia           ひとことマメ知識
   2. 絵を付けるなら OSECHI_ART に同じ id で 64×64 の SVG を足す（無くても動く）
   文章の中では {漢字|かんじ} と書くと、ふりがなになる。
   ===================================================================== */

const OSECHI_REGIONS = [
  { id: 'teiban',  name: '全国定番',     short: '定番' },
  { id: 'kita',    name: '北海道・東北', short: '北海道・東北' },
  { id: 'kanto',   name: '関東・甲信越', short: '関東・甲信越' },
  { id: 'kansai',  name: '関西・中部',   short: '関西・中部' },
  { id: 'chushi',  name: '中国・四国',   short: '中国・四国' },
  { id: 'kyushu',  name: '九州・沖縄',   short: '九州・沖縄' },
];

const OSECHI_TIERS = [
  { no: 1, name: '一の重', reading: 'いちのじゅう', title: '{祝|いわ}い{肴|ざかな}・{口取|くちと}り', note: '甘いものや祝い肴' },
  { no: 2, name: '二の重', reading: 'にのじゅう',   title: '{焼|や}き{物|もの}・{酢|す}の{物|もの}', note: '海の幸とさっぱり味' },
  { no: 3, name: '三の重', reading: 'さんのじゅう', title: '{煮物|にもの}・{山|やま}の{幸|さち}', note: '根菜などの煮しめ' },
];

const OSECHI_COLORS = {
  red:    { name: '赤', hex: '#d6402b' },
  yellow: { name: '黄', hex: '#eeb422' },
  white:  { name: '白', hex: '#fffdf6' },
  black:  { name: '黒', hex: '#33291f' },
  green:  { name: '緑', hex: '#5a8f3c' },
};

const OSECHI_LUCKS = {
  money:  { name: '金運',   text: '入ってくるお金を、上手に育てられる年。' },
  health: { name: '健康運', text: '体をいたわるほど、元気が長続きする年。' },
  work:   { name: '仕事運', text: 'こつこつ続けたことが、実を結ぶ年。' },
  family: { name: '家庭運', text: '人が集まり、にぎやかに笑う年。' },
  study:  { name: '学業運', text: '新しく学んだことが、すぐ役に立つ年。' },
  guard:  { name: '厄除け', text: '困りごとが、するりと避けていく年。' },
};

const OSECHI_ITEMS = [
  /* ---------- 王道・定番（一の重） ---------- */
  { id: 'kuromame', name: '黒豆', reading: 'くろまめ', color: 'black', recommendedTier: 1, region: 'teiban', luck: 'health',
    meaning: 'まめに（元気に）働き、まめに暮らせますように。',
    trivia: '関西はふっくら丸く、つややかに煮るのが好まれる。関東では昔、わざとしわを寄せて「しわが寄るまで長生き」と願う煮方もあった。' },
  { id: 'kazunoko', name: '数の子', reading: 'かずのこ', color: 'yellow', recommendedTier: 1, region: 'teiban', luck: 'family',
    meaning: 'たくさんの卵から、{子孫繁栄|しそんはんえい}。',
    trivia: 'ニシンの卵。ニシンに「{二親|にしん}」の字を当てて、両親の健在も願う。' },
  { id: 'tazukuri', name: '田作り', reading: 'たづくり', color: 'black', recommendedTier: 1, region: 'teiban', luck: 'work',
    meaning: '{五穀豊穣|ごこくほうじょう}。仕事の実りを願う。',
    trivia: '小さなカタクチイワシを干して{甘辛|あまから}くからめたもの。昔イワシを田の{肥料|ひりょう}にしたら豊作になったのが名の由来。「ごまめ」とも呼ぶ。' },
  { id: 'datemaki', name: '伊達巻', reading: 'だてまき', color: 'yellow', recommendedTier: 1, region: 'teiban', luck: 'study',
    meaning: '{巻物|まきもの}に似た形から、学問や文化が身につく。',
    trivia: '魚のすり身と卵を焼いて巻いたもの。名の由来は「{伊達|だて}＝しゃれた、華やか」からなど、いくつもの説がある。' },
  { id: 'kamaboko', name: '紅白かまぼこ', reading: 'こうはくかまぼこ', color: 'red', recommendedTier: 1, region: 'teiban', luck: 'guard',
    meaning: '赤は{魔除|まよ}け、白は清らかさ。',
    trivia: '半円の形が初日の出に似ていることから、おめでたい席に欠かせない。' },
  { id: 'kurikinton', name: '栗きんとん', reading: 'くりきんとん', color: 'yellow', recommendedTier: 1, region: 'teiban', luck: 'money',
    meaning: '{黄金|こがね}色の{財宝|ざいほう}で、金運上昇。',
    trivia: '漢字では「{金団|きんとん}」。{岐阜|ぎふ}県{東濃|とうのう}の「栗きんとん」は、栗を茶巾でしぼった別の和菓子。' },
  { id: 'ginnan', name: '銀杏の松葉刺し', reading: 'ぎんなんのまつばざし', color: 'green', recommendedTier: 1, region: 'teiban', luck: 'health',
    meaning: '長く生きるイチョウと、一年中緑の松で、長寿を願う。',
    trivia: 'さっとゆでた銀杏は{翡翠|ひすい}のような緑色になる。松葉に刺して、重箱のいろどりに添える。' },

  /* ---------- 王道・定番（二の重） ---------- */
  { id: 'ebi', name: '海老', reading: 'えび', color: 'red', recommendedTier: 2, region: 'teiban', luck: 'health',
    meaning: '腰が曲がるまで、元気で長生き。',
    trivia: '長いひげと曲がった腰をお年寄りに見立てた。{脱皮|だっぴ}をくり返すので「生まれ変わる」しるしとも言われる。' },
  { id: 'buri', name: '鰤の照り焼き', reading: 'ぶりのてりやき', color: 'black', recommendedTier: 2, region: 'teiban', luck: 'work',
    meaning: '{出世魚|しゅっせうお}にあやかって、{立身出世|りっしんしゅっせ}。',
    trivia: '育つにつれて名前が変わる。関東ではワカシ→イナダ→ワラサ→ブリ、関西ではツバス→ハマチ→メジロ→ブリ。' },
  { id: 'namasu', name: '紅白なます', reading: 'こうはくなます', color: 'white', recommendedTier: 2, region: 'teiban', luck: 'family',
    meaning: '{水引|みずひき}に見立てて、家族の平和を願う。',
    trivia: '大根と人参の酢の物。昔は生の魚を使ったことから「なます」の名がついた。' },
  { id: 'kikkakabu', name: '菊花かぶ', reading: 'きっかかぶ', color: 'white', recommendedTier: 2, region: 'teiban', luck: 'health',
    meaning: '菊は長寿と{邪気払|じゃきばら}いのしるし。',
    trivia: 'かぶに細かく切り目を入れて甘酢につけると、花のように開く。冬が旬のかぶを、おめでたい菊の姿に仕立てたもの。' },
  { id: 'jabara', name: '蛇腹胡瓜', reading: 'じゃばらきゅうり', color: 'green', recommendedTier: 2, region: 'teiban', luck: 'guard', mitate: true,
    meaning: '節が続く形に、良いことが長く続くように。',
    trivia: '両側から斜めに細かく切り込みを入れる{飾|かざ}り切り。じゃばらのように伸び、甘酢がよくしみる。' },

  /* ---------- 王道・定番（三の重） ---------- */
  { id: 'chikuzenni', name: '筑前煮', reading: 'ちくぜんに', color: 'black', recommendedTier: 3, region: 'teiban', luck: 'family',
    meaning: 'いろいろな具をひとつの{鍋|なべ}で煮て、家族が仲良く。',
    trivia: '名は福岡県の昔の国名「{筑前|ちくぜん}」から。具を先に油で{炒|いた}めてから煮るのが、「{煮|に}しめ」とのちがい。' },
  { id: 'kuwai', name: '慈姑', reading: 'くわい', color: 'green', recommendedTier: 3, region: 'teiban', luck: 'work',
    meaning: '大きな芽が出る。「めでたい」にも通じ、出世を願う。',
    trivia: '広島県{福山|ふくやま}市は日本有数の産地。芽を折らないように、ていねいに皮をむいて煮る。' },
  { id: 'renkon', name: '蓮根', reading: 'れんこん', color: 'white', recommendedTier: 3, region: 'teiban', luck: 'work',
    meaning: '穴の向こうがよく見えて、先の見通しが良い。',
    trivia: '酢を入れた湯でゆでると白く仕上がる。甘酢につけた「{酢蓮|すばす}」なら、酢の物として詰めることも。', alsoOk: [2] },
  { id: 'satoimo', name: '里芋', reading: 'さといも', color: 'white', recommendedTier: 3, region: 'teiban', luck: 'family',
    meaning: '親芋に子芋がたくさん付くことから、{子宝|こだから}と子孫繁栄。',
    trivia: '六角形にむくのは、長寿の{亀|かめ}の{甲羅|こうら}に見立てた「六方むき」。' },
  { id: 'umeninjin', name: '梅花人参', reading: 'ばいかにんじん', color: 'red', recommendedTier: 3, region: 'teiban', luck: 'family',
    meaning: '花のあとに必ず実がなる梅にあやかり、良い縁が実る。',
    trivia: '花びらに切り込みを入れて、ななめにそぐと「ねじり梅」になる。関西では色の{濃|こ}い{金時|きんとき}人参もよく使う。' },
  { id: 'takenoko', name: '筍の含め煮', reading: 'たけのこのふくめに', ruby: '{筍|たけのこ}の{含|ふく}め{煮|に}', color: 'yellow', recommendedTier: 3, region: 'teiban', luck: 'study',
    meaning: 'まっすぐぐんぐん伸びて、すこやかに成長。',
    trivia: '竹は成長がとても早く、1日に1m以上伸びた記録もある。切り口の白い粒は、うまみ成分のチロシン。' },
  { id: 'kobumaki', name: '昆布巻き', reading: 'こぶまき', color: 'black', recommendedTier: 3, alsoOk: [1, 2], region: 'teiban', luck: 'family',
    meaning: '「よろこぶ」の語呂合わせで、喜びの多い一年に。',
    trivia: '中身はニシンや{鮭|さけ}、ごぼうなど土地でさまざま。入れる段も家庭によって分かれるので、この道場ではどの段でも正解。' },
  { id: 'fuki', name: '蕗の青煮', reading: 'ふきのあおに', color: 'green', recommendedTier: 3, region: 'teiban', luck: 'money',
    meaning: '「{富貴|ふき}」の字を当てて、豊かさを願う。',
    trivia: '「青煮」は緑色を残して煮ること。{煮汁|にじる}と蕗を別々に冷ましてから合わせると、色あざやかに仕上がる。' },

  /* ---------- 北海道・東北 ---------- */
  { id: 'hizunamasu', name: '氷頭なます', reading: 'ひずなます', color: 'white', recommendedTier: 2, region: 'kita', area: '北海道・東北の鮭どころ', luck: 'guard', mitate: true,
    meaning: '頭から尾まで大切に使い、一年の{災|わざわ}いを{避|さ}ける（鮭）。',
    trivia: '「氷頭」は鮭の鼻先の{軟骨|なんこつ}のこと。氷のように透き通るのが名の由来。薄く切って、大根と甘酢であえる。' },
  { id: 'matsumaezuke', name: '松前漬け', reading: 'まつまえづけ', color: 'black', recommendedTier: 1, region: 'kita', area: '北海道・松前', luck: 'family',
    meaning: '数の子で子孫繁栄、昆布で「よろこぶ」。',
    trivia: 'するめと昆布を細く切り、数の子と{醤油|しょうゆ}だれに漬ける。昆布の粘りが決め手。名は昔の{松前藩|まつまえはん}から。' },
  { id: 'izushi', name: '鮭の飯寿司', reading: 'さけのいずし', color: 'red', recommendedTier: 2, region: 'kita', area: '北海道・東北', luck: 'health', mitate: true,
    meaning: 'じっくり寝かせた味のように、{年輪|ねんりん}を重ねる。',
    trivia: '魚とご飯、野菜、{麹|こうじ}を漬けて乳酸{発酵|はっこう}させる冬の{保存食|ほぞんしょく}。鮭のほか、ホッケやハタハタでも作る。' },
  { id: 'kuchitorigashi', name: '口取り菓子', reading: 'くちとりがし', color: 'red', recommendedTier: 1, region: 'kita', area: '北海道', luck: 'guard',
    meaning: '鯛や海老、松竹梅など、縁起物の姿をそのままお菓子に。',
    trivia: '北海道の年末の楽しみ。{白餡|しろあん}の{練|ね}り{切|き}りなどで鯛や海老をかたどる。見た目は魚なのに、食べると甘い。' },
  { id: 'hitashimame', name: 'ひたし豆', reading: 'ひたしまめ', color: 'green', recommendedTier: 1, region: 'kita', area: '宮城・山形・福島など', luck: 'health', mitate: true,
    meaning: '黒豆と同じく「まめ」に暮らせますように。',
    trivia: '{青大豆|あおだいず}をゆでて、だし醤油にひたす。新潟や長野でもおせちに入り、数の子を合わせた「数の子豆」も人気。' },
  { id: 'kikuohitashi', name: '食用菊の酢の物', reading: 'しょくようぎくのすのもの', color: 'yellow', recommendedTier: 2, region: 'kita', area: '青森・山形', luck: 'health',
    meaning: '菊は長寿の花。長生きを願う。',
    trivia: '青森の黄菊「{阿房宮|あぼうきゅう}」や、山形の紫の「もってのほか」が有名。ゆでるときに酢を入れると色がさえる。' },
  { id: 'yurine', name: '百合根きんとん', reading: 'ゆりねきんとん', color: 'white', recommendedTier: 1, region: 'kita', area: '北海道', luck: 'family',
    meaning: '花びらのように重なる姿に、仲良く{和合|わごう}を願う。',
    trivia: '百合根はほとんどが北海道産。畑を替えながら何年もかけて育てる。ほくほくとした、やさしい甘み。' },

  /* ---------- 関東・甲信越 ---------- */
  { id: 'nishikitamago', name: '錦玉子', reading: 'にしきたまご', color: 'yellow', recommendedTier: 1, region: 'kanto', area: '関東をはじめ全国で', luck: 'money',
    meaning: '黄身と白身を金と銀に見立てて、財宝を願う。',
    trivia: '「二色」と「{錦|にしき}」をかけた名前。白身と黄身を別々に{裏|うら}ごしして重ね、蒸して作る。今では全国で親しまれている。' },
  { id: 'chorogi', name: '長老喜', reading: 'ちょろぎ', color: 'red', recommendedTier: 1, region: 'kanto', area: '関東をはじめ全国で', luck: 'health',
    meaning: '「長老が喜ぶ」と書いて、長寿を願う。',
    trivia: 'シソ科の植物の、地下にできるくるくるした部分。{梅酢|うめず}で赤く染め、黒豆に添えることが多い。{大分|おおいた}県{竹田|たけた}市などが産地。' },
  { id: 'kohada', name: '小肌の粟漬け', reading: 'こはだのあわづけ', color: 'yellow', recommendedTier: 2, region: 'kanto', area: '東京など', luck: 'work',
    meaning: '出世魚のコハダで出世、黄色い{粟|あわ}で五穀豊穣。',
    trivia: 'シンコ→コハダ→ナカズミ→コノシロと名が変わる出世魚。クチナシで黄色く染めた粟と、酢で漬ける。' },
  { id: 'koiumani', name: '鯉のうま煮', reading: 'こいのうまに', color: 'black', recommendedTier: 3, region: 'kanto', area: '長野・佐久', luck: 'work',
    meaning: '滝をのぼって{龍|りゅう}になる鯉の話から、出世を願う。',
    trivia: '海から遠い信州では、鯉がごちそう。{佐久|さく}の鯉が有名で、{輪切|わぎ}りをこっくりと甘辛く煮る。' },

  /* ---------- 関西・中部 ---------- */
  { id: 'tatakigobo', name: '敲き牛蒡', reading: 'たたきごぼう', color: 'black', recommendedTier: 3, alsoOk: [1], region: 'kansai', area: '関西', luck: 'family',
    meaning: '地中に深く根を張る牛蒡のように、家がしっかり続く。',
    trivia: '関西では、黒豆・数の子とならぶ「祝い肴三種」のひとつ（関東は田作り）。そのため一の重に入れても正解。たたいて身を「開く」のも、運が開けるしるし。' },
  { id: 'boudara', name: '棒鱈の甘煮', reading: 'ぼうだらのうまに', color: 'black', recommendedTier: 3, region: 'kansai', area: '京都', luck: 'health',
    meaning: '「たらふく」食べられますように。',
    trivia: 'カチカチに干したマダラを、何日も水で{戻|もど}してからゆっくり煮る。海老芋と{炊|た}いた「いもぼう」は京都の名物。' },
  { id: 'iwaidai', name: '祝い鯛', reading: 'いわいだい', color: 'red', recommendedTier: 2, region: 'kansai', area: '京都・大阪', luck: 'guard',
    meaning: '「めでたい」の語呂合わせ。お祝いの魚の王様。',
    trivia: '京都や大阪には、三が日は{箸|はし}をつけずに飾っておく「にらみ鯛」の{風習|ふうしゅう}がある。' },
  { id: 'kodai', name: '小鯛の笹漬け', reading: 'こだいのささづけ', color: 'red', recommendedTier: 2, region: 'kansai', area: '福井・若狭', luck: 'guard',
    meaning: '小さくても「めでたい」。笹で清らかに。',
    trivia: '{若狭|わかさ}湾でとれるレンコダイ（キダイ）を三枚におろし、塩と酢でしめて笹の葉と小さな{樽|たる}に詰める。福井県{小浜|おばま}の名産。' },

  /* ---------- 中国・四国 ---------- */
  { id: 'kaki', name: '焼き牡蠣', reading: 'やきがき', color: 'black', recommendedTier: 2, region: 'chushi', area: '広島', luck: 'money', mitate: true,
    meaning: '福を「かき」寄せて、金運を呼ぶ。',
    trivia: '広島県は牡蠣の生産量が日本一。寒い冬は身がふくらんで、お正月のころがおいしい時期。' },
  { id: 'anago', name: '焼き穴子', reading: 'やきあなご', color: 'black', recommendedTier: 2, region: 'chushi', area: '広島・瀬戸内', luck: 'health', mitate: true,
    meaning: '長い姿にあやかって、長寿を願う。',
    trivia: '{瀬戸内|せとうち}の味。広島の{宮島|みやじま}口では、焼いた穴子を敷きつめた「あなごめし」が名物。' },
  { id: 'anmochi', name: 'あん餅', reading: 'あんもち', color: 'white', recommendedTier: 1, region: 'chushi', area: '香川', luck: 'family', mitate: true,
    meaning: '年に一度のとびきりの甘さを、家族で分かち合う。',
    trivia: '香川のお{雑煮|ぞうに}は、白{味噌|みそ}にあん入りの丸餅。ふだんは重箱ではなくお{椀|わん}の主役で、一の重に詰めるのは当道場の{趣向|しゅこう}。' },
  { id: 'akagai', name: '赤貝の煮付け', reading: 'あかがいのにつけ', color: 'red', recommendedTier: 3, region: 'chushi', area: '島根・松江', luck: 'money', mitate: true,
    meaning: '閉じた貝が開くように、運が開ける。',
    trivia: '松江あたりで「赤貝」と呼ぶのは、サルボウガイのこと。{中海|なかうみ}の味として、お正月のおせちに欠かせない。' },
  { id: 'yuzugama', name: '柚子釜', reading: 'ゆずがま', color: 'yellow', recommendedTier: 2, region: 'chushi', area: '高知・徳島の柚子で', luck: 'money', mitate: true,
    meaning: '「{融通|ゆうずう}」がきいて、お金も物事もよく回る。',
    trivia: '柚子の中身をくりぬいて器にし、なますなどを盛る。{高知|こうち}県は柚子の生産量が日本一。' },
  { id: 'hiroshimana', name: '広島菜漬', reading: 'ひろしまなづけ', color: 'green', recommendedTier: 2, region: 'chushi', area: '広島', luck: 'health', mitate: true,
    meaning: '冬に青々と育つ力をもらい、一年をすこやかに。',
    trivia: '{野沢菜|のざわな}・{高菜|たかな}とならぶ「日本三大漬け{菜|な}」のひとつ。ごちそうの合間の、さっぱりした{箸休|はしやす}めに。' },

  /* ---------- 九州・沖縄 ---------- */
  { id: 'karashirenkon', name: 'からし蓮根', reading: 'からしれんこん', color: 'yellow', recommendedTier: 3, region: 'kyushu', area: '熊本', luck: 'work',
    meaning: '穴の向こうを見通して、先の明るい一年に。',
    trivia: '蓮根の穴にからし味噌を詰め、黄色い{衣|ころも}で揚げる。熊本{藩主|はんしゅ}の{細川|ほそかわ}家に{献上|けんじょう}されたと伝わる。' },
  { id: 'gameni', name: 'がめ煮', reading: 'がめに', color: 'red', recommendedTier: 3, region: 'kyushu', area: '福岡', luck: 'family',
    meaning: 'いろいろな具を「がめくり込んで」、みんなで円満に。',
    trivia: '福岡でのお正月の定番で、筑前煮のもとになった料理。名は博多の言葉「がめくり込む（寄せ集める）」からとも、昔スッポン（がめ）を使ったからとも。' },
  { id: 'konbuirichi', name: '昆布イリチー', reading: 'こんぶいりちー', color: 'green', recommendedTier: 3, region: 'kyushu', area: '沖縄', luck: 'family',
    meaning: '「よろこぶ」昆布で、お祝いの席を楽しく。',
    trivia: '沖縄では「クーブイリチー」と呼ぶ。{千切|せんぎ}り昆布を{豚肉|ぶたにく}やこんにゃくと{炒|いた}め煮にする、お祝いの日の料理。' },
  { id: 'benisashi', name: '紅さしの南蛮漬け', reading: 'べにさしのなんばんづけ', color: 'red', recommendedTier: 2, region: 'kyushu', area: '長崎', luck: 'guard',
    meaning: 'おめでたい紅色の魚で、一年を晴れやかに。',
    trivia: '「紅さし」は{体長|たいちょう}15cmほどの赤い小魚、ヒメジのこと。南蛮はポルトガルやスペインを指し、{交易|こうえき}の町らしい一品。' },
];

/* =====================================================================
   具材の絵（viewBox 0 0 64 64）
   ===================================================================== */
const OSECHI_ART = (() => {
  const c = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
  const e = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`;
  const p = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
  const l = (d, s, w = 2, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const r = (x, y, w, h, q, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${o}/>`;
  const g = (t, s) => `<g transform="${t}">${s}</g>`;
  const many = (list, fn) => list.map((v, i) => fn(...v, i)).join('');
  const shadow = e(32, 54, 23, 4, '#5a3a1c', 'opacity=".16"');
  // うつわ（汁気のあるもの用）
  const bowl = (rim, body) => p('M7 34h50c0 14-10 22-25 22S7 48 7 34z', body) + e(32, 34, 25, 9, rim);
  const flower = (x, y, s, f, mid) => g(`translate(${x} ${y}) scale(${s})`,
    [0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-8" r="7.4" fill="${f}" transform="rotate(${a})"/>`).join('') + c(0, 0, 6, f) + mid);
  const petals = (n, len, w, f, o = '') => Array.from({ length: n }, (_, i) =>
    `<ellipse cx="0" cy="${-len}" rx="${w}" ry="${len * 0.72}" fill="${f}" transform="rotate(${(360 / n) * i})" ${o}/>`).join('');
  const lotus = (x, y, R, f, edge, hole) => c(x, y, R, edge) + c(x, y, R - 2, f) + c(x, y, R * 0.15, hole) +
    [0, 51, 103, 154, 206, 257, 309].map((a) => `<ellipse cx="${x}" cy="${y - R * 0.56}" rx="${R * 0.15}" ry="${R * 0.21}" fill="${hole}" transform="rotate(${a} ${x} ${y})"/>`).join('');
  const fish = (body, belly, dark) =>
    p('M46 32c5-3 8-9 13-11-2 7-2 15 0 23-5-2-8-8-13-11z', dark) +
    p('M5 34c7-13 20-18 32-14 6 2 10 7 13 13-4 7-9 12-17 13C21 48 11 43 5 34z', body) +
    p('M8 37c9 5 25 7 38 0-4 6-8 8-13 9-10 2-19-2-25-9z', belly) +
    p('M20 21c4-7 13-9 20-5l-2 5z', dark) + l('M19 25c4 6 4 12 0 18', dark, 1.6) + c(13, 31, 2.6, '#fff') + c(13, 31, 1.4, '#231a14');

  return {
    kuromame: bowl('#8e2418', '#c43a26') + many([[20,30],[31,28],[43,30],[25,36],[37,36],[31,33],[14,34],[49,35]], (x, y) => c(x, y, 6.4, '#211a1c') + e(x - 2, y - 2.4, 2, 1.3, '#fff', 'opacity=".75"')) + p('M44 23l4-3 3 3-3 3z', '#f2c84b'),
    kazunoko: shadow + many([[14,40,-14],[26,27,-8],[34,42,-10]], (x, y, a) => g(`translate(${x} ${y}) rotate(${a})`, p('M-8 0C-6-9 14-12 24-3c1 6-8 11-19 11C-3 8-9 5-8 0z', '#f0b92e') + p('M-5 0C-2-6 12-8 20-3-1-3-4 1-5 0z', '#fbdd77') + many([[-2,3],[3,4],[8,4],[13,3],[4,0],[10,0],[16,0]], (a1, b1) => c(a1, b1, .9, '#c98a14')))) + l('M24 20c5-3 9 2 14-1M28 16c4 1 8-2 12 1', '#b9774a', 2),
    tazukuri: shadow + many([[8,24,8],[12,34,-6],[7,44,4]], (x, y, a) => g(`translate(${x} ${y}) rotate(${a})`, p('M0 0c8-7 26-7 36-1l9-5-2 6 2 6-9-4C26 7 8 7 0 0z', '#5a4030') + p('M4 1c9 4 22 4 31 0', 'none', 'stroke="#c8b49b" stroke-width="2"') + c(5, -1, 1.5, '#fff') + c(5, -1, .8, '#111') + l('M14-3c6-2 12-2 17 0', '#a9744a', 1.4))) + many([[22,29],[36,27],[30,39],[42,43],[24,47],[46,33]], (x, y) => e(x, y, 1.5, 1, '#fbe9bf')),
    datemaki: shadow + many([[24,30,20]], (x, y, q) => c(x + 9, y + 6, q, '#a9641f') + c(x + 5, y + 3, q, '#c98330') + c(x + 5, y + 3, q - 2.5, '#fbd75a') + l('M29 33c0-3 5-3 5 1s-7 7-11 2 0-14 8-13 13 9 9 17-14 10-20 5', '#c47d25', 2.6)) + many([[17,19],[41,23],[39,45]], (x, y) => c(x, y, 1.4, '#fff3b8')),
    kamaboko: shadow + r(6, 46, 52, 6, 2, '#d8b27a') + p('M36 46c0-24 22-24 22 0z', '#f2f0ea') + p('M39 46c0-18 16-18 16 0z', '#fff') + p('M6 46C6 13 42 13 42 46z', '#df4a3c') + p('M11 46c0-24 26-24 26 0z', '#fffaf4') + l('M18 38c0-9 12-9 12 0', '#f3c9bf', 2),
    kurikinton: shadow + p('M8 47c-2-9 6-11 7-17 2-8 10-7 15-12 7 2 13 5 15 12 8 3 13 9 10 17-10 7-37 7-47 0z', '#efad1f') + p('M14 44c4-6 9-4 12-9M36 45c5-1 8-5 13-4', 'none', 'stroke="#fbd968" stroke-width="3" stroke-linecap="round"') + many([[23,28],[40,31],[31,41]], (x, y) => p(`M${x - 8} ${y + 3}c0-7 5-10 8-12 4 2 8 6 8 12-4 5-12 5-16 0z`, '#ffd64a') + l(`M${x - 4} ${y}c1-3 3-4 4-5`, '#fff2b0', 1.8)),
    ginnan: shadow + many([[12,0],[0,14]], (dx, dy) => g(`translate(${dx} ${dy})`, l('M8 38L44 8M8 38L48 12', '#2f6b35', 1.8) + c(8, 38, 2.4, '#8a5a2c') + many([[18,29],[27,22],[36,15]], (x, y) => g(`rotate(-38 ${x} ${y})`, e(x, y, 6.6, 5.4, '#8dba3a') + e(x - 1.5, y - 1.8, 2.6, 1.4, '#dceda0'))))),

    ebi: shadow + l('M15 20C8 10 16 5 30 6M16 22C4 18 5 8 18 3', '#c9341f', 1.7) + p('M14 18c14-9 38-4 41 14 2 13-9 21-22 20 9-5 12-12 7-18-6-6-18-1-25-6-4-3-4-7-1-10z', '#e5492f') + l('M29 15c1 5 0 9-2 13M38 17c0 5-1 8-4 12M47 23c-3 3-5 6-8 8M52 34c-4-1-7 0-11 1M48 44c-3-2-5-4-8-4', '#ffd8c6', 2.6) + p('M34 52c-7 6-15 6-19 2 5 0 8-2 9-5 3 3 6 3 10 3z', '#c9341f') + c(18, 21, 2, '#231a14') + l('M22 30l-3 7M28 30l-1 7M34 31l1 6', '#c9341f', 1.8),
    buri: shadow + p('M8 30c9-13 33-18 46-9 5 9 0 21-7 27-14 3-31 0-37-6-3-4-4-8-2-12z', '#4b2c18') + p('M10 28c10-11 31-15 43-7 2 5 1 10-1 14-13 5-32 4-42-1-1-2-1-4 0-6z', '#8a4a20') + l('M17 27c3 2 4 5 3 8M27 22c3 4 4 9 3 14M38 20c3 4 4 10 2 16', '#c9803c', 2.2) + p('M18 23c9-6 21-7 30-4', 'none', 'stroke="#ffd9a0" stroke-width="2.4" stroke-linecap="round" opacity=".8"') + c(50, 47, 6, '#f7dfa8') + l('M46 45l8 3M47 49l6-5', '#e2b867', 1.4),
    namasu: bowl('#f3efe4', '#3f6f8f') + l('M14 33c6-9 14 2 20-6s10 3 16 2M12 36c8 2 12-7 20-3s12-2 18 3M18 28c7-5 9 3 16-2s9 0 13 4M22 38c6-3 12 2 20-2', '#fffef8', 3.6) + l('M16 31c7-4 10 3 17-1s11 2 15 0M22 36c7-4 12 1 19-2M24 26c5 1 9-3 15-1', '#e8622d', 2.4),
    kikkakabu: shadow + p('M4 46c9-8 17-6 23 1-8 6-16 6-23-1zM60 46c-9-8-17-6-23 1 8 6 16 6 23-1z', '#4f8a3d') + g('translate(32 31)', petals(16, 15, 4, '#e8e2d2') + petals(16, 14, 3.2, '#fffef9') + petals(12, 9, 2.8, '#ebe5d6') + petals(12, 8, 2.3, '#fffefa') + c(0, 0, 5, '#f4b92f') + c(0, 0, 2.6, '#d8432c')),
    jabara: shadow + Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (1.02 - i * 0.115); const x = 32 + Math.cos(a) * 21, y = 45 - Math.sin(a) * 23; return g(`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-a * 57.3 + 90).toFixed(0)})`, e(0, 0, 4.6, 10, '#2f6b2f') + e(1, 0, 3.4, 8.2, '#b9d977') + e(1.4, 0, 1.4, 4.6, '#e6f2b8')); }).join('') + many([[30,44],[35,47],[27,48]], (x, y) => l(`M${x} ${y}l3-2`, '#d8432c', 2)),

    chikuzenni: bowl('#e8dfcd', '#3b4a5a') + p('M12 33l9-9 9 6-6 10z', '#6b3f20') + p('M12 33l9-9 9 6-8 3z', '#8c572e') + c(37, 25, 8, '#4a2c1a') + l('M32 25h10M37 20v10', '#e9d1a5', 2) + p('M42 33l9-5 3 7-7 5z', '#5c4b44') + p('M26 38l6-6 9 3-5 7z', '#e27a30') + l('M19 40l13-13', '#4f8f3a', 3.4) + lotus(47, 27, 6.5, '#e8cfa4', '#b98a50', '#6b4423'),
    kuwai: shadow + many([[21,40,1],[43,42,.86]], (x, y, s) => g(`translate(${x} ${y}) scale(${s})`, p('M-3-11c-1-10 3-17 11-22-2 8-1 15-3 23z', '#a9c35a') + p('M1-11c0-9 2-14 7-22', 'none', 'stroke="#dbe8a0" stroke-width="1.6"') + p('M-14 2C-14-8-7-12 0-12S14-8 14 2 7 13 0 13-14 11-14 2z', '#7fa65a') + p('M-13-1c8 3 18 3 26 0M-12 6c8 3 16 3 24 0', 'none', 'stroke="#527a3c" stroke-width="1.5"') + e(-6, -5, 3, 2, '#c9dd9f'))),
    renkon: shadow + lotus(41, 38, 17, '#f7efdd', '#cdb48a', '#8f7350') + lotus(24, 27, 19, '#fffaf0', '#d9c39b', '#8f7350'),
    satoimo: shadow + many([[21,37,1],[43,38,.95],[32,24,.95]], (x, y, s) => g(`translate(${x} ${y}) scale(${s})`, p('M-7-11H7L14 0 7 11H-7L-14 0z', '#d8cbb3') + p('M-7-11H7l4 7-4 8H-7l-4-8z', '#fbf6ea') + l('M-4-6h6', '#fff', 2))) + many([[31,19],[34,21],[30,22]], (x, y) => l(`M${x} ${y}l3-1`, '#e5b52f', 1.6)),
    umeninjin: shadow + flower(22, 27, 1.2, '#c94a16', '') + flower(22, 25, 1.2, '#f07a2e', c(0, 0, 3.4, '#ffc27a') + [0,72,144,216,288].map((a) => `<path d="M0-3V-11" stroke="#c94a16" stroke-width="1.3" transform="rotate(${a + 36})"/>`).join('')) + flower(44, 44, .92, '#b83416', '') + flower(44, 42, .92, '#e4572a', c(0, 0, 3.4, '#ffb685') + [0,72,144,216,288].map((a) => `<path d="M0-3V-11" stroke="#b83416" stroke-width="1.3" transform="rotate(${a + 36})"/>`).join('')),
    takenoko: shadow + many([[21,30,-14,1],[42,33,12,.9]], (x, y, a, s) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, p('M0-25C9-14 14 4 12 21c-8 4-16 4-24 0C-14 4-9-14 0-25z', '#d9a83a') + p('M0-20C7-11 10 4 9 18c-6 3-12 3-18 0C-10 4-7-11 0-20z', '#fbe39a') + l('M-5-6h10M-7 0H7M-8 6H8M-8 12H8', '#d9a83a', 2) + l('M0-14v5', '#d9a83a', 1.6))),
    kobumaki: shadow + many([[8,17],[14,34]], (x, y) => g(`translate(${x} ${y})`, r(0, 0, 40, 17, 8, '#26332a') + l('M6 4h28', '#5d7462', 2) + e(38, 8.5, 5, 8, '#3a4a3c') + l('M38 4c3 1 3 8 0 8s-2-4 0-4', '#93a78f', 1.5) + r(16, -1, 6, 19, 2, '#e9c77d') + l('M19-1c-5-7-9-1-1 1 7-6 9 1 1 0', '#e9c77d', 2.6))),
    fuki: shadow + many([[10,20],[14,28],[8,36],[13,44]], (x, y) => g(`rotate(-9 32 ${y})`, r(x, y, 40, 7.6, 3.8, '#6aa03c') + l(`M${x + 4} ${y + 2.4}h30`, '#bddc83', 1.8) + e(x + 38, y + 3.8, 2.6, 3.8, '#d8ebab') + e(x + 38, y + 3.8, 1.1, 1.9, '#6aa03c'))) + r(27, 17, 6, 33, 2, '#f0d9a0', 'transform="rotate(-9 32 34)"'),

    hizunamasu: bowl('#e9f0f2', '#8e2418') + l('M13 34c7-7 13 1 20-4s11 2 17 2M18 29c7-4 11 2 18-1M18 38c8-3 18 1 27-2', '#fff', 3.4) + many([[21,29,-20],[34,25,12],[43,33,-8],[28,36,8]], (x, y, a) => g(`translate(${x} ${y}) rotate(${a})`, p('M-8 3c0-9 16-9 16 0-4 3-12 3-16 0z', '#cfe6ee', 'opacity=".95"') + l('M-5 1c2-4 8-4 10 0', '#fff', 1.6))) + many([[25,24],[29,22],[38,30],[17,34]], (x, y) => c(x, y, 3, '#f0692b') + c(x - 1, y - 1, .9, '#ffd6b0')),
    matsumaezuke: bowl('#d9cdb7', '#2f5d57') + l('M12 34c8-10 14 4 22-4s10 4 17 1M15 30c8-6 12 4 20-3s9 5 14 4M17 38c8-4 14 1 26-2', '#2b241d', 3.2) + l('M20 27c6 5 11-1 17 3M16 35c7-2 11 3 18 0M34 36c5 0 8-3 12-3', '#b5763c', 2.6) + many([[27,26],[42,28],[36,36],[21,34]], (x, y) => p(`M${x - 4} ${y}l5-4 4 3-4 4z`, '#f5c43c')),
    izushi: shadow + p('M7 44c4-9 14-8 20-7 11-2 24-1 30 7-7 9-43 10-50 0z', '#fffdf3') + many([[12,43],[18,47],[27,48],[38,48],[47,46],[53,43]], (x, y) => e(x, y, 2.2, 1.4, '#e4dcc4')) + many([[8,28],[21,24],[34,28]], (x, y) => g(`translate(${x} ${y})`, p('M0 9C3-2 14-5 21 0c2 6-1 12-6 15C8 16 2 14 0 9z', '#ee6a47') + l('M5 11C6 5 10 1 15 0M10 13c1-5 4-9 8-10', '#ffc3a6', 2))) + many([[22,40],[40,40],[31,43]], (x, y) => l(`M${x} ${y}l5-2`, '#e8862d', 2.4)) + l('M29 20l4-6 4 5', '#5a8f3c', 2.4),
    kuchitorigashi: shadow + r(5, 14, 54, 38, 3, '#e9c98f') + r(8, 17, 48, 32, 2, '#fffaf0') + g('translate(7 14) scale(.66)', fish('#f0586a', '#ffd5d6', '#d23a55') + l('M25 29c3 2 3 5 0 7M32 28c3 2 3 6 0 8', '#fff', 1.8)) + flower(47, 26, .62, '#ff9bb0', c(0, 0, 3, '#ffe27a')) + p('M42 45c0-9 10-9 10 0z', '#7fb35a') + p('M15 46c0-5 7-6 9-2 3-3 9-2 9 2z', '#f4c04a'),
    hitashimame: bowl('#f1ead9', '#b0762f') + many([[18,31],[29,27],[41,29],[24,36],[35,34],[46,35],[13,35]], (x, y, i) => g(`rotate(${i * 37} ${x} ${y})`, e(x, y, 6.6, 5.2, '#86ad3f') + e(x - 1.6, y - 1.6, 2.4, 1.2, '#dcecaa') + l(`M${x + 2} ${y + 2.6}l2-1`, '#4f7425', 1.4))) + many([[36,26],[30,38]], (x, y) => p(`M${x - 4} ${y}l5-3 4 2-4 4z`, '#f5c43c')),
    kikuohitashi: bowl('#e8f0ea', '#35556e') + g('translate(32 30) scale(1 .72)', petals(18, 14, 2.6, '#e8a512') + petals(14, 11, 2.4, '#f9cc33') + petals(9, 7, 2.2, '#ffe272')) + g('translate(17 34) scale(.45 .36)', petals(12, 13, 3, '#f3bd22')) + g('translate(47 34) scale(.45 .36)', petals(12, 13, 3, '#f3bd22')),
    yurine: shadow + p('M5 45c12-6 42-6 54 0-10 9-44 9-54 0z', '#5f9442') + many([[17,36,-28],[47,36,28],[24,30,-14],[40,30,14],[32,27,0]], (x, y, a) => g(`rotate(${a} ${x} ${y + 12})`, p(`M${x} ${y - 15}c10 9 11 22 0 29-11-7-10-20 0-29z`, '#e6dcc5') + p(`M${x} ${y - 11}c7 7 8 17 0 23-8-6-7-16 0-23z`, '#fffdf5'))) + c(32, 38, 2.6, '#f4c34a'),

    nishikitamago: shadow + many([[6,22,0],[31,28,1]], (x, y) => g(`translate(${x} ${y})`, p('M0 5l6-6h22l-4 6z', '#ffe680') + p('M24 5l4-6v18l-4 7z', '#d9a21d') + r(0, 5, 24, 10, 1, '#ffcb2e') + r(0, 14, 24, 10, 1, '#fffdf2') + many([[4,9],[10,11],[16,8],[20,11]], (a, b) => c(a, b, 1, '#fff0a0')))),
    chorogi: shadow + many([[17,38,-24,1],[42,40,18,1],[31,22,-4,.95]], (x, y, a, s) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, e(-10, 0, 4, 4.5, '#c0243c') + e(-4, 0, 5, 7, '#d93650') + e(4, 0, 5, 7.6, '#e24660') + e(11, 0, 4, 5.4, '#d93650') + l('M15 0l5-3', '#c0243c', 2.4) + l('M-5-4c2-1 3-1 4 0M3-4c2-1 3-1 4 0', '#ffb3bd', 1.7))) + many([[31,50],[52,26]], (x, y) => c(x, y, 5, '#241c1e') + e(x - 1.5, y - 2, 1.6, 1, '#fff')),
    kohada: shadow + many([[7,17],[13,33]], (x, y) => g(`translate(${x} ${y}) rotate(-5)`, p('M0 9C8-3 30-5 44 4c-3 9-11 14-22 14C11 18 3 15 0 9z', '#8fa8b4') + p('M2 9C11 0 30-2 43 4 30 6 14 7 2 9z', '#4f6b7c') + many([[10,5],[17,3],[24,2],[31,3],[14,8],[22,6],[29,6]], (a, b) => c(a, b, 1, '#1f2f39')) + many([[6,11],[11,13],[16,11],[20,14],[25,11],[29,14],[34,10],[38,8],[13,10],[23,12],[31,11],[18,16],[26,16]], (a, b) => c(a, b, 2.5, '#f4bf24') + c(a - .6, b - .7, .8, '#fff0a6')))) + l('M46 15l4 4M50 13l1 5', '#d8432c', 1.8),
    koiumani: shadow + p('M32 9c15 0 23 10 23 22S46 54 32 54 9 43 9 31 17 9 32 9z', '#2a1e18') + p('M32 13c12 0 19 8 19 18S44 50 32 50 13 41 13 31s7-18 19-18z', '#a2602f') + p('M32 26c6 0 9 4 9 9s-3 12-9 12-9-7-9-12 3-9 9-9z', '#e39a35') + many([[28,33],[33,31],[36,36],[30,39],[34,42]], (x, y) => c(x, y, 1.4, '#ffd37a')) + c(32, 20, 3, '#f2dcb8') + l('M19 24c-2 4-2 9 0 14M45 24c2 4 2 9 0 14', '#d39a5f', 2.2) + many([[14,17],[10,25],[50,17],[54,25]], (x, y) => l(`M${x - 2} ${y}c2-2 4-1 5 1`, '#75604f', 1.5)),

    tatakigobo: shadow + many([[9,20,-8],[7,29,5],[12,37,-5],[9,45,3]], (x, y, a) => g(`rotate(${a} 32 ${y})`, r(x, y - 4, 44, 8, 4, '#4a3322') + l(`M${x + 4} ${y - 1}h34`, '#8a6545', 2) + e(x + 43, y, 2.2, 3.6, '#e6d2ae'))) + many([[18,18],[26,22],[38,17],[45,24],[22,31],[33,28],[42,34],[18,40],[29,38],[37,44],[48,42],[24,47]], (x, y) => e(x, y, 1.6, 1, '#fff3d2')),
    boudara: shadow + p('M9 38c0-12 14-20 30-19 11 1 17 6 16 13-1 11-14 18-28 18-11 0-18-5-18-12z', '#3c2415') + p('M10 34c2-10 15-16 29-15 10 1 15 5 14 10-3 9-14 13-26 13-10 0-17-3-17-8z', '#7a4623') + l('M18 34c6-1 10-4 12-9M27 38c7-1 11-6 12-13M38 37c5-2 8-6 9-11', '#bf803f', 2.4) + p('M22 24c6-3 12-4 18-3', 'none', 'stroke="#f4c987" stroke-width="2" stroke-linecap="round"') + p('M45 46l8-7 5 7-6 6z', '#f6efdf') + l('M47 46l6-4', '#d8cbb0', 1.6),
    iwaidai: shadow + g('translate(0 1)', p('M46 32c5-4 8-13 14-16-3 9-3 21 0 32-6-3-9-11-14-14z', '#c22f2a') + p('M3 35C9 16 22 9 36 14c7 3 11 10 14 18-4 9-9 15-18 16C19 50 8 45 3 35z', '#e8503f') + p('M6 38c9 6 27 8 40 0-4 7-9 9-14 10-11 2-20-3-26-10z', '#ffd9cb') + p('M17 16c5-9 18-11 26-4l-5 5z', '#c22f2a') + l('M19 22c5 7 5 15 0 22', '#b52a28', 1.7) + l('M27 24c3 1 4 4 3 6M34 24c3 1 4 4 3 6M30 32c3 1 4 4 3 6M38 31c3 1 3 4 2 6', '#ffb4a2', 1.7) + c(12, 30, 3.4, '#fff') + c(12, 30, 1.8, '#231a14') + p('M24 36l10 3-9 4z', '#c22f2a')),
    kodai: shadow + g('rotate(-14 32 32)', p('M2 36C16 20 46 18 62 30 48 46 18 50 2 36z', '#5f9a45') + l('M6 36c16-6 36-8 52-6M14 32l6-6M24 30l7-7M36 29l8-6', '#a9cf83', 1.4)) + many([[11,25],[23,30]], (x, y) => g(`translate(${x} ${y}) rotate(-6)`, p('M0 9C5-2 20-5 31 2c-2 9-9 14-18 14C6 16 1 14 0 9z', '#f7a79c') + p('M1 8C7-1 20-4 30 2 21 3 10 4 1 8z', '#dd4a44') + l('M9 12c5 1 11 0 16-4', '#fff0ea', 2))),

    kaki: shadow + p('M7 35C8 18 23 9 39 12c13 3 20 13 17 24-3 12-15 19-28 18C15 53 6 46 7 35z', '#5d5a5c') + p('M11 34c2-13 14-20 27-17 11 2 16 10 14 19-3 9-12 14-23 13-11 0-19-6-18-15z', '#efeae0') + p('M17 34c1-8 9-13 18-12 8 1 13 6 12 12-1 8-9 12-17 11-8 0-14-4-13-11z', '#4c3a2c') + p('M20 33c2-7 8-9 14-8 6 0 10 4 9 9-7-5-15-5-23-1z', '#a07a4e') + l('M20 39c5 3 16 4 23-1M23 35c5-2 11-2 16 0', '#d9b27c', 1.8) + l('M10 25l-3-3M17 17l-3-4M52 21l4-2', '#8b888a', 2.2),
    anago: shadow + many([[7,18],[5,31]], (x, y, i) => g(`translate(${x} ${y}) rotate(${i ? 3 : -4})`, p('M0 8C8-1 40-3 52 5c1 6-3 10-9 11C28 18 8 18 0 8z', '#4a2a16') + p('M3 7C12 1 38-1 50 5c-2 4-6 6-10 7C27 13 11 13 3 7z', '#91552a') + l('M10 7c12-3 25-3 36-1', '#e5a55c', 2) + l('M16 3l-3 8M25 2l-3 9M34 2l-3 9M42 3l-3 8', '#5d3218', 1.6))) + l('M30 15v36M19 16v35', '#e3c283', 1.8),
    anmochi: shadow + e(24, 36, 19, 14, '#e2d8c4') + e(24, 34, 19, 14, '#fffef8') + e(18, 28, 6, 3, '#fff') + p('M34 47c-3-11 3-22 14-22 9 0 13 7 12 14-2 8-9 12-16 12-4 0-8-1-10-4z', '#fffef8') + p('M37 45c-2-9 3-17 11-17 7 0 10 5 9 10-1 7-7 10-13 10-3 0-6-1-7-3z', '#5b2b2a') + many([[43,36],[49,34],[47,41],[53,38]], (x, y) => c(x, y, 1.6, '#8c4a45')),
    akagai: shadow + many([[21,29,-16,1],[43,38,14,.88]], (x, y, a, s) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, p('M-18 8C-20-10-8-18 0-18S20-10 18 8C10 16-10 16-18 8z', '#6d5b50') + l('M0 11V-16M-7 11l-5-23M7 11l5-23M-12 9l-6-13M12 9l6-13', '#c9b7a5', 1.7) + p('M-14 7C-10-3 10-3 14 7 8 14-8 14-14 7z', '#e25a2f') + l('M-9 7c5-4 13-4 18 0', '#ffb68c', 2.2) + e(0, 9, 5, 2, '#a8381a'))),
    yuzugama: shadow + p('M10 32c0 15 9 23 22 23s22-8 22-23z', '#f2b417') + many([[17,41],[24,48],[33,45],[41,49],[46,39],[29,38]], (x, y) => c(x, y, 1, '#cf8f08')) + e(32, 32, 22, 8, '#ffe07a') + e(32, 32, 18, 6, '#fff9e2') + l('M18 32c6-6 10 1 15-3s9 1 13 2M22 34c6-2 12 1 18-2', '#fff', 3) + l('M22 30c6-3 9 2 16-1', '#ea6b2f', 2.2) + many([[29,26],[34,25],[32,29]], (x, y) => c(x, y, 2.8, '#ef5a2b')) + g('translate(42 12) rotate(16)', p('M-14 7C-11-5 11-5 14 7 6 11-6 11-14 7z', '#f7c12c') + l('M0-2v-4', '#4c7a2e', 3) + p('M0-5c5-6 11-5 13-2-4 4-9 4-13 2z', '#4c8a35')),
    hiroshimana: shadow + many([[7,21],[25,24],[14,37],[33,39]], (x, y) => g(`translate(${x} ${y})`, r(0, 0, 24, 13, 5, '#2f6c33') + l('M4 4c5 3 9-2 15 1M4 9c6-3 9 1 15-1', '#76aa4c', 2) + e(21, 6.5, 4.4, 6, '#e5efc6') + l('M20 3.5c3 1 3 5 0 6', '#8db565', 1.4))),

    karashirenkon: shadow + many([[41,38,17],[24,27,19]], (x, y, q) => c(x, y, q, '#d99a10') + c(x, y, q - 1.4, '#ffd02e') + lotus(x, y, q - 4, '#fff6df', '#d8bd8a', '#e39a12')),
    gameni: bowl('#f3ead6', '#7d2b1d') + p('M10 34l9-8 10 5-6 9z', '#e4572a') + p('M10 34l9-8 10 5-9 2z', '#f58a4e') + p('M34 38l5-8 11 1 1 7-8 3z', '#e4572a') + p('M34 38l5-8 11 1-8 4z', '#f58a4e') + lotus(35, 24, 8, '#f7e6c4', '#c79a5e', '#8a5c30') + p('M22 27c0-6 8-8 11-4 0 6-7 9-11 4z', '#c98a4c') + many([[26,38,-24],[47,27,28]], (x, y, a) => g(`rotate(${a} ${x} ${y})`, e(x, y, 7, 3, '#5fa03f') + l(`M${x - 4} ${y}h8`, '#bfe08c', 1.4))),
    konbuirichi: bowl('#f3ecdc', '#2d6f86') + l('M11 34c8-11 14 4 22-5s11 5 18 2M14 29c8-7 12 5 20-3s10 4 14 4M15 38c9-6 15 2 30-2M20 25c7-3 12 3 20 0', '#35602f', 3.4) + l('M17 32c8-6 12 3 19-2M26 37c7-3 11 1 17-2', '#7fae55', 1.7) + p('M22 30l7-4 5 4-7 4z', '#e6a58c') + l('M23 30l6-3', '#fff0e6', 1.8) + p('M38 34l6-4 5 4-6 3z', '#e6a58c') + l('M34 26l7-2', '#f0862f', 3),
    benisashi: shadow + many([[2,2],[8,19]], (x, y) => g(`translate(${x} ${y}) scale(.84)`, p('M46 30c5-2 8-7 12-8-2 6-2 11 0 17-4-1-7-5-12-7z', '#c93a2c') + p('M4 32c9-10 28-13 44-2-9 11-32 13-44 2z', '#ee6148') + p('M8 34c10 5 26 5 36-1-10 8-26 9-36 1z', '#ffd9b8') + l('M8 36c-3 3-3 6-1 8M11 37c-2 3-1 6 1 8', '#c93a2c', 1.5) + c(11, 30, 2, '#fff') + c(11, 30, 1.1, '#111'))) + l('M18 24c8 5 14-2 22 3M22 42c8 4 14-2 24 2', '#fff', 3) + many([[30,20],[44,37],[22,47]], (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="none" stroke="#c0201c" stroke-width="1.7"/>`) + l('M34 45l7-2M24 27l6-2', '#f0862f', 2.2),
  };
})();
