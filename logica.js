// Regras do app, sem tela: usado pelo navegador (window.Logica) e pelos testes (require).
(function (raiz) {
  const SETORES = [
    ['horti', 'Hortifrúti', 'banana maca laranja limao tomate cebola alho batata cenoura alface rucula couve brocolis abobora abobrinha pepino pimentao mamao melancia melao abacaxi uva manga morango pera abacate mandioca aipim beterraba chuchu salsinha cebolinha coentro espinafre repolho berinjela gengibre maracuja goiaba kiwi inhame quiabo vagem batata doce cheiro verde fruta verdura legume'],
    ['padaria', 'Padaria', 'pao paes bolo bisnaguinha torrada croissant pao de forma pao de queijo pao frances'],
    ['acougue', 'Açougue e peixaria', 'carne frango peixe linguica bacon costela picanha patinho alcatra acem bife peito de frango carne moida tilapia salmao camarao porco lombo coxa sobrecoxa'],
    ['frios', 'Frios e laticínios', 'leite queijo iogurte manteiga margarina requeijao presunto mussarela muçarela ovo peito de peru mortadela salame salsicha creme de leite fresco nata'],
    ['mercearia', 'Mercearia', 'arroz feijao macarrao oleo azeite sal acucar cafe farinha molho extrato milho ervilha atum sardinha biscoito bolacha aveia granola achocolatado chocolate leite condensado creme de leite leite em po leite de coco molho de tomate extrato de tomate vinagre maionese ketchup mostarda tempero caldo fermento fuba tapioca lentilha grao de bico cha geleia mel amendoim pipoca cereal batata palha farinha de mandioca caldo de carne caldo de frango gelatina'],
    ['congelados', 'Congelados', 'sorvete lasanha pizza hamburguer nuggets acai congelado polpa batata congelada polpa de fruta'],
    ['bebidas', 'Bebidas', 'agua suco refrigerante cerveja vinho guarana coca energetico agua de coco agua com gas suco de laranja suco de uva'],
    ['limpeza', 'Limpeza', 'detergente sabao amaciante desinfetante agua sanitaria esponja alcool saco de lixo lixo papel toalha multiuso limpador vassoura rodo pano de chao pano sabao em po lustra moveis inseticida papel aluminio filtro de cafe guardanapo'],
    ['higiene', 'Higiene', 'papel higienico sabonete shampoo xampu condicionador pasta de dente creme dental escova de dente fio dental desodorante absorvente fralda algodao cotonete barbeador lenco umedecido protetor solar hidratante'],
    ['pet', 'Pet', 'racao areia de gato petisco tapete higienico'],
    ['outros', 'Outros', '']
  ].map(([id, nome, p]) => ({ id, nome, p }));

  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  // Vence a expressão mais longa: "molho de tomate" é mercearia, "tomate" é hortifrúti.
  function setorDe(nome) {
    const palavras = norm(nome).split(/[^a-z0-9]+/).filter(Boolean);
    const variantes = w => [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/oes$/, 'ao'), w.replace(/aes$/, 'ao'), w.replace(/ns$/, 'm')];
    for (let tam = Math.min(4, palavras.length); tam > 0; tam--)
      for (let i = 0; i + tam <= palavras.length; i++) {
        const [a, ...resto] = palavras.slice(i, i + tam);
        for (const v of variantes(a)) {
          const alvo = ' ' + [v, ...resto].join(' ') + ' ';
          // expressões de várias palavras também precisam existir como item, não como vizinhas na lista
          if (tam > 1 && !COMPOSTOS.has(alvo.trim())) continue;
          const s = SETORES.find(s => (' ' + (tam > 1 ? norm(s.p) : soltas(s)) + ' ').includes(alvo));
          if (s && !/^(de|do|da|em|com|e|ou|para)$/.test(v)) return s.id;
        }
      }
    return 'outros';
  }
  // sem as expressões: "queijo" não pode cair em padaria por causa de "pão de queijo"
  const soltas = s => s.soltas ??= [...COMPOSTOS].reduce((t, c) => t.replace(` ${c} `, ' '), ` ${norm(s.p)} `);
  const COMPOSTOS = new Set(('batata doce|cheiro verde|pao de forma|pao de queijo|pao frances|peito de frango|carne moida|peito de peru|leite condensado|creme de leite|leite em po|leite de coco|molho de tomate|extrato de tomate|grao de bico|batata palha|farinha de mandioca|caldo de carne|caldo de frango|batata congelada|polpa de fruta|agua de coco|agua com gas|suco de laranja|suco de uva|agua sanitaria|saco de lixo|papel toalha|pano de chao|sabao em po|lustra moveis|papel aluminio|filtro de cafe|papel higienico|pasta de dente|creme dental|escova de dente|fio dental|lenco umedecido|protetor solar|areia de gato|tapete higienico').split('|'));

  const UN = 'kg|quilos?|g|gramas?|l|litros?|ml|un|unidades?|cx|caixas?|pct|pacotes?|dz|d[uú]zias?|latas?|garrafas?|ma[cç]os?|bandejas?|potes?|sacos?';
  const INI = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(?:x\\s+|(${UN})\\s+(?:de\\s+)?)?(?=\\S)(.+)$`, 'i');
  const FIM = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${UN})?$`, 'i');
  function lerItem(txt) {
    const s = txt.replace(/^\s*(?:[-*•–☐☑✓]|\[[ x]?\])\s*/i, '').replace(/\s+/g, ' ').trim();
    let m = s.match(INI);
    if (m && /^[\s\p{L}]/u.test(m[3])  && (m[2] || /^\d+(?:[.,]\d+)?\s/.test(s))) return { n: m[3].trim(), q: [m[1], m[2]].filter(Boolean).join(' ') };
    m = s.match(/^(.+?) \(([^()]+)\)$/); // formato do texto que o próprio app compartilha
    if (m) return { n: m[1], q: m[2] };
    m = s.match(FIM);
    if (m) return { n: m[1], q: [m[2], m[3]].filter(Boolean).join(' ') };
    return { n: s, q: '' };
  }
  // Separa por linha, ponto e vírgula ou vírgula (menos a de "1,5 kg").
  const lerItens = t => String(t).split(/\n|;|,(?!\d)|(?<!\d),/).map(lerItem).filter(i => i.n).map(i => ({ n: i.n.slice(0, 80), q: i.q.slice(0, 30) }));

  function lerPreco(t) {
    let s = String(t).replace(/[^\d.,]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const v = parseFloat(s);
    return v > 0 && v < 1e6 ? Math.round(v * 100) / 100 : 0;
  }
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => (b % 36).toString(36)).join('');
  const vivos = l => l.itens.filter(i => !i.del);

  function codificar(l) {
    const dados = [1, l.id, l.nome, l.tipo, l.t,
      vivos(l).map(i => [i.id, i.n, i.q, i.s, i.ok ? 1 : 0, i.p || 0, i.t]),
      l.itens.filter(i => i.del).map(i => [i.id, i.t])];
    const bytes = new TextEncoder().encode(JSON.stringify(dados));
    let b = ''; for (const x of bytes) b += String.fromCharCode(x);
    return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  // Tudo que chega por link é de terceiros: confere tipo e tamanho de cada campo.
  function decodificar(cod) {
    try {
      const b = atob(cod.replace(/-/g, '+').replace(/_/g, '/'));
      const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
      const okId = x => typeof x === 'string' && /^[a-z0-9]{1,16}$/.test(x);
      const agora = Date.now(), tempo = x => Number.isFinite(x) && x > 0 ? Math.min(x, agora) : 1;
      if (d[0] !== 1 || !okId(d[1]) || !Array.isArray(d[5]) || !Array.isArray(d[6])) return null;
      const itens = d[5].slice(0, 500).filter(i => okId(i[0]) && String(i[1] ?? '').trim()).map(i => ({
        id: i[0], n: String(i[1]).slice(0, 80), q: String(i[2] ?? '').slice(0, 30),
        s: SETORES.some(s => s.id === i[3]) ? i[3] : 'outros', ok: !!i[4], p: lerPreco(Number(i[5]) || 0), t: tempo(i[6])
      }));
      const del = d[6].slice(0, 500).filter(i => okId(i[0])).map(i => ({ id: i[0], del: 1, t: tempo(i[1]) }));
      return { id: d[1], nome: String(d[2] || 'Lista').slice(0, 60), tipo: d[3] === 's' ? 's' : 'm', t: tempo(d[4]), itens: [...itens, ...del] };
    } catch { return null; }
  }
  // Para cada item vale a alteração mais recente; ninguém perde o que o outro acrescentou.
  function mesclar(a, b) {
    const m = new Map(a.itens.map(i => [i.id, i]));
    for (const i of b.itens) if (!m.has(i.id) || i.t > m.get(i.id).t) m.set(i.id, i);
    const cab = b.t > a.t ? b : a;
    return { ...a, nome: cab.nome, tipo: cab.tipo, t: cab.t, itens: [...m.values()] };
  }
  // Junta os itens daqui com os do servidor. esp: o "t" de cada item já enviado; t diferente = mudou aqui e falta enviar.
  // completo: false quando os dados vieram só da memória do aparelho e podem estar faltando itens.
  function conciliar(itens, esp, remotos, completo) {
    const r = new Map(remotos.map(i => [i.id, i])), fica = [], novo = {};
    const guarda = (i, t) => { fica.push(i); if (t !== undefined) novo[i.id] = t; };
    for (const i of itens) {
      const rem = r.get(i.id);
      if (esp[i.id] !== i.t && (!rem || i.t > rem.t)) guarda(i, esp[i.id]);
      else if (rem) guarda(rem, rem.t);
      else if (!completo && !i.del) guarda(i, esp[i.id]);
      r.delete(i.id);
    }
    for (const rem of r.values()) guarda(rem, rem.t);
    return { itens: fica, esp: novo };
  }
  function comoTexto(l) {
    const linha = i => `- ${i.n}${i.q ? ` (${i.q})` : ''}`;
    const falta = vivos(l).filter(i => !i.ok);
    if (l.tipo === 's') return `*${l.nome}*\n` + falta.map(linha).join('\n');
    return `*${l.nome}*` + SETORES.map(s => [s, falta.filter(i => i.s === s.id)]).filter(x => x[1].length)
      .map(([s, is]) => `\n\n${s.nome}\n${is.map(linha).join('\n')}`).join('');
  }
  const L = { SETORES, norm, setorDe, lerItem, lerItens, lerPreco, id, vivos, codificar, decodificar, mesclar, conciliar, comoTexto };
  if (typeof module !== 'undefined') module.exports = L; else raiz.Logica = L;
})(globalThis);
