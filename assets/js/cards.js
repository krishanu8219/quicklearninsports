/* Player cards: draw the chart on the back, turn over on a tap, tilt under the mouse. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); p.append(e); return e; };
  $$('[data-radar]').forEach((svg) => { // six ratings on a hexagon, the same shape as a panel of the ball; the coaches' four scores out of 5 on a square
    const v = svg.dataset.radar.split(',').map(Number), n = svg.dataset.names.split(','), max = Number(svg.dataset.max), N = v.length, sq = N === 4, k = sq ? 1.36 : 1; // the square has room to be bigger
    const pt = (i, r) => { const a = ((Math.PI * 2) / N) * i - (sq ? Math.PI * 0.75 : Math.PI / 2); return `${(Math.cos(a) * r * k).toFixed(1)},${(Math.sin(a) * r * k).toFixed(1)}`; };
    (max ? [18, 36, 54, 72, 90] : [30, 60, 90]).forEach((r) => el('polygon', { points: v.map((_, i) => pt(i, r)).join(' '), fill: 'none', stroke: '#444' }, svg));
    el('polygon', { points: v.map((x, i) => pt(i, 90 * clamp(max ? x / max : (x - 40) / 60))).join(' '), fill: '#ffd21f' }, svg);
    v.forEach((x, i) => { const [a, b] = pt(i, 107).split(',').map(Number); el('text', { x: sq ? Math.sign(a) * 80 : a * 1.02, y: b + 4 }, svg).textContent = `${n[i]} ${x}`; });
  });
  $$('[data-card]').forEach((c) => {
    const b = $('[data-flip]', c), back = $('.pc__k', c), front = $('.pc__f', c);
    b.addEventListener('click', () => { const on = c.classList.toggle('is-back'); b.setAttribute('aria-pressed', String(on)); back.inert = !on; front.inert = on; });
    if (reduce || !matchMedia('(hover: hover)').matches) return;
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height);
      c.classList.add('is-live'); c.style.setProperty('--ry', `${(x - 0.5) * 20}deg`); c.style.setProperty('--rx', `${(0.5 - y) * 14}deg`); c.style.setProperty('--sh', String(Math.round(x * 220 - 110)));
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('is-live'); ['--rx', '--ry', '--sh'].forEach((p) => c.style.removeProperty(p)); });
  });
})();
