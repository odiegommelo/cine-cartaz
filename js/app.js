// Cine Cartaz · cola tudo: rotas, cenas, chave do TMDB e projeção.

import { DECADES, getDecade, yearsOf, ticketFor, stableHash, decadaDoAno } from './decades.js';
import { GENEROS, getGenero, filtrarPorGenero, generosPresentes } from './generos.js';
import { lerFileira, salvarFileira, naFileira, alternarNaFileira, removerDaFileira, resumoFilme, programarMaratona, formatarDuracao, hashMaratona, sortear, FILEIRA_MAX } from './fileira.js';
import { parseRoute, buildHash, hashBusca } from './routes.js';
import { createClient, imageUrl, shortOverview, looksLikeKey, TmdbError } from './tmdb.js';
import { createOmdbClient, looksLikeOmdbKey } from './omdb.js';
import { DEMO_CATALOG, demoMoviesFor, demoMovie, buscarNaDemo } from './demo-catalog.js';

const KEY_STORAGE = 'cinecartaz.tmdb';
const OMDB_STORAGE = 'cinecartaz.omdb';
const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const cenas = {
  fachada: $('#fachada'),
  saguao: $('#saguao'),
  sala: $('#sala'),
  fileira: $('#fileira'),
  busca: $('#busca'),
};

const estado = {
  chave: lerChave(KEY_STORAGE),
  cliente: null,
  chaveOmdb: lerChave(OMDB_STORAGE),
  clienteOmdb: null,
  buscaChave: null, // "matrix|api" do que está na parede da busca
  pedidoBusca: 0,
  cena: null,
  trocaCena: 0, // só a troca de cena mais recente termina a transição
  saguaoChave: null, // "80|1984" do que está na parede
  pagina: 1,
  totalPaginas: 1,
  slideshow: null,
  pedido: 0,
  pedidoSala: 0, // só a sessão pedida por último chega à tela
  fileira: [],
  filmeNaSala: null,
  voltandoDe: null, // id do filme da sala de onde se voltou, para devolver o foco ao cartaz
};
estado.fileira = lerFileira(armazenamento());

/* ------------------------------------------------------------------ */
/* Utilidades                                                           */
/* ------------------------------------------------------------------ */

function armazenamento() {
  try { return window.localStorage; } catch { return null; }
}

function lerChave(nome) {
  try { return localStorage.getItem(nome) || ''; } catch { return ''; }
}

function gravarChave(nome, valor) {
  try {
    if (valor) localStorage.setItem(nome, valor);
    else localStorage.removeItem(nome);
  } catch { /* navegador sem armazenamento: vale só nesta visita */ }
}

function salvarChaveOmdb(valor) {
  gravarChave(OMDB_STORAGE, valor);
  estado.chaveOmdb = valor;
  estado.clienteOmdb = null;
  estado.buscaChave = null;
  atualizarRotulosChave();
}

function salvarChave(valor) {
  gravarChave(KEY_STORAGE, valor);
  estado.chave = valor;
  estado.cliente = null;
  estado.saguaoChave = null;
  atualizarRotulosChave();
}

function cliente() {
  if (!estado.chave) return null;
  if (!estado.cliente) estado.cliente = createClient({ key: estado.chave });
  return estado.cliente;
}

function el(tag, attrs = {}, ...filhos) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') node.style.cssText = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null) node.append(f);
  return node;
}

function icone(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}

function esperar(ms) {
  return new Promise((r) => setTimeout(r, reduzMovimento.matches ? 0 : ms));
}

function duracao(min) {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
}

/* Letreiro de letras trocáveis: cada letra cai no trilho com leve desalinho. */
function letreiro(alvo, texto) {
  alvo.replaceChildren();
  [...texto].forEach((ch, i) => {
    const h = stableHash(`${texto}-${i}`);
    const giro = ((h % 7) - 3) * 0.45;
    const desvio = ((h >>> 4) % 3) - 1;
    const span = el('span', {
      class: ch === ' ' ? 'letra letra--espaco' : 'letra',
      style: `--giro:${giro}deg;--desvio:${desvio}px;--atraso:${i * 38}ms`,
    });
    span.textContent = ch === ' ' ? ' ' : ch;
    alvo.append(span);
  });
}

/* Fileiras de lâmpadas: a quantidade acompanha a largura da moldura. */
function lampadas(alvo) {
  const montar = () => {
    const porLado = Math.max(8, Math.floor(alvo.clientWidth / 19));
    if (alvo.dataset.qtd === String(porLado)) return;
    alvo.dataset.qtd = String(porLado);
    const fila = () => el('div', { class: 'lampadas-fila' }, Array.from({ length: porLado }, () => el('span', { class: 'lampada' })));
    alvo.replaceChildren(fila(), el('div'), fila());
  };
  montar();
  if ('ResizeObserver' in window) new ResizeObserver(montar).observe(alvo);
}

function atualizarRotulosChave() {
  const ligada = Boolean(estado.chave);
  for (const r of $$('[data-rotulo-chave]')) r.textContent = ligada ? 'Chave do TMDB ligada' : 'Usar minha chave';
  for (const b of $$('.placa-latao[data-abrir-chave]')) b.toggleAttribute('data-ligada', ligada);
  $('[data-esquecer-chave]').hidden = !ligada;
  const omdbLigada = Boolean(estado.chaveOmdb);
  $('[data-rotulo-omdb]').textContent = omdbLigada ? 'Chave da OMDb ligada' : 'Usar chave da OMDb';
  $('.placa-latao[data-abrir-omdb]').toggleAttribute('data-ligada', omdbLigada);
  $('[data-esquecer-omdb]').hidden = !omdbLigada;
}

/* ------------------------------------------------------------------ */
/* Troca de cena                                                        */
/* ------------------------------------------------------------------ */

/**
 * Fecha a cortina, troca a cena e abre de novo. Devolve false quando outra troca
 * começou no meio do caminho: aí quem chamou deixa a cena para a troca mais nova.
 */
