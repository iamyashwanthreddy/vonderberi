/* HCP portal: declaration gate. Works even if the motion scripts fail to load. */
(() => {
  const gate = document.querySelector('[data-gate]');
  const ok = gate.querySelector('[data-gate-ok]');
  const rest = [...document.querySelectorAll('main, .ftr, .hdr, .skip')];
  try { if (sessionStorage.getItem('vb-hcp') === '1') return; } catch (e) {}
  const lenis = () => window.VB && VB.lenis;
  gate.hidden = false;
  rest.forEach((n) => { n.inert = true; });
  document.documentElement.style.overflow = 'hidden';
  // the loader restarts scrolling when it ends, so hold it again afterwards
  if (window.VB) VB.onReady((intro) => intro.then(() => setTimeout(() => { if (!gate.hidden) { lenis() && lenis().stop(); ok.focus({ preventScroll: true }); } }, 700)));
  const close = () => {
    gate.hidden = true;
    rest.forEach((n) => { n.inert = false; });
    document.documentElement.style.overflow = '';
    lenis() && lenis().start();
  };
  ok.addEventListener('click', () => {
    try { sessionStorage.setItem('vb-hcp', '1'); } catch (e) {}
    if (window.gsap && window.VB && !VB.reduce) gsap.to(gate, { opacity: 0, duration: .5, ease: 'power2.inOut', onComplete: close });
    else close();
  });
})();
