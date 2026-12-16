'use strict';
/* Day 9: 部署別枝番付き 請求・見積・納品書 一元管理スタジオ */

const STORE_KEY = 'day09-invoice-db';
const APP_ID = 'day09-invoice-db-studio';
const MAX_ITEMS = 10;
const FEE_MAX = 990; // 振込手数料の差し引きとみなす差額の上限

const TYPES = {
  quote: {
    name: '見積書', title: '御見積書', greeting: '下記の通り御見積申し上げます。',
    amount: '御見積金額', statuses: ['下書き', '発行済'],
  },
  delivery: {
    name: '納品書', title: '納品書', greeting: '下記の通り納品申し上げます。',
    amount: '納品金額', statuses: ['下書き', '発行済'],
  },
  invoice: {
    name: '請求書', title: '請求書', greeting: '下記の通りご請求申し上げます。',
    amount: 'ご請求金額', statuses: ['下書き', '発行済', '未入金', '入金済'],
  },
};
const DATE_LABELS = ['実施日・納期', '放送日', '納品日'];
const QTY_LABELS = ['数量', '回数', '式'];
const ROUNDINGS = { floor: '切り捨て', round: '四捨五入', ceil: '切り上げ' };

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const escLines = (v) => esc(v).replace(/\n/g, '<br>');
const clone = (v) => JSON.parse(JSON.stringify(v));
const uid = () => `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
const yen = (n) => `${n < 0 ? '-' : ''}¥${Math.abs(n).toLocaleString('ja-JP')}`;

/* ---------- 日付 ---------- */
const pad = (n, w = 2) => String(n).padStart(w, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => toISO(new Date());
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const parts = (s) => s.split('-').map(Number);
const jpDate = (s) => (isDate(s) ? `${s.slice(0, 4)}年${s.slice(5, 7)}月${s.slice(8, 10)}日` : '');
const addDays = (s, n) => { const [y, m, d] = parts(s); return toISO(new Date(y, m - 1, d + n)); };
const ymOf = (s) => (isDate(s) ? s : today()).slice(0, 7).replace('-', '');

function defaultDue(issue, rule) {
  if (!isDate(issue) || rule === 'none') return '';
  if (rule === 'days30') return addDays(issue, 30);
  const [y, m] = parts(issue);
  return toISO(new Date(y, m + 1, 0));
}
const defaultValid = (issue) => (isDate(issue) ? addDays(issue, 30) : '');

/* ---------- 金額計算 ---------- */
// 「１，２００」のような全角・カンマ入りも受け付ける。空欄は0、数値でなければNaN
function parseNum(v) {
  const s = String(v ?? '').normalize('NFKC').replace(/[,¥\s円]/g, '').replace(/^[−▲△]/, '-');
  if (s === '') return 0;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}
function roundBy(value, mode) {
  const n = Number(Math.abs(value).toFixed(6)); // 1.1 × 100 のような浮動小数の誤差を除く
  const r = mode === 'ceil' ? Math.ceil(n) : mode === 'round' ? Math.round(n) : Math.floor(n);
  return value < 0 && r ? -r : r;
}
const lineAmount = (it, mode) => roundBy((parseNum(it.qty) || 0) * (parseNum(it.price) || 0), mode);
function calc(doc) {
  let taxable = 0;
  let exempt = 0;
  for (const it of doc.items) {
    const a = lineAmount(it, doc.rounding);
    if (it.taxable) taxable += a; else exempt += a;
  }
  const tax = roundBy(taxable / 10, doc.rounding);
  return { taxable, exempt, tax, subtotal: taxable + exempt, total: taxable + exempt + tax };
}

/* ---------- 初期データ ---------- */
const blankItem = () => ({ content: '', date: '', qty: '', price: '', taxable: true });

function sampleSettings() {
  return {
    sample: true,
    company: {
      name: 'サンプル株式会社', regNo: 'T0000000000000', zip: '100-0000',
      address: '東京都千代田区見本町1-2-3\nサンプルビル5F', tel: '03-0000-0000',
    },
    bank: { name: 'サンプル銀行', branch: '本店営業部', type: '普通', number: '0000000', holder: 'サンプル（カ' },
    depts: [
      { code: 'SL', name: '営業部' }, { code: 'PR', name: '制作部' },
      { code: 'PL', name: '企画部' }, { code: 'AD', name: '総務部' },
    ],
    defaults: { dateLabel: DATE_LABELS[0], qtyLabel: QTY_LABELS[0], rounding: 'floor', due: 'nextEnd' },
  };
}

function sampleDocs(settings) {
  const t = today();
  const ym = ymOf(t);
  const m = Number(ym.slice(4));
  const issuer = { company: clone(settings.company), bank: clone(settings.bank) };
  const base = {
    demo: true, clientZip: '100-0000', honorific: '御中', dateLabel: DATE_LABELS[0], qtyLabel: QTY_LABELS[0],
    rounding: 'floor', issueDate: t, dueDate: defaultDue(t, 'nextEnd'), validUntil: defaultValid(t),
    terms: '納品月の翌月末 銀行振込', paidDate: '', sourceNo: '', noManual: false, status: '発行済',
    issuer, createdAt: 1, updatedAt: 1,
  };
  const item = (content, date, qty, price, taxable = true) => ({ content, date, qty: String(qty), price: String(price), taxable });
  return [
    {
      ...base, id: 'demo-1', type: 'invoice', no: `SL-${ym}-001`, deptCode: 'SL', deptName: '営業部', staff: '山田',
      clientName: '株式会社あおぞら商事', payer: 'アオゾラホールディングス（カ', subject: '地域情報番組 スポットCM放送料', status: '未入金',
      dateLabel: '放送日', qtyLabel: '回数',
      items: [item('スポットCM 15秒枠', `${m}月5日\n${m}月12日\n${m}月19日`, 3, 15000)],
      note: '恐れ入りますが、振込手数料は貴社にてご負担ください。',
    },
    {
      ...base, id: 'demo-2', type: 'quote', no: `PR-${ym}-001`, deptCode: 'PR', deptName: '制作部', staff: '佐藤',
      clientName: 'みなと印刷株式会社', payer: 'ミナトインサツ（カ', subject: '会社紹介動画 制作一式',
      items: [item('構成・台本作成', '発注後2週間', 1, 60000), item('撮影（カメラ1名・照明1名）', '別途調整', 2, 45000), item('動画編集（時間単価）', '撮影後3週間', 12.5, 8000)],
      note: '撮影場所までの交通費は実費を別途申し受けます。',
    },
    {
      ...base, id: 'demo-3', type: 'delivery', no: `PL-${ym}-001`, deptCode: 'PL', deptName: '企画部', staff: '鈴木',
      clientName: 'ひだまり書店', payer: 'ヒダマリショテン', subject: '店頭フェア 販促物一式',
      items: [item('A2ポスター', '', 20, 450), item('卓上POP', '', 50, 180), item('会場使用許可 申請手数料（立替）', '', 1, 2400, false)],
      note: '',
    },
  ];
}

/* ---------- 読み込んだデータの整形（壊れた値・他ファイルの混入対策） ---------- */
const str = (v, max = 2000) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max) : '');
const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

function cleanCompany(c) {
  c = obj(c);
  return { name: str(c.name), regNo: str(c.regNo), zip: str(c.zip), address: str(c.address), tel: str(c.tel) };
}
function cleanBank(b) {
  b = obj(b);
  return { name: str(b.name), branch: str(b.branch), type: pick(b.type, ['普通', '当座'], '普通'), number: str(b.number), holder: str(b.holder) };
}
const cleanCode = (v) => str(v, 40).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

function cleanSettings(s) {
  s = obj(s);
  const d = obj(s.defaults);
  const seen = new Set();
  const depts = (Array.isArray(s.depts) ? s.depts : [])
    .map((x) => ({ code: cleanCode(obj(x).code), name: str(obj(x).name, 40) }))
    .filter((x) => x.code && x.name && !seen.has(x.code) && seen.add(x.code));
  return {
    sample: s.sample === true,
    company: cleanCompany(s.company),
    bank: cleanBank(s.bank),
    depts: depts.length ? depts : sampleSettings().depts,
    defaults: {
      dateLabel: pick(d.dateLabel, DATE_LABELS, DATE_LABELS[0]),
      qtyLabel: pick(d.qtyLabel, QTY_LABELS, QTY_LABELS[0]),
      rounding: pick(d.rounding, Object.keys(ROUNDINGS), 'floor'),
      due: pick(d.due, ['nextEnd', 'days30', 'none'], 'nextEnd'),
    },
  };
}
function cleanDoc(d) {
  d = obj(d);
  const type = pick(d.type, Object.keys(TYPES), null);
  if (!type) return null;
  const date = (v) => (isDate(v) ? v : '');
  const items = (Array.isArray(d.items) ? d.items : []).slice(0, MAX_ITEMS).map((x) => {
    x = obj(x);
    return { content: str(x.content), date: str(x.date), qty: str(x.qty, 30), price: str(x.price, 30), taxable: x.taxable !== false };
  });
  return {
    id: str(d.id, 80) || uid(), demo: d.demo === true, type, no: str(d.no, 60), noManual: d.noManual === true,
    deptCode: cleanCode(d.deptCode), deptName: str(d.deptName, 40), staff: str(d.staff, 60),
    issueDate: date(d.issueDate) || today(), dueDate: date(d.dueDate), validUntil: date(d.validUntil), paidDate: date(d.paidDate),
    clientZip: str(d.clientZip, 20), clientName: str(d.clientName, 200), honorific: pick(d.honorific, ['御中', '様'], '御中'),
    payer: str(d.payer, 200), subject: str(d.subject, 300), note: str(d.note), terms: str(d.terms, 200),
    dateLabel: pick(d.dateLabel, DATE_LABELS, DATE_LABELS[0]), qtyLabel: pick(d.qtyLabel, QTY_LABELS, QTY_LABELS[0]),
    rounding: pick(d.rounding, Object.keys(ROUNDINGS), 'floor'), items: items.length ? items : [blankItem()],
    status: pick(d.status, TYPES[type].statuses, '下書き'), sourceNo: str(d.sourceNo, 80),
    issuer: d.issuer ? { company: cleanCompany(d.issuer.company), bank: cleanBank(d.issuer.bank) } : null,
    createdAt: Number(d.createdAt) || 1, updatedAt: Number(d.updatedAt) || 1,
  };
}

/* ---------- 保存 ---------- */
let db = { settings: null, docs: [] };

function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY));
    if (raw && Array.isArray(raw.docs)) {
      return { settings: cleanSettings(raw.settings), docs: raw.docs.map(cleanDoc).filter(Boolean) };
    }
  } catch (e) { console.warn('保存データを読み込めませんでした', e); }
  return null;
}
function commit(change) {
  // 別タブの保存を上書きしないよう、最新の保存内容に対して変更を適用する
  const next = readStore() || clone(db);
  change(next);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch (e) {
    toast('ブラウザの保存容量が足りないか、保存が許可されていません。JSONファイルに書き出して控えを残してください。');
    return false;
  }
  db = next;
  return true;
}
function putDoc(doc) {
  return commit((s) => {
    const i = s.docs.findIndex((d) => d.id === doc.id);
    if (i >= 0) s.docs[i] = clone(doc); else s.docs.push(clone(doc));
  });
}

/* ---------- 枝番 ---------- */
function nextNo(code, issueDate, self) {
  const prefix = `${code}-${ymOf(issueDate)}-`;
  if (self) {
    const saved = db.docs.find((d) => d.id === self.id);
    if (saved && saved.no.startsWith(prefix) && !duplicateOf(saved)) return saved.no; // 部署や月を元に戻したら元の枝番に戻る
  }
  let max = 0;
  for (const d of db.docs) {
    const rest = d.no.startsWith(prefix) ? d.no.slice(prefix.length) : '';
    if (/^\d+$/.test(rest)) max = Math.max(max, Number(rest));
  }
  return prefix + pad(max + 1, 3);
}
const normNo = (s) => s.normalize('NFKC').trim().toUpperCase();
const duplicateOf = (doc) => db.docs.find((d) => d.id !== doc.id && normNo(d.no) === normNo(doc.no));

/* ---------- 検索 ---------- */
const SMALL = 'ァィゥェォッャュョヮヵヶ';
const LARGE = 'アイウエオツヤユヨワカケ';
// 通帳の「ｼﾖｳｼﾞ」と「ショウジ」を同じものとして扱うため、小書き文字・長音・記号の差を吸収する
function foldKana(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[ァィゥェォッャュョヮヵヶ]/g, (c) => LARGE[SMALL.indexOf(c)]);
}
const stripMarks = (s) => s.replace(/[\s\-ー‐‑–—―−・.,､、。()「」/]/g, '');
function norm(s) {
  return stripMarks(foldKana(s)
    .replace(/株式会社|有限会社|合同会社|カブシキガイシヤ|ユウゲンガイシヤ|ゴウドウガイシヤ/g, '')
    .replace(/\([株有同カユド]\)/g, '')
    .replace(/(^|\s)[カユド]\)/g, '$1')
    .replace(/\([カユド](?=\s|$)/g, ''));
}
const isWaiting = (d) => d.type === 'invoice' && (d.status === '発行済' || d.status === '未入金');
const isOverdue = (d) => isWaiting(d) && d.dueDate && d.dueDate < today();

const TEXT_FIELDS = [
  ['枝番', (d) => d.no], ['振込名義', (d) => d.payer], ['取引先', (d) => d.clientName],
  ['件名', (d) => d.subject], ['部署', (d) => d.deptName], ['担当者', (d) => d.staff],
];

function searchDocs(query, f) {
  const pool = db.docs.filter((d) => (!f.type || d.type === f.type)
    && (!f.dept || d.deptCode === f.dept)
    && (!f.month || d.issueDate.slice(0, 7) === f.month)
    && (!f.status || (f.status === 'waiting' ? isWaiting(d) : d.status === f.status)))
    .map((doc) => ({ doc, sum: calc(doc), hits: [], rank: 0 }));

  const raw = query.normalize('NFKC').trim().split(/\s+/).filter(Boolean);
  const folded = raw.map((t) => ({ raw: t, text: norm(t) }));
  const meaningful = folded.filter((t) => t.text);
  const light = (s) => stripMarks(foldKana(s));
  const tokens = (meaningful.length ? meaningful : folded).map((t) => ({
    text: t.text || light(t.raw),
    fold: t.text ? norm : light,
    amount: /^¥?[1-9][\d,]*円?$/.test(t.raw) ? Number(t.raw.replace(/[¥,円]/g, '')) : null,
  }));
  if (!tokens.length) return { rows: pool, near: false, amount: false };

  const run = (near) => pool.map((row) => {
    const hits = [];
    let rank = 0;
    for (const t of tokens) {
      let ok = false;
      const add = (label, r) => { ok = true; if (!hits.includes(label)) hits.push(label); rank = Math.max(rank, r); };
      if (t.amount !== null) {
        if (row.sum.total === t.amount) add('税込金額が一致', 4);
        else if (row.sum.subtotal === t.amount) add('税別金額が一致', 3);
        else if (near) {
          const gap = row.sum.total - t.amount;
          if (row.doc.type === 'invoice' && t.amount >= 1000 && gap > 0 && gap <= FEE_MAX) add(`差額 ${yen(gap)}（振込手数料の可能性）`, 2);
          else if (t.amount >= 100 && (String(row.sum.total).startsWith(String(t.amount)) || String(row.sum.subtotal).startsWith(String(t.amount)))) add('金額の先頭が一致', 1);
        }
      }
      if (t.text) {
        for (const [label, get] of TEXT_FIELDS) if (t.fold(get(row.doc)).includes(t.text)) add(`${label}が一致`, 1);
      }
      if (!ok) return null;
    }
    return { ...row, hits, rank };
  }).filter(Boolean);

  const amount = tokens.some((t) => t.amount !== null);
  const rows = run(false);
  if (rows.length || !amount) return { rows, near: false, amount };
  return { rows: run(true), near: true, amount };
}

/* ---------- 一覧 ---------- */
const filterState = () => ({ type: $('fType').value, dept: $('fDept').value, month: $('fMonth').value, status: $('fStatus').value });

function fillSelect(el, pairs, keep = el.value) {
  el.innerHTML = pairs.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  el.value = pairs.some(([v]) => v === keep) ? keep : pairs[0][0];
}
function refreshFilters() {
  const depts = new Map(db.docs.map((d) => [d.deptCode, d.deptName]));
  db.settings.depts.forEach((d) => depts.set(d.code, d.name));
  const months = [...new Set(db.docs.map((d) => d.issueDate.slice(0, 7)))].sort().reverse();
  fillSelect($('fType'), [['', 'すべて'], ...Object.entries(TYPES).map(([k, t]) => [k, t.name])]);
  fillSelect($('fDept'), [['', 'すべて'], ...[...depts].map(([c, n]) => [c, `${n}（${c}）`])]);
  fillSelect($('fMonth'), [['', 'すべて'], ...months.map((m) => [m, `${m.slice(0, 4)}年${Number(m.slice(5))}月`])]);
  fillSelect($('fStatus'), [['', 'すべて'], ['waiting', '入金待ち（発行済＋未入金）'], ...TYPES.invoice.statuses.map((s) => [s, s])]);
}

function renderList() {
  refreshFilters();
  $('sampleNotice').hidden = !db.settings.sample;
  $('examples').hidden = !db.docs.some((d) => d.demo);
  const q = $('q').value;
  const { rows, near, amount } = searchDocs(q, filterState());
  const sort = $('fSort').value;
  const byNo = (a, b) => a.doc.no.localeCompare(b.doc.no, 'ja', { numeric: true });
  rows.sort((a, b) => {
    if (amount) { // 入金の照合では、金額が一致する入金待ちの請求書を先頭に出す
      const d = (b.rank - a.rank) || (isWaiting(b.doc) - isWaiting(a.doc));
      if (d) return d;
    }
    if (sort === 'amount') return b.sum.total - a.sum.total || byNo(a, b);
    if (sort === 'no') return byNo(a, b);
    return b.doc.issueDate.localeCompare(a.doc.issueDate) || b.doc.updatedAt - a.doc.updatedAt || byNo(a, b);
  });

  const waiting = rows.filter((r) => isWaiting(r.doc));
  const waitingSum = waiting.reduce((n, r) => n + r.sum.total, 0);
  $('summary').innerHTML = `${near && rows.length ? '<strong>金額が完全に一致する帳票はありません。近い候補を表示しています。</strong>' : ''}`
    + `<span><b>${rows.length}</b>件</span><span>入金待ちの請求書 <b>${waiting.length}</b>件・税込 <b>${yen(waitingSum)}</b></span>`;

  const counts = new Map();
  db.docs.forEach((d) => counts.set(normNo(d.no), (counts.get(normNo(d.no)) || 0) + 1));

  $('rows').innerHTML = rows.map(({ doc: d, sum, hits }) => `
    <tr data-id="${esc(d.id)}">
      <td class="c-no"><button type="button" class="link num" data-act="open">${esc(d.no)}</button>
        ${counts.get(normNo(d.no)) > 1 ? '<span class="tag warn">枝番が重複</span>' : ''}
        <div class="sub">${TYPES[d.type].name}・${esc(d.issueDate.replace(/-/g, '/'))}</div></td>
      <td class="c-client"><div class="strong">${esc(d.clientName)}</div><div class="sub">${esc(d.subject)}</div>
        ${d.payer ? `<div class="sub">名義：${esc(d.payer)}</div>` : ''}
        ${hits.length ? `<div class="hits">${hits.map((h) => `<span class="tag hit">${esc(h)}</span>`).join('')}</div>` : ''}</td>
      <td class="c-dept">${esc(d.deptName)}<div class="sub">${esc(d.staff || '担当者なし')}</div></td>
      <td class="c-amount r num"><div class="strong">${yen(sum.total)}</div><div class="sub">税別 ${yen(sum.subtotal)}</div></td>
      <td class="c-status"><span class="status" data-status="${esc(d.status)}">${esc(d.status)}</span>
        ${isOverdue(d) ? '<div class="sub late">支払期限を超過</div>' : ''}
        ${d.status === '入金済' && d.paidDate ? `<div class="sub">${esc(d.paidDate.replace(/-/g, '/'))}</div>` : ''}</td>
      <td class="c-act"><div class="acts">
        ${isWaiting(d) ? '<button type="button" class="btn small" data-act="paid">入金済にする</button>' : ''}
        <select data-act="menu" aria-label="${esc(d.no)}の操作">
          <option value="">操作…</option>
          ${convertOrder(d.type).map((t) => `<option value="${t}">${t === d.type ? `${TYPES[t].name}のまま複製` : `${TYPES[t].name}に変換して複製`}</option>`).join('')}
          <option value="delete">削除</option>
        </select></div></td>
    </tr>`).join('');

  const empty = $('empty');
  empty.hidden = rows.length > 0;
  $('rows').closest('table').hidden = rows.length === 0;
  empty.innerHTML = db.docs.length
    ? '<p>条件に合う帳票がありません。</p><p class="sub">振込名義の一部だけで試すか、部署・発行月・ステータスの絞り込みを外してください。</p>'
    : '<p>帳票がまだありません。</p><button type="button" class="btn primary" data-nav="new">最初の帳票を作成</button>';
}
const convertOrder = (type) => [...['invoice', 'delivery', 'quote'].filter((t) => t !== type), type];

async function markPaid(id) {
  const before = db.docs.find((d) => d.id === id);
  if (!before) return;
  if (putDoc({ ...before, status: '入金済', paidDate: today(), updatedAt: Date.now() })) {
    renderList();
    toast(`${before.no} を入金済にしました`, '元に戻す', () => { putDoc({ ...before, updatedAt: Date.now() }); renderList(); });
  }
}
async function removeDoc(id) {
  const d = db.docs.find((x) => x.id === id);
  if (!d) return;
  const ok = await ask({
    title: `${d.no} を削除しますか？`,
    body: `<p>${esc(d.clientName)}「${esc(d.subject)}」の${TYPES[d.type].name}を削除します。</p>`,
    buttons: [['', 'キャンセル'], ['yes', '削除する', 'danger']],
  });
  if (ok !== 'yes') return;
  if (commit((s) => { s.docs = s.docs.filter((x) => x.id !== id); })) {
    cur = null; saved = null;
    show('list');
    toast(`${d.no} を削除しました`, '元に戻す', () => { putDoc(d); renderList(); });
  }
}

/* ---------- 編集 ---------- */
let cur = null; // 編集中の帳票
let saved = null; // 最後に保存した内容（新規なら初期状態）
let isNew = false;

const isDirty = () => !!cur && JSON.stringify(cur) !== JSON.stringify(saved);

function newDoc() {
  const { depts, defaults } = db.settings;
  const t = today();
  const last = db.docs.filter((d) => !d.demo).sort((a, b) => b.createdAt - a.createdAt)[0];
  const dept = depts.find((d) => last && d.code === last.deptCode) || depts[0];
  return cleanDoc({
    id: uid(), type: 'invoice', no: nextNo(dept.code, t), deptCode: dept.code, deptName: dept.name, staff: last ? last.staff : '',
    issueDate: t, dueDate: defaultDue(t, defaults.due), validUntil: defaultValid(t), terms: '納品月の翌月末 銀行振込',
    dateLabel: defaults.dateLabel, qtyLabel: defaults.qtyLabel, rounding: defaults.rounding,
    items: [blankItem()], status: '下書き', createdAt: Date.now(), updatedAt: Date.now(),
  });
}
function openDoc(doc, fresh) {
  cur = clone(doc); saved = clone(doc); isNew = !!fresh;
  fillForm();
  setPane('form');
  show('editor');
  fitPreview();
}
function duplicate(src, type) {
  const t = today();
  const doc = cleanDoc({
    ...clone(src), id: uid(), demo: false, type, status: '下書き', issuer: null, noManual: false, sourceNo: `${src.no}（${TYPES[src.type].name}）`,
    issueDate: t, dueDate: defaultDue(t, db.settings.defaults.due), validUntil: defaultValid(t), paidDate: '',
    no: nextNo(src.deptCode, t), createdAt: Date.now(), updatedAt: Date.now(),
  });
  if (!putDoc(doc)) return;
  openDoc(doc, false);
  toast(`${TYPES[type].name} ${doc.no} を下書きで作成しました`);
}

const effStatus = (d) => pick(d.status, TYPES[d.type].statuses, '発行済');

function fillForm() {
  const depts = db.settings.depts.map((d) => [d.code, `${d.name}（${d.code}）`]);
  if (!depts.some(([c]) => c === cur.deptCode)) depts.push([cur.deptCode, `${cur.deptName}（${cur.deptCode}）`]);
  fillSelect($('deptSel'), depts, cur.deptCode);
  fillSelect($('dateLabelSel'), DATE_LABELS.map((x) => [x, x]), cur.dateLabel);
  fillSelect($('qtyLabelSel'), QTY_LABELS.map((x) => [x, x]), cur.qtyLabel);
  fillSelect($('roundingSel'), Object.entries(ROUNDINGS), cur.rounding);
  document.querySelectorAll('#form [data-f]').forEach((el) => { if (el.dataset.f !== 'status') el.value = cur[el.dataset.f]; });
  const clients = [...new Set(db.docs.map((d) => d.clientName).filter(Boolean))];
  $('clientList').innerHTML = clients.map((c) => `<option value="${esc(c)}">`).join('');
  $('formError').hidden = true;
  renderItems();
  syncEditor();
}

function renderItems() {
  $('items').innerHTML = cur.items.map((it, i) => `
    <div class="item" data-i="${i}">
      <span class="item-no">${i + 1}</span>
      <label class="i-content">内容<input data-i="content" value="${esc(it.content)}"></label>
      <label class="i-date"><span data-label="date"></span><textarea data-i="date" rows="${Math.min(4, Math.max(1, it.date.split('\n').length))}">${esc(it.date)}</textarea></label>
      <label class="i-qty"><span data-label="qty"></span><input data-i="qty" class="num r" inputmode="decimal" value="${esc(it.qty)}"></label>
      <label class="i-price">単価<input data-i="price" class="num r" inputmode="decimal" value="${esc(commaPrice(it.price))}"></label>
      <label class="i-tax">税区分<select data-i="taxable"><option value="1">課税10%</option><option value="0"${it.taxable ? '' : ' selected'}>非課税</option></select></label>
      <div class="i-amount"><span>金額</span><output class="num"></output></div>
      <div class="i-tools">
        <button type="button" data-item="up" aria-label="${i + 1}行目を上へ"${i ? '' : ' disabled'}>↑</button>
        <button type="button" data-item="down" aria-label="${i + 1}行目を下へ"${i < cur.items.length - 1 ? '' : ' disabled'}>↓</button>
        <button type="button" data-item="del" aria-label="${i + 1}行目を削除">×</button>
      </div>
    </div>`).join('');
  $('addItem').disabled = cur.items.length >= MAX_ITEMS;
  $('addItem').textContent = cur.items.length >= MAX_ITEMS ? '明細は10行までです' : `行を追加（${cur.items.length}/${MAX_ITEMS}）`;
}
const commaPrice = (v) => { const n = parseNum(v); return v === '' || Number.isNaN(n) ? v : n.toLocaleString('ja-JP', { maximumFractionDigits: 6 }); };

// 入力内容に応じて変わる表示だけを更新する（入力欄そのものは作り直さない）
function syncEditor() {
  const T = TYPES[cur.type];
  $('h-editor').textContent = isNew ? `${T.name}を新規作成` : cur.no;
  $('dirty').hidden = !isDirty();
  $('deleteBtn').hidden = isNew;
  document.querySelectorAll('#typeSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === cur.type));
  document.querySelectorAll('#form [data-only]').forEach((el) => { el.hidden = el.dataset.only !== cur.type; });
  fillSelect($('statusSel'), T.statuses.map((s) => [s, s]), effStatus(cur));
  $('paidWrap').hidden = effStatus(cur) !== '入金済';
  document.querySelectorAll('#form [data-f="no"]').forEach((el) => { if (el !== document.activeElement) el.value = cur.no; });

  const dup = duplicateOf(cur);
  $('noHint').textContent = dup ? `この枝番は ${dup.clientName || '別の帳票'} の${TYPES[dup.type].name}で使われています。`
    : cur.sourceNo ? `複製元：${cur.sourceNo}` : cur.noManual ? '手動で入力した枝番です。' : '部署と発行月から自動で採番しています。';
  $('noHint').classList.toggle('bad', !!dup);

  const changed = !isNew && saved.type !== cur.type;
  $('typeNotice').hidden = !changed;
  if (changed) {
    $('typeNotice').innerHTML = `<p>保存すると、この${TYPES[saved.type].name}が${T.name}に置き換わります。両方残す場合は、種別を戻して「${T.name}を作成」を使ってください。</p>`;
  }
  $('convert').innerHTML = isNew ? '' : `<span>この内容を複製して</span>${convertOrder(saved.type).slice(0, 2)
    .map((t) => `<button type="button" class="btn small" data-convert="${t}">${TYPES[t].name}を作成</button>`).join('')}`;

  const current = JSON.stringify({ company: db.settings.company, bank: db.settings.bank });
  $('issuerNotice').hidden = !cur.issuer || effStatus(cur) === '下書き' || JSON.stringify(cur.issuer) === current;

  document.querySelectorAll('#items .item').forEach((row, i) => {
    const it = cur.items[i];
    row.querySelector('[data-label=date]').textContent = cur.dateLabel;
    row.querySelector('[data-label=qty]').textContent = cur.qtyLabel;
    row.querySelector('output').textContent = yen(lineAmount(it, cur.rounding));
    for (const k of ['qty', 'price']) row.querySelector(`[data-i=${k}]`).classList.toggle('invalid', Number.isNaN(parseNum(it[k])));
  });
  const s = calc(cur);
  $('totals').innerHTML = `${s.exempt ? `<div><dt>課税対象</dt><dd>${yen(s.taxable)}</dd></div><div><dt>非課税</dt><dd>${yen(s.exempt)}</dd></div>` : ''}
    <div><dt>税別計</dt><dd>${yen(s.subtotal)}</dd></div><div><dt>消費税(10%)</dt><dd>${yen(s.tax)}</dd></div><div class="grand"><dt>合計</dt><dd>${yen(s.total)}</dd></div>`;
  renderPaper();
}

function setField(f, value) {
  if (f === 'issueDate') {
    const rule = db.settings.defaults.due;
    const autoDue = cur.dueDate === defaultDue(cur.issueDate, rule);
    const autoValid = cur.validUntil === defaultValid(cur.issueDate);
    cur.issueDate = value;
    if (isDate(value)) { // 期限を手で変えていなければ、発行日に合わせて動かす
      if (autoDue) cur.dueDate = defaultDue(value, rule);
      if (autoValid) cur.validUntil = defaultValid(value);
      for (const k of ['dueDate', 'validUntil']) document.querySelector(`[data-f=${k}]`).value = cur[k];
    }
    autoNumber();
  } else if (f === 'deptCode') {
    const d = db.settings.depts.find((x) => x.code === value);
    cur.deptCode = value;
    if (d) cur.deptName = d.name;
    autoNumber();
  } else if (f === 'no') {
    cur.no = value.trim();
    cur.noManual = true;
  } else if (f === 'status') {
    cur.status = value;
    if (value === '入金済' && !cur.paidDate) { cur.paidDate = today(); document.querySelector('[data-f=paidDate]').value = cur.paidDate; }
    if (value !== '入金済') cur.paidDate = '';
  } else {
    cur[f] = value;
  }
}
// 下書きの間だけ自動で採番し直す。発行済みの枝番は勝手に変えない
function autoNumber() {
  if (!cur.noManual && (isNew || saved.status === '下書き')) cur.no = nextNo(cur.deptCode, cur.issueDate, cur);
}

function saveCurrent() {
  const errors = [];
  const need = (f, msg) => errors.push([`[data-f=${f}]`, msg]);
  if (isNew && !cur.noManual && duplicateOf(cur)) autoNumber();
  if (!isDate(cur.issueDate)) need('issueDate', '発行日を入力してください。');
  if (!cur.no) need('no', '枝番を入力するか「自動採番」を押してください。');
  else if (duplicateOf(cur)) need('no', `枝番 ${cur.no} は別の帳票で使われています。「自動採番」を押すと空いている番号になります。`);
  if (!cur.clientName.trim()) need('clientName', '取引先名を入力してください。');
  cur.items.forEach((it, i) => {
    for (const [k, l] of [['qty', cur.qtyLabel], ['price', '単価']]) {
      if (Number.isNaN(parseNum(it[k]))) errors.push([`.item[data-i="${i}"] [data-i=${k}]`, `${i + 1}行目の${l}は数字で入力してください。`]);
    }
  });
  const box = $('formError');
  box.hidden = !errors.length;
  if (errors.length) {
    box.innerHTML = errors.map(([, m]) => `<p>${esc(m)}</p>`).join('');
    setPane('form');
    document.querySelector(`#form ${errors[0][0]}`).focus();
    box.scrollIntoView({ block: 'center' });
    return false;
  }
  cur.status = effStatus(cur);
  if (cur.status !== '入金済') cur.paidDate = '';
  // 発行後にマスタを変えても控えの内容が変わらないよう、発行時の自社情報を帳票側に残す
  if (cur.status === '下書き') cur.issuer = null;
  else if (!cur.issuer) cur.issuer = { company: clone(db.settings.company), bank: clone(db.settings.bank) };
  cur.updatedAt = Date.now();
  if (!putDoc(cur)) return false;
  saved = clone(cur);
  isNew = false;
  syncEditor();
  return true;
}

