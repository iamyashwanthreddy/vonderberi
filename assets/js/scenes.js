/* =========================================================
   Vondeberi: scenes used on more than one page
   ========================================================= */
(() => {
  const { gsap, VB } = window;
  if (!gsap || !VB) return;
  const { $, $$, svg, reduce } = VB;
  const R = gsap.utils.random;

  /* ---------- a drawn cranberry ---------- */
  VB.berry = (parent, r) => {
    const g = svg('g', {}, parent);
    const b = svg('g', {}, g);
    svg('circle', { r, fill: 'url(#g-berry)' }, b);
    svg('circle', { r, fill: 'url(#g-rim)' }, b);
    svg('ellipse', { cx: -r * .34, cy: -r * .42, rx: r * .42, ry: r * .26, fill: 'url(#g-shine)', transform: `rotate(-34 ${-r * .34} ${-r * .42})` }, b);
    // the dried blossom end
    const c = svg('g', { transform: `translate(${r * .55} ${-r * .5}) rotate(42) scale(${r / 30})` }, b);
    svg('ellipse', { rx: 5.2, ry: 3.6, fill: '#c98a78', opacity: .55 }, c);
    svg('ellipse', { rx: 3.7, ry: 2.4, fill: '#3a0a18' }, c);
    svg('path', { d: 'M-5 0L-2.4 0M5 0L2.4 0M0 -3.5L0 -1.4M0 3.5L0 1.4', stroke: '#e0b09c', 'stroke-width': .9, opacity: .7 }, c);
    return { g, b };
  };

  /* ---------- a swimmer: head chases a target, body follows (canvas) ---------- */
  VB.Swimmer = class {
    constructor(x, y, size = 1) {
      this.size = size; this.gap = 4.4 * size; this.a = R(0, 6.28); this.sp = R(.55, .9); this.seed = R(0, 100);
      this.p = Array.from({ length: 12 }, () => ({ x, y }));
    }
    step(tx, ty, k, pull = .03) {
      const h = this.p[0];
      const want = Math.atan2(ty - h.y, tx - h.x);
      this.a += Math.atan2(Math.sin(want - this.a), Math.cos(want - this.a)) * pull * k;
      this.seed += .22 * k;
      const wob = this.a + Math.sin(this.seed) * .5;
      h.x += Math.cos(wob) * this.sp * this.size * k;
      h.y += Math.sin(wob) * this.sp * this.size * k;
      this.follow();
    }
    follow() {
      for (let i = 1; i < this.p.length; i++) {
        const a = this.p[i - 1], b = this.p[i];
        const d = Math.atan2(b.y - a.y, b.x - a.x);
        b.x = a.x + Math.cos(d) * this.gap; b.y = a.y + Math.sin(d) * this.gap;
      }
    }
    draw(ctx, alpha = 1) {
      const p = this.p, s = this.size, body = 8;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.globalAlpha = alpha * .65; ctx.strokeStyle = '#f2b5c9'; ctx.lineWidth = 1.1 * s;
      const t = p[body - 1], u = p[body];
      const d = Math.atan2(u.y - t.y, u.x - t.x);
      for (let f = -1; f <= 1; f++) {
        ctx.beginPath(); ctx.moveTo(t.x, t.y);
        for (let i = 1; i <= 7; i++) {
          const l = i * 4 * s, o = Math.sin(this.seed * 1.5 + i * .9 + f) * 2.4 * s + f * i * 1.1 * s;
          ctx.lineTo(t.x + Math.cos(d) * l - Math.sin(d) * o, t.y + Math.sin(d) * l + Math.cos(d) * o);
        }
        ctx.stroke();
      }
      const line = (w, c) => {
        ctx.strokeStyle = c; ctx.lineWidth = w * s; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < body; i++) ctx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
        ctx.stroke();
      };
      ctx.globalAlpha = alpha; line(9.5, '#b3234c');
      ctx.globalAlpha = alpha * .5; line(3, '#f07a98');
      ctx.globalAlpha = 1;
    }
  };

  /* ---------- pack: TiltedCard (React Bits) on a CSS 3D box ---------- */
  function pack() {
    $$('[data-pack]').forEach((el) => {
      const box = $('[data-box]', el), sachet = $('[data-sachet]', el);
      const st = { trigger: el, start: 'top 78%', once: true };
      gsap.set(box, { rotationX: 6, rotationY: -24 });
      gsap.from(box, { rotationY: -110, y: 90, opacity: 0, duration: 1.9, scrollTrigger: st });
      gsap.from(sachet, { x: -120, rotation: -50, opacity: 0, duration: 1.7, delay: .25, scrollTrigger: st });
      gsap.to($('.pack__float', el), { y: -12, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.fromTo($('[data-shine]', el), { xPercent: -10 }, { xPercent: 240, duration: 2, ease: 'sine.inOut', repeat: -1, repeatDelay: 4 });
      if (!VB.fine) return;
      const ry = gsap.quickTo(box, 'rotationY', { duration: 1.1, ease: 'power3' }), rx = gsap.quickTo(box, 'rotationX', { duration: 1.1, ease: 'power3' });
      const sx = gsap.quickTo(sachet, 'xPercent', { duration: 1.4, ease: 'power3' }), sy = gsap.quickTo(sachet, 'yPercent', { duration: 1.4, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        ry(-24 + nx * 44); rx(6 - ny * 22); sx(nx * -26); sy(ny * -20);
      });
      el.addEventListener('pointerleave', () => { ry(-24); rx(6); sx(0); sy(0); });
    });
  }

  /* ---------- one sachet, one glass of water (loop) ---------- */
  function glass() {
    $$('[data-glass]').forEach((el) => {
      const ticks = VB.ticks($('[data-gl-ticks]', el), 250, 240, 160, 8, 1.2);
      const list = document.querySelector('[data-glass-steps]');
      const set = (i) => list && $$('li', list).forEach((s, j) => s.classList.toggle('is-on', i === j));
      const sachet = $('[data-gl-sachet]', el), tear = $('[data-gl-tear]', el), tint = $('[data-gl-tint]', el);
      gsap.set(sachet, { x: 325, y: 26, rotation: 16, transformOrigin: '50% 50%' });
      if (reduce) return;
      list && list.classList.add('is-timed');
      const grains = Array.from({ length: 40 }, (_, i) => svg('circle', { r: R(1.2, 2.6), fill: i % 2 ? '#f2b5c9' : '#d9c3e2', opacity: 0 }, $('[data-gl-grains]', el)));
      const bubbles = Array.from({ length: 14 }, () => svg('circle', { cx: R(202, 298), cy: 340, r: R(1.2, 3.4), opacity: 0 }, $('[data-gl-bubbles]', el)));
      const wave = ['M170 190C200 184 230 196 250 190S300 184 330 190V360H170Z', 'M170 190C200 196 230 184 250 190S300 196 330 190V360H170Z'];
      $$('[data-gl-water], [data-gl-tint]', el).forEach((w) => gsap.fromTo(w, { attr: { d: wave[0] } }, { attr: { d: wave[1] }, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));

      const tl = gsap.timeline({ repeat: -1, repeatDelay: .8, paused: true, defaults: { ease: 'sine.inOut' } });
      tl.call(set, [0]).set(ticks, { opacity: .2 }).set(tint, { attr: { 'fill-opacity': 0 } }).set(tear, { x: 0, y: 0, rotation: 0, opacity: 1 })
        .fromTo(sachet, { x: 325, y: 26, rotation: 16, opacity: 0 }, { x: 318, y: 20, rotation: 8, opacity: 1, duration: 1 })
        .to(tear, { x: 26, y: -20, rotation: 44, opacity: 0, duration: .8, ease: 'power2.out' }, '+=.3')
        .call(set, [1], '+=.2')
        .to(sachet, { x: 226, y: 4, rotation: 156, duration: 1.4, ease: 'power2.inOut' })
        .addLabel('pour');
      grains.forEach((g) => tl.fromTo(g, { x: 256 + R(-6, 6), y: 112, opacity: 1 }, { x: 250 + R(-46, 46), y: R(205, 335), opacity: 0, duration: R(.9, 1.4), ease: 'power1.in' }, 'pour+=' + R(0, 1.2)));
      tl.to(tint, { attr: { 'fill-opacity': .55 }, duration: 2 }, 'pour+=.5')
        .to(ticks, { opacity: 1, duration: .1, stagger: 1.7 / 36, ease: 'none' }, 'pour+=.3')
        .to(sachet, { x: 325, y: 26, opacity: 0, duration: 1.1, ease: 'power2.inOut' }, 'pour+=1.5')
        .to($$('[data-gl-swirl] ellipse', el), { attr: { rx: (i) => [18, 12, 7][i] }, duration: .6, yoyo: true, repeat: 3, stagger: .12 }, 'pour+=1.7')
        .call(set, [2], 'pour+=2.4');
      bubbles.forEach((b) => tl.fromTo(b, { attr: { cy: R(320, 345) }, opacity: .8 }, { attr: { cy: R(198, 225) }, opacity: 0, duration: R(1.5, 2.3), ease: 'sine.in' }, 'pour+=' + R(1.8, 3)));
      tl.to({}, { duration: 1.2 });
      ScrollTrigger.create({ trigger: el, start: 'top 90%', end: 'bottom top', onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
    });
  }

  VB.onReady(() => { if (!reduce) pack(); glass(); });
})();
