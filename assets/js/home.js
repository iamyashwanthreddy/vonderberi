/* =========================================================
   Vondeberi: home page scenes
   ========================================================= */
(() => {
  const { gsap, VB } = window;
  if (!gsap || !VB) return;
  const { $, $$, svg, reduce, fine } = VB;
  const R = gsap.utils.random;

  /* ---------- HERO: cranberries that open onto the molecule (hero3d.js) ---------- */
  function hero(intro) {
    const run = $('[data-hero-run]');
    if (!run) return;
    const el = $('[data-hero]', run), halo = $('[data-hero-halo]', el), photo = () => el.classList.add('is-photo');
    const load = import('./hero3d.js').then((m) => m.default($('[data-hero-canvas]', el), () => VB.compact.matches));

    if (reduce) {
      // one still picture, already open
      load.then((s) => {
        const still = () => { s.fit(); s.frame(1, 60); };
        Object.assign(s.st, { rise: 1, peel: 1, lift: .3 }); still();
        el.classList.add('is-3d'); new ResizeObserver(still).observe(el);
      }).catch(photo);
      return;
    }

    run.classList.add('is-live');
    const ticks = VB.ticks(halo, 0, 0, 128, 7, 1);
    gsap.set(ticks, { opacity: 0 });
    const st = { rise: 0, peel: 0, close: 0, open: 0, travel: 0 };
    load.then((s) => {
      el.classList.add('is-3d');
      new ResizeObserver(s.fit).observe(el);
      if (fine) {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          s.mouse.on = true; s.mouse.x = (e.clientX - r.left) / r.width * 2 - 1; s.mouse.y = 1 - (e.clientY - r.top) / r.height * 2;
        });
        el.addEventListener('pointerleave', () => { s.mouse.on = false; s.mouse.x = s.mouse.y = 0; });
      }
      VB.whileVisible(el, (t, k) => {
        Object.assign(s.st, st);
        const o = s.frame(t, k);
        halo.setAttribute('transform', `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) rotate(${(t * 3 % 360).toFixed(2)}) scale(${(o.r / 100).toFixed(4)})`);
      });
      intro.then(() => gsap.timeline()
        .to(st, { rise: 1, duration: 3, ease: 'sine.out' }, .45)
        .to(ticks, { opacity: .3, duration: .5, stagger: .03 }, 1.5)
        .to(st, { peel: 1, duration: 2, ease: 'power3.inOut' }, 2));
    }).catch((e) => { console.warn('hero: photo instead of 3D', e.message); photo(); });

    // the headline
    const line = $('[data-hero-line]', el);
    line.style.display = 'block';
    const split = SplitText.create(line, { type: 'lines', mask: 'lines', linesClass: 'ln', aria: 'none' });
    split.masks.forEach((m) => m.classList.add('ln'));
    const words = $$('[data-rot] > span', el);
    gsap.set(words, { yPercent: 125 });
    const ins = $$('[data-hero-in]', el);
    gsap.set(split.lines, { yPercent: 118 }); gsap.set(ins, { opacity: 0, y: 26 });
    intro.then(() => {
      gsap.timeline()
        .to(split.lines, { yPercent: 0, duration: 1.4, stagger: .1 }, .25)
        .to(words[0], { yPercent: 0, duration: 1.4 }, .5)
        .to(ins, { opacity: 1, y: 0, stagger: .1 }, .8)
        .add(() => split.revert(), 2.8);
      // RotatingText (React Bits)
      let i = 0;
      const next = () => {
        if (st.travel < .02) {
          gsap.to(words[i], { yPercent: -125, duration: .95, ease: 'expo.inOut' });
          i = (i + 1) % words.length;
          gsap.fromTo(words[i], { yPercent: 125 }, { yPercent: 0, duration: .95, ease: 'expo.inOut' });
        }
        gsap.delayedCall(3, next);
      };
      gsap.delayedCall(4, next);
    });

    // scroll: the fruit closes and comes nearer, then its skin opens until only the molecule is left
    const [a, b] = $$('[data-say]', el);
    gsap.set([a, b], { autoAlpha: 0 });
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: run, start: 'top top', end: 'bottom bottom', scrub: .4 } })
      .to('[data-hero-main]', { yPercent: -14, autoAlpha: 0, duration: .8 }, 0)
      .to(st, { travel: 1, duration: 2, ease: 'sine.inOut' }, 0)
      .to(st, { close: 1, duration: .8, ease: 'sine.inOut' }, .3)
      .fromTo(a, { y: 50 }, { y: 0, autoAlpha: 1, duration: .7, ease: 'power2.out' }, .7)
      .to(a, { y: -40, autoAlpha: 0, duration: .5 }, 2)
      .to(st, { open: 1, duration: 1.7, ease: 'sine.inOut' }, 1.8)
      .fromTo(halo.parentNode, { opacity: .4 }, { opacity: 1, duration: 1.4 }, 1.8)
      .fromTo(b, { y: 50 }, { y: 0, autoAlpha: 1, duration: .7, ease: 'power2.out' }, 2.7)
      .to({}, { duration: .8 });
  }

  /* ---------- THE NUMBER: DotGrid (React Bits) that gathers into "36" ---------- */
  function dose() {
    const box = $('[data-dose]');
    if (!box) return;
    let dots = [];
    const st = { p: reduce ? 1 : 0 };
    const m = { x: -999, y: -999 };
    const draw = (s) => {
      s.ctx.clearRect(0, 0, s.w, s.h);
      dots.forEach((d) => { s.ctx.fillStyle = d.c; s.ctx.beginPath(); s.ctx.arc(d.x, d.y, d.r, 0, 6.283); s.ctx.fill(); });
    };
    const build = (s) => {
      // read the numeral off a hidden canvas, one dot per grid cell it covers
      const o = document.createElement('canvas'), c = o.getContext('2d', { willReadFrequently: true });
      o.width = Math.ceil(s.w); o.height = Math.ceil(s.h);
      let fs = s.h * 1.12;
      c.font = `600 ${fs}px "Open Sans", sans-serif`;
      const tw = c.measureText('36').width;
      if (tw > s.w * .94) fs *= (s.w * .94) / tw;
      c.font = `600 ${fs}px "Open Sans", sans-serif`;
      c.textBaseline = 'alphabetic';
      c.fillText('36', 0, s.h * .5 + fs * .36);
      const px = c.getImageData(0, 0, o.width, o.height).data;
      const step = Math.max(7.5, s.w / 72), pts = [];
      for (let y = step / 2; y < s.h; y += step) for (let x = step / 2; x < s.w; x += step) if (px[(Math.floor(y) * o.width + Math.floor(x)) * 4 + 3] > 120) pts.push([x, y]);
      const cols = Math.ceil(Math.sqrt(pts.length * s.w / s.h)), rows = Math.ceil(pts.length / cols);
      gsap.utils.shuffle(pts);
      dots = pts.map(([tx, ty], i) => {
        const gx = ((i % cols) + .5) * (s.w / cols), gy = (Math.floor(i / cols) + .5) * (s.h / rows);
        return { gx, gy, tx, ty, x: reduce ? tx : gx, y: reduce ? ty : gy, vx: 0, vy: 0, r: step * .34, d: R(0, .45), c: ['#51244b', '#51244b', '#51244b', '#b3234c', '#8c5c84'][i % 5] };
      });
      if (reduce) draw(s);
    };
    const s = VB.canvas($('canvas', box), build);
    if (!dots.length) build(s);
    if (reduce) return;
    box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; });
    box.addEventListener('pointerleave', () => { m.x = m.y = -999; });
    gsap.to(st, { p: 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top 82%', end: 'center 52%', scrub: .6 } });
    const ease = gsap.parseEase('power3.inOut');
    VB.whileVisible(box, (t, k) => {
      const rad = Math.min(120, s.w * .16);
      dots.forEach((d) => {
        const q = ease(gsap.utils.clamp(0, 1, (st.p - d.d) / .55));
        const hx = d.gx + (d.tx - d.gx) * q, hy = d.gy + (d.ty - d.gy) * q;
        const dx = d.x - m.x, dy = d.y - m.y, l = Math.hypot(dx, dy) || 1;
        if (l < rad) { const f = (1 - l / rad) * 2.6 * k; d.vx += (dx / l) * f; d.vy += (dy / l) * f; }
        d.vx = (d.vx + (hx - d.x) * .055 * k) * Math.pow(.8, k); d.vy = (d.vy + (hy - d.y) * .055 * k) * Math.pow(.8, k);
        d.x += d.vx * k; d.y += d.vy * k;
      });
      draw(s);
    });
  }

  /* ---------- BERRY, SECTION, MOLECULE ---------- */
  function zoom() {
    const root = $('[data-zoom]');
    if (!root) return;
    const ticks = VB.ticks($('[data-zoom-ring]', root), 300, 300, 270, 11, 1.5);
    // <use> can't be drawn stroke by stroke, so expand it here
    const mol = $('[data-zoom-mol]', root);
    mol.innerHTML = document.getElementById('mol').innerHTML;
    const layers = $$('[data-zl]', root), tags = $$('[data-zt]', root), [a, b, c] = layers;
    if (reduce) {
      // no zooming: simply show the picture that belongs to the text on screen
      const steps = $$('.scrolly__step', root);
      const show = () => {
        let i = 0; steps.forEach((n, j) => { if (n.getBoundingClientRect().top < innerHeight * .6) i = j; });
        i = Math.min(i, layers.length - 1);
        layers.forEach((n, j) => { n.style.opacity = j === i ? 1 : 0; }); tags.forEach((n, j) => { n.style.opacity = j === i ? 1 : 0; });
      };
      window.addEventListener('scroll', show, { passive: true }); show();
      return;
    }
    const bonds = $$('path:not([stroke-dasharray])', mol), rest = $$('path[stroke-dasharray], circle', mol);
    gsap.set(ticks, { opacity: .25 });
    gsap.set(a, { scale: 2.5, transformOrigin: '49% 40%' });
    gsap.set(b, { scale: 1.5, transformOrigin: '50% 49%' });
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: $('.scrolly__steps', root), start: 'top top', end: 'bottom bottom', scrub: .5 } })
      .to(ticks, { opacity: 1, duration: .05, stagger: 1.95 / 36 }, 0)
      .to(a, { scale: 6.5, duration: .85, ease: 'power2.in' }, 0)
      .to(b, { opacity: 1, duration: .25 }, .55)
      .to(b, { scale: 3.1, duration: .5, ease: 'power2.out' }, .55)
      .to(tags[0], { opacity: 0, duration: .1 }, .5).to(tags[1], { opacity: 1, duration: .1 }, .65)
      .to(b, { scale: 13, duration: .55, ease: 'power2.in' }, 1.15)
      .to(c, { opacity: 1, duration: .2 }, 1.45)
      .to(tags[1], { opacity: 0, duration: .1 }, 1.4).to(tags[2], { opacity: 1, duration: .1 }, 1.55)
      .fromTo(mol, { scale: .7 }, { scale: 1, duration: .5, ease: 'power2.out' }, 1.45)
      .fromTo(bonds, { drawSVG: '0%' }, { drawSVG: '100%', duration: .3, stagger: .03 }, 1.45)
      .fromTo(rest, { opacity: 0 }, { opacity: 1, duration: .15, stagger: .015 }, 1.7);
  }

  /* ---------- HOW IT WORKS ---------- */
  function mech() {
    const root = $('[data-mech]');
    if (!root) return;
    const cells = $('[data-m-cells]', root);
    for (let i = 0; i < 10; i++) {
      const x = -12 + i * 84;
      svg('rect', { x, y: 484, width: 78, height: 150, rx: 16, fill: '#6a3862', stroke: '#b793ae', 'stroke-opacity': .5 }, cells);
      svg('circle', { cx: x + 39, cy: 546, r: 11, fill: '#451f40' }, cells);
    }
    if (reduce) { gsap.set('[data-m-glow]', { opacity: .3 }); return; }
    const surf = (x) => 428 + Math.sin(x / 63.66) * -7;
    const pacs = Array.from({ length: 54 }, (_, i) => {
      const x = (i + .5) * (800 / 54);
      const c = svg('circle', { r: R(2.2, 4.8), fill: i % 3 ? '#fdfbfc' : '#f2b5c9', opacity: 0 }, $('[data-m-pacs]', root));
      gsap.set(c, { x: x + R(-40, 40), y: R(-160, -20) });
      return { c, x };
    });
    const f1 = 'M22 0 c 6 -5 10 5 16 0 s 10 5 16 0', f2 = 'M22 0 c 6 5 10 -5 16 0 s 10 -5 16 0';
    const bugs = [88, 212, 336, 462, 588, 712].map((x) => {
      const g = svg('g', {}, $('[data-m-bugs]', root)), n = svg('g', {}, g);
      [-6, 0, 6].forEach((y, i) => gsap.fromTo(svg('path', { d: f1, transform: `translate(0 ${y}) rotate(${y * 2.4} 22 0)`, fill: 'none', stroke: '#f2b5c9', 'stroke-opacity': .7, 'stroke-width': 1.5 }, n), { attr: { d: f1 } }, { attr: { d: f2 }, duration: .4 + i * .05, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
      const d = 'M-24 0C-14-11-4 11 6 0S18-9 24 0';
      svg('path', { d, fill: 'none', stroke: '#b3234c', 'stroke-width': 11, 'stroke-linecap': 'round' }, n);
      svg('path', { d, fill: 'none', stroke: '#f07a98', 'stroke-width': 2.6, 'stroke-opacity': .6, 'stroke-linecap': 'round', transform: 'translate(0 -2)' }, n);
      gsap.to(n, { x: R(-5, 5), y: R(-6, 6), duration: R(1.5, 2.3), yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.set(g, { x: x + R(-40, 40), y: R(60, 220), rotation: R(-150, -30) });
      return { g, x };
    });
    const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: { trigger: $('.scrolly__steps', root), start: 'top 40%', end: 'bottom bottom', scrub: .8 } });
    bugs.forEach((b, i) => tl.to(b.g, { x: b.x, y: surf(b.x) - 24, rotation: -90 + R(-12, 12), duration: .85 }, i * .03));
    pacs.forEach((p) => {
      const at = 1.05 + Math.random() * .4;
      tl.to(p.c, { opacity: 1, duration: .1 }, at).to(p.c, { x: p.x, y: surf(p.x) + R(-5, 5), duration: .6, ease: 'power1.in' }, at);
    });
    tl.fromTo('[data-m-coat]', { drawSVG: '0%' }, { drawSVG: '100%', duration: .7 }, 2)
      .to('[data-m-glow]', { opacity: .28, duration: .5 }, 2.3)
      .to(pacs.map((p) => p.c), { opacity: 0, duration: .3 }, 2.4);
    bugs.forEach((b, i) => {
      tl.to(b.g, { y: surf(b.x) - 72, rotation: `+=${R(-28, 28)}`, duration: .5 }, 2.35)
        .to(b.g, { x: b.x + R(230, 420), y: R(-90, 90), rotation: R(-60, 40), opacity: 0, duration: .85, ease: 'power1.in' }, 3 + i * .04);
    });
  }

  /* ---------- CHAPTER INDEX: a picture follows the cursor ---------- */
  function index() {
    const list = $('[data-idx]');
    if (!list || !fine || reduce) return;
    const peek = document.createElement('div');
    peek.className = 'peek duo';
    document.body.appendChild(peek);
    const x = gsap.quickTo(peek, 'x', { duration: .8, ease: 'power3' }), y = gsap.quickTo(peek, 'y', { duration: .8, ease: 'power3' }), rot = gsap.quickTo(peek, 'rotation', { duration: .8, ease: 'power3' });
    let px = 0;
    list.addEventListener('pointermove', (e) => {
      x(Math.min(e.clientX + 40, innerWidth - peek.offsetWidth - 20)); y(e.clientY - peek.offsetHeight / 2);
      rot(gsap.utils.clamp(-9, 9, (e.clientX - px) * .6)); px = e.clientX;
    });
    list.addEventListener('pointerleave', () => gsap.to(peek, { autoAlpha: 0, scale: .85, duration: .4 }));
    $$('a', list).forEach((a) => {
      const src = `assets/images/${a.dataset.imgSrc}-800.webp`;
      a.addEventListener('pointerenter', () => {
        const old = $$('img', peek), img = new Image();
        img.src = src; img.alt = '';
        peek.appendChild(img);
        gsap.to(peek, { autoAlpha: 1, scale: 1, duration: .5 });
        gsap.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.2 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: .8, onComplete: () => old.forEach((o) => o.remove()) });
      });
    });
  }

  /* ---------- CLOSING CALL: berries drift away from the cursor ---------- */
  function call() {
    const box = $('[data-call]');
    if (!box) return;
    const spots = VB.compact.matches ? [[6, 6, 46], [84, 5, 60], [88, 88, 50], [5, 90, 34]] : [[7, 18, 92], [87, 14, 58], [15, 74, 48], [90, 68, 120], [70, 12, 26], [30, 86, 22]];
    const items = spots.map(([l, t, r], i) => {
      const el = svg('svg', { viewBox: '-26 -26 52 52', width: r, height: r }, $('[data-call-b]', box));
      Object.assign(el.style, { left: l + '%', top: t + '%' });
      const { b } = VB.berry(el, 25);
      if (!reduce) {
        gsap.to(b, { rotation: R(-30, 30), y: R(-3, 3), duration: R(3, 5), yoyo: true, repeat: -1, ease: 'sine.inOut' });
        gsap.fromTo(el, { yPercent: 60 + i * 22 }, { yPercent: -60 - i * 22, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
      return { el, x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }), r };
    });
    if (!fine || reduce) return;
    box.addEventListener('pointermove', (e) => items.forEach((it) => {
      const r = it.el.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 420) * 70;
      it.x((dx / d) * f); it.y((dy / d) * f);
    }));
    box.addEventListener('pointerleave', () => items.forEach((it) => { it.x(0); it.y(0); }));
  }

  VB.onReady((intro) => { hero(intro); dose(); zoom(); mech(); index(); call(); });
})();
