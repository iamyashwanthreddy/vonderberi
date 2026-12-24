/* =========================================================
   Vondeberi — home page scenes
   ========================================================= */
(() => {
  const { gsap, VB } = window;
  if (!gsap || !VB) return;
  const R = gsap.utils.random;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent && parent.appendChild(n);
    return n;
  };
  // phones, small tablets and phones held sideways (keep in step with style.css)
  const compact = matchMedia('(max-width: 900px), (max-height: 540px) and (orientation: landscape)');
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  // length of a pinned scene, in % of the screen height — shorter on small screens
  const pinLen = (pct) => () => '+=' + Math.round(window.innerHeight * (pct / 100) * (compact.matches ? .6 : 1));
  const berrySVG = (size, fill = 'url(#g-berry)') => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-50 -50 100 100');
    s.setAttribute('width', size); s.setAttribute('height', size);
    s.innerHTML = `<circle r="46" fill="${fill}"/>
      <ellipse cx="-16" cy="-18" rx="13" ry="7" fill="#fff" opacity=".3" transform="rotate(-32 -16 -18)"/>
      <path d="M10 -40 l2.4 -6 l2.4 6 l6 .8 l-5 2.6 l1.8 6 l-5.2 -3.8 l-5.2 3.8 l1.8 -6 l-5 -2.6z" fill="#4c0b21" opacity=".55"/>`;
    return s;
  };

  /* ============ HERO ============ */
  function hero() {
    const heroEl = document.querySelector('[data-hero]');
    if (!heroEl) return;

    // floating berries + soft PAC bokeh
    const float = heroEl.querySelector('[data-hero-float]');
    const berries = small ? [
      { x: 80, y: 13, s: 62, d: 1.2 }, { x: 60, y: 21, s: 24, d: .8 }, { x: 48, y: 11, s: 18, d: .35, lilac: true },
    ] : [
      { x: 78, y: 26, s: 110, d: 1.2 }, { x: 90, y: 60, s: 64, d: .8 },
      { x: 66, y: 12, s: 38, d: .5 }, { x: 58, y: window.innerHeight > window.innerWidth ? 40 : 64, s: 28, d: .35, lilac: true },
    ];
    const items = [];
    berries.forEach((b) => {
      const s = berrySVG(b.s, b.lilac ? 'url(#g-berry-lilac)' : 'url(#g-berry)');
      s.style.left = b.x + '%'; s.style.top = b.y + '%';
      if (b.d < .6) s.style.filter = `blur(${(1 - b.d) * 2.2}px) drop-shadow(0 10px 20px rgba(23,9,21,.4))`;
      float.appendChild(s); items.push({ node: s, d: b.d });
    });
    for (let i = 0; i < (small ? 9 : 18); i++) {
      const d = document.createElement('i');
      const size = R(4, 14);
      Object.assign(d.style, {
        position: 'absolute', left: R(0, 100) + '%', top: R(20, 105) + '%', width: size + 'px', height: size + 'px',
        borderRadius: '50%', background: Math.random() > .5 ? 'rgba(236,217,168,.55)' : 'rgba(242,181,201,.45)',
        filter: `blur(${R(0, 2.5)}px)`,
      });
      float.appendChild(d);
      if (!VB.reduce) {
        gsap.to(d, { y: R(-260, -520), x: `+=${R(-40, 40)}`, opacity: 0, duration: R(9, 16), repeat: -1, delay: R(-12, 0), ease: 'sine.inOut' });
      }
    }

    // intro
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo('[data-hero-media]', { scale: 1.18 }, { scale: 1, duration: 2.8, ease: 'power3.out' }, 0)
      .from('.hero__in', { yPercent: 118, duration: 1.7, stagger: .12 }, .15)
      .from('[data-hero-fade]', { opacity: 0, y: 26, duration: 1.5, stagger: .09 }, .75)
      .from('[data-hero-card]', { opacity: 0, y: 34, scale: .95, duration: 1.6 }, 1.05)
      .from(items.map((i) => i.node), { opacity: 0, scale: .4, y: 60, duration: 2.2, stagger: .12 }, .6);

    if (!VB.reduce) {
      items.forEach((it, i) => {
        gsap.to(it.node, { y: `+=${R(-22, 22)}`, x: `+=${R(-12, 12)}`, rotation: R(-14, 14), duration: R(3.4, 5.2), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .3 });
      });
      // mouse parallax on a wrapper per item
      const qs = items.map((it) => ({
        x: gsap.quickTo(it.node, 'xPercent', { duration: 1.6, ease: 'power3.out' }),
        y: gsap.quickTo(it.node, 'yPercent', { duration: 1.6, ease: 'power3.out' }),
        d: it.d,
      }));
      heroEl.addEventListener('mousemove', (e) => {
        const r = heroEl.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - .5;
        const ny = (e.clientY - r.top) / r.height - .5;
        qs.forEach((q) => { q.x(nx * -40 * q.d); q.y(ny * -40 * q.d); });
      });

      // rotating word
      const words = gsap.utils.toArray('[data-rotator] > span');
      gsap.set(words, { yPercent: 110 }); gsap.set(words[0], { yPercent: 0 });
      let idx = 0;
      const next = () => {
        const cur = words[idx]; idx = (idx + 1) % words.length;
        gsap.to(cur, { yPercent: -110, duration: 1.2, ease: 'expo.inOut' });
        gsap.fromTo(words[idx], { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.inOut' });
        gsap.delayedCall(3, next);
      };
      gsap.delayedCall(3.6, next);
    } else {
      gsap.utils.toArray('[data-rotator] > span').slice(1).forEach((w) => (w.style.display = 'none'));
    }

    // scroll out
    gsap.to('[data-hero-media]', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__content', { yPercent: -12, opacity: .15, ease: 'none', scrollTrigger: { trigger: heroEl, start: 'center center', end: 'bottom top', scrub: true } });
    gsap.to(float, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ============ HARVEST ============ */
  function harvest() {
    const root = document.querySelector('[data-harvest]');
    if (!root) return;
    const svg = root.querySelector('svg');

    // tree line + hills
    let d = 'M0 560 L0 528';
    for (let x = 0; x < 1440;) {
      const w = R(14, 32), h = R(18, 72);
      d += ` L${(x + w / 2).toFixed(1)} ${(540 - h).toFixed(1)} L${(x + w).toFixed(1)} ${(528 + R(-6, 6)).toFixed(1)}`;
      x += w;
    }
    svg.querySelector('[data-hv-trees]').setAttribute('d', d + ' L1440 560 Z');
    svg.querySelector('[data-hv-hills]').setAttribute('d', 'M0 560 C 200 492, 420 516, 620 500 S 1000 470, 1200 504 S 1400 512, 1440 508 L1440 560Z');

    // stars
    const stars = svg.querySelector('[data-hv-stars]');
    for (let i = 0; i < 46; i++) {
      const s = el('circle', { cx: R(0, 1440), cy: R(0, 360), r: R(.6, 1.8), fill: '#f8eef3', opacity: R(.15, .7) }, stars);
      if (!VB.reduce) gsap.to(s, { opacity: R(.05, .3), duration: R(1.8, 4), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: R(0, 3) });
    }
    // vines
    const vines = svg.querySelector('[data-hv-vines]');
    const vc = ['#3d4a36', '#2f3a2a', '#4b5a41', '#36302a'];
    for (let i = 0; i < 170; i++) {
      const y = R(572, 900), cx = R(-20, 1460);
      el('ellipse', { cx, cy: y, rx: R(10, 26) * (y / 700), ry: R(3, 6) * (y / 700), fill: vc[i % vc.length], opacity: R(.55, .95), transform: `rotate(${R(-12, 12)} ${cx} ${y})` }, vines);
    }
    // snow
    const snow = svg.querySelector('[data-hv-snow]');
    for (let i = 0; i < (small ? 40 : 70); i++) {
      const f = el('circle', { cx: R(0, 1440), cy: R(-40, 900), r: R(1.2, 3.2), fill: '#fff', opacity: R(.4, .9) }, snow);
      if (!VB.reduce) gsap.to(f, { attr: { cy: '+=' + R(220, 420) }, x: R(-30, 30), duration: R(6, 12), repeat: -1, ease: 'none' });
    }

    // berries
    const bg = svg.querySelector('[data-hv-berries]');
    const BERRIES = small ? 70 : 120;
    const berries = [];
    for (let i = 0; i < BERRIES; i++) {
      const y = R(578, 892);
      const depth = gsap.utils.mapRange(578, 892, .55, 1.35, y);
      const x = R(-10, 1450);
      const g = el('g', {}, bg);
      const inner = el('g', {}, g);
      const r = R(8, 12);
      el('circle', { r, fill: 'url(#g-berry)' }, inner);
      el('ellipse', { cx: -r * .35, cy: -r * .38, rx: r * .32, ry: r * .18, fill: '#fff', opacity: .35 }, inner);
      gsap.set(g, { x, y, scale: 0, opacity: 0, transformOrigin: '50% 50%' });
      // gather target: a soft crimson raft drifting toward the right
      const gx = 760 + (x - 720) * .62 + R(-16, 16);
      const gy = 586 + (y - 578) * .3 + R(-4, 4);
      berries.push({ g, inner, x, y, depth, gx, gy });
      if (!VB.reduce && i % 3 === 0) gsap.to(inner, { y: R(-2, 2), rotation: R(-12, 12), duration: R(1.8, 3), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: R(0, 2) });
    }

    const caps = gsap.utils.toArray('[data-hcap]', root);
    const steps = gsap.utils.toArray('[data-hv-steps] b', root);
    const water = svg.querySelector('[data-hv-water]');
    const surface = svg.querySelector('[data-hv-surface]');
    const shine = svg.querySelector('[data-hv-shine]');
    const countEl = root.querySelector('[data-hv-count]');
    const cnt = { v: 0 };
    gsap.set(caps, { autoAlpha: 0, y: 30 });
    gsap.set(caps[0], { autoAlpha: 1, y: 0 });
    gsap.set(svg.querySelector('[data-hv-laser]'), { attr: { 'stroke-dashoffset': 0 } });

    // gentle surface ripple, always alive
    if (!VB.reduce) {
      const w1 = 'M0 560 C 240 552, 480 568, 720 560 S 1200 552, 1440 560 L1440 920 L0 920 Z';
      const w2 = 'M0 560 C 240 568, 480 552, 720 560 S 1200 568, 1440 560 L1440 920 L0 920 Z';
      gsap.fromTo(surface, { attr: { d: w1 } }, { attr: { d: w2 }, duration: 4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to(shine, { opacity: .4, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }

    const swap = (tl, from, to, at) => {
      tl.to(caps[from], { autoAlpha: 0, y: -26, duration: .45, ease: 'power2.in' }, at)
        .to(caps[to], { autoAlpha: 1, y: 0, duration: .55, ease: 'power3.out' }, at + .4)
        .to(steps[to], { scaleX: 1, duration: .6, ease: 'none' }, at);
    };

    const tl = gsap.timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: { trigger: root, start: 'top top', end: pinLen(450), pin: true, scrub: 1.2, anticipatePin: 1 },
    });
    tl.to(steps[0], { scaleX: 1, duration: 1, ease: 'none' }, 0)
      .to(cnt, { v: 60, duration: 1, ease: 'power2.out', onUpdate: () => { countEl.textContent = Math.round(cnt.v); } }, 0)
      .to('[data-hv-sun]', { attr: { cy: 470 }, duration: 3 }, 0)
      .to('[data-hv-sun-glow]', { attr: { cy: 470 }, duration: 3 }, 0);
    // winter
    swap(tl, 0, 1, 1);
    tl.to('[data-hv-snow]', { opacity: 1, duration: .5 }, 1)
      .to('[data-hv-sand]', { opacity: 1, duration: .6 }, 1.3)
      .fromTo('[data-hv-laser]', { attr: { x1: -200, x2: -100 } }, { attr: { x1: 1440, x2: 1640 }, duration: .9, ease: 'none' }, 1.3)
      .to('[data-hv-snow]', { opacity: 0, duration: .5 }, 1.9);
    // flood
    swap(tl, 1, 2, 2);
    tl.to('[data-hv-sand]', { opacity: 0, duration: .4 }, 2)
      .fromTo(water, { y: 360 }, { y: 0, duration: 1, ease: 'power1.inOut' }, 2);
    // float
    swap(tl, 2, 3, 3);
    berries.forEach((b) => {
      tl.to(b.g, { scale: b.depth, opacity: 1, duration: .5, ease: 'back.out(2)' }, 3 + Math.random() * .55);
    });
    // gather
    swap(tl, 3, 4, 4);
    berries.forEach((b) => {
      tl.to(b.g, { x: b.gx, y: b.gy, duration: .9, ease: 'sine.inOut' }, 4 + Math.random() * .1);
    });
    tl.to({}, { duration: .2 });
  }

  /* ============ PAC MORPH ============ */
  function pac() {
    const root = document.querySelector('[data-pac]');
    if (!root) return;
    const stages = gsap.utils.toArray('[data-pac-stage]', root);
    const tags = gsap.utils.toArray('[data-pac-tag]', root);
    const labels = gsap.utils.toArray('.pac__progress span', root);
    const knife = root.querySelector('[data-pac-knife]');
    const draws = gsap.utils.toArray('[data-pac-mol] [data-draw]', root);
    const atoms = gsap.utils.toArray('[data-pac-mol] [data-atoms]', root);
    const solid = draws.filter((p) => !p.hasAttribute('stroke-dasharray'));
    const dashed = draws.filter((p) => p.hasAttribute('stroke-dasharray'));
    solid.forEach((p) => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    gsap.set(dashed, { opacity: 0 });
    gsap.set(atoms, { opacity: 0, scale: .5, transformOrigin: '50% 50%' });
    gsap.set('[data-pac-mol]', { opacity: 0 });
    gsap.set(stages, { autoAlpha: 0, y: 30 });
    gsap.set(stages[0], { autoAlpha: 1, y: 0 });
    gsap.set(tags, { autoAlpha: 0, y: 10 });
    gsap.set('.rank__bar i', { scaleX: 0 });
    if (!VB.reduce) gsap.to('[data-pac-orbit]', { rotation: 360, svgOrigin: '300 300', duration: 90, repeat: -1, ease: 'none' });
    if (!VB.reduce) gsap.to('[data-pac-berry]', { rotation: 6, svgOrigin: '300 300', duration: 5, yoyo: true, repeat: -1, ease: 'sine.inOut' });

    const setLabel = (i) => labels.forEach((l, j) => l.classList.toggle('is-on', j === i));
    const tl = gsap.timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: {
        trigger: root, start: 'top top', end: pinLen(260), pin: true, scrub: 1.2, anticipatePin: 1,
        onUpdate: (self) => setLabel(self.progress < .36 ? 0 : self.progress < .7 ? 1 : 2),
      },
    });
    tl.to(tags[0], { autoAlpha: 1, y: 0, duration: .3 }, 0)
      .to(knife, { strokeDashoffset: 0, duration: .5 }, .35)
      .to('[data-pac-berry]', { opacity: 0, scale: .92, svgOrigin: '300 300', duration: .45 }, .85)
      .fromTo('[data-pac-cut]', { opacity: 0, scale: .82, rotation: -25, svgOrigin: '300 300' }, { opacity: 1, scale: 1, rotation: 0, duration: .55, ease: 'power2.out' }, .9)
      .to(stages[0], { autoAlpha: 0, y: -30, duration: .3 }, .85)
      .to(stages[1], { autoAlpha: 1, y: 0, duration: .4 }, 1.05)
      .to(tags[0], { autoAlpha: 0, duration: .2 }, .85)
      .to(tags[1], { autoAlpha: 1, y: 0, duration: .3 }, 1.1)
      .from('[data-pac-chambers] ellipse', { scale: .3, svgOrigin: '300 300', duration: .4, stagger: .05 }, 1.0)
      .to({}, { duration: .3 })
      // zoom into a chamber, reveal the molecule
      .to('[data-pac-cut]', { scale: 2.6, opacity: 0, svgOrigin: '378 300', duration: .7, ease: 'power2.in' }, 1.8)
      .to(stages[1], { autoAlpha: 0, y: -30, duration: .3 }, 1.8)
      .to(tags[1], { autoAlpha: 0, duration: .2 }, 1.8)
      .to(stages[2], { autoAlpha: 1, y: 0, duration: .4 }, 2.15)
      .to('[data-pac-mol]', { opacity: 1, duration: .05 }, 2.18)
      .to(solid, { strokeDashoffset: 0, duration: .8, stagger: .07, ease: 'power1.inOut' }, 2.2)
      .to(dashed, { opacity: 1, duration: .3 }, 2.8)
      .to(atoms, { opacity: 1, scale: 1, duration: .35, stagger: .03, ease: 'back.out(2)' }, 2.7)
      .to(tags[2], { autoAlpha: 1, y: 0, duration: .3 }, 2.8)
      .to('.rank__bar i', { scaleX: 1, duration: .6, stagger: .08, ease: 'power2.out' }, 2.75)
      .to({}, { duration: .4 });
  }

  /* ============ MECHANISM ============ */
  function mech() {
    const root = document.querySelector('[data-mech]');
    if (!root) return;
    const svg = root.querySelector('svg');

    // epithelial cells
    const cells = svg.querySelector('[data-mech-cells]');
    for (let i = 0; i < 10; i++) {
      const x = -12 + i * 84;
      el('rect', { x, y: 478, width: 80, height: 140, rx: 22, fill: '#6a3862', stroke: '#8c5c84', 'stroke-width': 2 }, cells);
      el('circle', { cx: x + 40, cy: 540, r: 13, fill: '#451f40' }, cells);
    }
    // PAC particles
    const pacG = svg.querySelector('[data-mech-pacs]');
    const pacs = [];
    for (let i = 0; i < (small ? 30 : 46); i++) {
      const c = el('circle', { cx: 0, cy: 0, r: R(2.5, 5.5), fill: i % 3 ? '#c9a253' : '#f2b5c9' }, pacG);
      const x = R(10, 790);
      gsap.set(c, { x, y: R(-140, -20), opacity: 0 });
      pacs.push({ c, x, ty: 418 + Math.sin(x / 63.66) * 6 + R(-8, 6) });
    }
    // bacteria
    const bugG = svg.querySelector('[data-mech-bugs]');
    const bugX = [92, 214, 338, 460, 590, 708];
    const flagA = 'M22 0 c 6 -5, 10 5, 16 0 s 10 5, 16 0';
    const flagB = 'M22 0 c 6 5, 10 -5, 16 0 s 10 -5, 16 0';
    const bugs = bugX.map((x, i) => {
      const g = el('g', {}, bugG);
      const inner = el('g', {}, g);
      const flags = [-6, 0, 6].map((dy) => el('path', { d: flagA, transform: `translate(0 ${dy}) rotate(${dy * 2.4} 22 0)`, fill: 'none', stroke: '#f2b5c9', 'stroke-opacity': .7, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, inner));
      el('path', { d: 'M-24 0 C -14 -11, -4 11, 6 0 S 18 -9, 24 0', fill: 'none', stroke: '#b3234c', 'stroke-width': 11, 'stroke-linecap': 'round' }, inner);
      el('path', { d: 'M-24 0 C -14 -11, -4 11, 6 0 S 18 -9, 24 0', fill: 'none', stroke: '#f46d8a', 'stroke-width': 3, 'stroke-opacity': .6, 'stroke-linecap': 'round', transform: 'translate(0 -2)' }, inner);
      const grip = el('g', { opacity: 0 }, g);
      [-6, 0, 6].forEach((dx) => el('line', { x1: dx, y1: 24, x2: dx * 1.4, y2: 36, stroke: '#f2b5c9', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, grip));
      const sx = x + R(-40, 40), sy = R(70, 230);
      gsap.set(g, { x: sx, y: sy, rotation: R(-160, -20), transformOrigin: '50% 50%' });
      if (!VB.reduce) {
        flags.forEach((f, k) => gsap.fromTo(f, { attr: { d: flagA } }, { attr: { d: flagB }, duration: .35 + k * .05, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
        gsap.to(inner, { y: R(-6, 6), x: R(-5, 5), duration: R(1.4, 2.2), yoyo: true, repeat: -1, ease: 'sine.inOut' });
      }
      return { g, grip, x, ay: 392 + Math.sin(x / 63.66) * 6 };
    });

    const coat = svg.querySelector('[data-mech-coat]');
    const L = coat.getTotalLength();
    gsap.set(coat, { strokeDasharray: L, strokeDashoffset: L });
    const steps = gsap.utils.toArray('[data-mstep]', root);
    const dots = gsap.utils.toArray('[data-mech-dots] b', root);
    gsap.set(steps, { autoAlpha: 0, y: 30 });
    gsap.set(steps[0], { autoAlpha: 1, y: 0 });

    const swap = (tl, a, b, at) => tl
      .to(steps[a], { autoAlpha: 0, y: -26, duration: .35, ease: 'power2.in' }, at)
      .to(steps[b], { autoAlpha: 1, y: 0, duration: .45, ease: 'power3.out' }, at + .3);

    const tl = gsap.timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: { trigger: root, start: 'top top', end: pinLen(400), pin: true, scrub: 1.2, anticipatePin: 1 },
    });
    // 1 — approach & attach
    tl.to(dots[0], { scaleX: 1, duration: 1, ease: 'none' }, 0);
    bugs.forEach((b, i) => {
      tl.to(b.g, { x: b.x, y: b.ay, rotation: -90 + R(-12, 12), duration: .8, ease: 'power2.inOut' }, .05 + i * .03)
        .to(b.grip, { opacity: 1, duration: .2 }, .85);
    });
    // 2 — PACs arrive
    swap(tl, 0, 1, 1);
    tl.to(dots[1], { scaleX: 1, duration: 1, ease: 'none' }, 1);
    pacs.forEach((p) => {
      tl.to(p.c, { opacity: 1, duration: .12 }, 1.05 + Math.random() * .4)
        .to(p.c, { y: p.ty, x: p.x + R(-12, 12), duration: .6, ease: 'power1.in' }, '<');
    });
    // 3 — the coating forms; grip loosens
    swap(tl, 1, 2, 2);
    tl.to(dots[2], { scaleX: 1, duration: 1, ease: 'none' }, 2)
      .to(coat, { strokeDashoffset: 0, duration: .8, ease: 'power1.inOut' }, 2.05)
      .to('[data-mech-coat-glow]', { opacity: .75, duration: .6 }, 2.3)
      .to(pacs.map((p) => p.c), { opacity: 0, duration: .4, stagger: .005 }, 2.35);
    bugs.forEach((b) => {
      tl.to(b.grip, { opacity: 0, duration: .25 }, 2.3)
        .to(b.g, { y: b.ay - 26, rotation: `+=${R(-25, 25)}`, duration: .6, ease: 'sine.out' }, 2.4);
    });
    // 4 — carried away
    swap(tl, 2, 3, 3);
    tl.to(dots[3], { scaleX: 1, duration: 1, ease: 'none' }, 3);
    bugs.forEach((b, i) => {
      tl.to(b.g, { x: b.x + R(220, 420), y: R(-60, 120), rotation: R(-60, 40), opacity: 0, duration: .9, ease: 'power1.in' }, 3.05 + i * .04);
    });
    tl.to({}, { duration: .3 });
  }

  /* ============ PRODUCT PACK ============ */
  function pack() {
    const stage = document.querySelector('[data-pack-stage]');
    if (!stage) return;
    const box = stage.querySelector('[data-box]');
    const sachet = stage.querySelector('[data-sachet]');
    gsap.set(box, { rotationY: -24, rotationX: 6 });
    gsap.from(box, {
      y: 120, rotationY: -80, opacity: 0, duration: 2.2, ease: 'expo.out',
      scrollTrigger: { trigger: stage, start: 'top 75%', once: true },
    });
    gsap.from(sachet, { x: -80, rotation: -40, opacity: 0, duration: 2.2, delay: .25, ease: 'expo.out', scrollTrigger: { trigger: stage, start: 'top 75%', once: true } });
    gsap.from('[data-float-badge]', { scale: .6, opacity: 0, duration: 1.4, stagger: .15, delay: .6, ease: 'back.out(1.6)', scrollTrigger: { trigger: stage, start: 'top 75%', once: true } });
    if (VB.reduce) return;
    gsap.to(box.parentElement, { y: -14, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    gsap.to(sachet, { y: -18, rotation: -10, duration: 3.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    gsap.utils.toArray('[data-float-badge]').forEach((b, i) => gsap.to(b, { y: i % 2 ? 10 : -10, duration: 2.6 + i * .4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    gsap.fromTo('[data-box-shine]', { xPercent: -120 }, { xPercent: 120, duration: 2.2, ease: 'sine.inOut', repeat: -1, repeatDelay: 3.5 });
    if (!VB.isTouch) {
      const ry = gsap.quickTo(box, 'rotationY', { duration: 1.4, ease: 'power3.out' });
      const rx = gsap.quickTo(box, 'rotationX', { duration: 1.4, ease: 'power3.out' });
      stage.addEventListener('mousemove', (e) => {
        const r = stage.getBoundingClientRect();
        ry(-24 + ((e.clientX - r.left) / r.width - .5) * 36);
        rx(6 - ((e.clientY - r.top) / r.height - .5) * 18);
      });
      stage.addEventListener('mouseleave', () => { ry(-24); rx(6); });
    }
  }

  /* ============ RITUAL LOOP ============ */
  function ritual() {
    const root = document.querySelector('[data-ritual]');
    if (!root) return;
    const steps = gsap.utils.toArray('[data-ritual-steps] .step');
    const setStep = (i) => steps.forEach((s, j) => s.classList.toggle('is-on', j === i));
    const grainsG = root.querySelector('[data-grains]');
    const grains = [];
    for (let i = 0; i < 46; i++) grains.push(el('circle', { cx: 0, cy: 0, r: R(1.4, 3), fill: i % 2 ? '#f2b5c9' : '#ecd9a8' }, grainsG));
    const bubblesG = root.querySelector('[data-bubbles]');
    const bubbles = [];
    for (let i = 0; i < 14; i++) bubbles.push(el('circle', { cx: R(200, 300), cy: 340, r: R(1.5, 4) }, bubblesG));
    const sachet = root.querySelector('[data-sachet-svg]');
    const tear = root.querySelector('[data-tear]');
    gsap.set(grains, { x: 258, y: 118, opacity: 0 });
    gsap.set(bubbles, { opacity: 0 });
    gsap.set(sachet, { x: 330, y: 40, rotation: 18, transformOrigin: '50% 50%' });
    if (VB.reduce) return;

    const tl = gsap.timeline({ repeat: -1, repeatDelay: .6, paused: true, defaults: { ease: 'sine.inOut' } });
    tl.call(setStep, [0])
      .set(sachet, { opacity: 1 })
      .set(tear, { x: 0, y: 0, rotation: 0, opacity: 1 })
      .set('[data-water-tint]', { attr: { 'fill-opacity': 0 } })
      .to(sachet, { y: 30, rotation: 12, duration: 1.2 })
      .to(tear, { x: 26, y: -22, rotation: 40, opacity: 0, duration: .9, ease: 'power2.out' }, '+=.1')
      .call(setStep, [1])
      .to(sachet, { x: 236, y: 10, rotation: 150, duration: 1.6, ease: 'power2.inOut' }, '+=.2')
      .addLabel('pour');
    grains.forEach((g) => {
      tl.fromTo(g, { x: 258 + R(-6, 6), y: 120, opacity: 1 }, { x: `+=${R(-38, 38)}`, y: R(200, 336), opacity: 0, duration: R(.9, 1.5), ease: 'power1.in' }, 'pour+=' + R(0, 1.2));
    });
    tl.to('[data-water-tint]', { attr: { 'fill-opacity': .55 }, duration: 2 }, 'pour+=.5')
      .to(sachet, { x: 330, y: 40, rotation: 18, opacity: 0, duration: 1.4, ease: 'power2.inOut' }, 'pour+=1.6')
      .call(setStep, [2], 'pour+=2')
      .to('[data-swirl] ellipse', { scaleX: .4, svgOrigin: '250 290', duration: .7, yoyo: true, repeat: 3, stagger: .12 }, 'pour+=2');
    bubbles.forEach((b) => {
      tl.fromTo(b, { attr: { cy: R(320, 345) }, opacity: .8 }, { attr: { cy: R(196, 230) }, opacity: 0, duration: R(1.6, 2.4), ease: 'sine.in' }, 'pour+=' + R(2.1, 3.2));
    });
    tl.to({}, { duration: 1.4 });

    ScrollTrigger.create({ trigger: root, start: 'top 85%', end: 'bottom 10%', onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
  }

  /* ============ HORIZONTAL CHAPTERS ============ */
  function chapters() {
    const root = document.querySelector('[data-hz]');
    if (!root) return;
    const track = root.querySelector('[data-hz-track]');
    const bar = root.querySelector('[data-hz-bar]');
    const mm = gsap.matchMedia();
    let built = false;
    // rotating a tablet swaps layouts: put the new triggers back in page order
    const reorder = () => { if (built) gsap.delayedCall(.1, () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); }); built = true; };

    // small screens: a native swipe carousel
    mm.add(compact.media, () => {
      const onScroll = () => {
        const max = track.scrollWidth - track.clientWidth;
        gsap.set(bar, { scaleX: max > 0 ? gsap.utils.clamp(.1, 1, .1 + .9 * track.scrollLeft / max) : 1 });
      };
      onScroll();
      track.addEventListener('scroll', onScroll, { passive: true });
      gsap.from(gsap.utils.toArray('.chap', track).slice(0, 4), {
        y: 50, opacity: 0, duration: 1.5, stagger: .12, ease: 'expo.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: track, start: 'top 85%', once: true },
      });
      reorder();
      return () => { track.removeEventListener('scroll', onScroll); gsap.set(bar, { clearProps: 'transform' }); };
    });

    // larger screens: pinned, driven by vertical scroll
    mm.add('(min-width: 901px) and (min-height: 541px), (min-width: 901px) and (orientation: portrait)', () => {
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: root, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
      },
    });
    gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: () => '+=' + dist(), scrub: true, invalidateOnRefresh: true } });
    // each card eases up as it enters horizontally
    gsap.utils.toArray('.chap', track).forEach((c, i) => {
      gsap.from(c, {
        y: 60, rotation: 3, opacity: .3, ease: 'sine.out',
        scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left 100%', end: 'left 60%', scrub: true },
      });
    });
    reorder();
    });
    if (VB.reduce) return;
    gsap.utils.toArray('[data-wiggle]').forEach((p) => gsap.fromTo(p, { attr: { d: 'M95 110 c 5 -6, 10 6, 15 0 s 10 6, 15 0' } }, { attr: { d: 'M95 110 c 5 6, 10 -6, 15 0 s 10 -6, 15 0' }, duration: .5, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    gsap.utils.toArray('[data-seesaw]').forEach((g) => gsap.fromTo(g, { rotation: -10, svgOrigin: '100 100' }, { rotation: 10, svgOrigin: '100 100', duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    gsap.utils.toArray('[data-grow]').forEach((r) => gsap.fromTo(r, { attr: { width: 30 } }, { attr: { width: 112 }, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    gsap.utils.toArray('[data-drift]').forEach((p) => gsap.to(p, { x: 50, y: -40, rotation: 25, opacity: .4, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  }

  /* ============ EVIDENCE TIMELINE ============ */
  function evidence() {
    const root = document.querySelector('[data-tl]');
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', () => {
      gsap.to('[data-tl-line]', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 75%', end: 'bottom 70%', scrub: 1 } });
    });
    mm.add('(max-width: 900px)', () => {
      gsap.to('[data-tl-line]', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 75%', end: 'bottom 60%', scrub: 1 } });
    });
    gsap.from('[data-tl-item]', { y: 60, opacity: 0, duration: 1.6, stagger: .18, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 78%', once: true } });
    gsap.from('.tl__year', { yPercent: 60, opacity: 0, duration: 1.6, stagger: .18, delay: .2, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 78%', once: true } });
  }

  /* ============ CTA berries + orb ============ */
  function ambient() {
    const box = document.querySelector('[data-cta-berries]');
    if (box) {
      const spots = small ? [{ x: -5, y: 5, s: 50 }, { x: 87, y: 3, s: 42 }, { x: 86, y: 84, s: 58 }, { x: 3, y: 86, s: 30, l: 1 }] : [{ x: 8, y: 22, s: 70 }, { x: 86, y: 18, s: 54 }, { x: 14, y: 76, s: 40, l: 1 }, { x: 90, y: 72, s: 86 }, { x: 74, y: 44, s: 26, l: 1 }, { x: 24, y: 48, s: 22 }];
      spots.forEach((p, i) => {
        const s = berrySVG(p.s, p.l ? 'url(#g-berry-lilac)' : 'url(#g-berry)');
        s.style.left = p.x + '%'; s.style.top = p.y + '%';
        box.appendChild(s);
        gsap.from(s, { scale: 0, opacity: 0, duration: 1.8, delay: i * .1, ease: 'back.out(1.5)', scrollTrigger: { trigger: box, start: 'top 75%', once: true } });
        if (!VB.reduce) gsap.to(s, { y: R(-24, 24), rotation: R(-20, 20), duration: R(3, 5), yoyo: true, repeat: -1, ease: 'sine.inOut' });
        gsap.to(s, { yPercent: (i % 2 ? -1 : 1) * R(40, 90), ease: 'none', scrollTrigger: { trigger: box.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }
    const orb = document.querySelector('[data-orb]');
    if (orb && !VB.reduce) gsap.to(orb, { x: -60, y: 40, scale: 1.15, duration: 7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }

  VB.onReady(() => {
    hero();
    harvest();
    pac();
    mech();
    pack();
    ritual();
    chapters();
    evidence();
    ambient();
    restOffscreen();
  });

  /* Endless loops rest while their section is off screen (saves battery) */
  function restOffscreen() {
    if (!('IntersectionObserver' in window)) return;
    const loops = gsap.globalTimeline.getChildren(false, true, false).filter((t) => t.repeat() === -1 && !t.scrollTrigger);
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      (groups.get(e.target) || []).forEach((t) => (e.isIntersecting ? t.play() : t.pause()));
    }), { rootMargin: '15% 0px' });
    const groups = new Map();
    loops.forEach((t) => {
      const n = t.targets()[0];
      const sec = n && n.closest && n.closest('section, [data-hero], [data-harvest]');
      if (!sec) return;
      if (!groups.has(sec)) groups.set(sec, []);
      groups.get(sec).push(t);
    });
    groups.forEach((_, sec) => io.observe(sec));
  }
})();
