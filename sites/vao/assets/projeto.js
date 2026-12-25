// Páginas de projeto: pontos explicativos, comparação antes/depois e galeria em tela cheia.
// Tudo funciona por clique, toque e teclado. Sem JS, as imagens, a lista de explicações e a galeria continuam visíveis.
(() => {
  const celular = matchMedia('(max-width: 700px)');

  // ---------- pontos explicativos ----------
  const anot = document.querySelector('[data-anot]');
  if (anot) {
    const pop = anot.querySelector('[data-pop]'), titulo = pop.querySelector('h3'), texto = pop.querySelector('p');
    const pontos = [...anot.querySelectorAll('[data-ponto]')];
    let aberto = null;
    const fechar = (devolver = true) => {
      if (!aberto) return;
      aberto.setAttribute('aria-expanded', 'false'); anot.querySelectorAll('.anot-area.ativa, .anot-lista li.ativo').forEach((e) => e.classList.remove('ativa', 'ativo'));
      pop.hidden = true; const b = aberto; aberto = null; if (devolver) b.focus();
    };
    const abrir = (b) => {
      const n = b.dataset.ponto, item = document.getElementById('anot-' + n);
      if (aberto === b) { fechar(); return; }
      fechar(false); aberto = b; b.setAttribute('aria-expanded', 'true');
      anot.querySelector(`[data-area="${n}"]`).classList.add('ativa'); item.classList.add('ativo');
      if (celular.matches) { item.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
      titulo.textContent = item.querySelector('h3').textContent; texto.textContent = item.querySelector('p').textContent;
      pop.hidden = false;
      // posiciona perto do ponto, sem sair da imagem
      const caixa = anot.querySelector('.anot-img').getBoundingClientRect(), r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      let x = r.left - caixa.left + r.width / 2 - w / 2, y = r.top - caixa.top - h - 14;
      if (y < 8) y = r.bottom - caixa.top + 14;
      x = Math.max(8, Math.min(caixa.width - w - 8, x)); y = Math.max(8, Math.min(caixa.height - h - 8, y));
      pop.style.left = x + 'px'; pop.style.top = y + 'px';
      titulo.focus();
    };
    pontos.forEach((b) => b.addEventListener('click', () => abrir(b)));
    pop.querySelector('[data-fechar]').addEventListener('click', () => fechar());
    anot.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aberto) { e.preventDefault(); fechar(); } });
    document.addEventListener('click', (e) => { if (aberto && !celular.matches && !pop.contains(e.target) && !e.target.closest('[data-ponto]')) fechar(false); });
    celular.addEventListener('change', () => fechar(false));
  }

  // ---------- comparação antes/depois ----------
  const comp = document.querySelector('[data-comp]');
  if (comp) {
    const range = comp.querySelector('[data-comp-range]');
    const texto = (v) => (v >= 98 ? 'Só a hipótese de antes' : v <= 2 ? 'Só a proposta' : `${v}% antes, ${100 - v}% depois`);
    const por = (v) => { v = Math.max(0, Math.min(100, Math.round(v))); range.value = v; comp.style.setProperty('--pos', v + '%'); range.setAttribute('aria-valuetext', texto(v)); };
    range.addEventListener('input', () => por(range.value));
    document.querySelectorAll('[data-comp-ir]').forEach((b) => b.addEventListener('click', () => por(Number(b.dataset.compIr))));
    por(50);
    // indicação inicial discreta: a alça pulsa uma vez quando aparece (sem movimento com "reduzir movimento")
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); comp.classList.add('dica'); } }, { threshold: 0.6 });
      io.observe(comp);
    }
  }

  // ---------- galeria em tela cheia ----------
  const gal = document.querySelector('[data-galeria]');
  if (gal) {
    const dados = JSON.parse(gal.querySelector('[data-gal-dados]').textContent);
    const lb = gal.querySelector('[data-lb]');
    if (!lb || typeof lb.showModal !== 'function') return; // sem <dialog>: as imagens seguem visíveis na página
    const im = lb.querySelector('[data-lb-img]'), leg = lb.querySelector('[data-lb-leg]'), cont = lb.querySelector('[data-lb-cont]');
    const ant = lb.querySelector('[data-lb-ant]'), prox = lb.querySelector('[data-lb-prox]');
    let atual = 0, origem = null;
    const mostrar = (i) => {
      atual = (i + dados.length) % dados.length; const d = dados[atual];
      im.src = d.src; im.alt = d.alt; leg.textContent = d.leg; cont.textContent = `Imagem ${atual + 1} de ${dados.length}`;
      ant.hidden = prox.hidden = dados.length < 2;
    };
    gal.querySelectorAll('[data-gal-i]').forEach((b) => b.addEventListener('click', () => { origem = b; mostrar(Number(b.dataset.galI)); lb.showModal(); lb.querySelector('[data-lb-fechar]').focus(); }));
    ant.addEventListener('click', () => mostrar(atual - 1)); prox.addEventListener('click', () => mostrar(atual + 1));
    lb.querySelector('[data-lb-fechar]').addEventListener('click', () => lb.close());
    lb.addEventListener('close', () => { if (origem) origem.focus(); });
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' && dados.length > 1) mostrar(atual - 1); if (e.key === 'ArrowRight' && dados.length > 1) mostrar(atual + 1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); }); // clique no fundo fecha
    // deslizar no celular
    let x0 = null;
    lb.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    lb.addEventListener('pointerup', (e) => { if (x0 === null || dados.length < 2) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1)); });
  }
})();
