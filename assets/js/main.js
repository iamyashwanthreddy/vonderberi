/* =========================================================
   Vondeberi — shared motion layer
   GSAP + ScrollTrigger + SplitText, smoothed by Lenis.
   Motion language: long expo/sine eases, gentle offsets —
   soothing rather than snappy.
   ========================================================= */
(() => {
  const { gsap } = window;
  if (!gsap) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const html = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  const isBook = body.classList.contains('book-body');

  gsap.defaults({ ease: 'expo.out', duration: 1.3 });
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- public API for page scripts ---------- */
  const inits = [];
  let isReady = false;
  const VB = (window.VB = {
    reduce, isTouch, lenis: null,
    onReady(fn) { isReady ? fn() : inits.push(fn); },
    scrollTo(target, opts = {}) {
      if (VB.lenis) VB.lenis.scrollTo(target, { duration: 1.6, offset: 0, ...opts });
      else {
        const el = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target;
        if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
        else el && el.scrollIntoView({ behavior: 'smooth' });
      }
    },
  });

  /* ---------- smooth scroll ---------- */
  if (!reduce && window.Lenis && !isBook) {
    const lenis = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: .9,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    VB.lenis = lenis;
  }

  /* ---------- same-page anchors ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    const url = new URL(a.href, location.href);
    const samePage = url.pathname === location.pathname || (href.startsWith('#'));
    if (samePage && url.hash && url.hash.length > 1) {
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (el && !isBook) { e.preventDefault(); closeMenu(); VB.scrollTo(el); history.replaceState(null, '', url.hash); }
    } else if (href === '#top' || a.hasAttribute('data-to-top')) {
      e.preventDefault(); VB.scrollTo(0);
    }
  });

  /* ---------- page transition ---------- */
  const pt = document.querySelector('.pt');
  function leave(href) {
    if (!pt || reduce) { location.href = href; return; }
    try { sessionStorage.setItem('vb-pt', '1'); } catch (e) {}
    gsap.timeline({ onComplete: () => { location.href = href; } })
      .set(pt, { visibility: 'visible' })
      .fromTo('.pt__panel', { yPercent: 100 }, { yPercent: 0, duration: .9, ease: 'expo.inOut', stagger: .09 })
      .fromTo('.pt__logo', { opacity: 0, scale: .85, rotate: -30 }, { opacity: 1, scale: 1, rotate: 0, duration: .7, ease: 'expo.out' }, '-=.35');
  }
  function enter() {
    if (!html.classList.contains('pt-in')) return Promise.resolve();
    try { sessionStorage.removeItem('vb-pt'); } catch (e) {}
    return new Promise((res) => {
      gsap.timeline({ onComplete: () => { html.classList.remove('pt-in'); gsap.set(pt, { visibility: 'hidden' }); } })
        .set(pt, { visibility: 'visible' })
        .set('.pt__panel', { yPercent: 0 })
        .to('.pt__logo', { opacity: 0, scale: .9, duration: .4, ease: 'power2.in' })
        .to(gsap.utils.toArray('.pt__panel').reverse(), { yPercent: -100, duration: 1, ease: 'expo.inOut', stagger: .08 }, '-=.1')
        .add(res, '-=.75');
    });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.protocol.indexOf('http') !== 0 && url.protocol !== 'file:') return;
    if (url.pathname === location.pathname) return; // same page handled above
    if (!/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault();
    leave(url.href);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && pt) { gsap.set(pt, { visibility: 'hidden' }); gsap.set('.pt__panel', { yPercent: 100 }); }
  });

  /* ---------- preloader ---------- */
  function preloader() {
    const pre = document.querySelector('.pre');
    if (!pre) return Promise.resolve();
    if (html.classList.contains('no-pre') || reduce || isBook) { pre.remove(); return Promise.resolve(); }
    try { sessionStorage.setItem('vb-seen', '1'); } catch (e) {}
    VB.lenis && VB.lenis.stop();
    return new Promise((res) => {
      const counter = pre.querySelector('.pre__count');
      const n = { v: 0 };
      const tl = gsap.timeline({ onComplete: () => { pre.remove(); VB.lenis && VB.lenis.start(); } });
      gsap.set('.pre__word span', { yPercent: 115 });
      gsap.set('.pre__ripple', { attr: { rx: 6, ry: 2 }, opacity: 0 });
      tl.fromTo('.pre__berry', { y: -170, rotate: -40 }, { y: 18, rotate: 0, duration: 1.05, ease: 'power2.in' })
        .to('.pre__ripple', { attr: { rx: 72, ry: 13 }, opacity: 1, duration: 1.6, stagger: .28, ease: 'sine.out' }, '-=.05')
        .to('.pre__ripple', { opacity: 0, duration: 1, stagger: .28, ease: 'sine.in' }, '<.6')
        .to('.pre__berry', { y: 4, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, '<-.6')
        .to('.pre__word span', { yPercent: 0, duration: 1.2, stagger: .05, ease: 'expo.out' }, 1.2)
        .to(n, { v: 100, duration: 2.6, ease: 'power2.inOut', onUpdate: () => { counter.textContent = String(Math.round(n.v)).padStart(3, '0'); } }, 0)
        .to('.pre__bar', { scaleX: 1, duration: 2.6, ease: 'power2.inOut' }, 0)
        .to('.pre__inner', { y: -40, opacity: 0, duration: .9, ease: 'power3.in' }, 2.75)
        .to('.pre__meta', { opacity: 0, duration: .5 }, '<')
        .to(pre, { clipPath: 'inset(0% 0% 100% 0% round 0 0 48px 48px)', duration: 1.3, ease: 'expo.inOut' }, '-=.25')
        .add(res, '-=.95');
    });
  }

  /* ---------- header ---------- */
  const hdr = document.querySelector('[data-hdr]');
  function header() {
    if (!hdr) return;
    const page0 = body.dataset.page;
    hdr.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === page0) a.setAttribute('aria-current', 'page'); });
    if (isBook) return;
    let hidden = false;
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate(self) {
        const y = self.scroll();
        hdr.classList.toggle('is-solid', y > 40);
        const down = self.direction === 1 && y > 320;
        if (down !== hidden && !body.classList.contains('menu-open')) {
          hidden = down;
          gsap.to(hdr, { yPercent: hidden ? -120 : 0, duration: .9, ease: 'expo.out', overwrite: true });
        }
      },
    });
  }

  /* ---------- menu ---------- */
  const menu = document.querySelector('[data-menu]');
  const menuBtn = document.querySelector('[data-menu-btn]');
  let menuTl;
  function buildMenu() {
    if (!menu) return;
    menuTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.inOut' } })
      .set(menu, { visibility: 'visible' })
      .fromTo(menu, { clipPath: 'inset(0% 0% 100% 0% round 0 0 2rem 2rem)' }, { clipPath: 'inset(0% 0% 0% 0% round 0 0 0rem 0rem)', duration: 1.05 })
      .from('.menu__links a', { yPercent: 110, duration: 1.1, stagger: .05, ease: 'expo.out' }, '-=.45')
      .from('.menu__foot', { opacity: 0, y: 20, duration: .8, ease: 'expo.out' }, '-=.8');
    menuBtn && menuBtn.addEventListener('click', () => (body.classList.contains('menu-open') ? closeMenu() : openMenu()));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }
  function openMenu() {
    if (!menuTl) return;
    body.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.querySelector('[data-menu-label]').textContent = 'Close';
    gsap.to(hdr, { yPercent: 0, duration: .6 });
    VB.lenis && VB.lenis.stop();
    menuTl.timeScale(1).play();
  }
  function closeMenu() {
    if (!menuTl || !body.classList.contains('menu-open')) return;
    body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.querySelector('[data-menu-label]').textContent = 'Menu';
    VB.lenis && VB.lenis.start();
    menuTl.timeScale(1.5).reverse();
  }
  VB.closeMenu = closeMenu;

  /* ---------- reveals ---------- */
  function reveals() {
    // line-masked headings
    gsap.utils.toArray('[data-split]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 112, duration: 1.6, stagger: .11, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          });
        },
      });
    });

    // soft fade-up
    const rev = gsap.utils.toArray('[data-reveal]');
    gsap.set(rev, { y: 36, opacity: 0 });
    ScrollTrigger.batch(rev, {
      start: 'top 90%', once: true,
      onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1.5, stagger: .12, ease: 'expo.out', overwrite: true }),
    });

    // staggered children
    gsap.utils.toArray('[data-stagger]').forEach((wrap) => {
      gsap.from(wrap.children, {
        y: 46, opacity: 0, duration: 1.5, stagger: .12, ease: 'expo.out',
        scrollTrigger: { trigger: wrap, start: 'top 85%', once: true },
      });
    });

    // scroll-scrubbed word colouring
    gsap.utils.toArray('[data-scrub-words]').forEach((el) => {
      const split = SplitText.create(el, { type: 'words', wordsClass: 'w' });
      gsap.to(split.words, {
        color: (i, w) => (w.closest('.serif') ? '#7a3d78' : '#26141f'),
        stagger: .1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: 1 },
      });
    });

    // image clip reveal + parallax
    gsap.utils.toArray('[data-img-reveal]').forEach((el) => {
      const img = el.querySelector('img');
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
        .from(el, { clipPath: 'inset(18% 12% 18% 12% round 2rem)', duration: 1.8, ease: 'expo.inOut' })
        .from(img, { scale: 1.3, duration: 2.2, ease: 'expo.out' }, 0);
    });
    gsap.utils.toArray('[data-parallax]').forEach((el) => {
      const s = parseFloat(el.dataset.parallax) || .12;
      gsap.fromTo(el, { yPercent: -s * 100 }, {
        yPercent: s * 100, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // counters
    gsap.utils.toArray('[data-count]').forEach((el) => {
      const to = parseFloat(el.dataset.count);
      const o = { v: 0 };
      gsap.to(o, {
        v: to, duration: 2.2, ease: 'power3.out',
        onUpdate: () => { el.textContent = Math.round(o.v); },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    });

    // footer wordmark
    const word = document.querySelector('[data-ftr-word]');
    if (word) {
      gsap.from(word.children, {
        yPercent: 100, duration: 1.6, stagger: .05, ease: 'expo.out',
        scrollTrigger: { trigger: word, start: 'top 98%', once: true },
      });
      gsap.fromTo(word, { color: '#2c1428' }, { color: '#451f40', ease: 'none', scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }
  }

  /* ---------- marquee ---------- */
  function marquee() {
    gsap.utils.toArray('[data-marquee]').forEach((m) => {
      const track = m.querySelector('.marquee__track');
      const group = track.firstElementChild;
      track.appendChild(group.cloneNode(true));
      if (reduce) return;
      const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
      let dir = 1;
      ScrollTrigger.create({
        trigger: m, start: 'top bottom', end: 'bottom top',
        onUpdate(self) {
          const v = self.getVelocity();
          if (self.direction !== dir) { dir = self.direction; }
          gsap.to(loop, { timeScale: dir * gsap.utils.clamp(1, 4, 1 + Math.abs(v) / 900), duration: .4, overwrite: true });
          gsap.to(loop, { timeScale: dir, duration: 1.6, delay: .4, ease: 'sine.out' });
        },
      });
    });
  }

  /* ---------- accordion ---------- */
  function accordions() {
    gsap.utils.toArray('[data-acc-group]').forEach((group) => {
      const items = [...group.querySelectorAll('.acc')];
      items.forEach((item) => {
        const btn = item.querySelector('.acc__q');
        const ans = item.querySelector('.acc__a');
        btn.addEventListener('click', () => {
          const open = !item.classList.contains('is-open');
          items.forEach((o) => {
            if (o !== item && o.classList.contains('is-open')) {
              o.classList.remove('is-open');
              o.querySelector('.acc__q').setAttribute('aria-expanded', 'false');
              gsap.to(o.querySelector('.acc__a'), { height: 0, duration: .8, ease: 'expo.out' });
            }
          });
          item.classList.toggle('is-open', open);
          btn.setAttribute('aria-expanded', String(open));
          gsap.to(ans, {
            height: open ? 'auto' : 0, duration: .9, ease: 'expo.out',
            onComplete: () => ScrollTrigger.refresh(),
          });
          if (open) gsap.fromTo(ans.firstElementChild, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 1, delay: .1 });
        });
      });
    });
  }

  /* ---------- magnetic + cursor ---------- */
  function magnetic() {
    if (isTouch || reduce) return;
    gsap.utils.toArray('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: .8, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: .8, ease: 'power3.out' });
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .28);
        yTo((e.clientY - r.top - r.height / 2) * .38);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }
  function cursor() {
    const dot = document.querySelector('.cursor');
    const ring = document.querySelector('.cursor__ring');
    if (!dot || isTouch || reduce) { dot && dot.remove(); ring && ring.remove(); return; }
    gsap.set([dot, ring], { xPercent: 0, yPercent: 0, opacity: 0 });
    const dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: .7, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: .7, ease: 'power3' });
    let shown = false;
    window.addEventListener('mousemove', (e) => {
      if (!shown) { shown = true; gsap.to([dot, ring], { opacity: 1, duration: .6 }); }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    });
    document.addEventListener('mouseleave', () => { shown = false; gsap.to([dot, ring], { opacity: 0, duration: .4 }); });
    document.addEventListener('mouseover', (e) => {
      const hot = e.target.closest('a, button, label, input, select, textarea, [data-hot]');
      gsap.to(ring, { scale: hot ? 1.7 : 1, backgroundColor: hot ? 'rgba(201,162,83,.16)' : 'rgba(201,162,83,0)', duration: .6, ease: 'expo.out' });
      gsap.to(dot, { scale: hot ? .5 : 1, duration: .4 });
    });
  }

  /* ---------- forms (front-end only) ---------- */
  function forms() {
    const params = new URLSearchParams(location.search);
    const type = params.get('type');
    if (type) {
      const map = { concern: 'Report a product concern', notify: 'Patient', pharmacy: 'Pharmacy', doctor: 'Doctor' };
      const val = map[type];
      if (val) document.querySelectorAll(`input[name="enquiry"][value="${val}"]`).forEach((r) => { r.checked = true; });
    }
    document.querySelectorAll('[data-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        form.classList.add('is-sent');
        const ok = form.querySelector('.form__ok');
        ok && gsap.fromTo(ok, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2 });
        form.querySelectorAll('input, select, textarea, button[type="submit"]').forEach((f) => { f.disabled = true; });
      });
    });
  }

  /* ---------- misc ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- boot ---------- */
  header();
  buildMenu();
  magnetic();
  cursor();
  forms();
  marquee();
  accordions();

  const fontsReady = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  Promise.all([fontsReady, preloader(), enter()]).then(() => {
    isReady = true;
    // page-specific scenes first (they own the pins), then generic reveals
    inits.splice(0).forEach((fn) => { try { fn(); } catch (err) { console.error(err); } });
    reveals();
    ScrollTrigger.refresh();
    if (location.hash && !isBook) {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      el && setTimeout(() => VB.scrollTo(el, { immediate: true }), 60);
    }
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
