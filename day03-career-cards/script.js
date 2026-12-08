(() => {
  "use strict";

  // キー名は旧版と同じ。旧版で保存した履歴もそのまま開ける。
  const HISTORY_KEY = "career-cards:history:v1";
  const DRAFT_KEY = "career-cards:draft:v1";
  const DEFAULT_NAME = "My Profile";
  const MAX_CARD_KEYWORDS = 5;
  const CARD_HEADER = "わたしの強み図鑑 2026";

  const ATTRIBUTES = {
    vision: "発想・未来志向",
    logic: "構造・分析志向",
    empathy: "共感・伴走志向",
    drive: "推進・実行志向",
  };

  // キーワードと傾向属性の対応（旧版だけにあったキーワードも含む）
  const KEYWORDS = {
    vision: ["企画・発想", "ものづくり", "アイデア出し", "視点の提案", "自由な発想", "自律性", "柔軟性", "切り替え力",
      "好奇心", "トレンド感度", "創造性", "裁量"],
    logic: ["構造化・整理", "探究心", "説明力", "正確さ", "納得感", "公平性", "計画性", "分析力", "情報収集力", "言語化",
      "専門性", "安定", "改善力"],
    empathy: ["丁寧さ", "傾聴力", "共感性", "誠実さ", "尊重", "相談力", "チームワーク", "人への関心", "感性", "貢献",
      "つながり", "調整力", "気配り", "ワークライフバランス"],
    drive: ["挑戦心", "集中力", "迅速な対応", "巻き込み力", "責任感", "有言実行", "粘り強さ", "行動力", "実践して学ぶ",
      "学習力", "成長実感", "挑戦"],
  };
  const ATTRIBUTE_OF = new Map(
    Object.entries(KEYWORDS).flatMap(([attr, words]) => words.map((word) => [word, attr])),
  );

  const QUESTIONS = [
    {
      theme: "フロー体験",
      title: "時間を忘れて夢中になった活動は何ですか？",
      tags: ["企画・発想", "ものづくり", "構造化・整理", "探究心", "丁寧さ", "傾聴力", "集中力", "挑戦心"],
      placeholder: "例：社内の手順書を作り直したとき、気づいたら数時間経っていた。",
    },
    {
      theme: "他者からの承認",
      title: "周囲の人からよく感謝されることは何ですか？",
      tags: ["アイデア出し", "視点の提案", "説明力", "正確さ", "傾聴力", "共感性", "迅速な対応", "巻き込み力"],
      placeholder: "例：困っている人の話を聞いて、次にやることを一緒に整理したら喜ばれた。",
    },
    {
      theme: "価値観",
      title: "仕事や日常で大切にしたい、譲れない軸は何ですか？",
      tags: ["自由な発想", "自律性", "納得感", "公平性", "誠実さ", "尊重", "責任感", "有言実行"],
      placeholder: "例：理由の説明がないままルールが変わると、モヤモヤする。",
    },
    {
      theme: "突破力",
      title: "過去の壁を、自分なりの工夫で乗り越えた経験は？",
      tags: ["柔軟性", "切り替え力", "計画性", "分析力", "相談力", "チームワーク", "粘り強さ", "行動力"],
      placeholder: "例：未経験の業務を任され、分からない点を一覧にして一つずつ解消した。",
    },
    {
      theme: "好奇心のアンテナ",
      title: "つい調べてしまうこと、学びたいテーマは何ですか？",
      tags: ["好奇心", "トレンド感度", "情報収集力", "言語化", "人への関心", "感性", "実践して学ぶ", "学習力"],
      placeholder: "例：新しいAIツールを見つけると、まず自分で試したくなる。",
    },
    {
      theme: "未来ビジョン",
      title: "1年後の理想の状態と、大切にしたいキーワードは？",
      tags: ["創造性", "裁量", "専門性", "安定", "貢献", "つながり", "成長実感", "挑戦"],
      placeholder: "例：自分の得意なことで頼られながら、学ぶ時間も確保できている。",
    },
  ];

  // 8種類のアーキタイプ。1つの傾向が際立つ4種と、2つの組み合わせ4種。
  const ARCHETYPES = {
    vision: {
      name: "未来を描く構想家", en: "THE VISIONARY SKETCHER",
      catchCopy: "まだない景色に、最初の線を引く人。",
      description: "「こうなったら面白い」を思い描く力があります。前例にとらわれず選択肢を広げ、行き詰まった場に新しい視点を持ち込めるのが強みです。",
      colors: ["#312E81", "#7C3AED", "#DB2777"],
    },
    logic: {
      name: "静かなる構造デザイナー", en: "THE QUIET ARCHITECT",
      catchCopy: "複雑なものに、すっきりした骨組みを。",
      description: "情報を整理し、筋道を立てて仕組みにする力があります。落ち着いて全体を見渡し、誰もが迷わず動ける土台をつくれるのが強みです。",
      colors: ["#0F172A", "#1E3A8A", "#0E7490"],
    },
    empathy: {
      name: "共鳴のナビゲーター", en: "THE RESONANT NAVIGATOR",
      catchCopy: "声にならない思いを、次の一歩へ。",
      description: "相手の気持ちや状況をくみ取る力があります。安心して話せる空気をつくり、その人のペースに合わせて伴走できるのが強みです。",
      colors: ["#134E4A", "#0D9488", "#4338CA"],
    },
    drive: {
      name: "誠実なる開拓者", en: "THE STEADFAST PIONEER",
      catchCopy: "まず一歩。道は歩いた後にできる。",
      description: "考えを行動に移し、やり切る力があります。壁があっても手を止めず、周りが続きやすい実績を積み上げていけるのが強みです。",
      colors: ["#431407", "#B45309", "#BE123C"],
    },
    "logic+vision": {
      name: "知性の編集者", en: "THE INSIGHT EDITOR",
      catchCopy: "ひらめきを、伝わるかたちに編み直す。",
      description: "発想力と分析力の両方を持っています。ばらばらの情報やアイデアから本質を選び取り、納得できる企画にまとめられるのが強みです。",
      colors: ["#1E1B4B", "#4338CA", "#0891B2"],
    },
    "drive+vision": {
      name: "好奇心のカタリスト", en: "THE CURIOUS CATALYST",
      catchCopy: "面白がる力で、周りに火をつける。",
      description: "新しいことを見つける感度と、すぐ試す行動力があります。小さな実験を重ねて、停滞した状況に変化のきっかけをつくれるのが強みです。",
      colors: ["#4C1D95", "#C026D3", "#EA580C"],
    },
    "empathy+vision": {
      name: "物語を紡ぐクリエイター", en: "THE STORY WEAVER",
      catchCopy: "人の心が動く未来を、想像する。",
      description: "人の気持ちを感じ取りながら発想する力があります。誰かの「うれしい」を起点に、共感を集めるアイデアを生み出せるのが強みです。",
      colors: ["#500724", "#BE185D", "#6D28D9"],
    },
    "drive+empathy": {
      name: "仲間を灯すリーダー", en: "THE WARM IGNITER",
      catchCopy: "ひとりで速くより、みんなで遠くへ。",
      description: "人を思いやる姿勢と、前に進める力があります。相手を置き去りにせず巻き込みながら、チームで成果を出せるのが強みです。",
      colors: ["#064E3B", "#059669", "#B45309"],
    },
  };

  const $ = (id) => document.getElementById(id);
  const views = { home: $("home-view"), wizard: $("wizard-view"), result: $("result-view") };
  const card = $("question-card");
  const answerInput = $("answer");
  const nicknameInput = $("nickname");
  const message = $("form-message");
  const canvas = $("profile-canvas");

  // ---------- 保存と読み込み ----------

  function readJson(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      return null;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function removeKey(key) {
    try { localStorage.removeItem(key); } catch (error) { /* 保存不可の環境 */ }
  }

  const emptyAnswers = () => QUESTIONS.map(() => ({ tags: [], text: "" }));

  function isValidAnswers(answers) {
    return Array.isArray(answers) && answers.length === QUESTIONS.length &&
      answers.every((a) => a && Array.isArray(a.tags) && typeof a.text === "string");
  }

  function loadHistory() {
    const list = readJson(HISTORY_KEY);
    if (!Array.isArray(list)) return [];
    return list.filter((r) => r && typeof r.id === "string" && isValidAnswers(r.answers));
  }

  const hasContent = (list) => list.some((a) => a.tags.length > 0 || a.text.trim() !== "");

  // ---------- 診断 ----------

  function diagnose(answers) {
    const scores = { vision: 0, logic: 0, empathy: 0, drive: 0 };
    answers.forEach((a) => a.tags.forEach((tag) => {
      const attr = ATTRIBUTE_OF.get(tag);
      if (attr) scores[attr] += 1;
    }));

    const ranked = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
    const [first, second] = ranked;
    if (scores[first] === 0) return null;

    // 1位が2位の1.5倍以上なら単独タイプ。それ以外は組み合わせ（定義がなければ1位の単独タイプ）
    const pair = [first, second].sort().join("+");
    const key = scores[first] < scores[second] * 1.5 && ARCHETYPES[pair] ? pair : first;
    return { ...ARCHETYPES[key], key, scores, ranked };
  }

  // カードに載せるキーワード：何度も選んだもの、次に強い傾向のものを優先
  function topKeywords(answers, result) {
    const counts = new Map();
    answers.forEach((a) => a.tags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1)));
    const rank = (tag) => {
      const index = result.ranked.indexOf(ATTRIBUTE_OF.get(tag));
      return index < 0 ? result.ranked.length : index;
    };
    return [...counts.keys()]
      .sort((a, b) => counts.get(b) - counts.get(a) || rank(a) - rank(b))
      .slice(0, MAX_CARD_KEYWORDS);
  }

  // ---------- 状態 ----------

  // 入力途中の内容は下書きとして残し、再読み込みしても続きから書けるようにする
  const draft = readJson(DRAFT_KEY);
  const draftIsValid = draft && isValidAnswers(draft.answers);
  let answers = draftIsValid
    ? draft.answers.map((a, i) => ({ tags: a.tags.filter((t) => QUESTIONS[i].tags.includes(t)), text: a.text }))
    : emptyAnswers();
  let step = draftIsValid && QUESTIONS[draft.step] ? draft.step : 0;
  let currentRecord = null;

  function saveDraft() {
    if (hasContent(answers)) writeJson(DRAFT_KEY, { step, answers });
    else removeKey(DRAFT_KEY);
  }

  function resetDraft() {
    answers = emptyAnswers();
    step = 0;
    removeKey(DRAFT_KEY);
  }

  // ---------- 共通 ----------

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(time) {
    const d = new Date(time);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const uniqueTags = (list) => [...new Set(list.flatMap((a) => a.tags))];
  const displayName = (record) => (record.name || "").trim() || DEFAULT_NAME;

  function showView(name) {
    Object.entries(views).forEach(([key, view]) => { view.hidden = key !== name; });
    window.scrollTo(0, 0);
  }

  // ---------- トップ ----------

  function showHome() {
    const inProgress = hasContent(answers);
    $("start-button").textContent = inProgress ? "続きから再開する" : "診断をはじめる";
    $("restart-button").hidden = !inProgress;
    renderHistory();
    showView("home");
  }

  function renderHistory() {
    const items = loadHistory().map((record) => {
      const item = el("li", "card history-item");
      const date = formatDate(record.createdAt);
      const result = diagnose(record.answers);

      const open = el("button", "history-open");
      open.type = "button";
      open.append(
        el("span", "history-date", date),
        el("span", "history-title", result ? result.name : "診断なし（振り返りのみ）"),
        el("span", "history-keywords", `${displayName(record)}｜${uniqueTags(record.answers).join("・") || "キーワード未選択"}`),
      );
      open.addEventListener("click", () => showResult(record));

      const remove = el("button", "delete-button", "✕ 削除");
      remove.type = "button";
      remove.setAttribute("aria-label", `${date}の記録を削除`);
      remove.addEventListener("click", () => {
        if (!window.confirm(`${date} の診断記録を削除しますか？`)) return;
        writeJson(HISTORY_KEY, loadHistory().filter((r) => r.id !== record.id));
        renderHistory();
      });

      item.append(open, remove);
      return item;
    });

    $("history-list").replaceChildren(...items);
    $("history-empty").hidden = items.length > 0;
  }

  // ---------- 質問カード ----------

  function showQuestion(direction) {
    const question = QUESTIONS[step];
    const answer = answers[step];
    const total = QUESTIONS.length;

    $("step-label").textContent = `STEP ${step + 1} / ${total}`;
    $("progress").setAttribute("aria-valuenow", String(step + 1));
    $("progress-fill").style.width = `${((step + 1) / total) * 100}%`;
    $("question-theme").textContent = question.theme;
    $("question-title").textContent = question.title;

    $("chips").replaceChildren(...question.tags.map((tag) => {
      const chip = el("button", "chip", tag);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(answer.tags.includes(tag)));
      chip.addEventListener("click", () => {
        const on = !answer.tags.includes(tag);
        // 選んだ順ではなく、画面の並び順で保持する
        answer.tags = question.tags.filter((t) => (t === tag ? on : answer.tags.includes(t)));
        chip.setAttribute("aria-pressed", String(on));
        message.textContent = "";
        saveDraft();
      });
      return chip;
    }));

    answerInput.value = answer.text;
    answerInput.placeholder = question.placeholder;
    message.textContent = "";
    $("prev-button").textContent = step === 0 ? "トップへ" : "前へ";
    $("next-button").textContent = step === total - 1 ? "診断＆プロフィールカード生成" : "次へ";

    // クラスを付け直してアニメーションをやり直す
    card.classList.remove("enter-next", "enter-prev");
    void card.offsetWidth;
    card.classList.add(direction === "prev" ? "enter-prev" : "enter-next");
  }

  function openWizard() {
    showView("wizard");
    showQuestion("next");
  }

  function moveTo(nextStep) {
    const direction = nextStep < step ? "prev" : "next";
    step = nextStep;
    saveDraft();
    showQuestion(direction);
    window.scrollTo(0, 0);
    $("question-title").focus({ preventScroll: true });
  }

  function createResult() {
    if (!diagnose(answers)) {
      message.textContent = "診断にはキーワードが必要です。どれか1つ以上選んでください。";
      return;
    }
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      name: "",
      answers: answers.map((a) => ({ tags: [...a.tags], text: a.text.trim() })),
    };
    const saved = writeJson(HISTORY_KEY, [record, ...loadHistory()]);
    if (saved) resetDraft();
    showResult(record);
    showToast(saved ? "履歴に保存しました" : "履歴に保存できませんでした。画像とテキストを保存してください");
  }

  // ---------- 結果 ----------

  function showResult(record) {
    currentRecord = record;
    const result = diagnose(record.answers);

    $("result-date").textContent = `診断日：${formatDate(record.createdAt)}`;
    $("result-name").textContent = displayName(record);
    $("result-title").textContent = result ? result.name : "振り返りレポート";
    $("result-en").textContent = result ? result.en : "";
    $("result-catch").textContent = result
      ? result.catchCopy
      : "この記録はキーワードが選ばれていないため、診断はありません。";
    $("profile-block").hidden = !result;
    nicknameInput.value = record.name || "";

    if (result) {
      $("result-description").textContent = result.description;
      renderScores(result);
      renderCard(record);
    }
    renderReport(record);

    showView("result");
    $("result-title").focus({ preventScroll: true });
  }

  function renderScores(result) {
    const max = Math.max(...Object.values(result.scores));
    $("scores").replaceChildren(...Object.entries(ATTRIBUTES).map(([attr, label]) => {
      const row = el("div", "score");
      const track = el("span", "score-track");
      const fill = el("span", "score-fill");
      fill.style.width = `${(result.scores[attr] / max) * 100}%`;
      track.append(fill);
      row.append(el("span", "", label), track, el("span", "score-value", String(result.scores[attr])));
      return row;
    }));
  }

  function renderReport(record) {
    $("report").replaceChildren(...QUESTIONS.map((question, i) => {
      const answer = record.answers[i];
      const item = el("article", "card report-item");
      item.append(el("p", "theme", `Q${i + 1}. ${question.theme}`), el("h3", "", question.title));
      if (answer.tags.length) {
        const tags = el("div", "badges report-tags");
        tags.append(...answer.tags.map((tag) => el("span", "badge", tag)));
        item.append(tags);
      }
      item.append(answer.text
        ? el("p", "report-answer", answer.text)
        : el("p", "muted", "エピソードの記入はありません。"));
      return item;
    }));
  }

  // ---------- プロフィールカード画像 ----------

  const FONT_EN = '"Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  const FONT_JA = '"Noto Sans JP", sans-serif';

  function drawSpaced(ctx, text, x, y, spacing) {
    [...text].forEach((char) => {
      ctx.fillText(char, x, y);
      x += ctx.measureText(char).width + spacing;
    });
  }

  // 幅に収まる最大の文字サイズを設定する
  function fitFont(ctx, text, weight, size, family, maxWidth, spacing = 0) {
    const width = () => ctx.measureText(text).width + spacing * [...text].length;
    ctx.font = `${weight} ${size}px ${family}`;
    while (width() > maxWidth && size > 20) {
      size -= 2;
      ctx.font = `${weight} ${size}px ${family}`;
    }
  }

  function circle(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }

  function pill(ctx, x, y, width, height) {
    const r = height / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  // アーキタイプごとに配置が変わる幾何学模様
  function drawArt(ctx, result) {
    const variant = Object.keys(ARCHETYPES).indexOf(result.key);
    const cx = 820 + (variant % 3) * 40;
    const cy = 300 + (variant % 4) * 25;

    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 520);
    glow.addColorStop(0, "rgba(255,255,255,0.28)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    for (let i = 1; i <= 6; i++) {
      circle(ctx, cx, cy, i * (46 + variant * 3));
      ctx.stroke();
    }

    // 多角形（3〜6角形）
    const sides = 3 + (variant % 4);
    ctx.translate(cx, cy);
    ctx.rotate((variant * Math.PI) / 11);
    [230, 150].forEach((radius, layer) => {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2 + layer * 0.35;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 3; i++) {
      const angle = variant * 0.8 + i * 2.2;
      const radius = (i + 2) * (46 + variant * 3);
      circle(ctx, cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 11 - i * 2);
      ctx.fill();
    }

    // ドットグリッド
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row < 5; row++) {
        circle(ctx, 86 + col * 28, 330 + row * 28, 3);
        ctx.fill();
      }
    }
  }

  function drawCard(record) {
    const result = diagnose(record.answers);
    if (!result) return;
    const ctx = canvas.getContext("2d");
    const name = displayName(record);

    const background = ctx.createLinearGradient(0, 0, 1080, 1080);
    result.colors.forEach((color, i) => background.addColorStop(i / 2, color));
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1080, 1080);
    drawArt(ctx, result);

    // 文字を読みやすくするための下側の影
    const shade = ctx.createLinearGradient(0, 420, 0, 1080);
    shade.addColorStop(0, "rgba(2,6,23,0)");
    shade.addColorStop(1, "rgba(2,6,23,0.55)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 420, 1080, 660);

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 30px ${FONT_JA}`;
    drawSpaced(ctx, CARD_HEADER, 80, 112, 6);
    ctx.fillRect(80, 140, 72, 4);

    fitFont(ctx, name, 700, 54, FONT_EN, 560);
    ctx.fillText(name, 80, 230);

    ctx.fillStyle = "rgba(255,255,255,0.8)";
    fitFont(ctx, result.en, 700, 28, FONT_EN, 920, 5);
    drawSpaced(ctx, result.en, 80, 636, 5);

    ctx.fillStyle = "#FFFFFF";
    fitFont(ctx, result.name, 900, 88, FONT_JA, 920);
    ctx.fillText(result.name, 80, 744);

    fitFont(ctx, result.catchCopy, 500, 36, FONT_JA, 920);
    ctx.fillText(result.catchCopy, 80, 812);

    // キーワードのバッジ（右端を超えたら折り返す）
    ctx.font = `700 30px ${FONT_JA}`;
    ctx.textBaseline = "middle";
    let x = 80;
    let y = 872;
    topKeywords(record.answers, result).forEach((keyword) => {
      const width = ctx.measureText(keyword).width + 56;
      if (x + width > 1000) {
        x = 80;
        y += 80;
      }
      pill(ctx, x, y, width, 62);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(keyword, x + 28, y + 33);
      x += width + 16;
    });

    canvas.setAttribute("aria-label",
      `${name}の強みプロフィールカード。${result.name}。${result.catchCopy}キーワード：${topKeywords(record.answers, result).join("、")}`);
  }

  // Webフォントの日本語は必要な文字だけ後から届くので、読み込めたら描き直す
  async function loadCardFonts(record) {
    const result = diagnose(record.answers);
    if (!result || !document.fonts) return;
    const text = displayName(record) + result.name + result.catchCopy + result.en +
      topKeywords(record.answers, result).join("") + CARD_HEADER;
    try {
      await Promise.all([
        ...[500, 700, 900].map((w) => document.fonts.load(`${w} 40px "Noto Sans JP"`, text)),
        ...[700, 800].map((w) => document.fonts.load(`${w} 40px "Plus Jakarta Sans"`, text)),
      ]);
    } catch (error) {
      // 読み込めない場合は端末のフォントで描く
    }
  }

  function renderCard(record) {
    drawCard(record);
    return loadCardFonts(record).then(() => {
      if (currentRecord === record) drawCard(record);
    });
  }

  async function downloadCard() {
    const record = currentRecord;
    await renderCard(record);
    const d = new Date(record.createdAt);
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const link = el("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `tsuyomi-zukan-${stamp}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    showToast("画像を保存します");
  }

  // ---------- テキストコピー ----------

  function buildText(record) {
    const result = diagnose(record.answers);
    const keywords = uniqueTags(record.answers);
    const lines = ["# キャリア振り返りレポート", `名前：${displayName(record)}`, `診断日：${formatDate(record.createdAt)}`];
    if (result) {
      lines.push("", `## キャリアタイプ：${result.name}（${result.en}）`, result.catchCopy, "", result.description);
    }
    lines.push("", "## 強みキーワード", keywords.length ? keywords.map((tag) => `- ${tag}`).join("\n") : "（未選択）");
    QUESTIONS.forEach((question, i) => {
      const answer = record.answers[i];
      lines.push(
        "",
        `## Q${i + 1}. ${question.theme}`,
        question.title,
        "",
        `キーワード：${answer.tags.join("、") || "（未選択）"}`,
        "",
        answer.text || "（記入なし）",
      );
    });
    return lines.join("\n");
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      // クリップボードAPIが使えない環境（ファイルを直接開いた場合など）の予備手段
      const area = el("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      area.remove();
      return ok;
    }
  }

  let toastTimer;
  function showToast(text) {
    const toast = $("toast");
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  // ---------- 操作 ----------

  $("start-button").addEventListener("click", openWizard);
  $("restart-button").addEventListener("click", () => {
    if (!window.confirm("入力中の内容を消して、最初から始めますか？")) return;
    resetDraft();
    openWizard();
  });
  $("quit-button").addEventListener("click", showHome);
  $("home-button").addEventListener("click", showHome);
  $("prev-button").addEventListener("click", () => {
    if (step === 0) showHome();
    else moveTo(step - 1);
  });
  $("next-button").addEventListener("click", () => {
    if (step === QUESTIONS.length - 1) createResult();
    else moveTo(step + 1);
  });
  answerInput.addEventListener("input", () => {
    answers[step].text = answerInput.value;
    message.textContent = "";
    saveDraft();
  });
  nicknameInput.addEventListener("input", () => {
    currentRecord.name = nicknameInput.value;
    $("result-name").textContent = displayName(currentRecord);
    writeJson(HISTORY_KEY, loadHistory().map((r) => (r.id === currentRecord.id ? currentRecord : r)));
    renderCard(currentRecord);
  });
  $("download-button").addEventListener("click", downloadCard);
  $("copy-button").addEventListener("click", async () => {
    const ok = await copyText(buildText(currentRecord));
    showToast(ok ? "コピーしました！" : "コピーできませんでした");
  });

  showHome();
})();
