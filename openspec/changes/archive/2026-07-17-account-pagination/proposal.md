## Why

`GET /accounts` e a listagem de contas no frontend retornam todas as contas do usuário de uma vez, sem paginação — decisão consciente da entrega original de `account-management`, que ficou como follow-up explícito (ver `design.md` de `card-management`). O cadastro de cartões (`credit-card`) já entrega esse padrão desde o início (`FindCreditCardsByUserIdQuery` paginada, `GET /credit-cards` com `page`/`pageSize` e teto de 50, listagem usando o componente compartilhado `PaginationControls`). Esta mudança traz `account` para o mesmo padrão, descrito em `.docs/prompts/10-paginacao-consulta-contas.md`, eliminando a divergência entre os dois cadastros e preparando `account` para crescer sem degradar a listagem.

## What Changes

- **BREAKING**: `FindAccountsByUserIdQuery.execute(userId)` passa a `execute(userId, pagination: PaginatedInputDTO)` e retorna `Result<PaginatedResultDTO<AccountDTO>>` em vez de `Result<AccountDTO[]>` — mesmo contrato genérico de `@poupig/shared` já usado por `FindCreditCardsByUserIdQuery` (`modules/credit-card/src/credit-card/provider/find-credit-cards-by-user-id.query.ts`).
- **BREAKING**: `GET /accounts` passa a aceitar `page`/`pageSize` via query string (defaults `1`/`20`), rejeitando com `400 Bad Request` qualquer `pageSize` acima de 50, e responde `PaginatedResultDTO<AccountDTO>` (`{ data, meta }`) em vez do array simples anterior — mesmo comportamento de `GET /credit-cards`.
- **Backend**: `AccountPrisma._findAccountsByUserId` passa a usar `skip`/`take` (calculados a partir de `page`/`pageSize`) e `count` no Prisma para montar `meta.total`/`meta.totalPages`, no mesmo padrão de `CreditCardPrisma._findCreditCardsByUserId`.
- **Frontend**: a listagem de contas (`accounts.page.tsx` + `account-list.component.tsx`) passa a usar o componente compartilhado `PaginationControls` (já em uso por `credit-card-list.component.tsx`), e `use-account-list.hook.ts` passa a manter o estado de página atual (`page`/`totalPages`/`totalItems`/`goToPage`), refazendo a busca a cada mudança de página ou após criar/editar/excluir — mesmo padrão de `use-credit-card-list.hook.ts`, incluindo o ajuste de página ao excluir o último item de uma página que não é a primeira.
- Testes de domínio (paginação/contagem/`totalPages`) e testes de integração REST Client (`account.http`) cobrindo `pageSize` dentro do limite, acima de 50 (400) e página além da última (lista vazia com metadados corretos) — mesma cobertura já existente para `credit-card`.

## Capabilities

### New Capabilities

<!-- Nenhuma capability nova: esta mudança altera o comportamento de uma capability já existente. -->

### Modified Capabilities

- `account-management`: os requisitos "List accounts of the authenticated user" e "Protected account endpoints" mudam de uma listagem simples (array completo) para uma listagem paginada (`page`/`pageSize`, teto de 50, resposta `{ data, meta }`), e o requisito da UI de listagem ganha os requisitos de exibir/navegar pela paginação via `PaginationControls`.

## Impact

- **Domínio**: `modules/account/src/account/provider/find-accounts-by-user-id.query.ts` (assinatura passa a receber `PaginatedInputDTO` e retornar `PaginatedResultDTO<AccountDTO>`).
- **Backend**: `apps/backend/src/modules/account/account.prisma.ts` (query paginada com `skip`/`take`/`count`), `apps/backend/src/modules/account/account.controller.ts` (`GET /accounts` lê `page`/`pageSize`, valida `pageSize` ≤ 50), `apps/backend/src/modules/account/account.http` (novos casos de teste).
- **Frontend**: `apps/frontend/src/modules/account/data/account-api.client.ts` (`listAccounts` aceita `{ page, pageSize }` e retorna `PaginatedResultDTO<AccountDTO>`), `apps/frontend/src/modules/account/data/use-account-list.hook.ts` (estado de página), `apps/frontend/src/modules/account/components/account-list.component.tsx` (recebe `page`/`totalPages`/`totalItems`/`onPageChange` e renderiza `PaginationControls`), `apps/frontend/src/modules/account/pages/accounts.page.tsx` (repassa o novo estado do hook).
- **Consumidores existentes de `FindAccountsByUserIdQuery`/`GET /accounts`**: qualquer código que hoje espera um array simples precisa ser ajustado para o envelope `{ data, meta }` — nenhum outro módulo do backend ou frontend consome essa query/endpoint hoje além dos arquivos listados acima.
- **Banco/seed**: nenhuma mudança de schema; o seed de contas (`prisma/seed/data/accounts.json`) já tem itens suficientes para exercitar mais de uma página com um `pageSize` baixo, no mesmo espírito da verificação manual feita para `credit-card`.
