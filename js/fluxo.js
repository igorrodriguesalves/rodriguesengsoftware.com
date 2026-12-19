// Simulação local. As decisões só alteram a apresentação do fluxo.
(() => {
  const fluxo = document.querySelector('.fluxo');
  if (!fluxo) return;
  const q = s => fluxo.querySelector(s);
  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  const ramos = fluxo.querySelectorAll('.ramo button');
  const acoes = q('.fluxo-acoes');
  const repetir = q('.fluxo-repetir');
  const painel = q('.mensagem');
  const titulo = q('h3'), texto = q('[role="status"] p');
  const inicial = [titulo.textContent, texto.textContent];
  const retornos = {
    sim: ['Visita confirmada', 'O Outlook adicionou a visita ao calendário e enviou o convite para Marina.', 'Outlook'],
    nao: ['Tarefa criada', 'Marina recebeu a tarefa de propor outra data. O horário continua livre no calendário.', 'Planner']
  };
  let temporizador;
  function depois(ms, fn) {
    clearTimeout(temporizador);
    if (movimento.matches) fn();
    else temporizador = setTimeout(fn, ms);
  }
  function canal(nome, seletor) {
    q('.fluxo-canal').textContent = nome;
    q('.fluxo-icone').replaceChildren(q(seletor + ' svg').cloneNode(true));
  }
  function iniciar() {
    clearTimeout(temporizador);
    delete fluxo.dataset.rota;
    fluxo.dataset.fase = 'inicio';
    q('.conexao').getAnimations?.({subtree:true}).forEach(a => a.currentTime = 0);
    canal('Microsoft Teams', '.etapa');
    [titulo.textContent, texto.textContent] = inicial;
    repetir.hidden = true;
    acoes.hidden = false;
    ramos.forEach(b => b.disabled = false);
    painel.removeAttribute('aria-busy');
    depois(800, () => fluxo.dataset.fase = 'decisao');
  }
  function decidir(rota, teclado) {
    if (acoes.hidden) return;
    const [fim, descricao, app] = retornos[rota];
    fluxo.dataset.rota = rota;
    fluxo.dataset.fase = 'executando';
    painel.setAttribute('aria-busy','true');
    acoes.hidden = true;
    ramos.forEach(b => b.disabled = true);
    repetir.hidden = false;
    repetir.textContent = rota === 'sim' ? 'Criando evento…' : 'Criando tarefa…';
    repetir.setAttribute('aria-disabled','true');
    if (teclado) repetir.focus({preventScroll:true});
    depois(850, () => {
      fluxo.dataset.fase = 'fim';
      canal(app, '.' + rota);
      titulo.textContent = fim;
      texto.textContent = descricao;
      repetir.textContent = 'Simular novamente';
      repetir.removeAttribute('aria-disabled');
      painel.removeAttribute('aria-busy');
    });
  }
  fluxo.addEventListener('click', e => {
    const botao = e.target.closest('button[data-rota]');
    if (botao) decidir(botao.dataset.rota, e.detail === 0);
  });
  q('.fluxo-reset').addEventListener('click', iniciar);
  repetir.addEventListener('click', e => {
    if (fluxo.dataset.fase !== 'fim') return;
    iniciar();
    if (e.detail === 0) acoes.firstElementChild.focus({preventScroll:true});
  });
  canal('Microsoft Teams', '.etapa');
  const observador = new IntersectionObserver(([entrada]) => {
    if (entrada.intersectionRatio < .22) return;
    observador.disconnect();
    if (fluxo.dataset.fase === 'aguardando') iniciar();
  }, {threshold:0.22});
  observador.observe(fluxo);
})();
