// Um relógio por cena, em segundos. A posição é preservada ao rolar ou mudar de aba.
(() => {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
  const limitar = x => Math.max(0, Math.min(1, x));
  const suave = x => { x = limitar(x); return x*x*(3-2*x); };
  const trecho = (t, inicio, duracao) => suave((t-inicio)/duracao);
  const janela = (t, inicio, fim, d = .55) => trecho(t,inicio,d) - trecho(t,fim,d);
  const modal = document.querySelector('dialog');

  function animar(raiz, alvo, ciclo, desenhar) {
    const botoes = raiz.querySelector('.controles');
    const alternar = botoes.querySelector('.alternar');
    let pausado = reduzido.matches, visivel = false, tempo = 0, quadro = 0, anterior = 0;
    let manual = false, soltar, teclado = false;
    const demo = raiz.matches('.app');
    function liberar() {
      clearTimeout(soltar);
      manual = false;
      raiz.classList.remove('manual');
      ativar();
    }
    function interagir(segundos) {
      if (segundos !== undefined) {
        manual = true;
        raiz.classList.add('manual');
        tempo = segundos;
        desenhar(tempo, tempo, 0);
        ativar();
      }
      clearTimeout(soltar);
      soltar = setTimeout(liberar, 5600);
    }
    function tick(agora) {
      const delta = anterior ? Math.min(.08, (agora-anterior)/1000) : 0;
      anterior = agora;
      tempo += delta;
      desenhar(tempo % ciclo, tempo, delta);
      quadro = requestAnimationFrame(tick);
    }
    function ativar() {
      cancelAnimationFrame(quadro);
      anterior = 0;
      if (visivel && !document.hidden && !pausado && !manual && !teclado && !modal.open) quadro = requestAnimationFrame(tick);
      const acao = (pausado || manual) ? 'Reproduzir' : 'Pausar';
      alternar.setAttribute('aria-label', acao + ' ' + alternar.dataset.nome);
      alternar.title = acao;
      botoes.classList.toggle('parado', pausado || manual);
    }
    function reiniciar() {
      tempo = 0;
      pausado = false;
      liberar();
    }
    alternar.addEventListener('click', () => { pausado = !(pausado || manual); liberar(); });
    botoes.querySelector('.repetir').addEventListener('click', reiniciar);
    new IntersectionObserver(([entry]) => {
      visivel = entry.isIntersecting && entry.intersectionRatio >= .18;
      ativar();
    }, {threshold:[0,.18]}).observe(alvo);
    new MutationObserver(ativar).observe(modal, {attributes:true,attributeFilter:['open']});
    document.addEventListener('visibilitychange', ativar);
    reduzido.addEventListener('change', () => { pausado = reduzido.matches; ativar(); });
    if (demo) {
      const pontos = alvo.querySelector('.pontos');
      for (const [id, label, x, y, w, h, proximo] of regioes[raiz.classList.contains('fisio') ? 'fisio' : 'firme']) {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.setAttribute('aria-label', label);
        botao.dataset.tela = id;
        botao.setAttribute('style', 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%');
        botao.addEventListener('pointerenter', e => {
          if (e.pointerType === 'touch') return;
          if (manual) interagir();
          else if (!pausado) {
            // Estabiliza a tela enquanto o visitante escolhe a próxima ação.
            clearTimeout(soltar);
            manual = true;
            raiz.classList.add('manual');
            ativar();
            soltar = setTimeout(liberar, 3800);
          }
        });
        botao.addEventListener('click', e => {
          const viaTeclado = e.detail === 0;
          interagir(proximo);
          if (viaTeclado) pontos.querySelector('button:not([hidden])')?.focus({preventScroll:true});
        });
        botao.hidden = true;
        pontos.appendChild(botao);
      }
      alvo.addEventListener('pointerleave', () => {
        if (manual && !pausado) { clearTimeout(soltar); soltar=setTimeout(liberar,1300); }
      });
      alvo.addEventListener('pointermove', e => {
        if (reduzido.matches || e.pointerType === 'touch') return;
        const b = alvo.getBoundingClientRect();
        const x = (e.clientX-b.left)/b.width-.5, y = (e.clientY-b.top)/b.height-.5;
        alvo.parentElement.style.transform = 'perspective(850px) rotateX('+(-y*5)+'deg) rotateY('+(x*8)+'deg)';
      });
      alvo.addEventListener('pointerleave', () => { alvo.parentElement.style.transform = ''; });
      // Mantém a tela estável até o foco sair do aparelho.
      alvo.addEventListener('focusin', e => {
        if (e.target.matches(':focus-visible')) { teclado = true; ativar(); }
      });
      alvo.addEventListener('focusout', e => {
        if (!alvo.contains(e.relatedTarget)) { teclado = false; ativar(); }
      });
      desenhar(0,0,0);
    }
    botoes.hidden = false;
  }

  function tocar(el, t, gestos) {
    const gesto = gestos.find(([tempo]) => t >= tempo && t < tempo+.72);
    if (!gesto) { el.style.opacity = 0; return; }
    const [tempo, x, y] = gesto;
    const dt = t-tempo, onda = trecho(dt,.22,.48);
    el.style.left = x + '%';
    el.style.top = y + '%';
    el.style.opacity = trecho(dt,0,.13) - trecho(dt,.41,.3);
    el.style.transform = 'translate(-50%,-50%) scale(' + (1-.29*janela(dt,.11,.26,.12)) + ')';
    el.style.setProperty('--onda', 1+onda*1.8);
    el.style.setProperty('--intensidade', 1-onda);
  }
  function deslocar(el, x, y=0) {
    el.style.transform = 'translate3d('+x+'%,'+y+'%,0)';
  }

  // x, y, largura e altura em porcentagem do visor. O destino é um instante estável da animação.
  const regioes = {
    fisio: [
      ['dia','Ver agenda',2,24,96,14,15],
      ['dia','Registrar evolução',2,40,96,15,8.65],
      ['dia','Abrir prontuário',2,68,96,25,3.1],
      ['agenda','Voltar ao dia',0,3,100,97,.35],
      ['prontuario','Voltar ao dia',0,3,100,20,.35],
      ['prontuario','Ver evolução',40,23,37,12,8.65],
      ['prontuario','Voltar ao dia',0,36,100,64,.35],
      ['evolucao','Voltar ao dia',0,3,100,97,.35]
    ],
    firme: [
      ['dia','Iniciar treino',4,86,92,13,5.4],
      ['serie','Concluir série',8,67,84,17,9.35],
      ['resumo','Voltar ao treino',0,2,24,20,.3]
    ]
  };
  function mostrarPontos(raiz,id) {
    const grupo = raiz.querySelector('.pontos');
    if (grupo.dataset.atual === id) return;
    grupo.dataset.atual = id;
    for (const botao of grupo.children) botao.hidden = botao.dataset.tela !== id;
  }

  const fisio = document.querySelector('.fisio');
  const dia = fisio.querySelector('.dia');
  const agenda = fisio.querySelector('.agenda');
  const prontuario = fisio.querySelector('.prontuario');
  const evolucao = fisio.querySelector('.evolucao');
  const toqueFisio = fisio.querySelector('.toque');
  const gestosFisio = [[1.55,86,86],[5.22,11,9.5],[7.24,86,47.6],[11.63,11,9.5],[13.11,89,32]];
  animar(fisio, fisio.querySelector('.visor'), 17.6, t => {
    const p = janela(t,1.86,5.55), e = janela(t,7.55,11.96);
    const a = janela(t,13.44,16.0);
    mostrarPontos(fisio, p>.94?'prontuario':e>.94?'evolucao':a>.94?'agenda':p+e+a<.06?'dia':'');
    deslocar(agenda,101*(1-a));
    deslocar(dia,-18*(p+e+a));
    dia.style.filter = 'brightness('+(1-.17*(p+e+a))+')';
    deslocar(prontuario,101*(1-p));
    deslocar(evolucao,101*(1-e));
    tocar(toqueFisio, t, gestosFisio);
  });

  const firme = document.querySelector('.firme');
  const treino = firme.querySelector('.dia');
  const folha = firme.querySelector('.folha');
  const registrar = folha.querySelector('.registrar');
  const barras = [...firme.querySelectorAll('.marcas i')];
  const fim = firme.querySelector('.resumo');
  const toqueFirme = firme.querySelector('.toque');
  const gestosFirme = [[2.4,50,92],[6.1,50,77],[11.2,10.8,10.8]];
  animar(firme, firme.querySelector('.visor'), 13.7, t => {
    // A ficha entre as duas capturas é uma ilustração da última série.
    const ficha = janela(t,2.72,7.42,.52);
    const resumo = janela(t,7.15,11.5,.6);
    mostrarPontos(firme, resumo>.94?'resumo':ficha>.94?'serie':ficha+resumo<.06?'dia':'');
    deslocar(treino,0,-3*ficha);
    treino.style.filter = 'brightness('+(1-.5*ficha)+')';
    const rotulo = t>6.4 && t<8.5 ? 'Série concluída' : 'Concluir série';
    if (rotulo !== registrar.textContent) registrar.textContent = rotulo;
    folha.style.transform = 'translate3d(0,'+((1-ficha)*180)+'%,0) rotate('+(-ficha)+'deg)';
    barras.forEach((b,i) => b.style.setProperty('--feito', trecho(t,i<3 ? 3.48+i*.36 : 6.37,.34)));
    deslocar(fim,0,101*(1-resumo));
    tocar(toqueFirme,t,gestosFirme);
  });

  const palco = document.querySelector('.vitrine');
  const tablet = palco.querySelector('.tablet'), celular = palco.querySelector('.telefone');
  const dica = palco.querySelector('.orientacao-capa');
  const app = palco.querySelector('.entrada-app'), painel = palco.querySelector('.entrada-bi');
  function identificar(e) {
    if (e.target.closest('.controles')) return null;
    if (window.apontarVitrine && palco.classList.contains('modelos')) return window.apontarVitrine(e);
    if (e.target===app) return {tipo:'app'};
    if (e.target===painel) return {tipo:'bi'};
    return null;
  }
  let ultimaPosicao = null, destaqueAtual = null;
  function destacar(item) {
    destaqueAtual = item;
    palco.dataset.alvo = item?.tipo || '';
    dica.textContent = item?.texto || (item?.tipo==='app' ? 'Explorar o Firme' : item ? 'Explorar o painel' : '');
    palco.style.setProperty('--realce',item?.tipo ? '1' : '0');
    window.destacarVitrine?.(item);
  }
  palco.addEventListener('pointermove',e => {
    if (e.pointerType==='touch') return;
    ultimaPosicao = e.target.closest('.controles') ? null : {clientX:e.clientX,clientY:e.clientY};
    destacar(identificar(e));
  });
  palco.addEventListener('pointerleave',()=>{ultimaPosicao = null; destacar(null);});
  palco.addEventListener('pointerdown', e => { if (e.pointerType==='touch') ultimaPosicao = null; });
  palco.addEventListener('click',e=>{
    if (e.target.closest('.controles')) return;
    const item = e.detail === 0 ? {tipo:e.target===app?'app':'bi'} : identificar(e);
    ultimaPosicao = null;
    if (!item) {e.preventDefault();return;}
    e.preventDefault();
    if (item.mes != null) window.painelRodrigues.escolher(item.mes);
    const destino = item.tipo === 'app' ? '#firme' : '#powerbi';
    location.hash = destino;
    document.querySelector(destino).scrollIntoView({block:'start'});
    destacar(null);
  });
  for (const link of [app,painel]) {
    link.addEventListener('focus',()=>{ if (link.matches(':focus-visible')) destacar({tipo:link===app?'app':'bi'}); });
    link.addEventListener('blur',()=>destacar(null));
  }

  animar(palco, palco, 16, (t,tempo,delta) => {
    if (window.desenharVitrine) {
      window.desenharVitrine(t,tempo,delta);
      // A projeção muda com o giro, mesmo quando a mão fica parada.
      if (ultimaPosicao && window.apontarVitrine) {
        const hit = window.apontarVitrine(ultimaPosicao);
        if (hit?.tipo !== destaqueAtual?.tipo || hit?.mes !== destaqueAtual?.mes) destacar(hit);
      }
    } else {
      // Alternativa com perspectiva CSS, inclusive quando o navegador não tem WebGL.
      const onda = Math.sin(t*Math.PI/4), lateral = Math.sin(t*Math.PI/8);
      tablet.style.transform = 'translateY('+(-2*onda)+'%) rotateY('+(-15+11*lateral)+'deg) rotateX('+(6+4*onda)+'deg) rotateZ('+(5-3*lateral)+'deg)';
      celular.style.transform = 'translateY('+(3*onda)+'%) rotateY('+(12-14*lateral)+'deg) rotateX('+(4-5*onda)+'deg) rotateZ('+(-7+4*lateral)+'deg)';
    }
  });
})();
