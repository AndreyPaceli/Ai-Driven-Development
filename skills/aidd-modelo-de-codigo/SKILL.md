---
name: aidd-modelo-de-codigo
description: Use ao criar ou revisar código em monorepo TypeScript modular com NestJS, Prisma e Next (modules/, apps/backend, apps/frontend, packages/shared com Result), como o Poupig - entidade, objeto de valor, use case, repositório, query, controller, seed, cliente de API, hook, formulário, lista ou página; ou quando perguntarem onde fica uma peça, em que ordem criar ou que padrão seguir.
---

# Modelo de código

Copie a estrutura da feature de referência do projeto (no Poupig, `account`), **não os defeitos dela**. O código atual da referência vence qualquer trecho daqui sobre nomes e pastas; as regras de "Não herdar" vencem a referência.

## Ordem das peças

| # | Peça | Onde | Skill do projeto, se existir |
|---|---|---|---|
| 1 | VO, entidade, `<x>.errors.ts` | `modules/<m>/src/<x>/model` | `module-value-object`, `module-entity` |
| 2 | DTO | `.../dto` | `module-dto` |
| 3 | contrato do repositório e das queries | `.../provider` | `module-repository`, `module-query-cqrs` |
| 4 | `Save<X>UseCase`, `Remove<X>UseCase` e testes | `.../use-case`, `modules/<m>/test` | `module-use-case` |
| 5 | model Prisma, migração, seed | `apps/backend/prisma` | `backend-prisma-data` |
| 6 | adapter `<x>.prisma.ts`, controller, módulo Nest, `<x>.http` | `apps/backend/src/modules/<x>` | `backend-controller` |
| 7 | códigos de erro traduzidos | `messages.pt.ts` e `messages.en.ts` | |
| 8 | cliente de API, schema, hooks | `apps/frontend/src/modules/<x>/data` | `frontend-form-schema` |
| 9 | formulário, lista, página, rota, menu | `.../components`, `.../pages`, `app/(private)` | |

Módulo novo pede também: `package.json`, `tsconfig.json` e `jest.config.ts` do pacote; dependência no `package.json` do backend; registro em `app.module.ts`; relação inversa no model `User`; `npm install` e build do pacote antes de subir o backend.

Cada linha só depende das anteriores. Peças 1 a 6: leia `references/backend.md`. Peças 7 a 9: `references/frontend.md`.

Skill do projeto e referência discordam: vale a referência; anote a divergência para corrigir a skill depois.

## Onde pôr a regra

Um valor só → VO. Vários campos do mesmo objeto → entidade. Vários objetos → serviço de domínio. Sequência, transação, permissão → use case. Escolher status HTTP → controller. Traduzir → frontend.

Escrita passa por entidade e use case. Leitura vai de controller direto para a query e devolve DTO.

## Não herdar da referência

Confira no código novo cada linha da parte que você está fazendo (backend, tela ou as duas), mesmo que a feature de referência faça diferente:

| Situação | Resultado exigido |
|---|---|
| Banco cai durante `findById` | a falha propaga; só `NOT_FOUND` leva à criação |
| Erro que não está no catálogo da feature | log no servidor e **500 com código genérico**; o texto do Prisma nunca chega ao cliente, nem em 400 |
| Dois pedidos simultâneos com o mesmo nome | violação de unique (`P2002`) vira `<X>_DUPLICATE_NAME` no adapter → 409 |
| Excluir algo em uso | violação de FK (`P2003`) vira `<X>_IN_USE` → 409 |
| Edição | `updatedAt` muda no banco: não envie o valor antigo da entidade |
| `userId` vazio | falha: use verificação de obrigatório; `Id.tryCreate('')` gera um id novo |
| `name` ausente no POST/PUT | erro de validação, nunca 409: valide antes de procurar duplicado |
| Dono do registro | vem do token e é conferido no use case; nada de `...body` |
| Filho com `id` de outro pai | recusado |
| Usuário troca de página depressa | só a última resposta aparece |
| Lista falhou ao carregar | mostra erro com "Tentar de novo", não "nenhum registro" |

## Pronto quando

- Build, tipos e testes passam, incluindo o teste do repositório que falha.
- O `.http` foi executado: sucesso, cada erro, sem token.
- No navegador: criar, editar, limpar campo opcional, excluir duas vezes seguidas, recarregar.
- `aidd-revisar-fronteiras` sem violação.

Não deu para rodar algo? Diga qual item ficou sem prova.
