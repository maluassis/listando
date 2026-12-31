{
const L = Logica, CHAVE = 'lista-de-mercado:v1';
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const COMUNS = ['Arroz', 'Feijão', 'Café', 'Leite', 'Ovos', 'Pão', 'Banana', 'Tomate', 'Cebola', 'Frango', 'Queijo', 'Papel higiênico', 'Detergente'];
// Link só funciona com o app publicado num endereço próprio (não em prévia embutida nem arquivo local).
const temLink = /^https?:$/.test(location.protocol) && self === top;

let est = ler(), relogio, Nuvem = null, abrindoNuvem = null;
const desenhado = {};
// Só troca o que mudou: uma atualização que chega ao vivo não atrapalha um toque em andamento.
function por(id, html) { if (desenhado[id] !== html) { desenhado[id] = html; $(id).innerHTML = html; } }
function ler() {
  try { const e = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(e?.listas)) return { uso: {}, ...e }; } catch {}
  const l = novaLista('Mercado', 'm');
  return { listas: [l], atual: l.id, uso: {} };
}
function novaLista(nome, tipo) { return { id: L.id(), nome, tipo, t: Date.now(), itens: [] }; }
function salvar() {
  if (Nuvem) for (const l of est.listas) Nuvem.empurrar(l);
  try { localStorage.setItem(CHAVE, JSON.stringify(est)); $('aviso').hidden = true; } catch { $('aviso').hidden = false; }
  desenhar();
}
const atual = () => est.listas.find(l => l.id === est.atual);
const plural = n => n === 1 ? '1 item' : n + ' itens';

