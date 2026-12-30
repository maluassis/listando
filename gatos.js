// Os dois gatos do app: o preto (rabo torto) e o branco (manchas e rabo marrons).
// As animações são um enfeite: se não carregarem, o app segue igual.
const Gatos = (() => {
  const $ = i => document.getElementById(i), calmo = matchMedia('(prefers-reduced-motion:reduce)');
  const ARQ = ['preto', 'branco', 'andando', 'patas', 'abraco', 'miado'], dados = {};
  let pronto = false, cena = null, palco = null, festa = false, vivos = [];

  const script = () => new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'gatos/lottie.min.js'; s.onload = ok; s.onerror = erro; document.head.append(s); });
  const carregar = () => Promise.all([script(), ...ARQ.map(async n => { const r = await fetch(`gatos/${n}.json`); if (!r.ok) throw Error(n); dados[n] = await r.json(); })]);
  function abre(el, nome, loop = false) {
    // o lottie altera os dados que recebe, por isso a cópia
    const a = lottie.loadAnimation({ container: el, renderer: 'svg', loop, autoplay: false, animationData: structuredClone(dados[nome]) });
    vivos.push([el, a]);
    return a;
  }
  const div = (pai, classe) => { const d = document.createElement('div'); d.className = classe; pai.append(d); return d; };

  /* ---------- topo: os dois juntos em Minhas listas; a passagem do branco dentro da lista ---------- */
  function montarPalco() {
    palco = { duo: div($('palco'), 'duo'), trilha: div($('palco'), 'trilha') };
    const branco = abre(div(palco.duo, 'gato branco'), 'branco'), preto = abre(div(palco.duo, 'gato preto'), 'preto');
    const patas = abre(div(palco.trilha, 'patas'), 'patas'), quem = div(palco.trilha, 'gato branco anda'), anda = abre(quem, 'andando', true);
    patas.setSpeed(1.7); anda.setSpeed(1.6);

    let volta = 0, relogio; // cabeça erguida por um tempo, depois cochila e recomeça
    const fica = () => { if (++volta < 9) return branco.playSegments([108, 132], true); volta = 0; branco.onComplete = cochila; branco.playSegments([132, 156], true); };
    const cochila = () => { let n = 0; const dorme = () => { if (++n < 4) return branco.playSegments([0, 30], true); branco.onComplete = fica; branco.playSegments([90, 108], true); }; branco.onComplete = dorme; dorme(); };
    const olha = () => { preto.playSegments([270, 294], true); relogio = setTimeout(olha, 4500); };
    palco.duoComeca = () => {
      clearTimeout(relogio); volta = 0; branco.onComplete = null; preto.goToAndStop(296, true);
      if (calmo.matches) return branco.goToAndStop(120, true);
      branco.goToAndStop(0, true);
      relogio = setTimeout(() => { branco.onComplete = fica; branco.playSegments([90, 108], true); relogio = setTimeout(olha, 900); }, 1200);
    };
    palco.duoPara = () => { clearTimeout(relogio); branco.onComplete = null; branco.pause(); preto.pause(); };
    let indo = null, espera;
    palco.passa = () => {
      if (calmo.matches || indo) return;
      anda.play(); espera = setTimeout(() => patas.goToAndPlay(0, true), 520);
      indo = quem.animate([{ transform: 'translateX(-95px)' }, { transform: `translateX(${palco.trilha.clientWidth + 10}px)` }], { duration: 3150 });
      indo.onfinish = indo.oncancel = () => { anda.stop(); indo = null; };
    };
    palco.passaPara = () => { clearTimeout(espera); indo?.cancel(); patas.goToAndStop(0, true); };
  }
  function topo(nova) {
    if (nova === cena) return;
    cena = nova; $('palco').className = 'col ' + (cena || ''); $('palco').hidden = !cena || !pronto;
    if (!pronto) return;
    palco.passaPara(); cena === 'inicio' ? palco.duoComeca() : palco.duoPara();
  }

  /* ---------- corpo: o preto dormindo na lista vazia; os dois na compra concluída ---------- */
  function dorme(b) {
    b.replaceChildren(); b.classList.add('gato', 'preto');
    const a = abre(b, 'preto'); let acordado = false;
    const cochila = () => { let n = 0; a.onComplete = () => a.playSegments(++n % 4 ? [0, 30] : [30, 90], true); a.playSegments([0, 30], true); };
    calmo.matches ? a.goToAndStop(0, true) : cochila();
    b.onclick = () => {
      acordado = !acordado; b.setAttribute('aria-label', acordado ? 'Pôr o gato para dormir' : 'Acordar o gato');
      if (calmo.matches) return a.goToAndStop(acordado ? 296 : 0, true);
      a.onComplete = acordado ? null : cochila; a.playSegments(acordado ? [156, 294] : [300, 329], true);
    };
  }
  function comemora(b) {
    b.replaceChildren(); b.classList.add('par');
    const eg = div(b, 'gato'), em = div(b, 'gato some'), giro = abre(eg, 'abraco', true), mia = abre(em, 'miado');
    giro.setSpeed(.8); mia.setSpeed(1.7);
    const mostra = m => { eg.classList.toggle('some', m); em.classList.toggle('some', !m); };
    const gira = () => { mostra(false); if (!calmo.matches) giro.play(); };
    const toca = () => { if (calmo.matches) return gira(); mostra(true); giro.stop(); mia.playSegments([22, 232], true); };
    mia.onComplete = gira; b.onclick = toca;
    festa ? toca() : gira();
  }
  function corpo() {
    vivos = vivos.filter(([el, a]) => el.isConnected || a.destroy());
    if (!pronto) return;
    for (const b of document.querySelectorAll('[data-gato]:not([data-vivo])')) { b.dataset.vivo = 1; (b.dataset.gato === 'dorme' ? dorme : comemora)(b); }
    festa = false;
  }

  carregar().then(() => {
    pronto = true; montarPalco();
    const c = cena; cena = undefined; topo(c); festa = false; corpo();
  }).catch(e => console.warn('Listando: gatos não carregaram', e));
  return { topo, corpo, passar: () => { if (pronto && cena === 'lista') palco.passa(); }, comemorar: () => { festa = true; } };
})();
