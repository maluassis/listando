# Listando

App de listas que funciona no navegador, pode ser instalado no celular e abre sem internet. As listas compartilhadas ao vivo usam a conta Google e o Firebase; o resto funciona sem conta.

- Digite `2 kg arroz, leite, pão` ou cole uma lista inteira; os itens são separados por setor.
- Arraste um item para o lado para remover; o aviso no pé da tela desfaz.
- Marque o que já pegou, informe preços e acompanhe o total.
- Em **Aparência**, escolha entre seis paletas, três tamanhos e tema claro ou escuro.
- **Compartilhar ao vivo:** quem aceita o convite vê e edita aquela lista em tempo real. O convite vale para uma pessoa, por 7 dias.
- Também dá para mandar a lista como texto ou enviar uma cópia por link.

As listas comuns ficam só no navegador de cada pessoa. As compartilhadas ao vivo ficam no Firestore, e só quem participa tem acesso. A cópia por link leva a lista dentro do próprio link.

## Firebase

`nuvem.js` tem os dados públicos do projeto. As permissões estão em `firestore.rules`: depois de mudar esse arquivo, cole o conteúdo em Firestore Database > Regras e publique.
A pasta `firebase/` traz o SDK 13.5.1 (licença Apache 2.0), guardado aqui para o app abrir sem internet.

## Gatos

`gatos.js` cuida das animações, que ficam em `gatos/` com as licenças. Elas param quando o aparelho pede menos movimento.

## Rodar

`npm start` e abra http://localhost:8080. Testes: `npm test`.

## Publicar

É um site estático: hospede esta pasta em qualquer serviço com HTTPS (GitHub Pages, por exemplo).

A fonte Nunito (`nunito.woff2`) é distribuída sob a SIL Open Font License 1.1.
