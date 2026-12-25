// Ponte Idiomas · conversa interativa (estudo fictício)
(function () {
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chat = document.getElementById('chat');
  const respostas = document.getElementById('respostas');
  const explica = document.getElementById('explica');

  // Roteiro editável: cada passo tem a fala da professora e três respostas.
  const roteiro = {
    inicio: {
      prof: 'Hi! Where would you like to travel?',
      opcoes: [
        { txt: "I'd love to go to Dublin.", vai: 'dublin' },
        { txt: 'Maybe Toronto, for work.', vai: 'toronto' },
        { txt: "I don't know yet!", vai: 'naosei' }
      ]
    },
    dublin: {
      prof: 'Great choice! What would you like to do there?',
      opcoes: [
        { txt: 'Walk around and try the food.', vai: 'fim' },
        { txt: 'Visit museums and old pubs.', vai: 'fim' },
        { txt: 'Practice my English, of course.', vai: 'fim' }
      ],
      dica: '“I\'d love to…” é um jeito educado e natural de dizer “eu adoraria…”. Soa melhor que “I want”.'
    },
    toronto: {
      prof: 'Nice! What kind of work do you do?',
      opcoes: [
        { txt: "I'm a designer.", vai: 'fim' },
        { txt: 'I work in sales.', vai: 'fim' },
        { txt: "I'm still a student.", vai: 'fim' }
      ],
      dica: '“Maybe” suaviza a resposta, como “talvez”. E “for work” significa “a trabalho”.'
    },
    naosei: {
      prof: "That's okay! Do you prefer beaches or big cities?",
      opcoes: [
        { txt: 'Beaches, definitely.', vai: 'fim' },
        { txt: 'Big cities!', vai: 'fim' },
        { txt: 'A bit of both.', vai: 'fim' }
      ],
      dica: '“I don\'t know yet” é “ainda não sei”. O “yet” no fim faz toda a diferença.'
    },
    fim: {
      prof: 'Sounds amazing. See? You just had a conversation in English.',
      opcoes: []
    }
  };

  let dicas = [];

  function balao(quem, texto) {
    const b = document.createElement('div');
    b.className = 'balao ' + quem;
    const s = document.createElement('small');
    s.textContent = quem === 'prof' ? 'Professora' : 'Você';
    b.append(s, document.createTextNode(texto));
    chat.appendChild(b);
  }

  function digitando(dep) {
    if (reduz) { dep(); return; }
    const d = document.createElement('div');
    d.className = 'digitando';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i></i><i></i><i></i>';
    chat.appendChild(d);
    setTimeout(() => { d.remove(); dep(); }, 700);
  }

  function passo(id, foco) {
    const p = roteiro[id];
    if (p.dica) dicas.push(p.dica);
    respostas.innerHTML = '';
    digitando(() => {
      balao('prof', p.prof);
      if (p.opcoes.length) {
        p.opcoes.forEach((o, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.lang = 'en';
          btn.textContent = o.txt;
          btn.addEventListener('click', () => {
            balao('voce', o.txt);
            passo(o.vai, true);
          });
          respostas.appendChild(btn);
          if (foco && i === 0) btn.focus({ preventScroll: true });
        });
      } else {
        mostrarExplicacao();
      }
    });
  }

  function mostrarExplicacao() {
    explica.hidden = false;
    explica.innerHTML = '';
    const h = document.createElement('p');
    h.innerHTML = '<strong>O que você acabou de praticar</strong>';
    explica.appendChild(h);
    dicas.forEach(t => { const p = document.createElement('p'); p.textContent = t; explica.appendChild(p); });
    const p2 = document.createElement('p');
    p2.textContent = 'Na Ponte, a aula é assim: conversa primeiro, explicação curta depois.';
    explica.appendChild(p2);
    const acoes = document.createElement('div');
    acoes.className = 'acoes';
    const re = document.createElement('button');
    re.type = 'button'; re.textContent = 'Recomeçar a conversa';
    re.addEventListener('click', iniciar);
    const ver = document.createElement('button');
    ver.type = 'button'; ver.textContent = 'Ver como é a turma';
    ver.addEventListener('click', () => document.getElementById('turma').scrollIntoView());
    acoes.append(re, ver);
    explica.appendChild(acoes);
    re.focus({ preventScroll: true });
  }

  function iniciar() {
    chat.innerHTML = '';
    explica.hidden = true;
    dicas = [];
    passo('inicio', false);
  }
  chat.setAttribute('lang', 'en');

  // Sala virtual: retratos fotorrealistas gerados por IA (Google Gemini). Pessoas fictícias.
  const pessoas = [
    { nome: 'Professora', prof: true, foto: 'fotos/professora-gemini-ia.jpg' },
    { nome: 'Aluna', foto: 'fotos/aluna1-gemini-ia.jpg' },
    { nome: 'Aluno', foto: 'fotos/aluno1-gemini-ia.jpg' },
    { nome: 'Aluna', foto: 'fotos/aluna2-gemini-ia.jpg' },
    { nome: 'Aluno', foto: 'fotos/aluno2-gemini-ia.jpg' }
  ];
  function retrato(p) {
    return `<img src="${p.foto}" alt="" width="1152" height="864" loading="lazy" decoding="async">`;
  }

  const grade = document.getElementById('sala-grade');
  if (grade) {
    grade.innerHTML = pessoas.map(p =>
      `<div class="janela${p.prof ? ' prof' : ''}">${retrato(p)}<b>${p.nome}</b><i class="onda"></i></div>`
    ).join('');
  }

  // Sala virtual: a vez de falar circula (desligado com movimento reduzido)
  const janelas = document.querySelectorAll('.janela');
  if (!reduz && janelas.length) {
    let i = 0;
    setInterval(() => {
      janelas.forEach(j => j.classList.remove('falando'));
      janelas[i % janelas.length].classList.add('falando');
      i++;
    }, 1600);
  } else if (janelas[1]) {
    janelas[1].classList.add('falando');
  }

  // CTA sem contato real
  document.getElementById('cta').addEventListener('click', () => {
    document.getElementById('cta-aviso').hidden = false;
  });

  iniciar();
})();
