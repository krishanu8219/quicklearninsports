/* QuickLearnInSports. No dependencies. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const still = reduce || saveData;
  const ev = (name, data = {}) => { if (window.gtag) window.gtag('event', name, data); };

  /* ---------- header, ruler ---------- */
  const hdr = $('[data-hdr]'), ruler = $('[data-ruler]');
  const always = hdr.classList.contains('is-solid');
  const culture = $('[data-culture]'), mask = $('[data-culture-mask]'), lift = $('[data-culture-lift]'), words = $$('[data-w]');
  let ticking = false;
  const frame = () => {
    ticking = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    ruler.style.setProperty('--p', `${max > 0 ? (y / max) * 100 : 0}%`);
    if (!always) hdr.classList.toggle('is-solid', y > 40);
    if (culture && !reduce) {
      const r = culture.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      words.forEach((w, i) => w.classList.toggle('on', p > 0.04 + i * 0.13));
      const k = Math.min(1, Math.max(0, (p - 0.66) / 0.3));
      mask.style.transform = k ? `scale(${1 + k * k * 2.2})` : '';
      mask.style.opacity = String(1 - k * k);
      lift.style.opacity = String(0.3 * (1 - k));
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* ---------- mobile menu ---------- */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width: 1280px)').addEventListener('change', () => setMenu(false));

  /* ---------- black and white / colour ---------- */
  const root = document.documentElement, toneBtn = $('[data-tone-btn]'), toneLab = $('[data-tone-label]');
  const inColour = () => root.dataset.tone === 'colour';
  const toneUi = () => {
    toneLab.textContent = inColour() ? 'B&W' : 'Colour';
    toneBtn.setAttribute('aria-label', inColour() ? 'Show the site in black and white' : 'Show the site in colour');
  };
  toneUi();
  let onTone = () => {};
  toneBtn.addEventListener('click', () => {
    if (inColour()) delete root.dataset.tone; else root.dataset.tone = 'colour';
    try { localStorage.setItem('qls-look', inColour() ? 'colour' : 'bw'); } catch (e) { /* private mode */ }
    toneUi(); onTone();
    ev('tone_change', { tone: inColour() ? 'colour' : 'bw' });
  });
  addEventListener('storage', (e) => { // keep other open tabs in step
    if (e.key !== 'qls-look') return;
    if (e.newValue === 'bw') delete root.dataset.tone; else root.dataset.tone = 'colour';
    toneUi(); onTone();
  });

  /* ---------- hero + culture video: a colour cut, and a black-and-white cut that loads only on request ---------- */
  const hero = $('[data-hero]'), hv = $('[data-hero-video]'), cv = $('[data-culture-video]');
  const pauseBtn = $('[data-pause]'), tc = $('[data-tc]');
  let userPaused = still, boxOpen = false;
  const go = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  if (hv) {
    const tall = matchMedia('(max-width: 767px) and (orientation: portrait)').matches;
    const stages = [hv, cv].filter(Boolean).map((bw) => ({ bw, c: null, seen: false, poster: tall ? bw.dataset.posterM : bw.dataset.poster }));
    const posters = () => stages.forEach((s) => {
      s.bw.poster = inColour() ? (tall ? s.bw.dataset.colourPosterM : s.bw.dataset.colourPoster) : s.poster;
    });
    posters();
    const tick = (v) => {
      const two = (n) => String(n).padStart(2, '0');
      const t = v.currentTime || 0;
      tc.textContent = `${two(Math.floor(t / 60))}:${two(Math.floor(t % 60))}:${two(Math.floor((t % 1) * 24))}`;
      if (!v.paused) requestAnimationFrame(() => tick(v));
    };
    hv.addEventListener('play', () => tick(hv));
    const addColour = (s) => {
      const v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
      v.className = `${s.bw.className} vc`.trim();
      v.src = tall ? s.bw.dataset.colourM : s.bw.dataset.colour;
      const show = () => { if (inColour()) { v.classList.add('on'); s.bw.pause(); } };
      v.addEventListener('loadedmetadata', () => { if (s.bw.currentTime) v.currentTime = s.bw.currentTime; }, { once: true });
      v.addEventListener('playing', show);
      ['loadeddata', 'seeked'].forEach((n) => v.addEventListener(n, () => { if (userPaused) show(); }));
      if (s.bw === hv) v.addEventListener('play', () => tick(v));
      s.bw.after(v);
      s.c = v;
    };
    const apply = () => stages.forEach((s) => {
      const on = s.seen && !s.off && !userPaused && !boxOpen && !document.hidden;
      if (inColour()) {
        if (on && !s.c) addColour(s);
        if (s.c) { if (on && s.c.paused) go(s.c); else if (!on) s.c.pause(); }
        if (!on) s.bw.pause();
      } else {
        if (on && s.bw.paused) go(s.bw); else if (!on) s.bw.pause();
        if (s.c && (!on || !s.c.classList.contains('on'))) s.c.pause();
      }
    });
    onTone = () => {
      posters();
      stages.forEach((s) => {
        if (inColour()) {
          if (!s.c && userPaused && s.bw.readyState) addColour(s); // paused mid-film: show the same frame in colour
          else if (s.c && s.bw.readyState) s.c.currentTime = s.bw.currentTime;
        } else if (s.c) {
          const back = () => { if (!inColour()) { s.c.classList.remove('on'); s.c.pause(); } };
          if (s.c.readyState) s.bw.currentTime = s.c.currentTime;
          if (s.seen && !userPaused) s.bw.addEventListener('playing', back, { once: true }); else back();
        }
      });
      apply();
    };
    window.__qlsVideo = apply;
    window.__qlsFilm = (show) => { if (!stages[0].off === show) return; stages[0].off = !show; apply(); };
    const io = new IntersectionObserver((es) => { es.forEach((e) => { stages.find((s) => s.bw === e.target).seen = e.isIntersecting; }); apply(); }, { rootMargin: '0px 0px 10% 0px' });
    stages.forEach((s) => io.observe(s.bw));
    document.addEventListener('visibilitychange', apply);
    const label = () => {
      pauseBtn.textContent = userPaused ? 'Play' : 'Pause';
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play background video' : 'Pause background video');
      hero.classList.toggle('is-paused', userPaused);
    };
    label();
    pauseBtn.addEventListener('click', () => { userPaused = !userPaused; label(); apply(); });
  }

  /* ---------- reveal on scroll, colour reveal on touch ---------- */
  const rs = $$('[data-r]');
  if (reduce || !('IntersectionObserver' in window)) rs.forEach((el) => el.classList.add('in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rs.forEach((el) => io.observe(el));
  }
  if (matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' });
    $$('[data-tile]').forEach((el) => io.observe(el));
  }

  /* ---------- music ---------- */
  const mb = $('[data-music]');
  const music = (() => {
    if (!mb) return { duck() {} };
    const SRC = mb.dataset.music, VOL = 0.85;
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null, gain = null, src = null, bufP = null, el = null;
    let wanted = false, ducked = false, offset = 0, startedAt = 0, soft = false, chosen = false;
    const quiet = () => ducked || document.hidden;
    const ui = (on) => { mb.setAttribute('aria-pressed', String(on)); };
    const load = () => bufP || (bufP = fetch(SRC)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))));
    const make = () => { if (!ctx) { ctx = new AC(); gain = ctx.createGain(); gain.connect(ctx.destination); } };
    const play = async () => {
      if (AC) {
        try {
          make();
          // iPhone: someone who pressed Music hears it even with the silent switch on; music that started by itself respects the switch
          if (chosen) try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older iOS */ }
          if (ctx.state !== 'running') await ctx.resume();
          const buf = await load();
          if (!wanted || quiet() || src) return;
          src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain);
          const t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(VOL, t + (soft ? 2.5 : 0.8)); soft = false;
          src.start(t, offset % buf.duration);
          startedAt = t - offset;
          return;
        } catch (e) { bufP = null; /* fall back to a plain audio element */ }
      }
      el = el || Object.assign(new Audio(SRC), { loop: true, volume: VOL });
      await el.play();
    };
    const stop = () => {
      if (src) {
        const t = ctx.currentTime, s = src;
        src = null;
        offset = (t - startedAt) % s.buffer.duration;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.35);
        s.stop(t + 0.4);
      }
      if (el) el.pause();
    };
    const sync = async () => {
      if (wanted && !quiet()) { ui(true); try { await play(); } catch (e) { wanted = false; ui(false); } }
      else { stop(); ui(wanted); }
    };
    /* On by default. Browsers only allow sound after a visitor's first tap, click or key, so it starts then, or at once where that is allowed. */
    const EV = ['pointerup', 'click', 'keydown'], off = () => EV.forEach((n) => removeEventListener(n, auto, true));
    let trying = false;
    const auto = async (e) => {
      if (e && e.target.closest && e.target.closest('[data-music]')) return; // the button decides for itself
      if (wanted || chosen || trying) return;
      trying = true; make();
      if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => { setTimeout(r, 400); })]);
      trying = false;
      if (ctx.state !== 'running' || wanted || chosen) return;
      off(); wanted = soft = true; sync();
    };
    let saved = null; try { saved = localStorage.getItem('qls-music'); } catch (e) { /* private mode */ }
    const save = () => { try { localStorage.setItem('qls-music', wanted ? 'on' : 'off'); } catch (e) { /* private mode */ } };
    const saver = !!(navigator.connection && navigator.connection.saveData);
    /* First visit: "You won the toss" asks for music or no music. The answer is a click, so the browser lets the music start with it. /?kickoff shows the question again. */
    const toss = $('[data-toss]'), again = /[?&]kickoff\b/.test(location.search);
    if (AC && toss && toss.showModal && (again || (saved === null && !saver && !location.hash))) {
      const pick = (on) => {
        if (chosen) return;
        chosen = true; wanted = soft = on; sync(); save(); ev('sound_choice', { choice: on ? 'music' : 'no_music' });
        toss.classList.add('is-out'); root.classList.remove('is-toss'); setTimeout(() => toss.close(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
      };
      $$('[data-side]', toss).forEach((b) => b.addEventListener('click', () => pick(b.dataset.side === 'on')));
      toss.addEventListener('cancel', (e) => { e.preventDefault(); pick(false); }); // Esc: carry on without music
      root.classList.add('is-toss'); toss.showModal();
      addEventListener('load', () => { make(); load().catch(() => { bufP = null; }); }); // ready before they choose
    } else if (AC && saved !== 'off' && !saver) {
      EV.forEach((n) => addEventListener(n, auto, true));
      addEventListener('load', () => { auto(); load().catch(() => { bufP = null; }); });
    }
    mb.addEventListener('click', () => {
      chosen = true; off(); wanted = !wanted; sync(); save();
    });
    document.addEventListener('visibilitychange', () => { if (wanted) sync(); }); // silent in a tab nobody is looking at
    return { duck(on) { ducked = on; if (wanted) sync(); } };
  })();

  /* ---------- YouTube: nothing loads from Google until someone presses play ---------- */
  const embed = (id, start) => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1&cc_load_policy=1${start ? `&start=${+start}` : ''}`;
    f.title = 'Video player';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    return f;
  };
  const lb = $('#lightbox'), lbf = $('[data-lb-frame]'), lbl = $('[data-lb-link]');
  const openBox = (id, start, vert) => {
    if (!lb.showModal) return false;
    lbf.classList.toggle('is-vert', !!vert);
    lbf.replaceChildren(embed(id, start));
    lbl.href = vert ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
    boxOpen = true; music.duck(true); if (window.__qlsVideo) window.__qlsVideo();
    lb.showModal();
    document.body.style.overflow = 'hidden';
    return true;
  };
  lb.addEventListener('close', () => {
    lbf.replaceChildren();
    document.body.style.overflow = '';
    boxOpen = false; music.duck(false); if (window.__qlsVideo) window.__qlsVideo();
  });
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target === lbf || e.target.closest('[data-lb-close]')) lb.close(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ev]');
    if (a) ev(a.dataset.ev, { link_url: a.href || a.dataset.copy || '' });
    const y = e.target.closest('[data-yt]');
    if (y && !(e.metaKey || e.ctrlKey || e.shiftKey)) { if (openBox(y.dataset.yt, y.dataset.start, 'vert' in y.dataset)) e.preventDefault(); return; }
    const m = e.target.closest('[data-moment]');
    if (m && !(e.metaKey || e.ctrlKey || e.shiftKey)) { const q = new URL(m.href).searchParams; if (openBox(q.get('v'), parseInt(q.get('t'), 10) || 0)) e.preventDefault(); return; }
    const i = e.target.closest('[data-yt-inline]');
    if (i && !i.classList.contains('is-on') && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
      e.preventDefault();
      const box = document.createElement('div');
      box.className = 'yt yt--in is-on';
      box.append(embed(i.dataset.ytInline));
      i.replaceWith(box);
      $('iframe', box).focus();
    }
  });

  /* ---------- filters: /stories/?sport=rugby, /gallery/?sport=boxing ---------- */
  const filt = $('[data-filter]');
  if (filt) {
    const items = $$('[data-items] > *'), empty = $('[data-empty]'), btns = $$('[data-f]', filt), more = $('[data-more]'), step = more ? Number($('[data-items]').dataset.page) || 12 : Infinity;
    let cap = step;
    const set = (v, push) => {
      if (!btns.some((b) => b.dataset.f === v)) v = 'all';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === v)));
      let n = 0;
      if (push) cap = step;
      items.forEach((it) => { const on = v === 'all' || it.dataset.sport === v; if (on) n++; it.hidden = !on || n > cap; });
      if (more) { more.hidden = n <= cap; more.onclick = () => { const next = items.filter((it) => it.hidden && (v === 'all' || it.dataset.sport === v))[0]; cap += step; set(v, false); if (next) next.focus({ preventScroll: true }); }; }
      if (empty) empty.hidden = n > 0;
      if (push) history.replaceState(null, '', v === 'all' ? location.pathname : `?sport=${v}`);
    };
    btns.forEach((b) => b.addEventListener('click', () => set(b.dataset.f, true)));
    set(new URLSearchParams(location.search).get('sport') || 'all', false);
  }

  /* ---------- share ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const was = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch (e) { prompt('Copy this link', b.dataset.copy); }
    setTimeout(() => { b.textContent = was; }, 1800);
  }));

  /* ---------- story read: counted at 75% of the text ---------- */
  const prose = $('.prose');
  if (prose && 'IntersectionObserver' in window) {
    const kids = [...prose.children], mark = kids[Math.floor(kids.length * 0.75)];
    if (mark) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ev('story_read', { story: $('[data-story]').dataset.story }); io.disconnect(); } });
      io.observe(mark);
    }
  }

  /* ---------- forms ---------- */
  const t0 = Date.now();
  $$('[data-form]').forEach((form) => {
    const msg = $('[data-msg]', form), sel = $('[data-service]', form);
    const want = new URLSearchParams(location.search).get('service');
    if (sel && want) { const o = [...sel.options].find((x) => x.dataset.slug === want); if (o) sel.value = o.value; }
    const bad = (el) => el.closest('.f') && el.closest('.f').classList.toggle('bad', !el.checkValidity());
    form.addEventListener('input', (e) => { if (e.target.closest('.bad')) bad(e.target); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const els = [...form.elements].filter((x) => x.willValidate);
      els.forEach(bad);
      const first = els.find((x) => !x.checkValidity());
      if (first) { msg.textContent = first.type === 'email' && first.value ? 'Check the email address.' : 'Fill in the marked fields.'; first.focus(); return; }
      const data = new FormData(form);
      if (data.get('website') || Date.now() - t0 < 2500) { msg.textContent = 'Thanks.'; return; } // spam trap
      data.delete('website');
      const kind = form.dataset.form, btn = $('button[type=submit]', form);
      if (form.dataset.endpoint) {
        btn.disabled = true; msg.textContent = 'Sending…';
        try {
          const sheet = form.dataset.endpoint.includes('script.google.com'); // a Google script gives no readable answer
          const r = await fetch(form.dataset.endpoint, { method: 'POST', mode: sheet ? 'no-cors' : 'cors', body: data });
          if (!sheet && !r.ok) throw new Error(r.status);
          form.reset(); msg.textContent = 'Sent. We will write back.';
          ev(kind === 'support' ? 'support_submit' : 'contact_submit', { service: data.get('service') || data.get('help') || '' });
          btn.disabled = false;
          return;
        } catch (err) { btn.disabled = false; }
      }
      // No inbox connected (form_endpoint in _config.yml is empty), or it did not answer: open an email with everything filled in.
      const text = ['name', 'email', 'phone', 'service', 'help', 'message'].filter((k) => data.get(k)).map((k) => `${k[0].toUpperCase()}${k.slice(1)}: ${data.get(k)}`).join('\n');
      let copied = false;
      try { await navigator.clipboard.writeText(text); copied = true; } catch (err) { /* clipboard blocked */ }
      const about = data.get('service') || (kind === 'support' ? 'Support an athlete' : 'Message');
      const mail = Object.assign(document.createElement('a'), { textContent: form.dataset.mail,
        href: `mailto:${form.dataset.mail}?subject=${encodeURIComponent(`${about}: ${data.get('name')}`)}&body=${encodeURIComponent(text.replace(/\r?\n/g, '\r\n'))}` });
      const dm = Object.assign(document.createElement('a'), { href: form.dataset.dm, target: '_blank', rel: 'noopener', textContent: 'Instagram DM' });
      msg.replaceChildren('Your email is ready. Press send in your mail app. ', copied ? 'No mail app? We copied your message. Paste it to ' : 'No mail app? Write to ', mail, ' or in our ', dm, '.');
      mail.click();
    });
  });
})();