/* 未保存の変更があるときに、移動してよいか確認する */
async function canLeave() {
  if (document.body.dataset.view === 'settings' && settingsDirty()) {
    const a = await ask({
      title: 'マスタの変更が保存されていません', body: '<p>変更した内容を保存しますか？</p>',
      buttons: [['', 'キャンセル'], ['drop', '破棄する'], ['save', '保存する', 'primary']],
    });
    return a === 'drop' || (a === 'save' && saveSettings());
  }
  if (document.body.dataset.view !== 'editor' || !isDirty()) return true;
  const a = await ask({
    title: '帳票の変更が保存されていません', body: `<p>${esc(cur.no)} の変更を保存しますか？</p>`,
    buttons: [['', 'キャンセル'], ['drop', '破棄する'], ['save', '保存する', 'primary']],
  });
  return a === 'drop' || (a === 'save' && saveCurrent());
}

/* ---------- 帳票 ---------- */
function renderPaper() {
  const d = cur;
  const T = TYPES[d.type];
  const s = calc(d);
  const { company: c, bank: b } = (effStatus(d) !== '下書き' && d.issuer) || db.settings;
  const dept = (effStatus(d) === '下書き' && db.settings.depts.find((x) => x.code === d.deptCode)?.name) || d.deptName;
  const filled = (it) => it.content || it.date || it.qty || it.price;
  const num = (v) => { const n = parseNum(v); return v === '' || Number.isNaN(n) ? '' : n.toLocaleString('ja-JP', { maximumFractionDigits: 6 }); };
  const rows = Array.from({ length: MAX_ITEMS }, (_, i) => {
    const it = d.items[i];
    if (!it || !filled(it)) return '<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>';
    return `<tr><td>${esc(it.content)}${it.taxable ? '' : '<small>（非課税）</small>'}</td><td class="c">${escLines(it.date)}</td><td class="c n">${num(it.qty)}</td><td class="r n">${num(it.price)}</td></tr>`;
  }).join('');

  const left = {
    invoice: `<h3>【お振込先】</h3><p>${esc(b.name)}　${esc(b.branch)}</p><p>${esc(b.type)}　<span class="n">${esc(b.number)}</span></p><p>口座名義　${esc(b.holder)}</p>${d.dueDate ? `<p>お支払期限　${jpDate(d.dueDate)}</p>` : ''}`,
    quote: `<h3>【お見積条件】</h3>${d.validUntil ? `<p>有効期限　${jpDate(d.validUntil)}</p>` : ''}${d.terms ? `<p>お支払条件　${esc(d.terms)}</p>` : ''}`,
    delivery: '<h3>【ご受領欄】</h3><p>上記の通り受領いたしました。</p><p class="sign">年　　　月　　　日</p><p class="sign">ご署名　　　　　　　　　　　　　　印</p>',
  }[d.type];
  const stamps = d.type === 'quote' ? 2 : 4; // 見積書は条件欄を広く取り、検印は2枠にする

  $('paper').dataset.type = d.type;
  $('paper').innerHTML = `
    <div class="p-head">
      <div class="p-client">${d.clientZip ? `<p>〒 ${esc(d.clientZip.replace(/^〒\s*/, ''))}</p>` : '<p>&nbsp;</p>'}<p class="p-name">${esc(d.clientName) || '　　　　　　　　'} ${esc(d.honorific)}</p></div>
      <div class="p-no"><p>No. <span class="n">${esc(d.no)}</span></p><p>${jpDate(d.issueDate)} 発行</p></div>
    </div>
    <h2 class="p-title">${[...T.title].join(' ')}</h2>
    <div class="p-mid">
      <div class="p-left"><p>${T.greeting}</p><div class="p-amount"><span>${T.amount}</span><strong class="n">${yen(s.total)}</strong></div></div>
      <div class="p-issuer">${c.regNo ? `<p>登録番号：<span class="n">${esc(c.regNo)}</span></p>` : ''}<p class="p-company">${esc(c.name)}</p><p>${c.zip ? `〒${esc(c.zip.replace(/^〒\s*/, ''))}<br>` : ''}${escLines(c.address)}</p>${c.tel ? `<p>TEL ${esc(c.tel)}</p>` : ''}${dept ? `<p class="p-dept">（${esc(dept)}）</p>` : ''}</div>
    </div>
    <div class="p-subject">件名： ${esc(d.subject)}</div>
    <table class="p-items">
      <colgroup><col style="width:49%"><col style="width:21%"><col style="width:12%"><col style="width:18%"></colgroup>
      <thead><tr><th>内 容</th><th>${esc(d.dateLabel)}</th><th>${[...d.qtyLabel].join(' ')}</th><th>単 価</th></tr></thead>
      <tbody>${rows}<tr class="p-note"><td colspan="4">備考：${d.note ? `<div>${escLines(d.note)}</div>` : ''}</td></tr></tbody>
    </table>
    <div class="p-sum"><p>${s.exempt ? `内訳：10%対象 ${yen(s.taxable)} ／ 非課税 ${yen(s.exempt)}` : ''}</p>
      <table><tr><th>税別計</th><td class="n">${yen(s.subtotal)}</td></tr><tr><th>消費税(10%)</th><td class="n">${yen(s.tax)}</td></tr><tr><th>合 計</th><td class="n">${yen(s.total)}</td></tr></table></div>
    <div class="p-foot"><div class="p-bank">${left}</div>
      <div class="p-stamps"><span>検印</span>${'<i></i>'.repeat(stamps)}</div></div>`;
  fitPaper();
}
// 複数行の日付や長い備考で縦に伸びたら、明細の行間と文字を少しずつ詰めてA4 1枚に収める
function fitPaper() {
  const p = $('paper');
  if (!p.clientHeight) return;
  let k = 1;
  p.style.setProperty('--k', k);
  while (p.scrollHeight > p.clientHeight + 1 && k > 0.55) {
    k = Math.round((k - 0.05) * 100) / 100;
    p.style.setProperty('--k', k);
  }
  $('fitWarn').hidden = p.scrollHeight <= p.clientHeight + 1;
}
function fitPreview() {
  const p = $('paper');
  const w = $('preview').clientWidth;
  if (!w || !p.offsetWidth) return;
  // 横並び表示では、A4全体が画面の高さに収まる倍率を優先する（小さくなりすぎない範囲で）
  const tall = window.innerWidth > 980 ? Math.max(0.6, (window.innerHeight - 96) / p.offsetHeight) : 1;
  const scale = Math.min(1, tall, w / p.offsetWidth);
  p.style.setProperty('--scale', scale);
  $('sheet').style.width = `${p.offsetWidth * scale}px`;
  $('sheet').style.height = `${p.offsetHeight * scale}px`;
  fitPaper();
}
async function printDoc() {
  if (isDirty()) {
    const a = await ask({
      title: '未保存の変更があります', body: '<p>帳票を保存してから印刷しますか？</p>',
      buttons: [['', 'キャンセル'], ['print', '保存せずに印刷'], ['save', '保存して印刷', 'primary']],
    });
    if (!a || (a === 'save' && !saveCurrent())) return;
  }
  if (document.fonts) await document.fonts.ready;
  fitPaper();
  window.print();
}
const pageTitle = document.title;
window.addEventListener('beforeprint', () => { // PDF保存時のファイル名になる
  if (document.body.dataset.view === 'editor' && cur) {
    document.title = `${TYPES[cur.type].name}_${cur.no}_${cur.clientName}`.replace(/[\\/:*?"<>|]/g, '');
  }
});
window.addEventListener('afterprint', () => { document.title = pageTitle; });

/* ---------- マスタ ---------- */
let sDraft = null;
let sBase = '';
const settingsDirty = () => !!sDraft && JSON.stringify(sDraft) !== sBase;

function fillSettings() {
  sDraft = clone(db.settings);
  sBase = JSON.stringify(sDraft);
  fillSelect($('sDateLabel'), DATE_LABELS.map((x) => [x, x]));
  fillSelect($('sQtyLabel'), QTY_LABELS.map((x) => [x, x]));
  fillSelect($('sRounding'), Object.entries(ROUNDINGS));
  document.querySelectorAll('[data-s]').forEach((el) => { const [a, b] = el.dataset.s.split('.'); el.value = sDraft[a][b]; });
  $('settingsError').hidden = true;
  $('clearDemo').hidden = !db.docs.some((d) => d.demo);
  renderDepts();
}
function renderDepts() {
  $('depts').innerHTML = sDraft.depts.map((d, i) => `
    <div class="dept" data-i="${i}">
      <label>コード<input data-d="code" class="num" maxlength="6" value="${esc(d.code)}"></label>
      <label>部署名<input data-d="name" value="${esc(d.name)}"></label>
      <button type="button" class="btn small danger" data-dept-del aria-label="${esc(d.name || '部署')}を削除"${sDraft.depts.length > 1 ? '' : ' disabled'}>削除</button>
    </div>`).join('');
}
function saveSettings() {
  const errors = [];
  sDraft.depts.forEach((d) => { d.code = cleanCode(d.code); d.name = d.name.trim(); });
  sDraft.company.regNo = sDraft.company.regNo.normalize('NFKC').trim().toUpperCase();
  if (!sDraft.company.name.trim()) errors.push('会社名を入力してください。');
  if (sDraft.company.regNo && !/^T\d{13}$/.test(sDraft.company.regNo)) errors.push('インボイス登録番号は「T」と13桁の数字で入力してください。未登録なら空欄にできます。');
  if (sDraft.depts.some((d) => !d.code || !d.name)) errors.push('部署コード（半角英数字）と部署名を両方入力してください。');
  const codes = sDraft.depts.map((d) => d.code).filter(Boolean);
  if (new Set(codes).size !== codes.length) errors.push('同じ部署コードが2つあります。別のコードにしてください。');
  $('settingsError').hidden = !errors.length;
  if (errors.length) {
    $('settingsError').innerHTML = errors.map((e) => `<p>${esc(e)}</p>`).join('');
    $('settingsError').scrollIntoView({ block: 'center' });
    renderDepts();
    return false;
  }
  if (JSON.stringify(sDraft.company) !== JSON.stringify(sampleSettings().company)) sDraft.sample = false;
  if (!commit((s) => { s.settings = clone(sDraft); })) return false;
  fillSettings();
  toast('マスタを保存しました');
  return true;
}

/* ---------- JSON共有 ---------- */
function exportJSON() {
  const data = { app: APP_ID, version: 1, exportedAt: new Date().toISOString(), settings: db.settings, docs: db.docs };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = `帳票データ_${today().replace(/-/g, '')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast(`${db.docs.length}件の帳票とマスタを書き出しました`);
}
function mergeInto(state, incoming) {
  const result = { added: 0, updated: 0, kept: 0, depts: 0 };
  const byId = new Map(state.docs.map((d, i) => [d.id, i]));
  for (const d of incoming.docs) {
    if (!byId.has(d.id)) { byId.set(d.id, state.docs.push(d) - 1); result.added++; }
    else if (d.updatedAt > state.docs[byId.get(d.id)].updatedAt) { state.docs[byId.get(d.id)] = d; result.updated++; }
    else result.kept++;
  }
  for (const dept of incoming.settings ? incoming.settings.depts : []) {
    if (!state.settings.depts.some((x) => x.code === dept.code)) { state.settings.depts.push(dept); result.depts++; }
  }
  return result;
}
async function importJSON(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { data = null; }
  if (!data || data.app !== APP_ID || !Array.isArray(data.docs)) {
    await ask({ title: '読み込めないファイルです', body: '<p>このアプリの「JSONファイルを書き出す」で作成したファイルを選んでください。現在のデータは変更していません。</p>', buttons: [['', '閉じる', 'primary']] });
    return;
  }
  const incoming = { settings: data.settings ? cleanSettings(data.settings) : null, docs: data.docs.map(cleanDoc).filter(Boolean) };
  const mode = await ask({
    title: `${incoming.docs.length}件の帳票を読み込みます`,
    body: `<p><b>統合</b>：いまの${db.docs.length}件に追加します。同じ帳票は更新日時が新しいほうを残します。自社情報と振込先は変わりません。</p>
      <p><b>置き換え</b>：いまの帳票とマスタをすべて消し、ファイルの内容に戻します。</p>`,
    buttons: [['', 'キャンセル'], ['replace', '置き換える', 'danger'], ['merge', '統合する', 'primary']],
  });
  if (!mode) return;
  let r = null;
  const ok = commit((s) => {
    if (mode === 'merge') r = mergeInto(s, incoming);
    else { s.docs = incoming.docs; if (incoming.settings) s.settings = incoming.settings; }
  });
  if (!ok) return;
  fillSettings();
  show('list');
  if (mode === 'replace') { toast(`${incoming.docs.length}件の帳票に置き換えました`); return; }

  const groups = new Map();
  db.docs.forEach((d) => groups.set(normNo(d.no), [...(groups.get(normNo(d.no)) || []), d]));
  const dups = [...groups.values()].filter((g) => g.length > 1);
  await ask({
    title: '統合しました',
    body: `<p>追加 ${r.added}件、更新 ${r.updated}件、変更なし ${r.kept}件${r.depts ? `、追加した部署 ${r.depts}件` : ''}。</p>${dups.length
      ? `<p>別々のPCで同じ枝番が付いた帳票が${dups.length}組あります。一覧に「枝番が重複」と表示されるので、どちらかの枝番を変更してください。</p><ul>${dups.slice(0, 8).map((g) => `<li>${esc(g[0].no)}：${g.map((d) => esc(d.clientName)).join(' ／ ')}</li>`).join('')}</ul>` : ''}`,
    buttons: [['', '閉じる', 'primary']],
  });
}

/* ---------- 画面共通 ---------- */
function show(view) {
  document.body.dataset.view = view;
  for (const v of ['list', 'editor', 'settings']) $(`view-${v}`).hidden = v !== view;
  document.querySelectorAll('.nav [data-nav]').forEach((b) => {
    const on = b.dataset.nav === view || (b.dataset.nav === 'new' && view === 'editor' && isNew);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (view === 'list') renderList();
  window.scrollTo(0, 0);
}
async function go(to) {
  if (!(await canLeave())) return;
  if (to === 'new') openDoc(newDoc(), true);
  else {
    cur = null; saved = null;
    if (to === 'settings') fillSettings();
    show(to);
  }
}
function setPane(p) {
  $('panes').dataset.pane = p;
  document.querySelectorAll('#paneSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pane === p));
}
function ask({ title, body, buttons }) {
  const dlg = $('dialog');
  $('dlgTitle').textContent = title;
  $('dlgBody').innerHTML = body;
  $('dlgActions').innerHTML = buttons.map(([v, l, c]) => `<button type="button" class="btn ${c || ''}" value="${v}">${esc(l)}</button>`).join('');
  return new Promise((resolve) => {
    $('dlgActions').onclick = (e) => { const b = e.target.closest('button'); if (b) { dlg.close(); resolve(b.value); } };
    dlg.oncancel = () => resolve(''); // Escキー
    dlg.showModal();
  });
}
let toastTimer;
function toast(msg, action, fn) {
  const t = $('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { t.hidden = true; fn(); };
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, action ? 7000 : 4000);
}

/* ---------- イベント ---------- */
document.addEventListener('click', (e) => { const b = e.target.closest('[data-nav]'); if (b) go(b.dataset.nav); });

$('q').addEventListener('input', renderList);
['fType', 'fDept', 'fMonth', 'fStatus', 'fSort'].forEach((id) => $(id).addEventListener('change', renderList));
$('clearBtn').addEventListener('click', () => {
  $('q').value = '';
  ['fType', 'fDept', 'fMonth', 'fStatus'].forEach((id) => { $(id).value = ''; });
  renderList();
  $('q').focus();
});
$('examples').addEventListener('click', (e) => { if (e.target.dataset.q) { $('q').value = e.target.dataset.q; renderList(); } });
$('rows').addEventListener('click', (e) => {
  const tr = e.target.closest('tr');
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'menu') return;
  if (act === 'paid') { markPaid(tr.dataset.id); return; }
  if (String(window.getSelection())) return; // 枝番や名義をコピーしようとしているとき
  const d = db.docs.find((x) => x.id === tr.dataset.id);
  if (d) openDoc(d, false);
});
$('rows').addEventListener('change', (e) => {
  if (e.target.dataset.act !== 'menu') return;
  const v = e.target.value;
  const id = e.target.closest('tr').dataset.id;
  e.target.value = '';
  if (v === 'delete') removeDoc(id);
  else if (v) duplicate(db.docs.find((d) => d.id === id), v);
});

$('form').addEventListener('submit', (e) => e.preventDefault());
$('form').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.f) {
    setField(el.dataset.f, el.value);
  } else if (el.dataset.i) {
    const it = cur.items[Number(el.closest('.item').dataset.i)];
    it[el.dataset.i] = el.dataset.i === 'taxable' ? el.value === '1' : el.value;
    if (el.dataset.i === 'date') el.rows = Math.min(4, Math.max(1, el.value.split('\n').length));
  }
  syncEditor();
});
$('form').addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.i === 'price') el.value = commaPrice(el.value);
  if (el.dataset.f === 'clientName') { // 過去の取引先なら、空欄の郵便番号と名義を補う
    const past = db.docs.filter((d) => d.clientName === el.value && d.id !== cur.id).sort((a, b) => b.updatedAt - a.updatedAt)[0];
    if (past) {
      for (const k of ['clientZip', 'payer']) if (!cur[k] && past[k]) { cur[k] = past[k]; document.querySelector(`[data-f=${k}]`).value = past[k]; }
      syncEditor();
    }
  }
});
$('items').addEventListener('click', (e) => {
  const b = e.target.closest('[data-item]');
  if (!b) return;
  const i = Number(b.closest('.item').dataset.i);
  const list = cur.items;
  if (b.dataset.item === 'del') { list.splice(i, 1); if (!list.length) list.push(blankItem()); }
  else { const j = b.dataset.item === 'up' ? i - 1 : i + 1; [list[i], list[j]] = [list[j], list[i]]; }
  renderItems();
  syncEditor();
});
$('addItem').addEventListener('click', () => {
  if (cur.items.length >= MAX_ITEMS) return;
  cur.items.push(blankItem());
  renderItems();
  syncEditor();
  $('items').lastElementChild.querySelector('input').focus();
});
$('autoNoBtn').addEventListener('click', () => { cur.noManual = false; cur.no = nextNo(cur.deptCode, cur.issueDate, cur); syncEditor(); });
$('typeSeg').addEventListener('click', (e) => { if (e.target.dataset.type) { cur.type = e.target.dataset.type; syncEditor(); } });
$('convert').addEventListener('click', async (e) => {
  const type = e.target.dataset.convert;
  if (!type) return;
  const id = cur.id;
  if (await canLeave()) duplicate(db.docs.find((d) => d.id === id), type);
});
$('issuerRefresh').addEventListener('click', () => {
  cur.issuer = { company: clone(db.settings.company), bank: clone(db.settings.bank) };
  const d = db.settings.depts.find((x) => x.code === cur.deptCode);
  if (d) cur.deptName = d.name;
  syncEditor();
});
$('saveBtn').addEventListener('click', () => { if (saveCurrent()) toast(`${cur.no} を保存しました`); });
$('printBtn').addEventListener('click', printDoc);
$('deleteBtn').addEventListener('click', () => removeDoc(cur.id));
$('paneSeg').addEventListener('click', (e) => { if (e.target.dataset.pane) setPane(e.target.dataset.pane); });

$('settingsForm').addEventListener('submit', (e) => e.preventDefault());
$('settingsForm').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.s) { const [a, b] = el.dataset.s.split('.'); sDraft[a][b] = el.value; }
  if (el.dataset.d) sDraft.depts[Number(el.closest('.dept').dataset.i)][el.dataset.d] = el.value;
});
$('depts').addEventListener('click', (e) => {
  const b = e.target.closest('[data-dept-del]');
  if (b) { sDraft.depts.splice(Number(b.closest('.dept').dataset.i), 1); renderDepts(); }
});
$('addDept').addEventListener('click', () => { sDraft.depts.push({ code: '', name: '' }); renderDepts(); $('depts').lastElementChild.querySelector('input').focus(); });
$('saveSettings').addEventListener('click', saveSettings);
$('exportBtn').addEventListener('click', async () => { if (await canLeave()) { fillSettings(); exportJSON(); } });
$('importBtn').addEventListener('click', async () => { if (await canLeave()) { fillSettings(); $('importFile').click(); } });
$('importFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await importJSON(f); });
$('clearDemo').addEventListener('click', async () => {
  const n = db.docs.filter((d) => d.demo).length;
  const a = await ask({ title: `デモ帳票${n}件を削除しますか？`, body: '<p>最初から入っていた見本の帳票だけを削除します。自分で作成・複製した帳票は残ります。</p>', buttons: [['', 'キャンセル'], ['yes', '削除する', 'danger']] });
  if (a === 'yes' && commit((s) => { s.docs = s.docs.filter((d) => !d.demo); })) { $('clearDemo').hidden = true; toast('デモ帳票を削除しました'); }
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('dialog').open) {
    if (document.body.dataset.view === 'editor') { e.preventDefault(); $('saveBtn').click(); }
    if (document.body.dataset.view === 'settings') { e.preventDefault(); saveSettings(); }
  }
});
window.addEventListener('beforeunload', (e) => {
  if (isDirty() || (document.body.dataset.view === 'settings' && settingsDirty())) e.preventDefault();
});
window.addEventListener('storage', (e) => { // 別タブで保存された内容を一覧に反映
  if (e.key !== STORE_KEY) return;
  db = readStore() || db;
  if (document.body.dataset.view === 'list') renderList();
});
new ResizeObserver(fitPreview).observe($('preview'));
window.addEventListener('resize', fitPreview);
if (document.fonts) document.fonts.ready.then(fitPreview);

/* ---------- 起動 ---------- */
db = readStore() || (() => {
  const settings = sampleSettings();
  const first = { settings, docs: sampleDocs(settings) };
  try { if (!localStorage.getItem(STORE_KEY)) localStorage.setItem(STORE_KEY, JSON.stringify(first)); } catch { /* 保存不可でも閲覧と印刷はできる */ }
  return first;
})();
show('list');
