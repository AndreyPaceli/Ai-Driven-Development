#!/usr/bin/env node
'use strict';

/**
 * Prepara o ambiente de desenvolvimento do monorepo Poupig (NestJS + Next.js
 * + Prisma + Turborepo) do zero: limpa artefatos antigos, cria os arquivos
 * de ambiente, sobe o banco via Docker, instala dependências, builda os
 * pacotes e reseta o banco de dados aplicando as migrations e o seed.
 *
 * Não usa dependências externas — apenas módulos nativos do Node.js — e
 * funciona em Linux, macOS e Windows.
 *
 * Uso:
 *   node scripts/configurar-projeto.js           pede confirmação antes de rodar
 *   node scripts/configurar-projeto.js --yes      roda direto, sem confirmação
 *   node scripts/configurar-projeto.js --help     mostra esta ajuda
 */

const fsp = require('node:fs/promises');
const path = require('node:path');
const readline = require('node:readline/promises');
const { spawn } = require('node:child_process');
const process = require('node:process');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(PROJECT_ROOT, 'apps', 'backend');
const FRONTEND_DIR = path.join(PROJECT_ROOT, 'apps', 'frontend');

const POSTGRES_CONTAINER = 'poupig-db-postgres';
const DB_HEALTH_TIMEOUT_MS = 90_000;
const DB_HEALTH_POLL_INTERVAL_MS = 2_000;

const STEPS = [
  'Limpar o projeto (node_modules, builds, cache e cobertura antigos)',
  'Criar os arquivos .env do backend e do frontend (a partir dos .env.example), se não existirem',
  'Subir o banco de dados PostgreSQL via Docker',
  'Instalar as dependências do Node.js (npm install)',
  'Gerar o Prisma Client e executar o build inicial dos pacotes',
  'Resetar o banco de dados e executar as migrations (o banco é totalmente apagado e recriado)',
  'Executar o build final do projeto',
];

function printHelp() {
  process.stdout.write(`
Uso: node scripts/configurar-projeto.js [opções]

Configura o projeto do zero: limpa artefatos antigos, cria os arquivos .env,
sobe o banco via Docker, instala dependências, builda os pacotes e reseta o
banco de dados (migrations + seed).

Opções:
  -y, --yes    Executa todas as etapas sem pedir confirmação.
  -h, --help   Mostra esta ajuda.

Por padrão o script SEMPRE pede confirmação antes de executar qualquer etapa
(resposta padrão: não executar). Esta operação é DESTRUTIVA: apaga
node_modules/builds locais e reseta totalmente o banco de dados atual.
`);
}

