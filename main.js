/* QUICKLEARNINSPORTS — first-draft interactions (no dependencies) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);

  /* ---------- Nav: solid background once you scroll ---------- */
  const nav = $('[data-nav]');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const burger = $('.nav__burger');
  const menu = $('#mobile-menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------- Hero video ---------- */
  const hero = $('.hero');
  const vid = $('.hero__video');
  const toggle = $('[data-hero-toggle]');
  const timecode = $('[data-timecode]');
  const progress = $('[data-progress]');
  let userPaused = false;
  let filmOpen = false;

  const fmt = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const syncButton = () => {
    const paused = vid.paused;
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
  };
  const tick = () => {
    if (vid.duration) {
      timecode.textContent = `${fmt(vid.currentTime)} / ${fmt(vid.duration)}`;
      progress.style.transform = `scaleX(${vid.currentTime / vid.duration})`;
    }
    if (!vid.paused) requestAnimationFrame(tick);
  };
  const reveal = () => vid.classList.add('is-ready');

  vid.addEventListener('playing', () => { reveal(); syncButton(); requestAnimationFrame(tick); });
  vid.addEventListener('pause', syncButton);
  vid.addEventListener('loadeddata', () => { if (vid.paused) reveal(); tick(); });

  if (reduceMotion || saveData) {
    vid.autoplay = false;
    vid.pause();
    userPaused = true;
  } else {
    vid.play().catch(() => { /* autoplay blocked — poster stays */ syncButton(); });
  }
  syncButton();

  toggle.addEventListener('click', () => {
    if (vid.paused) { userPaused = false; vid.play().catch(() => {}); }
    else { userPaused = true; vid.pause(); }
  });

  // Don't burn battery decoding video nobody can see
  new IntersectionObserver(([entry]) => {
    if (userPaused || filmOpen) return;
    if (entry.isIntersecting) vid.play().catch(() => {});
    else vid.pause();
  }, { threshold: 0.05 }).observe(hero);

  /* ---------- Rotating sport word ---------- */
  const word = $('[data-rotator]');
  const words = ['football', 'gully cricket', 'kabaddi', 'boxing', 'kho-kho', 'street hoops'];
  let wi = 0;
  if (word && !reduceMotion) {
    setInterval(() => {
      word.classList.add('is-out');
      setTimeout(() => {
        wi = (wi + 1) % words.length;
        word.textContent = words[wi];
        word.classList.remove('is-out');
        word.classList.add('is-in');
        // force reflow so the next frame animates from the "in" position
        void word.offsetWidth;
        word.classList.remove('is-in');
      }, 380);
    }, 2300);
  }

  /* ---------- Film modal ---------- */
  const dlg = $('[data-film]');
  const film = $('.film__video', dlg);
  $$('[data-film-open]').forEach((btn) => btn.addEventListener('click', () => {
    filmOpen = true;
    vid.pause();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    film.play().catch(() => {});
  }));
  $('[data-film-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // backdrop click
  dlg.addEventListener('close', () => {
    filmOpen = false;
    film.pause();
    const heroVisible = hero.getBoundingClientRect().bottom > 0;
    if (!userPaused && heroVisible) vid.play().catch(() => {});
  });

  /* ---------- Shop shutters ---------- */
  const shops = $$('[data-shop]');
  shops.forEach((shop) => {
    shop.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      shop.classList.toggle('is-open');
    });
  });
  // On touch screens there's no hover: roll the shutters up as they scroll into view,
  // like a street of shops opening in the morning.
  if (!canHover) {
    const shopIO = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        setTimeout(() => e.target.classList.add('is-open'), 350 + i * 180);
        shopIO.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    shops.forEach((s) => shopIO.observe(s));
  }

  /* ---------- Scroll reveals ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach((el) => io.observe(el));

  /* ---------- Join form (draft: no backend yet) ---------- */
  const form = $('[data-join]');
  const msg = $('[data-join-msg]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.elements.email;
    if (!input.value.trim() || !input.checkValidity()) {
      msg.textContent = 'That email looks off — try again?';
      msg.classList.add('is-error');
      input.focus();
      return;
    }
    msg.classList.remove('is-error');
    msg.textContent = "You're on the list. See you on the street.";
    form.reset();
  });

  /* ---------- Footer year ---------- */
  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
