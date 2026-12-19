// Sequência em perspectiva, com dois objetos rígidos e um relatório desenhado na textura.
(() => {
  const palco = document.querySelector('.vitrine');
  const tela = palco.querySelector('canvas');
  const T = window.THREE;
  const rad = Math.PI/180;
  const fallback = () => {
    palco.classList.remove('modelos');
    window.desenharVitrine = null;
    window.destacarVitrine = window.apontarVitrine = null;
  };
  if (!T || !window.WebGLRenderingContext ||
      !(tela.getContext('webgl2',{alpha:true,antialias:true}) || tela.getContext('webgl',{alpha:true,antialias:true}))) return;
  tela.addEventListener('webglcontextlost', fallback);
  const limite = x => Math.max(0, Math.min(1,x));
  function curva(t) {
    const x = limite(t);
    return x*x*x*(10+x*(6*x-15));
  }
  const ease = t => 1-Math.pow(1-limite(t),3);
  const foco = (t,a,b,c,d) => curva((t-a)/(b-a)) - curva((t-c)/(d-c));

  async function montar() {
    const base = new Image();
    base.src = window.texturasLocais?.['img/painel.svg'] || 'img/painel.svg';
    await base.decode();
    const estudio = criarEstudio(palco, tela, fallback);
    const {r, cena, cam, ios, celular} = estudio;
    const superficie = document.createElement('canvas');
    superficie.width = 960; superficie.height = 680;
    const ctx = superficie.getContext('2d');
    const mapa = new T.CanvasTexture(superficie);
    mapa.encoding = T.sRGBEncoding;
    mapa.anisotropy = Math.min(4,r.capabilities.getMaxAnisotropy());
    mapa.generateMipmaps = false;
    mapa.minFilter = T.LinearFilter;
    const tablet = celular({
      L:20.7, E:.57, raio:1.19, raioTela:.72, chanfro:.066,
      borda:.48, bordaTopo:.48, bordaBase:.48, proporcao:680/960, mapa,
      aro:new T.MeshStandardMaterial({color:0xc0cad4, metalness:.87, roughness:.3}),
      costas:new T.MeshStandardMaterial({color:0x444b59, metalness:.72, roughness:.45}),
      botoes:[[1,5.2,1.2]]
    });
    cena.add(tablet,ios);
    const sombra = document.createElement('canvas');
    sombra.width = sombra.height = 128;
    const sc = sombra.getContext('2d');
    const grad = sc.createRadialGradient(64,64,12,64,64,64);
    grad.addColorStop(0,'rgba(1,9,24,.58)'); grad.addColorStop(1,'rgba(1,9,24,0)');
    sc.fillStyle = grad; sc.fillRect(0,0,128,128);
    const reflexo = new T.Mesh(new T.PlaneGeometry(10,19), new T.MeshBasicMaterial({
      map: new T.CanvasTexture(sombra),transparent:true,depthWrite:false,toneMapped:false
    }));
    cena.add(reflexo);
    const alcance = 75;
    cam.position.set(0,0,alcance);
    function medir() {
      const w = tela.clientWidth, h = tela.clientHeight;
      if (!w || !h) return;
      r.setSize(w,h,false);
      cam.aspect = w/h;
      cam.fov = Math.atan(15/(alcance*cam.aspect))*2/rad;
      cam.updateProjectionMatrix();
      if (palco.classList.contains('modelos')) r.render(cena,cam);
    }
    new ResizeObserver(medir).observe(tela);
    medir();

    const ray = new T.Raycaster(), cursor = new T.Vector2();
    const fone = ios.getObjectByName('visor');
    const relatorio = tablet.getObjectByName('visor');
    let apontado = null, mesAtivo = -1, focoApp = 0, focoBI = 0;
    window.apontarVitrine = e => {
      const area = tela.getBoundingClientRect();
      cursor.set((e.clientX-area.left)/area.width*2-1,1-2*(e.clientY-area.top)/area.height);
      ray.setFromCamera(cursor,cam);
      const hit = ray.intersectObjects([fone,relatorio],false)[0];
      if (!hit) return null;
      if (hit.object===fone) return {tipo:'app'};
      const x=hit.uv.x*960, y=(1-hit.uv.y)*680;
      if (x>=82 && x<574 && y>=350 && y<=630) {
        const mes = Math.floor((x-82)/41);
        const d = window.painelRodrigues.detalhe(mes);
        return {tipo:'bi',mes,texto:d.mes+' · Realizado '+d.realizado};
      }
      return {tipo:'bi'};
    };
    window.destacarVitrine = item => {
      apontado = item;
      const indice = item?.mes ?? -1;
      if (indice !== mesAtivo) {
        mesAtivo = indice;
        grafico(1,indice);
        r.render(cena,cam);
      }
    };
    function realceMes(i) {
      const x = 82+41*i;
      const d = window.painelRodrigues.detalhe(i);
      ctx.fillStyle='rgba(31,68,202,.12)';
      ctx.fillRect(x,358,41,268);
      ctx.fillStyle='#102044';
      const left = i<7 ? x+45 : x-219;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(left,384,214,100,11);
      else ctx.rect(left,384,214,100);
      ctx.fill();
      ctx.fillStyle='#fff';
      ctx.font='bold 19px Arial';
      ctx.fillText(d.mes+' de 2026',left+13,411);
      ctx.font='17px Arial';
      ctx.fillText('Previsto   '+d.previsto,left+13,440);
      ctx.fillText('Realizado '+d.realizado,left+13,467);
    }

    let ultimo = -1;
    function grafico(k,indice) {
      // Recompõe só enquanto é necessário, mantendo os valores do painel de referência.
      const passo = Math.round(60*k) + 100*(indice+1);
      if (passo === ultimo) return;
      ultimo = passo;
      ctx.drawImage(base,0,0,960,680);
      if (k < 1) {
        ctx.fillStyle = 'white';
        for (let i=0; i<24; i++) {
          const x = 88+41*Math.floor(i/2)+15*(i%2);
          const h = ease((k-.019*i)/.53)*238;
          ctx.fillRect(x-1,360,15,Math.max(0,236-h));
        }
        ctx.beginPath();
        ctx.arc(780,422,85,Math.PI*(ease(k)*2-.5),Math.PI*1.5);
        ctx.lineWidth = 36; ctx.strokeStyle = 'white'; ctx.stroke();
      }
      if (indice>=0) realceMes(indice);
      mapa.needsUpdate = true;
    }

    let alvoX=0, alvoY=0, mx=0, my=0;
    const banner = palco.closest('.hero');
    banner.addEventListener('pointermove', e => {
      if (e.pointerType==='touch') return;
      const b=banner.getBoundingClientRect();
      alvoX = 2*(e.clientX-b.left)/b.width-1;
      alvoY = 2*(e.clientY-b.top)/b.height-1;
    }, {passive:true});
    banner.addEventListener('pointerleave', () => {alvoX=alvoY=0;});
    let inicio, anterior=-1;
    function desenhar(t,tempo,dt) {
      if (inicio === undefined || tempo < anterior) inicio = tempo;
      anterior = tempo;
      const s = tempo-inicio;
      t = s%16;
      const entrada = 1-ease(s/1.65);
      const chega = 1-ease((s-.15)/1.65);
      const amortecer = 1-Math.exp(-dt*5);
      focoApp += ((apontado?.tipo==='app'?1:0)-focoApp)*amortecer;
      focoBI += ((apontado?.tipo==='bi'?1:0)-focoBI)*amortecer;
      const destaque = foco(t,1.9,4.6,5.3,8.3)*(1-focoBI-focoApp)+focoApp;
      const dados = foco(t,8,10.4,11.7,14.8)*(1-focoBI-focoApp)+focoBI;
      const osc = Math.sin(t*Math.PI/4), arco = Math.sin(t*Math.PI/8);
      const peso = 1-Math.exp(-dt*5);
      mx += (alvoX-mx)*peso;
      my += (alvoY-my)*peso;
      // As trajetórias se cruzam só na projeção. O telefone permanece à frente.
      tablet.position.set(2.18+1.8*entrada+.18*arco+.22*dados+.34*destaque,
        .81-.19*osc-1.4*entrada+.21*dados, -1.75-4*entrada-2.7*destaque+2.15*dados);
      tablet.rotation.set((4+3*osc+10*entrada+my*4)*rad,
        (-13-21*entrada-7*destaque+17*dados+mx*5)*rad,(-4.5-5*entrada+4*dados+1.2*arco)*rad,'YXZ');
      ios.position.set(-7.72+.21*destaque-.76*dados+.55*chega,
        -1.45+.24*osc+.3*destaque-1.0*chega,6.6+3.75*destaque-1.2*dados);
      ios.rotation.set((-3-3*osc-12*chega+my*5)*rad,
        (13+26*chega-22*destaque+7*dados+mx*8)*rad,(7.3+6*chega-5.5*destaque+1.8*arco)*rad,'YXZ');
      reflexo.position.set(ios.position.x+.68,ios.position.y-.45,4.8);
      reflexo.rotation.z = ios.rotation.z;
      // Gráficos na entrada e a cada retorno do painel ao primeiro plano.
      const progresso = limite((s-.12)/1.85);
      const mostra = !apontado && t>=9.6 && t<13.8;
      grafico(mesAtivo>=0?1:progresso,mostra ? (t<11.8 ? 6 : 9) : mesAtivo);
      r.render(cena,cam);
      palco.classList.add('modelos');
    }
    estudio.aoCarregar(() => { window.desenharVitrine = desenhar; });
  }
  montar().catch(fallback);
})();
