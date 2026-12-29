# Cine Cartaz

![Projeto vibecodado com IA](https://img.shields.io/badge/projeto-vibecodado%20com%20IA-8f1a2c)
![Testes](https://github.com/odiegommelo/cine-cartaz/actions/workflows/testes.yml/badge.svg)
![Sem build](https://img.shields.io/badge/HTML%20%2B%20CSS%20%2B%20JS-sem%20build-c9a15a)

Escolha uma década e veja os filmes que estavam em cartaz, como se você chegasse num cinema de rua: fachada com letreiro, bilheteria, saguão de cartazes e a sala escura onde o filme passa na tela.

**Ver o site:** baixe o projeto e abra o `index.html` (veja [Rodar no seu computador](#rodar-no-seu-computador)). A publicação no GitHub Pages fica desligada; para ligar de novo, ative o Pages em Settings e rode o workflow "Publicar no GitHub Pages" na aba Actions.

> [!IMPORTANT]
> **Este é um projeto vibecodado.** O código, o visual e os testes foram escritos por IA (Claude, da Anthropic), a partir da ideia, das escolhas e da revisão do Diego. Os commits levam a coautoria da IA. O outro tipo de projeto do meu GitHub, escrito à mão, fica em repositórios separados.

## Como funciona

1. **Fachada.** O letreiro anuncia a sessão e a bilheteria oferece cinco ingressos: anos 70, 80, 90, 2000 e 2010. Ao clicar, o ingresso é rasgado e a cortina fecha. Quem não sabe o que ver aperta **Me surpreenda** e a bilheteria sorteia um filme.
2. **Saguão.** A parede mostra os cartazes da década em molduras de latão. A tira de filme filtra por ano, as plaquinhas filtram por **gênero** (os dois juntos valem), e "Mais sessões" carrega a próxima página.
3. **Sala.** As luzes apagam, a cortina abre e as imagens do filme passam na tela com grão de película. Abaixo vêm o programa (sinopse, direção, elenco, nota), **onde assistir hoje** no Brasil, o **trailer** e o seu ingresso, com sala, fileira e poltrona, na moeda brasileira da época: cruzeiro, cruzado, cruzado novo, cruzeiro real ou real.
4. **Minha fileira.** Na sala, "Guardar na minha fileira" separa o filme (até 12). A fileira vira uma **maratona** com horário de cada sessão, a partir das 19h, com 15 minutos de pipoca entre um filme e outro. "Copiar link da maratona" gera um endereço que mostra a mesma sessão para quem abrir.

5. **Procurar um filme.** O arquivo de rolos busca por título e leva direto para a sala. Sem chave, procura nos 40 filmes da demonstração; com a sua chave da OMDb, no acervo dela.

Tudo é uma página só, com rotas por hash (`#/decada/80/ano/1985/genero/aventura`, `#/fileira`, `#/maratona/603,550`), então o botão voltar do navegador funciona e dá para compartilhar o link de um filme ou de uma maratona.

### O que funciona sem chave

| Recurso | Sem chave (demonstração) | Com a sua chave do TMDB |
|---|---|---|
| Décadas, anos e cartazes | 40 filmes, cartazes desenhados em CSS | Todos os filmes com votos suficientes, cartazes reais |
| Filtro por gênero | Só os gêneros que existem na década | Todos, direto na busca do TMDB |
| Me surpreenda | Sorteia no catálogo de demonstração | Sorteia entre os mais vistos de uma década ao acaso |
| Minha fileira e maratona | Sim | Sim |
| Procurar por título | Nos 40 filmes da demonstração | Com a [chave da OMDb](#busca-por-título-omdb), no acervo dela |
| Trailer | Não | Sim, do YouTube |
| Onde assistir hoje | Não | Sim, no Brasil |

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

### Busca por título: OMDb

A busca usa a [OMDb API](https://www.omdbapi.com/) com `s` (título), `type=movie` e `page`. Vale a mesma regra: **a chave é de cada visitante**, fica só no `localStorage` daquele navegador e só é enviada para `www.omdbapi.com`. Nenhuma chave da OMDb entra no código nem nos commits.

- A OMDb devolve o id do IMDb. Para abrir a sala, o site troca esse id pelo do TMDB (`/find/{id}`), então a sala de um filme encontrado pede também a chave do TMDB.
- Os títulos da OMDb estão em inglês ou no idioma original.
- Os pôsteres que a OMDb aponta não são usados: os resultados aparecem com os cartazes desenhados em CSS.

### Trailer e onde assistir

- O trailer vem da lista de vídeos do TMDB. A página prefere trailer oficial em português, depois em inglês, e só aceita vídeos do YouTube.
- O vídeo usa o endereço `youtube-nocookie.com` e só carrega quando a pessoa clica em "Ver o trailer". Fechar o diálogo remove o vídeo, então ele para de tocar.
- "Onde assistir hoje" usa os dados de streaming que o TMDB recebe da [JustWatch](https://www.justwatch.com/br), separados em assinatura, grátis, aluguel e compra. A fonte aparece na tela, como o TMDB pede. A página mostra só os nomes dos serviços, sem logos.
- As duas coisas chegam na mesma chamada do filme (`append_to_response=videos,watch/providers`), sem pedido extra à API.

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

São duas camadas, e as duas rodam no GitHub Actions a cada push.

**Unidade.** Os módulos sem DOM (décadas, gêneros, fileira, rotas, clientes do TMDB e da OMDb e catálogo) e o pacote têm testes com o executor nativo do Node, sem bibliotecas:

```bash
npm test   # Node 20 ou mais novo
```

O cliente do TMDB é testado com um `fetch` falso: nenhuma chamada real à API.

**Ponta a ponta e acessibilidade.** Com [Playwright](https://playwright.dev/), um Chromium de verdade percorre o site como uma pessoa: compra o ingresso, filtra por ano e gênero, entra na sala, volta ao cartaz, sorteia um filme, monta e compartilha uma maratona, abre o trailer. Cada teste roda em tela de computador e de celular. Os testes "com chave" usam uma API do TMDB simulada, então não precisam de chave nem fazem chamada real.

Em cada cena, o [axe-core](https://github.com/dequelabs/axe-core) confere as regras WCAG A e AA, e o teste falha se achar problema sério ou crítico.

```bash
npm ci
npx playwright install chromium
npm run e2e
```

## Estrutura

```
index.html            as três cenas: fachada, saguão e sala
css/main.css          o cinema inteiro em CSS (sem imagens de fundo)
css/fonts.css         fontes hospedadas no próprio repositório
js/cine-cartaz.js     pacote gerado que a página carrega (não edite)
js/app.js             cola tudo: rotas, cenas, chave, projeção, fileira, trailer
js/decades.js         décadas, intervalos de datas, moeda da época, ingresso
js/generos.js         gêneros do filtro (TMDB e demonstração)
js/fileira.js         minha fileira, horários da maratona e sorteio
js/routes.js          rotas por hash
js/tmdb.js            cliente do TMDB (URLs, autenticação, mapeamento, trailer, onde assistir, erros)
js/omdb.js            cliente da OMDb (busca por título)
js/demo-catalog.js    catálogo da sessão de demonstração
scripts/empacotar.mjs junta os módulos no pacote
tests/                testes de unidade em node:test
e2e/                  testes de ponta a ponta e de acessibilidade (Playwright + axe-core)
```

## Acessibilidade

- Ingressos, cartazes e anos são links de verdade, navegáveis por teclado.
- Foco visível em latão em todos os controles.
- Ao trocar de cena, o foco vai para o título novo; ao voltar da sala, volta para o cartaz de onde você saiu.
- Com `prefers-reduced-motion`, letreiros, cortinas e a troca de imagens param.
- Avisos como "Link copiado" ou "O Iluminado está na sua fileira" são lidos por leitores de tela (`aria-live`).
- O diálogo do trailer fecha com Esc e devolve o foco ao botão que o abriu.
- O axe-core confere tudo isso a cada push (veja [Testes](#testes)).

## Como usei IA

Este projeto foi feito com IA de propósito, para eu praticar o que um QA faz num time que usa IA: dizer o que precisa ser feito, conferir o resultado e não aceitar o que não está certo.

- **O que foi meu:** a ideia do cinema por década, as escolhas de produto (quais recursos entram, o que fica de fora) e as regras do projeto: a chave do TMDB é sempre do visitante e nunca vai para o código; o site funciona sem chave; nenhuma imagem que possa ferir direito de imagem (por isso a demonstração usa cartazes desenhados em CSS e o "onde assistir" mostra só nomes, sem logos); a publicação no GitHub Pages fica desligada até eu decidir.
- **O que foi da IA (Claude, da Anthropic):** o código, o visual, os textos da demonstração e os testes, de unidade e de ponta a ponta. Todo commit feito com a IA leva a coautoria dela.
- **Como eu conferi:** abrindo o site e testando o fluxo, lendo os testes para entender o que cada um garante e pedindo correção quando algo não estava como eu queria.

Os testes de ponta a ponta também foram escritos pela IA. O que eu fiz foi definir o que eles precisavam cobrir e acompanhar o resultado no GitHub Actions.

## Créditos

- Dados e imagens: [TMDB](https://www.themoviedb.org/). Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
- Busca por título: [OMDb API](https://www.omdbapi.com/), conteúdo sob [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.pt-br).
- Onde assistir: dados da [JustWatch](https://www.justwatch.com/br), via TMDB.
- Trailers: YouTube, via TMDB.
- Fontes: Limelight, Antonio, Barlow e Courier Prime (SIL Open Font License), em [`assets/fonts`](assets/fonts/LEIA-ME.md).
- Código: MIT, veja [LICENSE](LICENSE).
