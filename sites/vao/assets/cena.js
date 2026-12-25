// Cena 3D do Apartamento Brisa (Three.js 0.160, carregado sob demanda).
// Um único cômodo fechado e completo: sala de estar e jantar de 6,0 × 4,2 m, pé-direito 2,70 m.
// A janela fica na parede da esquerda; o eixo de luz atravessa o estar até a mesa redonda;
// a passagem entre a porta e a cozinha corre livre pela faixa da direita.
// Tudo é modelado e texturizado por código (sem arquivos externos além da biblioteca).
export const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ---------------------------------------------------------------- página
const raiz = document.querySelector('[data-cena]');
if (raiz) iniciar(raiz);

function iniciar(raiz) {
  const palco = raiz.querySelector('[data-palco]');
  const status = raiz.querySelector('[data-status]');
  const cta = document.querySelector('[data-cena-briefing]');
  const grupos = { vista: [...raiz.querySelectorAll('[data-vista]')], acab: [...raiz.querySelectorAll('[data-acab]')], luz: [...raiz.querySelectorAll('[data-luz]')] };
  const restaurar = raiz.querySelector('[data-restaurar]');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  const estado = { vista: 'entrada', acab: 'cal', luz: 'dia' };
  let api = null;

  const marcar = () => {
    for (const [k, lista] of Object.entries(grupos)) lista.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[k] === estado[k])));
    if (cta) cta.href = `${cta.dataset.base}?projeto=brisa&acab=${estado.acab}&luz=${estado.luz}`;
  };
  for (const [k, lista] of Object.entries(grupos)) lista.forEach((b) => b.addEventListener('click', () => {
    estado[k] = b.dataset[k]; marcar();
    if (!api) return;
    if (k === 'vista') api.vista(estado.vista, !reduzir.matches); else if (k === 'acab') api.acabamento(estado.acab); else api.luz(estado.luz);
  }));
  restaurar.addEventListener('click', () => { estado.vista = 'entrada'; marcar(); api && api.vista('entrada', !reduzir.matches); });
  marcar();

  const semCena = (msg) => { raiz.classList.add('sem-3d'); status.textContent = msg; };
  const temWebGL = () => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; } };
  if (new URLSearchParams(location.search).has('sem3d') || !temWebGL()) { semCena('Este navegador não exibe o 3D. A imagem é uma captura real da mesma cena.'); return; }

  let comecou = false;
  const carregar = async () => {
    if (comecou) return; comecou = true;
    raiz.classList.add('carregando'); status.textContent = 'Carregando a cena 3D (cerca de 250 KB)…';
    try {
      const THREE = await import(THREE_URL);
      api = montar(THREE, palco);
      api.acabamento(estado.acab); api.luz(estado.luz); api.vista(estado.vista, false);
      raiz.classList.remove('carregando'); raiz.classList.add('pronta'); status.textContent = 'Cena 3D pronta.';
      // fora da tela, nenhuma transição continua rodando
      new IntersectionObserver((e) => api.pausar(!e[0].isIntersecting)).observe(palco);
    } catch (e) {
      console.warn('Cena 3D indisponível:', e);
      raiz.classList.remove('carregando');
      semCena('Não foi possível carregar o 3D. A imagem é uma captura real da mesma cena.');
    }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => { if (ents.some((e) => e.isIntersecting)) { io.disconnect(); carregar(); } }, { rootMargin: '250px 0px' });
    io.observe(palco);
  } else carregar();
  raiz.querySelectorAll('button').forEach((b) => b.addEventListener('focus', carregar, { once: true }));
}

