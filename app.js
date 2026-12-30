{
const L = Logica, CHAVE = 'lista-de-mercado:v1';
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const COMUNS = ['Arroz', 'Feijão', 'Café', 'Leite', 'Ovos', 'Pão', 'Banana', 'Tomate', 'Cebola', 'Frango', 'Queijo', 'Papel higiênico', 'Detergente'];
// Link só funciona com o app publicado num endereço próprio (não em prévia embutida nem arquivo local).
const temLink = /^https?:$/.test(location.protocol) && self === top;

let est = ler(), relogio;
function ler() {
  try { const e = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(e?.listas)) return { uso: {}, ...e }; } catch {}
  const l = novaLista('Mercado', 'm');
  return { listas: [l], atual: l.id, uso: {} };
}
function novaLista(nome, tipo) { return { id: L.id(), nome, tipo, t: Date.now(), itens: [] }; }
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(est)); $('aviso').hidden = true; } catch { $('aviso').hidden = false; }
  desenhar();
}
const atual = () => est.listas.find(l => l.id === est.atual);
const plural = n => n === 1 ? '1 item' : n + ' itens';

function desenhar() {
  const l = atual();
  $('add').hidden = $('sug').hidden = !l; $('criar').hidden = !!l;
  l ? desenharLista(l) : desenharInicio();
}
const barra = (n, de) => `<span class="barra" style="display:block"><i style="width:${de ? n / de * 100 : 0}%"></i></span>`;
const CESTA = '<svg viewBox="0 0 24 24"><path d="M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M10 14v3M14 14v3"/></svg>';
const CERTO = '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>';
function desenharInicio() {
  $('topo').innerHTML = `<div class="linha"><h1>Minhas listas</h1><button data-a="aparencia">Aparência</button></div>`;
  $('corpo').innerHTML = est.listas.length ? `<ul class="cartoes">${est.listas.map(l => {
    const v = L.vivos(l), f = v.filter(i => !i.ok).length;
    return `<li><button class="cartao abre" data-a="abrir" data-id="${l.id}"><span class="linha"><span>${esc(l.nome)}</span><small>${!v.length ? 'vazia' : f ? (f === 1 ? 'falta 1' : 'faltam ' + f) : 'tudo pronto'}</small></span>${barra(v.length - f, v.length)}</button></li>`;
  }).join('')}</ul>` : `<div class="cena"><span class="bola">${CESTA}</span><b>Nenhuma lista por aqui</b>Crie uma para o mercado, a farmácia ou o que precisar.</div>`;
}
function desenharLista(l) {
  const v = L.vivos(l), feitos = v.filter(i => i.ok), falta = v.filter(i => !i.ok);
  const soma = is => is.reduce((s, i) => s + (i.p || 0), 0), total = soma(v);
  $('topo').innerHTML = `<div class="linha"><button class="nu volta" data-a="inicio" aria-label="Minhas listas"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h1>${esc(l.nome)}</h1><button class="pri" data-a="compartilhar">Compartilhar</button></div>`
    + (v.length ? `<div class="linha info"><span>${feitos.length} de ${plural(v.length)}</span>${total ? `<b>${reais(soma(feitos))} de ${reais(total)}</b>` : ''}</div>${barra(feitos.length, v.length)}` : '');
  const linha = i => `<li class="${i.ok ? 'ok' : ''}"><label><input type="checkbox" id="c-${i.id}" data-id="${i.id}" ${i.ok ? 'checked' : ''} aria-label="${esc(i.n)}"></label>
    <button class="item" data-a="editar" data-id="${i.id}"><span>${esc(i.n)}</span><small>${[esc(i.q), i.p ? reais(i.p) : ''].filter(Boolean).join(' · ')}</small></button></li>`;
  const grupo = (t, is) => is.length ? `<h2>${t}</h2><ul class="itens">${is.map(linha).join('')}</ul>` : '';
  $('corpo').innerHTML = (!v.length ? `<div class="cena"><span class="bola">${CESTA}</span><b>Nada por aqui ainda</b>Escreva o primeiro item ou cole uma lista inteira.</div>`
    : falta.length ? '' : `<div class="cena fim"><span class="bola">${CERTO}</span><b>${l.tipo === 's' ? 'Tudo feito!' : 'Tudo no carrinho!'}</b>${plural(v.length)}${total ? ', ' + reais(total) : ''}</div>`)
    + (l.tipo === 's' ? (falta.length ? `<ul class="itens">${falta.map(linha).join('')}</ul>` : '') : L.SETORES.map(s => grupo(s.nome, falta.filter(i => i.s === s.id))).join(''))
    + grupo(l.tipo === 's' ? 'Feito' : 'No carrinho', feitos)
    + `<div class="acoes">${feitos.length ? `<button data-a="limpar">Remover marcados</button><button data-a="desmarcar">Desmarcar tudo</button>` : ''}<button data-a="config">Editar lista</button></div>`;
  const tem = new Set(v.map(i => L.norm(i.n)));
  const usados = Object.entries(est.uso).sort((a, b) => b[1].c - a[1].c).map(x => x[1].n);
  const sug = l.tipo === 's' ? [] : [...new Map([...usados, ...COMUNS].map(n => [L.norm(n), n])).values()].filter(n => !tem.has(L.norm(n))).slice(0, 12);
  $('sug').innerHTML = sug.map(n => `<button data-a="sugerir" data-n="${esc(n)}">${esc(n)}</button>`).join('');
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
function remover(itens, msg) {
  const antes = itens.map(i => ({ ...i }));
  for (const i of itens) { for (const k of Object.keys(i)) if (k !== 'id') delete i[k]; i.del = 1; i.t = Date.now(); }
  salvar();
  avisar(msg, () => itens.forEach((i, k) => { delete i.del; Object.assign(i, antes[k], { t: Date.now() }); }));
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
const link = l => location.href.split('#')[0] + '#l=' + L.codificar(l);

const acoes = {
  inicio() { est.atual = null; salvar(); scrollTo(0, 0); },
  abrir(d) { est.atual = d.id; salvar(); scrollTo(0, 0); },
  fechar() { $('dlg').close(); },
  aparencia() {
    const A = Aparencia, ops = (k, os) => `<div class="ops">${os.map(([v, n]) => `<button data-a="ajustar" data-k="${k}" data-v="${v}" aria-pressed="${A.at[k] === v}">${n}</button>`).join('')}</div>`;
    dialogo(`<h3>Aparência</h3><h4>Cores</h4><div class="pals">${A.PALETAS.map(([id, n, c]) => `<button data-a="ajustar" data-k="pal" data-v="${id}" aria-pressed="${A.at.pal === id}" class="pal"><span>${c.map(x => `<i style="background:${x}"></i>`).join('')}</span>${n}</button>`).join('')}</div>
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
    dialogo(`<h3>Editar lista</h3><form>${camposLista(l)}<button type="button" class="apaga" data-a="apagarLista">Apagar lista</button>${botoes('Salvar')}</form>`,
      d => { Object.assign(l, { nome: d.nome.trim() || l.nome, tipo: d.tipo, t: Date.now() }); salvar(); });
  },
  apagarLista() {
    const l = atual(), k = est.listas.indexOf(l);
    $('dlg').close(); est.listas.splice(k, 1); est.atual = null; salvar();
    avisar(`"${l.nome}" apagada`, () => est.listas.splice(k, 0, l));
  },
  editar(d) {
    const i = atual().itens.find(x => x.id === d.id), m = atual().tipo === 'm';
    dialogo(`<h3>Editar item</h3><form><label>Item<input id="f-n" name="n" required maxlength="80" value="${esc(i.n)}"></label>
      <div class="duo"><label>Quantidade<input id="f-q" name="q" maxlength="30" value="${esc(i.q)}"></label>
      <label>Preço total do item<input id="f-p" name="p" inputmode="decimal" placeholder="0,00" value="${i.p ? i.p.toFixed(2).replace('.', ',') : ''}"></label></div>
      ${m ? `<label>Setor<select id="f-s" name="s">${L.SETORES.map(s => `<option value="${s.id}" ${s.id === i.s ? 'selected' : ''}>${s.nome}</option>`).join('')}</select></label>` : ''}
      <button type="button" class="apaga" data-a="apagarItem" data-id="${i.id}">Remover item</button>${botoes('Salvar')}</form>`, f => {
      if (m && f.s !== i.s) { const n = f.n.trim() || i.n, u = est.uso[L.norm(n)] ||= { n, c: 0 }; u.s = f.s; } // lembra o setor escolhido
      Object.assign(i, { n: f.n.trim() || i.n, q: f.q.trim(), p: L.lerPreco(f.p), s: f.s || i.s, t: Date.now() }); salvar();
    });
  },
  apagarItem(d) { $('dlg').close(); const i = atual().itens.find(x => x.id === d.id); remover([i], `${i.n} removido`); },
  limpar() { const f = L.vivos(atual()).filter(i => i.ok); remover(f, `${plural(f.length)} fora da lista`); },
  desmarcar() {
    const f = L.vivos(atual()).filter(i => i.ok), por = ok => f.forEach(i => { i.ok = ok; i.t = Date.now(); });
    por(false); salvar(); avisar('Tudo desmarcado', () => por(true));
  },
  compartilhar() {
    const l = atual();
    if (!L.vivos(l).length) return avisar('Adicione um item antes de compartilhar');
    const falta = L.vivos(l).some(i => !i.ok), txt = L.comoTexto(l);
    dialogo(`<h3>Compartilhar ${esc(l.nome)}</h3><div class="pilha">
      ${temLink ? `<div><button class="pri" data-a="enviarLink">Enviar link da lista</button><p>Quem abrir recebe a lista para marcar e editar. Se mudar algo, é só mandar o link de volta: o app junta as duas versões.</p></div>`
        : `<p>O link da lista funciona quando o app estiver publicado num endereço próprio. Aqui, envie como texto.</p>`}
      ${falta ? `<a class="bt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Mandar texto no WhatsApp</a><button data-a="copiarTexto">Copiar como texto</button>` : '<p>Tudo já foi marcado, então não há itens pendentes para mandar como texto.</p>'}
      <button data-a="fechar">Fechar</button></div>`);
  },
  async enviarLink() {
    const l = atual(), url = link(l);
    if (navigator.share) {
      try { await navigator.share({ title: l.nome, text: `Lista: ${l.nome}`, url }); $('dlg').close(); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    copiar(url, 'Link copiado. Cole na conversa.');
  },
  copiarTexto() { copiar(L.comoTexto(atual()), 'Texto copiado'); }
};

function receber() {
  const m = location.hash.match(/^#l=(.+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  const r = L.decodificar(m[1]);
  if (!r) return avisar('Este link de lista está incompleto. Peça para enviarem de novo.');
  const minha = est.listas.find(l => l.id === r.id), v = L.vivos(r);
  dialogo(`<h3>${esc(r.nome)}</h3><p>${plural(v.length)}: ${esc(v.slice(0, 6).map(i => i.n).join(', '))}${v.length > 6 ? '…' : ''}</p>
    <p>${minha ? 'Você já tem esta lista. As alterações das duas versões serão juntadas.' : 'Esta lista será guardada junto com as suas.'}</p><form>${botoes(minha ? 'Atualizar' : 'Adicionar')}</form>`, () => {
    // a tela pode ter ficado aberta: procura a lista de novo
    const k = est.listas.findIndex(l => l.id === r.id);
    if (k >= 0) est.listas[k] = L.mesclar(est.listas[k], r); else est.listas.unshift(r);
    est.atual = r.id; salvar();
  });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acoes[b.dataset.a](b.dataset); });
$('corpo').addEventListener('change', e => {
  const i = atual()?.itens.find(x => x.id === e.target.dataset.id);
  if (i) { i.ok = e.target.checked; i.t = Date.now(); salvar(); $('c-' + i.id)?.focus({ preventScroll: true }); }
});
$('add').onsubmit = e => { e.preventDefault(); if ($('novo').value.trim()) adicionar($('novo').value); $('novo').value = ''; $('novo').focus(); };
$('novo').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('add').requestSubmit(); } };
addEventListener('storage', e => { if (e.key === CHAVE && e.newValue) { const a = est.atual; est = ler(); est.atual = a; desenhar(); } });
addEventListener('hashchange', receber);
salvar(); receber();
if (temLink && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
