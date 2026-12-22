## Context

`modules/auth/src/app/usecase/create-user.usecase.ts` foi criado durante a entrega de `auth-register-user` já na pasta `app/` (correto, por orquestrar dois agregados — `user` e `password`), mas com o segmento `usecase` sem hífen, divergindo do padrão kebab-case usado em todo o resto do módulo (`*.entity.ts`, `*.repository.ts`, `*.dto.ts`) e dos templates de `.claude/skills/module-aggregate/assets/use-case/*`. É uma mudança puramente estrutural, sem impacto de comportamento — por isso este design é intencionalmente curto.

## Goals / Non-Goals

**Goals:**
- Alinhar o nome da pasta (`use-case`) e do arquivo (`create-user.use-case.ts`) à convenção kebab-case do projeto.
- Manter 100% do comportamento e da API pública do pacote `@poupig/auth` inalterados.

**Non-Goals:**
- Não altera a lógica, assinatura ou testes de comportamento do `CreateUserUseCase` — apenas caminho/nome de arquivo e imports internos.
- Não introduz nem modifica nenhum requisito de spec.

## Decisions

- **Renomear em vez de recriar.** Usar `git mv`/rename direto do arquivo e pasta preserva o histórico do arquivo no git, em vez de deletar e recriar o conteúdo.
- **Barrel (`index.ts`) do módulo permanece o ponto de import externo.** `modules/auth/src/index.ts` já reexporta `CreateUserUseCase` via `./app`; como esse caminho não muda, nenhum consumidor externo (`apps/backend/src/modules/auth/auth.controller.ts`, que importa de `@poupig/auth`) precisa de ajuste. *Alternativa descartada:* também expor um caminho de import profundo (`@poupig/auth/app/use-case`) — desnecessário, o projeto não usa subpath exports.
- **Escopo limitado à pasta `app/`.** Não se mexe em `user/` nem `password/` (que não têm use cases próprios, por decisão já tomada em `auth-register-user`).

## Risks / Trade-offs

- **[Import quebrado se algum arquivo referenciar o caminho antigo diretamente]** → mitigado varrendo o repo por `usecase` (sem hífen) antes de finalizar e rodando `check-types`/testes do pacote `@poupig/auth` depois do rename.
- **[Rename no Windows/git-bash pode duplicar o arquivo em vez de mover]** → mitigado criando o novo arquivo com o conteúdo exato do antigo e removendo o antigo explicitamente, verificando com `git status` que é um rename limpo (não duas entradas separadas).

## Migration Plan

Rename local, sem necessidade de deploy ou rollback de dados (não toca banco, API pública nem contrato de spec). Basta rodar `npm test` (Jest de `modules/auth`) e `npm run check-types` após o rename para confirmar que nada quebrou.
