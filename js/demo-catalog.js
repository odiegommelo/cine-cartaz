// Catálogo da sessão de demonstração, usado quando o visitante não tem chave do TMDB.
// Títulos e dados públicos; as sinopses foram escritas para este projeto.
// As cores compõem os cartazes tipográficos desenhados em CSS (sem imagens).

const f = (decade, n, title, originalTitle, year, director, runtime, genres, palette, overview) => ({
  id: `demo-${decade}-${n}`,
  decade,
  title,
  originalTitle,
  year,
  director,
  runtime,
  genres,
  palette, // [fundo, tinta, destaque]
  overview,
  rating: null,
  poster: null,
  backdrops: [],
  demo: true,
});

export const DEMO_CATALOG = [
  f('70', 1, 'O Poderoso Chefão', 'The Godfather', 1972, 'Francis Ford Coppola', 175, ['Drama', 'Crime'], ['#1a1210', '#e9dcc4', '#9b1c1c'],
    'Um patriarca da máfia nova-iorquina tenta passar o comando da família adiante, e o filho que queria distância dos negócios acaba no centro deles.'),
  f('70', 2, 'Tubarão', 'Jaws', 1975, 'Steven Spielberg', 124, ['Suspense', 'Aventura'], ['#0d3b52', '#f4efe3', '#d1402a'],
    'Em plena temporada de verão, um tubarão-branco ataca banhistas numa ilha turística. O chefe de polícia, um biólogo e um pescador saem ao mar para caçá-lo.'),
  f('70', 3, 'Guerra nas Estrelas', 'Star Wars', 1977, 'George Lucas', 121, ['Ficção científica', 'Aventura'], ['#08090f', '#f2d64b', '#5ab1e8'],
    'Um rapaz de um planeta deserto se junta a um velho cavaleiro, um contrabandista e dois robôs para resgatar uma princesa e enfrentar um império.'),
  f('70', 4, 'Rocky, um Lutador', 'Rocky', 1976, 'John G. Avildsen', 120, ['Drama', 'Esporte'], ['#5b1a14', '#f1e6d0', '#e2b33a'],
    'Um boxeador de bairro da Filadélfia ganha, por acaso, a chance de lutar pelo título mundial e treina para pelo menos chegar de pé ao último round.'),
  f('70', 5, 'Taxi Driver', 'Taxi Driver', 1976, 'Martin Scorsese', 114, ['Drama', 'Crime'], ['#141414', '#f0c419', '#c7372f'],
    'Um ex-fuzileiro com insônia dirige táxi pelas madrugadas de Nova York e, cada vez mais isolado, decide que precisa fazer algo a respeito da cidade.'),
  f('70', 6, 'Alien, o 8º Passageiro', 'Alien', 1979, 'Ridley Scott', 117, ['Terror', 'Ficção científica'], ['#0b1410', '#cfe3d6', '#6fae7f'],
    'A tripulação de um cargueiro espacial atende a um sinal num planeta desconhecido e volta a bordo com uma criatura que caça um por um.'),
  f('70', 7, 'Os Embalos de Sábado à Noite', 'Saturday Night Fever', 1977, 'John Badham', 118, ['Drama', 'Musical'], ['#2a0f3d', '#fbe6f2', '#f15aa5'],
    'Um balconista do Brooklyn vive a semana esperando o sábado, quando reina na pista de dança e sonha com uma vida maior do que a do bairro.'),
  f('70', 8, 'Apocalypse Now', 'Apocalypse Now', 1979, 'Francis Ford Coppola', 147, ['Guerra', 'Drama'], ['#3a1407', '#f6d9a8', '#ff7a1a'],
    'Na Guerra do Vietnã, um capitão sobe um rio rumo ao Camboja com a missão de encontrar e eliminar um coronel que criou o próprio reino na selva.'),

  f('80', 1, 'De Volta para o Futuro', 'Back to the Future', 1985, 'Robert Zemeckis', 116, ['Aventura', 'Comédia'], ['#1a1a2e', '#ffd23f', '#ff5e1f'],
    'Um adolescente viaja trinta anos no passado num carro inventado pelo amigo cientista e atrapalha, sem querer, o encontro dos próprios pais.'),
  f('80', 2, 'E.T. – O Extraterrestre', 'E.T. the Extra-Terrestrial', 1982, 'Steven Spielberg', 115, ['Família', 'Ficção científica'], ['#101a3a', '#f7ecd2', '#8fd16a'],
    'Um menino esconde em casa um extraterrestre deixado para trás na Terra e, com os irmãos, tenta ajudá-lo a voltar para casa antes que o governo o encontre.'),
  f('80', 3, 'Os Caçadores da Arca Perdida', 'Raiders of the Lost Ark', 1981, 'Steven Spielberg', 115, ['Aventura', 'Ação'], ['#4a2a12', '#f5e2b8', '#d8452b'],
    'Um professor de arqueologia com chapéu e chicote corre o mundo para achar a Arca da Aliança antes de um grupo de nazistas.'),
  f('80', 4, 'O Iluminado', 'The Shining', 1980, 'Stanley Kubrick', 144, ['Terror'], ['#e9e1cf', '#7a0e0e', '#1d1d1d'],
    'Um escritor aceita cuidar de um hotel isolado nas montanhas durante o inverno, com a esposa e o filho, e o lugar começa a mexer com a cabeça dele.'),
  f('80', 5, 'Os Goonies', 'The Goonies', 1985, 'Richard Donner', 114, ['Aventura', 'Família'], ['#20323a', '#f8e4b1', '#e8762c'],
    'Para salvar o bairro da demolição, um grupo de amigos segue o mapa de um tesouro pirata por túneis cheios de armadilhas, com uma família de bandidos atrás.'),
  f('80', 6, 'Blade Runner, o Caçador de Androides', 'Blade Runner', 1982, 'Ridley Scott', 117, ['Ficção científica', 'Noir'], ['#0a0f1f', '#ffb0a0', '#28c7d9'],
    'Numa Los Angeles chuvosa de 2019, um policial é chamado de volta para caçar androides fugitivos que só querem mais tempo de vida.'),
  f('80', 7, 'Curtindo a Vida Adoidado', "Ferris Bueller's Day Off", 1986, 'John Hughes', 103, ['Comédia'], ['#f2e3c6', '#14213d', '#e63946'],
    'Um estudante finge estar doente, convence o melhor amigo e a namorada a matar aula e passa o dia aprontando por Chicago, com o diretor da escola na cola.'),
  f('80', 8, 'Uma Cilada para Roger Rabbit', 'Who Framed Roger Rabbit', 1988, 'Robert Zemeckis', 104, ['Comédia', 'Animação'], ['#1c2a1a', '#f9e9a6', '#e2382f'],
    'Um detetive que não suporta desenhos animados precisa provar a inocência de um coelho de cartoon acusado de assassinato em Hollywood.'),

  f('90', 1, 'Pulp Fiction: Tempo de Violência', 'Pulp Fiction', 1994, 'Quentin Tarantino', 154, ['Crime'], ['#f4c430', '#1a1a1a', '#b5121b'],
    'Dois matadores, um boxeador, a esposa de um gângster e um casal de assaltantes se cruzam em histórias contadas fora de ordem em Los Angeles.'),
  f('90', 2, 'Jurassic Park: O Parque dos Dinossauros', 'Jurassic Park', 1993, 'Steven Spielberg', 127, ['Aventura', 'Ficção científica'], ['#14261a', '#f2e8cf', '#d1462f'],
    'Um milionário convida cientistas para conhecer seu parque de dinossauros clonados numa ilha. Uma tempestade e uma sabotagem soltam os animais.'),
  f('90', 3, 'Titanic', 'Titanic', 1997, 'James Cameron', 194, ['Drama', 'Romance'], ['#0e2235', '#f3ead8', '#c9a15a'],
    'Na viagem inaugural do navio, uma jovem da primeira classe e um artista sem dinheiro se apaixonam poucos dias antes do encontro com o iceberg.'),
  f('90', 4, 'Matrix', 'The Matrix', 1999, 'Lana e Lilly Wachowski', 136, ['Ficção científica', 'Ação'], ['#050c07', '#9cf5a8', '#2fd55a'],
    'Um programador descobre que o mundo em que vive é uma simulação e é recrutado por rebeldes para lutar contra as máquinas que a controlam.'),
  f('90', 5, 'O Rei Leão', 'The Lion King', 1994, 'Roger Allers e Rob Minkoff', 88, ['Animação', 'Família'], ['#7a2e0b', '#ffe3a3', '#ffb21a'],
    'Um filhote de leão foge depois da morte do pai, armada pelo tio, e cresce longe de casa até entender que precisa voltar e assumir seu lugar.'),
  f('90', 6, 'Forrest Gump: O Contador de Histórias', 'Forrest Gump', 1994, 'Robert Zemeckis', 142, ['Drama', 'Comédia'], ['#dfe9ef', '#20364a', '#c8553d'],
    'Sentado num ponto de ônibus, um homem simples conta como passou, sem perceber, pelos grandes momentos da história americana.'),
  f('90', 7, 'Central do Brasil', 'Central do Brasil', 1998, 'Walter Salles', 113, ['Drama'], ['#c9692c', '#fff1d6', '#23395b'],
    'Uma ex-professora que escreve cartas para analfabetos na estação Central acaba atravessando o sertão com um menino em busca do pai dele.'),
  f('90', 8, 'Toy Story', 'Toy Story', 1995, 'John Lasseter', 81, ['Animação', 'Família'], ['#2b6cb0', '#fff8e1', '#f6c90e'],
    'O caubói favorito de um menino sente o lugar ameaçado com a chegada de um patrulheiro espacial de brinquedo, e os dois se perdem longe de casa.'),

  f('00', 1, 'Cidade de Deus', 'Cidade de Deus', 2002, 'Fernando Meirelles', 130, ['Crime', 'Drama'], ['#e5a43a', '#1b120b', '#b8331e'],
    'Um garoto que sonha ser fotógrafo cresce numa favela do Rio entre os anos 60 e 80 e registra a ascensão do tráfico ao redor dele.'),
  f('00', 2, 'O Senhor dos Anéis: A Sociedade do Anel', 'The Lord of the Rings: The Fellowship of the Ring', 2001, 'Peter Jackson', 178, ['Fantasia', 'Aventura'], ['#1d1a12', '#efdcae', '#c9a15a'],
    'Um hobbit recebe um anel de poder e parte com oito companheiros numa jornada para destruí-lo antes que seu verdadeiro dono o recupere.'),
  f('00', 3, 'A Viagem de Chihiro', 'Sen to Chihiro no Kamikakushi', 2001, 'Hayao Miyazaki', 125, ['Animação', 'Fantasia'], ['#b5372a', '#fdf1dc', '#2f7a78'],
    'Numa mudança de cidade, uma menina entra num mundo de espíritos onde os pais viram porcos e ela precisa trabalhar numa casa de banhos para salvá-los.'),
  f('00', 4, 'Batman: O Cavaleiro das Trevas', 'The Dark Knight', 2008, 'Christopher Nolan', 152, ['Ação', 'Crime'], ['#0c0f14', '#d9dde3', '#3a7bd5'],
    'Batman, um promotor e um tenente da polícia tentam limpar Gotham, até que um criminoso que só quer ver o caos os força a escolhas impossíveis.'),
  f('00', 5, 'Procurando Nemo', 'Finding Nemo', 2003, 'Andrew Stanton', 100, ['Animação', 'Família'], ['#0f5b8a', '#fff4e0', '#ff7b2c'],
    'Um peixe-palhaço medroso atravessa o oceano, com uma amiga de memória curta, para resgatar o filho levado para o aquário de um dentista.'),
  f('00', 6, 'Tropa de Elite', 'Tropa de Elite', 2007, 'José Padilha', 115, ['Ação', 'Drama'], ['#1d2116', '#e8e2c8', '#a8331f'],
    'Em 1997, às vésperas da visita do Papa ao Rio, um capitão do BOPE procura um substituto entre dois policiais novatos.'),
  f('00', 7, 'Shrek', 'Shrek', 2001, 'Andrew Adamson e Vicky Jenson', 90, ['Animação', 'Comédia'], ['#5c7a1f', '#fbf3d0', '#7a3b8f'],
    'Um ogro que só quer sossego no pântano aceita resgatar uma princesa para um lorde mesquinho e descobre que ela também guarda um segredo.'),
  f('00', 8, 'Piratas do Caribe: A Maldição do Pérola Negra', 'Pirates of the Caribbean: The Curse of the Black Pearl', 2003, 'Gore Verbinski', 143, ['Aventura', 'Fantasia'], ['#14201f', '#ead9b4', '#c0392b'],
    'Um ferreiro se alia a um capitão pirata excêntrico para resgatar a filha do governador, sequestrada por uma tripulação amaldiçoada.'),

  f('10', 1, 'A Origem', 'Inception', 2010, 'Christopher Nolan', 148, ['Ficção científica', 'Ação'], ['#1b2630', '#e8eef2', '#d98e3a'],
    'Um ladrão que rouba segredos dentro dos sonhos recebe a missão contrária: plantar uma ideia na mente de um herdeiro, camadas de sonho abaixo.'),
  f('10', 2, 'Mad Max: Estrada da Fúria', 'Mad Max: Fury Road', 2015, 'George Miller', 120, ['Ação', 'Ficção científica'], ['#c4561b', '#1a0d05', '#f4d35e'],
    'Num deserto pós-apocalíptico, uma guerreira foge de um tirano com as esposas dele, e um andarilho capturado acaba entrando na perseguição.'),
  f('10', 3, 'Divertida Mente', 'Inside Out', 2015, 'Pete Docter', 95, ['Animação', 'Família'], ['#2a1f5c', '#fff3c4', '#ffcc3d'],
    'Dentro da cabeça de uma menina de onze anos, Alegria e Tristeza se perdem pelos cantos da memória durante a mudança da família para outra cidade.'),
  f('10', 4, 'Parasita', 'Gisaengchung', 2019, 'Bong Joon-ho', 132, ['Suspense', 'Drama'], ['#25302a', '#f1ede4', '#8e8e3c'],
    'Uma família pobre se infiltra, um a um, na casa de uma família rica como empregados, até que um segredo guardado no porão muda tudo.'),
  f('10', 5, 'Vingadores: Ultimato', 'Avengers: Endgame', 2019, 'Anthony e Joe Russo', 181, ['Ação', 'Aventura'], ['#1a1033', '#f6e7c1', '#b23a48'],
    'Depois de perder metade do universo, os heróis que restaram arriscam uma última tentativa de desfazer o estrago.'),
  f('10', 6, 'Bacurau', 'Bacurau', 2019, 'Kleber Mendonça Filho e Juliano Dornelles', 131, ['Suspense', 'Faroeste'], ['#d98a2b', '#1e130a', '#6b1d14'],
    'Um povoado do sertão some do mapa, literalmente, e os moradores percebem que estão sendo caçados por estrangeiros.'),
  f('10', 7, 'Coringa', 'Joker', 2019, 'Todd Phillips', 122, ['Drama', 'Crime'], ['#2f3b2a', '#f2e2c4', '#c8402c'],
    'Em Gotham, em 1981, um comediante fracassado e ignorado por todos vai perdendo o chão até virar símbolo de uma cidade em revolta.'),
  f('10', 8, 'Que Horas Ela Volta?', 'Que Horas Ela Volta?', 2015, 'Anna Muylaert', 112, ['Drama', 'Comédia'], ['#e7d3b0', '#1f2a36', '#2a7f62'],
    'Uma empregada que mora há anos na casa dos patrões em São Paulo recebe a filha que deixou em Pernambuco, e a garota não aceita as regras da casa.'),
];

export function demoMoviesFor(decadeId, year = null) {
  return DEMO_CATALOG.filter((m) => m.decade === decadeId && (year == null || m.year === Number(year)));
}

const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Busca por título na demonstração, em português ou no original, sem ligar para acentos. */
export function buscarNaDemo(termo) {
  const t = semAcento(String(termo ?? '').trim());
  if (!t) return [];
  return DEMO_CATALOG.filter((m) => semAcento(m.title).includes(t) || semAcento(m.originalTitle).includes(t));
}

export function demoMovie(id) {
  return DEMO_CATALOG.find((m) => m.id === id) ?? null;
}
