
{
const raiz = document.getElementById('powerbi');
if (raiz) {
  const q = s => raiz.querySelector(s);
  const preferencia = matchMedia('(prefers-reduced-motion: reduce)');
  let calmo = preferencia.matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const ht = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; };
  const formatos = [0,1,2].map(d => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const nf = (v, d = 0) => formatos[d].format(v);
  const mm = v => 'R$ ' + nf(v, 2) + ' MM';
  const tudo = v => v.reduce((s, x) => s + x, 0);
  const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const ANOS = [2025, 2026], CANAIS = ['Todos', 'Site', 'App'];
  const pagamentos = [
    ['Pix', '#1f9d62'], ['Crédito', '#3b4fd8'], ['Boleto', '#d99a00'], ['Débito', '#e8452c']
  ];
  const sinal = (x, d, u) => { const y = +x.toFixed(d); return (y > 0 ? '+' : y < 0 ? '−' : '') + nf(Math.abs(y), d) + u; };
  const reais = v => 'R$ ' + nf(v, 2);
  const variacao = (v, m) => [(v / m - 1) * 100, 1, '%'];
  const KPI = [
    ['Receita', '#3b4fd8', '<circle cx="12" cy="12" r="9"/><path d="M15 9c-1-3-6-2-6 .5s6 2 6 5-5 3-6 .5m3-9v2m0 8v2"/>', mm, variacao],
    ['Pedidos pagos', '#1f9d62', '<path d="M5 8h14l1 13H4L5 8Zm4 2V6a3 3 0 0 1 6 0v4"/>', v => nf(v), variacao],
    ['Ticket médio', '#1c9aa0', '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>', reais, variacao],
    ['Taxa de conversão', '#c98a00', '<path d="M5 19 19 5"/><circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/>', v => nf(v, 2) + '%', (v, m) => [v - m, 2, ' p.p.']]
  ];

  // Loja fictícia. Cada linha representa um mês de vendas em um canal.
  // Preços em reais inteiros e participação de cada produto nos pedidos.
  const catalogo = [
    ['Fone Bluetooth', 'Áudio', 269, .21],
    ['Smartwatch', 'Acessórios', 479, .14],
    ['Teclado mecânico', 'Informática', 329, .15],
    ['Caixa de som', 'Áudio', 399, .11],
    ['Mouse sem fio', 'Informática', 159, .16],
    ['Monitor 27″', 'Informática', 1199, .045],
    ['Carregador USB-C', 'Acessórios', 129, .12],
    ['Webcam HD', 'Informática', 249, .065]
  ];
  const sazonalidade = [.84, .75, .97, .91, 1.12, 1.08, .94, 1.06, 1.01, 1.15, 1.92, 1.51];
  const distribuir = (valores, total) => {
    // Distribuição por soma acumulada para conservar o total após arredondar.
    const peso = tudo(valores);
    let acumulado = 0, anterior = 0;
    return valores.map(v => {
      acumulado += v;
      const ate = Math.round(total * acumulado / peso);
      const quantidade = ate - anterior;
      anterior = ate;
      return quantidade;
    });
  };
  function vendas(ano, canal, mes) {
    let s = 3953 + ano * 931 + canal * 107 + mes * 779 + mes * mes * 37;
    const sorteio = () => (s = s * 48271 % 2147483647) / 2147483647;
    const app = canal === 2;
    const metaPedidos = Math.round((app ? 2860 : 4150) * (ano ? 1 : .81) * sazonalidade[mes]);
    const metaTicket = app ? 324 : 348;
    const metaConversao = (app ? 3.25 : 2.45) + (mes === 10 ? .55 : mes === 11 ? .2 : 0);
    const visitas = Math.round(metaPedidos * (94 + sorteio() * 12) / metaConversao);
    const pedidos = Math.round(visitas * (metaConversao + sorteio() * .84 - .35) / 100);
    const st = distribuir([app ? 52 : 38, app ? 36 : 45, app ? 5 : 11, 7].map(p => p * (.9 + .2 * sorteio())), pedidos);
    const quantidades = distribuir(catalogo.map(([, , , peso], i) =>
      peso * (.65 + sorteio() * .7) * (app && i === 1 ? 1.4 : 1)), pedidos);
    const unidades = quantidades.map(qtd => qtd + Math.round(qtd * sorteio() * .085));
    return { visitas, pedidos, st, unidades, metaPedidos, metaTicket, metaConversao };
  }
  function consolidar(linhas) {
    const somar = fn => tudo(linhas.map(fn));
    const unidades = catalogo.map((_, i) => somar(l => l.unidades[i]));
    const receita = tudo(catalogo.map((produto, i) => produto[2] * unidades[i]));
    const pedidos = somar(l => l.pedidos);
    const meta = somar(l => l.metaPedidos * l.metaTicket);
    const metaPedidos = somar(l => l.metaPedidos);
    return {
      unidades, receita, pedidos,
      k: [receita / 1e6, pedidos, receita / pedidos, 100 * pedidos / somar(l => l.visitas)],
      m: [meta / 1e6, metaPedidos, meta / metaPedidos, metaPedidos / somar(l => l.metaPedidos / l.metaConversao)],
      st: pagamentos.map((_, i) => somar(l => l.st[i]))
    };
  }
  function dados(ano, canal, periodo = -1) {
    const canais = canal ? [canal] : [1, 2];
    const linhas = MES.map((_, i) => canais.map(c => vendas(ano, c, i)));
    const meses = linhas.map(consolidar);
    const agregado = periodo < 0 ? consolidar(linhas.flat()) : meses[periodo];
    const { k, m, st, unidades, receita, pedidos } = agregado;
    const rows = catalogo.map(([nome, categoria, preco], i) => {
      const valor = preco * unidades[i];
      return { nome, categoria, valor, qtd: unidades[i], participacao: 100 * valor / receita };
    }).sort((x, y) => y.valor - x.valor).slice(0, 5);
    const sp = KPI.map((_, i) => meses.map(l => l.k[i]));
    const prev = meses.map(l => l.m[0]), real = sp[0];
    const top = 2 * Math.ceil(Math.max(...prev, ...real) * 1.04 / 2);
    return { prev, real, top, metaConversao: meses.map(l => l.m[3]), conversao: sp[3], k, m, sp, st, tot: pedidos, rows, rev: 1 };
  }
  const mist = (a, b, e) => typeof b === 'number' ? (typeof a === 'number' ? a : 0) + (b - (typeof a === 'number' ? a : 0)) * e
    : Array.isArray(b) ? b.map((x, i) => mist(a && a[i], x, e))
    : b && typeof b === 'object' ? Object.fromEntries(Object.keys(b).map(k => [k, mist(a && a[k], b[k], e)])) : b;
  const vazio = d => ({ ...mist(null, d, 0), top: d.top, m: d.m, metaConversao: d.metaConversao, conversao: d.conversao, sp: d.sp, rev: 0 });

  // ---------- peças do painel: cada uma registra como se pinta ----------
  const pintores = [];
  let uid = 0;
  function recorte(svg, H) { const id = 'bi-c' + (++uid), r = sv('rect', { x: 0, y: -4, width: 0, height: H + 8 }, sv('clipPath', { id }, sv('defs', {}, svg))); return [r, sv('g', { 'clip-path': `url(#${id})` }, svg)]; }
  function colunas(host, W, H, eixo, grande) {
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Meta e receita de vendas por mês em milhões de reais' }, host);
    const cls = 'bi-ax' + (grande ? ' bi-axm' : ''), L = eixo ? (grande ? 30 : 28) : 2, B = H - (grande ? 20 : 17), T = 6, pw = (W - L - 2) / 12, bw = pw * .33;
    const ticks = [0, .25, .5, .75, 1].map(f => { const y = B - (B - T) * f; sv('line', { x1: L, x2: W - 2, y1: y, y2: y, class: 'bi-gr' }, s); return eixo && sv('text', { x: L - 6, y: y + 3.5, class: cls, 'text-anchor': 'end' }, s); });
    const faixa = sv('rect', { x: L, y: T - 3, width: pw, height: B - T + 6, rx: 5, class: 'bi-fx' }, s);
    const bs = MES.map((m, i) => {
      const x = L + pw * (i + .5), g = sv('g', { class: 'bi-col' }, s);
      sv('text', { x, y: H - 4, class: cls, 'text-anchor': 'middle' }, s).textContent = eixo && !grande ? m : m[0];
      const a = sv('rect', { x: x - bw - .8, width: bw, rx: 2, fill: '#3b4fd8' }, g), b = sv('rect', { x: x + .8, width: bw, rx: 2, fill: '#4fc1c6' }, g);
      sv('rect', { x: L + pw * i, y: 0, width: pw, height: H, fill: 'transparent', 'data-mes': i }, s);
      return [g, a, b];
    });
    pintores.push((d, mes) => {
      ticks.forEach((t, i) => t && (t.textContent = nf(d.top * i / 4, Number.isInteger(d.top / 4) ? 0 : 1)));
      bs.forEach(([g, a, b], i) => {
        [[a, d.prev[i]], [b, d.real[i]]].forEach(([e, v]) => { const h = Math.max((B - T) * v / d.top, 0); e.setAttribute('y', B - h); e.setAttribute('height', h); });
        g.style.opacity = mes < 0 || mes === i ? 1 : .4;
      });
      faixa.style.transform = `translateX(${pw * Math.max(mes, 0)}px)`; faixa.style.opacity = mes < 0 ? 0 : 1;
    });
    return { L, B, T, pw };
  }
  function curva(host, W, H) {
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Conversão mensal de visitas em pedidos pagos e meta de conversão' }, host);
    const L = 34, B = H - 17, T = 8, px = i => L + (W - L - 12) * i / 11, py = v => B - (B - T) * v / 4;
    [0, 1, 2, 3, 4].forEach(v => { sv('line', { x1: L, x2: W - 2, y1: py(v), y2: py(v), class: 'bi-gr' }, s); sv('text', { x: L - 6, y: py(v) + 3.5, class: 'bi-ax', 'text-anchor': 'end' }, s).textContent = v + '%'; });
    MES.forEach((m, i) => i % 2 || (sv('text', { x: px(i), y: H - 4, class: 'bi-ax', 'text-anchor': 'middle' }, s).textContent = m));
    const [clip, g] = recorte(s, H), area = sv('path', { class: 'bi-ar-s' }, g), p1 = sv('path', { class: 'bi-ln bi-ln-p' }, g), p2 = sv('path', { class: 'bi-ln bi-ln-r' }, g);
    const guia = sv('line', { y1: T, y2: B, class: 'bi-guia' }, s), c1 = sv('circle', { r: 4, class: 'bi-pt bi-pt-p' }, s), c2 = sv('circle', { r: 4.5, class: 'bi-pt bi-pt-r' }, s);
    MES.forEach((_,i) => sv('rect', {
      x:px(i)-(W-L-12)/22, y:0, width:(W-L-12)/11, height:H, fill:'transparent', 'data-mes':i
    },s));
    const cam = v => v.map((y, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(y).toFixed(1)).join('');
    pintores.push((d, mes) => {
      p1.setAttribute('d', cam(d.metaConversao)); p2.setAttribute('d', cam(d.conversao)); area.setAttribute('d', cam(d.conversao) + `L${px(11)} ${B}L${px(0)} ${B}Z`);
      clip.setAttribute('width', Math.max(0, W * d.rev));
      const on = mes >= 0 && d.rev > .99;
      [guia, c1, c2].forEach(e => e.style.opacity = on ? 1 : 0);
      if (on) { [guia, c1, c2].forEach((e, i) => e.setAttribute(i ? 'cx' : 'x1', px(mes))); guia.setAttribute('x2', px(mes)); c1.setAttribute('cy', py(d.metaConversao[mes])); c2.setAttribute('cy', py(d.conversao[mes])); }
    });
  }
  function faisca(host, i, cor) {
    const W = 54, H = 26, s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'bi-sp', 'aria-hidden': 'true' }, host);
    const [clip, g] = recorte(s, H), area = sv('path', { fill: cor, opacity: .16 }, g), ln = sv('path', { fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    pintores.push(d => {
      const v = d.sp[i], lo = Math.min(...v), hi = Math.max(...v), am = hi - lo || 1;
      const c = v.map((y, j) => (j ? 'L' : 'M') + (2 + (W - 4) * j / 11).toFixed(1) + ' ' + (H - 3 - (H - 6) * (y - lo) / am).toFixed(1)).join('');
      ln.setAttribute('d', c); area.setAttribute('d', c + `L${W - 2} ${H}L2 ${H}Z`); clip.setAttribute('width', Math.max(0, W * d.rev));
    });
  }
  function kpis(host, n, alto) {
    KPI.slice(0, n).forEach(([rot, cor, ico, fmt, delta], i) => {
      const c = ht('div', 'bi-kpi' + (alto && !i ? ' bi-alto' : ''), alto && !i ? alto : host); c.style.setProperty('--c', cor);
      ht('span', 'bi-ki', c).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ico}</svg>`;
      ht('span', 'bi-kl', c, rot);
      const val = ht('strong', 'bi-kv', c), dl = ht('span', 'bi-kd', c);
      dl.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1 9.500 9h-9z"/></svg><span></span><span class="bi-dr"></span>';
      faisca(c, i, cor);
      const comparacao = ht('button','bi-comparar',c);
      comparacao.type = 'button';
      comparacao.setAttribute('aria-pressed','false');
      comparacao.addEventListener('click', () => {
        comparacao.setAttribute('aria-pressed', String(comparacao.getAttribute('aria-pressed') !== 'true'));
      });
      pintores.push(d => {
        const [x, dec, u] = delta(d.k[i], d.m[i]);
        const valor = 'Meta ' + fmt(d.m[i]);
        comparacao.dataset.meta = valor;
        comparacao.setAttribute('aria-label', rot + '. ' + valor + '. Fixar comparação.');
        val.textContent = fmt(d.k[i]); dl.children[1].textContent = sinal(x, dec, u); dl.children[2].textContent = 'vs. meta';
        dl.className = 'bi-kd ' + (+x.toFixed(dec) >= 0 ? 'bi-up' : 'bi-dn'); dl.style.opacity = d.rev > .98 ? 1 : 0;
      });
    });
  }
  function rosca(host) {
    const s = sv('svg', { viewBox: '0 0 124 124', width: 124, height: 124, role: 'img', 'aria-label': 'Pedidos pagos por forma de pagamento' }, host), R = 46, C = 2 * Math.PI * R;
    sv('circle', { cx: 62, cy: 62, r: R, fill: 'none', stroke: '#e6eaf7', 'stroke-width': 17 }, s);
    const arcos = pagamentos.map(([, cor]) => sv('circle', { cx: 62, cy: 62, r: R, fill: 'none', stroke: cor, 'stroke-width': 17, transform: 'rotate(-90 62 62)' }, s));
    const num = sv('text', { x: 62, y: 66, 'text-anchor': 'middle', class: 'bi-rn' }, s);
    sv('text', { x: 62, y: 81, 'text-anchor': 'middle', class: 'bi-ax' }, s).textContent = 'pedidos';
    const categoria = num.nextElementSibling;
    let sobre = -1, fixo = -1;
    function realcar(indice) {
      sobre = indice;
      arcos.forEach((a,i) => {
        a.style.opacity = indice<0 || i===indice ? 1 : .35;
        a.style.strokeWidth = i===indice ? '21' : '17';
        qs[i].parentElement.classList.toggle('destaque',i===indice);
        qs[i].parentElement.setAttribute('aria-pressed',String(fixo===i));
      });
      num.textContent = nf(indice<0 ? alvo.tot : alvo.st[indice]);
      categoria.textContent = indice<0 ? 'pedidos' : pagamentos[indice][0];
    }
    const ul = ht('ul', 'bi-rl', host);
    const qs = pagamentos.map(([rot, cor]) => {
      const botao = ht('button', '', ht('li', '', ul));
      botao.type = 'button';
      ht('i', 'bi-ponto', botao).style.background = cor;
      botao.append(rot);
      botao.setAttribute('aria-pressed','false');
      return ht('b', '', botao);
    });
    arcos.forEach((a,i)=>{
      const item = qs[i].parentElement;
      for (const ponto of [a,item]) {
        ponto.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch') realcar(i);});
        ponto.addEventListener('pointerleave',()=>realcar(fixo));
        ponto.addEventListener('click',()=>{fixo=fixo===i?-1:i;realcar(fixo);});
      }
    });
    pintores.push(d => {
      let ini = 0; const t = tudo(d.st) || 1;
      arcos.forEach((a, i) => { const len = C * d.st[i] / t; a.setAttribute('stroke-dasharray', `${Math.max(len - 1.5, 0)} ${C}`); a.setAttribute('stroke-dashoffset', -ini); ini += len; });
      num.textContent = nf(sobre<0 ? d.tot : d.st[sobre]); qs.forEach((b, i) => b.textContent = nf(d.st[i]));
    });
  }
  function participacao(barra, rotulo, linha) {
    barra.style.width = linha.participacao + '%';
    rotulo.textContent = nf(linha.participacao, 1) + '%';
  }
  function tabela(host, n) {
    const t = ht('table', 'bi-tb', host);
    t.innerHTML = '<thead><tr><th>Produto</th><th>Categoria</th><th>Participação na receita</th><th class="bi-num">Unidades</th><th class="bi-num">Receita</th></tr></thead>';
    const tb = ht('tbody', '', t);
    const linhas = Array.from({length:n}, () => {
      const tr = ht('tr', '', tb);
      tr.innerHTML = '<td></td><td></td><td><span class="bi-pb"><i></i></span><b></b></td><td class="bi-num"></td><td class="bi-num"></td>';
      return tr;
    });
    pintores.push(d => linhas.forEach((tr,i) => {
      const r = d.rows[i], c = tr.children;
      c[0].textContent = r.nome;
      c[1].textContent = r.categoria;
      participacao(c[2].firstChild.firstChild, c[2].lastChild, r);
      c[3].textContent = nf(r.qtd);
      c[4].textContent = reais(r.valor);
    }));
  }
  function movel(host, o) {
    const cab = ht('div', 'bi-mcab', host); ht('strong', '', cab, 'Power BI · E-commerce');
    ht('small', '', cab, 'Dados fictícios');
    kpis(ht('div', 'bi-mk', host), o.k);
    const cg = ht('div', 'bi-card bi-mg', host);
    ht('div', 'bi-ct', cg, 'Receita mensal (R$ MM)').insertAdjacentHTML('beforeend', '<span class="bi-lg"><span><i style="--c:#3b4fd8"></i>Meta</span><span><i style="--c:#4fc1c6"></i>Receita</span></span>');
    colunas(cg, o.W, o.H, o.eixo, o.grande);
    const leg = ht('p', 'bi-mleg', cg);
    const complemento = ht('div','bi-card bi-complemento',host);
    const abas = ht('div','bi-tipos',complemento);
    const situacao = ht('div','bi-ros',complemento);
    rosca(situacao);
    const avanco = ht('div','bi-avanco',complemento);
    curva(avanco,334,154);
    const info = ht('p','bi-mleg',avanco);
    avanco.hidden = true;
    const opcoes = ['Pagamentos','Conversão'].map((nome, i) => {
      const botao = ht('button','',abas,nome);
      botao.type = 'button';
      botao.setAttribute('aria-pressed',String(i===0));
      botao.addEventListener('click',()=>{
        situacao.hidden = i!==0;
        avanco.hidden = i!==1;
        opcoes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      });
      return botao;
    });
    ht('strong','bi-top',host,'Top 5 produtos por receita');
    const lista = ht('div', 'bi-ml', host);
    const its = Array.from({ length: o.n }, () => { const it = ht('div', 'bi-mi', lista); it.innerHTML = '<span class="bi-min"></span><span class="bi-st"></span><span class="bi-pb"><i></i></span><b></b><span class="bi-mic"></span>'; return it; });
    pintores.push((d, mes) => {
      info.textContent = mes<0 ? 'Toque na curva para comparar a conversão com a meta.' :
        MES[mes]+': meta '+nf(d.metaConversao[mes],2)+'%, conversão '+nf(d.conversao[mes],2)+'%.';
      leg.innerHTML = mes < 0 ? 'Toque em um mês para ver os valores.' : `<b>${MES[mes]}:</b> meta ${mm(d.prev[mes])}, receita ${mm(d.real[mes])}.`;
      its.forEach((it, i) => {
        const r = d.rows[i], c = it.children; it.hidden = !r; if (!r) return;
        c[0].textContent = r.nome;
        c[1].textContent = reais(r.valor);
        participacao(c[2].firstChild, c[3], r);
        c[4].textContent = r.categoria + ' · ' + nf(r.qtd) + ' unidades';
      });
    });
  }

  // ---------- montagem ----------
  const sel = { ano: 1, canal: 0 };
  const tela = q('.bi-tela'), palco = q('.bi-palco'), cena = q('.bi-cena'), escala = q('.bi-escala'), grupo = q('.bi-grupo');
  const com = (s, f) => { const e = q(s); if (e) f(e); };
  let geo = null, hostCol = null, tip = null;
  com('[data-bi=kpis]', e => kpis(e, 4, tela));
  com('[data-bi=col]', e => { hostCol = e; geo = colunas(e, 516, 154, true); });
  com('[data-bi=curva]', e => curva(e, 334, 154));
  com('[data-bi=rosca]', e => rosca(e));
  com('[data-bi=tab]', e => tabela(e, 5));
  com('[data-bi=movel]', e => movel(e, { k: 4, n: 5, W: 320, H: 176, eixo: true, grande: true }));
  if (tela && geo) {
    tip = ht('div', 'bi-tip', tela); tip.setAttribute('aria-hidden', 'true');
    tip.innerHTML = '<b></b><span><i style="--c:#3b4fd8"></i>Meta<em></em></span><span><i style="--c:#4fc1c6"></i>Receita<em></em></span><span><i style="--c:#f7e463"></i>Conversão<em></em></span>';
  }
  const voz = q('[data-bi=voz]');

  let atual = null, alvo = dados(sel.ano, sel.canal), mes = -1, quadro = 0;
  function pinta(d) {
    pintores.forEach(p => p(d, mes));
    if (tip && !compacto.matches) {
      const on = mes >= 0 && d.rev > .99; tip.style.opacity = on ? 1 : 0;
      if (on) {
        const e = tip.querySelectorAll('em');
        const lado = mes < 7 ? 1 : -1;
        tip.style.setProperty('--x', (hostCol.offsetLeft + geo.L + geo.pw * (mes + .5 + lado * .56)) + 'px');
        tip.style.setProperty('--ax', lado > 0 ? '0%' : '-100%');
        tip.style.setProperty('--y', (hostCol.offsetTop + geo.T + 4) + 'px');
        tip.firstChild.textContent = MES[mes] + ' de ' + ANOS[sel.ano];
        e[0].textContent = mm(d.prev[mes]); e[1].textContent = mm(d.real[mes]); e[2].textContent = nf(d.conversao[mes], 2) + '%';
      }
    }
  }
  function vai(novo, dur, de) {
    cancelAnimationFrame(quadro); alvo = novo;
    const ini = de || atual || vazio(novo);
    if (calmo || !dur) { atual = novo; pinta(novo); return; }
    const t0 = performance.now();
    const passo = t => {
      const k = Math.min(Math.max(0, t - t0) / dur, 1);
      atual = k < 1 ? mist(ini, novo, 1 - Math.pow(1 - k, 3)) : novo;
      // A posição dos produtos pode mudar entre meses. Atualiza as linhas em conjunto.
      atual.rows = novo.rows;
      pinta(atual);
      if (k < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  }
  const realca = i => { if (mes===i) return; mes = i; if (atual) pinta(atual); };

  // O mesmo conjunto de filtros acompanha o layout do relatório.
  const barra = q('.bi-barra'), compacto = matchMedia('(max-width: 1010px)');
  const montarBarra = () => (compacto.matches ? q('.bi-mcab') : q('.bi-cab')).after(barra);
  montarBarra();
  compacto.addEventListener('change', () => {
    montarBarra();
    if (atual) pinta(atual);
  });
  raiz.addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    const f = b.dataset.f, v = +b.dataset.v; if (sel[f] === v) return;
    sel[f] = v;
    modo(false);
    raiz.querySelectorAll('[data-f]').forEach(x => { const on = sel[x.dataset.f] === +x.dataset.v; x.setAttribute('aria-pressed', on); });
    const d = dados(sel.ano, sel.canal, Number(seletorMes.value)); vai(d, 500);
    if (voz) voz.textContent = `Mostrando ${ANOS[sel.ano]}, canal ${CANAIS[sel.canal]}, ${seletorMes.selectedOptions[0].text}. Receita ${mm(d.k[0])}, ${nf(d.tot)} pedidos pagos, ticket médio ${reais(d.k[2])} e conversão de ${nf(d.k[3],2)}%.`;
  });
  const seletorMes = q('#mes'), auto = q('.bi-auto');
  let exibido = false, automatico = !calmo, timer = 0, apontando = false;
  const usarMes = (i, anunciar=false) => {
    seletorMes.value = String(i);
    mes = i;
    const d = dados(sel.ano, sel.canal, i);
    vai(d, 340);
    if (anunciar && voz) {
      voz.textContent = (i < 0 ? 'Ano inteiro' : MES[i]) + ', meta de receita ' + mm(d.m[0]) +
        ', receita ' + mm(d.k[0]) + ', ' + nf(d.tot) + ' pedidos pagos, ticket médio ' + reais(d.k[2]) +
        ', meta de conversão ' + nf(d.m[3],2) + '%, conversão ' + nf(d.k[3],2) + '%.';
    }
  };
  function proximoMes() {
    usarMes(Number(seletorMes.value) === 11 ? -1 : Number(seletorMes.value) + 1);
  }
  function agendar() {
    clearTimeout(timer);
    if (automatico && exibido && !apontando && !document.hidden) {
      timer = setTimeout(() => {
        proximoMes();
        agendar();
      }, 2500);
    }
  }
  function modo(ativo) {
    automatico = ativo;
    auto.title = ativo ? 'Pausar' : 'Reproduzir';
    auto.querySelector('path').setAttribute('d',ativo ? 'M3 2h3v12H3zm7 0h3v12h-3z' : 'M3 1l11 7-11 7Z');
    auto.setAttribute('aria-label', (ativo?'Pausar':'Reproduzir')+' demonstração mensal');
    agendar();
  }
  function escolher(i) {
    modo(false);
    usarMes(i,true);
  }
  auto.hidden = false;
  auto.addEventListener('click', () => {
    modo(!automatico);
    if(automatico) proximoMes();
  });
  seletorMes.addEventListener('change', () => escolher(Number(seletorMes.value)));
  seletorMes.addEventListener('pointerdown', () => modo(false));
  seletorMes.addEventListener('keydown', () => modo(false));
  preferencia.addEventListener('change', () => {
    calmo = preferencia.matches;
    if (calmo) vai(alvo, 0);
    modo(!calmo);
  });
  document.addEventListener('visibilitychange', agendar);
  new IntersectionObserver(([entry])=>{
    exibido = entry.isIntersecting && entry.intersectionRatio >= .16;
    if (!exibido) { apontando=false; if (atual) realca(+seletorMes.value); }
    agendar();
  }, {threshold:.16}).observe(q('.bi-vis'));
  raiz.querySelectorAll('[data-bi=col] svg, [data-bi=curva] svg, .bi-mg svg, .bi-avanco svg').forEach(grafico => {
    grafico.addEventListener('pointerover', e => {
      if (e.pointerType==='touch' || !e.target.hasAttribute('data-mes')) return;
      apontando = true;
      agendar();
      realca(+e.target.dataset.mes);
    });
    grafico.addEventListener('pointerleave', () => {
      apontando = false;
      realca(+seletorMes.value);
      agendar();
    });
    grafico.addEventListener('click', e => {
      if (e.target.hasAttribute('data-mes')) escolher(+e.target.dataset.mes);
    });
  });
  // Os dados da capa e do relatório têm a mesma origem.
  const referencia = dados(1,0);
  window.painelRodrigues = {
    detalhe(i) {
      return { mes:MES[i], meta:mm(referencia.prev[i]), receita:mm(referencia.real[i]) };
    },
    escolher(i) {
      if (sel.ano!==1) q('button[data-f="ano"][data-v="1"]').click();
      if (sel.canal!==0) q('button[data-f="canal"][data-v="0"]').click();
      escolher(i);
    }
  };
  modo(automatico);
  vai(alvo, 0);
  // escala do palco e inclinação que acompanha o ponteiro
  if (palco && cena && escala && grupo) {
    let rx = 2, ry = -3, ax = rx, ay = ry, giro = 0;
    const repouso = () => calmo || !fino ? [0, 0] : [2, -3];
    const aplica = () => { grupo.style.setProperty('--bi-rx', ax.toFixed(2) + 'deg'); grupo.style.setProperty('--bi-ry', ay.toFixed(2) + 'deg'); };
    const gira = () => { ax += (rx - ax) * .08; ay += (ry - ay) * .08; aplica(); giro = Math.abs(rx - ax) + Math.abs(ry - ay) > .02 ? requestAnimationFrame(gira) : 0; };
    const mede = () => {
      const w = palco.clientWidth; if (!w) return;

      const s = Math.min(1, w / 1000);
      escala.style.setProperty('--bi-s', s); cena.style.height = 780 * s + 'px';
      [rx, ry] = repouso(); if (calmo || !giro) { ax = rx; ay = ry; aplica(); }
    };
    const roBi = new ResizeObserver(mede); roBi.observe(palco); mede();
    preferencia.addEventListener('change', mede);
    if (fino) {
      palco.addEventListener('pointermove', e => { if (calmo) return; const b = palco.getBoundingClientRect(), [bx, by] = repouso(); rx = bx - ((e.clientY - b.top) / b.height - .5) * 2.1; ry = by + ((e.clientX - b.left) / b.width - .5) * 3.5; if (!giro) giro = requestAnimationFrame(gira); });
      palco.addEventListener('pointerleave', () => { [rx, ry] = repouso(); if (!giro) giro = requestAnimationFrame(gira); });
    }
  }
}
}
