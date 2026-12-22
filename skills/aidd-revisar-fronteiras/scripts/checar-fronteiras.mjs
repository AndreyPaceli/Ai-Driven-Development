#!/usr/bin/env node
// Uso: node checar-fronteiras.mjs [raiz-do-monorepo]
// Confere se modules/* e packages/shared só dependem "para dentro".
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const raiz = resolve(process.argv[2] ?? '.');
const FRAMEWORK = /^(@nestjs\/|@prisma\/|prisma$|next($|\/)|react($|\/|-)|express($|\/)|@radix-ui\/)/;
const IGNORAR = new Set(['node_modules', 'dist', 'coverage', '.next', '.turbo']);
const IMPORT = /(?:\bfrom\s+|\bimport\s+|\bimport\s*\(\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;

function* arquivos(dir) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) yield* arquivos(p);
    else if (/\.(ts|tsx|mts|js|mjs)$/.test(nome)) yield p;
  }
}

const dirModulos = join(raiz, 'modules');
const dirShared = join(raiz, 'packages', 'shared');
if (!existsSync(dirModulos)) {
  console.error(`Pasta modules/ não encontrada em ${raiz}`);
  process.exit(2);
}

const pacotes = readdirSync(dirModulos)
  .map((d) => join(dirModulos, d))
  .filter((d) => existsSync(join(d, 'package.json')))
  .map((dir) => ({ dir, nome: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name }));
const alvos = [...pacotes];
if (existsSync(dirShared)) alvos.push({ dir: dirShared, nome: 'shared' });

const achados = [];
let total = 0;
for (const alvo of alvos) {
  for (const arq of arquivos(alvo.dir)) {
    total++;
    readFileSync(arq, 'utf8').split(/\r?\n/).forEach((linha, i) => {
      for (const [, alvoImport] of linha.matchAll(IMPORT)) {
        let motivo = null;
        if (alvoImport.startsWith('.')) {
          const destino = resolve(arq, '..', alvoImport);
          if (!destino.startsWith(alvo.dir + sep) && destino !== alvo.dir) motivo = 'import relativo sai do pacote';
        } else if (FRAMEWORK.test(alvoImport)) motivo = 'domínio importa framework';
        else {
          const outro = pacotes.find((p) => p !== alvo && (alvoImport === p.nome || alvoImport.startsWith(p.nome + '/')));
          if (outro) motivo = `depende do módulo ${outro.nome}`;
        }
        if (motivo) achados.push(`${relative(raiz, arq)}:${i + 1}  ${motivo}  ('${alvoImport}')`);
      }
    });
  }
}

console.log(`${alvos.length} pacotes, ${total} arquivos verificados.`);
if (achados.length) {
  console.log(achados.join('\n'));
  process.exit(1);
}
console.log('Nenhuma violação de fronteira.');
