/* Preview homepage: one football carries the page from the first screen to the last. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const save = !!(navigator.connection && navigator.connection.saveData);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const K = Object.fromEntries($$('[data-k]').map((e) => [e.dataset.k, e]));
  const stage = $('[data-stage]'), canvas = $('[data-ball]'), row = $('[data-row]');
  let W = innerWidth, H = innerHeight, run = 0;

  /* ---------- the ball ---------- */
  const ball = !reduce && !save && window.QLSBall ? window.QLSBall(canvas, { strict: true, scale: Math.min(devicePixelRatio || 1, 1.5) }) : null;
  if (reduce) root.classList.add('k-flat');
  if (!ball) { stage.classList.add('is-still'); root.classList.add('k-nogl'); } else root.classList.add('k-live');
  canvas.style.visibility = 'hidden';

  const lay = $('[data-lay]'), ui = $('[data-ui]'), open = $('[data-open]'), film = $('[data-film]'), filmIn = $('[data-film-in]'), shade = $('[data-shade]');
  const slots = $$('[data-slot]'), sets = $$('[data-words]').map((h) => $$('span', h)), all2 = sets.flat();
  let from = [], to = [], hp = 0, hole = { R: 0, y: 0 };

  const measure = () => {
    W = root.clientWidth; H = canvas.clientHeight || innerHeight;
    if (ball) { // where each headline word starts (over the film) and ends (on the horizon)
      all2.forEach((w) => { w.style.transform = ''; });
      const o = lay.getBoundingClientRect(), u = ui.getBoundingClientRect();
      from = slots.map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - u.left, y: r.top - u.top, h: r.height }; });
      to = sets[0].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, h: r.height }; });
    }
    if (!reduce) { run = Math.max(0, row.scrollWidth - W); K.track.style.setProperty('--run', `${run}px`); }
  };
  const say = $$('[data-kw]', K.say), city = $$('[data-kw]', K.city), par = $$('[data-par]');
  const prog = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - H)); };
  const enter = (el, k = 1) => clamp((H - el.getBoundingClientRect().top) / (H * k));
  /* screen position in px -> what the shader needs */
  const FOV = 0.36, CAM = 5.2, CY = 0.32, TILT = 0.045;
  const natural = (y) => ((y - CY) / CAM + TILT) / FOV; // height on screen (-1..1) of a point above the ground
  const world = (px) => (px / H) * 2 * FOV * CAM;
  const rest = () => { // the ball at rest on the centre spot
    const r = W < 768 ? Math.min(W * 0.36, H * 0.2) : Math.min(H * 0.21, W * 0.2);
    return { x: W / 2, y: H / 2 - natural(-1 + world(r)) * (H / 2), r };
  };
  const span = (a, b) => clamp((hp - a) / (b - a));
  /* the film closes from the full screen to exactly the size and place of the ball */
  const opening = () => {
    hp = prog(K.hero); const g = rest(), t = span(0.04, 0.5), e = ease(t), S = Math.min(W, H);
    const R0 = Math.hypot(W, H) / 2 + 2, R = R0 * Math.pow((g.r * 0.985) / R0, e);
    const s = Math.min(1, (2 * R * 1.08) / S), mv = clamp((1 - s) / (1 - (2 * g.r * 1.08) / S)), y = mix(H / 2, g.y, mv);
    hole = { R: t > 0 ? R : 0, y };
    film.style.clipPath = t > 0 ? `circle(${R.toFixed(1)}px at ${W / 2}px ${y.toFixed(1)}px)` : 'none';
    filmIn.style.transform = `translate3d(0,${(y - H / 2).toFixed(1)}px,0) scale(${s.toFixed(4)})`;
    shade.style.opacity = 1 - span(0.03, 0.2);
    const gone = hp > 0.95; film.style.visibility = gone ? 'hidden' : ''; if (window.__qlsFilm) window.__qlsFilm(!gone);
    sets.forEach((set) => set.forEach((el, i) => { const w = ease(W >= 768 ? span(0.03, 0.42) : i ? span(0.12, 0.42) : span(0.03, 0.27)); // on phones they end up stacked, so the first word goes first
      const k = mix(from[i].h / to[i].h, 1, w); el.style.transform = `translate3d(${((from[i].x - to[i].x) * (1 - w)).toFixed(1)}px,${((from[i].y - to[i].y) * (1 - w)).toFixed(1)}px,0) scale(${k.toFixed(4)})`;
    }));
    sets[1][0].parentElement.style.opacity = 1 - span(0.44, 0.52); // the copy in front of the film steps back before the ball arrives
    const o = 1 - span(0.01, 0.1); open.style.opacity = o; open.style.visibility = o ? '' : 'hidden';
    K.hero.classList.toggle('is-ball', hp > 0.55);
  };
  let tp = 0;
  const page = () => { // everything on the page that follows the scroll, apart from the ball
    if (reduce) return;
    const a = prog(K.say), b = prog(K.city); tp = prog(K.track);
    if (ball) opening();
    say.forEach((w, i) => w.classList.toggle('on', a > 0.06 + i * 0.16));
    city.forEach((w, i) => w.classList.toggle('on', b > 0.02 + (i / city.length) * 0.82));
    row.style.transform = `translate3d(${-tp * run}px,0,0)`;
    par.forEach((p) => { const r = p.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) p.style.transform = `translate3d(0,${(r.top / H) * H * +p.dataset.par * -1}px,0)`; });
  };

  /* between the big scenes the ball keeps you company down the right edge */
  const edge = (from, len) => {
    const r = W < 768 ? 12 : 24, k = H * 0.25, p = clamp(-from / Math.max(1, len - H * 1.1)), inn = ease(clamp(-from / k)), out = ease(clamp((H * 1.1 - (from + len)) / (H * 0.1)));
    const y = mix(H * 0.17, H * 0.87, p);
    return { x: W - (W < 768 ? 13 : 31) + (1 - inn * (1 - out)) * r * 3.2, y, r, f: 0, d: 1, rz: -y / r, on: true, snap: true, edge: true };
  };
  /* one shot: roll to the player, strike, top corner, net */
  const kicker = $('[data-kicker]'), leg = $('[data-leg]');
  const shot = (from) => {
    const b = K.goal.getBoundingClientRect(), dy = b.top > 0 ? b.top : Math.min(0, b.bottom - H), g = prog(K.goal), e = ease(clamp((H - b.top) / H * 0.8 + g * 2.4));
    const kw = kicker.offsetWidth, kh = kicker.offsetHeight, u = (px) => (px * 2) / H, rp = kh * 0.0657;
    const bx = kicker.offsetLeft + kw * 0.408, by = kicker.offsetTop + kh * 0.89; // where the ball lay in the photo
    const uy = 1 - u(by), D = 1.32 / (TILT - FOV * uy + u(rp) * FOV), narrow = W < 768;
    const goal = narrow ? [-1.36, 2.6, -4.5, 1] : [0.95, 3.6, -4.5, 1];
    const at = (x, y, r) => ({ x: (u(x) - W / H) * FOV * D, y: CY + ((1 - u(y - dy)) * FOV - TILT) * D, z: CAM - D, r: u(r) * FOV * D });
    const P0 = at(mix(from.x, bx, e), mix(from.y, by + dy, e), mix(from.r, rp, e)), q = clamp((g - 0.34) / 0.27), f = 1 - Math.pow(1 - q, 1.7);
    const hx = goal[0] + goal[1] - (narrow ? 0.62 : 0.85), hy = 1.12, r = mix(P0.r, 0.2, f);
    const give = q < 1 ? 0 : g < 0.65 ? ease((g - 0.61) / 0.04) : mix(1, 0.12, ease(clamp((g - 0.69) / 0.15)));
    const back = goal[2] - mix(2.1, 0.95, (hy + 1) / 2.9) + r;
    let w = { x: mix(P0.x, hx, f) + Math.sin(f * Math.PI) * (narrow ? 0.15 : 0.55), y: mix(P0.y, hy, f) + Math.sin(f * Math.PI) * 0.75, z: mix(P0.z, back, f) - give * 0.8, r };
    const drop = clamp((g - 0.685) / 0.2); // slides down the net and settles
    if (drop > 0) { const h = drop < 0.62 ? 1 - Math.pow(drop / 0.62, 2) : 0.16 * Math.sin(((drop - 0.62) / 0.38) * Math.PI); w.y = -1 + r + (hy + 1 - r) * h; w.z += 0.35 * drop; }
    const turn = g < 0.28 ? mix(0, -13, ease(clamp((g - 0.1) / 0.18))) : g < 0.35 ? mix(-13, 66, Math.pow((g - 0.28) / 0.07, 1.6)) : mix(66, 84, ease(clamp((g - 0.35) / 0.08))) - 40 * ease(clamp((g - 0.45) / 0.2));
    leg.style.transform = `rotate(${turn.toFixed(2)}deg)`; kicker.style.transform = `rotate(${(-1.6 * clamp((g - 0.12) / 0.16) + 3.4 * ease(clamp((g - 0.28) / 0.1))).toFixed(2)}deg)`; kicker.style.transformOrigin = '26% 97%';
    K.goal.classList.toggle('is-goal', g > 0.61);
    return { world: w, goal, net: [hx, hy - 1.6 * clamp(drop / 0.62) * (give > 0.12 ? 1 : 0.9), give * 0.95], oy: -(dy * 2) / H, rx: -f * 15 - drop * 3, rz: (from.x - mix(from.x, bx, e)) / from.r, f: 1, on: true, snap: true };
  };
  const target = () => {
    const narrow = W < 768, hero = { ...rest(), f: 1, d: 1 };
    const st = { x: W / 2, y: H * 0.5, r: Math.min(H * 0.38, W * 0.44), f: 0, d: 0.075 };
    const ct = { x: narrow ? W * 0.72 : W * 0.8, y: H * 0.52, r: narrow ? W * 0.3 : Math.min(H * 0.27, W * 0.17), f: 0, d: 0.075 };
    const lr = narrow ? 24 : clamp(H * 0.05, 30, 48), pad = narrow ? 20 : 64, ly = H * (narrow ? 0.91 : 0.938) - 3;
    const len = W - 2 * pad - 2 * lr, line = (p) => ({ x: pad + lr + p * len, y: ly - lr, r: lr, f: 0, d: 1 });
    const M = (p, q, t) => ({ x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), r: mix(p.r, q.r, t), f: mix(p.f, q.f, t), d: mix(p.d, q.d, t) });
    const et = K.end.getBoundingClientRect().top;
    if (et < H) return { ...hero, y: hero.y + et, on: et > -H, snap: true, dy: et, rz: 0 };
    const top = (el) => el.getBoundingClientRect().top;
    if (top(K.stories) <= 0) return edge(top(K.stories), et - top(K.stories));
    const ci = top(K.city), tr = top(K.trials);
    if (ci < H) { // the big ball rolls in from the right for the cities
      const x = mix(W + ct.r * 1.3, ct.x, ease(clamp((H - ci) / H)));
      return { ...ct, x, rz: (ct.x - x) / ct.r, on: true, snap: ci > 0 };
    }
    if (tr <= 0) return edge(tr, ci - tr);
    if (top(K.goal) < H) return shot(line(1));
    if (hp < 1) { // black panels first, then the film plays in the white ones, then leather
      const rev = hp < 0.8 ? 0.45 * span(0.48, 0.58) : 0.45 + 0.55 * span(0.8, 0.95);
      return { ...hero, f: ease(span(0.28, 0.5)), rev, hole: rev < 1 ? hole : null, on: hp > 0.28, snap: true, rz: 0 };
    }
    const a = clamp((scrollY - K.hero.offsetTop - K.hero.offsetHeight + H) / (H * 0.95)); let s = M(hero, st, ease(a)); s.f = 1 - clamp(a * 1.9);
    s = M(s, line(tp), ease(enter(K.track))); s.rz = -(tp * len) / lr;
    s.on = true; return s;
  };

  const cur = { x: 0, y: 0, r: 1, f: 1, d: 1, rx: 0.35, ry: 0.9, rz: 0, mx: 0, my: 0 }, m = { x: 0, y: 0 };
  let first = true, last = 0, spin = 0, hop = 0, vy = 0, slow = 0, skip = false, live = false, t0 = performance.now(), was = 0;
  const step = (now) => {
    requestAnimationFrame(step);
    if (document.hidden || ($('#lightbox') || {}).open) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016, raw = last ? now - last : 16; last = now;
    const g = target();
    if (!g.on) { if (live) { live = false; canvas.style.visibility = 'hidden'; } first = true; return; }
    if (!live) { live = true; canvas.style.visibility = ''; }
    const moved = Math.abs(scrollY - was); was = scrollY;
    const idle = moved < 0.5 && !vy && !hop && Math.abs(spin) < 0.05;
    skip = !skip; if (idle && skip && !first) return; // half rate when nothing moves
    if (stage.classList.contains('is-edge') !== !!g.edge) stage.classList.toggle('is-edge', !!g.edge);
    if (g.world) { // the goal scene works in real 3D positions
      const w = g.world; cur.ry += dt * 0.1;
      ball.draw({ ...w, ox: 0, oy: g.oy, rx: 0.35 + g.rx, ry: cur.ry, rz: g.rz, floor: 1, lit: 1, mx: cur.mx, my: cur.my, t: (now - t0) / 1000, glow: 1, dim: 1, goal: g.goal, net: g.net });
      hop = vy = 0; if (first) { first = false; stage.classList.add('on'); } return;
    }
    const k = first || g.snap || moved > H ? 1 : 1 - Math.exp(-dt * 13);
    ['x', 'y', 'r', 'f', 'd'].forEach((n) => { cur[n] = mix(cur[n], g[n], k); }); if (cur.f < 0.002) cur.f = 0;
    cur.mx = mix(cur.mx, m.x, 0.06); cur.my = mix(cur.my, m.y, 0.06);
    if (vy || hop) { vy -= 7.4 * dt; hop += vy * dt; if (hop <= 0) { hop = 0; vy = Math.abs(vy) > 0.7 ? Math.abs(vy) * 0.56 : 0; } }
    spin *= Math.exp(-dt * 1.1);
    cur.ry += dt * (idle ? 0.32 : 0.16) + spin * dt * 0.6; const rx = 0.35 + scrollY / H * 0.8 + (cur.sx = (cur.sx || 0) + spin * dt);
    const r = world(cur.r), lift = cur.f > 0 ? hop : 0, wy = -1 + r, ny = H / 2 - natural(wy) * (H / 2);
    const lp = lift ? (natural(wy) - natural(wy + lift)) * (H / 2) : 0;
    ball.draw({ x: 0, y: wy + lift, z: 0, r, ox: ((cur.x - W / 2) * 2) / H, oy: -((cur.y - ny) * 2) / H, rx, ry: cur.ry, rz: g.rz || 0, floor: cur.f, lit: 1, mx: cur.mx, my: cur.my, t: (now - t0) / 1000, glow: 1 + (1 - cur.d) * 0.5, dim: cur.d, rev: g.rev, hole: g.hole && g.hole.R ? [0, ((ny - g.hole.y) * 2) / H + natural(wy), ((g.hole.R - 1) * 2) / H] : null, box: { x: cur.x, y: cur.y + lp, r: cur.r * 1.12 + 3 } });
    if (first) { first = false; stage.classList.add('on'); }
    if (raw > 25 && !idle) { if (++slow > 14 && ball.scale > 0.55) { ball.setScale(ball.scale * 0.82); slow = 0; } } else slow = Math.max(0, slow - 1);
  };

  const all = () => { measure(); page(); };
  all(); addEventListener('resize', all); addEventListener('load', all);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  let tick = false; addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; page(); }); } }, { passive: true });
  if (ball) {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { m.x = (e.clientX / W) * 2 - 1; m.y = 1 - (e.clientY / H) * 2; } }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { stage.classList.remove('on'); });
    requestAnimationFrame(step);
  }
  $$('[data-kick]').forEach((b) => b.addEventListener('click', () => { if (ball) { vy = 2.5 + Math.random() * 0.7; hop = Math.max(hop, 0.001); spin = 7 + Math.random() * 5; } }));

  /* photos that wait off to the side never count as near the screen, so fetch them once their section is close */
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); $$('img[loading=lazy]', e.target).forEach((i) => { i.loading = 'eager'; }); } }), { rootMargin: '120% 0px' });
  [K.track, K.goal, K.trials, K.cards].forEach((e) => near.observe(e));
  addEventListener('load', () => $$('.k-kicker img, .k-trials__six').forEach((i) => { i.loading = 'eager'; })); // the shot needs its player ready
  const parts = $$('img', kicker); let got = 0; // show the player only when body and leg have both arrived
  parts.forEach((i) => { const ok = () => { if (++got === parts.length) kicker.classList.add('is-ready'); }; if (i.complete && i.naturalWidth) ok(); else i.addEventListener('load', ok, { once: true }); });

  /* ---------- player cards ---------- */
  const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); p.append(e); return e; };
  $$('[data-radar]').forEach((svg) => { // six ratings on a hexagon, the same shape as a panel of the ball
    const v = svg.dataset.radar.split(',').map(Number), n = svg.dataset.names.split(',');
    const pt = (i, r) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; };
    [30, 60, 90].forEach((r) => el('polygon', { points: v.map((_, i) => pt(i, r)).join(' '), fill: 'none', stroke: '#444' }, svg));
    el('polygon', { points: v.map((x, i) => pt(i, 90 * clamp((x - 40) / 60))).join(' '), fill: '#ffd21f' }, svg);
    v.forEach((x, i) => { const [a, b] = pt(i, 107).split(',').map(Number); el('text', { x: a * 1.02, y: b + 4 }, svg).textContent = `${n[i]} ${x}`; });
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
