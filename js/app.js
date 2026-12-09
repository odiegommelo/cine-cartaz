// Cine Cartaz · cola tudo: rotas, cenas, chave do TMDB e projeção.

import { DECADES, getDecade, yearsOf, ticketFor, stableHash } from './decades.js';
import { parseRoute, buildHash } from './routes.js';
import { createClient, imageUrl, shortOverview, looksLikeKey, TmdbError } from './tmdb.js';
import { demoMoviesFor, demoMovie } from './demo-catalog.js';

const KEY_STORAGE = 'cinecartaz.tmdb';
const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const cenas = {
  fachada: $('#fachada'),
  saguao: $('#saguao'),
  sala: $('#sala'),
};

const estado = {
  chave: lerChave(),
  cliente: null,
  cena: null,
  saguaoChave: null, // "80|1984" do que está na parede
  pagina: 1,
  totalPaginas: 1,
  slideshow: null,
  pedido: 0,
};

/* ------------------------------------------------------------------ */
/* Utilidades                                                           */
/* ------------------------------------------------------------------ */

function lerChave() {
  try { return localStorage.getItem(KEY_STORAGE) || ''; } catch { return ''; }
}

function salvarChave(valor) {
  try {
    if (valor) localStorage.setItem(KEY_STORAGE, valor);
    else localStorage.removeItem(KEY_STORAGE);
  } catch { /* navegador sem armazenamento: vale só nesta visita */ }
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
  for (const f of filhos.flat()) if (f != null) node.append(f);
  return node;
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
}

/* ------------------------------------------------------------------ */
/* Troca de cena                                                        */
/* ------------------------------------------------------------------ */

