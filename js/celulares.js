/* Dois celulares em 3D (um no estilo iOS, outro no estilo Android) para a apresentação do Firme.
   Precisa do THREE r128 carregado antes. Procura #palco-cel; sem THREE ou sem WebGL, mostra a imagem estática. */
{
  const palco = document.getElementById('palco-cel');
  const T = window.THREE;

  const mostrarEstatico = () => {
    if (!palco) return;
    palco.classList.add('cel-sem-gl');
    palco.classList.remove('cel-pronto');
    const img = palco.querySelector('.cel-estatico');
    if (img) img.hidden = false;
  };

  const temGL = () => {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  };

  const iniciar = () => {
    const tela = palco.querySelector('canvas');
    const tagIos = palco.querySelector('.cel-tag-ios');
    const tagAndroid = palco.querySelector('.cel-tag-android');
    const preferencia = matchMedia('(prefers-reduced-motion: reduce)');
    let calmo = preferencia.matches;
    const teste = /[?&]teste\b/.test(location.search);
    const GRAU = Math.PI / 180;
    const estudio = criarEstudio(palco, tela, mostrarEstatico);
    const {r, cena, cam, ios, celular} = estudio;
    const android = celular({
      L: 7.2, E: 0.85, raio: 0.78, raioTela: 0.56, chanfro: 0.07, borda: 0.13, bordaTopo: 0.19, bordaBase: 0.25,
      recorte: 'furo', camera: 'coluna', imagem: palco.dataset.telaAndroid || 'img/tela-android.jpg',
      aro: new T.MeshStandardMaterial({ color: 0x3b3f47, metalness: 0.9, roughness: 0.4 }),
      costas: new T.MeshStandardMaterial({ color: 0x1b2236, metalness: 0.25, roughness: 0.55 }),
      botoes: [[1, 3.4, 2.0], [1, 1.25, 1.0]]
    });

    // pose final de cada um (o grupo inteiro recebe o paralaxe)
    const grupo = new T.Group();
    cena.add(grupo);
    const pecas = [
      { g: ios, x: -3.45, y: -0.35, z: 1.2, ry: -21 * GRAU, rz: -4 * GRAU, fase: 0, atraso: 0, lado: -1 },
      { g: android, x: 3.95, y: 0.4, z: -1.3, ry: 18 * GRAU, rz: 5 * GRAU, fase: 2.1, atraso: 0.12, lado: 1 }
    ];
    pecas.forEach(pc => grupo.add(pc.g));

    // ---------- chão: sombra de contato e brilho ----------
    const mancha = (paradas) => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const x = c.getContext('2d'), grad = x.createRadialGradient(128, 128, 0, 128, 128, 128);
      paradas.forEach(pp => grad.addColorStop(pp[0], pp[1]));
      x.fillStyle = grad;
      x.fillRect(0, 0, 256, 256);
      return new T.CanvasTexture(c);
    };
    const txSombra = mancha([[0, 'rgba(0,0,0,.85)'], [0.45, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']]);
    const txBrilho = mancha([[0, 'rgba(96,132,255,.5)'], [0.5, 'rgba(79,193,198,.16)'], [1, 'rgba(79,193,198,0)']]);
    const yChao = Math.min(pecas[0].y - ios.userData.A / 2, pecas[1].y - android.userData.A / 2) - 0.7;
    const noChao = (tx, w, d, x, z, opacidade, aditivo) => {
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: opacidade, toneMapped: false, blending: aditivo ? T.AdditiveBlending : T.NormalBlending }));
      m.rotation.x = -Math.PI / 2;
      m.scale.set(w, d, 1);
      m.position.set(x, yChao, z);
      m.userData.opacidade = opacidade;
      grupo.add(m);
      return m;
    };
    const brilhoChao = noChao(txBrilho, 23, 7.5, 0.3, -0.4, 0.6, true);
    pecas.forEach(pc => { pc.sombra = noChao(txSombra, pc.g.userData.L * 1.5, 3.6, pc.x, pc.z, 0.75, false); pc.sombra.rotation.z = pc.ry; });
    // halo atrás, pra soltar os aparelhos do fundo
    const halo = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshBasicMaterial({ map: txBrilho, transparent: true, depthWrite: false, opacity: 0.32, toneMapped: false, blending: T.AdditiveBlending }));
    halo.position.set(0.4, 0.6, -7);
    grupo.add(halo);

    // ---------- enquadramento: os dois aparelhos cabem em qualquer proporção ----------
    const pontos = [], alvo = new T.Vector3(), aux = new T.Vector3(), eul = new T.Euler(), dir = new T.Vector3(0, Math.sin(7 * GRAU), Math.cos(7 * GRAU));
    const ancoras = [];
    pecas.forEach(pc => {
      const u = pc.g.userData;
      eul.set(0, pc.ry, pc.rz, 'YXZ');
      [-1, 1].forEach(sx => [-1, 1].forEach(sy => [-1, 1].forEach(sz => {
        pontos.push(new T.Vector3(sx * u.L / 2, sy * u.A / 2, sz * u.E / 2).applyEuler(eul).add(aux.set(pc.x, pc.y, pc.z)));
      })));
      pc.ancora = new T.Vector3(0, u.A / 2 + 0.85, 0);
      ancoras.push(new T.Vector3(0, u.A / 2 + 1.3, 0).applyEuler(eul).add(aux.set(pc.x, pc.y, pc.z)));
    });
    pontos.push(new T.Vector3(-7.6, yChao, 0), new T.Vector3(7.9, yChao, 0), new T.Vector3(0, yChao, 4.2));   // o chão e a frente do brilho também cabem
    ancoras.forEach(a => pontos.push(a));
    new T.Box3().setFromPoints(pontos).getCenter(alvo);
    const cabe = d => {
      cam.position.copy(alvo).addScaledVector(dir, d);
      cam.lookAt(alvo);
      cam.updateMatrixWorld();
      for (let i = 0; i < pontos.length; i++) {
        aux.copy(pontos[i]).project(cam);
        if (Math.abs(aux.x) > 0.93 || Math.abs(aux.y) > 0.95) return false;
      }
      return true;
    };
    let larg = 1, alt = 1;
    const enquadrar = () => {
      cam.aspect = larg / alt;
      cam.near = 1; cam.far = 600;
      cam.updateProjectionMatrix();
      let a = 12, bx = 400;
      for (let i = 0; i < 22; i++) { const m = (a + bx) / 2; if (cabe(m)) bx = m; else a = m; }
      cabe(bx);
      cam.near = Math.max(1, bx - 24);
      cam.far = bx + 60;
      cam.updateProjectionMatrix();
    };

    // ---------- quadro ----------
    let px = 0, py = 0, alvoX = 0, alvoY = 0, tempo = 0, pronto = false;
    const suave = k => 1 - Math.pow(1 - Math.min(Math.max(k, 0), 1), 3);
    const tagDe = [tagIos, tagAndroid], tamTag = [[0, 0], [0, 0]];
    const medirTags = () => tagDe.forEach((el, i) => { if (el) tamTag[i] = [el.offsetWidth, el.offsetHeight]; });

    const desenhar = (t, dt) => {
      const k = dt > 0 ? 1 - Math.exp(-dt * 5) : 1;
      px += (alvoX - px) * k;
      py += (alvoY - py) * k;
      grupo.rotation.y = px * 10 * GRAU;
      grupo.rotation.x = py * 5 * GRAU;
      pecas.forEach(pc => {
        const e = calmo ? 1 : suave((t - pc.atraso) / 1.2);
        const vai = calmo ? 0 : e;
        const boia = Math.sin(t * (2 * Math.PI / 6.5) + pc.fase) * 0.13 * vai;
        const balanco = Math.sin(t * 0.55 + pc.fase * 1.7) * 2.2 * GRAU * vai;
        pc.g.position.set(pc.x, pc.y - (1 - e) * 5 + boia, pc.z);
        pc.g.rotation.set((1 - e) * 0.38, pc.ry + balanco + (1 - e) * pc.lado * 0.95, pc.rz * e, 'YXZ');
        pc.sombra.material.opacity = pc.sombra.userData.opacidade * e * (1 - boia * 0.9);
        const s = 1 + boia * 0.5;
        pc.sombra.scale.set(pc.g.userData.L * 1.5 * s, 3.6 * s, 1);
      });
      const eg = calmo ? 1 : suave(t / 1.3);
      brilhoChao.material.opacity = brilhoChao.userData.opacidade * eg;
      halo.material.opacity = 0.32 * eg;
      r.render(cena, cam);
      // etiquetas seguem a âncora em cima de cada aparelho, sem sair do palco
      pecas.forEach((pc, i) => {
        const el = tagDe[i];
        if (!el) return;
        aux.copy(pc.ancora);
        pc.g.localToWorld(aux);
        aux.project(cam);
        const x = (aux.x * 0.5 + 0.5) * larg - tamTag[i][0] / 2, y = (-aux.y * 0.5 + 0.5) * alt - tamTag[i][1] / 2;
        const cx = Math.max(4, Math.min(x, larg - tamTag[i][0] - 4)), cy = Math.max(4, Math.min(y, alt - tamTag[i][1] - 4));
        el.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      });
    };

    // ---------- laço: só roda com o palco na tela e a aba visível ----------
    let rodando = false, pedido = 0, ultimo = 0, naTela = true, manual = false;
    const laco = agora => {
      if (!rodando) return;
      const dt = Math.min((agora - ultimo) / 1000, 0.05);
      ultimo = agora;
      tempo += dt;
      desenhar(tempo, dt);
      pedido = requestAnimationFrame(laco);
    };
    const ligar = () => {
      const deve = pronto && !palco.classList.contains("cel-sem-gl") && naTela && !document.hidden && !calmo && !manual;
      if (deve && !rodando) { rodando = true; ultimo = performance.now(); pedido = requestAnimationFrame(laco); }
      else if (!deve && rodando) { rodando = false; cancelAnimationFrame(pedido); }
    };
    const medir = () => {
      larg = Math.max(palco.clientWidth, 1);
      alt = Math.max(palco.clientHeight, 1);
      r.setSize(larg, alt, false);
      enquadrar();
      medirTags();
      if (pronto) desenhar(tempo, 0);
    };
    new ResizeObserver(medir).observe(palco);
    medir();
    new IntersectionObserver(es => { naTela = es[es.length - 1].isIntersecting; ligar(); }).observe(palco);
    document.addEventListener('visibilitychange', ligar);
    preferencia.addEventListener('change', () => {
      calmo = preferencia.matches;
      alvoX = alvoY = 0;
      if (calmo && pronto) desenhar(tempo, 0);
      ligar();
    });

    // paralaxe só com mouse ou caneta
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || manual || !naTela || calmo) return;
      const c = palco.getBoundingClientRect();
      alvoX = Math.max(-1, Math.min(1, (e.clientX - (c.left + c.width / 2)) / (window.innerWidth / 2)));
      alvoY = Math.max(-1, Math.min(1, (e.clientY - (c.top + c.height / 2)) / (window.innerHeight / 2)));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { if (!manual) { alvoX = 0; alvoY = 0; } });
    tela.addEventListener('webglcontextlost', e => { e.preventDefault(); rodando = false; cancelAnimationFrame(pedido); mostrarEstatico(); });

    let avisar = null;
    const comecar = () => {
      if (estudio.faltam > 0 || pronto) return;
      pronto = true;
      tempo = calmo ? 10 : 0;
      desenhar(tempo, 0);
      palco.classList.add('cel-pronto');
      ligar();
      if (avisar) avisar();
    };
    estudio.aoCarregar(comecar);

    if (teste) {
      window.__cel = {
        pronto: new Promise(ok => { if (pronto) ok(); else avisar = ok; }),
        tempo: t => { manual = true; ligar(); tempo = t; desenhar(t, 0); },
        ponteiro: (x, y) => { manual = true; ligar(); alvoX = x; alvoY = y; px = x; py = y; desenhar(tempo, 0); }
      };
    }
  };

  if (palco) {
    if (!T || !temGL()) mostrarEstatico();
    else { try { iniciar(); } catch (e) { mostrarEstatico(); } }
  }
}
