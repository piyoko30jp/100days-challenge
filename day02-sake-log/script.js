(() => {
  "use strict";

  const STORAGE_KEY = "sake-tasting-log:v1";
  const TYPES = ["純米大吟醸", "大吟醸", "純米吟醸", "吟醸", "特別純米", "純米酒", "本醸造", "生酒・その他"];
  const PARAMS = [
    { key: "sweetness", label: "甘辛度" },
    { key: "aroma", label: "香り" },
    { key: "body", label: "キレ・ボディ" },
  ];

  const $ = (id) => document.getElementById(id);
  const form = $("sake-form");
  const nameInput = $("name");
  const message = $("form-message");
  const starsBox = $("stars");
  const sortSelect = $("sort");
  const filterSelect = $("filter-type");
  const cardList = $("card-list");
  const emptyText = $("empty");

  // ---------- 保存と読み込み ----------

  function sampleItems() {
    const day = 24 * 60 * 60 * 1000;
    return [
      {
        id: "sample-1", sample: true,
        name: "獺祭", brewery: "山口県 / 旭酒造", type: "純米大吟醸",
        sweetness: 2, aroma: 5, body: 2, rating: 5,
        memo: "フルーティーな吟醸香。よく冷やしてワイングラスで。",
        createdAt: Date.now() - day,
      },
      {
        id: "sample-2", sample: true,
        name: "亀齢", brewery: "長野県 / 岡崎酒造", type: "純米吟醸",
        sweetness: 3, aroma: 4, body: 3, rating: 4,
        memo: "やわらかな旨みときれいな後味。食中酒にぴったり。",
        createdAt: Date.now() - 3 * day,
      },
    ];
  }

  function isValidItem(item) {
    const inRange = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
    return Boolean(item) && typeof item.name === "string" && typeof item.id === "string" &&
      inRange(item.rating) && PARAMS.every((p) => inRange(item[p.key]));
  }

  function save(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (error) {
      return false;
    }
  }

  // サンプルは初回アクセス（保存データがまだ無いとき）だけ。全部削除した後は復活させない。
  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return sampleItems();
    }

    if (raw === null) {
      const samples = sampleItems();
      save(samples);
      return samples;
    }

    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(isValidItem);
    } catch (error) {
      // 壊れたデータは上書きされる前に退避しておく
      try { localStorage.setItem(STORAGE_KEY + ":backup", raw); } catch (e) { /* 保存不可 */ }
    }
    return [];
  }

  let items = load();

  // ---------- 画面の組み立て ----------

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(time) {
    const d = new Date(time);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
  }

  function createCard(item) {
    const card = el("article", "sake-card");

    const top = el("div", "card-top");
    const tags = el("div", "tags");
    tags.append(el("span", "tag", item.type));
    if (item.sample) tags.append(el("span", "tag tag-sample", "サンプル"));
    top.append(tags, el("span", "card-date", formatDate(item.createdAt)));
    card.append(top, el("h3", "card-name", item.name));

    if (item.brewery) card.append(el("p", "card-brewery", item.brewery));

    const stars = el("p", "card-stars");
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", `総合評価 5点中${item.rating}点`);
    stars.append(el("span", "filled", "★".repeat(item.rating)), "★".repeat(5 - item.rating));
    card.append(stars);

    const gauges = el("div", "gauges");
    PARAMS.forEach(({ key, label }) => {
      const row = el("div", "gauge");
      const track = el("span", "gauge-track");
      const fill = el("span", "gauge-fill");
      fill.style.width = `${item[key] * 20}%`;
      track.append(fill);
      row.append(el("span", "", label), track, el("span", "gauge-value", String(item[key])));
      gauges.append(row);
    });
    card.append(gauges);

    if (item.memo) card.append(el("p", "card-memo", item.memo));

    const actions = el("div", "card-actions");
    const remove = el("button", "delete-button", "✕ 削除");
    remove.type = "button";
    remove.setAttribute("aria-label", `${item.name}の記録を削除`);
    remove.addEventListener("click", () => deleteItem(item));
    actions.append(remove);
    card.append(actions);

    return card;
  }

  function render() {
    const type = filterSelect.value;
    const visible = items
      .filter((item) => !type || item.type === type)
      .sort((a, b) => {
        if (sortSelect.value === "rating" && a.rating !== b.rating) return b.rating - a.rating;
        return b.createdAt - a.createdAt;
      });

    cardList.replaceChildren(...visible.map(createCard));

    $("count").textContent = type ? `${visible.length} / ${items.length}件` : `${items.length}件`;
    emptyText.hidden = visible.length > 0;
    emptyText.textContent = items.length === 0
      ? "まだ記録がありません。最初の一杯を記録してみましょう。"
      : "このタイプの記録はまだありません。";
  }

  function deleteItem(item) {
    if (!window.confirm(`「${item.name}」の記録を削除しますか？`)) return;
    items = items.filter((other) => other.id !== item.id);
    save(items);
    render();
  }

  // ---------- フォーム ----------

  TYPES.forEach((type) => {
    $("type").add(new Option(type, type));
    filterSelect.add(new Option(type, type));
  });

  for (let n = 1; n <= 5; n++) {
    const label = el("label", "star");
    const radio = el("input");
    radio.type = "radio";
    radio.name = "rating";
    radio.value = String(n);
    radio.setAttribute("aria-label", `星${n}`);
    label.append(radio, "★");
    starsBox.append(label);
  }

  function selectedRating() {
    const checked = starsBox.querySelector("input:checked");
    return checked ? Number(checked.value) : 0;
  }

  function paintStars(count) {
    [...starsBox.children].forEach((star, i) => star.classList.toggle("is-on", i < count));
  }

  starsBox.addEventListener("change", () => {
    paintStars(selectedRating());
    message.textContent = "";
  });
  starsBox.addEventListener("pointerover", (event) => {
    const star = event.target.closest(".star");
    if (star && event.pointerType === "mouse") paintStars(Number(star.querySelector("input").value));
  });
  starsBox.addEventListener("pointerleave", () => paintStars(selectedRating()));

  function updatePills() {
    PARAMS.forEach(({ key }) => { $(`${key}-value`).textContent = $(key).value; });
  }
  PARAMS.forEach(({ key }) => $(key).addEventListener("input", updatePills));

  nameInput.addEventListener("input", () => {
    nameInput.removeAttribute("aria-invalid");
    message.textContent = "";
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const rating = selectedRating();

    if (!name) {
      message.textContent = "銘柄名を入力してください。";
      nameInput.setAttribute("aria-invalid", "true");
      nameInput.focus();
      return;
    }
    if (!rating) {
      message.textContent = "総合評価の星を選んでください。";
      starsBox.querySelector("input").focus();
      return;
    }

    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      brewery: $("brewery").value.trim(),
      type: $("type").value,
      rating,
      memo: $("memo").value.trim(),
      createdAt: Date.now(),
    };
    PARAMS.forEach(({ key }) => { item[key] = Number($(key).value); });

    if (!save([item, ...items])) {
      message.textContent = "保存できませんでした。ブラウザの設定や空き容量を確認してください。";
      return;
    }
    items = [item, ...items];

    form.reset();
    paintStars(0);
    updatePills();
    message.textContent = "";
    // 絞り込み中でも、追加した記録が見えるようにする
    if (filterSelect.value && filterSelect.value !== item.type) filterSelect.value = "";
    render();
  });

  sortSelect.addEventListener("change", render);
  filterSelect.addEventListener("change", render);

  // 別のタブで変更されたときに同期する
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    items = load();
    render();
  });

  updatePills();
  render();
})();