function desenhar() {
  const l = atual();
  $('add').hidden = $('sug').hidden = !l; $('criar').hidden = !!l;
  l ? desenharLista(l) : desenharInicio();
  Gatos.topo(!l ? 'inicio' : L.vivos(l).length ? 'lista' : null); Gatos.corpo();
}
const barra = (n, de) => `<span class="barra" style="display:block"><i style="width:${de ? n / de * 100 : 0}%"></i></span>`;
function aoVivo(l) {
  const outros = Object.entries(l.nomes || {}).filter(([id]) => id !== Nuvem?.usuario?.id).map(x => esc(x[1]));
  if (Nuvem && !Nuvem.usuario) return 'Entre na sua conta para atualizar';
  if (!navigator.onLine) return 'Sem internet: envia quando voltar';
  return outros.length ? 'Ao vivo com ' + outros.join(', ') : 'Ao vivo, esperando alguém entrar';
}
const CESTA = '<svg viewBox="0 0 24 24"><path d="M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M10 14v3M14 14v3"/></svg>';
const CERTO = '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>';
function desenharInicio() {
  por('topo', `<div class="linha"><h1>Minhas listas</h1><button data-a="ajustes">Ajustes</button></div>`);
  por('corpo', est.listas.length ? `<ul class="cartoes">${est.listas.map(l => {
    const v = L.vivos(l), f = v.filter(i => !i.ok).length;
    return `<li><button class="cartao abre" data-a="abrir" data-id="${l.id}"><span class="linha"><span>${esc(l.nome)}</span><small>${!v.length ? 'vazia' : f ? (f === 1 ? 'falta 1' : 'faltam ' + f) : 'tudo pronto'}</small></span>${l.nuvem ? `<small>${aoVivo(l)}</small>` : ''}${barra(v.length - f, v.length)}</button></li>`;
  }).join('')}</ul>` : `<div class="cena"><span class="bola">${CESTA}</span><b>Nenhuma lista por aqui</b>Crie uma para o mercado, a farmácia ou o que precisar.</div>`);
}
function desenharLista(l) {
  const v = L.vivos(l), feitos = v.filter(i => i.ok), falta = v.filter(i => !i.ok);
  const soma = is => is.reduce((s, i) => s + (i.p || 0), 0), total = soma(v);
  por('topo', `<div class="linha"><button class="nu volta" data-a="inicio" aria-label="Minhas listas"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h1>${esc(l.nome)}</h1><button class="pri" data-a="compartilhar">Compartilhar</button></div>`
    + (v.length ? `<div class="linha info"><span>${feitos.length} de ${plural(v.length)}</span>${total ? `<b>${reais(soma(feitos))} de ${reais(total)}</b>` : ''}</div>${barra(feitos.length, v.length)}` : '')
    + (l.nuvem ? `<div class="info">${aoVivo(l)}</div>` : ''));
  const linha = i => `<li class="${i.ok ? 'ok' : ''}"><label><input type="checkbox" id="c-${i.id}" data-id="${i.id}" ${i.ok ? 'checked' : ''} aria-label="${esc(i.n)}"></label>
    <button class="item" data-a="editar" data-id="${i.id}"><span>${esc(i.n)}</span><small>${[esc(i.q), i.p ? reais(i.p) : ''].filter(Boolean).join(' · ')}</small></button></li>`;
  const grupo = (t, is) => is.length ? `<h2>${t}</h2><ul class="itens">${is.map(linha).join('')}</ul>` : '';
  por('corpo', (!v.length ? `<div class="cena"><button class="bola" data-gato="dorme" aria-label="Acordar o gato">${CESTA}</button><b>Nada por aqui ainda</b>Escreva o primeiro item ou cole uma lista inteira.</div>`
    : falta.length ? '' : `<div class="cena fim"><button class="bola" data-gato="festa" aria-label="Rever a comemoração">${CERTO}</button><b>${l.tipo === 's' ? 'Tudo feito!' : 'Tudo no carrinho!'}</b>${plural(v.length)}${total ? ', ' + reais(total) : ''}</div>`)
    + (l.tipo === 's' ? (falta.length ? `<ul class="itens">${falta.map(linha).join('')}</ul>` : '') : L.SETORES.map(s => grupo(s.nome, falta.filter(i => i.s === s.id))).join(''))
    + grupo(l.tipo === 's' ? 'Feito' : 'No carrinho', feitos)
    + `<div class="acoes">${feitos.length ? `<button data-a="limpar">Remover marcados</button><button data-a="desmarcar">Desmarcar tudo</button>` : ''}<button data-a="config">Editar lista</button></div>`);
  const tem = new Set(v.map(i => L.norm(i.n)));
  const usados = Object.entries(est.uso).sort((a, b) => b[1].c - a[1].c).map(x => x[1].n);
  const sug = l.tipo === 's' ? [] : [...new Map([...usados, ...COMUNS].map(n => [L.norm(n), n])).values()].filter(n => !tem.has(L.norm(n))).slice(0, 12);
  por('sug', sug.map(n => `<button data-a="sugerir" data-n="${esc(n)}">${esc(n)}</button>`).join(''));
}

