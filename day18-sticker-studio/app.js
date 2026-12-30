(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const flat = s => s.replace(/\s*\n\s*/g, '');
  const KEY = 'day18-sticker-studio', IMG = KEY + ':img:';
  const MARGIN = 10, SRC_MAX = 800;

  /* ---------- 状態と保存 ---------- */
  const newStyle = () => ({ font: 'maru', size: 52, color: '#4A3B32', stroke: 6, angle: 0, layout: 'auto', tx: null, ty: null, scale: 1, ix: 0, iy: 0, rim: 0, bg: null });
  const poseJa = k => (POSES[k] ? POSES[k][0] : k || '');
  const newSlot = (id, p) => ({ id, text: p[0], pose: poseJa(p[1]), sample: false, copied: false, style: newStyle() });
  const freshState = () => ({
    v: 1, tab: 'plan', theme: 'peek', size: 'wide', char: 'ひよこ', detail: '', tone: 'bold', cur: 0, talkBg: 'blue', stageBg: 'check',
    slots: THEMES[0].phrases.slice(0, 8).map((p, i) => newSlot(i, p)), stock: [], checks: {}, copy: null, titleNo: 0, icon: 0
  });
  let state = load();
  const images = {};   // id -> 元画像のcanvas
  const cuts = {};     // id -> 背景を消した結果 {key, canvas, box, clear}
  let swapPhrase = null, picking = false, storageFull = false;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1 && Array.isArray(s.slots) && s.slots.length === 8 && THEMES.some(t => t.id === s.theme) && SIZES[s.size]) {
        const f = freshState();
        const merged = { ...f, ...s };
        merged.slots = s.slots.map((x, i) => ({ ...f.slots[i], ...x, style: { ...newStyle(), ...x.style } }));
        return merged;
      }
    } catch (e) { /* 壊れた保存データは使わない */ }
    return freshState();
  }
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    $('#saved').textContent = '保存中…';
    saveTimer = setTimeout(flush, 250);
  }
  function flush() {
    clearTimeout(saveTimer);
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      $('#saved').textContent = storageFull ? '画像の一部は未保存' : '保存しました';
    } catch (e) { $('#saved').textContent = '保存できません'; }
  }
  window.addEventListener('pagehide', flush);

  function saveImage(id) {
    const c = images[id];
    try {
      if (!c) { localStorage.removeItem(IMG + id); return; }
      let url = c.toDataURL('image/webp', .92);
      if (!url.startsWith('data:image/webp')) url = hasAlpha(c) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .92);
      localStorage.setItem(IMG + id, url);
    } catch (e) {
      storageFull = true;
      try { localStorage.removeItem(IMG + id); } catch (e2) { /* 保存が使えない環境 */ }
      toast('保存容量がいっぱいです。この画像は、ページを閉じる前にPNGで保存してください。');
    }
  }
  const hasAlpha = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; };

  let toastTimer;
  function toast(msg, action, fn) {
    const t = $('#toast'), b = $('button', t);
    $('span', t).textContent = msg;
    b.hidden = !action; b.textContent = action || '';
    b.onclick = () => { t.hidden = true; fn && fn(); };
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, action ? 8000 : 4000);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const a = document.createElement('textarea');
      a.value = text; a.style.cssText = 'position:fixed;opacity:0';
      document.body.append(a); a.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* 非対応 */ }
      a.remove();
      if (!ok) toast('コピーできませんでした。文字を選んでコピーしてください。');
      return ok;
    }
  }
  function flash(btn, msg) { const o = btn.dataset.label || (btn.dataset.label = btn.textContent); btn.textContent = msg; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = o; }, 1800); }

  const theme = () => THEMES.find(t => t.id === state.theme);
  const imageCount = () => state.slots.filter(s => images[s.id]).length;
  const readyCount = () => state.slots.filter(s => images[s.id] && !s.sample).length;

  /* ---------- 画面の切り替え ---------- */
  const views = { plan: renderPlan, prompt: renderPrompt, edit: renderEdit, publish: renderPublish };
  function go(tab, focus) {
    state.tab = tab; picking = false;
    $$('main > section').forEach(s => { s.hidden = s.id !== tab; });
    $$('.steps button').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    views[tab](); progress(); save();
  }
  function progress() {
    const set = (t, v) => { $(`.steps [data-tab="${t}"] em`).textContent = v; };
    set('plan', `${state.slots.filter(s => s.text.trim()).length}/8`);
    set('prompt', `${state.slots.filter(s => s.copied).length}/8`);
    set('edit', `${imageCount()}/8`);
    set('publish', `${CHECKS.filter(c => state.checks[c.id]).length}/${CHECKS.length}`);
  }
  $('.steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { go(b.dataset.tab); if (scrollY > 80) scrollTo(0, 0); } });
  $('.steps').addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const k = Object.keys(views); go(k[(k.indexOf(state.tab) + d + 4) % 4], true);
  });
  const next = (tab, label, note = '') => `<div class="next"><span class="note">${note}</span><button type="button" class="btn primary" data-go="${tab}">${label}</button></div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { go(b.dataset.go); scrollTo(0, 0); } });

  /* ---------- 1 企画 ---------- */
  function stockList() {
    const used = new Set(state.slots.map(s => flat(s.text)));
    const own = state.stock.filter(p => !used.has(p[0]));
    const seen = new Set(own.map(p => p[0]));
    return own.concat(theme().phrases.filter(p => !used.has(p[0]) && !seen.has(p[0])));
  }
  function renderPlan() {
    $('#plan').innerHTML = `
      <div class="block"><h2>テーマを選ぶ</h2><p class="lead">選ぶと、最小販売単位の8個分のセリフとポーズが下に並びます。</p>
        <div class="themes">${THEMES.map(t => `<button type="button" class="theme" data-theme="${t.id}" aria-pressed="${t.id === state.theme}" style="--c:${t.color}"><i></i><span><strong>${t.name}</strong><small>${t.sub}</small></span></button>`).join('')}</div>
      </div>
      <div class="block"><div class="row between"><h2>8個のセリフとポーズ</h2><button type="button" class="btn small" data-act="shuffle">別の組み合わせにする</button></div>
        <p class="note">文字はそのまま書き換えられます。矢印で順番を入れ替えられます。</p>
        ${swapPhrase ? `<div class="swapbar" role="status"><span><b>「${esc(swapPhrase[0])}」</b>をどこに入れますか？ 入れ替えたいカードを選んでください。</span><button type="button" class="btn small" data-act="cancelSwap">やめる</button></div>` : ''}
        <ol class="ideas">${state.slots.map((s, i) => `<li class="idea" data-i="${i}">
          <div class="row"><span class="no">${i + 1}</span><span class="tools">
            <button type="button" class="icon" data-act="up" aria-label="${i + 1}番を前へ" ${i ? '' : 'disabled'}>◀</button>
            <button type="button" class="icon" data-act="down" aria-label="${i + 1}番を後ろへ" ${i < 7 ? '' : 'disabled'}>▶</button></span></div>
          <input class="field phrase" data-f="text" value="${esc(flat(s.text))}" maxlength="24" aria-label="${i + 1}番のセリフ" placeholder="セリフ（なしでもOK）">
          <input class="field pose" data-f="pose" value="${esc(s.pose)}" maxlength="80" list="poseList" aria-label="${i + 1}番のポーズ" placeholder="ポーズ・表情">
          ${swapPhrase ? `<button type="button" class="swap" data-act="swapHere"><span>${esc(flat(s.text)) || '（文字なし）'}</span>ここと入れ替える</button>` : ''}
        </li>`).join('')}</ol>
        <datalist id="poseList">${Object.values(POSES).map(p => `<option value="${p[0]}">`).join('')}</datalist>
      </div>
      <div class="block"><h2>ほかのセリフ候補</h2><p class="lead">選ぶと、上の8個のどれかと入れ替えられます。</p>
        <div class="chips">${stockList().map(p => `<button type="button" class="chip" data-stock="${esc(p[0])}" aria-pressed="${!!swapPhrase && swapPhrase[0] === p[0]}">${esc(p[0])}</button>`).join('')}</div>
        <form class="add"><input class="field" maxlength="24" aria-label="自分で考えたセリフ" placeholder="自分で考えたセリフ"><button class="btn">追加する</button></form>
      </div>
      ${next('prompt', '次へ：プロンプトを作る')}`;
  }
  const snapshot = () => JSON.stringify(state);
  const restore = s => { state = JSON.parse(s); go(state.tab); };
  function fillPhrases(list) { state.slots.forEach((s, i) => { s.text = list[i][0]; s.pose = poseJa(list[i][1]); s.copied = false; }); state.copy = null; }
  function setSwap(p) {
    const empty = state.slots.findIndex(s => !s.text.trim());
    if (empty >= 0) { putPhrase(empty, p); return; }
    swapPhrase = p; renderPlan(); $('.swapbar').scrollIntoView({ block: 'center' });
  }
  function putPhrase(i, p) {
    const s = state.slots[i], old = flat(s.text);
    if (old && !theme().phrases.some(q => q[0] === old) && !state.stock.some(q => q[0] === old)) state.stock.unshift([old, s.pose]);
    s.text = p[0]; s.pose = poseJa(p[1]); s.copied = false; state.copy = null; swapPhrase = null;
    renderPlan(); progress(); save(); toast(`${i + 1}番に「${p[0]}」を入れました。`);
  }
  $('#plan').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.theme && t.dataset.theme !== state.theme) {
      const before = snapshot(), th = THEMES.find(x => x.id === t.dataset.theme);
      Object.assign(state, { theme: th.id, tone: th.tone, titleNo: 0 }); setSize(th.size); fillPhrases(th.phrases); swapPhrase = null;
      renderPlan(); progress(); save(); $(`[data-theme="${th.id}"]`).focus({ preventScroll: true });
      toast('8個のセリフを入れ替えました。', '元に戻す', () => restore(before));
    }
    if (t.dataset.stock) setSwap(stockList().find(p => p[0] === t.dataset.stock));
    const i = +(t.closest('.idea')?.dataset.i ?? -1), a = t.dataset.act;
    if (a === 'shuffle') {
      const before = snapshot(), l = theme().phrases.slice();
      for (let n = l.length - 1; n > 0; n--) { const r = Math.floor(Math.random() * (n + 1)); [l[n], l[r]] = [l[r], l[n]]; }
      fillPhrases(l); swapPhrase = null; renderPlan(); progress(); save(); toast('8個のセリフを選び直しました。', '元に戻す', () => restore(before));
    }
    if (a === 'cancelSwap') { swapPhrase = null; renderPlan(); }
    if (a === 'swapHere') putPhrase(i, swapPhrase);
    if (a === 'up' || a === 'down') {
      const j = i + (a === 'up' ? -1 : 1), s = state.slots;
      [s[i], s[j]] = [s[j], s[i]]; renderPlan(); save();
      const b = $(`.idea[data-i="${j}"] [data-act="${a}"]`); (b.disabled ? $(`.idea[data-i="${j}"] .icon:not(:disabled)`) : b).focus();
    }
  });
  $('#plan').addEventListener('input', e => {
    const li = e.target.closest('.idea'); if (!li) return;
    const s = state.slots[li.dataset.i]; s[e.target.dataset.f] = e.target.value; s.copied = false;
    if (e.target.dataset.f === 'text') state.copy = null;
    progress(); save();
  });
  $('#plan').addEventListener('change', e => {   // セリフを変えたら候補一覧にも反映する
    if (e.target.dataset.f === 'text') { const c = $('#plan .chips'); c.innerHTML = stockList().map(p => `<button type="button" class="chip" data-stock="${esc(p[0])}">${esc(p[0])}</button>`).join(''); }
  });
  $('#plan').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('input', e.target).value.trim(); if (!v) return;
    if (state.slots.some(s => flat(s.text) === v)) { toast('そのセリフは、もう8個の中にあります。'); return; }
    const g = POSE_GUESS.find(r => r[0].test(v)), p = [v, g ? g[1] : 'wave'];
    if (!state.stock.some(q => q[0] === v)) state.stock.unshift(p);
    save(); setSwap(p);
  });

  /* ---------- 2 プロンプト ---------- */
  const charEn = () => { const m = CHARACTERS.find(c => state.char.includes(c[0])); return m ? m[1] : ''; };
  function poseEn(ja) { const p = Object.values(POSES).find(x => x[0] === ja.trim()); return p ? p[1] : ja.trim() ? `(described in Japanese) ${ja.trim()}` : 'standing naturally with a gentle smile'; }
  function buildPrompt(s, i) {
    const en = charEn(), name = state.char.trim(), wide = state.size !== 'normal';
    const who = en ? `one cute ${en} character` + (CHARACTERS.some(c => c[0] === name) ? '' : ` (in Japanese: ${name})`) : `one cute original character (in Japanese: ${name || 'マスコット'})`;
    return [
      `A single sticker illustration of ${who}.`,
      state.detail.trim() && `Character details (in Japanese): ${state.detail.trim()}.`,
      `Pose and expression: ${poseEn(s.pose)}.`,
      `Mood: ${theme().mood}.`,
      `Art style: ${TONES.find(t => t.id === state.tone).en}.`,
      wide ? 'Composition: low and wide horizontal layout, aspect ratio about 2:1, the character placed compactly and simply so it stays readable at a small size.' : 'Composition: one character, centered, simple silhouette that stays readable at a small size.',
      i > 0 && 'Keep exactly the same character design, proportions, colors and line style as the first image in this series.',
      'Background: plain solid pure white (#FFFFFF), no scenery, no gradient, no ground shadow, no checkerboard pattern. Use a clear closed outline so the character separates from the white background.',
      'Do not draw any text, letters, numbers, speech bubbles, logos or watermarks.',
      'Leave generous empty white margin on all four sides (at least 15%), keep the whole drawing inside the frame. Original character design only, not resembling any existing character.'
    ].filter(Boolean).join(' ');
  }
  const FACE = {
    water: '<g fill="#e9cfc6" stroke="#8b7b70" stroke-width="1"><path d="M14 38C12 18 27 9 37 10c13 0 24 12 22 29-1 13-13 17-23 17S15 51 14 38Z"/></g><g fill="#d9a39c" opacity=".6"><circle cx="24" cy="39" r="6"/><circle cx="50" cy="39" r="6"/></g><g stroke="#6d5f56" stroke-width="1.3" fill="none" stroke-linecap="round"><path d="M25 31q3-3 6 0M43 31q3-3 6 0M34 39q3 3 6 0"/></g>',
    bold: '<g fill="#f6d98a" stroke="#4a3b32" stroke-width="4" stroke-linejoin="round"><path d="M13 39C10 17 27 8 38 9c14 1 24 13 21 31-2 13-13 16-23 16S14 52 13 39Z"/></g><g fill="#4a3b32"><circle cx="28" cy="32" r="3"/><circle cx="46" cy="32" r="3"/></g><path d="M33 40q4 4 8 0" stroke="#4a3b32" stroke-width="3" fill="none" stroke-linecap="round"/>',
    line: '<g fill="#fff" stroke="#4a3b32" stroke-width="2"><path d="M14 38C14 18 25 10 37 10s23 9 23 28c0 14-11 18-23 18S14 52 14 38Z"/></g><g fill="#4a3b32"><circle cx="29" cy="33" r="1.8"/><circle cx="45" cy="33" r="1.8"/></g><path d="M33 41h8" stroke="#4a3b32" stroke-width="2" stroke-linecap="round"/>'
  };
  function renderPrompt() {
    $('#prompt').innerHTML = `
      <div class="two">
        <div class="block"><h2>キャラクター</h2><p class="lead">選ぶか、自由に入力してください。</p>
          <div class="chips" id="charChips">${CHARACTER_CHIPS.map(c => `<button type="button" class="chip" data-char="${c}" aria-pressed="${c === state.char}">${c}</button>`).join('')}</div>
          <p style="margin-top:12px"><label class="label" for="char">キャラクター名</label><input class="field" id="char" maxlength="24" value="${esc(state.char)}"></p>
          <p style="margin-top:12px"><label class="label" for="detail">見た目の特徴（なくてもOK）</label><input class="field" id="detail" maxlength="80" value="${esc(state.detail)}" placeholder="例：丸い体、赤いマフラー、ほっぺがピンク"></p>
        </div>
        <div class="block" style="margin-top:0"><h2>絵柄のトーン</h2><p class="lead">8個すべてに同じ絵柄を指定します。</p>
          <div class="tones">${TONES.map(t => `<button type="button" class="tone" data-tone="${t.id}" aria-pressed="${t.id === state.tone}"><svg viewBox="0 0 74 64" aria-hidden="true">${FACE[t.id]}</svg><strong>${t.name}</strong><small>${t.sub}</small></button>`).join('')}</div>
        </div>
      </div>
      <div class="block"><h2>8個分の英語プロンプト</h2>
        <ol class="howto note"><li>1番をコピーして、GeminiやChatGPTなどの画像生成AIに貼り付けます。</li><li>気に入った絵ができたら、<b>同じチャットのまま</b>2番から順に貼り付けると、キャラクターがそろいやすくなります。</li><li>できた画像を保存して、次の「文字入れ＆透過」で読み込みます。</li></ol>
        <p class="fixed"><b>自動で入る指示</b><span>背景は白</span><span>文字なし</span><span>余白たっぷり</span></p>
        <button type="button" class="btn small" data-copyall>8個まとめてコピー</button>
        <div class="prompts">${state.slots.map((s, i) => `<article class="prompt"><div class="row between"><h3>${i + 1}. ${esc(flat(s.text)) || '（文字なし）'}</h3><button type="button" class="btn small ${s.copied ? 'on' : ''}" data-copy="${i}" style="flex:none">${s.copied ? 'コピー済み' : 'コピー'}</button></div><p lang="en" tabindex="0"></p></article>`).join('')}</div>
      </div>
      ${next('edit', '次へ：画像を読み込む')}`;
    updatePrompts();
  }
  function updatePrompts() { $$('#prompt .prompt p').forEach((p, i) => { p.textContent = buildPrompt(state.slots[i], i); }); }
  function promptChanged() {
    state.slots.forEach(s => { s.copied = false; });
    $$('[data-copy]').forEach(b => { b.textContent = 'コピー'; delete b.dataset.label; b.classList.remove('on'); });
    $$('[data-char]').forEach(b => b.setAttribute('aria-pressed', b.dataset.char === state.char));
    $$('[data-tone]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tone === state.tone));
    updatePrompts(); progress(); save();
  }
  $('#prompt').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.char) { state.char = $('#char').value = t.dataset.char; state.copy = null; promptChanged(); }
    if (t.dataset.tone) { state.tone = t.dataset.tone; promptChanged(); }
    if (t.dataset.copy) {
      const i = +t.dataset.copy, s = state.slots[i];
      if (await copy(buildPrompt(s, i))) { s.copied = true; t.textContent = 'コピー済み'; t.classList.add('on'); progress(); save(); toast(`${i + 1}番をコピーしました。画像生成AIに貼り付けてください。`); }
    }
    if ('copyall' in t.dataset && await copy(state.slots.map((s, i) => `[${i + 1}]\n${buildPrompt(s, i)}`).join('\n\n'))) flash(t, 'コピーしました');
  });
  $('#prompt').addEventListener('input', e => {
    if (e.target.id === 'char') { state.char = e.target.value; state.copy = null; promptChanged(); }
    if (e.target.id === 'detail') { state.detail = e.target.value; promptChanged(); }
  });

  /* ---------- 画像の読み込みと背景透過 ---------- */
  const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function loadImg(url) { return new Promise((ok, ng) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ng; im.src = url; }); }
  async function toSource(url) {
    const im = await loadImg(url), k = Math.min(1, SRC_MAX / Math.max(im.width, im.height));
    const c = makeCanvas(im.width * k, im.height * k), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    return c;
  }
  const hex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const dist = (d, i, c) => Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]);

  /* 四すみの色から背景色を推定。すみが透明なら透過済みとみなす */
  function guessBg(c) {
    const x = c.getContext('2d'), n = Math.min(6, c.width, c.height), cs = [];
    let clear = 0;
    [[0, 0], [c.width - n, 0], [0, c.height - n], [c.width - n, c.height - n]].forEach(([a, b]) => {
      const d = x.getImageData(a, b, n, n).data, s = [0, 0, 0]; let al = 0;
      for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; al += d[i + 3]; }
      const m = d.length / 4;
      if (al / m < 128) clear++; else cs.push(s.map(v => v / m));
    });
    if (clear >= 2) return { on: false, color: '#ffffff', tol: 40, all: false, seeds: [] };
    const near = a => cs.filter(b => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 40).length;
    cs.sort((a, b) => near(b) - near(a) || (b[0] + b[1] + b[2]) - (a[0] + a[1] + a[2]));
    return { on: true, color: hex(cs[0]), tol: 40, all: false, seeds: [] };
  }

  function getCut(s) {
    const src = images[s.id]; if (!src) return null;
    const bg = s.style.bg || (s.style.bg = guessBg(src));
    const key = JSON.stringify(bg);
    if (cuts[s.id] && cuts[s.id].key === key) return cuts[s.id];
    const w = src.width, h = src.height, img = src.getContext('2d').getImageData(0, 0, w, h), d = img.data;
    if (bg.on) {
      const gone = new Uint8Array(w * h), stack = [], cols = [rgb(bg.color), ...bg.seeds.map(p => rgb(p.color))];
      const flood = (col, no) => {
        while (stack.length) {
          const p = stack.pop(); if (gone[p]) continue;
          const i = p * 4; if (d[i + 3] > 10 && dist(d, i, col) > bg.tol) continue;
          gone[p] = no; const x = p % w;
          if (x > 0) stack.push(p - 1); if (x < w - 1) stack.push(p + 1); if (p >= w) stack.push(p - w); if (p < w * (h - 1)) stack.push(p + w);
        }
      };
      if (bg.all) cols.forEach((c, n) => { for (let p = 0; p < w * h; p++) if (!gone[p] && dist(d, p * 4, c) <= bg.tol) gone[p] = n + 1; });
      else {
        for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
        for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
        flood(cols[0], 1);
        bg.seeds.forEach((q, n) => { stack.push(clamp(Math.floor(q.y * h), 0, h - 1) * w + clamp(Math.floor(q.x * w), 0, w - 1)); flood(cols[n + 1], n + 2); });
      }
      /* 境目の1ピクセルは半透明にし、混ざった背景色を取りのぞく */
      for (let p = 0; p < w * h; p++) {
        const i = p * 4;
        if (gone[p]) { d[i + 3] = 0; continue; }
        const x = p % w, n = (x > 0 && gone[p - 1]) || (x < w - 1 && gone[p + 1]) || (p >= w && gone[p - w]) || (p < w * (h - 1) && gone[p + w]);
        if (!n) continue;
        const c = cols[n - 1], a = clamp((dist(d, i, c) - bg.tol * .5) / 70, .15, 1);
        for (let k = 0; k < 3; k++) d[i + k] = clamp((d[i + k] - (1 - a) * c[k]) / a, 0, 255);
        d[i + 3] *= a;
      }
    }
    let x0 = w, y0 = h, x1 = -1, y1 = -1, clear = 0;
    for (let p = 0; p < w * h; p++) {
      if (d[p * 4 + 3] < 24) { clear++; continue; }
      const x = p % w, y = (p / w) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const c = makeCanvas(w, h); c.getContext('2d').putImageData(img, 0, 0);
    return (cuts[s.id] = { key, canvas: c, box: x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1], clear: clear / (w * h) });
  }

  async function addFiles(files, at) {
    const list = [...files].filter(f => f.type.startsWith('image/'));
    if (!list.length) { toast('画像ファイルを選んでください。'); return; }
    const order = list.length === 1 ? [at] : [...Array(8).keys()].map(n => (at + n) % 8).filter((i, n) => n === 0 || !images[state.slots[i].id] || state.slots[i].sample);
    let done = 0, bad = 0;
    for (const f of list) {
      if (done >= order.length) break;
      const url = URL.createObjectURL(f);
      try { putImage(state.slots[order[done]], await toSource(url), false); done++; } catch (e) { bad++; }
      URL.revokeObjectURL(url);
    }
    if (done) state.cur = order[0];
    if (state.tab === 'edit') renderEdit();
    progress(); save();
    if (bad) toast(`${bad}枚の画像を読み込めませんでした。PNGかJPEGで試してください。`);
    else if (done < list.length) toast(`${done}枚を読み込みました。空きがないため、残り${list.length - done}枚は入っていません。`);
    else if (!storageFull) toast(`${done}枚を読み込みました。`);
  }
  function putImage(s, canvas, sample) {
    images[s.id] = canvas; delete cuts[s.id]; s.sample = sample;
    Object.assign(s.style, { bg: guessBg(canvas), scale: 1, ix: 0, iy: 0 });
    saveImage(s.id);
  }

  /* 見本のひよこ。白背景・白いおなかで、透過の動きも確かめられる */
  function sampleSvg(n) {
    const eyes = ['<circle cx="165" cy="150" r="9"/><circle cx="235" cy="150" r="9"/>', '<path d="M152 152q13-16 26 0M222 152q13-16 26 0" fill="none" stroke-width="7"/>', '<path d="M152 148q13 14 26 0M222 148q13 14 26 0" fill="none" stroke-width="7"/>'][n % 3];
    const arm = n % 2 ? '<path d="M95 215q-52-8-58-58 34 4 66 26z"/><path d="M305 215q52-8 58-58-34 4-66 26z"/>' : '<path d="M95 205q-40 24-38 62 34-4 52-28z"/><path d="M305 215q52-8 58-58-34 4-66 26z"/>';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#fff"/><g stroke="#4a3b32" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="#f6d67f">${arm}<path d="M160 322v28m-14 0h28M240 322v28m-14 0h28" fill="none" stroke="#c98a4b"/><path d="M192 62q-14-28 4-36 2 16 10 22 6-14 20-12-10 12-14 26z"/><path d="M200 58c72 0 112 62 112 138 0 82-46 128-112 128S88 278 88 196c0-76 40-138 112-138z"/><path d="M200 214c42 0 62 24 62 52 0 34-26 50-62 50s-62-16-62-50c0-28 20-52 62-52z" fill="#fff" stroke="none"/><path d="M184 168q16-14 32 0-16 20-32 0z" fill="#e39a5a" stroke-width="5"/></g><g fill="#eab0a4"><ellipse cx="134" cy="178" rx="17" ry="11"/><ellipse cx="266" cy="178" rx="17" ry="11"/></g><g fill="#4a3b32" stroke="#4a3b32" stroke-linecap="round">${eyes}</g></svg>`;
  }
  async function addSamples() {
    const cur = state.slots[state.cur];
    let n = 0;
    for (const s of state.slots) { if (!images[s.id]) putImage(s, await toSource('data:image/svg+xml,' + encodeURIComponent(sampleSvg(n))), true); n++; }
    state.cur = state.slots.indexOf(cur); renderEdit(); progress(); save();
    toast('見本のひよこを空きに入れました。あとで自分の画像に入れ替えられます。');
  }

  /* ---------- スタンプの描画（編集・一覧・書き出し共通） ---------- */
  const fontOf = (st, px) => { const f = FONTS.find(x => x.id === st.font) || FONTS[0]; return round(st) ? `500 ${px}px "Yu Gothic Medium","BIZ UDPGothic","Noto Sans CJK JP",sans-serif` : `bold ${px}px ${f.css},${f.fb}`; };
  /* 丸ゴシックがない端末では、ゴシックを丸い線で太らせて丸みを出す */
  const round = st => (st.font === 'maru' && fontMissing('maru') ? .075 : 0);
  const layoutOf = (st, H) => (st.layout === 'auto' ? (H < 240 ? 'right' : 'bottom') : st.layout);
  const measureCtx = makeCanvas(1, 1).getContext('2d');

  function twoLines(t) {
    const hint = BREAKS.map(b => b.split('|')).find(b => t.startsWith(b.join('')));
    if (hint) return [hint[0], t.slice(hint[0].length)];
    let cuts2 = [];
    if (window.Intl && Intl.Segmenter) cuts2 = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(t)].map(x => x.index).filter(Boolean);
    cuts2 = cuts2.filter(i => !/[ぁぃぅぇぉっゃゅょーァィゥェォッャュョ、。！？!?…〜~]/.test(t[i]));
    if (!cuts2.length) return null;
    const m = cuts2.reduce((a, b) => (Math.abs(b - t.length / 2) < Math.abs(a - t.length / 2) ? b : a));
    return [t.slice(0, m), t.slice(m)];
  }
  function fitText(st, lines, maxW, maxH) {
    measureCtx.font = fontOf(st, 100);
    const w = Math.max(...lines.map(l => measureCtx.measureText(l).width)) / 100 * st.size, h = lines.length * st.size * 1.14, a = Math.abs(st.angle) * Math.PI / 180;
    const bw = w * Math.cos(a) + h * Math.sin(a), bh = w * Math.sin(a) + h * Math.cos(a), pad = st.stroke * 2 + st.size * round(st);
    const f = Math.min(1, (maxW - pad) / bw, (maxH - pad) / bh);
    return { lines, size: st.size * f, w: w * f, h: h * f, bw: bw * f + pad, bh: bh * f + pad, shrunk: f < .98 };
  }
  function plan(s, W, H) {
    const st = s.style, raw = s.text.trim(), iw = W - MARGIN * 2, ih = H - MARGIN * 2, lay = layoutOf(st, H), has = !!images[s.id];
    let box = [MARGIN, MARGIN, iw, ih], text = null;
    if (raw) {
      const side = lay === 'left' || lay === 'right', alone = !has;
      const maxW = side && !alone ? iw * .56 : iw, maxH = side || lay === 'over' || alone ? ih : ih * .5;
      const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
      text = fitText(st, lines, maxW, maxH);
      if (lines.length === 1 && lines[0].length >= 6) { const two = twoLines(lines[0]), t2 = two && fitText(st, two, maxW, maxH); if (t2 && t2.size > text.size * 1.25) text = t2; }
      let cx = W / 2, cy = H / 2;
      if (!alone) {
        if (lay === 'bottom') { cy = H - MARGIN - text.bh / 2; box = [MARGIN, MARGIN, iw, Math.max(ih * .5, ih - text.bh * .8)]; }
        if (lay === 'top') { cy = MARGIN + text.bh / 2; const h = Math.max(ih * .5, ih - text.bh * .8); box = [MARGIN, H - MARGIN - h, iw, h]; }
        if (lay === 'right') { cx = W - MARGIN - maxW / 2; box = [MARGIN, MARGIN, iw * .44, ih]; }
        if (lay === 'left') { cx = MARGIN + maxW / 2; box = [MARGIN + iw * .56, MARGIN, iw * .44, ih]; }
      }
      if (st.tx != null) cx = st.tx * W;
      if (st.ty != null) cy = st.ty * H;
      text.x = clamp(cx, MARGIN + text.bw / 2, W - MARGIN - text.bw / 2);
      text.y = clamp(cy, MARGIN + text.bh / 2, H - MARGIN - text.bh / 2);
    }
    const cut = getCut(s); let img = null;
    if (cut && cut.box) {
      const rim = st.rim, [bx, by, bw, bh] = cut.box, k = Math.min((box[2] - rim * 2) / bw, (box[3] - rim * 2) / bh) * st.scale, w = bw * k, h = bh * k;
      img = { src: cut.canvas, from: [bx, by, bw, bh], x: box[0] + (box[2] - w) / 2 + st.ix * W, y: box[1] + (box[3] - h) / 2 + st.iy * H, w, h };
      img.over = img.x - rim < 0 || img.y - rim < 0 || img.x + w + rim > W + .01 || img.y + h + rim > H + .01;
    }
    return { img, text };
  }
  function drawArt(x, img, rim, k) {
    if (rim > 0) {
      const p = rim + 1, c = makeCanvas((img.w + p * 2) * k, (img.h + p * 2) * k), y = c.getContext('2d');
      y.imageSmoothingQuality = 'high';
      for (let a = 0; a < 32; a++) y.drawImage(img.src, ...img.from, (p + Math.cos(a * Math.PI / 16) * rim) * k, (p + Math.sin(a * Math.PI / 16) * rim) * k, img.w * k, img.h * k);
      y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, c.width, c.height);
      x.drawImage(c, img.x - p, img.y - p, c.width / k, c.height / k);
    }
    x.drawImage(img.src, ...img.from, img.x, img.y, img.w, img.h);
  }
  function drawSticker(canvas, s, k = 1) {
    const { w: W, h: H } = SIZES[state.size], p = plan(s, W, H), st = s.style;
    canvas.width = W * k; canvas.height = H * k;
    const x = canvas.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingQuality = 'high';
    if (p.img) drawArt(x, p.img, st.rim, k);
    if (p.text) {
      const t = p.text; x.save(); x.translate(t.x, t.y); x.rotate(st.angle * Math.PI / 180);
      x.font = fontOf(st, t.size); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      const ys = t.lines.map((l, i) => (i - (t.lines.length - 1) / 2) * t.size * 1.14);
      if (st.stroke > 0) { x.strokeStyle = '#fff'; x.lineWidth = st.stroke * 2 + t.size * round(st); t.lines.forEach((l, i) => x.strokeText(l, 0, ys[i])); }
      if (round(st)) { x.strokeStyle = st.color; x.lineWidth = t.size * round(st); t.lines.forEach((l, i) => x.strokeText(l, 0, ys[i])); }
      x.fillStyle = st.color; t.lines.forEach((l, i) => x.fillText(l, 0, ys[i])); x.restore();
    }
    return p;
  }
  /* メイン画像・タブ画像：イラストだけを余白つきでおさめる */
  function drawIcon(canvas, s, W, H) {
    canvas.width = W; canvas.height = H;
    const cut = getCut(s); if (!cut || !cut.box) return;
    const m = W > 200 ? MARGIN : 4, r = s.style.rim * (W > 200 ? 1 : .4), [bx, by, bw, bh] = cut.box, k = Math.min((W - (m + r) * 2) / bw, (H - (m + r) * 2) / bh), x = canvas.getContext('2d');
    x.imageSmoothingQuality = 'high';
    drawArt(x, { src: cut.canvas, from: [bx, by, bw, bh], x: (W - bw * k) / 2, y: (H - bh * k) / 2, w: bw * k, h: bh * k }, r, 1);
  }
  const toBlob = c => new Promise((ok, ng) => c.toBlob(b => (b ? ok(b) : ng(new Error('PNG'))), 'image/png'));
  async function stickerBlob(s) { const c = makeCanvas(1, 1); drawSticker(c, s, 1); return toBlob(c); }
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  const no2 = i => String(i + 1).padStart(2, '0');

  /* 端末にない書体は代わりの書体になるので、描画結果を比べて判定する */
  const fontCache = {};
  function fontMissing(id) {
    if (id in fontCache) return fontCache[id];
    const f = FONTS.find(x => x.id === id), shot = ff => { const c = makeCanvas(90, 40), x = c.getContext('2d'); x.font = `30px ${ff}`; x.fillText('あ永ふ', 0, 30); return c.toDataURL(); };
    return (fontCache[id] = shot(`${f.css},${f.fb}`) === shot(f.fb));
  }

  /* ---------- 3 加工 ---------- */
  const cur = () => state.slots[state.cur];
  let lastPlan = null;
  function setSize(size) { if (state.size !== size) { state.size = size; state.slots.forEach(s => { s.style.tx = s.style.ty = null; s.copied = false; }); } }
  const slider = (f, label, min, max, step, val, unit = '') => `<label class="slider"><span>${label}</span><input type="range" data-st="${f}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${val}${unit}</output></label>`;

  function renderEdit() {
    const s = cur(), st = s.style, has = !!images[s.id], bg = has ? (st.bg || (st.bg = guessBg(images[s.id]))) : null, sz = SIZES[state.size];
    const open = $$('#edit details').map(d => d.open), left = $('#edit .thumbs')?.scrollLeft || 0;
    $('#edit').innerHTML = `
      <div class="thumbs">${state.slots.map((x, i) => `<button type="button" class="thumb ${images[x.id] ? '' : 'empty'}" data-slot="${i}" aria-pressed="${i === state.cur}"><canvas></canvas><span>${i + 1}. ${esc(flat(x.text)) || '文字なし'}</span></button>`).join('')}</div>
      <div class="editor">
        <div class="stage" data-slot="${state.cur}">
          <div class="canvasbox ${has ? '' : 'empty-stage'}" data-bg="${state.stageBg}"><canvas id="stage" aria-label="${state.cur + 1}番のスタンプ。文字やイラストをドラッグして動かせます"></canvas>
          ${has ? '' : `<div class="dropzone"><strong>${state.cur + 1}番「${esc(flat(s.text)) || '文字なし'}」の画像を入れてください</strong><span class="note">ここにドラッグ＆ドロップ。複数枚なら、空いている番号に順番に入ります。</span><button type="button" class="btn primary" data-act="file">画像を選ぶ</button><button type="button" class="link" data-act="sample">まだ画像がないので、見本で試す</button></div>`}</div>
          ${has ? `<div class="row between"><p class="note" id="stageNote" role="status"></p><div class="row" style="margin:0" role="group" aria-label="確認用の背景">${[['check', '透過'], ['blue', '水色'], ['dark', '暗い']].map(b => `<button type="button" class="btn small ${state.stageBg === b[0] ? 'on' : ''}" data-stagebg="${b[0]}" aria-pressed="${state.stageBg === b[0]}">${b[1]}</button>`).join('')}</div></div>
          <div class="row"><button type="button" class="btn primary" data-act="png">この1枚をPNG保存</button><button type="button" class="btn" data-act="file">画像を入れ替え</button><button type="button" class="link" data-act="remove">画像を外す</button></div>` : ''}
        </div>
        <div>
          <div class="panel"><h3>大きさ（8個共通）</h3><div class="seg">${Object.entries(SIZES).map(([k, v]) => `<button type="button" data-size="${k}" aria-pressed="${k === state.size}">${v.name}<small>${v.w}×${v.h}</small></button>`).join('')}</div>
            ${state.size === 'normal' ? '' : '<p class="note">横長は場所をとりませんが、文字や絵が小さいと「見づらい」として審査に通らないことがあります。</p>'}</div>
          ${has ? `<div class="panel"><h3>背景を消す</h3>
            <label class="check"><input type="checkbox" id="bgOn" ${bg.on ? 'checked' : ''}>背景を透明にする</label>
            ${bg.on ? `${slider('tol', '消す強さ', 5, 160, 1, bg.tol)}
            <div class="row"><button type="button" class="btn small ${picking ? 'on' : ''}" data-act="pick" aria-pressed="${picking}">${picking ? '画像の消したい所をクリック' : '残った所をクリックで消す'}</button>${bg.seeds.length ? '<button type="button" class="link" data-act="unpick">ひとつ戻す</button>' : ''}</div>
            <details><summary>色を指定して消す</summary><label class="check"><input type="color" id="bgColor" value="${bg.color}">消す背景の色</label><label class="check"><input type="checkbox" id="bgAll" ${bg.all ? 'checked' : ''}>絵の内側にある同じ色も消す</label></details>` : ''}</div>` : ''}
          <div class="panel"><h3>文字を入れる</h3>
            <label class="label" for="caption">セリフ（改行できます）</label><textarea class="field" id="caption" rows="2" maxlength="40">${esc(s.text)}</textarea>
            <div class="seg" role="group" aria-label="書体">${FONTS.map(f => `<button type="button" data-font="${f.id}" aria-pressed="${f.id === st.font}">${f.name}</button>`).join('')}</div>
            ${fontMissing(st.font) ? `<p class="note">この端末にはこの書体がないため、${st.font === 'maru' ? 'ゴシックに丸みをつけて' : '近い書体で'}表示しています。</p>` : ''}
            <div class="swatches" role="group" aria-label="文字の色">${TEXT_COLORS.map(c => `<button type="button" class="swatch" data-color="${c[0]}" style="--c:${c[0]}" title="${c[1]}" aria-label="${c[1]}" aria-pressed="${c[0].toLowerCase() === st.color.toLowerCase()}"></button>`).join('')}<input type="color" id="textColor" value="${st.color}" aria-label="文字の色を自由に選ぶ"></div>
            ${slider('size', '文字の大きさ', 18, 120, 1, st.size)}
            ${slider('stroke', '白フチの太さ', 0, 16, 1, st.stroke)}
            ${has ? `<div><span class="label">文字の場所</span><div class="seg">${[['bottom', '下'], ['top', '上'], ['left', '左'], ['right', '右'], ['over', '重ねる']].map(l => `<button type="button" data-layout="${l[0]}" aria-pressed="${layoutOf(st, sz.h) === l[0]}">${l[1]}</button>`).join('')}</div></div>` : ''}
            <details><summary>文字の角度・位置を細かく調整</summary>${slider('angle', '角度', -15, 15, 1, st.angle, '°')}${slider('tx', '左右', 0, 100, 1, 50, '%')}${slider('ty', '上下', 0, 100, 1, 50, '%')}</details>
            <button type="button" class="btn" data-act="applyAll">この文字スタイル（書体・色・フチ・サイズ）を他の7個に適用</button></div>
          ${has ? `<div class="panel"><details><summary>イラストの大きさ・位置・白フチ</summary>${slider('scale', '大きさ', 40, 200, 1, Math.round(st.scale * 100), '%')}${slider('ix', '左右', -50, 50, 1, Math.round(st.ix * 100))}${slider('iy', '上下', -50, 50, 1, Math.round(st.iy * 100))}${slider('rim', '絵の白フチ', 0, 10, 1, st.rim)}<button type="button" class="btn small" data-act="resetArt">自動の配置に戻す</button></details></div>` : ''}
        </div>
      </div>
      ${next('publish', '次へ：トーク画面で確認する', `画像 ${imageCount()} / 8個`)}`;
    $$('#edit details').forEach((d, i) => { if (open.length === $$('#edit details').length) d.open = open[i]; });
    $('#edit .thumbs').scrollLeft = left;
    paint(); $$('#edit .thumb').forEach((_, i) => paintThumb(i));
  }
  const paintThumb = i => drawSticker($$('#edit .thumb canvas')[i], state.slots[i], .5);
  let paintReq;
  function paintSoon() { cancelAnimationFrame(paintReq); paintReq = requestAnimationFrame(() => { paint(); paintThumb(state.cur); }); }
  function paint() {
    const c = $('#stage'); if (!c) return;
    const s = cur(), { w: W, h: H } = SIZES[state.size];
    lastPlan = drawSticker(c, s, 2); c.classList.toggle('pick', picking);
    const put = (f, v) => { const el = $(`#edit [data-st="${f}"]`); if (el && document.activeElement !== el) { el.value = v; el.nextElementSibling.textContent = Math.round(v) + (el.dataset.unit || ''); } };
    if (lastPlan.text) { put('tx', lastPlan.text.x / W * 100); put('ty', lastPlan.text.y / H * 100); }
    put('ix', s.style.ix * 100); put('iy', s.style.iy * 100);
    const n = $('#stageNote'); if (!n) return;
    const cut = getCut(s);
    let msg = '文字とイラストは、ドラッグで動かせます。', warn = true;
    if (picking) { msg = '透明にしたい場所をクリックしてください。'; warn = false; }
    else if (!cut.box) msg = '絵がすべて消えています。「消す強さ」を弱めてください。';
    else if (cut.clear < .02) msg = '背景がまだ残っています。';
    else if (lastPlan.img.over) msg = 'イラストが枠からはみ出しています。';
    else if (lastPlan.text && lastPlan.text.shrunk) { msg = '文字は、枠におさまる大きさに自動で縮めています。'; warn = false; }
    else warn = false;
    n.textContent = msg; n.className = warn ? 'warn' : 'note';
  }

  const edit = $('#edit');
  let fileSlot = 0;
  edit.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    const s = cur(), st = s.style, d = t.dataset;
    const redraw = sel => { renderEdit(); save(); if (sel) $(sel)?.focus({ preventScroll: true }); };
    if (d.slot) { state.cur = +d.slot; picking = false; redraw(`.thumb[data-slot="${d.slot}"]`); }
    if (d.size) { setSize(d.size); redraw(`[data-size="${d.size}"]`); }
    if (d.font) { st.font = d.font; redraw(`[data-font="${d.font}"]`); }
    if (d.color) { st.color = d.color; redraw(`[data-color="${d.color}"]`); }
    if (d.layout) { st.layout = d.layout; st.tx = st.ty = null; redraw(`[data-layout="${d.layout}"]`); }
    if (d.stagebg) { state.stageBg = d.stagebg; redraw(`[data-stagebg="${d.stagebg}"]`); }
    switch (d.act) {
      case 'file': fileSlot = state.cur; $('#file').value = ''; $('#file').click(); break;
      case 'sample': await addSamples(); break;
      case 'pick': picking = !picking; redraw('[data-act="pick"]'); break;
      case 'unpick': st.bg.seeds.pop(); redraw('[data-act="pick"]'); break;
      case 'resetArt': Object.assign(st, { scale: 1, ix: 0, iy: 0, rim: 0 }); redraw('[data-act="resetArt"]'); break;
      case 'png': try { download(await stickerBlob(s), `${no2(state.cur)}.png`); toast(`${no2(state.cur)}.png を保存しました。`); } catch (err) { toast('PNGを作れませんでした。もう一度お試しください。'); } break;
      case 'applyAll': {
        const before = snapshot();
        state.slots.forEach(x => { if (x !== s) Object.assign(x.style, { font: st.font, color: st.color, stroke: st.stroke, size: st.size }); });
        redraw('[data-act="applyAll"]'); toast('他の7個にも同じ文字スタイルを適用しました。', '元に戻す', () => restore(before)); break;
      }
      case 'remove': {
        const old = images[s.id], wasSample = s.sample, oldStyle = { ...st };
        delete images[s.id]; delete cuts[s.id]; s.sample = false; saveImage(s.id); redraw(); progress();
        toast('画像を外しました。', '元に戻す', () => { images[s.id] = old; s.sample = wasSample; s.style = oldStyle; saveImage(s.id); go(state.tab); }); break;
      }
    }
  });
  edit.addEventListener('input', e => {
    const t = e.target, s = cur(), st = s.style, f = t.dataset.st;
    if (t.id === 'caption') { s.text = t.value; state.copy = null; $('.thumb[aria-pressed="true"] span').textContent = `${state.cur + 1}. ${flat(s.text) || '文字なし'}`; progress(); }
    else if (t.id === 'textColor') st.color = t.value;
    else if (t.id === 'bgColor') st.bg.color = t.value;
    else if (f) {
      const v = +t.value; t.nextElementSibling.textContent = v + (t.dataset.unit || '');
      if (f === 'tol') st.bg.tol = v; else if (['scale', 'ix', 'iy', 'tx', 'ty'].includes(f)) st[f] = v / 100; else st[f] = v;
    } else return;
    paintSoon(); save();
  });
  edit.addEventListener('change', e => {
    const bg = cur().style.bg;
    if (e.target.id === 'bgOn') { bg.on = e.target.checked; picking = false; renderEdit(); save(); $('#bgOn').focus({ preventScroll: true }); }
    if (e.target.id === 'bgAll') { bg.all = e.target.checked; paintSoon(); save(); }
    if (e.target.id === 'textColor') $$('.swatch').forEach(b => b.setAttribute('aria-pressed', b.dataset.color.toLowerCase() === e.target.value));
  });

  /* ドラッグで文字・イラストを動かす */
  let drag = null;
  const at = e => { const r = $('#stage').getBoundingClientRect(), z = SIZES[state.size]; return [(e.clientX - r.left) / r.width * z.w, (e.clientY - r.top) / r.height * z.h]; };
  edit.addEventListener('pointerdown', e => {
    if (e.target.id !== 'stage' || !lastPlan) return;
    const [x, y] = at(e), s = cur(), { img, text } = lastPlan;
    if (picking) {
      if (!img || !cuts[s.id]) return;
      const u = Math.floor(img.from[0] + (x - img.x) / img.w * img.from[2]), v = Math.floor(img.from[1] + (y - img.y) / img.h * img.from[3]), src = images[s.id];
      if (u < 0 || v < 0 || u >= src.width || v >= src.height || !cuts[s.id].canvas.getContext('2d').getImageData(u, v, 1, 1).data[3]) { toast('そこはもう透明です。'); return; }
      s.style.bg.seeds.push({ x: (u + .5) / src.width, y: (v + .5) / src.height, color: hex([...src.getContext('2d').getImageData(u, v, 1, 1).data].slice(0, 3)) });
      renderEdit(); save(); return;
    }
    const onText = text && Math.abs(x - text.x) < text.bw / 2 + 4 && Math.abs(y - text.y) < text.bh / 2 + 4;
    if (!onText && !img) return;
    drag = { onText, x, y, ox: onText ? text.x : s.style.ix, oy: onText ? text.y : s.style.iy };
    e.target.setPointerCapture(e.pointerId);
  });
  edit.addEventListener('pointermove', e => {
    if (!drag) return;
    const [x, y] = at(e), st = cur().style, { w: W, h: H } = SIZES[state.size];
    if (drag.onText) { st.tx = clamp((drag.ox + x - drag.x) / W, 0, 1); st.ty = clamp((drag.oy + y - drag.y) / H, 0, 1); }
    else { st.ix = clamp(drag.ox + (x - drag.x) / W, -.5, .5); st.iy = clamp(drag.oy + (y - drag.y) / H, -.5, .5); }
    paintSoon();
  });
  ['pointerup', 'pointercancel'].forEach(n => edit.addEventListener(n, () => { if (drag) { drag = null; save(); } }));

  $('#file').addEventListener('change', e => { if (e.target.files.length) addFiles(e.target.files, fileSlot); });
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  document.addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); if (state.tab === 'edit') edit.classList.add('dragging'); } });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) edit.classList.remove('dragging'); });
  document.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault(); edit.classList.remove('dragging');
    if (state.tab !== 'edit') go('edit');
    addFiles(e.dataTransfer.files, +(e.target.closest?.('[data-slot]')?.dataset.slot ?? state.cur));
  });
  document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (state.tab === 'edit' && f.length) { e.preventDefault(); addFiles(f, state.cur); } });

  /* ---------- 4 プレビュー・申請 ---------- */
  /* 公式規格：全角は2文字、半角は1文字として数える */
  const units = s => [...s].reduce((n, c) => n + (/[\x20-\x7e\uff61-\uff9f]/.test(c) ? 1 : 2), 0);
  function makeCopy() {
    const th = theme(), c = state.char.trim() || 'なかま', en = (charEn() || 'mascot').split(/ with |,| \(/)[0];
    const titles = th.titles.map(t => t.replace('{c}', c)).filter(t => units(t) <= 40);
    const title = titles[state.titleNo % titles.length];
    const words = state.slots.map(s => flat(s.text).trim()).filter(Boolean);
    let desc = '';
    for (let n = 3; n >= 0 && (!desc || units(desc) > 160); n--) desc = th.desc.replace('{c}', c) + (n && words.length >= n ? words.slice(0, n).map(w => `「${w}」`).join('') + 'など、すぐ使える言葉をそろえました。' : '');
    const tags = [...th.tags];
    if (state.char.trim()) tags.unshift(c);
    TAG_RULES.forEach(([r, t]) => { if (words.some(w => r.test(w))) tags.push(t); });
    return { title, desc, tags: [...new Set(tags)].slice(0, 14), enTitle: th.en[0].replace('{c}', en.replace(/\b[a-z]/g, x => x.toUpperCase())), enDesc: th.en[1].replace('{c}', en) };
  }
  const LIMIT = { title: 40, desc: 160, enTitle: 40, enDesc: 160 };
  function autoCheck(id) {
    const imgs = state.slots.filter(s => images[s.id]), samples = imgs.filter(s => s.sample).length;
    if (id === 'count') { const n = 8 - imgs.length; return n ? [false, `あと${n}個の画像が必要です`] : samples ? [false, `見本の画像が${samples}個残っています`] : [true, '8個の画像がそろっています']; }
    if (id === 'alpha') {
      if (!imgs.length) return [false, 'まだ画像がありません'];
      const bad = state.slots.map((s, i) => { const c = getCut(s); return c && (!c.box || c.clear < .02) ? i + 1 : 0; }).filter(Boolean);
      return bad.length ? [false, `${bad.join('・')}番を確認してください`] : [true, '読み込んだ画像はすべて透過されています'];
    }
    if (id === 'png') return imgs.length ? [true, `この画面から保存すると ${SIZES[state.size].w}×${SIZES[state.size].h}px の透過PNGになります`] : [false, 'まだ画像がありません'];
    const over = Object.keys(LIMIT).some(k => units(state.copy[k]) > LIMIT[k] || !state.copy[k].trim());
    return over ? [false, '空欄か、文字数オーバーの項目があります'] : [true, '文字数内です（全角は2文字として計算）'];
  }
  const field = (k, label, rows) => `<div class="copyfield"><div class="row"><label class="label" for="c-${k}">${label}</label><span class="row"><span class="note count" data-count="${k}"></span><button type="button" class="btn small" data-copyfield="${k}">コピー</button></span></div>${rows ? `<textarea class="field" id="c-${k}" data-copytext="${k}" rows="${rows}">${esc(state.copy[k])}</textarea>` : `<input class="field" id="c-${k}" data-copytext="${k}" value="${esc(state.copy[k])}">`}</div>`;
  function renderPublish() {
    if (!state.copy) state.copy = makeCopy();
    const iconOk = images[state.slots[state.icon].id], n = imageCount();
    const talk = ['新しいスタンプ、作ってみたよ', null, null, 'かわいい！ ほかのも見たい', null, null, null, '文字も読みやすいね', null, null, null];
    let k = 0;
    $('#publish').innerHTML = `<div class="publish">
      <div><div class="row between" style="margin-bottom:12px"><h2>トーク画面で確認</h2></div>
        <div class="seg" style="margin-bottom:12px" role="group" aria-label="トーク背景">${[['blue', '水色'], ['dark', 'ダーク'], ['simple', 'シンプル']].map(b => `<button type="button" data-talk="${b[0]}" aria-pressed="${b[0] === state.talkBg}">${b[1]}</button>`).join('')}</div>
        <div class="phone" data-bg="${state.talkBg}"><header>ともだち</header><div class="talk" tabindex="0" aria-label="トーク画面風プレビュー">${talk.map((m, i) => {
          const me = i === 0 || [1, 2, 5, 6, 9].includes(i);
          const body = m ? `<span class="bubble">${m}</span>` : `<canvas data-pv="${k}" role="img" aria-label="${esc(flat(state.slots[k++].text)) || '文字なし'}のスタンプ"></canvas>`;
          return `<div class="msg ${me ? 'me' : ''}">${me ? '' : '<i></i>'}${body}</div>`;
        }).join('')}</div><div class="tray" aria-hidden="true">${state.slots.map((s, i) => `<canvas data-pv="${i}"></canvas>`).join('')}</div></div>
        <p class="note" style="margin-top:8px">下の一覧は、スタンプを選ぶ画面での小さな見え方です。${n < 8 ? `画像がない${8 - n}個は、文字だけで表示しています。` : ''}</p>
      </div>
      <div>
        <div class="block"><h2>画像をまとめて保存</h2><p class="lead">スタンプ画像に、申請で必要なメイン画像とタブ画像も入れてZIPにします。</p>
          <p class="label">メイン・タブ画像に使うスタンプ</p><div class="chips">${state.slots.map((s, i) => `<button type="button" class="chip" data-icon="${i}" aria-pressed="${i === state.icon}" ${images[s.id] ? '' : 'disabled style="opacity:.45"'}>${i + 1}</button>`).join('')}</div>
          ${iconOk ? '<div class="iconset"><figure><canvas id="mainIcon" style="width:120px;height:120px"></canvas>メイン 240×240</figure><figure><canvas id="tabIcon"></canvas>タブ 96×74</figure></div>' : ''}
          <button type="button" class="btn primary" data-act="zip" style="margin-top:12px" ${n ? '' : 'disabled'}>${n ? `ZIPで保存（スタンプ${n}個）` : '画像を読み込むと保存できます'}</button></div>
        <div class="block"><div class="row between"><h2>申請用テキスト</h2><button type="button" class="btn small" data-act="recopy">別の案にする</button></div>
          <p class="lead">テーマとセリフから作りました。このまま書き換えられます。</p>
          ${field('title', 'タイトル')}${field('desc', '説明文', 3)}
          <div class="copyfield"><div class="row"><span class="label">タグ候補</span><button type="button" class="btn small" data-copyfield="tags">コピー</button></div><div class="tags">${state.copy.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>
          <details><summary>英語のタイトル・説明文</summary>${field('enTitle', '英語タイトル')}${field('enDesc', '英語説明文', 3)}</details></div>
        <div class="block"><h2>申請前チェックリスト</h2><ul class="checks">${CHECKS.map(c => `<li><label><input type="checkbox" data-check="${c.id}" ${state.checks[c.id] ? 'checked' : ''}><span>${c.label}${c.auto ? `<span class="st" data-auto="${c.id}"></span>` : ''}</span></label></li>`).join('')}</ul></div>
      </div></div>`;
    $$('[data-pv]').forEach(c => drawSticker(c, state.slots[c.dataset.pv], 1));
    if (iconOk) { drawIcon($('#mainIcon'), state.slots[state.icon], 240, 240); drawIcon($('#tabIcon'), state.slots[state.icon], 96, 74); }
    counts();
  }
  function counts() {
    $$('[data-count]').forEach(el => { const k = el.dataset.count, n = units(state.copy[k]); el.textContent = `${n} / ${LIMIT[k]}`; el.classList.toggle('over', n > LIMIT[k]); });
    $$('[data-auto]').forEach(el => { const [ok, msg] = autoCheck(el.dataset.auto); el.textContent = `${ok ? '自動確認OK：' : '要確認：'}${msg}`; el.classList.toggle('ng', !ok); });
  }
  const pub = $('#publish');
  pub.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.talk) { state.talkBg = d.talk; $('.phone').dataset.bg = d.talk; $$('[data-talk]').forEach(b => b.setAttribute('aria-pressed', b === t)); save(); }
    if (d.icon) { state.icon = +d.icon; renderPublish(); save(); $(`[data-icon="${d.icon}"]`).focus({ preventScroll: true }); }
    if (d.copyfield && await copy(d.copyfield === 'tags' ? state.copy.tags.join('、') : state.copy[d.copyfield])) flash(t, 'コピーしました');
    if (d.act === 'recopy') { const old = state.copy; state.titleNo++; state.copy = makeCopy(); renderPublish(); save(); toast('別の案にしました。', '元に戻す', () => { state.copy = old; go('publish'); }); }
    if (d.act === 'zip') {
      t.disabled = true;
      try {
        const files = [];
        for (let i = 0; i < 8; i++) if (images[state.slots[i].id]) files.push([`${no2(i)}.png`, await stickerBlob(state.slots[i])]);
        const s = images[state.slots[state.icon].id] ? state.slots[state.icon] : state.slots.find(x => images[x.id]), c = makeCanvas(1, 1);
        drawIcon(c, s, 240, 240); files.push(['main.png', await toBlob(c)]);
        drawIcon(c, s, 96, 74); files.push(['tab.png', await toBlob(c)]);
        download(await zip(files), 'line-stickers.zip');
        const big = files.filter(f => f[1].size > 1e6).length;
        toast(big ? `保存しましたが、${big}枚が1MBを超えています。` : `${files.length}枚の画像をZIPで保存しました。`);
      } catch (err) { toast('ZIPを作れませんでした。もう一度お試しください。'); }
      t.disabled = false;
    }
  });
  pub.addEventListener('input', e => {
    const k = e.target.dataset.copytext, c = e.target.dataset.check;
    if (k) { state.copy[k] = e.target.value; counts(); save(); }
    if (c) { state.checks[c] = e.target.checked; progress(); save(); }
  });

  /* 無圧縮ZIP（PNGは圧縮済みなのでこれで十分） */
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  async function zip(files) {
    const parts = [], dir = []; let off = 0;
    const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
    for (const [name, blob] of files) {
      const b = new Uint8Array(await blob.arrayBuffer()), nm = new TextEncoder().encode(name);
      let crc = ~0; for (const v of b) crc = CRC[(crc ^ v) & 255] ^ (crc >>> 8); crc = ~crc >>> 0;
      const common = [[2, 20], [2, 0], [2, 0], [2, time], [2, day], [4, crc], [4, b.length], [4, b.length], [2, nm.length], [2, 0]];
      parts.push(pack([[4, 0x04034b50], ...common]), nm, b);
      dir.push(pack([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, off]]), nm);
      off += 30 + nm.length + b.length;
    }
    const len = dir.reduce((n, d) => n + d.length, 0);
    return new Blob([...parts, ...dir, pack([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, len], [4, off], [2, 0]])], { type: 'application/zip' });
  }
  function pack(list) { const v = new DataView(new ArrayBuffer(list.reduce((n, x) => n + x[0], 0))); let p = 0; for (const [n, x] of list) { n === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true); p += n; } return new Uint8Array(v.buffer); }

  /* ---------- 全消去と起動 ---------- */
  $('#resetAll').addEventListener('click', () => $('#resetDialog').showModal());
  $('#resetDialog').addEventListener('close', e => {
    if (e.target.returnValue !== 'yes') return;
    e.target.returnValue = '';
    state = freshState(); storageFull = false; swapPhrase = null;
    for (let i = 0; i < 8; i++) { delete images[i]; delete cuts[i]; try { localStorage.removeItem(IMG + i); } catch (err) { /* 保存が使えない環境 */ } }
    go('plan'); scrollTo(0, 0); toast('最初の状態に戻しました。');
  });
  (async () => {
    await Promise.all(state.slots.map(async s => { let u = null; try { u = localStorage.getItem(IMG + s.id); } catch (e) { /* 保存が使えない環境 */ } if (u) try { images[s.id] = await toSource(u); } catch (e) { /* 読めない画像は無視 */ } }));
    go(views[state.tab] ? state.tab : 'plan');
    $('#saved').textContent = '自動保存されます';
  })();
})();