// ---------------------------------------------------------------- cena
export function montar(THREE, palco, opts = {}) {
  const movel = matchMedia('(max-width: 760px), (pointer: coarse)').matches && !opts.captura;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!opts.captura });
  renderer.setPixelRatio(opts.captura ? 1 : Math.min(devicePixelRatio, movel ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  palco.prepend(renderer.domElement);

  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1.6, 0.05, 900);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const Q = movel ? 0.5 : 1; // resolução das texturas no celular

  // aleatório com semente: a cena sai sempre igual
  let sem = 11;
  const rnd = () => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- texturas desenhadas em canvas (autorais) ----------
  const canvas = (w, h, desenhar) => { const c = document.createElement('canvas'); c.width = Math.round(w * Q); c.height = Math.round(h * Q); const g = c.getContext('2d'); g.scale(Q, Q); desenhar(g, w, h); return c; };
  const textura = (c, { cor = true, metros = [1, 1] } = {}) => { const t = new THREE.CanvasTexture(c); if (cor) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.repeat.set(1 / metros[0], 1 / metros[1]); return t; };
  const onda = (g, w, y, amp, k, f, lw) => { g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= w; x += 6) { const yy = y + amp * Math.sin((x / w) * Math.PI * 2 * k + f) + amp * 0.35 * Math.sin((x / w) * Math.PI * 2 * (k + 3) + f * 1.7); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); };
  const veios = (g, w, h, esc, cla, n, x0 = 0, y0 = 0) => {
    for (let i = 0; i < n; i++) {
      const y = rnd() * h, amp = 1 + rnd() * h * 0.025, k = 1 + Math.floor(rnd() * 2), f = rnd() * 6.28, largo = i < n * 0.12;
      g.strokeStyle = rnd() < 0.62 ? esc : cla; g.globalAlpha = largo ? 0.04 + rnd() * 0.06 : 0.05 + rnd() * 0.2;
      g.save(); g.translate(x0, y0); for (const dy of [-h, 0, h]) onda(g, w, y + dy, amp, k, f, largo ? 6 + rnd() * 14 : 0.5 + rnd() * 2); g.restore();
    }
    g.globalAlpha = 1;
  };
  // freijó: veios ao longo do comprimento (eixo u); 1,2 m × 0,3 m por repetição
  const cFreijo = canvas(1024, 256, (g, w, h) => {
    g.fillStyle = '#A97F57'; g.fillRect(0, 0, w, h); veios(g, w, h, '#6B4528', '#CDA374', 150);
    for (let i = 0; i < 2200; i++) { g.fillStyle = '#5A3A22'; g.globalAlpha = 0.07 + rnd() * 0.1; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 0.8); }
    g.globalAlpha = 1;
  });
  // piso de madeira clara em réguas de 20 cm × 1,2 m; 2,4 m por repetição
  const cPiso = canvas(1024, 1024, (g, w, h) => {
    const linhas = 12, ph = h / linhas, pl = w / 2, tons = [];
    for (let r = 0; r < linhas; r++) {
      const off = Math.floor(rnd() * 4) * pl / 4; tons[r] = [0.93 + rnd() * 0.1, 0.93 + rnd() * 0.1];
      for (let k = -1; k < 3; k++) {
        const x = k * pl + off, y = r * ph, l = tons[r][(k + 2) % 2];
        g.save(); g.beginPath(); g.rect(x, y, pl, ph); g.clip();
        g.fillStyle = `rgb(${(206 * l) | 0},${(181 * l) | 0},${(146 * l) | 0})`; g.fillRect(x, y, pl, ph);
        veios(g, w, ph, '#8C6E4C', '#EAD6B4', 18, 0, y);
        g.restore();
        g.fillStyle = 'rgba(80,58,36,.42)'; g.fillRect(x, y, 1.6, ph);
      }
      g.fillStyle = 'rgba(80,58,36,.5)'; g.fillRect(0, r * ph, w, 1.4);
    }
  });
  // reboco/cal: manchas suaves em cinza claro, multiplicadas pela cor de cada parede; 1,6 m por repetição
  const cReboco = canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#F2F2F2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 50, v = rnd() < 0.5 ? 255 : 214, a = 0.04 + rnd() * 0.07;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      }
    }
  });
  // trama de tecido natural (linho/algodão): cor e relevo; 6 cm por repetição
  const cTrama = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#DADADA'; g.fillRect(0, 0, w, h);
    const n = 32, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = (196 + rnd() * 59) | 0; g.fillStyle = `rgb(${v},${v},${v})`;
      if ((i + j) % 2) g.fillRect(i * s + 0.4, j * s + s * 0.18, s - 0.8, s * 0.64); else g.fillRect(i * s + s * 0.18, j * s + 0.4, s * 0.64, s - 0.8);
    }
    for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(255,255,255,${0.08 + rnd() * 0.14})`; g.fillRect(rnd() * w, ((rnd() * n) | 0) * s, 8 + rnd() * 40, s * 0.6); }
  });
  // tapete de lã com faixa na borda (UV 0–1 no próprio tapete)
  const cTapete = canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#CDBFA6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const v = rnd() < 0.5 ? '#B9A98E' : '#E0D4BE'; g.fillStyle = v; g.globalAlpha = 0.25 + rnd() * 0.35; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 1.5); }
    g.globalAlpha = 1; g.strokeStyle = '#A99677'; g.lineWidth = 10; g.strokeRect(46, 46, w - 92, h - 92); g.lineWidth = 3; g.strokeRect(70, 70, w - 140, h - 140);
  });
  // quadro abstrato (sem texto): arco argila e bloco sálvia
  const cQuadro = canvas(400, 520, (g, w, h) => {
    g.fillStyle = '#EFE9DE'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#B4684A'; g.beginPath(); g.arc(w * 0.42, h * 0.62, w * 0.3, Math.PI, 0); g.lineTo(w * 0.72, h * 0.9); g.lineTo(w * 0.12, h * 0.9); g.fill();
    g.fillStyle = '#8E9B86'; g.fillRect(w * 0.55, h * 0.12, w * 0.3, h * 0.36);
    g.fillStyle = '#2C2925'; g.fillRect(w * 0.12, h * 0.2, w * 0.05, h * 0.25);
  });
  // fachadas vizinhas: janelas em módulos de 3 m; mapa de janelas acesas para o fim de tarde
  const fach = (acesas) => canvas(512, 512, (g, w, h) => {
    const n = 8, s = w / n;
    g.fillStyle = acesas ? '#000' : '#D3CCC0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (acesas) { if (rnd() < 0.32) { const v = 0.6 + rnd() * 0.4; g.fillStyle = `rgba(255,${(196 * v) | 0},${(120 * v) | 0},1)`; g.fillRect(i * s + s * 0.16, j * s + s * 0.2, s * 0.68, s * 0.5); } continue; }
      g.fillStyle = rnd() < 0.5 ? '#8E9CA3' : '#7D8B93'; g.fillRect(i * s + s * 0.16, j * s + s * 0.2, s * 0.68, s * 0.5);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(i * s + s * 0.16, j * s + s * 0.2, s * 0.68, 3);
      g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(i * s, j * s + s * 0.86, s, s * 0.06);
    }
  });
  // sombra de contato (mancha radial)
  const cMancha = canvas(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

  const T = {
    freijo: textura(cFreijo, { metros: [1.2, 0.3] }),
    freijoV: (() => { const t = textura(cFreijo, { metros: [1.2, 0.3] }); t.rotation = Math.PI / 2; return t; })(),
    piso: textura(cPiso, { metros: [2.4, 2.4] }),
    reboco: textura(cReboco, { metros: [1.6, 1.6] }),
    trama: textura(cTrama, { metros: [0.06, 0.06] }),
    tramaRel: textura(cTrama, { cor: false, metros: [0.06, 0.06] }),
    tapete: textura(cTapete), quadro: textura(cQuadro),
    fachada: textura(fach(false), { metros: [24, 24] }), fachadaLuz: textura(fach(true), { metros: [24, 24] }),
    mancha: textura(cMancha),
  };

  // ---------- geometria ----------
  // UV em metros por projeção de caixa: a textura mantém a escala real em qualquer peça
  const uvMetros = (geo, vertical = false) => {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      let u, v;
      if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
      if (vertical) [u, v] = [v, u];
      uv[i * 2] = u; uv[i * 2 + 1] = v;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
  };
  // caixa com cantos arredondados (mesmo princípio do RoundedBoxGeometry)
  const rbox = (w, h, d, r, s = 3) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    const seg = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, meio = 0.5 / seg;
    const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, v = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); nn.copy(v);
      nn.x -= Math.sign(nn.x) * meio; nn.y -= Math.sign(nn.y) * meio; nn.z -= Math.sign(nn.z) * meio; nn.normalize();
      p.setXYZ(i, bx * Math.sign(v.x) + nn.x * r, by * Math.sign(v.y) + nn.y * r, bz * Math.sign(v.z) + nn.z * r); n.setXYZ(i, nn.x, nn.y, nn.z);
    }
    return uvMetros(g);
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, pai = cena, { ry = 0, rx = 0, rz = 0, sombra = true } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = sombra; m.receiveShadow = true; pai.add(m); return m;
  };
  // bloco em coordenadas do mundo (paredes, piso): a textura continua de uma peça para a outra
  const bloco = (x0, x1, y0, y1, z0, z1, mat, sombra = true) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return add(uvMetros(g), mat, 0, 0, 0, cena, { sombra }); };
  const cil = (rt, rb, h, seg = 32, aberto = false) => uvMetros(new THREE.CylinderGeometry(rt, rb, h, seg, 1, aberto), true);
  const mancha = (x, z, w, d, op = 0.5, pai = cena) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: T.mancha, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); m.renderOrder = 1; pai.add(m); return m; };

  // ---------- materiais ----------
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
  const M = {
    parede: std({ color: '#EFEAE1', map: T.reboco, roughness: 0.96 }),
    fundo: std({ color: '#EDE7DC', map: T.reboco, roughness: 0.96 }), // parede que troca de acabamento
    teto: std({ color: '#F4F1EB', map: T.reboco, roughness: 0.97 }),
    fachada: std({ color: '#DCD5C9', map: T.reboco, roughness: 0.95 }),
    piso: std({ map: T.piso, roughness: 0.58 }),
    freijo: std({ map: T.freijo, roughness: 0.55 }),
    freijoV: std({ map: T.freijoV, roughness: 0.55 }),
    linho: std({ color: '#D9CFBD', map: T.trama, bumpMap: T.tramaRel, bumpScale: 1.2, roughness: 1 }),
    linhoEsc: std({ color: '#BFB29C', map: T.trama, bumpMap: T.tramaRel, bumpScale: 1, roughness: 1 }),
    salvia: std({ color: '#8E9B86', map: T.trama, bumpMap: T.tramaRel, bumpScale: 1.2, roughness: 1 }),
    argila: std({ color: '#B0603F', map: T.trama, bumpMap: T.tramaRel, bumpScale: 1.2, roughness: 1 }),
    tapete: std({ map: T.tapete, bumpMap: T.tramaRel, bumpScale: 0.6, roughness: 1 }),
    metal: std({ color: '#2B2926', roughness: 0.42, metalness: 0.55 }),
    esquadria: std({ color: '#33312D', roughness: 0.45, metalness: 0.35 }),
    pedra: std({ color: '#E4DED3', roughness: 0.35 }),
    ceramica: std({ color: '#EEE8DD', roughness: 0.45 }),
    ceramicaArg: std({ color: '#A8603F', roughness: 0.6 }),
    laca: std({ color: '#EDEAE3', roughness: 0.5 }),
    preto: std({ color: '#121212', roughness: 0.25, metalness: 0.2 }),
    folha: std({ color: '#4F6B45', roughness: 0.75, side: THREE.DoubleSide }),
    quadro: std({ map: T.quadro, roughness: 0.95 }),
    vidro: new THREE.MeshStandardMaterial({ color: '#D9E4E8', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }),
    cortina: std({ color: '#F4EFE6', roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.5, emissive: '#FFF6E6', emissiveIntensity: 0.2, map: T.trama }),
    cupula: std({ color: '#EDE5D6', roughness: 1, side: THREE.DoubleSide, map: T.trama, emissive: '#FFD9A0', emissiveIntensity: 0 }),
    lampada: new THREE.MeshBasicMaterial({ color: '#FFE7C2' }),
  };

  // ---------- o cômodo ----------
  const X0 = -3, X1 = 3, Z0 = -2.1, Z1 = 2.1, H = 2.7, E = 0.15;
  const JAN = { z0: -1.35, z1: 0.45, y0: 0.95, y1: 2.35 };   // janela na parede esquerda
  const PORTA = { x0: 1.7, x1: 2.6, y1: 2.1 };                 // porta de entrada na parede da frente
  const COZ = { z0: -1.9, z1: -0.9, y1: 2.2 };                  // passagem para a cozinha na parede direita
  const ripa = 0.035; // espaço reservado na parede do fundo para o ripado

  const piso = new THREE.Mesh(uvMetros(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2).translate(0, 0, 0)), M.piso); piso.receiveShadow = true; cena.add(piso);
  bloco(X0 - E, X1 + E, H, H + E, Z0 - E, Z1 + E, M.teto);
  // parede esquerda com o vão da janela
  bloco(X0 - E, X0, 0, H, Z0 - E, JAN.z0, M.parede); bloco(X0 - E, X0, 0, H, JAN.z1, Z1 + E, M.parede);
  bloco(X0 - E, X0, 0, JAN.y0, JAN.z0, JAN.z1, M.parede); bloco(X0 - E, X0, JAN.y1, H, JAN.z0, JAN.z1, M.parede);
  // parede da frente com a porta
  bloco(X0, PORTA.x0, 0, H, Z1, Z1 + E, M.parede); bloco(PORTA.x1, X1, 0, H, Z1, Z1 + E, M.parede); bloco(PORTA.x0, PORTA.x1, PORTA.y1, H, Z1, Z1 + E, M.parede);
  // parede direita com a passagem da cozinha
  bloco(X1, X1 + E, 0, H, Z0 - E, COZ.z0, M.parede); bloco(X1, X1 + E, 0, H, COZ.z1, Z1 + E, M.parede); bloco(X1, X1 + E, COZ.y1, H, COZ.z0, COZ.z1, M.parede);
  // parede do fundo (o acabamento escolhido fica numa face própria)
  bloco(X0 - E, X1 + E, 0, H, Z0 - E, Z0, M.parede);
  const faceFundo = new THREE.Mesh(uvMetros(new THREE.PlaneGeometry(X1 - X0, H).translate(0, H / 2, Z0 + 0.002)), M.fundo); faceFundo.receiveShadow = true; cena.add(faceFundo);
  // fachada externa da parede da janela
  const fachada = new THREE.Mesh(uvMetros(new THREE.PlaneGeometry(14, 9).rotateY(-Math.PI / 2).translate(X0 - E - 0.002, 1, 0)), M.fachada); cena.add(fachada);
  // recorte da fachada para não tampar a janela: quatro faixas em volta do vão
  fachada.visible = false;
  const fx = X0 - E - 0.003;
  const faixa = (z0, z1, y0, y1) => { const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0).rotateY(-Math.PI / 2).translate(fx, (y0 + y1) / 2, (z0 + z1) / 2); add(uvMetros(g), M.fachada, 0, 0, 0, cena, { sombra: false }); };
  faixa(-8, JAN.z0, -6, 6); faixa(JAN.z1, 8, -6, 6); faixa(JAN.z0, JAN.z1, -6, JAN.y0); faixa(JAN.z0, JAN.z1, JAN.y1, 6);
  bloco(X0 - E - 0.25, X0 - E, -6, -5.85, -8, 8, M.fachada, false); // laje do andar de baixo (borda)

  // rodapés (7 cm), interrompidos nos vãos
  const rod = (x0, x1, z0, z1) => bloco(x0, x1, 0, 0.07, z0, z1, M.laca, false);
  rod(X0, X0 + 0.015, Z0, Z1); rod(X0, PORTA.x0, Z1 - 0.015, Z1); rod(PORTA.x1, X1, Z1 - 0.015, Z1);
  rod(X1 - 0.015, X1, Z0, COZ.z0); rod(X1 - 0.015, X1, COZ.z1, Z1);
  const rodFundo = rod(X0, X1, Z0 + 0.002, Z0 + 0.017);

  // sanca com cortineiro ao longo da parede da janela
  bloco(X0, X0 + 0.2, H - 0.1, H, Z0, Z1, M.teto);

  // ---------- janela: esquadria de correr, vidro, peitoril ----------
  const xj = X0 - 0.075; // meio da espessura da parede
  const jw = JAN.z1 - JAN.z0, jh = JAN.y1 - JAN.y0, zc = (JAN.z0 + JAN.z1) / 2, yc = (JAN.y0 + JAN.y1) / 2;
  const perfil = (dz, dy, z, y, dx = 0.06, x = xj) => add(new THREE.BoxGeometry(dx, dy, dz), M.esquadria, x, y, z);
  perfil(jw, 0.05, zc, JAN.y0 + 0.025); perfil(jw, 0.05, zc, JAN.y1 - 0.025); perfil(0.05, jh, JAN.z0 + 0.025, yc); perfil(0.05, jh, JAN.z1 - 0.025, yc);
  // duas folhas de correr, levemente desencontradas em profundidade
  [[-1, xj + 0.014], [1, xj - 0.014]].forEach(([lado, x]) => {
    const fz = zc + lado * jw / 4, fw = jw / 2 + 0.02, fh = jh - 0.1;
    perfil(fw, 0.04, fz, JAN.y0 + 0.07, 0.025, x); perfil(fw, 0.04, fz, JAN.y1 - 0.07, 0.025, x);
    perfil(0.04, fh, fz - fw / 2 + 0.02, yc, 0.025, x); perfil(0.04, fh, fz + fw / 2 - 0.02, yc, 0.025, x);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.06, fh - 0.06), M.vidro); v.rotation.y = Math.PI / 2; v.position.set(x, yc, fz); v.renderOrder = 2; cena.add(v);
  });
  bloco(X0 - 0.11, X0 + 0.045, JAN.y0 - 0.03, JAN.y0, JAN.z0 - 0.05, JAN.z1 + 0.05, M.pedra); // peitoril interno de pedra
  bloco(X0 - E - 0.04, X0 - 0.1, JAN.y0 - 0.04, JAN.y0 - 0.01, JAN.z0 - 0.03, JAN.z1 + 0.03, M.pedra, false); // pingadeira externa

  // ---------- cortina de voal: dobras reais, presa no cortineiro ----------
  const cortina = (z0, z1, dobras) => {
    const w = z1 - z0, h = H - 0.13, g = new THREE.PlaneGeometry(w, h, Math.max(24, dobras * 10), 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + w / 2) / w, v = (p.getY(i) + h / 2) / h;
      p.setZ(i, 0.045 * (1 + 0.3 * (1 - v)) * Math.sin(u * dobras * Math.PI * 2) + 0.012 * Math.sin(u * dobras * 5.3 + v * 2));
    }
    g.computeVertexNormals(); uvMetros(g);
    const m = new THREE.Mesh(g, M.cortina); m.rotation.y = Math.PI / 2; m.position.set(X0 + 0.11, h / 2 + 0.015, (z0 + z1) / 2); m.castShadow = false; m.receiveShadow = true; m.renderOrder = 3; cena.add(m);
    add(new THREE.BoxGeometry(0.02, 0.02, w + 0.04), M.metal, X0 + 0.11, H - 0.11, (z0 + z1) / 2, cena, { sombra: false });
  };
  cortina(-1.95, -1.0, 11); cortina(0.2, 0.95, 9);

  // ---------- porta de entrada (fechada) ----------
  const pz = Z1 - 0.02;
  bloco(PORTA.x0 + 0.04, PORTA.x1 - 0.04, 0.005, PORTA.y1 - 0.02, pz - 0.02, pz + 0.02, M.laca);
  bloco(PORTA.x0, PORTA.x0 + 0.04, 0, PORTA.y1, Z1 - 0.03, Z1 + 0.005, M.laca); bloco(PORTA.x1 - 0.04, PORTA.x1, 0, PORTA.y1, Z1 - 0.03, Z1 + 0.005, M.laca); bloco(PORTA.x0, PORTA.x1, PORTA.y1 - 0.04, PORTA.y1, Z1 - 0.03, Z1 + 0.005, M.laca);
  add(new THREE.BoxGeometry(0.12, 0.018, 0.02), M.metal, PORTA.x0 + 0.14, 1.02, pz - 0.035); add(cil(0.012, 0.012, 0.05, 12), M.metal, PORTA.x0 + 0.14, 1.02, pz - 0.03, cena, { rx: Math.PI / 2 });

  // ---------- cozinha além da passagem (volume simples, iluminado) ----------
  const cozinha = new THREE.Group(); cena.add(cozinha);
  const cx0 = X1 + E, cx1 = X1 + E + 2.1, cz0 = -2.6, cz1 = -0.4;
  const pisoCoz = new THREE.Mesh(uvMetros(new THREE.PlaneGeometry(cx1 - cx0, cz1 - cz0).rotateX(-Math.PI / 2).translate((cx0 + cx1) / 2, 0, (cz0 + cz1) / 2)), std({ color: '#E3DED5', roughness: 0.4 })); pisoCoz.receiveShadow = true; cozinha.add(pisoCoz);
  const caixaCoz = new THREE.Mesh(new THREE.BoxGeometry(cx1 - cx0, H, cz1 - cz0), std({ color: '#F1EEE8', side: THREE.BackSide, roughness: 0.9 })); caixaCoz.position.set((cx0 + cx1) / 2, H / 2, (cz0 + cz1) / 2); caixaCoz.receiveShadow = true; cozinha.add(caixaCoz);
  add(rbox(0.6, 0.86, 2.2, 0.01), M.laca, cx1 - 0.3, 0.43, (cz0 + cz1) / 2, cozinha);
  add(rbox(0.63, 0.03, 2.2, 0.005), M.freijo, cx1 - 0.31, 0.875, (cz0 + cz1) / 2, cozinha);
  add(rbox(0.35, 0.7, 2.2, 0.01), M.laca, cx1 - 0.175, 1.85, (cz0 + cz1) / 2, cozinha);
  const luzCoz = new THREE.PointLight('#FFE2BC', 0, 0, 2); luzCoz.position.set((cx0 + cx1) / 2, 2.4, (cz0 + cz1) / 2); cozinha.add(luzCoz);

  // ---------- mobiliário ----------
  const Ztras = Z0 + ripa + 0.01; // móveis encostados na parede do fundo começam aqui

  // tapete do estar
  const tapete = new THREE.Group(); cena.add(tapete);
  add(new THREE.BoxGeometry(2.6, 0.008, 2.3), M.linhoEsc, 0, 0.004, 0, tapete, { sombra: false });
  const topoTap = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.3).rotateX(-Math.PI / 2), M.tapete); topoTap.position.y = 0.0085; topoTap.receiveShadow = true; tapete.add(topoTap);
  tapete.position.set(-1.5, 0, -0.75);

  // sofá de três lugares em linho natural, encostado na parede do fundo
  const sofa = new THREE.Group(); cena.add(sofa);
  {
    const W = 2.2;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(cil(0.02, 0.014, 0.1, 16), M.freijoV, sx * (W / 2 - 0.08), 0.05, sz * 0.36, sofa));
    add(rbox(W, 0.2, 0.9, 0.035), M.linho, 0, 0.2, 0, sofa);                       // base
    add(rbox(W, 0.52, 0.18, 0.07), M.linho, 0, 0.56, -0.36, sofa);                 // encosto
    [-1, 1].forEach((s) => add(rbox(0.17, 0.33, 0.9, 0.075), M.linho, s * (W / 2 - 0.085), 0.465, 0, sofa)); // braços
    [-1, 1].forEach((s) => {
      add(rbox(0.925, 0.17, 0.66, 0.06), M.linho, s * 0.4675, 0.385, 0.07, sofa); // assentos
      add(rbox(0.92, 0.46, 0.2, 0.09), M.linho, s * 0.4675, 0.7, -0.2, sofa, { rx: -0.13 }); // almofadas de encosto
    });
    add(rbox(0.44, 0.42, 0.14, 0.07), M.salvia, -0.72, 0.66, -0.06, sofa, { rx: -0.28, rz: 0.06, ry: 0.12 });
    add(rbox(0.42, 0.4, 0.13, 0.07), M.argila, 0.74, 0.66, -0.06, sofa, { rx: -0.28, rz: -0.07, ry: -0.15 });
    mancha(0, 0, 2.6, 1.25, 0.55, sofa);
  }
  sofa.position.set(-1.5, 0, Ztras + 0.46);

  // mesa de centro em freijó
  const centro = new THREE.Group(); cena.add(centro);
  add(rbox(0.95, 0.032, 0.55, 0.012), M.freijo, 0, 0.385, 0, centro);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(cil(0.019, 0.015, 0.37, 16), M.freijoV, sx * 0.4, 0.185, sz * 0.21, centro));
  add(rbox(0.26, 0.035, 0.19, 0.004), std({ color: '#6E7C69', roughness: 0.8 }), -0.2, 0.42, 0.04, centro, { ry: 0.2 });
  add(rbox(0.24, 0.028, 0.17, 0.004), std({ color: '#E8E1D4', roughness: 0.8 }), -0.2, 0.452, 0.04, centro, { ry: 0.12 });
  add(new THREE.LatheGeometry([[0, 0], [0.07, 0.004], [0.11, 0.03], [0.13, 0.07], [0.125, 0.072], [0.105, 0.035], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b)), 40), M.ceramicaArg, 0.22, 0.402, -0.02, centro);
  mancha(0, 0, 1.25, 0.85, 0.42, centro);
  centro.position.set(-1.45, 0, -0.5);

  // luminária de piso de leitura, no canto entre o sofá e a janela
  const lumPiso = new THREE.Group(); cena.add(lumPiso);
  add(cil(0.15, 0.16, 0.022, 40), M.metal, 0, 0.011, 0, lumPiso);
  add(cil(0.011, 0.011, 1.38, 12), M.metal, 0, 0.7, 0, lumPiso);
  const cupPiso = add(cil(0.17, 0.2, 0.27, 48, true), M.cupula, 0, 1.47, 0, lumPiso, { sombra: false });
  add(new THREE.SphereGeometry(0.03, 16, 8), M.lampada, 0, 1.42, 0, lumPiso, { sombra: false });
  const luzPiso = new THREE.PointLight('#FFCF94', 0, 0, 2); luzPiso.position.set(0, 1.4, 0); lumPiso.add(luzPiso);
  mancha(0, 0, 0.5, 0.5, 0.4, lumPiso);
  lumPiso.position.set(-2.73, 0, -1.68);

  // mesa redonda de jantar (Ø 1,10 m) com pé central e quatro cadeiras, no eixo da janela
  const jantar = new THREE.Group(); cena.add(jantar);
  {
    add(cil(0.55, 0.55, 0.032, 72), M.freijo, 0, 0.744, 0, jantar);
    add(cil(0.53, 0.55, 0.012, 72), M.freijo, 0, 0.722, 0, jantar);
    add(cil(0.06, 0.075, 0.68, 32), M.freijoV, 0, 0.38, 0, jantar);
    [0, Math.PI / 2].forEach((r) => add(rbox(0.62, 0.035, 0.07, 0.012), M.freijo, 0, 0.0175, 0, jantar, { ry: r + Math.PI / 4 }));
    add(new THREE.LatheGeometry([[0, 0], [0.05, 0.002], [0.06, 0.06], [0.045, 0.14], [0.02, 0.2], [0.018, 0.24], [0, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)), 32), M.ceramica, 0.12, 0.76, -0.08, jantar);
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, x = Math.sin(a) * 0.66, z = Math.cos(a) * 0.66, c = new THREE.Group();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(cil(0.015, 0.013, 0.45, 12), M.freijoV, sx * 0.18, 0.225, sz * 0.17, c, { rz: sx * 0.03, rx: -sz * 0.03 }));
      [-1, 1].forEach((sx) => add(cil(0.014, 0.014, 0.36, 12), M.freijoV, sx * 0.18, 0.63, 0.19, c, { rx: 0.1 }));
      add(rbox(0.44, 0.03, 0.42, 0.012), M.freijo, 0, 0.46, 0, c);
      add(rbox(0.41, 0.035, 0.38, 0.016), M.linho, 0, 0.49, -0.01, c);
      add(rbox(0.42, 0.085, 0.022, 0.009), M.freijo, 0, 0.76, 0.215, c, { rx: 0.1 });
      c.position.set(x, 0, z); c.rotation.y = Math.atan2(x, z); jantar.add(c);
    }
    mancha(0, 0, 1.9, 1.9, 0.5, jantar);
  }
  jantar.position.set(1.0, 0, -0.45);

  // pendente de cerâmica sobre a mesa
  const pendente = new THREE.Group(); cena.add(pendente);
  add(cil(0.05, 0.05, 0.02, 24), M.ceramica, 0, H - 0.01, 0, pendente, { sombra: false });
  add(cil(0.004, 0.004, H - 1.72, 8), M.metal, 0, (H + 1.72) / 2, 0, pendente, { sombra: false });
  add(new THREE.LatheGeometry(Array.from({ length: 18 }, (_, i) => { const a = (i / 17) * Math.PI / 2; return [Math.max(0.02, 0.212 * Math.sin(a)), 0.17 * Math.cos(a)]; }).map(([a, b]) => new THREE.Vector2(a, b)), 48), M.ceramica, 0, 1.55, 0, pendente, { sombra: false }).material = M.ceramica;
  const dentroPend = add(new THREE.LatheGeometry([[0.205, 0.002], [0.18, 0.09], [0.12, 0.14], [0.02, 0.16]].map(([a, b]) => new THREE.Vector2(a, b)), 48), M.cupula, 0, 1.55, 0, pendente, { sombra: false });
  add(new THREE.SphereGeometry(0.035, 16, 8), M.lampada, 0, 1.6, 0, pendente, { sombra: false });
  const luzPend = new THREE.PointLight('#FFC98C', 0, 0, 2); luzPend.position.set(0, 1.5, 0); luzPend.castShadow = !movel; luzPend.shadow.mapSize.set(512, 512); luzPend.shadow.bias = -0.002; pendente.add(luzPend);
  pendente.position.set(1.0, 0, -0.45);
  void dentroPend;

  // aparador de freijó na parede do fundo, com objetos poucos
  const aparador = new THREE.Group(); cena.add(aparador);
  {
    const W = 1.6, D = 0.42;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(cil(0.02, 0.015, 0.16, 16), M.freijoV, sx * (W / 2 - 0.07), 0.08, sz * (D / 2 - 0.06), aparador));
    add(rbox(W, 0.62, D, 0.012), M.freijo, 0, 0.47, 0, aparador);
    for (let k = 1; k < 4; k++) add(new THREE.BoxGeometry(0.004, 0.58, 0.004), M.preto, -W / 2 + k * W / 4, 0.47, D / 2 + 0.001, aparador, { sombra: false });
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.12, 0.012, 0.006), std({ color: '#4E3725', roughness: 0.6 }), -W / 2 + (k + 0.5) * W / 4, 0.72, D / 2 + 0.002, aparador, { sombra: false });
    add(new THREE.LatheGeometry([[0, 0], [0.07, 0.003], [0.09, 0.08], [0.06, 0.22], [0.035, 0.3], [0.04, 0.33], [0, 0.33]].map(([a, b]) => new THREE.Vector2(a, b)), 32), M.ceramicaArg, -0.5, 0.78, 0, aparador);
    for (let k = 0; k < 5; k++) add(cil(0.003, 0.004, 0.5 + k * 0.06, 6), std({ color: '#6B5A3E', roughness: 0.9 }), -0.5 + (k - 2) * 0.015, 1.1 + k * 0.02, 0, aparador, { rz: (k - 2) * 0.16, sombra: false });
    add(rbox(0.3, 0.04, 0.22, 0.004), std({ color: '#C9BEAA', roughness: 0.8 }), 0.35, 0.8, 0.02, aparador, { ry: -0.08 });
    add(rbox(0.28, 0.035, 0.2, 0.004), std({ color: '#2F3A35', roughness: 0.8 }), 0.35, 0.84, 0.02, aparador, { ry: 0.05 });
    add(new THREE.BoxGeometry(0.62, 0.8, 0.025), M.freijo, 0.1, 1.62, -D / 2 + 0.012, aparador);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.76), M.quadro); q.position.set(0.1, 1.62, -D / 2 + 0.026); aparador.add(q);
    mancha(0, 0, 1.9, 0.75, 0.45, aparador);
  }
  aparador.position.set(0.95, 0, Ztras + 0.21);

  // rack baixo e TV na parede da frente (o estar olha para ela)
  const rack = new THREE.Group(); cena.add(rack);
  {
    const W = 2.0, D = 0.4;
    add(rbox(W - 0.08, 0.09, D - 0.06, 0.005), M.preto, 0, 0.045, -0.01, rack);
    add(rbox(W, 0.36, D, 0.01), M.freijo, 0, 0.27, 0, rack);
    for (let k = 1; k < 4; k++) add(new THREE.BoxGeometry(0.004, 0.33, 0.004), M.preto, -W / 2 + k * W / 4, 0.27, -D / 2 - 0.001, rack, { sombra: false });
    add(rbox(1.12, 0.65, 0.035, 0.006), M.preto, 0, 1.28, D / 2 - 0.02, rack);
    add(new THREE.LatheGeometry([[0, 0], [0.06, 0.002], [0.075, 0.05], [0.06, 0.13], [0, 0.13]].map(([a, b]) => new THREE.Vector2(a, b)), 32), M.ceramica, 0.72, 0.45, -0.02, rack);
    mancha(0, 0, 2.3, 0.7, 0.4, rack);
  }
  rack.position.set(-1.5, 0, Z1 - 0.2);

  // plantas em vaso (canto da frente à esquerda e ao lado do aparador)
  const planta = (x, z, alt, escala = 1) => {
    const g = new THREE.Group(); cena.add(g);
    add(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.16, 0.32], [0.165, 0.34], [0, 0.34]].map(([a, b]) => new THREE.Vector2(a * escala, b * escala)), 40), M.ceramicaArg, 0, 0, 0, g);
    add(cil(0.15 * escala, 0.15 * escala, 0.01, 24), std({ color: '#4A3A2C', roughness: 1 }), 0, 0.33 * escala, 0, g, { sombra: false });
    for (let i = 0; i < 22; i++) {
      const a = rnd() * Math.PI * 2, h = (0.45 + rnd() * alt) * escala, inc = 0.25 + rnd() * 0.5;
      const haste = add(cil(0.004, 0.005, h, 5), std({ color: '#55663F' }), Math.sin(a) * h * 0.18, 0.34 * escala + h / 2, Math.cos(a) * h * 0.18, g, { rz: -Math.sin(a) * inc * 0.5, rx: Math.cos(a) * inc * 0.5, sombra: false });
      void haste;
      const f = add(new THREE.SphereGeometry(1, 12, 6), M.folha, Math.sin(a) * h * 0.3, 0.34 * escala + h, Math.cos(a) * h * 0.3, g, { ry: a, rx: 0.5 + inc });
      f.scale.set(0.08 * escala, 0.012, 0.16 * escala);
    }
    mancha(0, 0, 0.6 * escala, 0.6 * escala, 0.45, g);
    g.position.set(x, 0, z); return g;
  };
  planta(-2.5, 1.62, 0.6, 1.05);
  planta(2.1, Ztras + 0.25, 0.5, 0.9);

  // quadro na parede direita, junto da passagem
  { const g = new THREE.Group(); cena.add(g); add(new THREE.BoxGeometry(0.025, 0.66, 0.5), M.freijo, 0, 0, 0, g); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.62), std({ map: textura(canvas(300, 400, (gg, w, h) => { gg.fillStyle = '#EAE3D6'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#8E9B86'; gg.beginPath(); gg.arc(w * 0.5, h * 0.42, w * 0.26, 0, 7); gg.fill(); gg.fillStyle = '#B0603F'; gg.fillRect(w * 0.18, h * 0.66, w * 0.64, h * 0.12); })), roughness: 0.95 })); q.rotation.y = -Math.PI / 2; q.position.x = -0.014; g.add(q); g.position.set(X1 - 0.013, 1.55, 0.6); }

  // ---------- ripado de freijó (terceiro acabamento) ----------
  const ripado = new THREE.Group(); cena.add(ripado);
  {
    const passo = 0.07, n = Math.floor((X1 - X0) / passo), geo = rbox(0.042, H - 0.02, ripa - 0.006, 0.004, 1), inst = new THREE.InstancedMesh(geo, M.freijoV, n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { m4.makeTranslation(X0 + passo / 2 + i * passo + ((X1 - X0) - n * passo) / 2, H / 2 - 0.01, Z0 + ripa / 2 + 0.002); inst.setMatrixAt(i, m4); }
    inst.castShadow = true; inst.receiveShadow = true; ripado.add(inst);
    const fundoRip = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, H), std({ color: '#2E241C', roughness: 1 })); fundoRip.position.set(0, H / 2, Z0 + 0.003); ripado.add(fundoRip);
  }

  // ---------- layout "antes" (hipótese para a comparação; só usado nas capturas de referência) ----------
  const antes = new THREE.Group(); antes.visible = false; cena.add(antes);
  {
    add(rbox(1.4, 0.035, 0.8, 0.01), M.freijo, 0, 0.745, 0, antes);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(new THREE.BoxGeometry(0.05, 0.73, 0.05), M.freijoV, sx * 0.63, 0.365, sz * 0.33, antes));
    [[-0.35, -0.6, 0], [0.35, -0.6, 0], [-0.35, 0.6, Math.PI], [0.35, 0.6, Math.PI]].forEach(([x, z, r]) => {
      const c = new THREE.Group();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(cil(0.015, 0.013, 0.45, 12), M.freijoV, sx * 0.18, 0.225, sz * 0.17, c));
      add(rbox(0.44, 0.03, 0.42, 0.012), M.freijo, 0, 0.46, 0, c); add(rbox(0.42, 0.3, 0.022, 0.009), M.freijo, 0, 0.66, 0.2, c);
      c.position.set(x, 0, z); c.rotation.y = r; antes.add(c);
    });
    mancha(0, 0, 1.9, 1.5, 0.5, antes);
    antes.rotation.y = Math.PI / 2; antes.position.set(2.25, 0, 0.35);
  }
  const plafon = add(cil(0.22, 0.22, 0.05, 40), M.ceramica, 0.4, H - 0.025, 0.1, cena, { sombra: false }); plafon.visible = false;

  // ---------- exterior: céu, prédios vizinhos, árvores (volumes reais, com perspectiva) ----------
  const ceuU = { topo: { value: new THREE.Color() }, horiz: { value: new THREE.Color() }, base: { value: new THREE.Color() } };
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: ceuU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 topo; uniform vec3 horiz; uniform vec3 base; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(horiz, topo, pow(min(1.0, h * 1.6), 0.7)) : mix(horiz, base, min(1.0, -h * 6.0)); gl_FragColor = vec4(c, 1.0); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  cena.add(ceu);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), std({ color: '#8C8B7B', roughness: 1 })); chao.position.y = -19; cena.add(chao);
  const fachadaMat = std({ color: '#FFFFFF', map: T.fachada, roughness: 0.9, emissiveMap: T.fachadaLuz, emissive: '#FFC98E', emissiveIntensity: 0 });
  const telhado = std({ color: '#A7A196', roughness: 1 });
  for (let i = 0; i < 46; i++) {
    const x = -(26 + rnd() * 190), z = (rnd() * 2 - 1) * (30 + Math.abs(x) * 0.95), w = 14 + rnd() * 18, d = 14 + rnd() * 18, h = 14 + rnd() * (i % 5 === 0 ? 70 : 38);
    const tint = 0.82 + rnd() * 0.18, mat = fachadaMat.clone(); mat.color.setRGB(tint, tint * (0.96 + rnd() * 0.04), tint * (0.9 + rnd() * 0.08));
    const g = new THREE.BoxGeometry(w, h, d); g.translate(x, -19 + h / 2, z); uvMetros(g);
    const m = new THREE.Mesh(g, [mat, mat, telhado, telhado, mat, mat]); cena.add(m);
  }
  const verdes = ['#5E7A4E', '#6E8956', '#4E6B45', '#728C5A'].map((c) => std({ color: c, roughness: 1 }));
  const tronco = std({ color: '#6A5845', roughness: 1 });
  for (let i = 0; i < 30; i++) {
    const x = -(14 + rnd() * 34), z = (rnd() * 2 - 1) * 32, h = 12 + rnd() * 8;
    add(cil(0.25, 0.4, h, 8), tronco, x, -19 + h / 2, z, cena, { sombra: false });
    for (let k = 0; k < 4; k++) {
      const r = 1.8 + rnd() * 2.2, g = new THREE.SphereGeometry(r, 28, 18), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const vx = p.getX(j), vy = p.getY(j), vz = p.getZ(j), f = 1 + 0.13 * Math.sin(vx * 1.7 + i) * Math.sin(vy * 2.1 + k) + 0.08 * Math.sin(vz * 3.3); p.setXYZ(j, vx * f, vy * f * 0.8, vz * f); }
      g.computeVertexNormals();
      add(g, verdes[(i + k) % 4], x + (rnd() - 0.5) * 3, -19 + h + (rnd() - 0.3) * 2.5, z + (rnd() - 0.5) * 3, cena, { sombra: false });
    }
  }
  cena.fog = new THREE.Fog('#E6EBEC', 60, 380);

  // ---------- luz ----------
  const sol = new THREE.DirectionalLight('#FFF3E2', 3);
  sol.castShadow = true; sol.shadow.mapSize.set(movel ? 1024 : 2048, movel ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 0.5, far: 24 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.025;
  sol.target.position.set(0.4, 0, -0.45); cena.add(sol, sol.target);
  const ceuLuz = new THREE.SpotLight('#EAF1F6', 0, 0, 1.15, 1, 2); ceuLuz.position.set(X0 - 0.2, 1.9, zc); ceuLuz.target.position.set(1.5, 0.4, zc); cena.add(ceuLuz, ceuLuz.target);
  const hemi = new THREE.HemisphereLight('#F6F1E8', '#CDB89A', 0.3); cena.add(hemi);

  // mapas de ambiente (reflexo e luz indireta) para dia e fim de tarde
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envDe = (fundo, janela, forca) => {
    const s = new THREE.Scene();
    const cx = new THREE.Mesh(new THREE.BoxGeometry(6, 2.7, 4.2), new THREE.MeshBasicMaterial({ color: fundo, side: THREE.BackSide })); cx.position.y = 1.35; s.add(cx);
    const j = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(janela).multiplyScalar(forca) })); j.position.set(-2.95, 1.65, -0.45); j.rotation.y = Math.PI / 2; s.add(j);
    const t = pmrem.fromScene(s, 0.04).texture; return t;
  };
  const ENV = { dia: envDe('#9C958A', '#F5F8FA', 5), tarde: envDe('#4E4640', '#F2B48A', 2.2) };

  const LUZ = {
    dia: { exp: 1.05, sol: ['#FFF4E5', 9, [-1, 0.6, -0.1]], ceu: 30, hemi: 0.9, topo: '#8DB2D6', horiz: '#E5ECEF', base: '#B9BDB2', nevoa: '#E3E9EC', pend: 0, piso: 0, coz: 1.2, janelas: 0, cortina: 0.22, cup: 0 },
    tarde: { exp: 1.15, sol: ['#FFA868', 5.5, [-1, 0.26, 0.28]], ceu: 8, hemi: 0.28, topo: '#4C5B7E', horiz: '#F0A774', base: '#7D7270', nevoa: '#D99C7C', pend: 3.2, piso: 2.2, coz: 2.4, janelas: 1.1, cortina: 0.1, cup: 0.9 },
  };

  // ---------- câmeras ----------
  const v3 = (a) => new THREE.Vector3(...a);
  const VISTAS = {
    entrada: { pos: [2.55, 1.58, 1.88], alvo: [-1.7, 1.15, -1.25], hf: 70, lim: 0.55 },
    estar: { pos: [-2.45, 1.5, 0.62], alvo: [1.6, 1.08, -1.0], hf: 64, lim: 0.5 },
    jantar: { pos: [2.6, 1.5, 0.45], alvo: [-3.0, 1.32, -0.75], hf: 64, lim: 0.5 },
    detalhe: { pos: [-0.05, 1.28, 0.75], alvo: [-1.75, 0.58, -1.5], hf: 54, lim: 0.35 },
  };
  const angulos = (v) => { const d = v3(v.alvo).sub(v3(v.pos)); return { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / d.length()) }; };
  const cur = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, hf: 66, base: null, dy: 0, dp: 0 };
  const aplicarCam = () => {
    const y = cur.yaw + cur.dy, p = cur.pitch + cur.dp;
    cam.position.copy(cur.pos); cam.lookAt(cur.pos.x + Math.cos(p) * Math.sin(y), cur.pos.y + Math.sin(p), cur.pos.z + Math.cos(p) * Math.cos(y));
    let vf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cur.hf) / 2) / cam.aspect);
    vf = Math.min(vf, THREE.MathUtils.degToRad(66)); cam.fov = THREE.MathUtils.radToDeg(vf); cam.updateProjectionMatrix();
    desenhar();
  };

  const desenhar = () => renderer.render(cena, cam);
  const ajustar = () => { const { width, height } = palco.getBoundingClientRect(); if (!width || !height) return; renderer.setSize(width, height, false); cam.aspect = width / height; aplicarCam(); };
  new ResizeObserver(ajustar).observe(palco);

  // exploração por arraste: a câmera gira no lugar, dentro de limites (nunca atravessa parede)
  const tela = renderer.domElement; let arr = null;
  tela.addEventListener('pointerdown', (e) => { if (e.button) return; arr = { x: e.clientX, y: e.clientY, dy: cur.dy, dp: cur.dp, id: e.pointerId }; });
  tela.addEventListener('pointermove', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    if (Math.abs(e.clientX - arr.x) > 4) { try { tela.setPointerCapture(e.pointerId); } catch { /* ok */ } }
    const lim = cur.base ? cur.base.lim : 0.5;
    cur.dy = THREE.MathUtils.clamp(arr.dy + (e.clientX - arr.x) * 0.0035, -lim, lim);
    cur.dp = THREE.MathUtils.clamp(arr.dp + (e.clientY - arr.y) * 0.0025, -0.22, 0.18);
    tela.classList.add('arrastando'); aplicarCam();
  });
  const soltar = () => { arr = null; tela.classList.remove('arrastando'); };
  tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar); tela.addEventListener('lostpointercapture', soltar);

  let anim = 0, pausada = false, fimAnim = null;
  const irPara = (nome, animar) => {
    const v = VISTAS[nome] || VISTAS.entrada, a = angulos(v); cancelAnimationFrame(anim); cur.base = v;
    const fim = { pos: v3(v.pos), yaw: a.yaw, pitch: a.pitch, hf: v.hf };
    fimAnim = () => { Object.assign(cur, { pos: fim.pos.clone(), yaw: fim.yaw, pitch: fim.pitch, hf: fim.hf, dy: 0, dp: 0 }); aplicarCam(); fimAnim = null; };
    if (!animar || pausada) { fimAnim(); return; }
    const ini = { pos: cur.pos.clone(), yaw: cur.yaw + cur.dy, pitch: cur.pitch + cur.dp, hf: cur.hf }; cur.dy = 0; cur.dp = 0;
    let dYaw = fim.yaw - ini.yaw; dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
    const t0 = performance.now(), dur = 800;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cur.pos.lerpVectors(ini.pos, fim.pos, e); cur.yaw = ini.yaw + dYaw * e; cur.pitch = ini.pitch + (fim.pitch - ini.pitch) * e; cur.hf = ini.hf + (fim.hf - ini.hf) * e; aplicarCam();
      if (k < 1) anim = requestAnimationFrame(passo); else fimAnim && fimAnim();
    };
    anim = requestAnimationFrame(passo);
  };

  const ACAB = { cal: '#EDE7DC', argila: '#B9785A' };
  const api = {
    canvas: tela, cena, renderer, cam,
    vista: irPara,
    acabamento(t) {
      const rip = t === 'ripado'; ripado.visible = rip; faceFundo.visible = !rip; rodFundo.visible = !rip;
      if (!rip) M.fundo.color.set(ACAB[t] || ACAB.cal);
      desenhar();
    },
    luz(t) {
      const L = LUZ[t] || LUZ.dia;
      renderer.toneMappingExposure = L.exp; sol.color.set(L.sol[0]); sol.intensity = L.sol[1];
      sol.position.copy(sol.target.position).add(v3(L.sol[2]).normalize().multiplyScalar(11));
      ceuLuz.intensity = L.ceu; hemi.intensity = L.hemi; cena.environment = ENV[t] || ENV.dia;
      ceuU.topo.value.set(L.topo); ceuU.horiz.value.set(L.horiz); ceuU.base.value.set(L.base); cena.fog.color.set(L.nevoa);
      luzPend.intensity = L.pend; luzPiso.intensity = L.piso; luzCoz.intensity = L.coz;
      fachadaMat.emissiveIntensity = L.janelas; cena.traverse((o) => { if (o.material && o.material.emissiveMap === T.fachadaLuz) o.material.emissiveIntensity = L.janelas; });
      M.cortina.emissiveIntensity = L.cortina; M.cortina.emissive.set(t === 'tarde' ? '#FFC9A0' : '#FFF6E6');
      M.cupula.emissiveIntensity = L.cup; M.lampada.color.set(L.pend ? '#FFE9C8' : '#D8D2C8');
      desenhar();
    },
    layout(t) {
      const a = t === 'antes';
      antes.visible = a; plafon.visible = a; jantar.visible = !a; pendente.visible = !a;
      tapete.position.set(a ? -1.75 : -1.5, 0, a ? -0.95 : -0.75); tapete.scale.set(a ? 0.75 : 1, 1, a ? 0.72 : 1);
      centro.position.set(a ? -1.6 : -1.45, 0, a ? -0.25 : -0.5);
      lumPiso.position.set(a ? -0.15 : -2.73, 0, a ? -1.7 : -1.68);
      desenhar();
    },
    pausar(p) { pausada = p; if (p && fimAnim) { cancelAnimationFrame(anim); fimAnim(); } },
    ajustar, desenhar,
  };
  ajustar();
  return api;
}
