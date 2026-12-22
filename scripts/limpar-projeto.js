#!/usr/bin/env node
'use strict';

/**
 * Remove os arquivos/pastas temporários gerados pelo monorepo (NestJS + Next.js):
 * node_modules, saídas de build (dist/build/.next/out), cache do Turborepo e
 * cobertura de testes — em todo pacote descoberto via `workspaces` do
 * package.json raiz (apps/*, packages/*, modules/*, ...), além da raiz.
 *
 * Não usa dependências externas — apenas módulos nativos do Node.js — e
 * funciona em Linux, macOS e Windows (fs.rm cuida das diferenças de SO).
 *
 * Uso:
 *   node scripts/limpar-projeto.js            pede confirmação antes de apagar
 *   node scripts/limpar-projeto.js --yes       apaga direto, sem confirmação
 *   node scripts/limpar-projeto.js --dry-run   só lista o que seria apagado
 *   node scripts/limpar-projeto.js --help      mostra esta ajuda
 */

const fsp = require('node:fs/promises');
const path = require('node:path');
const readline = require('node:readline/promises');
const process = require('node:process');

const PROJECT_ROOT = path.resolve(__dirname, '..');

// Padrões de workspace lidos do package.json raiz (com fallback para os
// padrões conhecidos do projeto, caso o arquivo não possa ser lido).
const DEFAULT_WORKSPACE_PATTERNS = ['apps/*', 'packages/*', 'modules/*', 'packages/config/*'];

// Nomes de pastas consideradas temporárias/geradas quando encontradas na
// raiz de um pacote (não em subpastas de código-fonte).
const TARGET_DIR_NAMES = new Set(['node_modules', 'dist', 'build', '.next', 'out', 'coverage', '.turbo']);

// Arquivos gerados automaticamente (build incremental do TS, tipos do Next).
const TARGET_FILE_PATTERNS = [/\.tsbuildinfo$/, /^next-env\.d\.ts$/];

function printHelp() {
  process.stdout.write(`
Uso: node scripts/limpar-projeto.js [opções]

Remove arquivos e pastas temporários do projeto: dependências instaladas
(node_modules), saídas de build (dist, build, .next, out), cache do
Turborepo (.turbo) e cobertura de testes (coverage), em todos os pacotes
do monorepo.

Opções:
  -y, --yes       Executa a limpeza sem pedir confirmação.
      --dry-run   Apenas lista o que seria removido, sem apagar nada.
  -h, --help      Mostra esta ajuda.

Por padrão o script SEMPRE pede confirmação antes de apagar qualquer coisa
(resposta padrão: não apagar).
`);
}

function parseArgs(argv) {
  const flags = { yes: false, dryRun: false, help: false };

  for (const arg of argv) {
    switch (arg) {
      case '-y':
      case '--yes':
        flags.yes = true;
        break;
      case '--dry-run':
        flags.dryRun = true;
        break;
      case '-h':
      case '--help':
        flags.help = true;
        break;
      default:
        throw new Error(`Opção desconhecida: "${arg}". Use --help para ver as opções disponíveis.`);
    }
  }

  return flags;
}

async function pathExists(target) {
  try {
    await fsp.access(target);
    return true;
  } catch {
    return false;
  }
}

async function readWorkspacePatterns(root) {
  try {
    const raw = await fsp.readFile(path.join(root, 'package.json'), 'utf8');
    const pkg = JSON.parse(raw);
    if (Array.isArray(pkg.workspaces) && pkg.workspaces.length > 0) {
      return pkg.workspaces;
    }
  } catch {
    // Ignora e usa o fallback abaixo (package.json ausente/inválido).
  }
  return DEFAULT_WORKSPACE_PATTERNS;
}

/**
 * Resolve os diretórios reais de cada padrão de workspace. Suporta apenas o
 * estilo usado pelo npm workspaces (`<pasta>/*`), suficiente para este
 * projeto — sem depender de nenhuma lib de glob.
 */
async function resolveWorkspaceDirs(root, patterns) {
  const dirs = new Set();

  for (const pattern of patterns) {
    const isWildcard = pattern.endsWith('/*');
    const base = path.join(root, isWildcard ? pattern.slice(0, -2) : pattern);

    if (!isWildcard) {
      if (await pathExists(base)) dirs.add(base);
      continue;
    }

    let entries;
    try {
      entries = await fsp.readdir(base, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) dirs.add(path.join(base, entry.name));
    }
  }

  return dirs;
}

/**
 * Varre a raiz do projeto e a raiz de cada pacote de workspace (sem entrar em
 * subpastas de código-fonte) procurando pelas pastas/arquivos temporários
 * conhecidos.
 */
async function findCleanupTargets(root) {
  const patterns = await readWorkspacePatterns(root);
  const workspaceDirs = await resolveWorkspaceDirs(root, patterns);
  const scanDirs = [root, ...workspaceDirs];

  const targets = [];

  for (const dir of scanDirs) {
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory() && TARGET_DIR_NAMES.has(entry.name)) {
        targets.push(fullPath);
        continue;
      }

      if (entry.isFile() && TARGET_FILE_PATTERNS.some((pattern) => pattern.test(entry.name))) {
        targets.push(fullPath);
      }
    }
  }

  return targets.sort();
}

async function confirm(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(question);
    return ['s', 'sim', 'y', 'yes'].includes(answer.trim().toLowerCase());
  } finally {
    rl.close();
  }
}

async function removeTargets(root, targets) {
  for (const target of targets) {
    // maxRetries/retryDelay lidam com locks passageiros comuns no Windows
    // (OneDrive, antivírus, indexação) que causam EPERM/EBUSY/ENOTEMPTY ao
    // apagar node_modules logo após ele ser tocado.
    await fsp.rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    process.stdout.write(`  removido: ${path.relative(root, target)}\n`);
  }
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));

  if (flags.help) {
    printHelp();
    return;
  }

  process.stdout.write(`Procurando arquivos temporários em: ${PROJECT_ROOT}\n\n`);

  const targets = await findCleanupTargets(PROJECT_ROOT);

  if (targets.length === 0) {
    process.stdout.write('Nada para limpar — o projeto já está limpo.\n');
    return;
  }

  process.stdout.write(`Encontrados ${targets.length} item(ns) para remover:\n`);
  for (const target of targets) {
    process.stdout.write(`  - ${path.relative(PROJECT_ROOT, target)}\n`);
  }
  process.stdout.write('\n');

  if (flags.dryRun) {
    process.stdout.write('Modo --dry-run: nada foi removido.\n');
    return;
  }

  if (!flags.yes) {
    const confirmed = await confirm('Essa ação é IRREVERSÍVEL e vai apagar os itens acima. Confirmar? (s/N): ');
    if (!confirmed) {
      process.stdout.write('Operação cancelada. Nada foi removido.\n');
      return;
    }
  }

  process.stdout.write('Removendo...\n');
  await removeTargets(PROJECT_ROOT, targets);
  process.stdout.write(`\nConcluído. ${targets.length} item(ns) removido(s).\n`);
}

main().catch((error) => {
  console.error('Erro ao limpar o projeto:', error.message);
  process.exitCode = 1;
});
