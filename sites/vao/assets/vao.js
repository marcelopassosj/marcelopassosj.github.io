// Revelação suave ao rolar. Sem JS (ou sem IntersectionObserver), o conteúdo já aparece.
(() => {
  const els = document.querySelectorAll('.rv, [data-processo]');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('visto')); return; }
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('visto'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  els.forEach((e) => io.observe(e));
  // rede de segurança: se algo ficar sem disparar (ex.: impressão, captura), mostra tudo
  setTimeout(() => els.forEach((e) => { const r = e.getBoundingClientRect(); if (r.top < innerHeight) e.classList.add('visto'); }), 2500);
})();
