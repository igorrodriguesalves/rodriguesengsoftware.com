// Vista explodida de um app: camadas que se afastam e se juntam. Precisa do THREE r128 global.
{
const preferencia = matchMedia('(prefers-reduced-motion: reduce)');
let calmo = preferencia.matches;
const temGL = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } })();
if (window.THREE && temGL && document.getElementById('palco-camadas')) {
  const T = THREE;
  // ---------- vista explodida do app ----------
  const palco = document.getElementById('palco-camadas');
  const tela = palco.querySelector('canvas');
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new T.Scene();
  const cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(6.4, 5.2, 8.0);
  cam.lookAt(0, 0, 0);
  const tudo = new T.Group();
  cena.add(tudo);

  const COR = { linha: 0xdfe7ff, agua: 0x54b6ff, sol: 0x99ccff, brasa: 0x007aff, azul: 0x3b4fd8 };
  const mat = (c, o) => new T.LineBasicMaterial({ color: c, transparent: true, opacity: o });
  const seg = (pts, m) => new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), m);
  const v = (x, y, z) => new T.Vector3(x, y, z);

  // contorno de retângulo arredondado no plano XZ, como pares de segmentos
  function ret(w, d, rr, y = 0, n = 6) {
    const pts = [], c = [[w / 2 - rr, d / 2 - rr, 0], [-w / 2 + rr, d / 2 - rr, Math.PI / 2], [-w / 2 + rr, -d / 2 + rr, Math.PI], [w / 2 - rr, -d / 2 + rr, Math.PI * 1.5]];
    const contorno = [];
    c.forEach(([cx, cz, a0]) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; contorno.push(v(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr)); } });
    contorno.forEach((p, i) => { pts.push(p, contorno[(i + 1) % contorno.length]); });
    return pts;
  }
  function circ(cx, cz, rr, y = 0, n = 28) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; pts.push(v(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr), v(cx + Math.cos(b) * rr, y, cz + Math.sin(b) * rr)); }
    return pts;
  }
  function placa(w, d) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: 0x4087eb, transparent: true, opacity: 0.07, side: T.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  const W = 2.6, D = 4.6;
  const camadas = [];
  function camada(nome, desenhar) {
    const g = new T.Group();
    g.add(placa(W, D));
    g.add(seg(ret(W, D, 0.28), mat(COR.linha, 0.9)));
    desenhar(g);
    tudo.add(g);
    camadas.push({ g, nome });
  }
  // 1. interface: o celular com cartões
  camada('Interface', g => {
    g.add(seg(ret(W - 0.3, D - 0.5, 0.18), mat(COR.linha, 0.45)));
    g.add(seg(circ(-0.7, -1.6, 0.26), mat(COR.agua, 1)));
    g.add(seg([v(-0.3, 0, -1.72), v(0.9, 0, -1.72), v(-0.3, 0, -1.5), v(0.5, 0, -1.5)], mat(COR.linha, 0.8)));
    [[-0.85, 2.1, 0.75], [0.0, 2.1, 0.6], [0.75, 2.1, 0.6]].forEach(([z, w, h]) => {
      g.add(seg(ret(w, h, 0.1).map(p => p.clone().add(v(0, 0, z))), mat(z < 0 ? COR.sol : COR.linha, z < 0 ? 0.95 : 0.6)));
    });
    g.add(seg(ret(1.5, 0.36, 0.17).map(p => p.clone().add(v(0, 0, 1.75))), mat(COR.agua, 1)));
  });
  // 2. regras do negócio: grafo de nós
  camada('Regras do negócio', g => {
    const nos = [[-0.7, -1.5], [0.6, -1.1], [-0.4, -0.2], [0.8, 0.4], [-0.8, 0.9], [0.3, 1.6]];
    const arestas = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]];
    const p = [];
    arestas.forEach(([a, b]) => p.push(v(nos[a][0], 0, nos[a][1]), v(nos[b][0], 0, nos[b][1])));
    g.add(seg(p, mat(COR.linha, 0.55)));
    nos.forEach(([x, z], i) => g.add(seg(circ(x, z, 0.16), mat(i === 3 ? COR.brasa : COR.agua, 1))));
  });
  // 3. API e nuvem: placa com trilhas
  camada('API e nuvem', g => {
    const p = [];
    for (let i = -3; i <= 3; i++) { p.push(v(-1.0, 0, i * 0.55), v(1.0, 0, i * 0.55)); }
    for (let i = -1; i <= 1; i++) { p.push(v(i * 0.75, 0, -1.9), v(i * 0.75, 0, 1.9)); }
    g.add(seg(p, mat(COR.linha, 0.22)));
    g.add(seg(ret(1.1, 1.1, 0.12), mat(COR.sol, 0.95)));
    g.add(seg(ret(0.7, 0.7, 0.08), mat(COR.sol, 0.5)));
  });
  // 4. dados: o cilindro do banco
  camada('Dados', g => {
    [-0.35, 0, 0.35].forEach((y, i) => g.add(seg(circ(0, 0, 0.85, y, 40), mat(i === 1 ? COR.agua : COR.linha, i === 1 ? 1 : 0.7))));
    const p = [];
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(a => p.push(v(Math.cos(a) * 0.85, -0.35, Math.sin(a) * 0.85), v(Math.cos(a) * 0.85, 0.35, Math.sin(a) * 0.85)));
    g.add(seg(p, mat(COR.linha, 0.5)));
  });

  // conectores tracejados entre as camadas e pacotes de dados
  const cantos = [[W / 2 - 0.28, D / 2 - 0.28], [-W / 2 + 0.28, D / 2 - 0.28], [W / 2 - 0.28, -D / 2 + 0.28], [-W / 2 + 0.28, -D / 2 + 0.28], [0, 0]];
  const pino = new T.Group();
  tudo.add(pino);
  const conectores = cantos.map(([x, z], i) => {
    const l = new T.Line(new T.BufferGeometry().setFromPoints([v(x, -0.5, z), v(x, 0.5, z)]), new T.LineDashedMaterial({ color: i === 4 ? COR.sol : COR.linha, transparent: true, opacity: i === 4 ? 0.7 : 0.35, dashSize: 0.08, gapSize: 0.08 }));
    l.computeLineDistances();
    pino.add(l);
    return l;
  });
  const pacotes = [];
  const geoP = new T.SphereGeometry(0.06, 12, 12);
  for (let i = 0; i < 6; i++) {
    const m = new T.Mesh(geoP, new T.MeshBasicMaterial({ color: i % 3 === 0 ? COR.brasa : COR.sol }));
    const [x, z] = cantos[i % cantos.length];
    pacotes.push({ m, x, z, f: i / 6, dir: i % 2 ? 1 : -1 });
    tudo.add(m);
  }

  // rótulos em HTML que seguem as camadas
  const rotulos = camadas.map((c, i) => {
    const el = document.createElement('span');
    el.className = 'rotulo';
    el.textContent = c.nome;
    palco.appendChild(el);
    return el;
  });

  let mx = 0, my = 0, ver = true, t0 = performance.now();
  palco.addEventListener('pointermove', e => { if (calmo || e.pointerType === 'touch') return; const b = palco.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - 0.5; my = (e.clientY - b.top) / b.height - 0.5; });
  palco.addEventListener('pointerleave', () => { mx = 0; my = 0; });

  function medir() {
    const w = palco.clientWidth, h = palco.clientHeight;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < 460 ? 40 : 34;
    tudo.position.x = w < 460 ? -0.6 : -0.8;
    cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(() => { medir(); if (calmo) quadro(0); });
  ro.observe(palco);
  medir();

  const tmp = new T.Vector3();
  function quadro(agora) {
    const t = calmo ? 2.6 : (agora - t0) / 1000;
    const abre = 0.5 - 0.5 * Math.cos(t * 0.55);
    const gap = 0.55 + 0.95 * abre;
    camadas.forEach((c, i) => { c.g.position.y = (1.5 - i) * gap; });
    pino.scale.y = gap * 3;
    conectores.forEach(l => l.material.opacity = (l.material.color.getHex() === COR.sol ? 0.7 : 0.35) * (0.4 + 0.6 * abre));
    pacotes.forEach(p => {
      const f = (p.f + t * 0.12 * p.dir + 10) % 1;
      p.m.position.set(p.x, (f - 0.5) * gap * 3, p.z);
      p.m.visible = abre > 0.15;
    });
    tudo.rotation.y = -0.35 + Math.sin(t * 0.18) * 0.18 + mx * 0.5;
    tudo.rotation.x = my * 0.18;
    r.render(cena, cam);
    palco.classList.add("pronto");
    const w = palco.clientWidth, h = palco.clientHeight;
    camadas.forEach((c, i) => {
      tmp.set(W / 2 + 0.15, 0, -D / 2 + 0.3);
      c.g.localToWorld(tmp);
      tmp.project(cam);
      const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
      rotulos[i].style.transform = `translate(${Math.max(0, Math.min(x, w - rotulos[i].offsetWidth - 8))}px, ${y - 8}px)`;
    });
  }
  let pedido = 0;
  function laco(agora) { quadro(agora); if (ver && !calmo && !document.hidden) pedido = requestAnimationFrame(laco); }
  const io = new IntersectionObserver(es => { ver = es[0].isIntersecting; cancelAnimationFrame(pedido); if (ver) pedido = requestAnimationFrame(laco); });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(pedido);
    if (ver && !document.hidden) pedido = requestAnimationFrame(laco);
  });
  preferencia.addEventListener('change', () => {
    calmo = preferencia.matches;
    mx = my = 0;
    cancelAnimationFrame(pedido);
    if (ver && !document.hidden) pedido = requestAnimationFrame(laco);
  });
  tela.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(pedido);
    io.disconnect();
    ro.disconnect();
    ver = false;
    palco.classList.remove('pronto');
    rotulos.forEach(el => el.remove());
  });
  io.observe(palco);
  quadro(calmo ? 0 : t0 + 2600);
}
}
