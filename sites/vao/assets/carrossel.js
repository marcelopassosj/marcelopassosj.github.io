// Carrossel contínuo da página de comunicação: rolagem com encaixe, botões e setas do teclado.
(() => {
  const t = document.querySelector('[data-ci]'); if (!t) return;
  const passo = () => t.querySelector('img').getBoundingClientRect().width;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ir = (d) => t.scrollBy({ left: d * passo(), behavior: reduz ? 'auto' : 'smooth' });
  document.querySelector('[data-ci-ant]').addEventListener('click', () => ir(-1));
  document.querySelector('[data-ci-prox]').addEventListener('click', () => ir(1));
  t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); } });
})();
