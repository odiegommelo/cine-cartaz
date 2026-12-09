# Cine Cartaz

![Projeto vibecodado com IA](https://img.shields.io/badge/projeto-vibecodado%20com%20IA-8f1a2c)
![Testes](https://github.com/odiegommelo/cine-cartaz/actions/workflows/testes.yml/badge.svg)
![Sem build](https://img.shields.io/badge/HTML%20%2B%20CSS%20%2B%20JS-sem%20build-c9a15a)

Escolha uma década e veja os filmes que estavam em cartaz, como se você chegasse num cinema de rua: fachada com letreiro, bilheteria, saguão de cartazes e a sala escura onde o filme passa na tela.

**Ver o site:** baixe o projeto e abra o `index.html` (veja [Rodar no seu computador](#rodar-no-seu-computador)). A publicação no GitHub Pages fica desligada; para ligar de novo, ative o Pages em Settings e rode o workflow "Publicar no GitHub Pages" na aba Actions.

> [!IMPORTANT]
> **Este é um projeto vibecodado.** O código, o visual e os testes foram escritos por IA (Claude, da Anthropic), a partir da ideia, das escolhas e da revisão do Diego. Os commits levam a coautoria da IA. O outro tipo de projeto do meu GitHub, escrito à mão, fica em repositórios separados.

## Como funciona

1. **Fachada.** O letreiro anuncia a sessão e a bilheteria oferece cinco ingressos: anos 70, 80, 90, 2000 e 2010. Ao clicar, o ingresso é rasgado e a cortina fecha.
2. **Saguão.** A parede mostra os cartazes da década em molduras de latão. A tira de filme filtra por ano, e "Mais sessões" carrega a próxima página.
3. **Sala.** As luzes apagam, a cortina abre e as imagens do filme passam na tela com grão de película. Abaixo vêm o programa (sinopse, direção, elenco, nota) e o seu ingresso, com sala, fileira e poltrona, na moeda brasileira da época: cruzeiro, cruzado, cruzado novo, cruzeiro real ou real.

Tudo é uma página só, com rotas por hash (`#/decada/80/ano/1985`), então o botão voltar do navegador funciona e dá para compartilhar o link de um filme.

## A API: TMDB

Os filmes vêm do [The Movie Database (TMDB)](https://www.themoviedb.org/), a base aberta mais usada para isso. Antes de escolher, verifiquei:

| Ponto | Situação |
|---|---|
| Existe e cobre o caso? | Sim. O endpoint `/discover/movie` filtra por data de lançamento, e `/movie/{id}` traz sinopse em português, imagens e elenco. |
| Custo | Grátis para uso não comercial, com atribuição. |
| Atribuição | Obrigatória: logo do TMDB e o aviso "This product uses the TMDB API but is not endorsed or certified by TMDB." no rodapé. |
| Precisa de chave? | Sim, uma chave de API (v3) ou um token de leitura (v4). |
| Segurança | É aqui que mora o cuidado: veja abaixo. |

### Por que a chave não está no repositório

Este é um site estático e público. Qualquer chave colocada no código JavaScript fica visível para qualquer pessoa (no repositório e na aba Rede do navegador), e alguém poderia usá-la no seu lugar.

Então a decisão foi: **cada visitante usa a própria chave**.

- O botão "Usar minha chave" abre a cabine de projeção, onde a pessoa cola a chave dela.
- O site testa a chave no endpoint `/authentication` antes de aceitar.
- A chave fica só no `localStorage` daquele navegador e só é enviada para `api.themoviedb.org`. Nenhuma chave entra no código nem nos commits.
- Token v4 (começa com `eyJ`) vai no cabeçalho `Authorization`; chave v3 vai na URL, como o TMDB documenta.
- O cache de respostas usa a URL **sem** a chave.

Sem chave, o site roda a **sessão de demonstração**: 40 filmes conhecidos (8 por década) com sinopses escritas para o projeto e cartazes tipográficos desenhados em CSS. Nada quebra.

Se um dia o site precisar mostrar filmes reais sem pedir chave, o caminho seguro é um proxy pequeno (por exemplo, uma função serverless) que guarda a chave no servidor. Ficou fora por enquanto para manter o projeto 100% estático.

### Como os "filmes em cartaz" são escolhidos

O TMDB não guarda a programação histórica dos cinemas. Então "em cartaz na época" vira: filmes **lançados** naquele período, ordenados pelo **número de votos** (`vote_count.desc`), com pelo menos 150 votos. Isso traz primeiro os filmes que mais gente viu e lembra, e corta títulos obscuros.

## Rodar no seu computador

Não precisa instalar nada. Baixe o projeto (Code → Download ZIP), descompacte e dê dois cliques no `index.html`.

Se for mexer no código, edite os módulos em `js/` e rode:

```bash
npm run empacotar   # junta os módulos em js/cine-cartaz.js
```

O navegador carrega só o `js/cine-cartaz.js`, um script comum. Módulos ES (`type="module"`) não rodam quando a página é aberta direto do disco, por isso o pacote. Um teste avisa se ele ficar desatualizado.

### Testes

Os módulos sem DOM (décadas, rotas, cliente do TMDB e catálogo) e o pacote têm testes com o executor nativo do Node, sem bibliotecas:

```bash
npm test   # Node 20 ou mais novo
```

O cliente do TMDB é testado com um `fetch` falso: nenhuma chamada real à API.

## Estrutura

```
index.html            as três cenas: fachada, saguão e sala
css/main.css          o cinema inteiro em CSS (sem imagens de fundo)
css/fonts.css         fontes hospedadas no próprio repositório
js/cine-cartaz.js     pacote gerado que a página carrega (não edite)
js/app.js             cola tudo: rotas, cenas, chave, projeção
js/decades.js         décadas, intervalos de datas, moeda da época, ingresso
js/routes.js          rotas por hash
js/tmdb.js            cliente do TMDB (URLs, autenticação, mapeamento, erros)
js/demo-catalog.js    catálogo da sessão de demonstração
scripts/empacotar.mjs junta os módulos no pacote
tests/                testes em node:test
```

## Acessibilidade

- Ingressos, cartazes e anos são links de verdade, navegáveis por teclado.
- Foco visível em latão em todos os controles.
- Ao trocar de cena, o foco vai para o título novo; ao voltar da sala, volta para o cartaz de onde você saiu.
- Com `prefers-reduced-motion`, letreiros, cortinas e a troca de imagens param.

## Créditos

- Dados e imagens: [TMDB](https://www.themoviedb.org/). Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
- Fontes: Limelight, Antonio, Barlow e Courier Prime (SIL Open Font License), em [`assets/fonts`](assets/fonts/LEIA-ME.md).
- Código: MIT, veja [LICENSE](LICENSE).
