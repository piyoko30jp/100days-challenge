/* 広島地名アクセント練習帳 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const shuffle = (a) => {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const TYPES = ['平板', '頭高', '中高', '尾高'];
  const SET_SIZE = 10;
  const TIME_LIMIT = 10;

  /* ---------- 保存 ---------- */
  const KEY = 'day16-hiroshima-accent';
  const store = { star: [], learned: [], fix: {} };
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    if (Array.isArray(s.star)) store.star = s.star;
    if (Array.isArray(s.learned)) store.learned = s.learned;
    if (s.fix && typeof s.fix === 'object') store.fix = s.fix;
  } catch { /* 読めないときは最初から */ }
  // data.js に反映済みの修正は、手元の修正一覧から外す
  PLACES.forEach((p) => {
    const f = store.fix[p.kanji];
    if (f && f.ph !== false && f.p === p.accentPattern && !!f.v === p.verified) delete store.fix[p.kanji];
  });
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* 保存できない環境でも練習は続けられる */ }
    renderProgress();
  };
  const has = (k, p) => store[k].includes(p.kanji);
  const put = (k, p, on) => {
    store[k] = store[k].filter((x) => x !== p.kanji);
    if (on) store[k].push(p.kanji);
  };

  /* ---------- アクセント ---------- */
  // 小さい「ゃゅょ」は前の文字と合わせて1拍
  const moras = (kana) => kana.match(/.[ゃゅょぁぃぅぇぉ]?/g);
  const typeOf = (n, len) => (n === 0 ? '平板' : n === 1 ? '頭高' : n === len ? '尾高' : '中高');
  const patternOf = (p) => {
    const f = store.fix[p.kanji];
    return f && Number.isInteger(f.p) && f.p >= 0 && f.p <= moras(p.kana).length ? f.p : p.accentPattern;
  };
  const verifiedOf = (p) => (store.fix[p.kanji] ? !!store.fix[p.kanji].v : p.verified);
  // 高い山が2つ以上に分かれる語（自分で1つの型に直したときは、そちらを使う）
  const phrasesOf = (p) => (p.accentPhrases && store.fix[p.kanji]?.ph !== false ? p.accentPhrases : null);
  const accType = (p) => (phrasesOf(p)
    ? phrasesOf(p).map(([k, a]) => typeOf(a, moras(k).length)).join('＋')
    : typeOf(patternOf(p), moras(p.kana).length));
  const badge = (t) => `<span class="badge t${t.includes('＋') ? 2 : TYPES.indexOf(t)}">${t}</span>`;

  const describe = (kana, n) => {
    const m = moras(kana);
    if (n === 0) return `「${m[0]}」は低く、2拍目から高くなって、助詞が付いても下がりません。`;
    if (n === 1) return `最初の「${m[0]}」だけ高く、すぐ下がります。`;
    if (n === m.length) return `最後まで高く、あとに付く助詞で下がります。`;
    return `2拍目から高くなり、${n}拍目の「${m[n - 1]}」のあとで下がります。`;
  };

  // i番目（0から）の拍が高いか
  const isHigh = (n, i) => (n === 0 ? i > 0 : n === 1 ? i === 0 : i > 0 && i < n);

  // 各拍（最後は助詞）の高低と、下がる位置の一覧
  function shapeOf(kana, n, phrases) {
    const highs = [];
    const drops = [];
    const list = phrases || [[kana, n]];
    list.forEach(([k, a], j) => {
      const len = moras(k).length;
      if (a > 0) drops.push(highs.length + a);
      for (let i = 0; i < len + (j === list.length - 1 ? 1 : 0); i++) highs.push(isHigh(a, i));
    });
    return { highs, drops };
  }
  const accentOf = (p, opt = {}) => accentSVG(p.kana, patternOf(p), { ...opt, phrases: phrasesOf(p) });
  const describeOf = (p) => (phrasesOf(p)
    ? `${phrasesOf(p).map(([k, a]) => `「${k}」は「${moras(k).filter((_, i) => isHigh(a, i)).join('')}」`).join('、')}が高くなります。間を空けずに続けて読みます。`
    : describe(p.kana, patternOf(p)));

  // かなの上に、上がり・下がりのカギ線を描く。末尾の（が）は平板と尾高を見分けるため
  function accentSVG(kana, n, { size = 28, particle = true, phrases = null } = {}) {
    const m = moras(kana);
    const len = m.length;
    const { highs, drops } = shapeOf(kana, n, phrases);
    const high = (i) => highs[i];
    const total = len + (particle ? 1 : 0);
    const w = m.map((x) => size * (x.length > 1 ? 1.75 : 1.2));
    if (particle) w.push(size * 1.5);
    const pos = [2];
    w.forEach((v, i) => pos.push(pos[i] + v));
    const W = pos[total] + 2;
    const top = size * 0.34;
    const low = size * 0.8;
    const base = size * 1.78;
    const sw = Math.max(2, size / 11);
    let hi = '';
    let start = -1;
    for (let i = 0; i <= total; i++) {
      const h = i < total && high(i);
      if (h && start < 0) start = i;
      if (!h && start >= 0) {
        hi += (start > 0 ? `M${pos[start]} ${low}V${top}` : `M${pos[start]} ${top}`) + `H${pos[i]}`;
        start = -1;
      }
    }
    let tail = '';
    for (let i = 0; i < total; i++) if (!high(i)) tail += `M${pos[i] + 2} ${low}H${pos[i + 1] - 2}`;
    const drop = drops.map((d) => {
      const x = pos[d];
      const a = size * 0.17;
      return `<path class="fall" stroke-width="${sw}" d="M${x} ${top}V${low}"/><path class="drop" d="M${x - a} ${low - a * 0.4}h${a * 2}l${-a} ${a * 1.5}z"/>`;
    }).join('');
    const txt = m.map((x, i) => `<text x="${pos[i] + w[i] / 2}" y="${base}" font-size="${size}">${x}</text>`).join('')
      + (particle ? `<text class="ptc" x="${pos[len] + w[len] / 2}" y="${base}" font-size="${size * 0.62}">(が)</text>` : '');
    const H = size * 2.05;
    return `<svg class="acc" width="${W.toFixed(1)}" height="${H.toFixed(1)}" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" role="img" aria-label="${kana}、${phrases ? '' : `${typeOf(n, len)}、`}${drops.length ? `${drops.map((d) => `${d}拍目の${m[d - 1]}`).join('と')}のあとで下がる` : '下がらない'}">`
      + `<path class="tail" stroke-width="${sw * 0.6}" d="${tail}"/><path class="hi" stroke-width="${sw}" d="${hi}"/>${drop}${txt}</svg>`;
  }

  /* ---------- 高低の音（アクセント図のとおりに鳴らす） ---------- */
  // ブラウザの読み上げはアクセントを指定できないので、高低だけはここで音を作る
  const LOW_HZ = 175;
  const HIGH_HZ = 247;
  const BEAT = 0.24;
  let audio = null;
  let tone = null;
  function stopSound() {
    synth?.cancel();
    voice?.pause();
    voice = null;
    if (!tone) return;
    tone.timers.forEach(clearTimeout);
    try { tone.osc.stop(); } catch { /* 鳴り終わっている */ }
    $$('.acc .now').forEach((t) => t.classList.remove('now'));
    tone = null;
  }
  function playTone(p, btn) {
    const box = btn.closest('.detail');
    const say = (msg) => { const el = $('.voice-msg', box); el.textContent = msg; el.hidden = !msg; };
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return say('このブラウザでは音を鳴らせません。');
    stopSound();
    say('');
    audio ||= new AC();
    if (audio.state === 'suspended') audio.resume();
    const { highs } = shapeOf(p.kana, patternOf(p), phrasesOf(p));
    const len = moras(p.kana).length;
    const osc = audio.createOscillator();
    const filter1 = audio.createBiquadFilter();
    const gain = audio.createGain();
    osc.type = 'sawtooth';
    filter1.type = 'lowpass';
    filter1.frequency.value = 900;
    osc.connect(filter1).connect(gain).connect(audio.destination);
    const t0 = audio.currentTime + 0.08;
    gain.gain.setValueAtTime(0, t0);
    const texts = $$('.accrow .acc text', box);
    const timers = [];
    for (let i = 0; i <= len; i++) { // 最後の1つは助詞「が」
      const t = t0 + i * BEAT;
      const hz = highs[i] ? HIGH_HZ : LOW_HZ;
      if (i === 0) osc.frequency.setValueAtTime(hz, t);
      else osc.frequency.setTargetAtTime(hz, t, 0.012);
      const vol = i === len ? 0.13 : 0.24;
      gain.gain.setTargetAtTime(vol, t, 0.012);
      gain.gain.setTargetAtTime(vol * 0.15, t + BEAT - 0.05, 0.012);
      timers.push(setTimeout(() => {
        texts.forEach((x, j) => x.classList.toggle('now', j === i));
      }, (t - audio.currentTime) * 1000));
    }
    const end = t0 + (len + 1) * BEAT;
    gain.gain.setTargetAtTime(0, end - 0.03, 0.02);
    osc.start(t0);
    osc.stop(end + 0.15);
    timers.push(setTimeout(() => texts.forEach((x) => x.classList.remove('now')), (end - audio.currentTime) * 1000));
    tone = { osc, timers };
  }

  /* ---------- 声（アクセント図のとおりに作った音声ファイル） ---------- */
  let voice = null;
  function playVoice(p, btn) {
    const id = typeof VOICE_FILES === 'object' && VOICE_FILES[p.kana];
    if (!id) return speak(p, btn, 'この地名の音声はまだありません。端末の読み上げで代用しているため、アクセントは図と合いません。');
    const el = $('.voice-msg', btn.closest('.detail'));
    stopSound();
    el.hidden = true;
    voice = new Audio(`voice/${id}-${phrasesOf(p) ? 'p' : patternOf(p)}.mp3?v=2`);
    voice.play().catch((e) => {
      if (e.name === 'AbortError') return;
      el.textContent = '音声を再生できませんでした。通信の状態を確かめて、もう一度押してください。';
      el.hidden = false;
    });
  }

  /* ---------- 音声ファイルがない地名の代用（端末の合成音声） ---------- */
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  synth?.getVoices();
  function speak(p, btn, notice = '') {
    const say = (msg) => { const el = $('.voice-msg', btn.closest('.detail')); if (el) { el.textContent = msg; el.hidden = !msg; } };
    if (!synth) return say('このブラウザは読み上げに対応していません。');
    const voices = synth.getVoices();
    const ja = voices.find((v) => /^ja/i.test(v.lang));
    if (voices.length && !ja) return say('この端末に日本語の音声が入っていないため、読み上げできません。');
    say(notice);
    stopSound();
    const u = new SpeechSynthesisUtterance(p.kana);
    u.lang = 'ja-JP';
    if (ja) u.voice = ja;
    u.rate = 0.9;
    u.onerror = (e) => { if (!/cancel|interrupt/.test(e.error)) say('音声を再生できませんでした。'); };
    synth.speak(u);
  }

  /* ---------- 状態 ---------- */
  const filter = { q: '', cat: '', area: '', star: false };
  let mode = 'list';
  let current = null;   // 右側に出している地名
  let quiz = null;
  let deck = null;
  let timerId = 0;
  let listScroll = 0;
  const quizOpt = { choices: 4, timed: false, verifiedOnly: false };

  const pool = (withSearch = false) => PLACES.filter((p) =>
    (!filter.cat || p.category === filter.cat)
    && (!filter.area || p.area === filter.area)
    && (!filter.star || has('star', p))
    && (!withSearch || !filter.q || p.kanji.includes(filter.q) || p.kana.includes(filter.q)));

  function renderProgress() {
    const n = PLACES.filter((p) => has('learned', p)).length;
    $('#learnedCount').textContent = n;
    $('#totalCount').textContent = PLACES.length;
    $('#learnedBar').style.width = `${(n / PLACES.length) * 100}%`;
    $('#starCount').textContent = PLACES.filter((p) => has('star', p)).length;
  }

  /* ---------- 地図 ---------- */
  function buildMap() {
    const M = HIROSHIMA_MAP;
    const land = [M.land, ...M.islands].join('');
    $('#map').innerHTML = `<defs><clipPath id="landClip"><path d="${land}"/></clipPath></defs>
      <path class="shore" d="${land}" transform="translate(3 5)"/>
      <g clip-path="url(#landClip)">${Object.entries(M.areas).map(([k, a]) => `<path class="area" data-area="${k}" d="${a.d}" tabindex="0" role="button" aria-pressed="false" aria-label="${k}"/>`).join('')}
      ${M.rivers.map((d) => `<path class="river" d="${d}"/>`).join('')}</g>
      <path class="coast" d="${land}"/>
      <g id="dots"></g>
      ${Object.entries(M.areas).map(([k, a]) => `<text class="lab" x="${a.label[0]}" y="${a.label[1]}">${k}</text>`).join('')}
      <g id="pin"></g>`;
    const pick = (el) => setArea(filter.area === el.dataset.area ? '' : el.dataset.area);
    $$('#map .area').forEach((el) => {
      el.addEventListener('click', () => pick(el));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(el); }
      });
    });
  }

  const quizRunning = () => mode === 'quiz' && quiz && !quiz.done;

  function renderMap() {
    $$('#map .area').forEach((el) => {
      const on = el.dataset.area === filter.area;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on);
    });
    $('#dots').innerHTML = mode === 'list' && !current
      ? pool(true).map((p) => `<circle class="dot" cx="${p.mapX}" cy="${p.mapY}" r="4"/>`).join('') : '';
    const pin = $('#pin');
    if (current) {
      const { mapX: x, mapY: y } = current;
      const left = x > 400;
      pin.innerHTML = `<g class="pin" transform="translate(${x} ${y})"><g><path d="M0 0C-4-11-13-16-13-26a13 13 0 0 1 26 0C13-16 4-11 0 0z"/><circle cy="-26" r="5"/><text x="${left ? -18 : 18}" y="-20" text-anchor="${left ? 'end' : 'start'}">${esc(current.kanji)}</text></g></g>`;
    } else pin.innerHTML = '';
    $('#mapHint').textContent = quizRunning() || current ? ''
      : filter.area ? `${filter.area}を表示中（もう一度押すと解除）` : '地図を押すと、エリアでしぼり込めます';
  }

  function setArea(a) {
    if (quizRunning()) return;
    filter.area = a;
    $('#fArea').value = a;
    applyFilter();
  }

  function applyFilter() {
    current = null;
    document.body.classList.remove('show-detail');
    deck = null;
    render();
  }

  /* ---------- 解説 ---------- */
  function basisLine(p) {
    if (verifiedOf(p)) return '<p class="basis ok"><b>辞書で確認済み</b></p>';
    if (store.fix[p.kanji]) return '<p class="basis"><b>自分で修正（辞書は未確認）</b></p>';
    if (p.reviewed) return '<p class="basis">担当者が確認したアクセントです（辞書は未確認）</p>';
    return p.basis === '規則'
      ? '<p class="basis">目安：複合語の一般的な規則から付けたアクセントです（辞書は未確認）</p>'
      : '<p class="basis"><b>要確認</b>：推定で付けたアクセントです。使う前に辞書で確かめてください</p>';
  }

  function renderDetail() {
    const box = $('#detail');
    const p = current;
    if (!p) {
      box.innerHTML = quizRunning()
        ? '<div class="detail guide">答えると、ここにアクセント図・場所・解説が出ます。</div>'
        : mode === 'card' ? '<div class="detail guide">カードをめくると、地図に場所が出ます。</div>'
          : `<div class="detail guide"><p>地名を選ぶと、読み・アクセント・場所が出ます。</p>
             <p style="margin-top:10px"><b>アクセント図の見かた</b></p>${accentSVG('みよしし', 3)}
             <p>青い線の下が高い音。<span style="color:var(--drop)">▼</span> のところで下がります。（が）は、あとに助詞が付いたときの高さです。</p></div>`;
      return;
    }
    const n = patternOf(p);
    box.innerHTML = `<div class="detail">
      <div class="d-head"><div><h2>${esc(p.kanji)}</h2><p class="meta">${esc(p.area)}｜${esc(p.category)}</p></div>${starBtn(p)}</div>
      <div class="accrow">${accentOf(p, { size: 30 })}${badge(accType(p))}</div>
      <p class="how">${describeOf(p)}</p>
      ${basisLine(p)}
      <p class="note">${esc(p.note)}</p>
      <div class="btns">
        <button type="button" class="btn main" data-act="voice">声で聞く</button>
        <button type="button" class="btn" data-act="tone">高低だけ聞く</button>
        <button type="button" class="btn ${has('learned', p) ? 'on' : ''}" data-act="learned" aria-pressed="${has('learned', p)}">${has('learned', p) ? '✓ 覚えた' : '覚えたにする'}</button>
      </div>
      <p class="basis">声は、地名だけをアクセント図のとおりの高さで読みます（合成音声のため、鼻濁音には対応していません）。「高低だけ聞く」は、最後に助詞の「が」の高さも小さく鳴ります。</p>
      <p class="basis voice-msg" hidden></p>
      <details data-fixbox><summary>辞書で確認した・アクセントを直す</summary><div class="fix">
        <p>下がる位置を選ぶと、この練習帳の図とクイズに反映されます。</p>
        <div class="fix-opts">${moras(p.kana).concat('').map((_, i) => `<button type="button" data-fix="${i}" aria-pressed="${!phrasesOf(p) && i === n}">${accentSVG(p.kana, i, { size: 15 })}</button>`).join('')}</div>
        <label class="check"><input type="checkbox" data-verify ${verifiedOf(p) ? 'checked' : ''}> 辞書で確認済みにする</label>
        ${store.fix[p.kanji] ? '<button type="button" class="link" data-act="unfix">最初の内容に戻す</button>' : ''}
      </div></details>
    </div>`;
  }

  const starBtn = (p) => `<button type="button" class="star" data-star="${esc(p.kanji)}" aria-pressed="${has('star', p)}" aria-label="${esc(p.kanji)}を要復習にする" title="要復習">${has('star', p) ? '★' : '☆'}</button>`;
  const byKanji = (k) => PLACES.find((p) => p.kanji === k);

  function show(p) {
    stopSound();
    current = p;
    renderMap();
    renderDetail();
  }

  $('#detail').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !current) return;
    const p = current;
    if (b.dataset.act === 'tone') return playTone(p, b);
    if (b.dataset.act === 'voice') return playVoice(p, b);
    if (b.dataset.act === 'learned') {
      put('learned', p, !has('learned', p));
      save();
      return refreshKeep();
    }
    const n = b.dataset.fix;
    if (n !== undefined) store.fix[p.kanji] = { p: +n, v: verifiedOf(p), ...(p.accentPhrases && { ph: false }) };
    else if (b.dataset.act === 'unfix') delete store.fix[p.kanji];
    else return;
    save();
    refreshKeep(true);
  });
  $('#detail').addEventListener('change', (e) => {
    if (!e.target.matches('[data-verify]') || !current) return;
    store.fix[current.kanji] = { p: patternOf(current), v: e.target.checked, ...(current.accentPhrases && { ph: !!phrasesOf(current) }) };
    save();
    refreshKeep(true);
  });

  // ★はどの画面からでも切り替えられる
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-star]');
    if (!b) return;
    const p = byKanji(b.dataset.star);
    put('star', p, !has('star', p));
    save();
    $$('[data-star]').filter((x) => x.dataset.star === p.kanji).forEach((x) => {
      x.setAttribute('aria-pressed', has('star', p));
      x.textContent = has('star', p) ? '★' : '☆';
    });
  });

  function refreshKeep(open = false) {
    renderDetail();
    if (open) $('#detail [data-fixbox]').open = true;
    if (mode === 'list') {
      const l = $('.list');
      const y = l ? l.scrollTop : 0;
      renderList();
      if ($('.list')) $('.list').scrollTop = y;
    } else if (mode === 'card') renderCard();
  }

  /* ---------- 一覧 ---------- */
  function renderList() {
    const items = pool(true);
    $('#stage').innerHTML = fixBox() + `<p class="count">${items.length}語</p>` + (items.length
      ? `<ul class="list">${items.map((p) => `<li><button type="button" class="row" data-k="${esc(p.kanji)}" ${p === current ? 'aria-current="true"' : ''}>
          <span class="kj">${esc(p.kanji)}${has('learned', p) ? '<span class="ok">✓ 覚えた</span>' : ''}</span>${accentOf(p, { size: 15, particle: false })}${badge(accType(p))}</button>${starBtn(p)}</li>`).join('')}</ul>`
      : emptyBox());
  }
  // 自分で直した・確認済みにした地名を、data.js に反映できる形で取り出す
  const fixed = () => PLACES.filter((p) => store.fix[p.kanji]);
  const fixText = () => fixed().map((p) => `${p.kanji}（${p.kana}） ${phrasesOf(p) ? phrasesOf(p).map((x) => x.join('')).join('＋') : patternOf(p)} ${accType(p)}${verifiedOf(p) ? ' 辞書確認済み' : ''}`).join('\n');
  const fixBox = () => (fixed().length ? `<div class="fixbox"><span>自分で直した地名：<b>${fixed().length}語</b></span>
    <button type="button" class="btn main" data-act="copyfix">直した内容をコピー</button>
    <p class="basis" id="copyMsg" role="status" hidden></p></div>` : '');
  async function copyFix() {
    const msg = $('#copyMsg');
    msg.hidden = false;
    try {
      await navigator.clipboard.writeText(fixText());
      msg.textContent = 'コピーしました。貼り付けて使えます。';
    } catch {
      msg.innerHTML = '自動でコピーできませんでした。下の文字を選んでコピーしてください。<textarea readonly rows="6"></textarea>';
      $('textarea', msg).value = fixText();
      $('textarea', msg).select();
    }
  }
  const emptyBox = () => `<div class="empty"><p>${filter.star ? '★の付いた地名がありません。クイズで間違えた地名と、☆を押した地名がここに集まります。' : '条件に合う地名がありません。'}</p><div class="btns" style="justify-content:center"><button type="button" class="btn" data-act="clear">条件をすべて外す</button></div></div>`;

  function clearFilter() {
    Object.assign(filter, { q: '', cat: '', area: '', star: false });
    $('#q').value = $('#fCat').value = $('#fArea').value = '';
    $('#fStar').setAttribute('aria-pressed', 'false');
    applyFilter();
  }

  /* ---------- クイズ ---------- */
  // 山が2つある語は型が1つに決まらないので、型当てには出さない
  const quizPool = (kind) => pool().filter((p) => (!quizOpt.verifiedOnly || verifiedOf(p)) && (kind !== 'type' || !phrasesOf(p)));

  function renderQuizStart() {
    const n = quizPool().length;
    const dis = n ? '' : 'disabled';
    $('#stage').innerHTML = `<div class="panel"><h2>どちらを練習しますか？</h2>
      <div class="choice">
        <button type="button" data-kind="yomi" ${dis}><b>読み方当て</b><span>漢字を見て、正しい読みを選ぶ</span></button>
        <button type="button" data-kind="type" ${quizPool('type').length ? '' : 'disabled'}><b>アクセントの型当て</b><span>高低の図を見くらべて、合うものを選ぶ</span></button>
      </div>
      <p class="count" style="margin-top:12px">${n ? `${n}語の中から${Math.min(SET_SIZE, n)}問出します。上の条件で範囲をしぼれます。` : filter.star ? '★の付いた地名がまだありません。「要復習だけ」を外すと始められます。' : '条件に合う地名がありません。条件を変えてください。'}</p>
      <details ${quizOpt.open ? 'open' : ''}><summary>出し方を変える（いまは${quizOpt.choices}択・制限時間${quizOpt.timed ? 'あり' : 'なし'}）</summary><div class="opts">
        ${seg('選択肢', 'choices', [[4, '4択'], [2, '2択']])}
        ${seg('制限時間', 'timed', [[0, 'なし'], [1, `あり（1問${TIME_LIMIT}秒）`]])}
        ${seg('出題する地名', 'verifiedOnly', [[0, 'すべて'], [1, '辞書で確認済みだけ']])}
      </div></details></div>`;
  }
  const seg = (title, key, opts) => `<fieldset class="seg"><legend>${title}</legend>${opts.map(([v, t]) => `<label><input type="radio" name="${key}" value="${v}" ${+quizOpt[key] === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;

  function startQuiz(kind, places) {
    quiz = { kind, qs: places || shuffle(quizPool(kind)).slice(0, SET_SIZE), i: 0, ok: 0, miss: [], answered: false, done: false };
    nextQuestion();
  }

  function makeChoices(p) {
    if (quiz.kind === 'yomi') {
      return shuffle([p.kana, ...shuffle(p.wrong).slice(0, quizOpt.choices - 1)]).map((k) => ({ ok: k === p.kana, html: esc(k) }));
    }
    // 型当て：その語で実際にあり得る型だけを、いつも同じ順番で並べる
    const n = patternOf(p);
    const len = moras(p.kana).length;
    const cand = [0, 1];
    if (len > 2) cand.push(n > 1 && n < len ? n : Math.ceil(len / 2));
    if (len > 1) cand.push(len);
    let set = cand;
    if (quizOpt.choices === 2) set = [n, shuffle(cand.filter((c) => c !== n))[0]].sort((a, b) => cand.indexOf(a) - cand.indexOf(b));
    return set.map((c) => ({ ok: c === n, html: `${badge(typeOf(c, len))}${accentSVG(p.kana, c, { size: 19 })}` }));
  }

  function nextQuestion() {
    clearInterval(timerId);
    stopSound();
    current = null;
    quiz.answered = false;
    const p = quiz.qs[quiz.i];
    quiz.choices = makeChoices(p);
    document.body.dataset.wait = '1';
    $('#filters').hidden = true;
    $('#stage').innerHTML = `<div class="panel">
      <div class="q-top"><span>${quiz.i + 1} / ${quiz.qs.length}問目</span><button type="button" class="link" data-act="quit">やめる</button></div>
      ${quizOpt.timed ? '<div class="timer"><i></i></div>' : ''}
      <div class="q-word"><p>${quiz.kind === 'yomi' ? 'なんと読む？' : 'どのアクセント？'}</p><h2 tabindex="-1">${esc(p.kanji)}</h2>${quiz.kind === 'type' ? `<p class="kana">${p.kana}</p>` : ''}</div>
      <div class="answers">${quiz.choices.map((c, i) => `<button type="button" data-ans="${i}">${c.html}</button>`).join('')}</div>
      <div id="judge" aria-live="assertive"></div></div>`;
    renderMap();
    renderDetail();
    $('.q-word h2').focus({ preventScroll: true });
    if ($('.top').getBoundingClientRect().bottom < 0) window.scrollTo(0, 0);
    if (quizOpt.timed) {
      const end = Date.now() + TIME_LIMIT * 1000;
      const bar = $('.timer i');
      timerId = setInterval(() => {
        const left = Math.max(0, end - Date.now()) / (TIME_LIMIT * 1000);
        bar.style.transform = `scaleX(${left})`;
        bar.classList.toggle('hurry', left < 0.3);
        if (left <= 0) answer(-1);
      }, 100);
    }
  }

  function answer(i) {
    if (quiz.answered) return;
    quiz.answered = true;
    clearInterval(timerId);
    const p = quiz.qs[quiz.i];
    const ok = i >= 0 && quiz.choices[i].ok;
    if (ok) { quiz.ok++; put('learned', p, true); } else {
      quiz.miss.push(p);
      put('star', p, true);
      put('learned', p, false);
    }
    save();
    $$('[data-ans]').forEach((b, j) => {
      b.disabled = true;
      if (quiz.choices[j].ok) b.classList.add('right-a');
      else if (j === i) b.classList.add('wrong-a');
    });
    const last = quiz.i === quiz.qs.length - 1;
    const soft = quiz.kind === 'type' && !verifiedOf(p) && !p.reviewed && p.basis === '推定' ? '（正解は推定です。辞書で確認を）' : '';
    $('#judge').innerHTML = `<div class="judge ${ok ? 'ok' : 'ng'}"><div><strong>${ok ? '正解' : i < 0 ? '時間切れ' : '不正解'}：${p.kana}・${accType(p)}</strong><span>${ok ? soft : `★要復習に入れました${soft}`}</span></div>
      <button type="button" class="btn main" data-act="next">${last ? '結果を見る' : '次の問題'}</button></div>`;
    document.body.dataset.wait = '0';
    show(p);
    $('[data-act=next]').focus({ preventScroll: true });
    $('#judge').scrollIntoView({ block: 'nearest' });
  }

  function finishQuiz() {
    quiz.done = true;
    current = null;
    document.body.dataset.wait = '0';
    $('#filters').hidden = false;
    $('#stage').innerHTML = `<div class="panel"><h2>${quiz.kind === 'yomi' ? '読み方当て' : 'アクセントの型当て'}の結果</h2>
      <p class="score"><b>${quiz.ok}</b> / ${quiz.qs.length}問 正解</p>
      ${quiz.miss.length ? `<p>間違えた地名（★要復習に保存しました）</p><ul class="miss">${quiz.miss.map((p) => `<li><button type="button" data-miss="${esc(p.kanji)}"><b>${esc(p.kanji)}</b><span>${p.kana}</span>${badge(accType(p))}</button></li>`).join('')}</ul>` : '<p>全問正解です。</p>'}
      <div class="btns">${quiz.miss.length ? '<button type="button" class="btn main" data-act="retry">間違えた問題をもう一度</button>' : ''}
      <button type="button" class="btn ${quiz.miss.length ? '' : 'main'}" data-act="again">別の問題に進む</button><button type="button" class="btn" data-act="quit">練習を選び直す</button></div></div>`;
    renderMap();
    renderDetail();
    window.scrollTo(0, 0);
  }

  function quitQuiz() {
    clearInterval(timerId);
    stopSound();
    quiz = null;
    current = null;
    render();
  }

  /* ---------- カード ---------- */
  function renderCard() {
    if (!deck) deck = { items: shuffle(pool()), i: 0, open: false };
    if (!deck.items.length) { $('#stage').innerHTML = emptyBox(); return; }
    const p = deck.items[deck.i];
    $('#stage').innerHTML = `<p class="count">${deck.i + 1} / ${deck.items.length}枚目</p>
      <button type="button" class="flash ${deck.open ? 'open' : ''}" data-act="flip" aria-expanded="${deck.open}">
        <span class="big">${esc(p.kanji)}</span>
        ${deck.open ? `${accentOf(p, { size: 34 })}${badge(accType(p))}<span class="n">${esc(p.note)}</span>` : '<span class="tap">押すと、読みとアクセントが出ます</span>'}
      </button>
      <div class="card-btns">
        ${deck.open ? `<button type="button" class="btn" data-act="c-review">★ 要復習、次へ</button><button type="button" class="btn main" data-act="c-ok">覚えた、次へ</button>` : ''}
        <button type="button" class="btn" data-act="c-prev" ${deck.i ? '' : 'disabled'}>前のカード</button><button type="button" class="btn" data-act="c-next">次のカード</button>
      </div>`;
  }
  function moveCard(d) {
    const n = deck.items.length;
    if (deck.i + d >= n) deck = null; // 最後まで来たら切り直して最初から
    else { deck.i = Math.max(0, deck.i + d); deck.open = false; }
    current = null;
    render();
    $('[data-act=flip]')?.focus({ preventScroll: true });
  }

  /* ---------- 操作 ---------- */
  $('#stage').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.k) {
      listScroll = window.scrollY;
      $$('.row[aria-current]').forEach((r) => r.removeAttribute('aria-current'));
      b.setAttribute('aria-current', 'true');
      document.body.classList.add('show-detail');
      show(byKanji(d.k));
      if (getComputedStyle($('#backBtn')).display !== 'none') window.scrollTo(0, 0);
    } else if (d.kind) startQuiz(d.kind);
    else if (d.ans) answer(+d.ans);
    else if (d.miss) show(byKanji(d.miss));
    else if (d.act === 'next') { quiz.i++; quiz.i < quiz.qs.length ? nextQuestion() : finishQuiz(); }
    else if (d.act === 'retry') startQuiz(quiz.kind, shuffle(quiz.miss));
    else if (d.act === 'again') { if (quizPool(quiz.kind).length) startQuiz(quiz.kind); else quitQuiz(); }
    else if (d.act === 'quit') quitQuiz();
    else if (d.act === 'clear') clearFilter();
    else if (d.act === 'copyfix') copyFix();
    else if (d.act === 'flip') {
      deck.open = !deck.open;
      renderCard();
      if (deck.open) show(deck.items[deck.i]);
      else { current = null; renderMap(); renderDetail(); }
      $('[data-act=flip]').focus({ preventScroll: true });
    } else if (d.act === 'c-next') moveCard(1);
    else if (d.act === 'c-prev') moveCard(-1);
    else if (d.act === 'c-ok' || d.act === 'c-review') {
      const p = deck.items[deck.i];
      const ok = d.act === 'c-ok';
      put('learned', p, ok);
      put('star', p, !ok);
      save();
      moveCard(1);
    }
  });
  $('#stage').addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (!(name in quizOpt)) return;
    quizOpt[name] = name === 'choices' ? +value : value === '1';
    quizOpt.open = true;
    renderQuizStart();
    $(`input[name=${name}]:checked`).focus();
  });

  $('#backBtn').addEventListener('click', () => {
    document.body.classList.remove('show-detail');
    current = null;
    render();
    window.scrollTo(0, listScroll);
  });
  $('#q').addEventListener('input', (e) => {
    // カタカナで入れても探せるように
    filter.q = e.target.value.trim().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    if (/[ヶ]/.test(e.target.value)) filter.q = e.target.value.trim();
    applyFilter();
  });
  $('#fCat').addEventListener('change', (e) => { filter.cat = e.target.value; applyFilter(); });
  $('#fArea').addEventListener('change', (e) => setArea(e.target.value));
  $('#fStar').addEventListener('click', (e) => {
    filter.star = !filter.star;
    e.currentTarget.setAttribute('aria-pressed', filter.star);
    applyFilter();
  });
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.mode === mode && !quiz) return;
    clearInterval(timerId);
    stopSound();
    mode = b.dataset.mode;
    quiz = null;
    deck = null;
    current = null;
    document.body.classList.remove('show-detail');
    render();
    window.scrollTo(0, 0);
  }));

  function render() {
    document.body.dataset.mode = mode;
    document.body.dataset.wait = '0';
    if (quiz && mode === 'quiz') quiz = null;
    $('#filters').hidden = false;
    $('#q').hidden = mode !== 'list';
    $$('.tabs button').forEach((b) => (b.dataset.mode === mode ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    if (mode === 'list') renderList();
    else if (mode === 'quiz') renderQuizStart();
    else renderCard();
    renderMap();
    renderDetail();
  }

  const opts = (all, xs) => `<option value="">${all}</option>` + xs.map((x) => `<option>${x}</option>`).join('');
  $('#fCat').innerHTML = opts('すべての種類', CATEGORIES);
  $('#fArea').innerHTML = opts('県内すべて', AREAS);
  buildMap();
  renderProgress();
  render();
})();