function adicionar(texto) {
  const l = atual(), novos = L.lerItens(texto), rep = [];
  for (const { n, q } of novos) {
    const k = L.norm(n), ja = L.vivos(l).find(i => L.norm(i.n) === k);
    if (ja) { if (!ja.ok) rep.push(ja.n); Object.assign(ja, { ok: false, q: q || ja.q, t: Date.now() }); }
    else l.itens.push({ id: L.id(), n: n[0].toUpperCase() + n.slice(1), q, s: est.uso[k]?.s || L.setorDe(n), ok: false, p: 0, t: Date.now() });
    if (l.tipo === 'm') { const u = est.uso[k] ||= { n: n[0].toUpperCase() + n.slice(1), c: 0 }; u.c++; }
  }
  salvar();
  if (rep.length) avisar(`Já estava na lista: ${rep.join(', ')}`);
}
function avisar(msg, desfazer) {
  clearTimeout(relogio);
  $('toast').innerHTML = `<span>${esc(msg)}</span>${desfazer ? '<button>Desfazer</button>' : ''}`;
  $('toast').hidden = false;
  if (desfazer) $('toast').querySelector('button').onclick = () => { $('toast').hidden = true; desfazer(); salvar(); };
  relogio = setTimeout(() => $('toast').hidden = true, 6000);
}
// Recoloca itens numa lista pelo id: uma atualização ao vivo pode ter trocado os objetos.
function repor(idLista, itens) {
  const l = est.listas.find(x => x.id === idLista);
  if (l) for (const i of itens) { const k = l.itens.findIndex(x => x.id === i.id), n = { ...i, t: Date.now() }; if (k < 0) l.itens.push(n); else l.itens[k] = n; }
}
function remover(itens, msg) {
  const idLista = atual().id;
  const antes = itens.map(i => ({ ...i }));
  for (const i of itens) { for (const k of Object.keys(i)) if (k !== 'id') delete i[k]; i.del = 1; i.t = Date.now(); }
  salvar();
  avisar(msg, () => repor(idLista, antes));
}
function dialogo(html, aoEnviar) {
  $('dlg').innerHTML = html;
  const f = $('dlg').querySelector('form');
  if (f) f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); $('dlg').close(); aoEnviar(d); };
  if (!$('dlg').open) $('dlg').showModal();
}
const botoes = (ok, extra = '') => `<div class="linha"><button type="button" data-a="fechar">Cancelar</button>${extra}<button class="pri">${ok}</button></div>`;
const camposLista = l => `<label>Nome<input id="f-nome" name="nome" required maxlength="60" value="${esc(l.nome)}"></label>
  <label>Tipo<select id="f-tipo" name="tipo"><option value="m">Mercado, separada por setor</option><option value="s" ${l.tipo === 's' ? 'selected' : ''}>Lista simples</option></select></label>`;

