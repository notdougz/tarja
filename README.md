# Tarja

Vai colar um texto na IA? Passe a tarja antes. Cobre nome, CPF, telefone e endereço, e devolve os nomes na resposta.

**[tarja.techdoug.com](https://tarja.techdoug.com)**, grátis e sem cadastro.

![Um texto com os dados cobertos por tarjas pretas e, ao lado, a resposta da IA com os nomes de volta em vermelho](public/compartilhar.png)

## O problema

Todo mundo no escritório cola e-mail de cliente, contrato e reclamação no ChatGPT para responder mais rápido. O nome, o CPF e o endereço da pessoa vão junto. No Brasil, 64% das violações de política de dados em ferramentas de IA generativa envolvem dado regulado, segundo o [relatório da Netskope de 2026](https://www.netskope.com/resources/threat-labs-reports/threat-labs-report-brazil-2026).

Proibir não funciona, e apagar à mão ninguém apaga.

## Como usar

1. Cole o texto. As tarjas aparecem sozinhas.
2. Leia. Toque numa tarja para tirar, selecione um trecho para cobrir.
3. Copie e cole na IA. Ela recebe `[Pessoa 1]`, `[CPF 1]`, `[Endereço 1]`.
4. Cole a resposta ao lado. Os nomes voltam para o lugar.

## Como funciona

Não usa IA para achar os dados, porque aí o texto teria que ir para algum lugar.

- **Números** passam pela conta do dígito verificador: CPF, CNPJ (inclusive o novo, com letras), cartão e PIS. RG, CNH, conta e prontuário precisam da palavra que vem antes.
- **Nomes** saem da lista do Censo 2022, com 6 mil nomes e 5 mil sobrenomes, e das palavras em volta. "A Clara pediu" é gente, "a clara do ovo" não. "São Paulo", "Hospital Santa Clara" e "Lei Maria da Penha" ficam.
- **A mesma pessoa ganha sempre a mesma etiqueta**, mesmo que apareça como "Noemi Zanetti" em cima e "Noemi" na assinatura. Com duas Anas no texto, elas não se misturam.
- **Na volta**, a IA costuma mexer nas etiquetas: põe em maiúsculas, tira o colchete, põe negrito. Todas voltam. Se ela inventar uma pessoa que não existia, a página avisa.

## Quanto escapa

Medi no [LeNER-Br](https://github.com/peluz/lener-br), decisões de tribunais brasileiros com os nomes marcados à mão. As regras foram ajustadas em uma parte e a nota é da outra, que ficou de fora:

| | |
|---|---|
| Nomes cobertos por inteiro | 91,4% de 233 |
| Letras dos nomes cobertas | 95,2% |
| Tarjas de pessoa que caíram em nome de verdade | 93,2% de 235 |

Ou seja: escapa. Apelido ("Tonhão"), nome muito raro e nome escrito errado são os casos mais comuns. Por isso a página mostra exatamente o que vai sair e pede para ler antes de copiar. Ela ajuda, mas não substitui a política de dados da empresa.

Para repetir a conta: `npm run mede`.

## Segurança

- Nada sai do aparelho. O servidor manda `connect-src 'none'`, então o próprio navegador impede a página de falar com qualquer endereço.
- O texto fica só na aba, para aguentar ir até a IA e voltar no celular. Fechou, sumiu.
- Copiar pelo teclado também sai com as tarjas.
- O que a pessoa cola entra como texto, nunca como HTML.

## Rodar

```sh
npm install
npm run dev
npm test
```

`node scripts/nomes.mjs` baixa de novo a lista de nomes do IBGE.

## Fontes

Nomes: Censo Demográfico 2022, IBGE. Palavras do dia a dia: frases do [Tatoeba](https://tatoeba.org) (CC BY 2.0) e do [UD Portuguese GSD](https://github.com/UniversalDependencies/UD_Portuguese-GSD). Medida: LeNER-Br, de Luz de Araujo e colegas, 2018.

Código sob licença MIT. Todos os exemplos são inventados.