async function trocarCena(nome, preparar) {
  const anterior = estado.cena;
  const comCortina = anterior && anterior !== nome && !reduzMovimento.matches;
  if (comCortina) {
    document.body.classList.add('fechando');
    await esperar(560);
  }
  for (const [n, sec] of Object.entries(cenas)) sec.hidden = n !== nome;
  document.body.dataset.cena = nome;
  estado.cena = nome;
  if (nome !== 'sala') pararSlideshow();
  await preparar?.();
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (comCortina) {
    await esperar(80);
    document.body.classList.remove('fechando');
  }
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
    const link = el('a', {
      class: 'ingresso',
      href: buildHash({ decade: d.id }),
      style: `--i:${i}`,
      'aria-label': `${d.label}, de ${d.start} a ${d.end}`,
    },
    el('span', { class: 'ingresso-topo', text: 'Entrada' }),
    el('span', { class: 'ingresso-decada' }, el('small', { text: 'anos' }), el('b', { text: numero })),
    el('span', { class: 'ingresso-anos', text: `${d.start}–${d.end}` }),
    el('span', { class: 'ingresso-canhoto' },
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
  const chaveSaguao = `${decada.id}|${route.year ?? ''}|${estado.chave ? 'api' : 'demo'}`;
  const jaMontado = estado.saguaoChave === chaveSaguao;

  await trocarCena('saguao', async () => {
    if (jaMontado) return;
    estado.saguaoChave = chaveSaguao;
    const titulo = route.year ? `${decada.label} · ${route.year}` : `${decada.label} · ${decada.start}–${decada.end}`;
    $('[data-titulo-texto]').textContent = `Em cartaz: ${titulo}`;
    letreiro($('[data-titulo-letreiro]'), titulo.toUpperCase());
    $('[data-lema]').textContent = decada.motto;
    document.title = `${decada.label} · Cine Cartaz`;
    montarTira(decada, route.year);
    $('[data-aviso-demo]').hidden = Boolean(estado.chave);
    await carregarCartazes(decada, route.year, 1);
  });

  if (!jaMontado) $('#titulo-saguao').focus({ preventScroll: true });
  else if (estado.voltandoDe) {
    const alvo = $(`[data-filme-id="${CSS.escape(estado.voltandoDe)}"]`);
    alvo?.focus({ preventScroll: false });
    alvo?.scrollIntoView({ block: 'center' });
  }
  estado.voltandoDe = null;
}

function montarTira(decada, anoAtual) {
  const itens = [{ rotulo: 'Todos', hash: buildHash({ decade: decada.id }), atual: !anoAtual }]
    .concat(yearsOf(decada).map((y) => ({ rotulo: String(y), hash: buildHash({ decade: decada.id, year: y }), atual: y === anoAtual })));
  $('[data-anos]').replaceChildren(...itens.map((it) => el('li', {},
    el('a', { href: it.hash, 'aria-current': it.atual ? 'page' : null, text: it.rotulo }))));
  $('[data-anos] [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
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

async function carregarCartazes(decada, ano, pagina) {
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
      const res = await api.discover(decada, { year: ano, page: pagina });
      filmes = res.movies;
      estado.pagina = res.page;
      estado.totalPaginas = res.totalPages;
    } else {
      filmes = demoMoviesFor(decada.id, ano);
      estado.pagina = 1;
      estado.totalPaginas = 1;
    }
  } catch (erro) {
    if (pedido !== estado.pedido) return;
    parede.removeAttribute('aria-busy');
    if (pagina === 1) parede.replaceChildren();
    botaoMais.disabled = false;
    botaoMais.textContent = 'Mais sessões';
    mostrarEstado(erroComoCaixa(erro, () => carregarCartazes(decada, ano, pagina)));
    return;
  }
  if (pedido !== estado.pedido) return;

  parede.removeAttribute('aria-busy');
  const itens = filmes.map((f, i) => cartazItem(f, decada, i));
  if (pagina === 1) parede.replaceChildren(...itens);
  else parede.append(...itens);

  if (pagina === 1 && filmes.length === 0) {
    mostrarEstado(caixaEstado(
      'Nenhuma sessão neste ano',
      estado.chave
        ? 'O TMDB não tem filmes com votos suficientes para esse período.'
        : 'A sessão de demonstração não tem filmes deste ano. Escolha outro ano na tira ou use sua chave do TMDB para ver todos.',
      el('a', { class: 'link-latao', href: buildHash({ decade: decada.id }), text: 'Ver a década inteira' })));
  } else {
    mostrarEstado(null);
  }

  botaoMais.hidden = estado.pagina >= estado.totalPaginas;
  botaoMais.disabled = false;
  botaoMais.textContent = 'Mais sessões';
  botaoMais.onclick = () => carregarCartazes(decada, ano, estado.pagina + 1);
}

function cartazItem(filme, decada, i) {
  const href = buildHash({ decade: decada.id, movie: filme.id });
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
    el('a', { class: 'cartaz', href, 'data-filme-id': filme.id, 'aria-label': `${filme.title}, ${ano}` },
      el('div', { class: 'moldura' }, vidro),
      el('div', { class: 'plaqueta', 'aria-hidden': 'true' },
        el('span', { class: 'plaqueta-titulo', text: filme.title }),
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
/* Sala                                                                 */
/* ------------------------------------------------------------------ */

async function mostrarSala(route) {
  const decada = getDecade(route.decade);
  const sala = cenas.sala;
  sala.classList.remove('projetando');

  await trocarCena('sala', async () => {
    $('[data-tela-imagens]').replaceChildren();
    $('[data-programa-decada]').textContent = decada.label;
    $('[data-filme-titulo]').textContent = 'Apagando as luzes…';
    for (const sel of ['[data-filme-original]', '[data-filme-frase]', '[data-filme-sinopse]']) $(sel).textContent = '';
    for (const sel of ['[data-filme-meta]', '[data-filme-ficha]', '[data-filme-fotos]', '[data-ingresso]']) $(sel).replaceChildren();
    $('[data-acender]').href = buildHash({ decade: decada.id, year: route.year });
  });

  let filme;
  try {
    filme = await buscarFilme(route.movie);
  } catch (erro) {
    const semChave = !estado.chave;
    $('[data-filme-titulo]').textContent = erro.kind === 'not-found' ? 'Filme fora de cartaz'
      : semChave ? 'Esta sessão pede a chave do TMDB' : 'O projetor emperrou';
    $('[data-filme-sinopse]').textContent = semChave
      ? 'Este filme vem do TMDB. Use sua chave (botão no saguão) ou volte para a sessão de demonstração.'
      : erro.kind === 'auth'
      ? 'O TMDB recusou a chave salva neste navegador. Confira a chave no saguão.'
      : erro.kind === 'not-found'
        ? 'Não encontramos este filme. Volte ao saguão e escolha outro cartaz.'
        : 'Não foi possível buscar o filme agora. Acenda as luzes e tente de novo.';
    requestAnimationFrame(() => sala.classList.add('projetando'));
    $('#titulo-filme').focus({ preventScroll: true });
    return;
  }

  preencherPrograma(filme, decada);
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
    el('p', { class: 'ingresso-grande-nota', text: `Moeda da época (${filme.year ?? decada.start}); valor ilustrativo.` }));
  $('[data-ingresso]').setAttribute('aria-label', `Ingresso: sala ${t.sala}, fileira ${t.fileira}, poltrona ${t.poltrona}, sessão das ${t.sessao}`);
  $('[data-ingresso]').setAttribute('role', 'img');
}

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
/* Chave do TMDB                                                        */
/* ------------------------------------------------------------------ */

const dialogo = $('#chave');
const campo = $('#chave-campo');
const erroCampo = $('[data-chave-erro]');

function abrirChave() {
  campo.value = estado.chave;
  erroCampo.textContent = '';
  campo.removeAttribute('aria-invalid');
  dialogo.showModal();
  campo.focus();
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-abrir-chave]')) abrirChave();
});
$('[data-fechar-chave]').addEventListener('click', () => dialogo.close());
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });

