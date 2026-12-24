/* =========================================================
   Vondeberi — interactive storybook
   Full-screen chapters with a 3D page-flip, a persistent
   chapter rail, and a small looping 2D scene per chapter.
   ========================================================= */
(() => {
  const { gsap, VB } = window;
  if (!gsap || !VB) return;
  const R = gsap.utils.random;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const pages = $$('.bpage');
  const railLinks = $$('[data-go]');
  const hdr = $('[data-hdr]');
  const countLabel = $('[data-count-label]');
  const prog = $('[data-prog]');
  const prevBtn = $('[data-prev]');
  const nextBtn = $('[data-next-btn]');
  const rail = $('[data-rail]');
  const N = pages.length;
  let cur = 0;
  let busy = false;

  // add a shade layer to each page (shadow cast by the turning leaf)
  pages.forEach((p) => { const s = document.createElement('i'); s.className = 'bpage__shade'; p.appendChild(s); });

  /* ---------- page-curl geometry ----------
     The turning leaf is folded along the perpendicular bisector of its
     bottom-right corner C0 and the dragged corner P. The part beyond the fold
     is reflected over the line and drawn as the paper back of the page. */
  const bookEl = $('.book__pages');
  const flapWrap = document.createElement('div');
  flapWrap.className = 'flip-flap-wrap';
  flapWrap.innerHTML = '<div class="flip-flap"><i class="flip-flap__grain"></i></div>';
  bookEl.appendChild(flapWrap);
  const flap = flapWrap.firstChild;

  // keep the part of a polygon where side(x, y) >= 0 (one Sutherland–Hodgman pass)
  function clipHalf(poly, side) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const sa = side(a), sb = side(b);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) {
        const k = sa / (sa - sb);
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
    }
    return out;
  }
  const toClip = (poly) => poly.length ? 'polygon(' + poly.map((p) => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')' : 'polygon(0 0,0 0,0 0)';

  // gradient helper: stops given as [distance from fold along n (px), colour]
  function foldGradient(W, H, M, n, stops) {
    const ang = Math.atan2(n[0], -n[1]);
    const L = Math.abs(W * Math.sin(ang)) + Math.abs(H * Math.cos(ang));
    const s0 = (M[0] - W / 2) * n[0] + (M[1] - H / 2) * n[1] + L / 2;
    return 'linear-gradient(' + (ang * 180 / Math.PI).toFixed(2) + 'deg,' +
      stops.map(([d, c]) => c + ' ' + (s0 + d).toFixed(1) + 'px').join(',') + ')';
  }

  // render a curl at progress t (0 = flat, 1 = fully turned) of `top` over `under`
  function curl(t, top, under) {
    const W = bookEl.clientWidth, H = bookEl.clientHeight;
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const shade = $('.bpage__shade', under);
    if (t <= 0.001) {
      top.style.clipPath = ''; flapWrap.style.visibility = 'hidden'; shade.style.opacity = 0;
      return;
    }
    const lift = Math.min(H * 0.32, W * 0.22) * Math.sin(Math.PI * Math.min(t, 1));
    const C0 = [W, H];
    const P = [W - 2.04 * W * t, H - lift];
    const dx = C0[0] - P[0], dy = C0[1] - P[1];
    const len = Math.hypot(dx, dy) || 1;
    const n = [dx / len, dy / len];                  // points toward the folded side
    const M = [(C0[0] + P[0]) / 2, (C0[1] + P[1]) / 2];
    const D = len / 2;                                // reach of the flap from the fold
    const side = (q) => (q[0] - M[0]) * n[0] + (q[1] - M[1]) * n[1];

    // 1. the still-flat part of the leaf
    top.style.clipPath = toClip(clipHalf(rect, (q) => -side(q)));

    // 2. the folded flap: reflect the folded region across the fold line
    const folded = clipHalf(rect, side);
    const a = 1 - 2 * n[0] * n[0], b = -2 * n[0] * n[1], d = 1 - 2 * n[1] * n[1];
    const k = 2 * (M[0] * n[0] + M[1] * n[1]);
    flap.style.transform = `matrix(${a},${b},${b},${d},${k * n[0]},${k * n[1]})`;
    flap.style.clipPath = toClip(folded);
    const w = Math.max(D, 1);
    flap.style.backgroundImage = foldGradient(W, H, M, n, [
      [0, 'rgba(24,8,22,.34)'],
      [w * .06, 'rgba(24,8,22,.12)'],
      [w * .22, 'rgba(255,255,255,.28)'],
      [w * .5, 'rgba(255,255,255,.06)'],
      [w * .85, 'rgba(24,8,22,.10)'],
      [w, 'rgba(24,8,22,.22)'],
    ]);
    flapWrap.style.visibility = 'visible';

    // 3. shadow the lifted leaf casts onto the page underneath
    const spread = Math.min(Math.max(D * .55, 30), 220);
    const fade = Math.min(1, t * 6, (1 - t) * 4 + .15);
    shade.style.background = foldGradient(W, H, M, n, [
      [0, 'rgba(20,6,18,.55)'],
      [spread * .25, 'rgba(20,6,18,.32)'],
      [spread, 'rgba(20,6,18,0)'],
    ]);
    shade.style.opacity = fade;
  }

  /* ---------- per-chapter scenes ---------- */
  const scenes = {};
  const loop = (fn) => { const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'sine.inOut' } }); fn(tl); return tl; };

  scenes[1] = (() => {
    const v = $('[data-scene="1"]');
    const kb = gsap.fromTo($('img', v), { scale: 1.18 }, { scale: 1.02, duration: 14, ease: 'none', paused: true, repeat: -1, yoyo: true });
    const tl = loop((t) => {
      t.set('[data-s1-seal]', { opacity: 0, scale: .6, svgOrigin: '200 200' })
        .set('[data-s1-berry]', { opacity: 1, scale: 1, svgOrigin: '200 200' })
        .fromTo('[data-s1-berry]', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: 'expo.out' })
        .to('[data-s1-berry]', { y: -8, duration: 1.4, yoyo: true, repeat: 1 })
        .to('[data-s1-berry]', { scale: .4, opacity: 0, duration: 1, ease: 'power2.in' })
        .to('[data-s1-seal]', { opacity: 1, scale: 1, duration: 1.2, ease: 'back.out(1.6)' }, '-=.3')
        .to('[data-s1-seal]', { rotation: 8, duration: 1.4, yoyo: true, repeat: 1 })
        .to('[data-s1-seal]', { opacity: 0, scale: .8, duration: .8 }, '+=.4');
    });
    gsap.to('[data-s1-ring]', { rotation: 360, svgOrigin: '200 200', duration: 40, repeat: -1, ease: 'none' });
    return { play() { kb.play(); tl.play(0); }, pause() { kb.pause(); tl.pause(); } };
  })();

  scenes[2] = (() => {
    const bug = $('[data-s2-bug]');
    const a = 'M18 0 c 5 -4, 9 4, 14 0 s 9 4, 14 0', b = 'M18 0 c 5 4, 9 -4, 14 0 s 9 -4, 14 0';
    const flag = gsap.fromTo('[data-s2-flag]', { attr: { d: a } }, { attr: { d: b }, duration: .35, yoyo: true, repeat: -1, paused: true, ease: 'sine.inOut' });
    const tl = loop((t) => {
      t.fromTo(bug, { x: 200, y: 230, rotation: -10 }, { x: 170, y: 190, rotation: -40, duration: 3 })
        .to(bug, { x: 230, y: 150, rotation: 20, duration: 3.4 })
        .to(bug, { x: 250, y: 240, rotation: 80, duration: 3.2 })
        .to(bug, { x: 200, y: 230, rotation: -10, duration: 3 });
    });
    const halo = gsap.fromTo('[data-s2-halo]', { scale: .8, opacity: .25, transformOrigin: '50% 50%' }, { scale: 1.25, opacity: .6, duration: 1.8, yoyo: true, repeat: -1, paused: true, ease: 'sine.inOut' });
    return { play() { flag.play(); halo.play(); tl.play(); }, pause() { flag.pause(); halo.pause(); tl.pause(); } };
  })();

  scenes[3] = (() => {
    const label = $('[data-s3-label]');
    const tl = loop((t) => {
      t.set('[data-s3-saw]', { rotation: 0, svgOrigin: '200 280' })
        .to('[data-s3-saw]', { rotation: -6, duration: 2.4 })
        .call(() => { label.textContent = 'HOMEOSTASIS'; })
        .to('[data-s3-bad] circle', { scale: 1.5, transformOrigin: '50% 50%', duration: 1.4, stagger: .2 }, '+=.6')
        .to('[data-s3-saw]', { rotation: 7, duration: 2.6 }, '<')
        .call(() => { label.textContent = 'DYSBIOSIS'; })
        .to('[data-s3-bad] circle', { scale: 1, duration: 1.4 }, '+=.8')
        .to('[data-s3-saw]', { rotation: 0, duration: 2.4 }, '<');
    });
    const flow = gsap.fromTo('[data-s3-flow] circle', { attr: { cy: 210 }, opacity: 0 }, { attr: { cy: 160 }, opacity: 1, duration: 1.8, stagger: { each: .6, repeat: -1 }, ease: 'sine.inOut', paused: true });
    return { play() { tl.play(); flow.play(); }, pause() { tl.pause(); flow.pause(); } };
  })();

  scenes[4] = (() => {
    const tl = loop((t) => {
      t.fromTo('[data-s4-bar]', { attr: { width: 40 } }, { attr: { width: 230 }, duration: 3.2, ease: 'power2.inOut' })
        .to('[data-s4-bar]', { attr: { width: 40 }, duration: 2.4, ease: 'power2.inOut' }, '+=1');
    });
    const pills = $$('[data-s4-pills] > g').map((g, i) => gsap.to(g, { y: i % 2 ? 12 : -12, duration: 2.4 + i * .5, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true }));
    return { play() { tl.play(); pills.forEach((p) => p.play()); }, pause() { tl.pause(); pills.forEach((p) => p.pause()); } };
  })();

  scenes[5] = (() => {
    const v = $('[data-scene="5"]');
    const kb = gsap.fromTo($('img', v), { scale: 1.2, xPercent: -3 }, { scale: 1.04, xPercent: 3, duration: 16, ease: 'none', paused: true, repeat: -1, yoyo: true });
    const box = $('[data-s5-bubbles]', v);
    const tweens = [];
    for (let i = 0; i < 14; i++) {
      const s = document.createElementNS(NS, 'svg');
      const size = R(16, 40);
      s.setAttribute('viewBox', '-50 -50 100 100'); s.setAttribute('width', size); s.setAttribute('height', size);
      s.innerHTML = '<circle r="46" fill="url(#g-berry)"/><ellipse cx="-16" cy="-18" rx="13" ry="7" fill="#fff" opacity=".35" transform="rotate(-32 -16 -18)"/>';
      Object.assign(s.style, { position: 'absolute', left: R(5, 95) + '%', top: '100%', filter: 'drop-shadow(0 6px 12px rgba(23,9,21,.4))' });
      box.appendChild(s);
      tweens.push(gsap.fromTo(s, { y: 0, opacity: 0 }, { y: () => -(v.offsetHeight * R(.35, .8)), opacity: 1, rotation: R(-60, 60), duration: R(7, 12), repeat: -1, delay: R(0, 8), ease: 'sine.out', paused: true }));
    }
    const chips = $$('.vis-chip', v).map((c, i) => gsap.to(c, { y: i % 2 ? 8 : -8, duration: 2.6 + i * .3, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true }));
    return { play() { kb.play(); tweens.forEach((t) => t.play()); chips.forEach((c) => c.play()); }, pause() { kb.pause(); tweens.forEach((t) => t.pause()); chips.forEach((c) => c.pause()); } };
  })();

  scenes[6] = (() => {
    const v = $('[data-scene="6"]');
    const paths = $$('[data-s6-mol] path', v);
    paths.forEach((p) => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    const kb = gsap.fromTo($('img', v), { scale: 1.15 }, { scale: 1.02, duration: 14, ease: 'none', paused: true, repeat: -1, yoyo: true });
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.5 });
    tl.set('[data-s6-atoms] circle', { scale: 0, transformOrigin: '50% 50%' })
      .to(paths, { strokeDashoffset: 0, duration: 1.4, stagger: .18, ease: 'power2.inOut' })
      .to('[data-s6-atoms] circle', { scale: 1, duration: .8, stagger: .1, ease: 'back.out(2.5)' }, '-=.5')
      .to({}, { duration: 3 })
      .to(paths, { strokeDashoffset: (i, p) => -p.getTotalLength(), duration: 1.2, stagger: .08, ease: 'power2.inOut' })
      .to('[data-s6-atoms] circle', { scale: 0, duration: .5 }, '<');
    return { play() { kb.play(); tl.play(0); }, pause() { kb.pause(); tl.pause(); } };
  })();

  scenes[7] = (() => {
    const g = $('[data-s7-bugs]');
    const bugs = [70, 170, 280].map((x) => {
      const b = document.createElementNS(NS, 'g');
      b.innerHTML = '<path d="M18 0 c 5 -4, 9 4, 14 0 s 9 4, 14 0" fill="none" stroke="#f2b5c9" stroke-width="1.6" stroke-linecap="round"/><path d="M-20 0 C -12 -9, -4 9, 4 0 S 14 -8, 20 0" fill="none" stroke="#f8eef3" stroke-width="9" stroke-linecap="round"/>';
      g.appendChild(b);
      gsap.set(b, { x, y: 80, rotation: -90, transformOrigin: '50% 50%' });
      return { b, x };
    });
    const coat = $('[data-s7-coat]');
    const L = coat.getTotalLength();
    gsap.set(coat, { strokeDasharray: L, strokeDashoffset: L });
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: .8, defaults: { ease: 'sine.inOut' } });
    tl.set(bugs.map((o) => o.b), { opacity: 1 })
      .set(coat, { strokeDashoffset: L });
    bugs.forEach((o, i) => tl.fromTo(o.b, { x: o.x, y: 60, rotation: -60 }, { y: 236, rotation: -90, duration: 2, ease: 'power2.out' }, i * .25));
    tl.to(coat, { strokeDashoffset: 0, duration: 2, ease: 'power1.inOut' }, '+=.4');
    bugs.forEach((o, i) => tl.to(o.b, { x: o.x + R(140, 260), y: R(20, 120), rotation: R(-40, 40), opacity: 0, duration: 2.4, ease: 'power1.in' }, '-=' + (i ? 2.2 : .6)));
    tl.to({}, { duration: .6 });
    return { play() { tl.play(0); }, pause() { tl.pause(); } };
  })();

  scenes[8] = (() => {
    const box = $('[data-s8-box]');
    gsap.set(box, { rotationY: -26, rotationX: 6 });
    const f = gsap.to(box, { rotationY: 14, y: -12, duration: 4, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true });
    const shine = gsap.fromTo('[data-s8-shine]', { xPercent: -120 }, { xPercent: 120, duration: 2, repeat: -1, repeatDelay: 2.4, ease: 'sine.inOut', paused: true });
    return { play() { f.play(); shine.play(); }, pause() { f.pause(); shine.pause(); } };
  })();

  scenes[9] = (() => {
    const books = $$('[data-s9-books] > g');
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 2 });
    tl.from(books, { y: -260, opacity: 0, duration: 1.4, stagger: .25, ease: 'bounce.out' })
      .to(books[2], { rotation: 8, svgOrigin: '340 300', duration: 1, ease: 'sine.inOut' }, '+=.6')
      .to({}, { duration: 3 })
      .to(books, { opacity: 0, y: 20, duration: .8, stagger: .1 })
      .set(books[2], { rotation: 0 });
    return { play() { tl.play(0); }, pause() { tl.pause(); } };
  })();

  scenes[10] = (() => {
    const swirl = gsap.to('[data-s10-swirl] ellipse', { scaleX: .45, svgOrigin: '200 245', duration: .9, yoyo: true, repeat: -1, stagger: .15, ease: 'sine.inOut', paused: true });
    const bub = gsap.fromTo('[data-s10-bubbles] circle', { attr: { cy: 305 }, opacity: .8 }, { attr: { cy: 170 }, opacity: 0, duration: 2.6, stagger: { each: .5, repeat: -1 }, ease: 'sine.in', paused: true });
    return { play() { swirl.play(); bub.play(); }, pause() { swirl.pause(); bub.pause(); } };
  })();

  /* ---------- page state ---------- */
  const isDark = (p) => p.classList.contains('bpage--dark');
  function ui(i) {
    railLinks.forEach((a, j) => a.classList.toggle('is-on', j === i));
    countLabel.textContent = String(i + 1).padStart(2, '0') + ' / ' + N;
    gsap.to(prog, { scaleX: (i + 1) / N, duration: 1.2, ease: 'expo.out' });
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === N - 1;
    history.replaceState(null, '', '#' + (i + 1));
    document.title = pages[i].getAttribute('aria-label') + ' — Vondeberi Storybook';
  }
  function intro(p) {
    const items = $$('[data-in]', p);
    gsap.fromTo(items, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, stagger: .08, ease: 'expo.out', delay: .1, overwrite: true });
    gsap.fromTo($$('.vis-chip', p), { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.2, stagger: .12, delay: .4, ease: 'back.out(1.6)' });
    const s = scenes[pages.indexOf(p) + 1];
    if (s && !VB.reduce) s.play();
    const t = $('.bpage__text', p); t && (t.scrollTop = 0);
  }

  function go(n) {
    if (busy || n === cur || n < 0 || n >= N) return;
    busy = true;
    const from = pages[cur];
    const to = pages[n];
    const fwd = n > cur;
    const prevScene = scenes[cur + 1];
    setRail(false);

    if (VB.reduce) {
      from.classList.remove('is-active'); to.classList.add('is-active');
      cur = n; ui(n); intro(to); prevScene && prevScene.pause(); busy = false; return;
    }

    // forward: the current leaf curls away to reveal the next page.
    // back: the previous leaf uncurls back over the current page.
    const top = fwd ? from : to;
    const under = fwd ? to : from;
    gsap.set(under, { visibility: 'visible', zIndex: 2 });
    gsap.set(top, { visibility: 'visible', zIndex: 3 });
    flap.style.backgroundColor = getComputedStyle(top).backgroundColor;
    flap.classList.toggle('is-dark', top.classList.contains('bpage--dark'));
    gsap.set($$('[data-in]', to), { opacity: 0 });
    const state = { t: fwd ? 0 : 1 };
    curl(state.t, top, under);
    const tl = gsap.timeline({
      onComplete: () => {
        top.style.clipPath = '';
        flapWrap.style.visibility = 'hidden';
        $$('.bpage__shade').forEach((s) => { s.style.opacity = 0; });
        from.classList.remove('is-active');
        gsap.set([from, to], { clearProps: 'visibility,zIndex' });
        to.classList.add('is-active');
        prevScene && prevScene.pause();
        busy = false;
      },
    });
    tl.to(state, {
      t: fwd ? 1 : 0,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: () => curl(state.t, top, under),
    }, 0);
    tl.call(() => intro(to), null, fwd ? .6 : .3);
    hdr && hdr.classList.toggle('on-dark', false);
    cur = n;
    ui(n);
  }

  /* ---------- input ---------- */
  railLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(+a.dataset.go); }));
  prevBtn.addEventListener('click', () => go(cur - 1));
  nextBtn.addEventListener('click', () => go(cur + 1));
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => go(cur + 1)));
  const railBtn = $('[data-rail-toggle]');
  const setRail = (open) => { rail.classList.toggle('is-open', open); railBtn && railBtn.setAttribute('aria-expanded', open); };
  railBtn && railBtn.addEventListener('click', () => setRail(!rail.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (rail.classList.contains('is-open') && !e.target.closest('[data-rail], [data-rail-toggle]')) setRail(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setRail(false); });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
    if (e.key === 'Home') go(0);
    if (e.key === 'End') go(N - 1);
  });

  let acc = 0, accT;
  window.addEventListener('wheel', (e) => {
    // let a long text column scroll first
    const t = e.target.closest('.bpage__text');
    if (t && t.scrollHeight > t.clientHeight + 4) {
      const atTop = t.scrollTop <= 0, atEnd = t.scrollTop + t.clientHeight >= t.scrollHeight - 2;
      if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
    }
    e.preventDefault();
    if (busy) return;
    acc += e.deltaY;
    clearTimeout(accT); accT = setTimeout(() => (acc = 0), 220);
    if (acc > 70) { acc = 0; go(cur + 1); } else if (acc < -70) { acc = 0; go(cur - 1); }
  }, { passive: false });

  let sx = 0, sy = 0;
  window.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? cur + 1 : cur - 1);
  }, { passive: true });

  /* ---------- start ---------- */
  const fromHash = Math.min(N, Math.max(1, parseInt(location.hash.slice(1), 10) || 1)) - 1;
  cur = fromHash;
  pages[cur].classList.add('is-active');
  ui(cur);
  VB.onReady(() => {
    gsap.from('.rail li', { x: -30, opacity: 0, duration: 1.2, stagger: .05, ease: 'expo.out' });
    gsap.fromTo(pages[cur], { scale: .96, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'expo.out', clearProps: 'transform,opacity' });
    intro(pages[cur]);
    const hint = $('[data-hint]');
    hint && gsap.to(hint, { opacity: 0, delay: 6, duration: 1.2 });
  });
})();
