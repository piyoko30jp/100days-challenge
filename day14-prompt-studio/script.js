(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const DRAFT_KEY = "day14-draft";
  const TPL_KEY = "day14-templates";
  const FIELDS = ["role", "goal", "context", "input", "task", "format", "rules"];
  const WEIGHT = { role: 15, goal: 15, context: 15, input: 15, task: 20, format: 10, rules: 10 };
  const VAR_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
  const isNarrow = () => matchMedia("(max-width: 900px)").matches;

  /* ---------- 保存 ---------- */
  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

  /* ---------- 状態 ---------- */
  const sceneOf = (id) => SCENES.find((s) => s.id === id) || SCENES[0];
  const presetFields = (id, lang) => Object.fromEntries(FIELDS.map((k) => [k, sceneOf(id)[lang][k]]));

  function freshState(scene, lang) {
    const s = sceneOf(scene);
    return {
      lang, scene: s.id, fields: presetFields(s.id, lang),
      formats: [...s.formats], tones: [...s.tones], opts: [...s.opts], len: String(LEN_DEFAULT[lang]),
      manual: false, manualText: "", manualBase: ""
    };
  }

  /* 保存データは壊れていることがあるので、使える値だけ取り込む */
  function sanitize(raw) {
    if (!raw || typeof raw !== "object") return null;
    const lang = raw.lang === "en" ? "en" : "ja";
    const s = freshState(raw.scene, lang);
    FIELDS.forEach((k) => { if (typeof raw.fields?.[k] === "string") s.fields[k] = raw.fields[k]; });
    const pick = (list, defs) => defs.map((d) => d.id).filter((id) => list.includes(id));
    if (Array.isArray(raw.formats)) s.formats = pick(raw.formats, FORMATS);
    if (Array.isArray(raw.tones)) s.tones = pick(raw.tones, TONES);
    if (Array.isArray(raw.opts)) s.opts = pick(raw.opts, OPTS);
    if (typeof raw.len === "string") s.len = raw.len;
    if (raw.manual === true) {
      s.manual = true;
      s.manualText = String(raw.manualText ?? "");
      s.manualBase = String(raw.manualBase ?? "");
    }
    return s;
  }

  /* 初期値のままの欄だけを、もう一方の言語の初期値に差し替える */
  function toLang(s, lang) {
    if (s.lang === lang) return s;
    const from = presetFields(s.scene, s.lang), to = presetFields(s.scene, lang);
    const fields = {};
    FIELDS.forEach((k) => { fields[k] = s.fields[k] === from[k] ? to[k] : s.fields[k]; });
    const len = s.len === String(LEN_DEFAULT[s.lang]) ? String(LEN_DEFAULT[lang]) : s.len;
    return { ...s, lang, fields, len };
  }

  let state = sanitize(load(DRAFT_KEY)) || freshState("proofread", "ja");
  let templates = (Array.isArray(load(TPL_KEY)) ? load(TPL_KEY) : [])
    .filter((t) => t && typeof t.name === "string" && sanitize(t.state))
    .map((t) => ({ name: t.name, at: Number(t.at) || 0, state: sanitize(t.state) }));
  let cat = "all";
  let target = "context"; // 穴埋めの挿入先

  const t = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => v), UI[state.lang][key]);
  const snapshot = () => structuredClone(state);

  /* ---------- プロンプト生成 ---------- */
  const lenValue = () => { const n = Math.floor(Number(state.len)); return n > 0 ? n : 0; };

  function build() {
    const L = state.lang, O = OUT[L], f = {};
    FIELDS.forEach((k) => { f[k] = state.fields[k].trim(); });
    const lines = (defs, ids) => defs.filter((d) => ids.includes(d.id)).map((d) => "- " + d.out[L]);
    const extra = (to) => OPTS
      .filter((o) => o.to === to && state.opts.includes(o.id) && (o.id !== "length" || lenValue()))
      .map((o) => "- " + o.out[L].replace("{n}", lenValue()));
    const join = (...blocks) => blocks.filter(Boolean).join("\n\n");

    let input = "";
    if (f.input) {
      // 本文中の ``` より長い囲みにして、途中で閉じないようにする
      const longest = Math.max(2, ...(f.input.match(/`+/g) || []).map((s) => s.length));
      const fence = "`".repeat(longest + 1);
      input = `${O.inputNote}\n\n${fence}text\n${f.input}\n${fence}`;
    }
    const body = {
      role: f.role, goal: f.goal, context: f.context, input,
      task: join(f.task, extra("task").join("\n")),
      format: join([...lines(FORMATS, state.formats), ...extra("format")].join("\n"), f.format),
      rules: [lines(TONES, state.tones).join("\n"), f.rules].filter(Boolean).join(f.rules.startsWith("- ") ? "\n" : "\n\n")
    };
    const parts = FIELDS.filter((k) => body[k]).map((k) => `## ${O[k]}\n\n${body[k]}`);
    if (!parts.length) return "";
    if (state.scene !== "blank") parts.unshift(`# ${sceneOf(state.scene)[L].name}`);
    return parts.join("\n\n") + "\n";
  }

  const edited = () => state.manual && state.manualText !== state.manualBase;
  const finalText = () => (state.manual ? state.manualText : build());
  const varsIn = (text) => [...new Set([...text.matchAll(VAR_RE)].map((m) => m[1]))];

  /* ---------- 完成度 ---------- */
  function rate(k) {
    const v = state.fields[k].trim();
    if (k === "format" && (state.formats.length || v)) return { v: 1 };
    if (k === "rules" && !v && state.tones.length) return { v: 0.6, why: "advShort" };
    if (!v) return { v: 0, why: "advNone" };
    if (varsIn(v).length) return { v: 0.5, why: "advVar" };
    const min = { ja: 8, en: 16 }[state.lang];
    if (k !== "input" && v.length < min) return { v: 0.6, why: "advShort" };
    return { v: 1 };
  }

  function tokenEstimate(text) {
    // 全角はおおむね1文字1トークン、半角は4文字で1トークンとして概算
    const wide = (text.match(/[^\x00-\u02ff\u2010-\u203a]/gu) || []).length;
    return Math.ceil(wide + ([...text].length - wide) / 4);
  }

  /* ---------- 描画 ---------- */
  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k in n) n[k] = v; else n.setAttribute(k, v);
    });
    n.append(...kids);
    return n;
  }
  const button = (props, ...kids) => el("button", { type: "button", ...props }, ...kids);

  function icon(path) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ico");
    svg.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", path);
    svg.append(p);
    return svg;
  }

  /* 言語で変わる部品をまとめて作る */
  function renderStatic() {
    const L = state.lang;
    document.documentElement.lang = L;
    document.title = L === "ja" ? "ビジネス・プロンプト設計スタジオ | Business Prompt Studio" : "Business Prompt Studio";
    document.querySelectorAll("[data-t]").forEach((n) => { n.textContent = t(n.dataset.t); });
    document.querySelectorAll("[data-aria]").forEach((n) => n.setAttribute("aria-label", t(n.dataset.aria)));
    document.querySelectorAll("[data-lang]").forEach((n) => n.setAttribute("aria-pressed", String(n.dataset.lang === L)));
    document.querySelectorAll("label[data-label]").forEach((n) => {
      const k = n.dataset.label;
      n.replaceChildren(t("f_" + k), el("small", { textContent: t("h_" + k) }));
    });
    document.querySelectorAll("textarea[data-f]").forEach((n) => { n.placeholder = t("p_" + n.dataset.f); });

    $("cats").replaceChildren(...CATS.map((c) => button({ textContent: c[L], onclick: () => { cat = c.id; renderScenes(); } })));
    $("scenes").replaceChildren(...SCENES.map((s) => button({ onclick: () => pickScene(s.id) }, icon(s.icon), el("span", { textContent: s[L].name }))));

    const keepFocus = (e) => e.preventDefault(); // 入力欄のカーソル位置を保つ
    $("varList").replaceChildren(
      ...VARS[L].map((v) => button({ textContent: `{{${v}}}`, onmousedown: keepFocus, onclick: () => insertVar(v, false) })),
      button({ textContent: t("varCustom"), onmousedown: keepFocus, onclick: () => insertVar(t("varName"), true) })
    );
    $("formats").replaceChildren(...FORMATS.map((d) => button({ textContent: d[L], onclick: () => toggleFormat(d.id) })));
    $("tones").replaceChildren(...TONES.map((d) => button({ textContent: d[L], onclick: () => toggleTone(d) })));

    $("opts").replaceChildren(...OPTS.map((o) => {
      const box = el("input", { type: "checkbox", role: "switch", onchange: () => { toggle(state.opts, o.id); render(); if (o.id === "length" && box.checked) $("len").focus(); } });
      box.dataset.opt = o.id;
      const row = el("div", { className: "opt" }, el("label", { className: "switch" }, box, el("span", { className: "track" }), el("span", { textContent: o[L] })));
      if (o.id === "length") {
        const num = el("input", { type: "number", id: "len", min: "1", step: "50", inputMode: "numeric", value: state.len, oninput: (e) => { state.len = e.target.value; render(); } });
        num.setAttribute("aria-label", o[L]);
        row.append(el("div", { className: "num", id: "lenBox" }, num, t("lenUnit")));
      }
      return row;
    }));

    $("segs").replaceChildren(...FIELDS.map((k) => button({ onclick: () => jump(k) }, el("i"), el("span", { textContent: t("s_" + k) }))));
    renderTemplates();
  }

  function renderScenes() {
    [...$("cats").children].forEach((b, i) => b.setAttribute("aria-pressed", String(CATS[i].id === cat)));
    [...$("scenes").children].forEach((b, i) => {
      b.hidden = cat !== "all" && SCENES[i].cat !== cat;
      b.setAttribute("aria-pressed", String(SCENES[i].id === state.scene));
    });
  }

  function paint(text) {
    const out = $("out");
    if (!text) {
      out.replaceChildren(el("span", { className: "none", textContent: t(isNarrow() ? "emptySp" : "empty") }));
      return;
    }
    const nodes = [];
    text.trimEnd().split("\n").forEach((line, i) => {
      if (i) nodes.push("\n");
      const kids = [];
      let last = 0;
      for (const m of line.matchAll(VAR_RE)) {
        kids.push(line.slice(last, m.index), el("span", { className: "v", textContent: m[0] }));
        last = m.index + m[0].length;
      }
      kids.push(line.slice(last));
      if (/^#{1,2} /.test(line)) nodes.push(el("span", { className: "h" }, ...kids));
      else nodes.push(...kids);
    });
    out.replaceChildren(...nodes);
  }

  function render() {
    const setPressed = (box, defs, ids) => [...box.children].forEach((b, i) => b.setAttribute("aria-pressed", String(ids.includes(defs[i].id))));
    document.querySelectorAll("textarea[data-f]").forEach((n) => {
      if (n.value !== state.fields[n.dataset.f]) n.value = state.fields[n.dataset.f];
    });
    renderScenes();
    setPressed($("formats"), FORMATS, state.formats);
    setPressed($("tones"), TONES, state.tones);
    document.querySelectorAll("[data-opt]").forEach((n) => { n.checked = state.opts.includes(n.dataset.opt); });
    $("lenBox").hidden = !state.opts.includes("length");
    if ($("len").value !== state.len) $("len").value = state.len;
    $("varTarget").textContent = t("s_" + target);

    // プレビュー
    const generated = build();
    if (state.manual && !edited()) state.manualText = state.manualBase = generated;
    const text = finalText();
    $("manual").checked = state.manual;
    $("out").hidden = state.manual;
    $("edit").hidden = !state.manual;
    if (state.manual) { if ($("edit").value !== text) $("edit").value = text; }
    else paint(text);
    $("notice").hidden = !(edited() && generated !== state.manualBase);

    // 残っている穴埋め
    const left = varsIn(text);
    $("leftVars").hidden = !left.length;
    $("leftLabel").textContent = `${t("left")} ${left.length}`;
    $("leftList").replaceChildren(...left.map((v) => button({ textContent: v, onclick: () => findVar(v) })));

    // 完成度
    const rates = FIELDS.map((k) => ({ k, ...rate(k) }));
    const score = Math.round(rates.reduce((s, r) => s + r.v * WEIGHT[r.k], 0));
    $("score").textContent = $("tabScore").textContent = score + "%";
    [...$("segs").children].forEach((b, i) => {
      b.firstChild.style.setProperty("--v", rates[i].v * 100 + "%");
      b.setAttribute("aria-label", `${t("f_" + rates[i].k)} ${Math.round(rates[i].v * 100)}%`);
    });
    const weak = rates.filter((r) => r.v < 1).sort((a, b) => (1 - b.v) * WEIGHT[b.k] - (1 - a.v) * WEIGHT[a.k])[0];
    const advice = weak ? t(weak.why, { x: t("f_" + weak.k) }) : t("advDone");
    if ($("advice").textContent !== advice) $("advice").textContent = advice;

    const empty = !text.trim();
    $("chars").textContent = [...text.trimEnd()].length.toLocaleString();
    $("tokens").textContent = t("about") + (empty ? 0 : tokenEstimate(text)).toLocaleString();
    $("copy").disabled = $("download").disabled = empty;

    store(DRAFT_KEY, state);
  }

  function setPane(name) {
    document.body.dataset.pane = name;
    document.querySelectorAll("[data-go]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.go === name)));
  }

  function replaceState(next) {
    const langChanged = next.lang !== state.lang;
    state = next;
    if (langChanged) renderStatic();
    render();
  }

  /* ---------- トースト ---------- */
  let toastTimer;
  function toast(msg, undo) {
    // ダイアログ表示中は、その中に置かないと操作できない
    ($("dlg").open ? $("dlg") : document.body).append($("toast"));
    $("toastMsg").textContent = msg;
    $("toastUndo").hidden = !undo;
    $("toastUndo").onclick = () => { $("toast").hidden = true; undo(); };
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $("toast").hidden = true; }, undo ? 8000 : 3000);
  }
  /* 元に戻すとき、表示言語だけは今のものを保つ */
  const undoTo = (before) => () => replaceState(toLang(before, state.lang));

  /* ---------- 操作 ---------- */
  function toggle(list, id) {
    const i = list.indexOf(id);
    if (i < 0) list.push(id); else list.splice(i, 1);
    return i < 0;
  }
  function toggleFormat(id) {
    if (toggle(state.formats, id)) {
      if (id === "prose") state.formats = state.formats.filter((x) => !PROSE_CONFLICTS.includes(x));
      else if (PROSE_CONFLICTS.includes(id)) state.formats = state.formats.filter((x) => x !== "prose");
    }
    render();
  }
  function toggleTone(d) {
    if (toggle(state.tones, d.id) && d.not) state.tones = state.tones.filter((x) => x !== d.not);
    render();
  }

  function pickScene(id) {
    if (id === state.scene) return;
    const before = snapshot();
    const old = presetFields(state.scene, state.lang);
    const mine = (k) => state.fields[k].trim() !== "" && state.fields[k] !== old[k];
    const next = freshState(id, state.lang);
    // 自分で書いた背景と入力は、シーンを変えても残す（白紙のときは空にする）
    const kept = id === "blank" ? [] : ["context", "input"].filter(mine);
    kept.forEach((k) => { next.fields[k] = state.fields[k]; });
    const lost = FIELDS.some((k) => mine(k) && !kept.includes(k));
    Object.assign(next, { len: state.len, manual: state.manual, manualText: state.manualText, manualBase: state.manualBase });
    replaceState(next);
    if (lost) toast(t("sceneChanged"), undoTo(before));
  }

  function insertVar(name, select) {
    const n = $("f-" + target);
    n.focus();
    const start = n.selectionStart, text = `{{${name}}}`;
    // execCommand なら Ctrl+Z で戻せる。使えない環境では直接書き込む
    if (!document.execCommand("insertText", false, text)) {
      n.setRangeText(text, start, n.selectionEnd, "end");
      n.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (select) n.setSelectionRange(start + 2, start + 2 + name.length);
  }

  function jump(k) {
    setPane("make");
    const n = $("f-" + k);
    n.focus({ preventScroll: true });
    n.scrollIntoView({ block: "center" });
  }

  function findVar(name) {
    const locate = (n) => {
      const m = [...n.value.matchAll(VAR_RE)].find((x) => x[1] === name);
      if (m) n.setSelectionRange(m.index, m.index + m[0].length);
    };
    if (state.manual) { $("edit").focus(); locate($("edit")); return; }
    const k = FIELDS.find((x) => varsIn(state.fields[x]).includes(name));
    if (k) { jump(k); locate($("f-" + k)); }
  }

  async function copy() {
    const text = finalText().trimEnd();
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const tmp = el("textarea", { value: text });
      tmp.style.cssText = "position:fixed;opacity:0";
      document.body.append(tmp);
      tmp.select();
      try { ok = document.execCommand("copy"); } catch { /* 下で失敗を伝える */ }
      tmp.remove();
      $("copy").focus();
    }
    const n = varsIn(text).length;
    toast(!ok ? t("copyFail") : n ? t("copiedLeft", { n }) : t("copied"));
  }

  const stamp = () => {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  };
  function download() {
    const url = URL.createObjectURL(new Blob([finalText().trimEnd() + "\n"], { type: "text/markdown;charset=utf-8" }));
    el("a", { href: url, download: `prompt-${state.scene}-${stamp()}.md` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t("downloaded"));
  }

  /* ---------- マイテンプレート ---------- */
  function renderTemplates() {
    $("myCount").textContent = templates.length;
    $("tplEmpty").hidden = templates.length > 0;
    $("tplList").replaceChildren(...templates.map((x) => {
      const date = new Date(x.at).toLocaleDateString(state.lang === "ja" ? "ja-JP" : "en-US");
      const open = button({ className: "load", onclick: () => {
        const before = snapshot();
        $("dlg").close();
        replaceState(toLang(structuredClone(x.state), state.lang));
        toast(t("loaded", { x: x.name }), undoTo(before));
      } }, el("b", { textContent: x.name }), el("small", { textContent: `${sceneOf(x.state.scene)[state.lang].name} / ${date}` }));
      const del = button({ className: "btn quiet", textContent: t("del"), onclick: () => {
        const before = templates;
        if (saveTemplates(templates.filter((y) => y !== x))) {
          $("dlgClose").focus();
          toast(t("deleted", { x: x.name }), () => saveTemplates(before));
        }
      } });
      del.setAttribute("aria-label", `${t("del")}: ${x.name}`);
      return el("li", {}, open, del);
    }));
  }
  function saveTemplates(next) {
    if (!store(TPL_KEY, next)) { toast(t("saveFail")); return false; }
    templates = next;
    renderTemplates();
    return true;
  }
  function openTemplates(focusName) {
    $("tplName").value = sceneOf(state.scene)[state.lang].name;
    $("dlg").showModal();
    if (focusName) $("tplName").select(); else $("dlgClose").focus();
  }

  /* ---------- 準備 ---------- */
  $("fields").append(...["role", "goal", "context", "input", "task"].map((k) => {
    const label = el("label", { htmlFor: "f-" + k });
    label.dataset.label = k;
    const area = el("textarea", { id: "f-" + k, rows: k === "role" || k === "goal" ? 2 : 4 });
    area.dataset.f = k;
    return el("div", { className: "field" }, label, area);
  }));

  document.querySelectorAll("textarea[data-f]").forEach((n) => {
    n.addEventListener("input", () => { state.fields[n.dataset.f] = n.value; render(); });
    n.addEventListener("focus", () => { target = n.dataset.f; $("varTarget").textContent = t("s_" + target); });
  });
  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => replaceState(toLang(state, b.dataset.lang))));
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { setPane(b.dataset.go); scrollTo(0, 0); }));

  $("manual").addEventListener("change", (e) => {
    const before = snapshot(), had = edited();
    state.manual = e.target.checked;
    state.manualText = state.manualBase = state.manual ? build() : "";
    render();
    if (state.manual) $("edit").focus();
    else if (had) toast(t("manualOff"), undoTo(before));
  });
  $("edit").addEventListener("input", (e) => {
    if (!edited()) state.manualBase = build();
    state.manualText = e.target.value;
    render();
  });
  $("rebuild").addEventListener("click", () => {
    const before = snapshot();
    state.manualText = state.manualBase = build();
    render();
    toast(t("manualOff"), undoTo(before));
  });

  $("copy").addEventListener("click", copy);
  $("download").addEventListener("click", download);
  $("reset").addEventListener("click", () => {
    const before = snapshot();
    replaceState(freshState(state.scene, state.lang));
    toast(t("resetDone"), undoTo(before));
  });

  $("save").addEventListener("click", () => openTemplates(true));
  $("myBtn").addEventListener("click", () => openTemplates(false));
  $("dlgClose").addEventListener("click", () => $("dlg").close());
  $("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) $("dlg").close(); });
  $("dlg").addEventListener("close", () => document.body.append($("toast")));
  $("saveForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("tplName").value.trim();
    if (!name) return;
    const before = templates, had = templates.some((x) => x.name === name);
    const next = [{ name, at: Date.now(), state: snapshot() }, ...templates.filter((x) => x.name !== name)];
    if (saveTemplates(next)) toast(t(had ? "overwritten" : "saved", { x: name }), had ? () => saveTemplates(before) : null);
  });

  setPane("make");
  renderStatic();
  render();
})();