function parseArgs(argv) {
  const flags = { yes: false, help: false };

  for (const arg of argv) {
    switch (arg) {
      case '-y':
      case '--yes':
        flags.yes = true;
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

async function confirm(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(question);
    return ['s', 'sim', 'y', 'yes'].includes(answer.trim().toLowerCase());
  } finally {
    rl.close();
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Executa um comando mostrando a saída em tempo real (stdio herdado). */
function runStep(command, args, options = {}) {
  const label = `${command} ${args.join(' ')}`;
  const location = options.cwd ? ` (em ${path.relative(PROJECT_ROOT, options.cwd) || '.'})` : '';
  process.stdout.write(`\n$ ${label}${location}\n`);

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: true, ...options });
    child.on('error', (error) => reject(new Error(`Falha ao executar "${label}": ${error.message}`)));
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Comando "${label}" terminou com código ${code}.`));
      }
    });
  });
}

/** Executa um comando silenciosamente e retorna a saída (usado no health check do Docker). */
function readOutput(command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'ignore'], shell: true, ...options });
    let stdout = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.on('error', () => resolve(''));
    child.on('close', () => resolve(stdout.trim()));
  });
}

async function pathExists(target) {
  try {
    await fsp.access(target);
    return true;
  } catch {
    return false;
  }
}

async function ensureEnvFile(dir, label) {
  const envPath = path.join(dir, '.env');
  const examplePath = path.join(dir, '.env.example');

  if (await pathExists(envPath)) {
    process.stdout.write(`  - ${label}: .env já existe, mantendo o arquivo atual.\n`);
    return;
  }

  if (!(await pathExists(examplePath))) {
    process.stdout.write(`  - ${label}: .env.example não encontrado, etapa ignorada.\n`);
    return;
  }

  await fsp.copyFile(examplePath, envPath);
  process.stdout.write(`  - ${label}: .env criado a partir de .env.example.\n`);
}

async function waitForPostgresHealthy() {
  const startedAt = Date.now();
  process.stdout.write('  Aguardando o Postgres ficar saudável');

  while (Date.now() - startedAt < DB_HEALTH_TIMEOUT_MS) {
    const status = await readOutput('docker', [
      'inspect',
      '--format',
      '{{.State.Health.Status}}',
      POSTGRES_CONTAINER,
    ]);

    if (status === 'healthy') {
      process.stdout.write('\n  Postgres está saudável.\n');
      return;
    }

    process.stdout.write('.');
    await delay(DB_HEALTH_POLL_INTERVAL_MS);
  }

  throw new Error('Tempo limite esgotado aguardando o Postgres ficar saudável (docker compose up -d postgres).');
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));

  if (flags.help) {
    printHelp();
    return;
  }

  process.stdout.write('Configuração do projeto Poupig\n\n');
  process.stdout.write('As seguintes etapas serão executadas, em ordem:\n');
  STEPS.forEach((step, index) => process.stdout.write(`  ${index + 1}. ${step}\n`));
  process.stdout.write(
    '\nATENÇÃO: esta operação é DESTRUTIVA — remove node_modules/builds locais e apaga\ntotalmente o banco de dados atual antes de recriá-lo.\n\n',
  );

  if (!flags.yes) {
    const confirmed = await confirm('Confirma a execução de todas as etapas acima? (s/N): ');
    if (!confirmed) {
      process.stdout.write('Operação cancelada. Nenhuma etapa foi executada.\n');
      return;
    }
  } else {
    process.stdout.write('Flag --yes detectada. Executando automaticamente...\n');
  }

  process.stdout.write(`\n[1/${STEPS.length}] ${STEPS[0]}\n`);
  await runStep('node', [path.join('scripts', 'limpar-projeto.js'), '--yes'], { cwd: PROJECT_ROOT });

  process.stdout.write(`\n[2/${STEPS.length}] ${STEPS[1]}\n`);
  await ensureEnvFile(BACKEND_DIR, 'backend');
  await ensureEnvFile(FRONTEND_DIR, 'frontend');

  process.stdout.write(`\n[3/${STEPS.length}] ${STEPS[2]}\n`);
  await runStep('docker', ['compose', 'up', '-d', 'postgres'], { cwd: BACKEND_DIR });
  await waitForPostgresHealthy();

  process.stdout.write(`\n[4/${STEPS.length}] ${STEPS[3]}\n`);
  await runStep('npm', ['install'], { cwd: PROJECT_ROOT });

  process.stdout.write(`\n[5/${STEPS.length}] ${STEPS[4]}\n`);
  await runStep('npx', ['prisma', 'generate'], { cwd: BACKEND_DIR });
  await runStep('npm', ['run', 'build'], { cwd: PROJECT_ROOT });

  process.stdout.write(`\n[6/${STEPS.length}] ${STEPS[5]}\n`);
  await runStep('npx', ['prisma', 'migrate', 'reset', '--force'], { cwd: BACKEND_DIR });

  process.stdout.write(`\n[7/${STEPS.length}] ${STEPS[6]}\n`);
  await runStep('npm', ['run', 'build'], { cwd: PROJECT_ROOT });

  process.stdout.write('\nConfiguração concluída com sucesso!\n');
}

main().catch((error) => {
  console.error('Erro ao configurar o projeto:', error.message);
  process.exitCode = 1;
});
