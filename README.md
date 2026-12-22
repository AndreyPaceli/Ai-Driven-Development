# AI Driven Development: estudo e portfólio

Estudo pessoal de **Andrey Paceli** sobre desenvolvimento de software guiado por IA, feito com auxílio do **Claude Code**.

O repositório tem duas partes:

1. **Skills**: 12 guias que ensinam a IA a trabalhar com método, da ideia até a revisão.
2. **Poupig**: um sistema de finanças pessoais construído com esse método.

## Créditos

Baseado na trilha **AI Driven Development**, do professor **Leonardo Leitão** (Cod3r), da [Formação Dev](https://escola.formacao.dev).

- A base do Poupig (estrutura inicial, pacote compartilhado, template visual e as skills em `.claude/skills`) é material do curso.
- Login, contas e cartões foram desenvolvidos sobre essa base, seguindo o projeto proposto nas aulas.
- As skills em `skills/` resumem o método em palavras próprias.

Este não é um repositório oficial do curso.

## Skills

| Skill | Para que serve |
|---|---|
| `aidd-curso` | mapa do método: qual skill usar em cada momento |
| `aidd-estruturar-pedido` | transformar um pedido solto em um pedido claro |
| `aidd-modelar-dominio` | entender o problema e desenhar módulos antes do código |
| `aidd-escrever-spec` | escrever a especificação que a IA vai executar |
| `aidd-executar-spec` | implementar a especificação com verificação a cada etapa |
| `aidd-modelo-de-codigo` | padrão de código de backend e frontend |
| `aidd-clonar-feature` | criar uma feature a partir de outra parecida |
| `aidd-revisar-fronteiras` | conferir se a arquitetura foi respeitada |
| `aidd-criar-skills-do-projeto` | transformar trabalho repetido em skill |
| `aidd-memoria-projeto` | guardar o contexto do projeto para a IA |
| `aidd-loop-engineering` | rodar várias especificações em sequência |
| `aidd-migrar-template-ui` | adotar um template visual em camadas |

Para usar, copie as pastas de `skills/` para `~/.claude/skills/`.

## Poupig

**O que já funciona:** cadastro e login de usuário, contas e cartões de crédito, com listas paginadas.

**Tecnologias:** TypeScript, NestJS, Prisma, PostgreSQL, Next.js e Turborepo.

| Pasta | Conteúdo |
|---|---|
| `modules/` | regras de negócio, sem depender de framework |
| `apps/backend` | API e banco de dados |
| `apps/frontend` | telas |
| `packages/shared` | peças comuns |
| `openspec/` | especificações de cada entrega |
| `.docs/prompts` | pedidos usados com a IA |

### Como rodar

Precisa de Node 18 ou mais novo e Docker.

```sh
npm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
```

Em `apps/backend/.env`, troque `JWT_SECRET` por um valor aleatório com 32 caracteres ou mais (o backend não inicia sem isso). Depois:

```sh
cd apps/backend
npm run db:start
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
cd ../..
npm run dev
```

Testes: `npm run test`

É um projeto de estudo, não um sistema pronto para produção.