async function copiar(texto, msg) {
  try { await navigator.clipboard.writeText(texto); $('dlg').close(); avisar(msg); }
  catch { dialogo(`<h3>Copie o texto abaixo</h3><div class="pilha"><textarea id="f-copia" rows="8" readonly>${esc(texto)}</textarea><button data-a="fechar">Fechar</button></div>`); $('f-copia').select(); }
}
async function mandar(url, text, copiado) {
  if (navigator.share) {
    try { await navigator.share({ title: 'Listando', text, url }); $('dlg').close(); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  copiar(url, copiado);
}
/* ---------- listas ao vivo ---------- */
const CONTA = 'listando:conta';
const saindo = new Set(); // listas que a própria pessoa está deixando agora
const souDono = l => l.dono === Nuvem?.usuario?.id;
function nuvem() {
  return abrindoNuvem ||= import('./nuvem.js').then(async m => {
    await m.default.iniciar({
      listas: () => est.listas,
      mudou: () => { if (Nuvem) salvar(); },
      trocouId: (de, para) => { if (est.atual === de) est.atual = para; },
      remover: id => { const l = est.listas.find(x => x.id === id); soltar(id); if (!saindo.has(id)) avisar(`"${l.nome}" não está mais disponível para você`); },
      conta: () => { try { m.default.usuario && localStorage.setItem(CONTA, '1'); } catch {} if ($('conta')) $('conta').innerHTML = contaHtml(); desenhar(); }
    });
    Nuvem = m.default; if ($('conta')) $('conta').innerHTML = contaHtml(); salvar();
    return Nuvem;
  }).catch(e => { abrindoNuvem = null; throw e; });
}
const entrar = N => N.entrar();
const contaHtml = () => !Nuvem ? '<p>Carregando…</p>' : Nuvem.usuario
  ? `<p>${esc(Nuvem.usuario.nome)} · ${esc(Nuvem.usuario.email)}</p><button data-a="sairConta">Sair da conta</button>`
  : '<p>Entre para ver aqui as listas compartilhadas com você.</p><button data-a="entrarConta">Entrar com Google</button>';
function soltar(id) { est.listas = est.listas.filter(l => l.id !== id); if (est.atual === id) est.atual = null; salvar(); }
const ERROS = {
  convite: 'Este convite já foi usado ou venceu. Peça outro.', 'permission-denied': 'O acesso foi recusado. O convite pode ter vencido; peça outro.',
  unavailable: 'Sem resposta da internet. Tente de novo daqui a pouco.', 'auth/network-request-failed': 'Sem internet para entrar na conta.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Toque de novo ou libere pop-ups.', 'auth/unauthorized-domain': 'Este endereço ainda não foi autorizado no Firebase.',
  'auth/operation-not-allowed': 'O login com Google ainda não foi ativado no Firebase.'
};
async function ocupado(msg, f) {
  const bs = [...$('dlg').querySelectorAll('button')]; bs.forEach(b => b.disabled = true);
  avisar(msg);
  try { const N = await nuvem(); await f(N); if ($('toast').textContent === msg) $('toast').hidden = true; }
  catch (e) { bs.forEach(b => b.disabled = false); console.warn('Listando:', e); if (/popup-closed|cancelled-popup/.test(e.code)) $('toast').hidden = true; else erroNaTela(ERROS[e.code] || 'Não deu certo. Tente de novo.'); }
}
// dentro da janela aberta, porque o aviso do pé da tela fica atrás dela
function erroNaTela(m) {
  $('toast').hidden = true;
  if (!$('dlg').open) return avisar(m);
  $('dlg').querySelector('.erro')?.remove();
  const p = document.createElement('p'); p.className = 'erro'; p.setAttribute('role', 'alert'); p.textContent = m; $('dlg').append(p);
}
const link = l => location.href.split('#')[0] + '#l=' + L.codificar(l);

const acoes = {
  inicio() { est.atual = null; salvar(); scrollTo(0, 0); },
  abrir(d) { est.atual = d.id; salvar(); scrollTo(0, 0); },
  fechar() { $('dlg').close(); },
  ajustes() {
    if (temLink) nuvem().catch(() => { if ($('conta')) $('conta').innerHTML = '<p>Sem internet para carregar a conta.</p>'; });
    const A = Aparencia, ops = (k, os) => `<div class="ops">${os.map(([v, n]) => `<button data-a="ajustar" data-k="${k}" data-v="${v}" aria-pressed="${A.at[k] === v}">${n}</button>`).join('')}</div>`;
    dialogo(`<h3>Ajustes</h3>${temLink ? `<h4>Conta para listas ao vivo</h4><div id="conta">${contaHtml()}</div>` : ''}<h4>Cores</h4><div class="pals">${A.PALETAS.map(([id, n, c]) => `<button data-a="ajustar" data-k="pal" data-v="${id}" aria-pressed="${A.at.pal === id}" class="pal"><span>${c.map(x => `<i style="background:${x}"></i>`).join('')}</span>${n}</button>`).join('')}</div>
      <h4>Tamanho</h4>${ops('tam', [['p', 'Pequeno'], ['m', 'Médio'], ['g', 'Grande']])}<h4>Tema</h4>${ops('theme', [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']])}
      <div class="acoes"><button class="pri" data-a="fechar">Pronto</button></div>`);
  },
  ajustar(d) {
    Aparencia.mudar(d.k, d.v);
    for (const b of $('dlg').querySelectorAll(`[data-k=${d.k}]`)) b.setAttribute('aria-pressed', b.dataset.v === d.v);
  },
  sugerir(d) { adicionar(d.n); },
  nova() {
    dialogo(`<h3>Nova lista</h3><form>${camposLista({ nome: '', tipo: 'm' })}${botoes('Criar')}</form>`, d => {
      const l = novaLista(d.nome.trim() || 'Lista', d.tipo); est.listas.unshift(l); est.atual = l.id; salvar();
    });
  },
  config() {
    const l = atual();
    dialogo(`<h3>Editar lista</h3><form>${camposLista(l)}<button type="button" class="apaga" data-a="apagarLista">${l.nuvem && !souDono(l) ? 'Sair da lista' : 'Apagar lista'}</button>${botoes('Salvar')}</form>`,
      d => { Object.assign(l, { nome: d.nome.trim() || l.nome, tipo: d.tipo, t: Date.now() }); salvar(); });
  },
  apagarLista() {
    const l = atual();
    if (l.nuvem) return dialogo(`<h3>${souDono(l) ? 'Apagar' : 'Sair de'} ${esc(l.nome)}?</h3><p>${souDono(l) ? 'A lista some para todas as pessoas que participam. Não dá para desfazer.' : 'Ela continua existindo para as outras pessoas. Para voltar, você precisa de um novo convite.'}</p>
      <div class="linha"><button data-a="fechar">Cancelar</button><button class="pri" data-a="${souDono(l) ? 'apagarNuvem' : 'sairLista'}">${souDono(l) ? 'Apagar para todos' : 'Sair da lista'}</button></div>`);
    const k = est.listas.indexOf(l);
    $('dlg').close(); est.listas.splice(k, 1); est.atual = null; salvar();
    avisar(`"${l.nome}" apagada`, () => est.listas.splice(k, 0, l));
  },
  editar(d) {
    const l = atual(), i = l.itens.find(x => x.id === d.id), m = l.tipo === 'm';
    dialogo(`<h3>Editar item</h3><form><label>Item<input id="f-n" name="n" required maxlength="80" value="${esc(i.n)}"></label>
      <div class="duo"><label>Quantidade<input id="f-q" name="q" maxlength="30" value="${esc(i.q)}"></label>
      <label>Preço total do item<input id="f-p" name="p" inputmode="decimal" placeholder="0,00" value="${i.p ? i.p.toFixed(2).replace('.', ',') : ''}"></label></div>
      ${m ? `<label>Setor<select id="f-s" name="s">${L.SETORES.map(s => `<option value="${s.id}" ${s.id === i.s ? 'selected' : ''}>${s.nome}</option>`).join('')}</select></label>` : ''}
      <button type="button" class="apaga" data-a="apagarItem" data-id="${i.id}">Remover item</button>${botoes('Salvar')}</form>`, f => {
      if (m && f.s !== i.s) { const n = f.n.trim() || i.n, u = est.uso[L.norm(n)] ||= { n, c: 0 }; u.s = f.s; } // lembra o setor escolhido
      const agora = l.itens.find(x => x.id === i.id) || i; // mantém o que outra pessoa marcou enquanto a janela estava aberta
      repor(l.id, [{ ...agora, n: f.n.trim() || i.n, q: f.q.trim(), p: L.lerPreco(f.p), s: f.s || i.s }]); salvar();
    });
  },
  apagarItem(d) { $('dlg').close(); const i = L.vivos(atual()).find(x => x.id === d.id); if (i) remover([i], `${i.n} removido`); },
  limpar() { const f = L.vivos(atual()).filter(i => i.ok); remover(f, `${plural(f.length)} fora da lista`); },
  desmarcar() {
    const l = atual(), antes = L.vivos(l).filter(i => i.ok).map(i => ({ ...i }));
    repor(l.id, antes.map(i => ({ ...i, ok: false }))); salvar(); avisar('Tudo desmarcado', () => repor(l.id, antes));
  },
  compartilhar() {
    const l = atual(), v = L.vivos(l), falta = v.some(i => !i.ok), dono = souDono(l);
    const pessoas = l.nuvem ? `<ul class="itens">${Object.entries(l.nomes || {}).map(([id, n]) => `<li><span class="pessoa">${esc(n)}${id === l.dono ? ' <small>criou a lista</small>' : ''}</span>${dono && id !== l.dono ? `<button class="nu apaga" data-a="tirar" data-id="${esc(id)}">Tirar</button>` : ''}</li>`).join('')}</ul>` : '';
    dialogo(`<h3>Compartilhar ${esc(l.nome)}</h3><div class="pilha">
      ${!temLink ? '<p>A lista ao vivo funciona no app publicado no endereço próprio. Aqui, envie como texto.</p>'
        : l.nuvem ? pessoas + (dono ? '<button class="pri" data-a="aoVivo">Convidar alguém</button>' : '<p>Só quem criou a lista pode convidar mais gente.</p>')
        : '<div><button class="pri largo" data-a="aoVivo">Compartilhar ao vivo</button><p>Quem aceitar o convite vê e edita esta lista junto com você. As outras listas continuam só suas. Usa a conta Google.</p></div>'}
      ${falta ? `<a class="bt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(L.comoTexto(l))}">Mandar texto no WhatsApp</a><button data-a="copiarTexto">Copiar como texto</button>` : ''}
      ${temLink && v.length ? '<button data-a="enviarLink">Enviar uma cópia por link</button>' : ''}
      <button data-a="fechar">Fechar</button></div>`);
    if (temLink) nuvem().catch(() => {}); // deixa pronto, para a janela do Google abrir no toque
  },
  async aoVivo() {
    const l = atual();
    await ocupado('Preparando o convite…', async N => {
      if (!N.usuario) await entrar(N);
      if (!l.nuvem) await N.publicar(l);
      salvar();
      const url = location.href.split('#')[0] + '#c=' + await N.convidar(l);
      dialogo(`<h3>Convite pronto</h3><p>Vale para uma pessoa e por 7 dias. Para chamar mais gente, crie outro.</p><div class="pilha"><button class="pri" data-a="enviarConvite" data-url="${esc(url)}">Enviar convite</button><button data-a="fechar">Fechar</button></div>`);
    });
  },
  enviarConvite(d) { mandar(d.url, `Entre na minha lista "${atual()?.nome || ''}" no Listando`, 'Convite copiado. Cole na conversa.'); },
  tirar(d) { const l = atual(); return ocupado('Tirando…', async N => { await N.tirar(l, d.id); $('dlg').close(); avisar('Pessoa retirada da lista'); }); },
  sairLista() { const l = atual(); return ocupado('Saindo…', async N => { saindo.add(l.id); await N.tirar(l, N.usuario.id); $('dlg').close(); soltar(l.id); }); },
  apagarNuvem() { const l = atual(); return ocupado('Apagando…', async N => { saindo.add(l.id); await N.apagar(l); $('dlg').close(); soltar(l.id); }); },
  entrarConta() { return ocupado('Abrindo o Google…', async N => { await entrar(N); $('dlg').close(); avisar(`Olá, ${N.usuario.nome}`); }); },
  sairConta() {
    return ocupado('Saindo…', async N => {
      await N.sair();
      est.listas = est.listas.filter(l => !l.nuvem); est.atual = null; Nuvem = null;
      try { localStorage.removeItem(CONTA); } catch {}
      salvar(); location.reload();
    });
  },
  aceitarConvite(d) {
    return ocupado('Entrando na lista…', async N => {
      if (!N.usuario) await entrar(N);
      est.atual = await N.aceitar(d.c); // a lista aparece assim que chegar do servidor
      est.listas = est.listas.filter(l => l.nuvem || l.nome !== 'Mercado' || l.itens.length); // a inicial, nunca usada
      $('dlg').close(); salvar(); avisar('Você entrou na lista');
    });
  },
  enviarLink() {
    const l = atual();
    // cópia de uma lista ao vivo ganha outro id, para não se misturar com a original
    mandar(link(l.nuvem ? { ...l, id: L.id() } : l), `Lista: ${l.nome}`, 'Link copiado. Cole na conversa.');
  },
  copiarTexto() { copiar(L.comoTexto(atual()), 'Texto copiado'); }
};

function receber() {
  const c = location.hash.match(/^#c=([a-z0-9]{20,40})$/);
  if (c && temLink) {
    history.replaceState(null, '', location.pathname + location.search);
    nuvem().catch(() => {});
    return dialogo(`<h3>Você recebeu um convite</h3><p>Ao aceitar, você vê e edita a lista junto com quem convidou. É preciso entrar com a conta Google.</p><div class="pilha"><button class="pri" data-a="aceitarConvite" data-c="${c[1]}">Entrar na lista</button><button data-a="fechar">Agora não</button></div>`);
  }
  const m = location.hash.match(/^#l=(.+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  const r = L.decodificar(m[1]);
  if (!r) return avisar('Este link de lista está incompleto. Peça para enviarem de novo.');
  const minha = est.listas.find(l => l.id === r.id && !l.nuvem), v = L.vivos(r);
  dialogo(`<h3>${esc(r.nome)}</h3><p>${plural(v.length)}: ${esc(v.slice(0, 6).map(i => i.n).join(', '))}${v.length > 6 ? '…' : ''}</p>
    <p>${minha ? 'Você já tem esta lista. As alterações das duas versões serão juntadas.' : 'Esta lista será guardada junto com as suas.'}</p><form>${botoes(minha ? 'Atualizar' : 'Adicionar')}</form>`, () => {
    // a tela pode ter ficado aberta: procura a lista de novo
    const k = est.listas.findIndex(l => l.id === r.id && !l.nuvem);
    if (k >= 0) est.listas[k] = L.mesclar(est.listas[k], r); else est.listas.unshift(r);
    est.atual = r.id; salvar();
  });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acoes[b.dataset.a](b.dataset); });
$('corpo').addEventListener('change', e => {
  const i = atual()?.itens.find(x => x.id === e.target.dataset.id);
  if (i) {
    i.ok = e.target.checked; i.t = Date.now();
    if (i.ok && L.vivos(atual()).every(x => x.ok)) Gatos.comemorar();
    salvar(); if (i.ok) Gatos.passar();
    $('c-' + i.id)?.focus({ preventScroll: true });
  }
});
/* ---------- arrastar um item para o lado remove (o aviso no pé da tela desfaz) ---------- */
{
  let g = null, soltou = 0; // g: arrasto em andamento
  const volta = li => { li.classList.remove('arrasta', 'vai'); li.style.removeProperty('--dx'); };
  $('corpo').addEventListener('pointerdown', e => {
    const li = e.target.closest('.itens li');
    if (li && e.isPrimary && e.button === 0 && !g) g = { li, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, ativo: false };
  });
  $('corpo').addEventListener('pointermove', e => {
    if (!g || !e.isPrimary) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.ativo) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return g = null; // está rolando a tela
      if (Math.abs(dx) < 10) return;
      g.ativo = true; g.li.classList.add('arrasta'); g.li.setPointerCapture(e.pointerId);
    }
    g.dx = dx; g.li.style.setProperty('--dx', dx + 'px');
    g.li.classList.toggle('vai', Math.abs(dx) > g.li.offsetWidth * .35);
  });
  $('corpo').addEventListener('pointerup', e => {
    if (!g || !e.isPrimary) return;
    const { li, dx, t, ativo } = g; g = null;
    if (!ativo) return;
    soltou = e.timeStamp;
    const rapido = Math.abs(dx) > 60 && Math.abs(dx) / (e.timeStamp - t) > .6;
    if (Math.abs(dx) <= li.offsetWidth * .35 && !rapido) return volta(li);
    const l = atual(), i = l && L.vivos(l).find(x => x.id === li.querySelector('input').dataset.id);
    i ? remover([i], `${i.n} removido`) : volta(li);
  });
  $('corpo').addEventListener('pointercancel', () => { if (g?.ativo) volta(g.li); g = null; });
  // soltar o dedo não pode marcar nem abrir o item
  $('corpo').addEventListener('click', e => { if (soltou && e.timeStamp - soltou < 80) { e.preventDefault(); e.stopPropagation(); } }, true);
}
$('add').onsubmit = e => { e.preventDefault(); if ($('novo').value.trim()) adicionar($('novo').value); $('novo').value = ''; $('novo').focus(); };
$('novo').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('add').requestSubmit(); } };
addEventListener('storage', e => { if (e.key === CHAVE && e.newValue) { const a = est.atual; est = ler(); est.atual = a; desenhar(); } });
for (const e of ['online', 'offline']) addEventListener(e, desenhar);
addEventListener('hashchange', receber);
salvar(); receber();
{
  let conta; try { conta = localStorage.getItem(CONTA); } catch {}
  if (temLink && (conta || est.listas.some(l => l.nuvem))) nuvem().catch(e => console.warn('Listando:', e));
}
if (temLink && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