async function trocarCena(nome, preparar) {
  const vez = ++estado.trocaCena;
  const vigente = () => vez === estado.trocaCena;
  const anterior = estado.cena;
  // Se uma troca anterior deixou a cortina fechando, esta troca é quem a abre.
  const cortinaFechando = document.body.classList.contains('fechando');
  const comCortina = !reduzMovimento.matches && (cortinaFechando || (anterior && anterior !== nome));
  if (comCortina) {
    document.body.classList.add('fechando');
    await esperar(560);
    if (!vigente()) return false;
  }
  for (const [n, sec] of Object.entries(cenas)) sec.hidden = n !== nome;
  document.body.dataset.cena = nome;
  estado.cena = nome;
  if (nome !== 'sala') pararSlideshow();
  await preparar?.();
  if (!vigente()) return false;
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (comCortina) {
    await esperar(80);
    if (!vigente()) return false;
    document.body.classList.remove('fechando');
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Fachada                                                              */
/* ------------------------------------------------------------------ */

function montarFachada() {
  lampadas($('.marquise-lampadas'));
  for (const linha of $$('[data-letreiro]')) letreiro(linha, linha.dataset.letreiro);

  const lista = $('.ingressos');
  lista.replaceChildren(...DECADES.map((d, i) => {
    const numero = d.id === '00' ? '00' : d.id;
    // Sem aria-label: o nome do link é o próprio texto visível ("anos 80, 1980–1989"),
    // como pede a WCAG 2.5.3. Número de série e lema são enfeite.
    const link = el('a', {
      class: 'ingresso',
      href: buildHash({ decade: d.id }),
      style: `--i:${i}`,
    },
    el('span', { class: 'ingresso-topo', text: 'Entrada', 'aria-hidden': 'true' }),
    el('span', { class: 'ingresso-decada' }, el('small', { text: 'anos' }), ' ', el('b', { text: numero })),
    el('span', { class: 'sr', text: ', ' }),
    el('span', { class: 'ingresso-anos', text: `${d.start}–${d.end}` }),
    el('span', { class: 'ingresso-canhoto', 'aria-hidden': 'true' },
      `Nº ${String(d.start * 7).padStart(6, '0')}`,
      el('span', { class: 'ingresso-lema', text: d.motto })));
    link.addEventListener('click', rasgarIngresso);
    return el('li', {}, link);
  }));
}

function rasgarIngresso(evento) {
  if (reduzMovimento.matches || evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
  evento.preventDefault();
  const link = evento.currentTarget;
  link.classList.add('rasgado');
  setTimeout(() => {
    location.hash = link.getAttribute('href');
    link.classList.remove('rasgado');
  }, 480);
}

/* ------------------------------------------------------------------ */
/* Saguão                                                               */
/* ------------------------------------------------------------------ */

async function mostrarSaguao(route) {
  const decada = getDecade(route.decade);
  const genero = getGenero(route.genre);
  const chaveSaguao = `${decada.id}|${route.year ?? ''}|${route.genre ?? ''}|${estado.chave ? 'api' : 'demo'}`;
  const jaMontado = estado.saguaoChave === chaveSaguao;

  const trocou = await trocarCena('saguao', async () => {
    if (jaMontado) return;
    estado.saguaoChave = chaveSaguao;
    const periodo = route.year ? `${decada.label} · ${route.year}` : `${decada.label} · ${decada.start}–${decada.end}`;
    const titulo = genero ? `${periodo} · ${genero.nome}` : periodo;
    $('[data-titulo-texto]').textContent = `Em cartaz: ${titulo}`;
    letreiro($('[data-titulo-letreiro]'), titulo.toUpperCase());
    $('[data-lema]').textContent = decada.motto;
    document.title = `${decada.label} · Cine Cartaz`;
    montarTira(decada, route.year, route.genre);
    montarGeneros(decada, route.year, route.genre);
    $('[data-aviso-demo]').hidden = Boolean(estado.chave);
    await carregarCartazes(decada, route.year, 1, route.genre);
  });
  if (!trocou) return;

  if (!jaMontado) $('#titulo-saguao').focus({ preventScroll: true });
  else if (estado.voltandoDe) {
    const alvo = $(`[data-filme-id="${CSS.escape(estado.voltandoDe)}"]`, cenas.saguao);
    alvo?.focus({ preventScroll: false });
    alvo?.scrollIntoView({ block: 'center' });
  }
  estado.voltandoDe = null;
}

function montarTira(decada, anoAtual, genero) {
  const itens = [{ rotulo: 'Todos', hash: buildHash({ decade: decada.id, genre: genero }), atual: !anoAtual }]
    .concat(yearsOf(decada).map((y) => ({ rotulo: String(y), hash: buildHash({ decade: decada.id, year: y, genre: genero }), atual: y === anoAtual })));
  $('[data-anos]').replaceChildren(...itens.map((it) => el('li', {},
    el('a', { href: it.hash, 'aria-current': it.atual ? 'page' : null, text: it.rotulo }))));
  $('[data-anos] [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* Gêneros: com a chave, todos; na demonstração, só os que têm filme na década. */
function montarGeneros(decada, ano, generoAtual) {
  const disponiveis = estado.chave ? GENEROS : generosPresentes(demoMoviesFor(decada.id));
  const itens = [{ rotulo: 'Todos os gêneros', hash: buildHash({ decade: decada.id, year: ano }), atual: !generoAtual }]
    .concat(disponiveis.map((g) => ({
      rotulo: g.nome,
      hash: buildHash({ decade: decada.id, year: ano, genre: g.slug }),
      atual: g.slug === generoAtual,
    })));
  $('[data-generos]').replaceChildren(...itens.map((it) => el('li', {},
    el('a', { href: it.hash, 'aria-current': it.atual ? 'page' : null, text: it.rotulo }))));
}

function mostrarEstado(conteudo) {
  $('[data-estado]').replaceChildren(...(conteudo ? [conteudo] : []));
}

function caixaEstado(titulo, texto, acao) {
  return el('div', { class: 'estado-caixa' },
    el('p', { class: 'estado-titulo', text: titulo }),
    el('p', { text: texto }),
    acao);
}

function esqueletos(qtd = 8) {
  return Array.from({ length: qtd }, (_, i) => el('li', { class: 'esqueleto', style: `--i:${i}`, 'aria-hidden': 'true' },
    el('div', { class: 'cartaz' }, el('div', { class: 'moldura' }, el('div', { class: 'moldura-vidro' })), el('div', { class: 'plaqueta' }))));
}

async function carregarCartazes(decada, ano, pagina, genero = null) {
  const parede = $('[data-cartazes]');
  const botaoMais = $('[data-mais]');
  const pedido = ++estado.pedido;

  if (pagina === 1) {
    parede.replaceChildren(...esqueletos());
    parede.setAttribute('aria-busy', 'true');
    mostrarEstado(el('p', { class: 'estado-carregando', text: 'Trocando o rolo…' }));
    botaoMais.hidden = true;
  } else {
    botaoMais.disabled = true;
    botaoMais.textContent = 'Trocando o rolo…';
  }

  let filmes = [];
  try {
    const api = cliente();
    if (api) {
      const res = await api.discover(decada, { year: ano, page: pagina, genre: genero });
      filmes = res.movies;
      estado.pagina = res.page;
      estado.totalPaginas = res.totalPages;
    } else {
      filmes = genero ? filtrarPorGenero(demoMoviesFor(decada.id, ano), genero) : demoMoviesFor(decada.id, ano);
      estado.pagina = 1;
      estado.totalPaginas = 1;
    }
  } catch (erro) {
    if (pedido !== estado.pedido) return;
    parede.removeAttribute('aria-busy');
    if (pagina === 1) parede.replaceChildren();
    botaoMais.disabled = false;
    botaoMais.textContent = 'Mais sessões';
    mostrarEstado(erroComoCaixa(erro, () => carregarCartazes(decada, ano, pagina, genero)));
    return;
  }
  if (pedido !== estado.pedido) return;

  parede.removeAttribute('aria-busy');
  const itens = filmes.map((filme, i) => cartazItem(filme, i,
    buildHash({ decade: decada.id, year: ano, genre: genero, movie: filme.id })));
  if (pagina === 1) parede.replaceChildren(...itens);
  else parede.append(...itens);

  if (pagina === 1 && filmes.length === 0) {
    const nomeGenero = getGenero(genero)?.nome;
    mostrarEstado(caixaEstado(
      nomeGenero ? `Nenhuma sessão de ${nomeGenero.toLowerCase()} aqui` : 'Nenhuma sessão neste ano',
      estado.chave
        ? 'O TMDB não tem filmes com votos suficientes para esse período.'
        : 'A sessão de demonstração não tem filmes com esse filtro. Escolha outro ano ou gênero, ou use sua chave do TMDB para ver todos.',
      el('a', { class: 'link-latao', href: buildHash({ decade: decada.id }), text: 'Ver a década inteira' })));
  } else {
    mostrarEstado(null);
  }

  botaoMais.hidden = estado.pagina >= estado.totalPaginas;
  botaoMais.disabled = false;
  botaoMais.textContent = 'Mais sessões';
  botaoMais.onclick = () => carregarCartazes(decada, ano, estado.pagina + 1, genero);
}

function cartazItem(filme, i, href) {
  const vidro = el('div', { class: 'moldura-vidro' });
  if (filme.poster) {
    vidro.append(el('img', {
      src: imageUrl(filme.poster, 'w342'),
      srcset: `${imageUrl(filme.poster, 'w185')} 185w, ${imageUrl(filme.poster, 'w342')} 342w, ${imageUrl(filme.poster, 'w500')} 500w`,
      sizes: '(max-width: 640px) 45vw, 220px',
      alt: '',
      loading: i < 8 ? 'eager' : 'lazy',
      decoding: 'async',
      width: 342, height: 513,
    }));
  } else {
    vidro.append(cartazTipografico(filme));
  }
  const ano = filme.year ? String(filme.year) : 's/ data';
  return el('li', { style: `--i:${i % 20}` },
    // O nome do link vem da plaqueta visível ("Título, ano"), sem aria-label à parte.
    el('a', { class: 'cartaz', href, 'data-filme-id': filme.id },
      el('div', { class: 'moldura' }, vidro),
      el('div', { class: 'plaqueta' },
        el('span', { class: 'plaqueta-titulo', text: filme.title }),
        el('span', { class: 'sr', text: ', ' }),
        el('span', { class: 'plaqueta-ano', text: ano }))));
}

const FORMAS = ['disco', 'faixas', 'diagonal', 'moldura'];

function cartazTipografico(filme) {
  const [fundo, tinta, destaque] = filme.palette ?? ['#2a0a10', '#f3e4cf', '#c9a15a'];
  const forma = FORMAS[stableHash(filme.id) % FORMAS.length];
  return el('div', {
    class: 'cartaz-tipo',
    'data-forma': forma,
    style: `--fundo:${fundo};--tinta:${tinta};--destaque:${destaque}`,
    'aria-hidden': 'true',
  },
  el('span', { class: 'cartaz-tipo-forma' }),
  el('span', { class: 'cartaz-tipo-diretor', text: filme.director ? `Um filme de ${filme.director}` : 'Em cartaz' }),
  el('span', { class: 'cartaz-tipo-titulo', text: filme.title }),
  el('span', { class: 'cartaz-tipo-rodape' }, el('span', { text: String(filme.year ?? '') }), el('small', { text: 'Em cartaz' })));
}

function erroComoCaixa(erro, tentarDeNovo) {
  if (erro instanceof TmdbError && erro.kind === 'auth') {
    return caixaEstado('O projetor não reconheceu a chave',
      'O TMDB recusou a chave salva neste navegador. Confira a chave ou volte para a sessão de demonstração.',
      el('button', { class: 'botao-sessao', type: 'button', 'data-abrir-chave': '' }, 'Conferir a chave'));
  }
  const texto = erro instanceof TmdbError && erro.kind === 'rate-limit'
    ? erro.message
    : 'Não foi possível buscar os filmes agora. Verifique a conexão e tente de novo.';
  const botao = el('button', { class: 'botao-sessao', type: 'button', text: 'Tentar de novo' });
  botao.addEventListener('click', tentarDeNovo);
  return caixaEstado('O projetor emperrou', texto, botao);
}

/* ------------------------------------------------------------------ */
/* Busca por título                                                     */
/* ------------------------------------------------------------------ */

const paredeBusca = $('[data-busca-cartazes]');
const estadoBusca = $('[data-busca-estado]');
const maisBusca = $('[data-busca-mais]');

$('[data-busca-form]').addEventListener('submit', (e) => {
  e.preventDefault();
  location.hash = hashBusca($('#busca-campo').value);
});

async function mostrarBusca(route) {
  const termo = route.busca;
  const veioDeOutraCena = estado.cena !== 'busca';
  const chaveBusca = `${termo}|${estado.chaveOmdb ? 'api' : 'demo'}`;
  const jaMontada = estado.buscaChave === chaveBusca;

  const trocou = await trocarCena('busca', async () => {
    $('#busca-campo').value = termo;
    document.title = `${termo ? `Busca: ${termo}` : 'Procurar um filme'} · Cine Cartaz`;
    $('[data-busca-aviso-omdb]').hidden = Boolean(estado.chaveOmdb);
    $('[data-busca-aviso-tmdb]').hidden = !estado.chaveOmdb || Boolean(estado.chave);
    if (jaMontada) return;
    estado.buscaChave = chaveBusca;
    await carregarBusca(termo, 1);
  });
  if (!trocou) return;

  const cartaz = jaMontada && estado.voltandoDe
    && $(`[data-filme-id="${CSS.escape(estado.voltandoDe)}"]`, cenas.busca);
  if (cartaz) {
    cartaz.focus({ preventScroll: true });
    cartaz.scrollIntoView({ block: 'center' });
  } else if (veioDeOutraCena) {
    $('#titulo-busca').focus({ preventScroll: true });
  }
  estado.voltandoDe = null;
}

async function carregarBusca(termo, pagina) {
  const pedido = ++estado.pedidoBusca;
  const primeira = pagina === 1;
  if (primeira) {
    paredeBusca.replaceChildren(...(termo ? esqueletos() : []));
    estadoBusca.replaceChildren(...(termo ? [el('p', { class: 'estado-carregando', text: 'Procurando nos rolos…' })] : []));
    maisBusca.hidden = true;
    if (!termo) return;
  }
  maisBusca.disabled = true;

  let res;
  try {
    if (estado.chaveOmdb) {
      estado.clienteOmdb ??= createOmdbClient({ key: estado.chaveOmdb });
      res = await estado.clienteOmdb.search(termo, { page: pagina });
    } else {
      const movies = buscarNaDemo(termo);
      res = { page: 1, totalPages: 1, total: movies.length, movies };
    }
  } catch (erro) {
    if (pedido !== estado.pedidoBusca) return;
    if (primeira) {
      paredeBusca.replaceChildren();
      estado.buscaChave = null; // voltar a esta busca tenta de novo
    }
    maisBusca.disabled = false;
    estadoBusca.replaceChildren(erroDaBusca(erro, () => carregarBusca(termo, pagina)));
    return;
  }
  if (pedido !== estado.pedidoBusca) return;

  if (primeira) paredeBusca.replaceChildren();
  // A OMDb às vezes repete um filme de uma página para outra.
  const naParede = new Set($$('[data-filme-id]', paredeBusca).map((a) => a.dataset.filmeId));
  const novos = res.movies.filter((f) => !naParede.has(f.id) && naParede.add(f.id));
  const itens = novos.map((filme, i) => cartazItem(filme, i, hashBusca(termo, filme.id)));
  paredeBusca.append(...itens);

  if (res.total) {
    estadoBusca.replaceChildren(el('p', { text: `${res.total} ${res.total === 1 ? 'filme encontrado' : 'filmes encontrados'} para “${termo}”.` }));
  } else {
    estadoBusca.replaceChildren(caixaEstado('Nenhum rolo com esse título', estado.chaveOmdb
      ? 'A OMDb guarda os títulos em inglês ou no idioma original. Tente “The Godfather” em vez de “O Poderoso Chefão”.'
      : 'Sem a chave da OMDb, a busca olha só os 40 filmes da demonstração.'));
  }

  maisBusca.disabled = false;
  maisBusca.hidden = res.page >= res.totalPages;
  maisBusca.onclick = () => carregarBusca(termo, res.page + 1);
  // O botão some na última página: o foco segue para o primeiro cartaz novo.
  if (!primeira && maisBusca.hidden) $('a', itens[0] ?? paredeBusca)?.focus();
}

function erroDaBusca(erro, tentarDeNovo) {
  if (erro.kind === 'too-many') {
    return caixaEstado('Título curto demais', 'Muitos filmes combinam com essa busca. Escreva mais algumas letras.');
  }
  if (erro.kind === 'rate-limit') {
    return caixaEstado('A cota de hoje acabou', `${erro.message} Tente de novo amanhã.`);
  }
  if (erro.kind === 'auth') {
    return caixaEstado('A OMDb não reconheceu a chave', 'A chave salva neste navegador foi recusada.',
      el('button', { class: 'botao-sessao', type: 'button', 'data-abrir-omdb': '', text: 'Conferir a chave' }));
  }
  const botao = el('button', { class: 'botao-sessao', type: 'button', text: 'Tentar de novo' });
  botao.addEventListener('click', tentarDeNovo);
  return caixaEstado('O projetor emperrou', 'Não foi possível buscar agora. Verifique a conexão e tente de novo.', botao);
}

/* ------------------------------------------------------------------ */
/* Sala                                                                 */
/* ------------------------------------------------------------------ */

async function mostrarSala(route) {
  const decada = getDecade(route.decade); // null quando o filme vem da busca
  const sala = cenas.sala;
  const pedido = ++estado.pedidoSala;
  const atual = () => pedido === estado.pedidoSala;
  sala.classList.remove('projetando');

  const trocou = await trocarCena('sala', async () => {
    $('[data-tela-imagens]').replaceChildren();
    $('[data-programa-decada]').textContent = decada?.label ?? '';
    $('[data-filme-titulo]').textContent = 'Apagando as luzes…';
    for (const sel of ['[data-filme-original]', '[data-filme-frase]', '[data-filme-sinopse]']) $(sel).textContent = '';
    for (const sel of ['[data-filme-meta]', '[data-filme-ficha]', '[data-filme-fotos]', '[data-ingresso]', '[data-onde-conteudo]']) $(sel).replaceChildren();
    $('[data-onde]').hidden = true;
    $('[data-trailer]').hidden = true;
    $('[data-guardar]').hidden = true;
    $('[data-aviso-sala]').textContent = '';
    estado.filmeNaSala = null;
    $('[data-acender]').href = route.busca
      ? hashBusca(route.busca)
      : buildHash({ decade: decada.id, year: route.year, genre: route.genre });
  });
  if (!trocou || !atual()) return;

  let filme;
  try {
    filme = await buscarFilme(route.movie);
  } catch (erro) {
    if (!atual()) return;
    const semChave = !estado.chave;
    $('[data-filme-titulo]').textContent = erro.kind === 'not-found' ? 'Filme fora de cartaz'
      : semChave ? 'Esta sessão pede a chave do TMDB' : 'O projetor emperrou';
    $('[data-filme-sinopse]').textContent = semChave
      ? 'Este filme vem do TMDB. Acenda as luzes e use sua chave, ou volte para a sessão de demonstração.'
      : erro.kind === 'auth'
      ? 'O TMDB recusou a chave salva neste navegador. Acenda as luzes e confira a chave.'
      : erro.kind === 'not-found'
        ? 'Não encontramos este filme. Acenda as luzes e escolha outro cartaz.'
        : 'Não foi possível buscar o filme agora. Acenda as luzes e tente de novo.';
    requestAnimationFrame(() => sala.classList.add('projetando'));
    $('#titulo-filme').focus({ preventScroll: true });
    return;
  }
  // Outra sessão (ou outra cena) foi pedida enquanto este filme chegava.
  if (!atual()) return;

  preencherPrograma(filme, decada);
  preencherOndeAssistir(filme);
  prepararAcoesDaSala(filme, decada);
  projetar(filme);
  requestAnimationFrame(() => requestAnimationFrame(() => sala.classList.add('projetando')));
  document.title = `${filme.title} (${filme.year ?? ''}) · Cine Cartaz`;
  $('#titulo-filme').focus({ preventScroll: true });
}

async function buscarFilme(id) {
  if (id.startsWith('demo-')) {
    const f = demoMovie(id);
    if (!f) throw new TmdbError('Filme não encontrado.', { status: 404, kind: 'not-found' });
    return f;
  }
  const api = cliente();
  if (!api) throw new TmdbError('Sem chave.', { status: 401, kind: 'auth' });
  return api.details(id);
}

function preencherPrograma(filme, decada) {
  $('[data-filme-titulo]').textContent = filme.title;
  // Filme da busca ou guardado: vale a década dele, ou o ano, se for fora das décadas da casa.
  $('[data-programa-decada]').textContent = getDecade(decadaDoAno(filme.year))?.label ?? String(filme.year ?? decada?.label ?? '');
  $('[data-filme-original]').textContent =
    filme.originalTitle && filme.originalTitle !== filme.title ? filme.originalTitle : '';

  const meta = [];
  if (filme.year) meta.push(el('li', { text: String(filme.year) }));
  if (filme.runtime) meta.push(el('li', { text: duracao(filme.runtime) }));
  if (filme.genres?.length) meta.push(el('li', { text: filme.genres.slice(0, 3).join(' · ') }));
  if (filme.rating) meta.push(el('li', {}, estrelas(filme.rating), el('span', { text: filme.rating.toFixed(1).replace('.', ',') })));
  $('[data-filme-meta]').replaceChildren(...meta);

  $('[data-filme-frase]').textContent = filme.tagline || '';
  const sinopse = $('[data-filme-sinopse]');
  sinopse.textContent = shortOverview(filme.overview) || 'Sinopse ainda não disponível.';
  if (filme.overviewLang === 'en') sinopse.setAttribute('lang', 'en');
  else sinopse.removeAttribute('lang');

  const ficha = [];
  if (filme.director) ficha.push(el('dt', { text: 'Direção' }), el('dd', { text: filme.director }));
  if (filme.cast?.length) ficha.push(el('dt', { text: 'Elenco' }), el('dd', { text: filme.cast.join(', ') }));
  $('[data-filme-ficha]').replaceChildren(...ficha);

  const t = ticketFor(filme);
  $('[data-ingresso]').replaceChildren(
    el('p', { class: 'ingresso-grande-casa', text: 'Cine Cartaz' }),
    el('p', { class: 'ingresso-grande-filme', text: filme.title }),
    el('dl', {},
      el('div', {}, el('dt', { text: 'Sala' }), el('dd', { text: String(t.sala) })),
      el('div', {}, el('dt', { text: 'Fileira' }), el('dd', { text: t.fileira })),
      el('div', {}, el('dt', { text: 'Poltrona' }), el('dd', { text: String(t.poltrona).padStart(2, '0') }))),
    el('div', { class: 'ingresso-grande-canhoto' },
      el('span', { text: `Sessão ${t.sessao}` }),
      el('span', { text: t.valor }),
      el('span', { text: `Nº ${t.numero}` })),
    el('p', { class: 'ingresso-grande-nota', text: `Moeda da época (${filme.year ?? decada?.start ?? 1980}); valor ilustrativo.` }));
  $('[data-ingresso]').setAttribute('aria-label', `Ingresso: sala ${t.sala}, fileira ${t.fileira}, poltrona ${t.poltrona}, sessão das ${t.sessao}`);
  $('[data-ingresso]').setAttribute('role', 'img');
}

/* Onde assistir: só com a chave, pelos dados da JustWatch repassados pelo TMDB. */
function preencherOndeAssistir(filme) {
  const secao = $('[data-onde]');
  const conteudo = $('[data-onde-conteudo]');
  const fonte = $('[data-onde-fonte]');
  secao.hidden = false;

  if (filme.demo) {
    fonte.hidden = true;
    conteudo.replaceChildren(el('p', { class: 'onde-vazio', text: 'Com a sua chave do TMDB, aqui aparecem os serviços que exibem este filme no Brasil.' }));
    return;
  }
  fonte.hidden = false;
  const dados = filme.ondeAssistir;
  const grupos = dados ? [
    ['Na assinatura', dados.assinatura],
    ['Grátis', dados.gratis],
    ['Para alugar', dados.aluguel],
    ['Para comprar', dados.compra],
  ].filter(([, nomes]) => nomes.length) : [];

  if (!grupos.length) {
    conteudo.replaceChildren(el('p', { class: 'onde-vazio', text: 'Nenhum serviço oferece este filme no Brasil agora, segundo a JustWatch.' }));
    return;
  }
  const lista = el('dl', { class: 'onde-lista' }, grupos.map(([rotulo, nomes]) => [
    el('dt', { text: rotulo }),
    el('dd', {}, el('ul', {}, nomes.slice(0, 6).map((n) => el('li', { text: n })))),
  ]));
  const extras = dados.link
    ? [el('a', { class: 'link-latao', href: dados.link, target: '_blank', rel: 'noopener', text: 'Ver preços e links no TMDB' })]
    : [];
  conteudo.replaceChildren(lista, ...extras);
}

function prepararAcoesDaSala(filme, decada) {
  estado.filmeNaSala = resumoFilme(filme, decada?.id ?? decadaDoAno(filme.year));
  $('[data-guardar]').hidden = false;
  atualizarBotaoGuardar();
  $('[data-trailer]').hidden = !filme.trailer;
  $('[data-trailer]').onclick = filme.trailer ? () => abrirTrailer(filme) : null;
}

function atualizarBotaoGuardar() {
  const filme = estado.filmeNaSala;
  if (!filme) return;
  const guardado = naFileira(estado.fileira, filme.id);
  const cheia = !guardado && estado.fileira.length >= FILEIRA_MAX;
  $('[data-guardar-rotulo]').textContent = guardado ? 'Tirar da minha fileira' : 'Guardar na minha fileira';
  $('[data-guardar]').toggleAttribute('data-guardado', guardado);
  $('[data-guardar]').disabled = cheia;
  if (cheia) $('[data-aviso-sala]').textContent = `Sua fileira já tem ${FILEIRA_MAX} filmes. Tire um para guardar este.`;
}

$('[data-guardar]').addEventListener('click', () => {
  const filme = estado.filmeNaSala;
  if (!filme) return;
  const estava = naFileira(estado.fileira, filme.id);
  mudarFileira(alternarNaFileira(estado.fileira, filme));
  $('[data-aviso-sala]').textContent = estava
    ? `${filme.title} saiu da sua fileira.`
    : `${filme.title} está na sua fileira.`;
  atualizarBotaoGuardar();
});

function mudarFileira(lista) {
  estado.fileira = lista;
  salvarFileira(armazenamento(), lista);
  atualizarContadorFileira();
}

function atualizarContadorFileira() {
  const n = estado.fileira.length;
  for (const r of $$('[data-rotulo-fileira]')) r.textContent = n ? `Minha fileira (${n})` : 'Minha fileira';
}

/* ------------------------------------------------------------------ */
/* Trailer                                                              */
/* ------------------------------------------------------------------ */

const dialogoTrailer = $('#trailer');

function abrirTrailer(filme) {
  const { key } = filme.trailer;
  if (!/^[\w-]{6,20}$/.test(key)) return;
  pararSlideshow();
  $('[data-trailer-titulo]').textContent = filme.title;
  $('[data-trailer-tela]').replaceChildren(el('iframe', {
    src: `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0`,
    title: `Trailer de ${filme.title}`,
    allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
    allowfullscreen: true,
    referrerpolicy: 'strict-origin-when-cross-origin',
  }));
  dialogoTrailer.showModal();
}

$('[data-fechar-trailer]').addEventListener('click', () => dialogoTrailer.close());
dialogoTrailer.addEventListener('click', (e) => { if (e.target === dialogoTrailer) dialogoTrailer.close(); });
dialogoTrailer.addEventListener('close', () => {
  $('[data-trailer-tela]').replaceChildren(); // para o vídeo junto com o diálogo
  $('[data-trailer]').focus();
});

function estrelas(nota) {
  const pct = Math.max(0, Math.min(100, nota * 10));
  const cinco = () => Array.from({ length: 5 }, () => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#i-estrela');
    s.append(u);
    return s;
  });
  return el('span', { class: 'estrelas', role: 'img', 'aria-label': `Nota ${nota.toFixed(1).replace('.', ',')} de 10 no TMDB` },
    ...cinco(), el('span', { class: 'estrelas-cheias', style: `width:${pct}%` }, ...cinco()));
}

function projetar(filme) {
  const tela = $('[data-tela-imagens]');
  const fotos = $('[data-filme-fotos]');
  pararSlideshow();

  if (!filme.backdrops?.length) {
    tela.replaceChildren(el('div', { class: 'intertitulo' },
      el('div', { class: 'intertitulo-quadro' },
        el('small', { text: filme.demo ? 'Sessão de demonstração' : 'Sem imagens no acervo' }),
        el('strong', { text: filme.title }),
        el('span', { text: filme.demo ? `${filme.year} · imagens reais com a chave do TMDB` : String(filme.year ?? '') }))));
    return;
  }

  const imagens = filme.backdrops.map((p, i) => el('img', {
    src: imageUrl(p, 'w1280'),
    alt: i === 0 ? `Cena de ${filme.title}` : '',
    class: i === 0 ? 'ativa' : null,
    decoding: 'async',
    loading: i < 2 ? 'eager' : 'lazy',
  }));
  tela.replaceChildren(...imagens);

  const botoes = filme.backdrops.map((p, i) => {
    const b = el('button', { class: 'foto', type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', 'aria-label': `Mostrar imagem ${i + 1} de ${filme.backdrops.length} na tela` },
      el('img', { src: imageUrl(p, 'w300'), alt: '', loading: 'lazy', decoding: 'async' }));
    b.addEventListener('click', () => { mostrarFoto(i); reiniciarSlideshow(); });
    return b;
  });
  fotos.replaceChildren(...botoes);

  let atual = 0;
  function mostrarFoto(i) {
    imagens[atual].classList.remove('ativa');
    botoes[atual].setAttribute('aria-pressed', 'false');
    atual = i;
    imagens[atual].classList.add('ativa');
    botoes[atual].setAttribute('aria-pressed', 'true');
  }
  function reiniciarSlideshow() {
    pararSlideshow();
    if (imagens.length < 2 || reduzMovimento.matches) return;
    estado.slideshow = setInterval(() => mostrarFoto((atual + 1) % imagens.length), 6500);
  }
  reiniciarSlideshow();
}

function pararSlideshow() {
  if (estado.slideshow) clearInterval(estado.slideshow);
  estado.slideshow = null;
}

/* ------------------------------------------------------------------ */
/* Minha fileira e maratona compartilhada                               */
/* ------------------------------------------------------------------ */

function decadaDoFilme(filme) {
  return filme.decade ?? decadaDoAno(filme.year) ?? DECADES[0].id;
}

function linkDaSala(filme) {
  return buildHash({ decade: decadaDoFilme(filme), movie: filme.id });
}

async function mostrarFileira(route) {
  const compartilhada = route.view === 'maratona';
  const trocou = await trocarCena('fileira', async () => {
    $('[data-fileira-sobre]').textContent = compartilhada ? 'Alguém montou esta sessão' : 'Sua maratona';
    $('[data-fileira-titulo]').textContent = compartilhada ? 'Maratona compartilhada' : 'Minha fileira';
    $('[data-fileira-aviso]').textContent = '';
    document.title = `${compartilhada ? 'Maratona compartilhada' : 'Minha fileira'} · Cine Cartaz`;
    if (compartilhada) {
      $('[data-fileira-resumo]').textContent = 'Separando os rolos…';
      $('[data-sessoes]').replaceChildren();
      $('[data-fileira-acoes]').replaceChildren();
      const filmes = await resolverMaratona(route.ids);
      montarMaratona(filmes, { compartilhada: true });
    } else {
      montarMaratona(estado.fileira, { compartilhada: false });
    }
  });
  if (!trocou) return;
  $('#titulo-fileira').focus({ preventScroll: true });
}

/* Ids do link viram filmes: os da demonstração saem do catálogo; os do TMDB pedem a chave. */
async function resolverMaratona(ids) {
  const api = cliente();
  const resolver = async (id) => {
    if (id.startsWith('demo-')) {
      const demo = demoMovie(id);
      return demo ? resumoFilme(demo, demo.decade) : null;
    }
    if (!api) return { id, title: 'Filme do TMDB', year: null, decade: null, runtime: null, precisaChave: true };
    try {
      const filme = await api.details(id);
      return resumoFilme(filme, decadaDoAno(filme.year));
    } catch {
      return null;
    }
  };
  const lista = await emLotes(ids, resolver, 3);
  return lista.filter(Boolean);
}

/** Roda `tarefa` em cada item com no máximo `limite` ao mesmo tempo, mantendo a ordem. */
async function emLotes(itens, tarefa, limite) {
  const resultados = new Array(itens.length);
  let proximo = 0;
  const projetista = async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      resultados[i] = await tarefa(itens[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, projetista));
  return resultados;
}

function montarMaratona(filmes, { compartilhada }) {
  const lista = $('[data-sessoes]');
  const acoes = $('[data-fileira-acoes]');
  const resumo = $('[data-fileira-resumo]');

  if (!filmes.length) {
    resumo.textContent = compartilhada
      ? 'Os filmes deste link não estão mais em cartaz.'
      : 'Sua fileira está vazia. Na sala, use "Guardar na minha fileira" para montar uma maratona.';
    lista.replaceChildren();
    acoes.replaceChildren(el('a', { class: 'botao-luzes', href: '#/', text: 'Ir para a bilheteria' }));
    return;
  }

  const programa = programarMaratona(filmes);
  const duracaoTotal = formatarDuracao(programa.totalMinutos);
  resumo.textContent = `${filmes.length} ${filmes.length === 1 ? 'filme' : 'filmes'} em ${duracaoTotal}, das ${programa.comeca} às ${programa.termina}`
    + `${programa.viraNoite ? ' do dia seguinte' : ''}, com 15 minutos de intervalo para a pipoca.`;

  lista.replaceChildren(...programa.sessoes.map((s, i) => {
    const detalhes = [s.year, s.precisaChave ? 'aparece com a chave do TMDB' : `${formatarDuracao(s.duracao)}${s.estimada ? ' (estimado)' : ''}`]
      .filter(Boolean).join(' · ');
    const titulo = s.precisaChave
      ? el('span', { class: 'sessao-titulo', text: s.title })
      : el('a', { class: 'sessao-titulo', href: linkDaSala(s), text: s.title });
    const filhos = [
      el('span', { class: 'sessao-hora' }, el('small', { text: `Sessão ${i + 1}` }), el('b', { text: s.comeca })),
      el('span', { class: 'sessao-corpo' }, titulo, el('span', { class: 'sessao-detalhes', text: detalhes })),
    ];
    if (!compartilhada) {
      const remover = el('button', { class: 'sessao-remover', type: 'button', 'aria-label': `Tirar ${s.title} da fileira` },
        icone('i-fechar'), 'Tirar');
      remover.addEventListener('click', () => {
        mudarFileira(removerDaFileira(estado.fileira, s.id));
        montarMaratona(estado.fileira, { compartilhada: false });
        $('[data-fileira-aviso]').textContent = `${s.title} saiu da sua fileira.`;
        (lista.querySelector('.sessao-remover') ?? $('#titulo-fileira')).focus();
      });
      filhos.push(remover);
    }
    return el('li', { class: 'sessao', style: `--i:${i}` }, filhos);
  }));

  if (compartilhada) {
    const guardar = el('button', { class: 'botao-sessao', type: 'button', text: 'Guardar na minha fileira' });
    guardar.addEventListener('click', () => {
      let nova = estado.fileira;
      for (const f of filmes) if (!f.precisaChave && !naFileira(nova, f.id)) nova = alternarNaFileira(nova, f);
      const entraram = nova.length - estado.fileira.length;
      mudarFileira(nova);
      $('[data-fileira-aviso]').textContent = entraram
        ? `${entraram} ${entraram === 1 ? 'filme entrou' : 'filmes entraram'} na sua fileira.`
        : 'Esses filmes já estavam na sua fileira, ou ela está cheia.';
    });
    acoes.replaceChildren(guardar, el('a', { class: 'link-latao', href: '#/fileira', text: 'Ver minha fileira' }));
    return;
  }

  const copiar = el('button', { class: 'botao-sessao', type: 'button', text: 'Copiar link da maratona' });
  copiar.addEventListener('click', () => copiarLink(hashMaratona(filmes.map((f) => f.id))));
  const sorteio = el('button', { class: 'placa-latao', type: 'button' }, icone('i-dado'), 'Sortear um da fileira');
  sorteio.addEventListener('click', () => {
    const escolhido = sortear(estado.fileira);
    if (escolhido) location.hash = linkDaSala(escolhido);
  });
  acoes.replaceChildren(copiar, sorteio);
}

async function copiarLink(hash) {
  const link = `${location.href.split('#')[0]}${hash}`;
  const aviso = $('[data-fileira-aviso]');
  try {
    await navigator.clipboard.writeText(link);
    aviso.textContent = 'Link copiado. Quem abrir vê a mesma maratona.';
  } catch {
    aviso.textContent = `Não deu para copiar sozinho. O link é: ${link}`;
  }
}

/* ------------------------------------------------------------------ */
/* Sorteio da bilheteria                                                */
/* ------------------------------------------------------------------ */

$('[data-sortear]').addEventListener('click', async () => {
  const botao = $('[data-sortear]');
  const aviso = $('[data-aviso-sorteio]');
  botao.disabled = true;
  aviso.textContent = 'Sorteando uma sessão…';
  let escolhido = null;
  const api = cliente();
  if (api) {
    try {
      const decada = sortear(DECADES);
      const pagina = 1 + Math.floor(Math.random() * 5);
      const res = await api.discover(decada, { page: pagina });
      const filme = sortear(res.movies);
      if (filme) escolhido = { id: filme.id, decade: decada.id };
    } catch { /* sem conexão: sorteia na demonstração */ }
  }
  if (!escolhido) {
    const demo = sortear(DEMO_CATALOG);
    escolhido = { id: demo.id, decade: demo.decade };
  }
  botao.disabled = false;
  aviso.textContent = '';
  location.hash = buildHash({ decade: escolhido.decade, movie: escolhido.id });
});

/* ------------------------------------------------------------------ */
/* Chaves do TMDB e da OMDb                                             */
/* ------------------------------------------------------------------ */

/** Liga um diálogo de chave: abrir, conferir, testar na API, salvar e esquecer. */
function ligarDialogoDeChave({ dialogo, abrirCom, valorAtual, parece, testar, salvar, erros, rotulo }) {
  const campo = $('.chave-campo', dialogo);
  const erroCampo = $('.chave-erro', dialogo);
  const botao = $('[type="submit"]', dialogo);

  const mostrarErro = (texto) => {
    campo.setAttribute('aria-invalid', 'true');
    erroCampo.textContent = texto;
  };

  document.addEventListener('click', (e) => {
    if (!e.target.closest(abrirCom)) return;
    campo.value = valorAtual();
    erroCampo.textContent = '';
    campo.removeAttribute('aria-invalid');
    dialogo.showModal();
    campo.focus();
  });
  $('.chave-fechar', dialogo).addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });

  $('form', dialogo).addEventListener('submit', async (e) => {
    e.preventDefault();
    const valor = campo.value.trim();
    if (!parece(valor)) {
      mostrarErro(erros.formato);
      campo.focus();
      return;
    }
    botao.disabled = true;
    botao.textContent = 'Testando o projetor…';
    erroCampo.textContent = '';
    try {
      await testar(valor);
      salvar(valor);
      dialogo.close();
      rotear();
    } catch (erro) {
      mostrarErro(erros[erro.kind] ?? erros.outro);
    } finally {
      botao.disabled = false;
      botao.textContent = rotulo;
    }
  });

  $('.chave-acoes .link-latao', dialogo).addEventListener('click', () => {
    salvar('');
    dialogo.close();
    rotear();
  });
}

ligarDialogoDeChave({
  dialogo: $('#chave'),
  abrirCom: '[data-abrir-chave]',
  valorAtual: () => estado.chave,
  parece: looksLikeKey,
  testar: (valor) => createClient({ key: valor }).validate(),
  salvar: salvarChave,
  rotulo: 'Ligar o projetor',
  erros: {
    formato: 'Isso não parece uma chave do TMDB. A chave tem 32 letras e números; o token começa com "eyJ".',
    auth: 'O TMDB recusou essa chave. Copie de novo em Configurações › API.',
    outro: 'Não deu para falar com o TMDB agora. Confira a conexão e tente de novo.',
  },
});

ligarDialogoDeChave({
  dialogo: $('#chave-omdb'),
  abrirCom: '[data-abrir-omdb]',
  valorAtual: () => estado.chaveOmdb,
  parece: looksLikeOmdbKey,
  testar: (valor) => createOmdbClient({ key: valor }).validate(),
  salvar: salvarChaveOmdb,
  rotulo: 'Ligar a busca',
  erros: {
    formato: 'Isso não parece uma chave da OMDb. Ela tem só letras e números, sem espaços.',
    auth: 'A OMDb recusou essa chave. Confira se você já ativou a chave pelo link do e-mail.',
    'rate-limit': 'Essa chave chegou ao limite de buscas de hoje. Tente de novo amanhã.',
    outro: 'Não deu para falar com a OMDb agora. Confira a conexão e tente de novo.',
  },
});

/* ------------------------------------------------------------------ */
/* Rotas                                                                */
/* ------------------------------------------------------------------ */

let rotaAnterior = null;

function rotear() {
  const route = parseRoute(location.hash);
  if (rotaAnterior?.view === 'sala' && ['saguao', 'busca'].includes(route.view)) estado.voltandoDe = rotaAnterior.movie;
  rotaAnterior = route;
  // Sair da sala descarta o filme que ainda estava a caminho.
  if (route.view !== 'sala') estado.pedidoSala += 1;

  if (route.view === 'saguao') return mostrarSaguao(route);
  if (route.view === 'sala') return mostrarSala(route);
  if (route.view === 'busca') return mostrarBusca(route);
  if (route.view === 'fileira' || route.view === 'maratona') return mostrarFileira(route);
  document.title = 'Cine Cartaz · Em cartaz por década';
  return trocarCena('fachada');
}

lampadas($('.quadro-lampadas'));
montarFachada();
atualizarRotulosChave();
atualizarContadorFileira();
window.addEventListener('hashchange', rotear);
rotear();
