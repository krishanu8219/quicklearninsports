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
  /* `sc` is the real scroll position. On a touch screen the scenes follow it exactly: the finger is already smooth, and anything that trails behind it feels broken.
     A mouse wheel moves in steps, so there `sy` rounds them off, never more than a few dozen pixels behind. */
  const touch = matchMedia('(pointer: coarse)').matches;
  let sy = scrollY, sc = sy; // sc: the real scroll position, read once at the start of a frame
  const glide = (dt) => { const d = sc - sy; if (!d) return false; const e = touch ? 0 : clamp(d, -H * 0.08, H * 0.08) * Math.exp(-dt * 16); sy = Math.abs(e) < 0.3 ? sc : sc - e; return true; };
  /* One football, one orientation for the whole page. Every scene only asks for a spin, in radians a second, and the ball
     eases towards it like something with weight, so it never snaps, and never turns faster than the eye can follow. */
  const cap = (v) => 4 * Math.tanh(v / 4);
  const spinTo = { x: 0, y: 0.2, z: 0 }, w3 = { x: 0, y: 0.2, z: 0 }; let q = [0.89, 0.16, 0.42, 0.06];
  const turn = (dt) => {
    const k = 1 - Math.exp(-dt * 6); ['x', 'y', 'z'].forEach((n) => { w3[n] += (spinTo[n] - w3[n]) * k; });
    const v = Math.hypot(w3.x, w3.y, w3.z); if (v < 1e-4) return;
    const a = (v * dt) / 2, s = Math.sin(a) / v, W0 = Math.cos(a), X = w3.x * s, Y = w3.y * s, Z0 = w3.z * s, [w, x, y, z] = q;
    q = [W0 * w - X * x - Y * y - Z0 * z, W0 * x + X * w + Y * z - Z0 * y, W0 * y - X * z + Y * w + Z0 * x, W0 * z + X * y - Y * x + Z0 * w];
    const l = Math.hypot(...q); q = q.map((n) => n / l);
  };
  const pose = () => { const [w, x, y, z] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; }; // columns, as the shader reads them

  /* ---------- the ball ---------- */
  const plain = /[?&]plain\b/.test(location.search); // /?plain shows the page without the 3D ball, to compare on a slow phone
  const ball = !reduce && !save && !plain && window.QLSBall ? window.QLSBall(canvas, { strict: true, scale: Math.min(devicePixelRatio || 1, touch ? 1.2 : 1.5, Math.sqrt(2.3e6 / (innerWidth * innerHeight))) }) : null;
  if (reduce) root.classList.add('k-flat');
  if (!ball) { stage.classList.add('is-still'); root.classList.add('k-nogl'); } else root.classList.add('k-live');
  canvas.style.visibility = 'hidden';

  const lay = $('[data-lay]'), ui = $('[data-ui]'), open = $('[data-open]'), film = $('[data-film]'), filmIn = $('[data-film-in]'), shade = $('[data-shade]');
  const rail = $('[data-rail]'), railMini = $('[data-rail-mini]'), at0 = new Map();
  const lay2 = (el, t, h) => { const k = `${Math.round(t)},${Math.round(h)}`; if (at0.get(el) !== k) { at0.set(el, k); el.style.top = `${t}px`; el.style.height = `${h}px`; } }; // where a rail starts, how far it runs
  const slots = $$('[data-slot]'), sets = $$('[data-words]').map((h) => $$('span', h)), all2 = sets.flat();
  let rowAnim = null, rowRun = -1, from = [], to = [], hp = 0, hole = { R: 0, y: 0 };

  const G0 = new Map(); let kg = {}, land0 = [], cityH = 0, wasHp = -1; // where everything sits on the page, measured once, not in every frame
  const survey = () => {
    const y = scrollY; Object.values(K).forEach((e) => { const r = e.getBoundingClientRect(); G0.set(e, { t: r.top + y, h: r.height }); });
    par.forEach((p) => { const r = p.parentElement.getBoundingClientRect(); G0.set(p, { t: r.top + y, h: r.height }); });
    kg = { w: kicker.offsetWidth, h: kicker.offsetHeight, x: kicker.offsetLeft, y: kicker.offsetTop };
    const inn = K.city.firstElementChild, o = inn.getBoundingClientRect(); cityH = o.height; land0 = city.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - o.top + r.height * 0.09 }; });
  };
  const measure = () => {
    W = root.clientWidth; H = canvas.clientHeight || innerHeight; wasHp = -1; if (ball) ball.fit(canvas.clientWidth, H);
    if (ball) { // where each headline word starts (over the film) and ends (on the horizon)
      all2.forEach((w) => { w.style.transform = ''; });
      const o = lay.getBoundingClientRect(), u = ui.getBoundingClientRect();
      from = slots.map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - u.left, y: r.top - u.top, h: r.height }; });
      to = sets[0].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, h: r.height }; });
    }
    if (!reduce) { run = Math.max(0, row.scrollWidth - W); K.track.style.setProperty('--run', `${run}px`); if (window.ViewTimeline && row.animate && rowRun !== run) { // the browser itself ties the row to the scroll
      rowRun = run; if (rowAnim) rowAnim.cancel(); rowAnim = null; try { rowAnim = row.animate({ transform: ['translate3d(0,0,0)', `translate3d(${-run}px,0,0)`] }, { timeline: new ViewTimeline({ subject: K.track, inset: '0px' }), rangeStart: 'contain 0%', rangeEnd: 'contain 100%', fill: 'both' }); } catch (e) { /* the script moves it instead */ }
    } }
    survey();
    if (ball) { // the word TRIALS: from the horizon to the poster
      word.style.transform = ''; const a = word.getBoundingClientRect(), b = wordEnd.getBoundingClientRect(), la = $('.k-lay--word').getBoundingClientRect(), lb = $('.k-poster').getBoundingClientRect();
      wordTo = { x: b.left - lb.left - (a.left - la.left), y: b.top - lb.top - (a.top - la.top), k: b.width / a.width };
      layPath();
    }
  };
  const say = $$('[data-kw]', K.say), city = $$('[data-kw]', K.city), par = $$('[data-par]');
  const prog = (el) => { const g = G0.get(el); return clamp((sy - g.t) / Math.max(1, g.h - H)); };
  const top = (el) => G0.get(el).t - sc; // on screen, right now
  const enter = (el) => clamp((H + sy - G0.get(el).t) / H);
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
    hp = prog(K.hero); if (hp === wasHp) return; wasHp = hp; const g = rest(), t = span(0.04, 0.5), e = ease(t), S = Math.min(W, H);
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
    if (!rowAnim) row.style.transform = `translate3d(${-tp * run}px,0,0)`;
    par.forEach((p) => { const g = G0.get(p), t = g.t - sy; if (t + g.h > -H * 0.3 && t < H * 1.3) p.style.transform = `translate3d(0,${(t * +p.dataset.par * -1).toFixed(1)}px,0)`; });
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
  /* the strip of 21 pictures is large, so only the one that is needed is drawn, on a canvas the size of the player */
  const kc = document.createElement('canvas'), k2 = kc.getContext('2d'); let kickN = -1; const KH = 691, RH = 235; kc.width = 355; kc.height = KH + RH; let sheet = null;
  const wet = k2.createLinearGradient(0, KH, 0, KH + RH); wet.addColorStop(0, 'rgba(0,0,0,.26)'); wet.addColorStop(1, 'rgba(0,0,0,0)');
  /* the extra light and the reflection on the wet ground are painted here too: as CSS effects they froze the page for up to a second the first time they appeared */
  const kickFrame = (n) => {
    if (n === kickN || !sheet) return; kickN = n; const put = () => k2.drawImage(sheet, (n % 7) * 355, Math.floor(n / 7) * KH, 355, KH, 0, 0, 355, KH);
    k2.clearRect(0, 0, 355, KH + RH); put(); k2.globalCompositeOperation = 'lighter'; k2.globalAlpha = 0.28; put(); k2.globalCompositeOperation = 'source-over'; k2.globalAlpha = 1;
    k2.save(); k2.beginPath(); k2.rect(0, KH, 355, RH); k2.clip(); k2.setTransform(1, 0, 0, -1, 0, 2 * KH - 5); put(); k2.setTransform(1, 0, 0, 1, 0, 0); k2.globalCompositeOperation = 'destination-in'; k2.fillStyle = wet; k2.fillRect(0, KH, 355, RH); k2.restore();
  };
  let busy = false, clock = null, fade = 0, wasT = 0, kickOk = false;
  const word = $('[data-word]'), wordEnd = $('[data-word-end]'), three = $('[data-three]'); let wordTo = { x: 0, y: 0, k: 1 };
  const spot = () => { // the ball at the end of the poster: rolled out of the net, close to the viewer
    const uy = wide() ? -0.6 : -0.45, D = (1.32 - RB) / (TILT - FOV * uy); return { x: ((W * (wide() ? 0.86 : 0.85) - W / 2) * 2 / H) * FOV * D, y: -1 + RB, z: CAM - D, r: RB };
  };
  const shot = (from, now) => {
    const g0t = G0.get(K.goal), b = { top: g0t.t - sc, bottom: g0t.t + g0t.h - sc }, dy = Math.max(0, b.top), G = goalAt(); // on the way out the canvas leaves with its section by itself
    if (b.top > H * 0.55) clock = null; else if (clock === null && b.top <= H * 0.12) clock = now;
    if (sy > sOut && clock !== null) clock = Math.min(clock, now - 12000); // gone past: the goal has been scored
    const T = clock === null ? -1 : ((now - clock) / 1000) * 0.8; // a touch of slow motion
    const done = HIT + FLY + 0.25, want = T < done ? 0 : Math.max(clamp((T - 2.5) / 1.1), clamp((prog(K.goal) - 0.3) / 0.35), sy > sOut ? 1 : 0), sec = Math.min(0.05, (now - wasT) / 1000); wasT = now;
    fade += clamp(want - fade, -sec * 3, sec * (sy > sOut ? 4 : 1.1)); if (T < 0) fade = Math.max(0, fade - sec * 4);
    const F = ease(fade); 
    const { w: kw, h: kh, x: kx, y: ky } = kg, u = (p) => (p * 2) / H;
    const D = 1.32 / (TILT - FOV * (1 - u(ky + kh * 0.993))); // how far away the feet are
    const at = (x, y, r) => ({ x: (u(x) - W / H) * FOV * D, y: CY + ((1 - u(y - dy)) * FOV - TILT) * D, z: CAM - D, r: u(r) * FOV * D });
    const P0 = at(kx + kw * 0.866, ky + kh * 0.682 + dy, kh * 0.0622), up = 0.5 * g0 * HIT * HIT;
    const e = clamp((H + sy - g0t.t) / (H * 0.88)), L = at(from.x, from.y, from.r); let w, give = 0, sx = -0.6; // sx: how fast it should turn
    if (T < 0) { const k = ease(e); w = { x: mix(L.x, P0.x, k), y: mix(L.y, P0.y + up, k) + Math.sin(k * Math.PI) * 0.35, z: P0.z, r: mix(L.r, P0.r, k) }; }
    else if (T < HIT) { w = { ...P0, y: P0.y + up - 0.5 * g0 * T * T }; sx = -2.4; }
    else {
      const n0 = clamp((T - HIT) / FLY), f = 1 - Math.pow(1 - n0, 1.25), v = T - HIT - FLY;
      if (v > 0) give = v < 0.07 ? v / 0.07 : v < 0.16 ? 1 : 0.1 + 0.9 * Math.exp(-(v - 0.16) * 5) * Math.cos((v - 0.16) * 7);
      const h = v > 0.2 ? -1 + RB + bounce(HY + 1 - RB, v - 0.2) : HY, out = ease(clamp((v - 0.2) / 0.7));
      const P1 = fromGoal(G, HX, h, mix(netZ(HY), netZ(-1 + RB) + 0.32, out) + RB - give * 0.62 * (1 - out));
      w = n0 < 1 ? { x: mix(P0.x, P1.x, f), y: mix(P0.y, HY, f) + Math.sin(n0 * Math.PI) * 0.5, z: mix(P0.z, P1.z, f), r: mix(P0.r, RB, f) } : { ...P1, r: RB };
      sx = n0 < 1 ? -7 : -2.6 * (1 - out);
    }
    if (F > 0) { const S = spot(); w = { x: mix(w.x, S.x, F), y: mix(w.y, S.y, F), z: mix(w.z, S.z, F), r: RB }; sx = fade < 1 ? 3 : 0; }
    word.style.transform = F ? `translate3d(${(wordTo.x * F).toFixed(1)}px,${(wordTo.y * F).toFixed(1)}px,0) scale(${mix(1, wordTo.k, F).toFixed(4)})` : '';
    kicker.style.opacity = kickOk ? clamp(1 - fade * 1.9) : 0;
    const t3 = ease(clamp((fade - 0.38) / 0.62)); three.style.opacity = t3; three.style.transform = `translate3d(0,${((1 - t3) * 7).toFixed(2)}%,0)`;
    K.goal.classList.toggle('is-poster', fade > 0.72);
    const i = T < 0 ? 0 : Math.min(FRAMES.length - 1, Math.floor(T * FR)), n = FRAMES[i];
    kickFrame(n);
    K.goal.classList.toggle('is-goal', T > HIT + FLY);
    busy = (T >= 0 && T < HIT + FLY + 4) || fade !== want;
    return { world: w, goal: [G.x, G.w, G.z, 1], yaw: G.a, net: [HX, HY, give], oy: -(dy * 2) / H, sx, f: clamp(1 - fade * 1.45), on: true, snap: true, gone: sy > sOut };
  };

  /* ---------- the path: out of the net, between the photos and cards, over the cities, past the stories, onto the centre spot ---------- */
  const path = $('[data-path]'), mc = $('[data-mini]');
  const mini = ball && window.QLSBall(mc, { strict: true, scale: Math.min(devicePixelRatio || 1, 2) });
  let A = [], Z = [], sOut = 1e9, sLand = 1e9, lines = [], seq = [], hopAt = [], side0 = [66, 160, 420];
  const abs = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY }; };
  const layPath = () => {
    const G = abs(K.goal), figs = $$('.k-trials__g figure').map(abs), C = abs(K.cards), D = abs($('.k-deck')), T = abs(K.city), S = abs(K.stories), V = abs(K.services), E = abs(K.end), vl = abs($('.k-svc__l'));
    const xl = Math.max(W < 768 ? 13 : 9, figs[0].l / 2), xr = W - xl, r = W < 768 ? 13 : 21, end = px(spot()), top = rest();
    const gap = W < 700 ? (figs[1].b + figs[2].t) / 2 : (figs[0].b + figs[2].t) / 2, word = city[0].getBoundingClientRect();
    // the ball snakes through the city names, right along one row and left along the next; a longer hop gets more scroll
    const rows = [], cr = city.map((w) => w.getBoundingClientRect()); cr.forEach((b, i) => { const l = rows[rows.length - 1]; if (l && Math.abs(l.t - b.top) < b.height / 2) l.a.push(i); else rows.push({ t: b.top, a: [i] }); });
    seq = rows.flatMap((l, k) => (k % 2 ? l.a.reverse() : l.a)); let far = 0; hopAt = seq.map((c, i) => { if (i) { const a = cr[seq[i - 1]], b = cr[c]; far += W * 0.18 + Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top - b.top); } return far; }).map((v) => (v / far) * 0.8);
    sOut = G.b - H; sLand = E.t - H * 0.1; const y0 = sOut + end.y, yS = (vl.b + V.b) / 2;
    A = [[end.x, y0, sOut, end.r], [xr, y0, sOut + H * 0.24, r], [xr, gap, gap - H * 0.74, r], [xl, gap, gap - H * 0.34, r], [xl, C.t, C.t - H * 0.76, r], [xr, C.t, C.t - H * 0.34, r], [xr, D.b - 18, D.b - H * 0.76, r], [word.left + word.width / 2, D.b - 18, D.b - H * 0.36, r]];
    Z = [[xr, S.t - H * 0.52, S.t - H, r], [xr, V.t, V.t - H * 0.76, r], [xl, V.t, V.t - H * 0.34, r], [xl, yS, yS - H * 0.78, r], [W / 2, yS, yS - H * 0.46, r], [W / 2, E.t + top.y, sLand, top.r]];
    [A, Z].forEach((P) => { for (let i = 1; i < P.length; i++) P[i][2] = Math.max(P[i][2], P[i - 1][2] + 24); }); sLand = Z[5][2];
    path.replaceChildren(); lines = [];
    [A, Z.slice(0, 5)].forEach((P) => { // a faint line shows the way, chalk is laid behind the ball
      const Q = P === A ? P : [[P[0][0], S.t, 0], ...P.slice(1)], L = [0], bars = [];
      for (let i = 1; i < Q.length; i++) {
        const [x0, a0] = Q[i - 1], [x1, a1] = Q[i], flat = Math.abs(x1 - x0) > Math.abs(a1 - a0), ink = (a0 + a1) / 2 > V.t + 1; L.push(L[i - 1] + Math.hypot(x1 - x0, a1 - a0));
        const pair = ['i', 'b'].map((n) => { const d = document.createElement(n); d.style.cssText = `left:${(Math.min(x0, x1) - 1.25).toFixed(1)}px;top:${(Math.min(a0, a1) - 1.25).toFixed(1)}px;width:${(Math.abs(x1 - x0) + 2.5).toFixed(1)}px;height:${(Math.abs(a1 - a0) + 2.5).toFixed(1)}px;transform-origin:${x1 < x0 ? '100%' : '0'} ${a1 < a0 ? '100%' : '0'}`; if (ink) d.className = 'ink'; path.append(d); return d; });
        bars.push({ e: pair[1], flat, was: -1 });
      }
      lines.push({ L, all: L[L.length - 1], P: Q, bars });
    });
    side0 = [((W < 768 ? 18 : 28) * 2.02) / 0.86, 0, (top.r * 2) / 0.86]; side0[1] = Math.sqrt(side0[0] * side0[2]);
    if (mini) { M0.box = 0; }
  };
  const along = (P, y) => { let i = 1; while (i < P.length - 1 && y > P[i][2]) i++; const a = P[i - 1], b = P[i]; let t = clamp((y - a[2]) / (b[2] - a[2])); if (a[1] === b[1]) t = mix(t, ease(t), 0.7); /* sets off and arrives gently across the page */ return { i, t, x: mix(a[0], b[0], t), y: mix(a[1], b[1], t), r: mix(a[3], b[3], t) }; };
  const chalk = (k, len) => { const l = lines[k]; if (l && l.was !== len) { l.was = len; l.bars.forEach((b, i) => { const f = clamp((len - l.L[i]) / (l.L[i + 1] - l.L[i])); if (f !== b.was) { b.was = f; b.e.style.transform = b.flat ? `scaleX(${f.toFixed(4)})` : `scaleY(${f.toFixed(4)})`; } }); } };
  const M0 = { x: 0, y: 0, on: false, sig: '', box: 0 };
  const MINI = { x: 0, y: CY - TILT * CAM, z: 0, r: 0.81 * FOV * CAM, ox: 0, oy: 0, floor: 0, lit: 1, mx: 0, my: 0, t: 1, glow: 1 };
  const follow = (sec) => { // where the ball is between the big scenes
    if (!mini || !lines.length) return;
    const y = sy, Y = sc; let p = null; // y: how far along the path, Y: where the page really is
    if (y <= sOut) { chalk(0, 0); chalk(1, 0); }
    const gc = G0.get(K.city), cb = { top: gc.t - Y, height: gc.h }, n = city.length, prg = clamp((y - gc.t) / Math.max(1, gc.h - H)), inTop = cb.top > 0 ? cb.top : Math.min(0, cb.top + gc.h - cityH), t0 = 0.03, hd = prg - t0;
    let at = -1; while (at < n - 1 && hd + 1e-6 >= hopAt[at + 1]) at++; // the city it last touched
    const land = (i) => { const l = land0[seq[i]]; return { x: l.x, y: l.y + inTop }; };
    if (y > sOut && y < sLand) {
      const big = W < 768 ? 18 : 28, lastA = A[A.length - 1][2], cityS = Y + cb.top; // scroll at which the cities pin
      if (y < lastA) { p = along(A, y); p.y -= Y; chalk(0, lines[0].L[p.i - 1] + (lines[0].L[p.i] - lines[0].L[p.i - 1]) * p.t); }
      else if (y < cityS + t0 * (cb.height - H)) { // falls onto the first city
        const k = clamp((y - lastA) / (cityS + t0 * (cb.height - H) - lastA)), a = A[A.length - 1], q = land(0), R = mix(a[3], big, k); chalk(0, lines[0].all);
        p = { x: mix(a[0], q.x, k), y: mix(a[1] - Y, q.y - R, k * k), r: R };
      } else if (at < n - 1) { const i = Math.max(0, at), t = clamp((hd - hopAt[i]) / (hopAt[i + 1] - hopAt[i])), a = land(i), b = land(i + 1); p = { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) - big - Math.sin(t * Math.PI) * H * 0.115, r: big }; }
      else if (y < Z[0][2]) { const t = clamp((hd - hopAt[n - 1]) / (1 - t0 - hopAt[n - 1])), a = land(n - 1); p = { x: mix(a.x, Z[0][0], t), y: mix(a.y - big, Z[0][1] - Z[0][2] + y - Y, t) - Math.sin(t * Math.PI) * H * 0.14, r: mix(big, Z[0][3], t) }; }
      else {
        const q = along(Z, y); p = q; if (q.i === 5) { const k = q.t * q.t; p.y = mix(Z[4][1], Z[5][1], k); p.r = mix(Z[4][3], Z[5][3], k); }
        const l = lines[1]; let len = l.all; if (q.i < 5) { const a = l.P[q.i - 1], b = l.P[q.i]; len = l.L[q.i - 1] + Math.abs(q.x - a[0]) + Math.max(0, p.y - a[1]) * (a[0] === b[0] ? 1 : 0); } chalk(1, Math.min(l.all, len)); p.y -= Y;
      }
    } else if (y >= sLand) { chalk(0, lines[0].all); chalk(1, lines[1].all); }
    seq.forEach((c, i) => { const w = city[c]; w.classList.toggle('on', i <= at); w.classList.toggle('now', i === at && prg < 0.98); });
    if (!p) { if (M0.on) { M0.on = false; mc.style.visibility = 'hidden'; } return; }
    const pinned = y >= A[A.length - 1][2] && y < Z[0][2]; if (pinned) lay2(railMini, gc.t, gc.h - cityH); else lay2(railMini, 0, 0); p.y += pinned ? -inTop : Y; const abY = p.y + (pinned ? gc.t : 0);
    if (M0.on && sec && pinned === M0.pin) { spinTo.x = cap((abY - M0.y) / p.r / sec); spinTo.y = 0; spinTo.z = cap(-(p.x - M0.x) / p.r / sec); } M0.x = p.x; M0.y = abY; M0.pin = pinned; // it rolls the way it moves
    turn(sec);
    const side = (p.r * 2) / 0.86, sig = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.r.toFixed(1)}`;
    if (sig === M0.sig && M0.on && Math.hypot(w3.x, w3.y, w3.z) < 0.02) return; M0.sig = sig;
    const box = side0.find((v) => v >= side - 0.5) || side; // three sizes of canvas; in between it is only scaled
    if (box !== M0.box) { M0.box = box; mc.style.width = mc.style.height = `${box.toFixed(1)}px`; mini.fit(box, box); }
    mc.style.transform = `translate3d(${(p.x - side / 2).toFixed(2)}px,${(p.y - side / 2).toFixed(2)}px,0) scale(${(side / box).toFixed(4)})`;
    mini.draw({ ...MINI, m: pose() });
    if (!M0.on) { M0.on = true; mc.style.visibility = 'visible'; }
  };
  const target = (now) => {
    const narrow = W < 768, hero = { ...rest(), f: 1, d: 1 };
    const st = { x: W / 2, y: H * 0.5, r: Math.min(H * 0.38, W * 0.44), f: 0, d: 0.075 };
    const lr = narrow ? 24 : clamp(H * 0.05, 30, 48), pad = narrow ? 20 : 64, ly = H * (narrow ? 0.91 : 0.938) - 3;
    const len = W - 2 * pad - 2 * lr, line = (p) => ({ x: pad + lr + p * len, y: ly - lr, r: lr, f: 0, d: 1 });
    const M = (p, q, t) => ({ x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), r: mix(p.r, q.r, t), f: mix(p.f, q.f, t), d: mix(p.d, q.d, t) });
    const et = top(K.end);
    if (et < H * 1.3) return { ...hero, on: et > -H, snap: true, rz: 0, rev: sy >= sLand ? 1 : 0 };
    if (top(K.trials) <= 0) return { on: false }; // the small ball is on its path
    if (top(K.goal) < H) return shot(line(tp), now);
    if (hp < 1) { // black panels first, then the film plays in the white ones, then leather
      const rev = hp < 0.8 ? 0.45 * span(0.48, 0.58) : 0.45 + 0.55 * span(0.8, 0.95);
      return { ...hero, f: ease(span(0.28, 0.5)), rev, hole: rev < 1 ? hole : null, on: hp > 0.28, snap: true, rz: 0 };
    }
    const a = clamp((sy - G0.get(K.hero).t - G0.get(K.hero).h + H) / (H * 0.95)); let s = M(hero, st, ease(a)); s.f = 1 - clamp(a * 1.9);
    s = M(s, line(tp), ease(enter(K.track))); s.roll = (tp * len) / lr;
    s.on = true; return s;
  };

  const cur = { roll: 0, mx: 0, my: 0 }, m = { x: 0, y: 0 };
  let first = true, last = 0, spin = 0, hop = 0, vy = 0, live = false, idle = 0, wasSc = -1, haze = 0, avg = 16, cut = null, tune = true, was = sy, warm = 0;
  const box0 = $('#lightbox') || {}, full = ball ? ball.scale : 1;
  const step = (now) => {
    requestAnimationFrame(step);
    if (document.hidden || box0.open) { last = 0; return; }
    const raw = last ? now - last : 16, dt = Math.min(0.05, raw / 1000); last = now; sc = scrollY;
    /* Nothing is drawn while nothing moves: six seconds after the last scroll, kick or mouse move the ball comes to rest and the page goes quiet. */
    if (sc !== wasSc || sy !== sc || vy || hop || Math.abs(spin) > 0.01 || busy) idle = 0; else idle += dt; wasSc = sc; busy = false;
    if (idle > 6 && warm !== 1 && Math.hypot(w3.x, w3.y, w3.z) < 0.004) return;
    if (glide(dt)) page();
    const out = top(K.trials) <= 0, gg = G0.get(K.goal), ge = G0.get(K.end); lay2(rail, out ? ge.t : 0, out ? ge.h : gg.t + gg.h); // first screen to the goal, then the last screen
    if (warm === 1) { warm = 2; const pre = document.createElement('canvas'); pre.width = pre.height = 4; pre.getContext('2d').drawImage(kc, 0, 0, 4, 4); pre.style.cssText = 'position:fixed;left:0;top:0;width:4px;height:4px;opacity:.02;z-index:99;pointer-events:none;will-change:opacity'; document.body.append(pre); setTimeout(() => pre.remove(), 500); // a see-through picture layer, like the player's
      mini.fit(side0[0], side0[0]); M0.box = 0; mini.draw({ ...MINI, m: pose() }); ball.draw({ x: 0, y: 0, z: 0, r: 0.2, m: pose(), floor: 1, lit: 1, mx: 0, my: 0, t: 0, glow: 1, goal: [0, 2, -5, 1], yaw: 0.5, net: [0, 0, 0], rev: 1 }); } // draw every kind of scene once, unseen, before it is needed
    follow(dt); const g = target(now), v = (sy - was) / dt; was = sy;
    if (!g.on) { if (live) { live = false; canvas.style.visibility = 'hidden'; } first = true; return; }
    if (!live) { live = true; canvas.style.visibility = ''; }
    const lag = 1 - Math.exp(-dt * 3.7); cur.mx = mix(cur.mx, m.x, lag); cur.my = mix(cur.my, m.y, lag);
    const eye = { m: 0, lit: 1, mx: cur.mx, my: cur.my, t: haze += dt };
    if (g.world) { // the goal scene works in real 3D positions
      if (!g.gone) { spinTo.x = g.sx; spinTo.y = 0.1; spinTo.z = 0; turn(dt); }
      ball.draw({ ...g.world, ...eye, m: pose(), ox: 0, oy: g.oy, floor: g.f, glow: 1, dim: 1, goal: g.goal, yaw: g.yaw, net: g.net, rev: g.gone ? 0 : 1 });
      hop = vy = 0;
    } else {
      if (vy || hop) { vy -= 7.4 * dt; hop += vy * dt; if (hop <= 0) { hop = 0; vy = Math.abs(vy) > 0.7 ? Math.abs(vy) * 0.56 : 0; } }
      spin *= Math.exp(-dt * 1.1); const roll = g.roll || 0;
      if (g.rev !== 0) { spinTo.x = cap((v / H) * 0.5) + spin; spinTo.y = (idle > 6 ? 0 : 0.2) + spin * 0.6; spinTo.z = roll && cur.roll ? cap(-(roll - cur.roll) / dt) : 0; turn(dt); } cur.roll = roll;
      const r = world(g.r), f = g.f < 0.002 ? 0 : g.f, lift = f > 0 ? hop : 0, wy = -1 + r, ny = H / 2 - natural(wy) * (H / 2);
      const lp = lift ? (natural(wy) - natural(wy + lift)) * (H / 2) : 0;
      ball.draw({ x: 0, y: wy + lift, z: 0, r, ...eye, m: pose(), ox: ((g.x - W / 2) * 2) / H, oy: -((g.y - ny) * 2) / H, floor: f, glow: 1 + (1 - g.d) * 0.5, dim: g.d, rev: g.rev, hole: g.hole && g.hole.R ? [0, ((ny - g.hole.y) * 2) / H + natural(wy), ((g.hole.R - 1) * 2) / H] : null, box: { x: g.x, y: g.y + lp, r: g.r * 1.12 + 3 } });
    }
    if (first) { first = false; stage.classList.add('on'); }
    /* a slower phone gets fewer pixels, never fewer frames; if fewer pixels do not help, it gets them back */
    avg += (Math.min(raw, 80) - avg) * 0.06;
    if (cut && now - cut.t > 900) { if (avg > cut.avg * 0.93) { ball.setScale(cut.s); tune = false; } cut = null; }
    if (tune && !cut && avg > 20 && warm === 2 && ball.scale > full * 0.55) { cut = { t: now, avg, s: ball.scale }; ball.setScale(ball.scale * 0.8); }
  };

  const all = () => { idle = 0; sc = scrollY; if (!ball) sy = sc; measure(); page(); };
  all(); addEventListener('resize', () => { if (root.clientWidth !== W || (canvas.clientHeight || innerHeight) !== H) all(); }); addEventListener('load', () => { all(); setTimeout(() => { warm = 1; }, 600); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  if (ball && window.ResizeObserver) { let h = 0; new ResizeObserver(() => { const n = document.documentElement.scrollHeight; if (Math.abs(n - h) > 2) { h = n; survey(); layPath(); } }).observe(document.body); }
  const nav = performance.getEntriesByType('navigation')[0]; let touched = !location.hash || (nav && nav.type !== 'navigate');
  const jump = () => { if (touched) return; const to = document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView({ behavior: 'instant', block: 'start' }); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((n) => addEventListener(n, () => { touched = true; }, { passive: true, once: true }));
  jump(); addEventListener('load', () => { jump(); setTimeout(() => { jump(); touched = true; }, 700); });
  let tick = false; addEventListener('scroll', () => { if (!ball && !tick) { tick = true; requestAnimationFrame(() => { tick = false; sy = sc = scrollY; page(); }); } }, { passive: true });
  if (ball) {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { idle = 0; m.x = (e.clientX / W) * 2 - 1; m.y = 1 - (e.clientY / H) * 2; } }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { stage.classList.remove('on'); });
    requestAnimationFrame(step);
  }
  $$('[data-kick]').forEach((b) => b.addEventListener('click', () => { if (ball) { vy = 2.5 + Math.random() * 0.7; hop = Math.max(hop, 0.001); spin = 4 + Math.random() * 2; } }));

  /* photos that wait off to the side never count as near the screen, so fetch them once their section is close */
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); $$('img', e.target).forEach((i) => { i.loading = 'eager'; i.decode().catch(() => {}); }); } }), { rootMargin: '220% 0px' });
  [K.track, K.goal, K.trials, K.cards].forEach((e) => near.observe(e));
  addEventListener('load', () => { kickImg.loading = three.loading = 'eager'; three.decode().catch(() => {}); }); // the shot and the poster need their players ready
  const ready = () => (window.createImageBitmap ? createImageBitmap(kickImg) : kickImg.decode().then(() => kickImg)).catch(() => kickImg).then((b) => { sheet = b; kickFrame(FRAMES[0]); kicker.append(kc); kickImg.hidden = true; kickOk = true; kicker.classList.add('is-ready'); if (fade === 0) kicker.style.opacity = 1; }); if (kickImg.complete && kickImg.naturalWidth) ready(); else kickImg.addEventListener('load', ready, { once: true });
})();
