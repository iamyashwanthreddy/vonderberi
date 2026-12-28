/* =========================================================
   Vondeberi: shared motion layer
   Lenis smooth scroll + GSAP (ScrollTrigger, SplitText, DrawSVG,
   ScrambleText). Several effects are plain-JS versions of React Bits
   patterns (reactbits.dev); each is named where it is defined.
   ========================================================= */
(() => {
  const html = document.documentElement;
  const body = document.body;
  const { gsap } = window;
  if (!gsap || !window.ScrollTrigger) { html.classList.remove('js', 'pt-in'); return; }

  const plugins = ['ScrollTrigger', 'SplitText', 'DrawSVGPlugin', 'ScrambleTextPlugin'].map((n) => window[n]).filter(Boolean);
  gsap.registerPlugin(...plugins);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce) html.classList.remove('js', 'pt-in');

  /* ---------- API for page scripts ---------- */
  const inits = [];
  const VB = (window.VB = {
    $, $$, reduce, fine, lenis: null, ready: false,
    compact: matchMedia('(max-width: 900px)'),
    onReady(fn) { VB.ready ? fn() : inits.push(fn); },
    svg(tag, attrs, parent) {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      parent && parent.appendChild(n);
      return n;
    },
    // the brand ring: 36 ticks for 36 mg
    ticks(parent, cx, cy, r, len = 10, width = 1.4) {
      return Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2 - Math.PI / 2;
        const l = i % 9 ? len : len * 1.8;
        return VB.svg('line', { x1: cx + Math.cos(a) * r, y1: cy + Math.sin(a) * r, x2: cx + Math.cos(a) * (r + l), y2: cy + Math.sin(a) * (r + l), stroke: 'currentColor', 'stroke-width': width }, parent);
      });
    },
    // run fn every frame, only while el is on screen
    whileVisible(el, fn) {
      let on = false;
      const tick = (t, dt) => fn(t, Math.min(dt, 50) / 16.67);
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting === on) return;
        on = e.isIntersecting;
        on ? gsap.ticker.add(tick) : gsap.ticker.remove(tick);
      }, { rootMargin: '80px' }).observe(el);
    },
    // canvas that follows its CSS size and the screen density
    canvas(cv, onSize) {
      const ctx = cv.getContext('2d');
      const s = { ctx, w: 0, h: 0 };
      const fit = () => {
        const r = cv.getBoundingClientRect();
        if (!r.width || (r.width === s.w && r.height === s.h)) return;
        const d = Math.min(devicePixelRatio || 1, 2);
        s.w = r.width; s.h = r.height;
        cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
        ctx.setTransform(d, 0, 0, d, 0, 0);
        onSize && onSize(s);
      };
      new ResizeObserver(fit).observe(cv);
      fit();
      return s;
    },
    scrollTo(t, o = {}) {
      if (VB.lenis) VB.lenis.scrollTo(t, { duration: 1.5, ...o });
      else window.scrollTo({ top: typeof t === 'number' ? t : t.getBoundingClientRect().top + scrollY });
    },
  });

  /* ---------- Lenis ---------- */
  if (!reduce && window.Lenis) {
    const lenis = (VB.lenis = new Lenis({ lerp: .095, wheelMultiplier: .95, anchors: false }));
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- links: same-page scroll, page curtain ---------- */
  const pt = $('.pt');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || a.target === '_blank' || a.hasAttribute('download')) return;
    if (a.hasAttribute('data-to-top')) { e.preventDefault(); VB.scrollTo(0); return; }
    if (a.getAttribute('href') === '#') { e.preventDefault(); return; }
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) {
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      setMenu(false);
      VB.scrollTo(el);
      history.replaceState(null, '', url.hash);
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      return;
    }
    if (reduce || !pt || !/(\.html|\/)$/.test(url.pathname) || url.pathname === location.pathname) return;
    e.preventDefault();
    try { sessionStorage.setItem('vb-pt', '1'); } catch (err) {}
    gsap.timeline({ onComplete: () => { location.href = url.href; } })
      .set(pt, { visibility: 'visible' })
      .fromTo(pt, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .75, ease: 'expo.inOut' })
      .fromTo('.pt .mark', { opacity: 0, rotate: -60, scale: .8 }, { opacity: 1, rotate: 0, scale: 1, duration: .5 }, '-=.3');
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted && pt) gsap.set(pt, { visibility: 'hidden' }); });
  function enter() {
    if (!html.classList.contains('pt-in')) return Promise.resolve();
    try { sessionStorage.removeItem('vb-pt'); } catch (e) {}
    return new Promise((res) => {
      gsap.timeline({ onComplete() { html.classList.remove('pt-in'); gsap.set(pt, { visibility: 'hidden' }); } })
        .set(pt, { clipPath: 'inset(0% 0% 0% 0%)' })
        .to('.pt .mark', { opacity: 0, rotate: 60, duration: .35, ease: 'power2.in' })
        .to(pt, { clipPath: 'inset(0% 0% 100% 0%)', duration: .85, ease: 'expo.inOut' }, '-=.1')
        .add(res, '-=.55');
    });
  }

  /* ---------- loader: the ring fills to 36 (first page of a visit) ---------- */
  function loader() {
    const pre = $('.pre');
    if (!pre || reduce || html.classList.contains('no-pre') || html.classList.contains('pt-in')) { pre && pre.remove(); return Promise.resolve(); }
    try { sessionStorage.setItem('vb-seen', '1'); } catch (e) {}
    VB.lenis && VB.lenis.stop();
    const t = VB.ticks($('[data-pre-ring]'), 100, 100, 84, 9);
    const count = $('.pre__count');
    const n = { v: 0 };
    return new Promise((res) => {
      gsap.timeline({ onComplete() { pre.remove(); VB.lenis && VB.lenis.start(); } })
        .fromTo(t, { opacity: .18 }, { opacity: 1, duration: .1, stagger: 1.15 / 36, ease: 'none' })
        .to(n, { v: 36, duration: 1.2, ease: 'none', onUpdate() { count.textContent = Math.round(n.v); } }, 0)
        .to([count, '.pre__ring'], { opacity: 0, scale: 1.12, duration: .45, ease: 'power2.in' }, '+=.12')
        .to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: .9, ease: 'expo.inOut' }, '-=.2')
        .add(res, '-=.55');
    });
  }

  /* ---------- header ---------- */
  const hdr = $('[data-hdr]');
  if (hdr) {
    const here = body.dataset.page;
    $$('[data-nav]', hdr).forEach((a) => a.dataset.nav === here && a.setAttribute('aria-current', 'page'));
    const darks = $$('[data-dark]');
    let last = 0;
    const paint = () => {
      const y = Math.max(0, scrollY);
      hdr.classList.toggle('is-stuck', y > 40);
      hdr.classList.toggle('is-dark', body.classList.contains('menu-open') || darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }));
      if (Math.abs(y - last) > 6) { hdr.classList.toggle('is-up', y > last && y > 400 && !body.classList.contains('menu-open')); last = y; }
    };
    window.addEventListener('scroll', paint, { passive: true });
    paint();
    VB.paintHeader = paint;
  }

  /* ---------- menu ---------- */
  const menu = $('[data-menu]');
  const menuBtn = $('[data-menu-btn]');
  function setMenu(open) {
    if (!menuBtn || body.classList.contains('menu-open') === open) return;
    body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    $('[data-menu-label]').textContent = open ? 'Close' : 'Menu';
    $$('main, .ftr').forEach((n) => { n.inert = open; });
    VB.lenis && VB.lenis[open ? 'stop' : 'start']();
    VB.paintHeader && VB.paintHeader();
    if (open && !reduce) gsap.fromTo($$('nav a, .menu__foot', menu), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .05, delay: .25 });
  }
  menuBtn && menuBtn.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && body.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 1081px)').addEventListener('change', (e) => e.matches && setMenu(false));

  /* ---------- accordion ---------- */
  $$('.acc').forEach((acc, i) => {
    const q = $('.acc__q', acc), a = $('.acc__a', acc);
    a.id = a.id || 'acc-' + i;
    q.setAttribute('aria-controls', a.id);
    q.addEventListener('click', () => {
      const open = !acc.classList.contains('is-open');
      $$('.acc.is-open', acc.parentElement).forEach((o) => { o.classList.remove('is-open'); $('.acc__q', o).setAttribute('aria-expanded', 'false'); });
      acc.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
      setTimeout(() => ScrollTrigger.refresh(), 650);
    });
  });

  /* ---------- forms (front end only) ---------- */
  const type = { concern: 'Report a product concern', notify: 'Patient', pharmacy: 'Pharmacy', doctor: 'Doctor' }[new URLSearchParams(location.search).get('type')];
  if (type) $$('input[name="enquiry"]').forEach((r) => { r.checked = r.value === type; });
  $$('[data-form]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    form.classList.add('is-sent');
    $$('input, textarea, button[type="submit"]', form).forEach((f) => { f.disabled = true; });
    const ok = $('.form__ok', form);
    if (ok) { ok.setAttribute('role', 'status'); ok.setAttribute('tabindex', '-1'); ok.focus(); }
  }));
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Magnet (React Bits) ---------- */
  function magnet() {
    $$('[data-magnet]').forEach((el) => {
      const x = gsap.quickTo(el, 'x', { duration: .7, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: .7, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * .22); y((e.clientY - r.top - r.height / 2) * .3);
      });
      el.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  }

  /* ---------- SpotlightCard (React Bits) ---------- */
  function spotlight() {
    $$('[data-spot]').forEach((el) => el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left + 'px');
      el.style.setProperty('--my', e.clientY - r.top + 'px');
    }));
  }

  /* ---------- cursor follower: ring by default, label on [data-cursor] ---------- */
  function cursor() {
    const c = $('.cur');
    if (!c) return;
    const label = $('span', c);
    c.classList.add('is-on');
    const x = gsap.quickTo(c, 'x', { duration: .45, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: .45, ease: 'power3' });
    let seen = false;
    window.addEventListener('pointermove', (e) => {
      if (!seen) { seen = true; gsap.set(c, { x: e.clientX, y: e.clientY }); gsap.to(c, { opacity: 1, duration: .4 }); }
      x(e.clientX); y(e.clientY);
    });
    html.addEventListener('pointerleave', () => { seen = false; gsap.to(c, { opacity: 0, duration: .3 }); });
    document.addEventListener('pointerover', (e) => {
      const hot = e.target.closest('a, button, label, input, textarea, [data-hot]');
      const zone = e.target.closest('[data-cursor]');
      const text = zone && (!hot || hot === zone) ? zone.dataset.cursor : '';
      if (text) label.textContent = text;
      c.classList.toggle('has-label', !!text);
      c.classList.toggle('is-hot', !!hot && !text);
      c.classList.toggle('is-hidden', !hot && !!(zone && !zone.dataset.cursor));
    });
  }

  /* ---------- VariableProximity (React Bits): footer wordmark ---------- */
  function proximity() {
    $$('[data-proximity]').forEach((el) => {
      const ls = [...el.children].map((n) => ({ n, w: 400, to: 400 }));
      el.addEventListener('pointermove', (e) => ls.forEach((l) => {
        const r = l.n.getBoundingClientRect();
        l.to = 300 + 500 * Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / (innerWidth * .2));
      }));
      el.addEventListener('pointerleave', () => ls.forEach((l) => { l.to = 400; }));
      VB.whileVisible(el, (t, k) => ls.forEach((l) => {
        if (Math.abs(l.to - l.w) < 1) return;
        l.w += (l.to - l.w) * .1 * k;
        l.n.style.fontWeight = Math.round(l.w);
      }));
    });
  }

  /* ---------- ScrollVelocity (React Bits): the moving line ---------- */
  function velocity() {
    $$('[data-run]').forEach((run) => {
      const track = run.firstElementChild, group = track.firstElementChild;
      for (let i = 0; i < 2; i++) track.appendChild(group.cloneNode(true));
      if (reduce) return;
      let x = 0, v = 0, w = group.offsetWidth;
      new ResizeObserver(() => { w = group.offsetWidth; }).observe(group);
      VB.whileVisible(run, (t, k) => {
        v += ((VB.lenis ? VB.lenis.velocity : 0) - v) * .08 * k;
        x -= (.7 + v * .16) * k;
        x = gsap.utils.wrap(-w, 0, x);
        track.style.transform = `translate3d(${x}px,0,0)`;
      });
    });
  }

  /* ---------- SplitText, FadeContent, ScrollReveal, CountUp (React Bits) ---------- */
  function reveals() {
    $$('[data-split]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, aria: 'none',
        onSplit(self) {
          self.masks.forEach((m) => m.classList.add('ln'));
          el.classList.add('is-split');
          return gsap.from(self.lines, { yPercent: 115, duration: 1.35, stagger: .1, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
        },
      });
    });
    ScrollTrigger.batch('[data-up]', { start: 'top 91%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 32 }, { y: 0, opacity: 1, stagger: .1, clearProps: 'transform' }) });
    $$('[data-stagger]').forEach((w) => gsap.fromTo(w.children, { y: 40 }, { y: 0, opacity: 1, stagger: .09, clearProps: 'transform', scrollTrigger: { trigger: w, start: 'top 87%', once: true } }));

    $$('[data-words]').forEach((el) => {
      const s = SplitText.create(el, { type: 'words', aria: 'none' });
      gsap.fromTo(s.words, { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: true } });
    });
    $$('[data-img]').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0% round .8rem)' }, { clipPath: 'inset(0% 0% 0% 0% round .8rem)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      const img = $('img', el);
      if (img) gsap.fromTo(img, { scale: 1.18, yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('[data-draw]').forEach((el) => {
      const lines = $$('path, line, circle, ellipse, polyline, rect', el);
      window.DrawSVGPlugin && gsap.from(lines, { drawSVG: '0%', duration: 1.7, stagger: .07, ease: 'power2.inOut', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
    $$('[data-count]').forEach((el) => {
      const o = { v: 0 }, to = +el.dataset.count;
      gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate() { el.textContent = Math.round(o.v); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    window.ScrambleTextPlugin && $$('.label[data-scramble]').forEach((el) => {
      const text = el.textContent;
      gsap.from(el, { duration: 1, ease: 'none', scrambleText: { text: ' ', chars: 'abcdefghikmnoprstuvy', speed: .5 }, scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onComplete() { el.textContent = text; } });
    });
    $$('.years li').forEach((li) => {
      gsap.fromTo(li, { '--draw': 0 }, { '--draw': 1, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: li, start: 'top 90%', once: true } });
      gsap.fromTo($('b', li), { '--fill': 0 }, { '--fill': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 82%', end: 'bottom 48%', scrub: true } });
    });
  }

  /* ---------- boot ---------- */
  velocity();
  if (fine && !reduce) { magnet(); spotlight(); cursor(); }
  if (!reduce) proximity();
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  // page scripts are deferred after this one, so wait for them before starting
  const parsed = new Promise((r) => (document.readyState === 'complete' ? r() : document.addEventListener('DOMContentLoaded', r, { once: true })));
  Promise.all([fonts, parsed]).then(() => {
    const intro = Promise.all([loader(), enter()]);
    // build scroll scenes behind the loader, in page order
    inits.splice(0).forEach((fn) => { try { fn(intro); } catch (err) { console.error(err); } });
    VB.ready = true;
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    if (location.hash) {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      el && requestAnimationFrame(() => VB.scrollTo(el, { immediate: true, force: true }));
    }
    return intro;
  }).then(() => { if (!reduce) reveals(); });
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
