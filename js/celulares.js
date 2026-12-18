/* Dois celulares em 3D (um no estilo iOS, outro no estilo Android) para o topo do site.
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
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const teste = /[?&]teste\b/.test(location.search);
    const GRAU = Math.PI / 180;
    const PROPORCAO = 844 / 390;               // proporção das telas (altura / largura)

    // ---------- renderizador ----------
    const r = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.setClearColor(0x000000, 0);

    const cena = new T.Scene();
    const cam = new T.PerspectiveCamera(24, 1, 1, 400);

    // ---------- ambiente de estúdio, feito em código (sem arquivo HDR) ----------
    {
      const pm = new T.PMREMGenerator(r);
      const amb = new T.Scene();
      amb.add(new T.Mesh(new T.BoxGeometry(90, 90, 90), new T.MeshBasicMaterial({ color: 0x060a1c, side: T.BackSide })));
      const painel = (cor, forca, w, h, pos, giro) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(forca), side: T.DoubleSide }));
        m.position.set(pos[0], pos[1], pos[2]);
        m.lookAt(0, 0, 0);
        if (giro) m.rotateZ(giro);
        amb.add(m);
      };
      painel(0xffffff, 7, 34, 12, [0, 34, 10]);                 // luz principal, de cima
      painel(0xdfe7ff, 2.2, 44, 8, [0, -30, 16]);               // rebatida de baixo
      painel(0xffffff, 5, 2.6, 30, [-21, 5, 21], 26 * GRAU);    // faixa que risca o vidro do celular da esquerda
      painel(0xffffff, 5, 2.6, 30, [18, 6, 24], -24 * GRAU);    // faixa que risca o vidro do celular da direita
      painel(0x4fc1c6, 7, 7, 30, [-30, 2, -16]);                // contraluz água
      painel(0xf7e463, 6, 7, 30, [30, 4, -16]);                 // contraluz amarelo
      painel(0x3b4fd8, 3, 30, 30, [0, 0, -40]);                 // fundo azul
      cena.environment = pm.fromScene(amb, 0.035).texture;
      pm.dispose();
      amb.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }

    cena.add(new T.HemisphereLight(0xdfe7ff, 0x0b1433, 0.35));
    const chave = new T.DirectionalLight(0xffffff, 0.9);
    chave.position.set(-6, 14, 18);
    cena.add(chave);
    const bordaAgua = new T.PointLight(0x4fc1c6, 1.6, 70);
    bordaAgua.position.set(-14, 3, -9);
    cena.add(bordaAgua);
    const bordaSol = new T.PointLight(0xf7e463, 1.3, 70);
    bordaSol.position.set(14, 6, -10);
    cena.add(bordaSol);

    // ---------- peças ----------
    const forma = (w, h, raio) => {
      const s = new T.Shape(), x = -w / 2, y = -h / 2, q = Math.PI / 2;
      s.moveTo(x + raio, y);
      s.lineTo(x + w - raio, y);
      s.absarc(x + w - raio, y + raio, raio, -q, 0, false);
      s.lineTo(x + w, y + h - raio);
      s.absarc(x + w - raio, y + h - raio, raio, 0, q, false);
      s.lineTo(x + raio, y + h);
      s.absarc(x + raio, y + h - raio, raio, q, 2 * q, false);
      s.lineTo(x, y + raio);
      s.absarc(x + raio, y + raio, raio, 2 * q, 3 * q, false);
      return s;
    };
    const chapa = (w, h, raio, mat, seg) => new T.Mesh(new T.ShapeGeometry(forma(w, h, raio), seg || 16), mat);
    const preto = new T.MeshBasicMaterial({ color: 0x020305, toneMapped: false });
    const recorte = new T.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    const lente = new T.MeshBasicMaterial({ color: 0x0d1736, toneMapped: false });
    const brilhoLente = new T.MeshBasicMaterial({ color: 0x3a4f96, toneMapped: false });
    const reflexo = new T.MeshStandardMaterial({ color: 0x000000, roughness: 0.07, metalness: 0, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false });
    const vidroLente = new T.MeshStandardMaterial({ color: 0x05070d, roughness: 0.06, metalness: 0.4 });
    const anis = r.capabilities.getMaxAnisotropy();
    const carregador = new T.TextureLoader();
    let faltam = 0, aoCarregarTudo = null;

    const textura = (src, aoCarregar) => {
      faltam++;
      const tx = carregador.load(src, () => { faltam--; aoCarregar(); if (faltam === 0 && aoCarregarTudo) aoCarregarTudo(); }, undefined, () => mostrarEstatico());
      tx.encoding = T.sRGBEncoding;
      tx.anisotropy = anis;
      if (!r.capabilities.isWebGL2) { tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; }
      return tx;
    };

    const celular = cfg => {
      const g = new T.Group();
      const b = cfg.chanfro;
      const lt = cfg.L - 2 * b - 2 * cfg.borda;              // largura da tela
      const at = lt * PROPORCAO;                              // altura da tela
      const A = at + 2 * b + cfg.bordaTopo + cfg.bordaBase;   // altura do aparelho
      const zf = cfg.E / 2;
      const yTela = (cfg.bordaBase - cfg.bordaTopo) / 2;

      // corpo: tampas (frente e costas) num material, aro no outro
      const gc = new T.ExtrudeGeometry(forma(cfg.L - 2 * b, A - 2 * b, cfg.raio - b), { depth: cfg.E - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 20 });
      gc.translate(0, 0, -(cfg.E - 2 * b) / 2);
      g.add(new T.Mesh(gc, [cfg.costas, cfg.aro]));

      // frente: vidro preto, tela, recorte da câmera e o reflexo por cima de tudo
      const frente = chapa(cfg.L - 2 * b, A - 2 * b, cfg.raio - b, preto, 20);
      frente.position.z = zf + 0.004;
      g.add(frente);

      const gt = new T.ShapeGeometry(forma(lt, at, cfg.raioTela), 20);
      const p = gt.attributes.position, uv = gt.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / lt + 0.5, p.getY(i) / at + 0.5);
      uv.needsUpdate = true;
      const matTela = new T.MeshBasicMaterial({ color: 0x111111, toneMapped: false });
      matTela.map = textura(cfg.imagem, () => { matTela.color.set(0xffffff); matTela.needsUpdate = true; });
      const visor = new T.Mesh(gt, matTela);
      visor.position.set(0, yTela, zf + 0.008);
      g.add(visor);

      const topoTela = yTela + at / 2, pt = lt / 390;       // 1 ponto da tela, em unidades
      if (cfg.recorte === 'pilula') {
        const pw = 122 * pt, ph = 35 * pt;
        const pil = chapa(pw, ph, ph / 2, recorte, 12);
        pil.position.set(0, topoTela - 12 * pt - ph / 2, zf + 0.012);
        g.add(pil);
        const l1 = new T.Mesh(new T.CircleGeometry(ph * 0.25, 24), lente);
        l1.position.set(pw / 2 - ph * 0.55, pil.position.y, zf + 0.014);
        g.add(l1);
        const l2 = new T.Mesh(new T.CircleGeometry(ph * 0.08, 12), brilhoLente);
        l2.position.set(l1.position.x - ph * 0.08, l1.position.y + ph * 0.08, zf + 0.016);
        g.add(l2);
      } else {
        const rf = 9.5 * pt, yf = topoTela - 21 * pt;
        const aroFuro = new T.Mesh(new T.CircleGeometry(rf * 1.14, 32), new T.MeshBasicMaterial({ color: 0x15181d, toneMapped: false }));
        aroFuro.position.set(0, yf, zf + 0.011);
        g.add(aroFuro);
        const furo = new T.Mesh(new T.CircleGeometry(rf, 32), recorte);
        furo.position.set(0, yf, zf + 0.012);
        g.add(furo);
        const l1 = new T.Mesh(new T.CircleGeometry(rf * 0.52, 24), lente);
        l1.position.set(0, yf, zf + 0.014);
        g.add(l1);
        const l2 = new T.Mesh(new T.CircleGeometry(rf * 0.16, 12), brilhoLente);
        l2.position.set(-rf * 0.16, yf + rf * 0.16, zf + 0.016);
        g.add(l2);
      }

      const vidro = chapa(cfg.L - 2 * b, A - 2 * b, cfg.raio - b, reflexo, 20);
      vidro.position.z = zf + 0.02;
      g.add(vidro);

      // botões laterais
      cfg.botoes.forEach(bt => {
        const m = new T.Mesh(new T.BoxGeometry(0.12, bt[2], cfg.E * 0.36), cfg.aro);
        m.position.set(bt[0] * (cfg.L / 2 + 0.005), bt[1], 0);
        g.add(m);
      });

      // costas: lentes genéricas
      const zc = -zf;
      const fazLente = (x, y, raio) => {
        const base = new T.Mesh(new T.CylinderGeometry(raio, raio, 0.14, 40), cfg.aro);
        base.rotation.x = Math.PI / 2;
        base.position.set(x, y, zc - 0.07);
        g.add(base);
        const anel = new T.Mesh(new T.TorusGeometry(raio * 0.8, raio * 0.09, 12, 40), cfg.aro);
        anel.position.set(x, y, zc - 0.15);
        g.add(anel);
        const v = new T.Mesh(new T.CircleGeometry(raio * 0.74, 32), vidroLente);
        v.rotation.y = Math.PI;
        v.position.set(x, y, zc - 0.145);
        g.add(v);
      };
      if (cfg.camera === 'ilha') {
        const lado = 3.3, cx = cfg.L / 2 - 0.42 - lado / 2, cy = A / 2 - 0.42 - lado / 2;
        const gi = new T.ExtrudeGeometry(forma(lado - 0.08, lado - 0.08, 0.86), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 14 });
        const ilha = new T.Mesh(gi, cfg.costas);
        ilha.rotation.y = Math.PI;
        ilha.position.set(cx, cy, zc);
        g.add(ilha);
        fazLente(cx + 0.78, cy + 0.74, 0.62);
        fazLente(cx + 0.78, cy - 0.74, 0.62);
        fazLente(cx - 0.72, cy, 0.62);
      } else {
        for (let i = 0; i < 3; i++) fazLente(cfg.L / 2 - 1.35, A / 2 - 1.45 - i * 1.72, 0.6);
      }

      g.userData = { L: cfg.L, A: A, E: cfg.E };
      return g;
    };

    const ios = celular({
      L: 7.15, E: 0.83, raio: 1.16, raioTela: 0.94, chanfro: 0.055, borda: 0.155, bordaTopo: 0.155, bordaBase: 0.155,
      recorte: 'pilula', camera: 'ilha', imagem: palco.dataset.telaIos || 'img/tela-ios.jpg',
      aro: new T.MeshStandardMaterial({ color: 0xc9c2b5, metalness: 0.92, roughness: 0.34 }),
      costas: new T.MeshStandardMaterial({ color: 0x9a968e, metalness: 0.35, roughness: 0.62 }),
      botoes: [[1, 2.3, 1.9], [-1, 4.55, 0.55], [-1, 3.35, 1.05], [-1, 2.05, 1.05]]
    });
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
      const deve = pronto && naTela && !document.hidden && !calmo && !manual;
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

    // paralaxe só com mouse ou caneta
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || manual) return;
      const c = palco.getBoundingClientRect();
      alvoX = Math.max(-1, Math.min(1, (e.clientX - (c.left + c.width / 2)) / (window.innerWidth / 2)));
      alvoY = Math.max(-1, Math.min(1, (e.clientY - (c.top + c.height / 2)) / (window.innerHeight / 2)));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { if (!manual) { alvoX = 0; alvoY = 0; } });
    tela.addEventListener('webglcontextlost', e => { e.preventDefault(); rodando = false; cancelAnimationFrame(pedido); mostrarEstatico(); });

    let avisar = null;
    const comecar = () => {
      if (faltam > 0 || pronto) return;
      pronto = true;
      tempo = calmo ? 10 : 0;
      desenhar(tempo, 0);
      palco.classList.add('cel-pronto');
      ligar();
      if (avisar) avisar();
    };
    aoCarregarTudo = comecar;   // as texturas avisam quando a última chegar
    comecar();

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
