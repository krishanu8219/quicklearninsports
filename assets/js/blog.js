/* Blog: search through every word of every post, and filter by subject, guest and year. Nothing is sent anywhere. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const form = $('[data-find]'), grid = $('[data-posts]'); if (!form || !grid) return;
  const input = $('input', form), who = $('[name=who]', form), year = $('[name=year]', form), chips = $$('[data-c]', form);
  const count = $('[data-count]'), clear = $('[data-clear]'), none = $('[data-none]'), more = $('[data-more]'), page = +grid.dataset.page || 12;
  /* same length as the original, so a match can be shown in the real text */
  const fold = (s) => Array.from(s || '', (c) => { const f = c.normalize('NFD')[0].toLowerCase(); return f.length === c.length ? f : c; }).join('').replace(/[\u2018\u2019]/g, "'");
  const plain = document.createElement('textarea'), decode = (s) => { if (!s.includes('&')) return s; plain.innerHTML = s; return plain.value; };
  const posts = $$('.card', grid).map((el, i) => {
    const q = $('.card__q', el), lab = $('.lab', el).textContent;
    return { el, i, q, says: q.textContent, c: el.dataset.sport, who: el.dataset.who.split(' '), year: el.dataset.year, f: [[fold($('.card__t', el).textContent), 12], [fold(lab), 10], [fold(q.textContent), 3]], text: [] };
  });
  let words = null, loading = null, cap = page, cat = '';
  const load = () => loading || (loading = fetch(input.dataset.index).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    words = new Set();
    posts.forEach((p) => {
      const x = d[p.el.getAttribute('href')]; if (!x) return;
      p.text = [x.s, x.b, x.q].map(decode); p.f.push([fold(x.r), 6], ...p.text.map((t, k) => [fold(t), k ? 1 : 4]));
      p.f.forEach(([t]) => (t.match(/[a-z0-9]{4,}/g) || []).forEach((w) => words.add(w)));
    });
    if (input.value.trim()) show();
  }).catch(() => { loading = null; }));

  /* ---------- words ---------- */
  const SMALL = new Set('a an the of in on to for and or is are be do does how what why who when where which can i my me we our you your with from at by it as about'.split(' '));
  const SAME = { soccer: 'football', footballer: 'football', academies: 'academy', studies: 'stud', study: 'stud', paralympics: 'para', paralympic: 'para' };
  const split = (s) => { const all = fold(s).replace(/['.]/g, '').split(/[^\p{L}\p{N}-]+/u).map((w) => w.replace(/-/g, '')).filter(Boolean), big = all.filter((w) => !SMALL.has(w)); return (big.length ? big : all).slice(0, 8); };
  const stem = (w) => SAME[w] || (w.length > 5 && w.endsWith('ies') ? w.slice(0, -3) : w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  const finder = (w) => new RegExp(`(^|[^\\p{L}\\p{N}])(${Array.from(stem(w), (c) => c.replace(/[^\p{L}\p{N}]/u, '\\$&')).join("[-'.]?")}[\\p{L}\\p{N}]*)`, 'u');
  const far = (a, b, max) => { // how many letters apart two words are
    if (Math.abs(a.length - b.length) > max) return 9; let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length];
  };
  const spell = (w) => { // the nearest word that is really in the posts
    if (!words || w.length < 4) return w; const max = w.length > 6 ? 2 : 1; let best = w, d = max + 1; words.forEach((x) => { if (x[0] !== w[0] && max < 2) return; const n = far(w, x, max); if (n < d) { d = n; best = x; } }); return best;
  };
  const score = (p, re) => p.f.reduce((s, [t, k]) => s + (re.test(t) ? k : 0), 0);
  const find = (list, ws, all) => { const res = ws.map(finder); return list.map((p) => { const s = res.map((re) => score(p, re)), hit = s.filter(Boolean).length; return { p, hit, s: s.reduce((a, b) => a + b, 0) }; }).filter((x) => (all ? x.hit === ws.length : x.hit)).sort((a, b) => b.hit - a.hit || b.s - a.s || a.p.i - b.p.i); };
  const search = (raw) => {
    const ws = split(raw); if (!ws.length) return { hits: posts.map((p) => ({ p })), ws: [], how: '' };
    let hits = find(posts, ws, true); if (hits.length || !words) return { hits, ws, how: '' };
    const fix = ws.map((w) => (posts.some((p) => score(p, finder(w))) ? w : spell(w)));
    if (fix.join() !== ws.join()) { hits = find(posts, fix, true); if (hits.length) return { hits, ws: fix, how: 'fixed' }; }
    return { hits: ws.length > 1 ? find(posts, fix, false) : [], ws: fix, how: 'near' };
  };

  /* ---------- the sentence that matched, with the word marked ---------- */
  const mark = (el, t, res) => { let rest = t; el.replaceChildren(); for (let guard = 0; guard < 12; guard++) { const f = fold(rest); let at = null; res.forEach((re) => { const m = re.exec(f); if (m) { const i = m.index + m[1].length; if (!at || i < at.i) at = { i, n: m[2].length }; } }); if (!at) break; const b = document.createElement('mark'); b.textContent = rest.slice(at.i, at.i + at.n); el.append(rest.slice(0, at.i), b); rest = rest.slice(at.i + at.n); } el.append(rest); };
  const snippet = (p, ws) => {
    if (!ws.length) { if (p.marked) { p.q.textContent = p.says; p.marked = false; } return; }
    const res = ws.map(finder); let best = null;
    [p.says, ...p.text].forEach((t) => { const f = fold(t); res.forEach((re) => { const m = re.exec(f); if (!m) return; const at = m.index + m[1].length, a = t === p.says ? 0 : Math.max(0, at - 60), cut = f.slice(a, a + 170), n = res.filter((r) => r.test(cut)).length; if (!best || n > best.n) best = { t, a, n }; }); });
    p.marked = true; if (!best || best.t === p.says) return mark(p.q, p.says, res);
    let a = best.a, b = Math.min(best.t.length, a + 170); if (a) a = best.t.indexOf(' ', a) + 1; if (b < best.t.length) b = best.t.lastIndexOf(' ', b);
    mark(p.q, `${a ? '\u2026 ' : ''}${best.t.slice(a, b)}${b < best.t.length ? ' \u2026' : ''}`, res);
  };

  /* ---------- show ---------- */
  const show = (keep) => {
    if (!keep) cap = page; const { hits, ws, how } = search(input.value);
    const other = hits.filter(({ p }) => (!who.value || p.who.includes(who.value)) && (!year.value || p.year === year.value)), on = other.filter(({ p }) => !cat || p.c === cat);
    chips.forEach((b) => { const n = b.dataset.c ? other.filter(({ p }) => p.c === b.dataset.c).length : other.length; $('[data-n]', b).textContent = n; b.classList.toggle('is-0', !n); b.setAttribute('aria-pressed', String(b.dataset.c === cat)); });
    const shown = new Set(on.map(({ p }) => p)), rest = posts.filter((p) => !shown.has(p));
    on.forEach(({ p }, i) => { p.el.hidden = i >= cap; if (i < cap) snippet(p, ws); }); rest.forEach((p) => { p.el.hidden = true; });
    const order = [...on.map(({ p }) => p.el), ...rest.map((p) => p.el)]; if (order.some((el, i) => grid.children[i] !== el)) grid.append(...order);
    const n = on.length, said = `${n} ${n === 1 ? 'post' : 'posts'}`;
    count.textContent = how === 'fixed' ? `${said} for \u201c${ws.join(' ')}\u201d` : how === 'near' && n ? `No exact match, ${n === 1 ? 'one close post' : `${n} close posts`}` : said;
    clear.hidden = !(input.value.trim() || cat || who.value || year.value); none.hidden = n > 0; more.hidden = n <= cap;
    return on;
  };
  const url = () => { const u = new URLSearchParams(); [['q', input.value.trim()], ['sport', cat], ['who', who.value], ['year', year.value]].forEach(([k, v]) => v && u.set(k, v)); const s = u.toString(); history.replaceState(null, '', s ? `?${s}` : location.pathname); };
  const now = () => grid.classList.add('cards--now'); // results appear at once, without the slow fade
  const act = () => { now(); show(); url(); };
  let wait = 0; input.addEventListener('focus', load); input.addEventListener('input', () => { load(); clearTimeout(wait); wait = setTimeout(act, 120); });
  form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(wait); act(); input.blur(); if (window.gtag && input.value.trim()) window.gtag('event', 'search', { search_term: input.value.trim() }); });
  chips.forEach((b) => b.addEventListener('click', () => { cat = b.dataset.c; act(); })); [who, year].forEach((s) => s.addEventListener('change', act));
  clear.addEventListener('click', () => { input.value = who.value = year.value = cat = ''; act(); input.focus(); });
  more.addEventListener('click', () => { now(); const from = cap; cap += page; const on = show(true); if (on[from]) on[from].p.el.focus({ preventScroll: true }); });
  const start = () => { const u = new URLSearchParams(location.search); input.value = u.get('q') || ''; cat = chips.some((b) => b.dataset.c === u.get('sport')) ? u.get('sport') : ''; who.value = u.get('who') || ''; if (who.selectedIndex < 0) who.value = ''; year.value = u.get('year') || ''; if (year.selectedIndex < 0) year.value = ''; if (input.value) load(); if (location.search) now(); form.hidden = false; show(); };
  start();
})();