$('[data-chave-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const valor = campo.value.trim();
  const botao = $('[data-salvar-chave]');
  if (!looksLikeKey(valor)) {
    campo.setAttribute('aria-invalid', 'true');
    erroCampo.textContent = 'Isso não parece uma chave do TMDB. A chave tem 32 letras e números; o token começa com "eyJ".';
    campo.focus();
    return;
  }
  botao.disabled = true;
  botao.textContent = 'Testando o projetor…';
  erroCampo.textContent = '';
  try {
    await createClient({ key: valor }).validate();
    salvarChave(valor);
    dialogo.close();
    rotear();
  } catch (erro) {
    campo.setAttribute('aria-invalid', 'true');
    erroCampo.textContent = erro.kind === 'auth'
      ? 'O TMDB recusou essa chave. Copie de novo em Configurações › API.'
      : 'Não deu para falar com o TMDB agora. Confira a conexão e tente de novo.';
  } finally {
    botao.disabled = false;
    botao.textContent = 'Ligar o projetor';
  }
});

$('[data-esquecer-chave]').addEventListener('click', () => {
  salvarChave('');
  dialogo.close();
  rotear();
});

/* ------------------------------------------------------------------ */
/* Rotas                                                                */
/* ------------------------------------------------------------------ */

let rotaAnterior = null;

function rotear() {
  const route = parseRoute(location.hash);
  if (rotaAnterior?.view === 'sala' && route.view === 'saguao') estado.voltandoDe = rotaAnterior.movie;
  rotaAnterior = route;

  if (route.view === 'saguao') return mostrarSaguao(route);
  if (route.view === 'sala') return mostrarSala(route);
  document.title = 'Cine Cartaz · Em cartaz por década';
  return trocarCena('fachada');
}

lampadas($('.quadro-lampadas'));
montarFachada();
atualizarRotulosChave();
window.addEventListener('hashchange', rotear);
rotear();
