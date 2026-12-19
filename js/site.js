(() => {
  const toggle = document.querySelector('.menu-btn');
  const menu = document.querySelector('#menu');
  function expand(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('aberto', open);
    if (open) menu.querySelector('a').focus();
  }
  toggle.addEventListener('click', () => expand(!menu.classList.contains('aberto')));
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) expand(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('header')) expand(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('aberto')) {
      expand(false);
      toggle.focus();
    }
  });

  const modal = document.querySelector('dialog');
  if (!modal) return;
  const layers = document.querySelector('#palco-camadas');
  const scripts = new Map();
  function load(src) {
    if (!scripts.has(src)) scripts.set(src, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    }));
    return scripts.get(src);
  }
  const scene = file => load('vendor/three.min.js').then(() => load('js/' + file))
    .catch(() => { /* As duas cenas têm imagens alternativas. */ });
  // Os dois palcos reutilizam a mesma geometria e a iluminação de estúdio.
  const dispositivos = () => Promise.all([
    load('vendor/three.min.js'),
    load('js/estudio.js'),
    location.protocol === 'file:' ? load('js/texturas-locais.js') : Promise.resolve()
  ]);
  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  const vitrine = document.querySelector('.vitrine');
  // Preserva a capa estática quando a página abre por uma seção do portfólio.
  let naCapa = false;
  const iniciarCapa = () => {
    if (!naCapa || movimento.matches) return;
    observarCapa.disconnect();
    movimento.removeEventListener('change', iniciarCapa);
    dispositivos().then(() => load('js/vitrine.js')).catch(() => {});
  };
  const observarCapa = new IntersectionObserver(([entry]) => {
    naCapa = entry.isIntersecting;
    iniciarCapa();
  });
  observarCapa.observe(vitrine);
  movimento.addEventListener('change', iniciarCapa);
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      observer.disconnect();
      scene('camadas.js');
    }
  }, {rootMargin:'400px'});
  observer.observe(layers);
  document.querySelector('#ampliar').addEventListener('click', () => {
    modal.showModal();
    dispositivos().then(() => scene('celulares.js')).catch(() => {});
  });
  modal.querySelector('.fechar').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => {
    if (e.target !== modal) return;
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientY < b.top || e.clientX > b.right || e.clientY > b.bottom) modal.close();
  });
})();
