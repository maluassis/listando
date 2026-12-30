const test = require('node:test'), eq = require('node:assert').deepStrictEqual, L = require('../logica.js');
test('lê quantidade', () => {
  for (const [t, n, q] of [['2 kg arroz', 'arroz', '2 kg'], ['2kg de arroz', 'arroz', '2 kg'], ['leite 3', 'leite', '3'], ['3 leites', 'leites', '3'], ['1,5 kg carne', 'carne', '1,5 kg'],
    ['café 500g', 'café', '500 g'], ['2 latas de atum', 'atum', '2 latas'], ['6 ovos', 'ovos', '6'], ['2 limões', 'limões', '2'], ['pão', 'pão', ''], ['- Arroz (2 kg)', 'Arroz', '2 kg'], ['2 x leite', 'leite', '2']])
    eq(L.lerItem(t), { n, q }, t);
});
test('separa vários itens', () => eq(L.lerItens('arroz, 1,5 kg carne,pão\nleite').map(i => i.n), ['arroz', 'carne', 'pão', 'leite']));
test('setores', () => {
  for (const [n, s] of Object.entries({ Tomates: 'horti', queijo: 'frios', 'pão de queijo': 'padaria', frango: 'acougue', batata: 'horti', 'café': 'mercearia', 'carne': 'acougue', coco: 'outros', milho: 'mercearia', 'suco de uva': 'bebidas', uva: 'horti', 'Molho de tomate': 'mercearia', 'leite condensado': 'mercearia', leite: 'frios', ovos: 'frios', 'papel higiênico': 'higiene', 'papel toalha': 'limpeza',
    'pães': 'padaria', 'Limões': 'horti', 'peito de frango': 'acougue', 'água sanitária': 'limpeza', 'água': 'bebidas', 'Sabão em pó': 'limpeza', parafuso: 'outros', 'ração': 'pet', maçãs: 'horti', 'batata doce': 'horti', 'filtro de café': 'limpeza' }))
    eq(L.setorDe(n), s, n);
});
test('preço', () => eq(['12,90', 'R$ 1.234,50', '5.5', '', 'x'].map(L.lerPreco), [12.9, 1234.5, 5.5, 0, 0]));
const lista = () => ({ id: 'abc', nome: 'Feira é ção', tipo: 'm', t: 5, itens: [{ id: 'i1', n: 'Pão 🥖', q: '2', s: 'padaria', ok: true, p: 12.9, t: 5 }, { id: 'i2', del: 1, t: 6 }] });
test('link ida e volta', () => eq(L.decodificar(L.codificar(lista())), lista()));
test('link inválido', () => eq(['', '###', btoa('[1]'), btoa('{}')].map(L.decodificar), [null, null, null, null]));
test('mescla: mais recente vence, remoção vale, novo entra', () => {
  const i = (id, t, x) => ({ id, n: id, t, ...x });
  const r = L.mesclar({ id: 'l', nome: 'A', tipo: 'm', t: 1, itens: [i('a', 5, { ok: true }), i('b', 1)] }, { id: 'l', nome: 'B', tipo: 'm', t: 2, itens: [i('a', 3), { id: 'b', del: 1, t: 4 }, i('c', 1)] });
  eq([r.nome, r.itens[0].ok, L.vivos(r).map(x => x.id)], ['B', true, ['a', 'c']]);
});
test('texto volta a virar itens', () => eq(L.lerItem(L.comoTexto({ ...lista(), itens: [{ id: 'x', n: 'Uva', q: '1 kg', s: 'horti' }] }).split('\n').pop()), { n: 'Uva', q: '1 kg' }));
test('conciliar com o servidor', () => {
  const i = (id, t, x) => ({ id, n: id, t, ...x });
  const aqui = [i('igual', 1), i('mudeiAqui', 9), i('mudouLa', 1), i('novoAqui', 5), i('apagadoLa', 1), { id: 'apaguei', del: 1, t: 7 }];
  const esp = { igual: 1, mudeiAqui: 2, mudouLa: 1, apagadoLa: 1, apaguei: 7 };
  const la = [i('igual', 1), i('mudeiAqui', 2), i('mudouLa', 4, { ok: true }), i('novoLa', 3)];
  const r = L.conciliar(aqui, esp, la, true);
  eq(r.itens.map(x => [x.id, x.t]), [['igual', 1], ['mudeiAqui', 9], ['mudouLa', 4], ['novoAqui', 5], ['novoLa', 3]]);
  eq(r.esp, { igual: 1, mudeiAqui: 2, mudouLa: 4, novoLa: 3 });
  eq(L.conciliar(aqui, esp, [], false).itens.map(x => x.id), ['igual', 'mudeiAqui', 'mudouLa', 'novoAqui', 'apagadoLa'], 'memória incompleta não apaga nada');
});
