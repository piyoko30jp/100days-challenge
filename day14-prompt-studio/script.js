(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const DRAFT_KEY = "day14-drafts";
  const BOX_KEY = "day14-saved";
  const BOX_MAX = 100;
  const FIELDS = ["role", "goal", "context", "input", "task", "format", "rules"];
  const clone = (v) => structuredClone(v);

  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

  /* ---------- 状態：シーンごとに入力を持つ ---------- */
  const sceneOf = (id) => SCENES.find((s) => s.id === id);
  const asksOf = (s) => (s.id === "blank" ? s.asks : [...s.asks, MORE]);

  function fresh(id) {
    const s = sceneOf(id);
    return {
      scene: id, ans: {}, fields: Object.fromEntries(FIELDS.map((k) => [k, s[k] || ""])),
      formats: [...s.formats], tones: [...s.tones], opts: [...s.opts], len: "400",
      manual: false, manualText: "", manualBase: ""
    };
  }
  /* 保存データは壊れていることがあるので、使える値だけ取り込む */
  function sanitize(raw) {
    if (!raw || !sceneOf(raw.scene)) return null;
    const s = fresh(raw.scene);
    FIELDS.forEach((k) => { if (typeof raw.fields?.[k] === "string") s.fields[k] = raw.fields[k]; });
    asksOf(sceneOf(s.scene)).forEach((a) => { if (typeof raw.ans?.[a.id] === "string") s.ans[a.id] = raw.ans[a.id]; });
    [["formats", FORMATS], ["tones", TONES], ["opts", OPTS]].forEach(([k, defs]) => {
      if (Array.isArray(raw[k])) s[k] = defs.map((d) => d.id).filter((id) => raw[k].includes(id));
    });
    if (typeof raw.len === "string") s.len = raw.len;
    if (raw.manual === true || raw.manualText) {
      s.manual = raw.manual === true;
      s.manualText = String(raw.manualText ?? "");
      s.manualBase = String(raw.manualBase ?? "");
    }
    return s;
  }

  const drafts = {};
  Object.values(load(DRAFT_KEY) || {}).forEach((d) => { const s = sanitize(d); if (s) drafts[s.scene] = s; });
  let state = null;

  const valueOf = (a, s = state) => (a.field ? s.fields[a.field] : s.ans[a.id]) || "";
  const setValue = (a, v) => { if (a.field) state.fields[a.field] = v; else state.ans[a.id] = v; };
  const isEdited = (s) => s.manualText !== s.manualBase;
  const hasInput = (s) => !!s && (isEdited(s) || asksOf(sceneOf(s.scene)).some((a) => valueOf(a, s).trim()));

  /* ---------- プロンプト生成（7要素・空欄は省く） ---------- */
  function build(s = state) {
    const scene = sceneOf(s.scene);
    const f = (k) => s.fields[k].trim();
    const n = Math.floor(Number(s.len));
    const chosen = (defs, ids) => defs.filter((d) => ids.includes(d.id)).map((d) => "- " + d.out);
    const extra = (to) => OPTS.filter((o) => o.to === to && s.opts.includes(o.id) && (o.id !== "length" || n > 0))
      .map((o) => "- " + o.out.replace("{n}", n));
    const join = (...blocks) => blocks.filter(Boolean).join("\n\n");
    const answers = (to) => {
      const list = asksOf(scene).filter((a) => a.to === to && valueOf(a, s).trim());
      const line = (a) => {
        const v = valueOf(a, s).trim();
        return v.includes("\n") ? `- ${a.out}：\n${v.replace(/^/gm, "  ")}` : `- ${a.out}：${v}`;
      };
      return join(list.filter((a) => !a.out).map((a) => valueOf(a, s).trim()).join("\n\n"), list.filter((a) => a.out).map(line).join("\n"));
    };
    let input = answers("input");
    if (input) {
      // 本文中の ``` より長い囲みにして、途中で閉じないようにする
      const longest = Math.max(2, ...(input.match(/`+/g) || []).map((x) => x.length));
      const fence = "`".repeat(longest + 1);
      input = `${INPUT_NOTE}\n\n${fence}text\n${input}\n${fence}`;
    }
    const tones = chosen(TONES, s.tones).join("\n");
    const body = {
      role: f("role"), goal: f("goal"), context: answers("context"), input,
      task: join(f("task"), extra("task").join("\n")),
      format: join([...chosen(FORMATS, s.formats), ...extra("format")].join("\n"), f("format")),
      rules: [tones, f("rules")].filter(Boolean).join(f("rules").startsWith("- ") ? "\n" : "\n\n")
    };
    const parts = FIELDS.filter((k) => body[k]).map((k) => `## ${FIELD_NAMES[k]}\n\n${body[k]}`);
    if (parts.length && s.scene !== "blank") parts.unshift(`# ${scene.name}`);
    return parts.join("\n\n");
  }
  const finalText = (s = state) => (isEdited(s) ? s.manualText : build(s)).trim();

  function score() {
    const has = (k) => (state.fields[k].trim() ? 1 : 0);
    const share = (to) => {
      const list = asksOf(sceneOf(state.scene)).filter((a) => a.to === to && !a.extra);
      return list.filter((a) => valueOf(a).trim()).length / list.length;
    };
    const v = has("role") * 15 + has("goal") * 15 + has("task") * 20 + share("context") * 15 + share("input") * 15 +
      (has("format") || state.formats.length ? 10 : 0) + (has("rules") || state.tones.length ? 10 : 0);
    // 白紙では形式と制約を質問しないので、答えた分だけで満点になるようにする
    return Math.min(100, Math.round(state.scene === "blank" ? v / 0.8 : v));
  }
  const tokens = (text) => {
    // 全角はおおむね1文字1トークン、半角は4文字で1トークンとして概算
    const wide = (text.match(/[^\x00-\u02ff\u2010-\u203a]/gu) || []).length;
    return Math.ceil(wide + ([...text].length - wide) / 4);
  };

  /* ---------- 部品 ---------- */
  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => { if (k in n) n[k] = v; else n.setAttribute(k, v); });
    n.append(...kids);
    return n;
  }
  const button = (props, ...kids) => el("button", { type: "button", ...props }, ...kids);
  function icon(path) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "ico"); svg.setAttribute("aria-hidden", "true");
    p.setAttribute("d", path);
    svg.append(p);
    return svg;
  }

  /* ---------- 1 選ぶ ---------- */
  function renderPick() {
    $("tiles").replaceChildren(...SCENES.map((s) => button(
      { onclick: () => go(s.id) }, icon(s.icon),
      el("span", {}, el("b", { textContent: s.name }), el("small", { textContent: s.desc }),
        ...(hasInput(drafts[s.id]) ? [el("em", { textContent: "前回の入力があります" })] : []))
    )));
  }

  /* ---------- 2 質問 ---------- */
  function renderForm() {
    const scene = sceneOf(state.scene);
    $("fillTitle").textContent = scene.name;
    $("asks").replaceChildren(...asksOf(scene).map((a, i) => {
      const id = "a-" + a.id;
      const box = el(a.big ? "textarea" : "input", { id, placeholder: "例：" + a.ex, value: valueOf(a) });
      if (a.big) box.rows = i ? 2 : 4; else { box.type = "text"; box.autocomplete = "off"; }
      const chips = (a.pick || []).map((p) => button({ textContent: p, onclick: () => { box.value = box.value === p ? "" : p; changed(); } }));
      const changed = () => {
        setValue(a, box.value);
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c.textContent === box.value)));
        render();
      };
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.textContent === box.value)));
      box.addEventListener("input", changed);
      const label = el("label", { className: "q", htmlFor: id }, a.q);
      if (i) label.append(el("small", { textContent: "なくてもOK" }));
      const field = el("div", { className: "field" }, label, box);
      if (chips.length) field.append(el("div", { className: "chips", role: "group", "aria-label": a.q + " 候補" }, ...chips));
      return field;
    }));

    const asked = scene.asks.map((a) => a.field);
    $("fields").replaceChildren(...Object.keys(FIELD_LABELS).filter((k) => !asked.includes(k)).map((k) => {
      const area = el("textarea", { id: "f-" + k, rows: 2, value: state.fields[k], oninput: (e) => { state.fields[k] = e.target.value; render(); } });
      return el("div", { className: "field" }, el("label", { className: "q", htmlFor: "f-" + k, textContent: FIELD_LABELS[k] }), area);
    }));

    $("formats").replaceChildren(...FORMATS.map((d) => button({ textContent: d.name, onclick: () => {
      if (toggle(state.formats, d.id)) {
        if (d.id === "prose") state.formats = state.formats.filter((x) => !PROSE_CONFLICTS.includes(x));
        else if (PROSE_CONFLICTS.includes(d.id)) state.formats = state.formats.filter((x) => x !== "prose");
      }
      render();
    } })));
    $("tones").replaceChildren(...TONES.map((d) => button({ textContent: d.name, onclick: () => {
      if (toggle(state.tones, d.id) && d.not) state.tones = state.tones.filter((x) => x !== d.not);
      render();
    } })));
    $("opts").replaceChildren(...OPTS.map((o) => {
      const box = el("input", { type: "checkbox", role: "switch", checked: state.opts.includes(o.id), onchange: () => {
        const on = toggle(state.opts, o.id);
        render();
        if (on && o.id === "length") $("len").focus();
      } });
      const row = el("div", { className: "opt" }, el("label", { className: "switch" }, box, el("span", { className: "track" }), el("span", { textContent: o.name })));
      if (o.id === "length") row.append(el("div", { className: "num", id: "lenBox" },
        el("input", { type: "number", id: "len", min: "1", step: "50", value: state.len, "aria-label": "文字数の目安", oninput: (e) => { state.len = e.target.value; render(); } }), "字くらい"));
      return row;
    }));
  }
  function toggle(list, id) {
    const i = list.indexOf(id);
    if (i < 0) list.push(id); else list.splice(i, 1);
    return i < 0;
  }

  /* ---------- 3 できたプロンプト ---------- */
  function render() {
    const press = (box, defs, ids) => [...box.children].forEach((b, i) => b.setAttribute("aria-pressed", String(ids.includes(defs[i].id))));
    press($("formats"), FORMATS, state.formats);
    press($("tones"), TONES, state.tones);
    $("lenBox").hidden = !state.opts.includes("length");

    const generated = build();
    if (!isEdited(state)) state.manualText = state.manualBase = generated;
    const text = finalText();
    $("manual").textContent = state.manual ? "書き直しを終える" : "文章を書き直す";
    $("out").hidden = state.manual;
    $("edit").hidden = !state.manual;
    if (state.manual) { if ($("edit").value !== state.manualText) $("edit").value = state.manualText; }
    else $("out").replaceChildren(...(text ? text.split("\n").flatMap((line, i) => [
      i ? "\n" : "", /^#{1,2} /.test(line) ? el("span", { className: "h", textContent: line }) : line
    ]) : ["質問に答えると、ここに依頼文ができあがります。"]));
    $("notice").hidden = !(isEdited(state) && generated !== state.manualBase);

    const v = score(), first = asksOf(sceneOf(state.scene)).find((a) => !valueOf(a).trim() && !a.extra);
    $("score").textContent = v + "%";
    $("bar").style.width = v + "%";
    const advice = !first ? "ばっちりです。このままコピーして使えます。"
      : first.short ? `あとは「${first.short}」を入れると使えます。`
      : `もう使えます。「${first.q}」にも答えると、さらに良くなります。`;
    if ($("advice").textContent !== advice) $("advice").textContent = advice;
    $("stats").textContent = `${[...text].length.toLocaleString()}文字・約${tokens(text).toLocaleString()}トークン`;
    ["copilot", "copy", "save", "download"].forEach((id) => { $(id).disabled = !text; });

    drafts[state.scene] = state;
    store(DRAFT_KEY, drafts);
  }

  /* 状態を丸ごと差し替えて描き直す（元に戻す・呼び出しで使う） */
  function put(next) {
    drafts[next.scene] = next;
    if (state?.scene === next.scene) { state = next; renderForm(); render(); } else store(DRAFT_KEY, drafts);
  }

  /* ---------- 画面の移動：#シーン / #シーン/result ---------- */
  function go(scene, result) {
    const hash = scene ? `#${scene}${result ? "/result" : ""}` : "#";
    if (location.hash === hash || (!scene && !location.hash)) route(); else location.hash = hash;
  }
  function route() {
    const [id, sub] = location.hash.slice(1).split("/");
    const view = !sceneOf(id) ? "pick" : sub === "result" ? "result" : "fill";
    if (view === "pick") renderPick();
    else if (state?.scene !== id || state !== drafts[id]) {
      state = drafts[id] || fresh(id);
      $("detail").open = false;
      renderForm();
      render();
    }
    document.body.dataset.view = view;
    $("back").setAttribute("aria-label", view === "pick" ? "作品一覧へ戻る" : "1つ前へ戻る");
    markSteps();
    scrollTo(0, 0);
    ({ pick: $("pick").querySelector("h2"), fill: $("fillTitle"), result: $("resultTitle") })[view].focus({ preventScroll: true });
  }
  const wide = matchMedia("(min-width: 901px)");
  function markSteps() {
    const view = document.body.dataset.view;
    document.querySelectorAll("[data-step]").forEach((b) => {
      // PCでは質問とプロンプトが並ぶので、2と3の両方が「今ここ」
      const on = b.dataset.step === view || (wide.matches && view !== "pick" && b.dataset.step !== "pick");
      if (on) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = b.dataset.step !== "pick" && !state;
    });
  }
  wide.addEventListener("change", markSteps);

  /* ---------- お知らせ ---------- */
  let timer;
  function toast(msg, label, action) {
    // ダイアログ表示中は、その中に置かないと操作できない
    ($("dlg").open ? $("dlg") : document.body).append($("toast"));
    $("toastMsg").textContent = msg;
    $("toastBtn").hidden = !action;
    $("toastBtn").textContent = label || "";
    $("toastBtn").onclick = () => { $("toast").hidden = true; action(); };
    $("toast").hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { $("toast").hidden = true; }, action ? 8000 : 4000);
  }

  /* ---------- 作ったプロンプト ---------- */
  let box = readBox();
  function readBox() {
    const now = load(BOX_KEY);
    const ok = (x) => x && typeof x.text === "string" && sanitize(x.state);
    if (Array.isArray(now)) return now.filter(ok).map((x) => ({ name: String(x.name ?? ""), named: !!x.named, at: Number(x.at) || 0, text: x.text, state: sanitize(x.state) }));
    // 以前の版で保存したテンプレートを引き継ぐ
    const old = load("day14-templates");
    const list = (Array.isArray(old) ? old : []).filter((t) => t?.state?.fields).map((t) => {
      const s = sanitize({ ...t.state, scene: "blank" });
      return { name: String(t.name), named: true, at: Number(t.at) || Date.now(), text: finalText(s), state: s };
    });
    if (list.length) store(BOX_KEY, list);
    return list;
  }
  function saveBox(next) {
    if (!store(BOX_KEY, next)) return false;
    box = next;
    renderBox();
    return true;
  }
  /* 同じ文章は1件にまとめる。上限を超えたら、名前を変えていない古いものから消す */
  function keep() {
    const text = finalText(), same = box.find((x) => x.text === text);
    const key = asksOf(sceneOf(state.scene))[0];
    const hint = valueOf(key).trim().split("\n")[0];
    const auto = sceneOf(state.scene).name + (hint ? "：" + [...hint].slice(0, 18).join("") + ([...hint].length > 18 ? "…" : "") : "");
    const next = [{ name: same?.name || auto, named: !!same?.named, at: Date.now(), text, state: clone(state) }, ...box.filter((x) => x !== same)];
    while (next.length > BOX_MAX) {
      const i = next.findLastIndex((x) => !x.named);
      next.splice(i > 0 ? i : next.length - 1, 1);
    }
    return saveBox(next);
  }
  function renderBox() {
    $("boxCount").textContent = box.length;
    $("boxEmpty").hidden = box.length > 0;
    $("boxList").replaceChildren(...box.map((x) => {
      const name = el("input", { type: "text", value: x.name, maxLength: 60, onchange: (e) => {
        const v = e.target.value.trim();
        if (!v) { e.target.value = x.name; return; }
        x.name = v; x.named = true;
        toast(store(BOX_KEY, box) ? "名前を変えました" : "このブラウザには保存できませんでした");
      } });
      const date = new Date(x.at).toLocaleString("ja-JP", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
      return el("li", {},
        el("label", {}, "名前（書きかえられます）", name),
        el("p", { textContent: date }),
        el("div", { className: "row" },
          button({ className: "btn primary", textContent: "コピーしてCopilotを開く", onclick: () => copyAndOpen(x.text) }),
          button({ className: "btn", textContent: "コピー", onclick: async () => toast(await toClipboard(x.text) ? "コピーしました。チャットAIに貼り付けてください" : COPY_NG) }),
          button({ className: "btn", textContent: "開いて直す", onclick: () => openSaved(x) }),
          button({ className: "btn quiet", textContent: "削除", onclick: () => {
            const before = box;
            if (saveBox(box.filter((y) => y !== x))) { $("dlgClose").focus(); toast("削除しました", "元に戻す", () => saveBox(before)); }
          } })));
    }));
  }
  function openSaved(x) {
    const before = hasInput(drafts[x.state.scene]) ? clone(drafts[x.state.scene]) : null;
    $("dlg").close();
    put(clone(x.state));
    go(x.state.scene);
    if (before) toast("保存したプロンプトを開きました", "前の入力に戻す", () => put(before));
    else toast("保存したプロンプトを開きました");
  }

  /* ---------- コピーと保存 ---------- */
  const COPY_NG = "コピーできませんでした。文章を選択してコピーしてください";
  async function toClipboard(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const back = document.activeElement, tmp = el("textarea", { value: text });
      tmp.style.cssText = "position:fixed;opacity:0";
      ($("dlg").open ? $("dlg") : document.body).append(tmp);
      tmp.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { /* 戻り値で知らせる */ }
      tmp.remove();
      back?.focus();
      return ok;
    }
  }
  /* 文章はURLに載せず、クリップボードで渡す（業務の内容を履歴やログに残さないため） */
  const COPILOT_URL = "https://copilot.cloud.microsoft/";
  function openCopilot() {
    const w = window.open(COPILOT_URL, "_blank");
    if (w) w.opener = null;
    return !!w;
  }
  /* 先に別タブを開くとコピーに失敗するので、コピーが済んでから開く */
  async function copyAndOpen(text, save) {
    if (!await toClipboard(text)) { toast(COPY_NG); return; }
    const kept = !save || save();
    if (!openCopilot()) toast("コピーしました。Copilotを自動で開けませんでした", "Copilotを開く", openCopilot);
    else toast("コピーしました。Copilotの入力欄に貼り付けてください" + (kept ? "" : "（このブラウザには保存できませんでした）"), "もう一度開く", openCopilot);
  }
  const openBox = () => { renderBox(); $("dlg").showModal(); $("dlgClose").focus(); };

  $("copilot").addEventListener("click", () => copyAndOpen(finalText(), keep));
  $("copy").addEventListener("click", async () => {
    if (!await toClipboard(finalText())) { toast(COPY_NG); return; }
    if (keep()) toast("コピーしました。チャットAIに貼り付けてください。「作ったプロンプト」にも残しました", "見る", openBox);
    else toast("コピーしました。このブラウザには保存できませんでした");
  });
  $("save").addEventListener("click", () => {
    if (keep()) toast("「作ったプロンプト」に保存しました", "見る", openBox);
    else toast("このブラウザには保存できませんでした");
  });
  $("download").addEventListener("click", () => {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    const url = URL.createObjectURL(new Blob([finalText() + "\n"], { type: "text/markdown;charset=utf-8" }));
    el("a", { href: url, download: `prompt-${state.scene}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.md` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("ファイルに保存しました");
  });

  $("manual").addEventListener("click", () => {
    state.manual = !state.manual;
    render();
    if (state.manual) { $("edit").focus(); $("edit").setSelectionRange(0, 0); $("edit").scrollTop = 0; }
  });
  $("edit").addEventListener("input", (e) => {
    if (!isEdited(state)) state.manualBase = build();
    state.manualText = e.target.value;
    render();
  });
  $("rebuild").addEventListener("click", () => {
    const before = clone(state);
    state.manualText = state.manualBase = "";
    render();
    toast("質問の答えから作り直しました", "元に戻す", () => put(before));
  });

  $("sample").addEventListener("click", () => {
    const before = clone(state);
    asksOf(sceneOf(state.scene)).forEach((a) => { if (!a.extra && !valueOf(a).trim()) setValue(a, a.ex); });
    renderForm(); render();
    toast("入力例を入れました。書きかえて使えます", "元に戻す", () => put(before));
  });
  $("reset").addEventListener("click", () => {
    const before = clone(state);
    put(fresh(state.scene));
    scrollTo(0, 0);
    toast("最初の状態に戻しました", "元に戻す", () => put(before));
  });
  $("back").addEventListener("click", (e) => {
    const view = document.body.dataset.view;
    if (view === "pick") return; // リンクのとおり作品一覧へ
    e.preventDefault();
    if (view === "result" && !wide.matches) go(state.scene); else go("");
  });
  $("change").addEventListener("click", () => go(""));
  $("next").addEventListener("click", () => go(state.scene, true));
  document.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.step === "pick") go(""); else go(state.scene, b.dataset.step === "result");
  }));

  $("boxBtn").addEventListener("click", openBox);
  $("dlgClose").addEventListener("click", () => $("dlg").close());
  $("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) $("dlg").close(); });
  $("dlg").addEventListener("close", () => document.body.append($("toast")));

  addEventListener("hashchange", route);
  renderBox();
  route();
})();
