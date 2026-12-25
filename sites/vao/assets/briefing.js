// Briefing demonstrativo: três passos, validação e resumo copiável. Nada é enviado.
(() => {
  const form = document.querySelector('[data-briefing]'); if (!form) return;
  const passos = [...form.querySelectorAll('[data-passo]')];
  const inds = [...form.querySelectorAll('[data-passo-ind]')];
  const bVoltar = form.querySelector('[data-voltar]'); const bAvancar = form.querySelector('[data-avancar]'); const bRecomecar = form.querySelector('[data-recomecar]');
  const resumo = form.querySelector('#resumo'); const copiado = form.querySelector('[data-copiado]');
  let atual = 1;

  // vindo de uma página de projeto: pré-marca o tema daquele estudo
  const PRE = { brisa: ['Sala de estar e jantar', 'Circular melhor'], terra: ['Sala de convivência', 'Ter mais lugar para guardar'], pausa: ['Quarto', 'Usar o ambiente para mais de uma coisa'] };
  const pre = PRE[new URLSearchParams(location.search).get('projeto')];
  if (pre) { const a = form.querySelector(`input[name=ambiente][value="${pre[0]}"]`); const o = form.querySelector(`input[name=objetivo][value="${pre[1]}"]`); if (a) a.checked = true; if (o) o.checked = true; }

  // preferências vindas do 3D (?acab=…&luz=…): só valores conhecidos; mudam e se limpam aqui mesmo
  const ACAB = { cal: 'parede em cal clara', argila: 'parede em argila', ripado: 'parede com ripado de freijó' };
  const LUZ = { dia: 'luz de dia', tarde: 'luz de fim de tarde' };
  const qs = new URLSearchParams(location.search);
  const caixa = form.querySelector('[data-pref]'), sAcab = form.querySelector('[data-pref-acab]'), sLuz = form.querySelector('[data-pref-luz]');
  let pref = ACAB[qs.get('acab')] ? { acab: qs.get('acab'), luz: LUZ[qs.get('luz')] ? qs.get('luz') : 'dia' } : null;
  const mostrarPref = () => {
    caixa.hidden = !pref; if (!pref) return;
    sAcab.value = pref.acab; sLuz.value = pref.luz;
  };
  sAcab.addEventListener('change', () => { pref.acab = sAcab.value; if (atual === 3) resumo.value = montarResumo(); });
  sLuz.addEventListener('change', () => { pref.luz = sLuz.value; if (atual === 3) resumo.value = montarResumo(); });
  const limparPref = () => { pref = null; mostrarPref(); const u = new URL(location.href); u.searchParams.delete('acab'); u.searchParams.delete('luz'); history.replaceState(null, '', u); };
  form.querySelector('[data-pref-limpar]').addEventListener('click', () => { limparPref(); if (atual === 3) resumo.value = montarResumo(); passos[atual - 1].querySelector('legend').focus(); });
  mostrarPref();

  const valor = (n) => (form.querySelector(`input[name=${n}]:checked`) || {}).value || '';

  function validar(n) {
    let primeiroErro = null;
    passos[n - 1].querySelectorAll('[data-obrig]').forEach((g) => {
      const ok = !!valor(g.dataset.obrig); const e = g.querySelector('.erro');
      e.hidden = ok; g.classList.toggle('invalido', !ok);
      g.querySelectorAll('input').forEach((i) => { if (ok) i.removeAttribute('aria-describedby'); else i.setAttribute('aria-describedby', e.id); });
      if (!ok && !primeiroErro) primeiroErro = g.querySelector('input');
    });
    passos[n - 1].querySelectorAll('[data-obrig-sel]').forEach((s) => {
      const ok = !!s.value; const e = document.getElementById(s.getAttribute('aria-describedby'));
      e.hidden = ok; s.setAttribute('aria-invalid', String(!ok));
      if (!ok && !primeiroErro) primeiroErro = s;
    });
    if (primeiroErro) primeiroErro.focus();
    return !primeiroErro;
  }

  function montarResumo() {
    return [
      'Pedido de conversa (simulação, não enviado)',
      '',
      `Ambiente: ${valor('ambiente')}`,
      `Cidade: ${form.cidade.value}`,
      `Serviço de interesse: ${valor('servico')}`,
      `Objetivo principal: ${valor('objetivo')}`,
      ...(pref ? [`Referência do 3D: Apartamento Brisa, ${ACAB[pref.acab]}, ${LUZ[pref.luz]} (preferência visual, não especificação)`] : []),
      '',
      'Observações: (escreva aqui o que mais incomoda no ambiente hoje)',
    ].join('\n');
  }

  function mostrar(n) {
    n = Math.min(passos.length, Math.max(1, n)); // protege os limites do índice
    atual = n;
    passos.forEach((p) => { p.hidden = Number(p.dataset.passo) !== n; });
    inds.forEach((i) => { const k = Number(i.dataset.passoInd); i.classList.toggle('feito', k < n); if (k === n) i.setAttribute('aria-current', 'step'); else i.removeAttribute('aria-current'); });
    bVoltar.hidden = n === 1; bAvancar.hidden = n === 3; bRecomecar.hidden = n !== 3;
    if (n === 3) { resumo.value = montarResumo(); copiado.textContent = ''; }
    const leg = passos[n - 1].querySelector('legend'); leg.setAttribute('tabindex', '-1'); leg.focus({ preventScroll: false });
  }

  // limpa o erro assim que a pessoa escolhe
  form.addEventListener('change', (ev) => {
    const g = ev.target.closest('[data-obrig]'); if (g && valor(g.dataset.obrig)) { g.classList.remove('invalido'); g.querySelector('.erro').hidden = true; }
    if (ev.target.matches('[data-obrig-sel]') && ev.target.value) { ev.target.setAttribute('aria-invalid', 'false'); document.getElementById(ev.target.getAttribute('aria-describedby')).hidden = true; }
  });
  bAvancar.addEventListener('click', () => { if (atual < passos.length && validar(atual)) mostrar(atual + 1); });
  bVoltar.addEventListener('click', () => { if (atual > 1) mostrar(atual - 1); });
  bRecomecar.addEventListener('click', () => { form.reset(); limparPref(); mostrar(1); });
  form.addEventListener('submit', (e) => e.preventDefault()); // não há envio nesta versão

  form.querySelector('[data-copiar]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(resumo.value); copiado.textContent = 'Resumo copiado. Nada foi enviado.'; }
    catch { resumo.select(); const ok = document.execCommand && document.execCommand('copy'); copiado.textContent = ok ? 'Resumo copiado. Nada foi enviado.' : 'Não consegui copiar sozinho. O texto está selecionado: use Ctrl+C (ou "Copiar" no celular).'; }
  });
})();
