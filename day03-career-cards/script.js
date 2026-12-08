(() => {
  "use strict";

  const HISTORY_KEY = "career-cards:history:v1";
  const DRAFT_KEY = "career-cards:draft:v1";

  const QUESTIONS = [
    {
      theme: "夢中・フロー体験",
      title: "時間を忘れて夢中になった仕事や活動は何ですか？",
      tags: ["集中力", "探究心", "企画・発想", "構造化・整理", "ものづくり", "改善力", "丁寧さ", "挑戦心"],
      placeholder: "例：社内の手順書を作り直したとき、気づいたら数時間経っていた。",
    },
    {
      theme: "感謝・他者からの承認",
      title: "周囲の人から「ありがとう」「助かった」とよく感謝されることは何ですか？",
      tags: ["傾聴力", "共感性", "丁寧さ", "調整力", "説明力", "気配り", "迅速な対応", "巻き込み力"],
      placeholder: "例：困っている人の話を聞いて、次にやることを一緒に整理したら喜ばれた。",
    },
    {
      theme: "違和感・譲れない軸",
      title: "仕事や日常で「これだけは納得いかない・大切にしたい」と感じる瞬間は？",
      tags: ["誠実さ", "公平性", "責任感", "尊重", "正確さ", "自律性", "チームワーク", "納得感"],
      placeholder: "例：理由の説明がないままルールが変わると、モヤモヤする。",
    },
    {
      theme: "乗り越えた経験",
      title: "過去の壁や変化を、自分なりの工夫で乗り越えたエピソードは？",
      tags: ["粘り強さ", "柔軟性", "行動力", "学習力", "計画性", "相談力", "巻き込み力", "切り替え力"],
      placeholder: "例：未経験の業務を任され、分からない点を一覧にして一つずつ解消した。",
    },
    {
      theme: "好奇心のアンテナ",
      title: "つい調べてしまうこと、お金や時間をかけても学びたいと思うテーマは？",
      tags: ["好奇心", "情報収集力", "分析力", "探究心", "学習力", "感性", "トレンド感度", "言語化"],
      placeholder: "例：新しいAIツールを見つけると、まず自分で試したくなる。",
    },
    {
      theme: "未来のありたい姿",
      title: "1年後、どんな状態で働いて（過ごして）いたら最高だと感じますか？",
      tags: ["成長実感", "貢献", "安定", "挑戦", "裁量", "つながり", "ワークライフバランス", "専門性"],
      placeholder: "例：自分の得意なことで頼られながら、学ぶ時間も確保できている。",
    },
  ];

  const $ = (id) => document.getElementById(id);
  const views = { home: $("home-view"), wizard: $("wizard-view"), summary: $("summary-view") };
  const card = $("question-card");
  const answerInput = $("answer");
  const message = $("form-message");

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

  // ---------- 状態 ----------

  // 入力途中の内容は下書きとして残し、再読み込みしても続きから書けるようにする
  const draft = readJson(DRAFT_KEY);
  const draftIsValid = draft && isValidAnswers(draft.answers);
  let answers = draftIsValid ? draft.answers : emptyAnswers();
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

  function showView(name) {
    Object.entries(views).forEach(([key, view]) => { view.hidden = key !== name; });
    window.scrollTo(0, 0);
  }

  // ---------- トップ ----------

  function showHome() {
    const inProgress = hasContent(answers);
    $("start-button").textContent = inProgress ? "続きから再開する" : "棚卸しをはじめる";
    $("restart-button").hidden = !inProgress;
    renderHistory();
    showView("home");
  }

  function renderHistory() {
    const history = loadHistory();
    const items = history.map((record) => {
      const item = el("li", "card history-item");
      const date = formatDate(record.createdAt);

      const open = el("button", "history-open");
      open.type = "button";
      const keywords = uniqueTags(record.answers).join("・") || "キーワード未選択";
      open.append(el("span", "history-date", date), el("span", "history-keywords", keywords));
      open.addEventListener("click", () => showSummary(record));

      const remove = el("button", "delete-button", "✕ 削除");
      remove.type = "button";
      remove.setAttribute("aria-label", `${date}の記録を削除`);
      remove.addEventListener("click", () => {
        if (!window.confirm(`${date} の棚卸し記録を削除しますか？`)) return;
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
    $("prev-button").disabled = false;
    $("prev-button").textContent = step === 0 ? "トップへ" : "前へ戻る";
    $("next-button").textContent = step === total - 1 ? "結果シートを作成する" : "次のカードへ";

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

  function createSheet() {
    if (!hasContent(answers)) {
      message.textContent = "どれか1問だけでも、キーワードを選ぶかエピソードを書いてください。";
      return;
    }
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      answers: answers.map((a) => ({ tags: [...a.tags], text: a.text.trim() })),
    };
    const saved = writeJson(HISTORY_KEY, [record, ...loadHistory()]);
    if (saved) resetDraft();
    showSummary(record);
    showToast(saved ? "履歴に保存しました" : "履歴に保存できませんでした。コピーして残してください");
  }

  // ---------- サマリー ----------

  function showSummary(record) {
    currentRecord = record;
    $("summary-date").textContent = `作成日：${formatDate(record.createdAt)}`;

    const keywords = uniqueTags(record.answers);
    $("summary-badges").replaceChildren(...(keywords.length
      ? keywords.map((tag) => el("span", "badge", tag))
      : [el("span", "muted", "キーワードは選択されていません。")]));

    $("report").replaceChildren(...QUESTIONS.map((question, i) => {
      const answer = record.answers[i];
      const item = el("article", "card report-item");
      item.append(
        el("p", "theme", `Q${i + 1}. ${question.theme}`),
        el("h3", "", question.title),
      );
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

    showView("summary");
    $("summary-title").focus({ preventScroll: true });
  }

  function buildText(record) {
    const keywords = uniqueTags(record.answers);
    const lines = [
      "# 強み発見サマリーシート",
      `作成日：${formatDate(record.createdAt)}`,
      "",
      "## 強みキーワード",
      keywords.length ? keywords.map((tag) => `- ${tag}`).join("\n") : "（未選択）",
    ];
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
    if (step === QUESTIONS.length - 1) createSheet();
    else moveTo(step + 1);
  });
  answerInput.addEventListener("input", () => {
    answers[step].text = answerInput.value;
    message.textContent = "";
    saveDraft();
  });
  $("copy-button").addEventListener("click", async () => {
    const ok = await copyText(buildText(currentRecord));
    showToast(ok ? "コピーしました！" : "コピーできませんでした");
  });

  showHome();
})();
