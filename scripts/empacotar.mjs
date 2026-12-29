// Junta os módulos de js/ num único script clássico (js/cine-cartaz.js).
// Motivo: o Chrome bloqueia <script type="module"> quando o index.html é
// aberto direto do disco (file://). Um script comum funciona nos dois casos.
// Uso: npm run empacotar
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ORDEM = ['decades.js', 'generos.js', 'fileira.js', 'routes.js', 'tmdb.js', 'omdb.js', 'demo-catalog.js', 'app.js'];
export const DESTINO = join(RAIZ, 'js', 'cine-cartaz.js');

export function empacotar() {
  const partes = ORDEM.map((nome) => {
    const fonte = readFileSync(join(RAIZ, 'js', nome), 'utf8')
      .replace(/^import .*$/gm, '')
      .replace(/^export /gm, '');
    return `  // ---- ${nome} ----\n` + fonte.trim().split('\n').map((l) => (l ? '  ' + l : l)).join('\n');
  });
  return [
    '// Arquivo gerado por scripts/empacotar.mjs. Não edite aqui:',
    '// mude os módulos em js/ e rode `npm run empacotar`.',
    '(() => {',
    "  'use strict';",
    partes.join('\n\n'),
    '})();',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(DESTINO, empacotar());
  console.log('js/cine-cartaz.js atualizado');
}
