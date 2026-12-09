# Product

<!-- impeccable:product-schema 1 -->

> Registro inferido do pedido do Diego (09/12/2026); a entrevista não rodou nesta sessão. Itens marcados *(inferido)* podem ser corrigidos por ele.

## Platform

web

## Stack
delegated: HTML, CSS e JavaScript puros (módulos ES), sem build, para publicar direto no GitHub Pages e manter o código legível para quem avalia o portfólio. *(inferido)*

## Users
Visitantes do portfólio do Diego (recrutadores, devs) e qualquer pessoa curiosa sobre cinema, que abrem o site para "voltar no tempo" e ver o que passava nas salas em uma década. *(inferido)*

## Product Purpose
Escolher uma época (anos 70, 80, 90, 2000, 2010) e ver os filmes populares lançados nela; ao escolher um filme, ver imagens e uma descrição breve. Sucesso: o visitante escolhe uma década em segundos e passa tempo explorando os cartazes.

## Positioning
A navegação é uma ida ao cinema de rua: fachada com letreiro, bilheteria, saguão de cartazes e a sala escura onde o filme "passa" na tela.

## Capabilities and Constraints
- Dados e imagens da API do TMDB (uso não comercial, com atribuição obrigatória).
- A chave do TMDB nunca vai para o repositório: o visitante cola a própria chave, guardada só no navegador (localStorage).
- Sem chave, o site roda em modo demonstração com um catálogo local, sem imagens reais.
- Repositório público, declarado como vibecodado (feito com IA).

## Brand Commitments
Visual de cinema de verdade: cores, animações e interações densas em detalhe (pedido do Diego).

## Evidence on Hand
Nenhum ativo próprio. Pôsteres e imagens vêm do TMDB em tempo real; o catálogo de demonstração tem textos escritos para o projeto.

## Product Principles
1. A década é a porta de entrada: nada vem antes dela.
2. O filme é a estrela; a moldura do cinema serve a ele.
3. Nada de segredo no código: a chave é do visitante.
4. Funciona sem chave, sem quebrar.

## Accessibility & Inclusion
Navegação por teclado, foco visível, contraste AA e respeito a `prefers-reduced-motion` (letreiros e cortinas param).
