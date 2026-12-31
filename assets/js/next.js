/* Homepage: one football carries the page from the first screen to the last. */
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
    if (ball) { // the word TRIALS: from the horizon to the poster
      word.style.transform = ''; const a = word.getBoundingClientRect(), b = wordEnd.getBoundingClientRect(), la = $('.k-lay--word').getBoundingClientRect(), lb = $('.k-poster').getBoundingClientRect();
      wordTo = { x: b.left - lb.left - (a.left - la.left), y: b.top - lb.top - (a.top - la.top), k: b.width / a.width };
      layPath();
    }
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
    if (!mini) city.forEach((w, i) => w.classList.toggle('on', b > 0.02 + (i / city.length) * 0.82));
    row.style.transform = `translate3d(${-tp * run}px,0,0)`;
    par.forEach((p) => { const r = p.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) p.style.transform = `translate3d(0,${(r.top / H) * H * +p.dataset.par * -1}px,0)`; });
  };

  /* ---------- trials: the ball drops, the player volleys it, it goes in. Real time, not scroll. ---------- */
  const kicker = $('[data-kicker]'), kickImg = $('img', kicker), g0 = 11.7, FR = 24;
  const FRAMES = [18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 19, 20, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]; // the swing back is the step after the kick, played in reverse; 19 and 20 are in-betweens
  const HIT = 13 / FR, FLY = 0.62;
  const wide = () => W >= 768, goalAt = () => (wide() ? { x: 1.05, w: 3.6, z: -4.5, a: 0.5 } : { x: -0.3, w: 2.4, z: -9, a: 0.42 });
  const fromGoal = (G, x, y, z) => ({ x: G.x + x * Math.cos(G.a) - z * Math.sin(G.a), y, z: G.z + x * Math.sin(G.a) + z * Math.cos(G.a) });
  const bounce = (h, t) => { let tf = Math.sqrt((2 * h) / g0); if (t < tf) return h - 0.5 * g0 * t * t; t -= tf; let v = g0 * tf * 0.42; for (let i = 0; i < 4; i++) { const d = (2 * v) / g0; if (t < d) return v * t - 0.5 * g0 * t * t; t -= d; v *= 0.42; } return 0; };
  const px = (w) => { const d = CAM - w.z; return { x: W / 2 + (w.x / d / FOV) * (H / 2), y: H / 2 - (((w.y - CY) / d + TILT) / FOV) * (H / 2), r: (w.r / d / FOV) * (H / 2) }; };
  const HX = 1.55, HY = 1.0, RB = 0.2; // where it hits the net, in the goal's own space
  const netZ = (y) => -(2.1 + (0.95 - 2.1) * ((y + 1) / 2.9));
  let clock = null, busy = false, fade = 0, wasT = 0, kickOk = false;
  const word = $('[data-word]'), wordEnd = $('[data-word-end]'), three = $('[data-three]'); let wordTo = { x: 0, y: 0, k: 1 };
  const spot = () => { // the ball at the end of the poster: rolled out of the net, close to the viewer
    const uy = wide() ? -0.6 : -0.45, D = (1.32 - RB) / (TILT - FOV * uy); return { x: ((W * (wide() ? 0.86 : 0.85) - W / 2) * 2 / H) * FOV * D, y: -1 + RB, z: CAM - D, r: RB };
  };
  const shot = (from, now) => {
    const b = K.goal.getBoundingClientRect(), dy = b.top > 0 ? b.top : Math.min(0, b.bottom - H), G = goalAt();
    if (b.top > H * 0.55) clock = null; else if (clock === null && b.top <= H * 0.12) clock = now;
    if (scrollY > sOut && clock !== null) clock = Math.min(clock, now - 9000); // gone past: the goal has been scored
    const T = clock === null ? -1 : (now - clock) / 1000;
    const done = HIT + FLY + 0.25, want = T < done ? 0 : Math.max(clamp((T - 2.5) / 1.1), clamp((prog(K.goal) - 0.3) / 0.35), scrollY > sOut ? 1 : 0), sec = Math.min(0.05, (now - wasT) / 1000); wasT = now;
    fade += clamp(want - fade, -sec * 3, sec * (scrollY > sOut ? 4 : 1.3)); if (T < 0) fade = Math.max(0, fade - sec * 4);
    const F = ease(fade); busy = (T >= 0 && T < 3.8) || (fade > 0 && fade < 1);
    const kw = kicker.offsetWidth, kh = kicker.offsetHeight, kx = kicker.offsetLeft, ky = kicker.offsetTop, u = (p) => (p * 2) / H;
    const D = 1.32 / (TILT - FOV * (1 - u(ky + kh * 0.993))); // how far away the feet are
    const at = (x, y, r) => ({ x: (u(x) - W / H) * FOV * D, y: CY + ((1 - u(y - dy)) * FOV - TILT) * D, z: CAM - D, r: u(r) * FOV * D });
    const P0 = at(kx + kw * 0.866, ky + kh * 0.682 + dy, kh * 0.0622), up = 0.5 * g0 * HIT * HIT;
    const e = clamp((H - b.top) / (H * 0.88)), L = at(from.x, from.y, from.r); let w, give = 0, spinX = 0;
    if (T < 0) { const k = ease(e); w = { x: mix(L.x, P0.x, k), y: mix(L.y, P0.y + up, k) + Math.sin(k * Math.PI) * 0.35, z: P0.z, r: mix(L.r, P0.r, k) }; spinX = -k * 2; }
    else if (T < HIT) { w = { ...P0, y: P0.y + up - 0.5 * g0 * T * T }; spinX = -2 - T * 3; }
    else {
      const q = clamp((T - HIT) / FLY), f = 1 - Math.pow(1 - q, 1.25), v = T - HIT - FLY;
      if (v > 0) give = v < 0.07 ? v / 0.07 : v < 0.16 ? 1 : 0.1 + 0.9 * Math.exp(-(v - 0.16) * 5) * Math.cos((v - 0.16) * 7);
      const h = v > 0.2 ? -1 + RB + bounce(HY + 1 - RB, v - 0.2) : HY, out = ease(clamp((v - 0.2) / 0.7));
      const P1 = fromGoal(G, HX, h, mix(netZ(HY), netZ(-1 + RB) + 0.32, out) + RB - give * 0.62 * (1 - out));
      w = q < 1 ? { x: mix(P0.x, P1.x, f), y: mix(P0.y, HY, f) + Math.sin(q * Math.PI) * 0.5, z: mix(P0.z, P1.z, f), r: mix(P0.r, RB, f) } : { ...P1, r: RB };
      spinX = -4 - f * 14 - out * 3;
    }
    if (F > 0) { const S = spot(); w = { x: mix(w.x, S.x, F), y: mix(w.y, S.y, F), z: mix(w.z, S.z, F), r: RB }; spinX += F * 9; }
    word.style.transform = F ? `translate3d(${(wordTo.x * F).toFixed(1)}px,${(wordTo.y * F).toFixed(1)}px,0) scale(${mix(1, wordTo.k, F).toFixed(4)})` : '';
    kicker.style.opacity = kickOk ? clamp(1 - fade * 1.9) : 0;
    const t3 = ease(clamp((fade - 0.38) / 0.62)); three.style.opacity = t3; three.style.transform = `translate3d(0,${((1 - t3) * 7).toFixed(2)}%,0)`;
    K.goal.classList.toggle('is-poster', fade > 0.72);
    const i = T < 0 ? 0 : Math.min(FRAMES.length - 1, Math.floor(T * FR)), n = FRAMES[i];
    kickImg.style.transform = `translate3d(${(-(n % 7) * 100) / 7}%,${(-Math.floor(n / 7) * 100) / 3}%,0)`;
    K.goal.classList.toggle('is-goal', T > HIT + FLY);
    return { world: w, goal: [G.x, G.w, G.z, 1], yaw: G.a, net: [HX, HY, give], oy: -(dy * 2) / H, rx: spinX, rz: 0, f: clamp(1 - fade * 1.45), on: true, snap: true, gone: scrollY > sOut };
  };

  /* ---------- the path: out of the net, between the photos and cards, over the cities, past the stories, onto the centre spot ---------- */
  const svg = $('[data-path]'), mc = $('[data-mini]');
  const mini = ball && window.QLSBall(mc, { strict: true, scale: Math.min(devicePixelRatio || 1, 2) });
  let A = [], Z = [], sOut = 1e9, sLand = 1e9, lines = [];
  const abs = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY }; };
  const layPath = () => {
    const G = abs(K.goal), figs = $$('.k-trials__g figure').map(abs), C = abs(K.cards), D = abs($$('.k-deck').pop()), T = abs(K.city), S = abs(K.stories), V = abs(K.services), E = abs(K.end), vl = abs($('.k-svc__l'));
    const xl = Math.max(W < 768 ? 13 : 9, figs[0].l / 2), xr = W - xl, r = W < 768 ? 13 : 21, end = px(spot()), top = rest();
    const gap = W < 700 ? (figs[1].b + figs[2].t) / 2 : (figs[0].b + figs[2].t) / 2, word = city[0].getBoundingClientRect();
    sOut = G.b - H; sLand = E.t - H * 0.1; const y0 = sOut + end.y, yS = (vl.b + V.b) / 2;
    A = [[end.x, y0, sOut, end.r], [xr, y0, sOut + H * 0.16, r], [xr, gap, gap - H * 0.62, r], [xl, gap, gap - H * 0.38, r], [xl, C.t, C.t - H * 0.66, r], [xr, C.t, C.t - H * 0.42, r], [xr, D.b - 18, D.b - H * 0.68, r], [word.left + word.width / 2, D.b - 18, D.b - H * 0.44, r]];
    Z = [[xr, S.t - H * 0.52, S.t - H, r], [xr, V.t, V.t - H * 0.6, r], [xl, V.t, V.t - H * 0.36, r], [xl, yS, yS - H * 0.68, r], [W / 2, yS, yS - H * 0.46, r], [W / 2, E.t + top.y, sLand, top.r]];
    [A, Z].forEach((P) => { for (let i = 1; i < P.length; i++) P[i][2] = Math.max(P[i][2], P[i - 1][2] + 24); }); sLand = Z[5][2];
    svg.style.height = `${E.t}px`; svg.replaceChildren(); lines = [];
    const NS = 'http://www.w3.org/2000/svg', mk = (n, a, p) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); p.append(e); return e; };
    const df = mk('defs', {}, svg); ['a', 'b'].forEach((id, k) => { const g = mk('linearGradient', { id: `k-ink-${id}`, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: V.t, y2: V.t + 1 }, df); mk('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': k ? 0.9 : 0.2 }, g); mk('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': k ? 1 : 0.22 }, g); });
    [A, Z.slice(0, 5)].forEach((P) => { // a faint line shows the way, chalk is laid behind the ball
      const Q = P === A ? P : [[P[0][0], S.t, 0], ...P.slice(1)], pts = Q.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
      mk('polyline', { points: pts, stroke: 'url(#k-ink-a)' }, svg); const e = mk('polyline', { points: pts, stroke: 'url(#k-ink-b)' }, svg); const all = L[L.length - 1]; e.style.strokeDasharray = `${all} ${all}`; lines.push({ e, L, all, P: Q });
    });
  };
  const along = (P, y) => { let i = 1; while (i < P.length - 1 && y > P[i][2]) i++; const a = P[i - 1], b = P[i], t = clamp((y - a[2]) / (b[2] - a[2])); return { i, t, x: mix(a[0], b[0], t), y: mix(a[1], b[1], t), r: mix(a[3], b[3], t) }; };
  const chalk = (k, len) => { const l = lines[k]; if (l && l.was !== len) { l.was = len; l.e.style.strokeDashoffset = (l.all - len).toFixed(1); } };
  const M0 = { x: 0, y: 0, rx: 0.4, rz: 0, on: false, sig: '' };
  const follow = () => { // where the ball is between the big scenes
    if (!mini || !lines.length) return;
    const y = scrollY; let p = null;
    if (y <= sOut) { chalk(0, 0); chalk(1, 0); }
    const cb = K.city.getBoundingClientRect(), n = city.length, prg = clamp(-cb.top / Math.max(1, cb.height - H)), t0 = 0.03, dt = 0.078;
    const land = (i) => { const r = city[i].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.09 }; };
    if (y > sOut && y < sLand) {
      const big = W < 768 ? 18 : 28, lastA = A[A.length - 1][2], cityS = y + cb.top; // scroll at which the cities pin
      if (y < lastA) { p = along(A, y); p.y -= y; chalk(0, lines[0].L[p.i - 1] + (lines[0].L[p.i] - lines[0].L[p.i - 1]) * p.t); }
      else if (y < cityS + t0 * (cb.height - H)) { // falls onto the first city
        const k = clamp((y - lastA) / (cityS + t0 * (cb.height - H) - lastA)), a = A[A.length - 1], q = land(0), R = mix(a[3], big, k); chalk(0, lines[0].all);
        p = { x: mix(a[0], q.x, k), y: mix(a[1] - y, q.y - R, k * k), r: R };
      } else if (prg < t0 + dt * (n - 1)) { const f = (prg - t0) / dt, i = Math.floor(f), t = f - i, a = land(i), b = land(i + 1); p = { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) - big - Math.sin(t * Math.PI) * H * 0.115, r: big }; }
      else if (y < Z[0][2]) { const t = clamp((prg - t0 - dt * (n - 1)) / (1 - t0 - dt * (n - 1))), a = land(n - 1); p = { x: mix(a.x, Z[0][0], t), y: mix(a.y - big, Z[0][1] - Z[0][2], t) - Math.sin(t * Math.PI) * H * 0.14, r: mix(big, Z[0][3], t) }; }
      else {
        const q = along(Z, y); p = q; if (q.i === 5) { const k = q.t * q.t; p.y = mix(Z[4][1], Z[5][1], k); p.r = mix(Z[4][3], Z[5][3], k); }
        const l = lines[1]; let len = l.all; if (q.i < 5) { const a = l.P[q.i - 1], b = l.P[q.i]; len = l.L[q.i - 1] + Math.abs(q.x - a[0]) + Math.max(0, p.y - a[1]) * (a[0] === b[0] ? 1 : 0); } chalk(1, Math.min(l.all, len)); p.y -= y;
      }
    } else if (y >= sLand) { chalk(0, lines[0].all); chalk(1, lines[1].all); }
    const at = Math.floor((prg - t0) / dt + 1e-6); city.forEach((w, i) => { w.classList.toggle('on', i <= at); w.classList.toggle('now', i === at && prg < 0.98); });
    if (!p) { if (M0.on) { M0.on = false; mc.style.visibility = 'hidden'; } return; }
    const side = (p.r * 2) / 0.86, sig = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.r.toFixed(1)}`;
    if (sig === M0.sig && M0.on) return; M0.sig = sig;
    if (M0.on) { M0.rz -= (p.x - M0.x) / p.r; M0.rx += (p.y + y - M0.y) / p.r; } M0.x = p.x; M0.y = p.y + y;
    mc.style.width = mc.style.height = `${side.toFixed(1)}px`; mc.style.transform = `translate3d(${(p.x - side / 2).toFixed(1)}px,${(p.y - side / 2).toFixed(1)}px,0)`;
    mini.draw({ x: 0, y: CY - TILT * CAM, z: 0, r: 0.81 * FOV * CAM, ox: 0, oy: 0, rx: M0.rx, ry: 0.9, rz: M0.rz, floor: 0, lit: 1, mx: 0, my: 0, t: 1, glow: 1 });
    if (!M0.on) { M0.on = true; mc.style.visibility = 'visible'; }
  };
  const target = (now) => {
    const narrow = W < 768, hero = { ...rest(), f: 1, d: 1 };
    const st = { x: W / 2, y: H * 0.5, r: Math.min(H * 0.38, W * 0.44), f: 0, d: 0.075 };
    const lr = narrow ? 24 : clamp(H * 0.05, 30, 48), pad = narrow ? 20 : 64, ly = H * (narrow ? 0.91 : 0.938) - 3;
    const len = W - 2 * pad - 2 * lr, line = (p) => ({ x: pad + lr + p * len, y: ly - lr, r: lr, f: 0, d: 1 });
    const M = (p, q, t) => ({ x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), r: mix(p.r, q.r, t), f: mix(p.f, q.f, t), d: mix(p.d, q.d, t) });
    const et = K.end.getBoundingClientRect().top;
    if (et < H) return { ...hero, y: hero.y + et, on: et > -H, snap: true, dy: et, rz: 0, rev: scrollY >= sLand ? 1 : 0 };
    const top = (el) => el.getBoundingClientRect().top;
    if (top(K.trials) <= 0) return { on: false }; // the small ball is on its path
    if (top(K.goal) < H) return shot(line(1), now);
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
    follow(); const g = target(now);
    if (!g.on) { if (live) { live = false; canvas.style.visibility = 'hidden'; } first = true; return; }
    if (!live) { live = true; canvas.style.visibility = ''; }
    const moved = Math.abs(scrollY - was); was = scrollY;
    const idle = !(g.world && busy) && moved < 0.5 && !vy && !hop && Math.abs(spin) < 0.05;
    skip = !skip; if (idle && skip && !first) return; // half rate when nothing moves
    if (g.world) { // the goal scene works in real 3D positions
      const w = g.world; cur.ry += dt * 0.1;
      ball.draw({ ...w, ox: 0, oy: g.oy, rx: 0.35 + g.rx, ry: cur.ry, rz: g.rz, floor: g.f, lit: 1, mx: cur.mx, my: cur.my, t: (now - t0) / 1000, glow: 1, dim: 1, goal: g.goal, yaw: g.yaw, net: g.net, rev: g.gone ? 0 : 1 });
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
  if (ball && window.ResizeObserver) { let h = 0; new ResizeObserver(() => { const n = document.documentElement.scrollHeight; if (Math.abs(n - h) > 2) { h = n; layPath(); } }).observe(document.body); }
  const nav = performance.getEntriesByType('navigation')[0]; let touched = !location.hash || (nav && nav.type !== 'navigate');
  const jump = () => { if (touched) return; const to = document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView({ behavior: 'instant', block: 'start' }); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((n) => addEventListener(n, () => { touched = true; }, { passive: true, once: true }));
  jump(); addEventListener('load', () => { jump(); setTimeout(() => { jump(); touched = true; }, 700); });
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
  addEventListener('load', () => { kickImg.loading = three.loading = 'eager'; }); // the shot and the poster need their players ready
  const ready = () => kickImg.decode().catch(() => {}).then(() => { kickOk = true; kicker.classList.add('is-ready'); if (fade === 0) kicker.style.opacity = 1; }); if (kickImg.complete && kickImg.naturalWidth) ready(); else kickImg.addEventListener('load', ready, { once: true });

  /* ---------- player cards ---------- */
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
