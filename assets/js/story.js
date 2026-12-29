/* =========================================================
   Vondeberi: the story page
   One scene per chapter. Nothing here is needed to read the page.
   ========================================================= */
(() => {
  const { gsap, VB } = window;
  if (!gsap || !VB) return;
  const { $, $$, svg, reduce, fine } = VB;
  const R = gsap.utils.random, clamp = gsap.utils.clamp;

  /* ---------- opening: a spring-driven water line carrying berries ---------- */
  function water(intro) {
    const root = $('[data-water]');
    const body = $('[data-w-body]', root), line = $('[data-w-line]', root), back = $('[data-w-back]', root);
    const N = 64, h = new Float32Array(N), v = new Float32Array(N);
    const LEVEL = () => (VB.compact.matches ? .8 : .7);
    const list = VB.compact.matches ? [[.16, 26], [.4, 34], [.63, 22], [.86, 40]] : [[.06, 34], [.15, 52], [.23, 28], [.36, 40], [.5, 62], [.585, 30], [.7, 46], [.79, 74], [.89, 34], [.955, 48]];
    const berries = list.map(([x, r]) => {
      const el = svg('svg', { width: 2, height: 2, viewBox: '-1 -1 2 2' }, $('[data-w-berries]', root));
      const { b } = VB.berry(el, r);
      return { el, b, x, r, y: reduce ? 0 : -900 - Math.random() * 500, vy: 0, wet: reduce, rot: R(-40, 40), rv: 0 };
    });
    let W = 1, H = 1;
    const size = () => { W = root.clientWidth; H = root.clientHeight; };
    size(); new ResizeObserver(() => { size(); reduce && paint(0); }).observe(root);
    const at = (u) => { const i = clamp(0, N - 1.001, u * (N - 1)), a = Math.floor(i); return h[a] + (h[a + 1] - h[a]) * (i - a); };
    const push = (u, f, spread = 2) => { const c = u * (N - 1); for (let i = Math.max(0, Math.floor(c - spread * 2)); i < Math.min(N, c + spread * 2); i++) v[i] += f * Math.exp(-((i - c) ** 2) / (spread * spread)); };
    function paint(t) {
      const L = LEVEL() * 900, k = 900 / H;
      const y = (i, o, a) => L + (h[i] + Math.sin(i * .32 + t * .9 + o) * a) * k;
      let d = `M0 ${y(0, 0, 5)}`, e = `M0 ${y(0, 2, 9) - 14}`;
      for (let i = 1; i < N; i++) { const x = (i / (N - 1)) * 1440; d += `L${x.toFixed(1)} ${y(i, 0, 5).toFixed(2)}`; e += `L${x.toFixed(1)} ${(y(i, 2, 9) * .5 + (L - 14) * .5).toFixed(2)}`; }
      line.setAttribute('d', d); body.setAttribute('d', d + 'V900H0Z'); back.setAttribute('d', e + 'V900H0Z');
      berries.forEach((b) => {
        const s = (at(Math.min(1, b.x + .012)) - at(Math.max(0, b.x - .012))) / (W * .024);
        b.el.style.transform = `translate3d(${b.x * W}px,${LEVEL() * H + b.y}px,0) rotate(${b.rot + Math.atan(s) * 57}deg)`;
      });
    }
    paint(0);
    if (reduce) return;
    let go = false, last = null;
    intro.then(() => { go = true; });
    root.addEventListener('pointermove', (e) => {
      const r = root.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = e.clientY - r.top;
      if (last) {
        const dx = (x - last.x) * W, dy = y - last.y, near = Math.exp(-Math.abs(y - LEVEL() * H) / 170);
        push(x, clamp(-7, 7, dy * .13 + Math.abs(dx) * .05) * near, 2.4);
        berries.forEach((b) => { const d = Math.hypot(b.x * W - x * W, LEVEL() * H + b.y - y); if (d < b.r * 2.4) { b.rv += dx * .05; b.vy += 1.2; } });
      }
      last = { x, y };
    });
    root.addEventListener('pointerleave', () => { last = null; });
    root.addEventListener('pointerdown', (e) => { const r = root.getBoundingClientRect(); if (!e.target.closest('a')) push((e.clientX - r.left) / r.width, 16, 2.6); });
    VB.whileVisible(root, (t, k) => {
      for (let i = 0; i < N; i++) {
        const l = h[Math.max(0, i - 1)], r = h[Math.min(N - 1, i + 1)];
        v[i] = (v[i] + ((l + r - 2 * h[i]) * .16 - h[i] * .012) * k) * Math.pow(.972, k);
      }
      for (let i = 0; i < N; i++) h[i] += v[i] * k;
      // calm the short ripples so the surface stays a soft curve
      for (let i = 1; i < N - 1; i++) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * .3;
      if (go) berries.forEach((b) => {
        const surf = at(b.x) + Math.sin(b.x * (N - 1) * .32 + t * .9) * 5 - b.r * .28;
        if (!b.wet) { b.vy += .55 * k; b.y += b.vy * k; if (b.y > surf) { b.wet = true; push(b.x, Math.min(18, b.r * .3), 1.6); b.vy *= .42; } }
        else { b.vy = (b.vy + (surf - b.y) * .05 * k) * Math.pow(.9, k); b.y += b.vy * k; }
        b.rv *= Math.pow(.95, k); b.rot += (b.rv + Math.sin(t * .6 + b.x * 9) * .06) * k;
      });
      paint(t);
    });
  }

  /* ---------- 2: one visitor swims after the cursor ---------- */
  function tummy() {
    const root = $('[data-tummy]');
    let bugs = [];
    const spots = [[.36, .3], [.4, .62], [.56, .74], [.68, .62], [.5, .56]];
    const s = VB.canvas($('canvas', root), (s) => { bugs = spots.map(([x, y], i) => new VB.Swimmer(x * s.w, y * s.h, (i === 4 ? 1.75 : 1) * Math.max(.7, s.w / 560))); });
    const hero = { on: false, x: 0, y: 0 };
    root.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); hero.on = true; hero.x = e.clientX - r.left; hero.y = e.clientY - r.top; });
    root.addEventListener('pointerleave', () => { hero.on = false; });
    const draw = () => { s.ctx.clearRect(0, 0, s.w, s.h); bugs.forEach((b, i) => b.draw(s.ctx, i === 4 ? 1 : .55)); };
    if (reduce) { bugs.forEach((b) => { for (let i = 0; i < 60; i++) b.step(s.w * .5, s.h * .6, 1); }); draw(); return; }
    VB.whileVisible(root, (t, k) => {
      bugs.forEach((b, i) => {
        const [x, y] = spots[i];
        if (i === 4 && hero.on) {
          if (Math.hypot(hero.x - b.p[0].x, hero.y - b.p[0].y) > 26) { b.sp = 1.9; b.step(hero.x, hero.y, k, .075); } else { b.sp = .5; b.step(hero.x, hero.y, k, .075); }
        } else { b.sp = i === 4 ? .8 : .5; b.step(s.w * (x + Math.sin(t * .4 + i * 2) * .07), s.h * (y + Math.cos(t * .5 + i) * .06), k, .035); }
      });
      draw();
    });
  }

  /* ---------- 3: tip the balance ---------- */
  function dish() {
    const root = $('[data-dish]');
    const range = $('[data-dish-range]', root), out = $('[data-dish-out]', root);
    const ticks = VB.ticks($('[data-dish-ring]', root), 200, 200, 172, 8, 1.2);
    const n = 130;
    // even scatter (sunflower spiral), shuffled so the change spreads everywhere
    const dots = gsap.utils.shuffle(Array.from({ length: n }, (_, i) => {
      const r = 146 * Math.sqrt((i + .5) / n), a = i * 2.39996;
      return { x: 200 + Math.cos(a) * r, y: 200 + Math.sin(a) * r, s: Math.random() * 6.28, z: R(3.2, 6) };
    }));
    dots.forEach((d) => { d.c = svg('circle', { cx: d.x, cy: d.y, r: d.z }, $('[data-dish-dots]', root)); d.c.style.transition = 'fill .5s'; });
    const set = () => {
      const p = range.value / 100;
      dots.forEach((d, i) => { d.bad = i / n < p * .82 + .06; d.c.setAttribute('fill', d.bad ? '#b3234c' : i % 3 ? '#51244b' : '#b793ae'); });
      ticks.forEach((l, i) => l.setAttribute('opacity', i / 36 <= p ? 1 : .25));
      out.textContent = p > .45 ? 'Dysbiosis' : 'Homeostasis';
      range.setAttribute('aria-valuetext', out.textContent);
    };
    range.addEventListener('input', set);
    set();
    if (reduce) return;
    // shows itself once, then hands over
    let touched = false;
    range.addEventListener('pointerdown', () => { touched = true; });
    range.addEventListener('keydown', () => { touched = true; });
    const o = { v: 12 };
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 60%', once: true }, onUpdate() { if (touched) this.kill(); else { range.value = o.v; set(); } } })
      .to(o, { v: 82, duration: 1.8, ease: 'power2.inOut' }, .4).to(o, { v: 12, duration: 1.8, ease: 'power2.inOut' }, '+=.6');
    VB.whileVisible(root, (t) => {
      const p = range.value / 100;
      dots.forEach((d) => {
        const a = (d.bad ? 3 + p * 5 : 1.6), f = d.bad ? 1.6 + p * 1.6 : .8;
        d.c.setAttribute('cx', d.x + Math.sin(t * f + d.s) * a); d.c.setAttribute('cy', d.y + Math.cos(t * f * .9 + d.s * 2) * a);
      });
    });
  }

  /* ---------- 4: one question is struck out, the other arrives ---------- */
  function flip() {
    const root = $('[data-flip]');
    if (reduce) return;
    const b = $('[data-flip-b]', root);
    const words = SplitText.create(b, { type: 'words', aria: 'none' }).words;
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top 45%', end: 'bottom 75%', scrub: .5 } })
      .to('[data-flip-a]', { backgroundSize: '100% .055em', duration: 1 })
      .to('.flip__a', { opacity: .4, duration: .4 }, .8)
      .fromTo(words, { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: .1, duration: .4, ease: 'power2.out' }, .9);
  }

  /* ---------- 5: the harvest moves sideways ---------- */
  function bog() {
    const root = $('[data-bog]'), track = $('[data-bog-track]', root), n = $('[data-bog-n]', root);
    if (reduce) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px) and (min-height: 560px)', () => {
      root.classList.add('is-live');
      const dist = () => track.scrollWidth - innerWidth;
      const move = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: () => '+=' + dist(), pin: '[data-bog-pin]', scrub: true, invalidateOnRefresh: true, anticipatePin: 1 } });
      $$('[data-bog-img]', root).forEach((img) => gsap.fromTo(img, { xPercent: 0 }, { xPercent: -13.8, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } }));
      const o = { v: 0 };
      gsap.to(o, { v: 60, ease: 'none', onUpdate() { n.textContent = Math.round(o.v); }, scrollTrigger: { trigger: n.parentElement, containerAnimation: move, start: 'left 90%', end: 'center 55%', scrub: true } });
      return () => { root.classList.remove('is-live'); n.textContent = '60'; };
    });
  }

  /* ---------- 6: the PACs leave the berry and link up, the sugar stays behind ---------- */
  function bond() {
    const root = $('[data-bond]'), labels = $$('[data-bond-l]', root);
    // the same structure as the #mol drawing: rings and links as corner points
    const chains = [
      [[210, 200], [230, 165.4], [270, 165.4], [290, 200], [270, 234.6], [230, 234.6], [210, 200]],
      [[290, 200], [310, 165.4], [350, 165.4], [370, 200], [350, 234.6], [310, 234.6], [290, 200]],
      [[370, 200], [405, 180], [440, 200], [480, 200], [500, 234.6], [480, 269.2], [440, 269.2], [420, 234.6], [440, 200]],
      [[250, 234.6], [240, 289.4]],
      [[200, 324], [220, 289.4], [260, 289.4], [280, 324], [260, 358.6], [220, 358.6], [200, 324]],
      [[280, 324], [300, 289.4], [340, 289.4], [360, 324], [340, 358.6], [300, 358.6], [280, 324]],
      [[360, 324], [395, 304], [430, 324], [470, 324], [490, 358.6], [470, 393.2], [430, 393.2], [410, 358.6], [430, 324]],
    ];
    const tips = ['230,165.4', '480,200', '500,234.6', '220,358.6', '490,358.6', '470,393.2'], plain = ['250,234.6', '240,289.4'];
    const nodes = new Map(), edges = [];
    const node = (p) => { const k = p.join(); if (!nodes.has(k)) nodes.set(k, { mx: p[0] - 350, my: p[1] - 279.3, tip: tips.includes(k), plain: plain.includes(k), dx: 0, dy: 0, vx: 0, vy: 0, x: 0, y: 0 }); return nodes.get(k); };
    chains.forEach((c) => c.slice(1).forEach((p, i) => edges.push({ a: node(c[i]), b: node(p) })));

    // grains: a sunflower disc, PACs and sugar mixed evenly
    const small = VB.compact.matches, perEdge = small ? 7 : 10, nPac = edges.length * perEdge, n = nPac + (small ? 330 : 620);
    const order = gsap.utils.shuffle(Array.from({ length: n }, (_, i) => i));
    const grains = order.map((slot, i) => {
      const r = Math.sqrt((slot + .5) / n), t = slot * 2.39996, x = Math.cos(t) * r, y = Math.sin(t) * r;
      if (i < nPac) { const e = Math.floor(i / perEdge); return { x, y, e: edges[e], f: (i % perEdge + .5) / perEdge, d: e / edges.length * .42 + R(0, .1), arc: R(-.5, .5), z: R(1.5, 2.3) }; }
      // the sugar that sinks to the bottom of the berry
      const y2 = y + (1 - y) * .42, x2 = x * Math.sqrt(1 - y2 * y2) / Math.sqrt(1.0001 - y * y);
      return { x, y, x2, y2, z: R(1.1, 2.1), d: R(0, .25), lilac: i % 3 > 0 };
    });
    const st = { p: reduce ? 1 : 0 }, m = { x: -999, y: -999 }, L = {};
    const s = VB.canvas($('canvas', root), (q) => {
      const tall = q.w < 660;
      Object.assign(L, tall
        ? { bx: q.w * .5, by: q.h * .185, br: q.h * .165, mx: q.w * .5, my: q.h * .69, k: Math.min(q.w * .94 / 300, q.h * .44 / 228) }
        : { bx: q.w * .2, by: q.h * .46, br: Math.min(q.h * .4, q.w * .17), mx: q.w * .67, my: q.h * .46, k: Math.min(q.w * .56 / 300, q.h * .82 / 228) }, { tall });
      if (reduce) queueMicrotask(() => frame(0, 1));
    });
    const io = gsap.parseEase('sine.inOut');

    function frame(t, k) {
      const { ctx, w, h } = s, p = st.p, u = clamp(.7, 1.3, L.k / 1.55);
      ctx.clearRect(0, 0, w, h);
      // corners sit on soft springs and lean away from the cursor
      nodes.forEach((o) => {
        const hx = L.mx + o.mx * L.k, hy = L.my + o.my * L.k + (reduce ? 0 : Math.sin(t * .7 + o.mx * .012) * 4 * u);
        const ex = hx + o.dx - m.x, ey = hy + o.dy - m.y, l = Math.hypot(ex, ey) || 1, rad = 130;
        if (l < rad) { const f = (1 - l / rad) * 1.7 * k; o.vx += ex / l * f; o.vy += ey / l * f; }
        o.vx = (o.vx - o.dx * .045 * k) * Math.pow(.86, k); o.vy = (o.vy - o.dy * .045 * k) * Math.pow(.86, k);
        o.dx += o.vx * k; o.dy += o.vy * k; o.x = hx + o.dx; o.y = hy + o.dy;
      });
      // the berry they start in
      const left = clamp(0, 1, p * 1.6);
      ctx.globalAlpha = 1; ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(81,36,75,${.62 - left * .3})`;
      const g = ctx.createRadialGradient(L.bx - L.br * .35, L.by - L.br * .4, 0, L.bx, L.by, L.br * 1.1);
      g.addColorStop(0, `rgba(214,64,104,${.16 * (1 - left)})`); g.addColorStop(1, `rgba(179,35,76,${.36 * (1 - left) + .04})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.bx, L.by, L.br * 1.07, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(L.bx + L.br * .62, L.by - L.br * .87); ctx.rotate(.62); ctx.beginPath();
      // the dried blossom end: three short petals
      [-1, 0, 1].forEach((i) => { const c = i * L.br * .085, d = L.br * .055; ctx.moveTo(c - d, 0); ctx.quadraticCurveTo(c - d * .3 + i * d, -d * 1.6, c + i * d * 1.3, -d * 2.5); ctx.quadraticCurveTo(c + d * .9 + i * d * .5, -d * 1.2, c + d, 0); });
      ctx.fillStyle = `rgba(110,24,52,${.75 - left * .4})`; ctx.fill(); ctx.restore();
      // grains
      const turn = reduce ? 0 : t * .05 * (1 - left), cs = Math.cos(turn), sn = Math.sin(turn);
      edges.forEach((e) => { e.in = 0; });
      grains.forEach((o) => {
        const sx = L.bx + (o.x * cs - o.y * sn) * L.br, sy = L.by + (o.x * sn + o.y * cs) * L.br;
        let x = sx, y = sy, al = 1;
        if (o.e) {
          const q = io(clamp(0, 1, (p - .06 - o.d) / .4)), tx = o.e.a.x + (o.e.b.x - o.e.a.x) * o.f, ty = o.e.a.y + (o.e.b.y - o.e.a.y) * o.f;
          const bow = Math.sin(q * Math.PI) * o.arc * h * .34;
          x = sx + (tx - sx) * q + (L.tall ? bow : 0); y = sy + (ty - sy) * q + (L.tall ? 0 : bow);
          o.e.in += q > .985 ? 1 / perEdge : 0; al = 1 - clamp(0, 1, (q - .97) / .03) * .55;
          ctx.fillStyle = '#b3234c';
        } else {
          const q = io(clamp(0, 1, (p - .35 - o.d) / .4));
          x = sx + (L.bx + o.x2 * L.br - sx) * q; y = sy + (L.by + o.y2 * L.br - sy) * q; al = .85 - q * .25;
          ctx.fillStyle = o.lilac ? '#b793ae' : '#8c5c84';
        }
        ctx.globalAlpha = al; ctx.beginPath(); ctx.arc(x, y, o.z * u * 1.3, 0, 6.2832); ctx.fill();
      });
      // links appear once their grains have arrived
      ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#51244b'; ctx.lineWidth = 3.4 * u;
      nodes.forEach((o) => { o.on = 0; });
      edges.forEach((e) => {
        e.o = reduce ? e.in : (e.o || 0) + (e.in - (e.o || 0)) * .12 * k;
        e.a.on = Math.max(e.a.on, e.o); e.b.on = Math.max(e.b.on, e.o);
        if (e.o < .01) return;
        ctx.globalAlpha = e.o; ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
      });
      const A = nodes.get('230,234.6'), B = nodes.get('220,289.4');
      ctx.globalAlpha = Math.min(A.on, B.on); ctx.setLineDash([2 * u, 9 * u]); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.bezierCurveTo(A.x - 25 * L.k, A.y + 25 * L.k, B.x - 15 * L.k, B.y - 10 * L.k, B.x, B.y); ctx.stroke(); ctx.setLineDash([]);
      nodes.forEach((o) => {
        if (o.plain || o.on < .02) return;
        ctx.globalAlpha = 1; ctx.fillStyle = o.tip ? '#b3234c' : '#51244b';
        ctx.beginPath(); ctx.arc(o.x, o.y, (o.tip ? 10 : 4.6) * u * o.on, 0, 6.2832); ctx.fill();
      });
      ctx.globalAlpha = 1;
      labels[0].style.opacity = clamp(0, 1, (p - .6) / .2); labels[1].style.opacity = clamp(0, 1, (p - .8) / .15);
    }
    if (reduce) return;
    gsap.to(st, { p: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 72%', end: 'bottom 72%', scrub: .7 } });
    if (fine) {
      root.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; });
      root.addEventListener('pointerleave', () => { m.x = m.y = -999; });
    }
    VB.whileVisible(root, frame);
  }

  /* ---------- 7: lay the coating, and nothing can hold on ---------- */
  function coat() {
    const root = $('[data-coat]');
    const N = 90, c = new Float32Array(N).fill(reduce ? 1 : 0);
    let bugs = [], pacs = [];
    const surf = (x) => s.h * .7 + Math.sin(x / 130) * 9 + Math.sin(x / 47) * 3;
    const place = (b) => { b.state = 'swim'; b.free = 0; const x = b.hx * s.w; b.b = new VB.Swimmer(x + R(-60, 60), R(-60, s.h * .1), b.z); b.b.a = 1.57; };
    const s = VB.canvas($('canvas', root), (q) => {
      const n = Math.max(5, Math.round(q.w / 120));
      bugs = Array.from({ length: n }, (_, i) => ({ hx: (i + .5) / n, z: Math.max(.9, Math.min(1.35, q.w / 1000)), wait: 0 }));
      queueMicrotask(() => { bugs.forEach(place); if (reduce) { for (let i = 0; i < 150; i++) bugs.forEach((b) => b.b.step(b.hx * s.w + 90, s.h * .35, 1)); draw(0); } });
    });
    const mouse = { x: -1, y: 0, px: 0 };
    let used = 0;
    const lay = (x, amt) => { const i0 = (x / s.w) * (N - 1); for (let i = 0; i < N; i++) { const d = Math.abs(i - i0); if (d < 6) c[i] = Math.min(1, c[i] + amt * (1 - d / 6)); } };
    root.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; used = 7; });
    root.addEventListener('pointerleave', () => { mouse.x = -1; });

    function draw(t) {
      const { ctx, w, h } = s;
      ctx.clearRect(0, 0, w, h);
      // lining
      const cw = Math.max(54, w / 20);
      for (let x = -cw * .3; x < w; x += cw) {
        const y = surf(x + cw / 2) + 46;
        ctx.fillStyle = '#4b2146'; ctx.strokeStyle = 'rgba(183,147,174,.4)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(x + 2, y, cw - 4, h - y + 30, 14); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#22101f'; ctx.beginPath(); ctx.arc(x + cw / 2, y + 48, 8, 0, 6.3); ctx.fill();
      }
      // mucin
      ctx.beginPath(); ctx.moveTo(0, surf(0)); for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, surf(x)); ctx.lineTo(w, h * .7 + 52); ctx.lineTo(0, h * .7 + 52); ctx.closePath();
      ctx.fillStyle = 'rgba(217,195,226,.2)'; ctx.fill();
      // coating
      ctx.lineCap = 'round';
      for (let i = 0; i < N - 1; i++) {
        const a = (c[i] + c[i + 1]) / 2; if (a < .02) continue;
        const x1 = (i / (N - 1)) * w, x2 = ((i + 1) / (N - 1)) * w, y1 = surf(x1) - 3, y2 = surf(x2) - 3;
        ctx.strokeStyle = '#f2b5c9'; ctx.globalAlpha = a * .16; ctx.lineWidth = 26 * a; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.globalAlpha = a; ctx.lineWidth = 8 * a; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      pacs.forEach((p) => { ctx.globalAlpha = p.l; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill(); });
      ctx.globalAlpha = 1;
      bugs.forEach((b) => b.b && b.b.draw(ctx, clamp(0, 1, (b.b.p[0].y - 10) / 90) * (b.state === 'gone' ? Math.max(0, 1 - b.free / 190) : 1)));
      const g = ctx.createLinearGradient(0, h - 90, 0, h); g.addColorStop(0, 'rgba(34,16,31,0)'); g.addColorStop(1, '#22101f');
      ctx.fillStyle = g; ctx.fillRect(0, h - 90, w, 90);
    }
    if (reduce) return;

    VB.whileVisible(root, (t, k) => {
      used = Math.max(0, used - k / 60);
      let x = mouse.x, y = mouse.y;
      // nobody touching it: a slow pass does the demonstration
      if (x < 0 && !used) { x = (((t * .11) % 1.5) - .15) * s.w; y = s.h * .3; }
      if (x >= 0 && x <= s.w) {
        lay(x, .075 * k);
        if (Math.random() < .6 * k && pacs.length < 120) pacs.push({ x: x + R(-34, 34), y: Math.min(y, s.h * .55) + R(-14, 14), vy: 0, r: R(1.6, 3.8), l: 1, c: Math.random() > .35 ? '#fdfbfc' : '#f2b5c9' });
      }
      for (let i = 0; i < N; i++) c[i] = Math.max(0, c[i] - .0022 * k);
      pacs.forEach((p) => { p.vy += .16 * k; p.y += p.vy * k; if (p.y > surf(p.x)) p.l = 0; });
      pacs = pacs.filter((p) => p.l > 0);
      bugs.forEach((b) => {
        if (!b.b) return;
        const hx = b.hx * s.w, a = c[Math.round(b.hx * (N - 1))];
        if (b.state === 'swim') {
          b.b.sp = 1.5; b.b.step(hx, surf(hx) - 6, k, .06);
          if (a > .45) { b.state = 'gone'; b.free = 0; }
          else if (Math.hypot(hx - b.b.p[0].x, surf(hx) - 6 - b.b.p[0].y) < 12) b.state = 'hold';
        } else if (b.state === 'hold') {
          const p = b.b.p[0]; p.x += (hx - p.x) * .1 * k; p.y += (surf(hx) - 6 - p.y) * .1 * k;
          b.b.seed += .16 * k;
          // the tail stands up off the surface and sways
          b.b.p.forEach((q, i) => { if (!i) return; const l = i * b.b.gap; q.x += (p.x + Math.sin(b.b.seed * .5 + i * .5) * i * .9 - q.x) * .08 * k; q.y += (p.y - l * .95 - q.y) * .08 * k; });
          b.b.follow();
          if (a > .5) { b.state = 'gone'; b.free = 0; }
        } else {
          b.free += k; b.b.sp = 1.3 + b.free * .012;
          b.b.step(hx + 420, s.h * .12 + Math.sin(b.hx * 20) * 60, k, .022);
          if (b.free > 190 && a < .25) place(b);
        }
      });
      draw(t);
    });
  }

  /* ---------- dock ---------- */
  function dock() {
    const root = $('[data-dock]'), list = $('[data-dock-list]', root), btn = $('[data-dock-btn]', root);
    const chs = $$('[data-ch]');
    list.innerHTML = chs.map((c, i) => `<li><a href="#${c.id}"><span>${i + 1}</span>${c.dataset.ch}</a></li>`).join('');
    const links = $$('a', list), num = $('[data-dock-n]', root), name = $('[data-dock-name]', root), bar = $('[data-dock-bar]', root);
    const open = (o) => { root.classList.toggle('is-open', o); btn.setAttribute('aria-expanded', String(o)); };
    btn.addEventListener('click', () => open(!root.classList.contains('is-open')));
    list.addEventListener('click', () => open(false));
    document.addEventListener('click', (e) => { if (!root.contains(e.target)) open(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-open')) { open(false); btn.focus(); } });
    let cur = -1;
    const paint = () => {
      const mid = innerHeight * .5, r = chs.map((c) => c.getBoundingClientRect());
      const first = r[0].top, end = r[r.length - 1].bottom;
      const show = first < mid && end > mid;
      root.classList.toggle('is-in', show);
      root.inert = !show;
      if (!show) open(false);
      let i = 0; r.forEach((q, j) => { if (q.top < mid) i = j; });
      bar.style.transform = `scaleX(${clamp(0, 1, (mid - first) / (end - first))})`;
      if (i === cur) return;
      cur = i;
      num.textContent = i + 1; name.textContent = chs[i].dataset.ch;
      btn.setAttribute('aria-label', `Chapters. Now reading ${i + 1}: ${chs[i].dataset.ch}`);
      links.forEach((l, j) => (j === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
      if (!reduce) gsap.fromTo([num, name], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .6 });
    };
    window.addEventListener('scroll', paint, { passive: true });
    paint();
  }

  VB.onReady((intro) => [water, tummy, dish, flip, bog, bond, coat, dock].forEach((f) => { try { f(intro); } catch (e) { console.error(f.name, e); } }));
})();
