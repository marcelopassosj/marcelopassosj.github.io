// Motion demonstrativo (5 s): roda uma vez quando aparece na tela e para no quadro final. Replay pelo botão.
(() => {
  const m = document.querySelector('[data-motion]'); const b = document.querySelector('[data-replay]'); if (!m || !b) return;
  const tocar = () => { m.classList.remove('rodando'); void m.offsetWidth; m.classList.add('rodando'); };
  b.addEventListener('click', tocar);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return; // fica no quadro final
  const io = new IntersectionObserver((ents) => { if (ents.some((e) => e.isIntersecting)) { io.disconnect(); tocar(); } }, { threshold: 0.5 });
  io.observe(m);
})();
