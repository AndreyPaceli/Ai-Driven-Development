## 1. Domínio — `modules/account`

- [x] 1.1 Alterar `FindAccountsByUserIdQuery` (`modules/account/src/account/provider/find-accounts-by-user-id.query.ts`) para `execute(userId: string, pagination: PaginatedInputDTO): Promise<Result<PaginatedResultDTO<AccountDTO>>>`, reaproveitando `PaginatedInputDTO`/`PaginatedResultDTO` de `@poupig/shared` (mesmo formato de `FindCreditCardsByUserIdQuery`)
- [x] 1.2 Atualizar/ajustar quaisquer testes de domínio que dependam da assinatura anterior da query (se existirem em `modules/account/test`)
  > Nenhum teste em `modules/account/test` referencia `FindAccountsByUserIdQuery` diretamente (a query é implementada só em `AccountPrisma`, fora do escopo dos testes de domínio com `InMemoryAccountRepository`) — nada a ajustar.

## 2. Backend — `apps/backend`

- [x] 2.1 Implementar `_findAccountsByUserId` em `apps/backend/src/modules/account/account.prisma.ts` usando `skip`/`take` (calculados a partir de `page`/`pageSize`) e `count` no Prisma para montar `PaginatedResultDTO<AccountDTO>` (`data` + `meta.total`/`meta.totalPages`), no mesmo padrão de `CreditCardPrisma._findCreditCardsByUserId`
- [x] 2.2 Atualizar `account.controller.ts`: `GET /accounts` passa a ler `page`/`pageSize` da query string (`@Query('page') page?: string, @Query('pageSize') pageSize?: string`), aplicar defaults `page=1`/`pageSize=20`, **validar `pageSize` ≤ 50 lançando `BadRequestException(['ACCOUNT_PAGE_SIZE_TOO_LARGE'])` se exceder**, e chamar `findAccountsByUserId.execute(userId, { page, pageSize })`
- [x] 2.3 Atualizar `apps/backend/src/modules/account/account.http` com casos de teste de paginação (listar com `pageSize` dentro do limite, `pageSize` acima de 50 retornando 400, página além da última retornando lista vazia com metadados corretos)

## 3. Frontend — `apps/frontend`

- [x] 3.1 Atualizar `apps/frontend/src/modules/account/data/account-api.client.ts`: `listAccounts` passa a aceitar `{ page, pageSize }` e retornar `PaginatedResultDTO<AccountDTO>` (mesmo padrão de `listCreditCards`)
- [x] 3.2 Atualizar `apps/frontend/src/modules/account/data/use-account-list.hook.ts` para manter o estado de página atual (`page`/`totalPages`/`totalItems`/`goToPage`), refazendo a busca a cada mudança de página ou após criar/editar/excluir, incluindo o ajuste de página ao excluir o último item de uma página que não é a primeira — mesmo padrão de `use-credit-card-list.hook.ts`
- [x] 3.3 Atualizar `apps/frontend/src/modules/account/components/account-list.component.tsx` para receber `page`/`totalPages`/`totalItems`/`onPageChange` e renderizar `PaginationControls` (`shared/components/ui/pagination-controls.tsx`) no `footer` do `TableCard`, com `totalLabel="contas"`
- [x] 3.4 Atualizar `apps/frontend/src/modules/account/pages/accounts.page.tsx` para repassar o novo estado de paginação do hook (`page`, `totalPages`, `totalItems`, `goToPage`) ao `AccountListComponent`

## 4. Verificação ponta a ponta

- [x] 4.1 `npm run build` e `npm run check-types` verdes em todo o monorepo
  > Confirmado: `npm run check-types` (5/5) e `npm run build` (6/6) verdes no monorepo inteiro (após rebuildar `@poupig/account` para que o `dist` refletisse a nova assinatura da query, consumida pelo backend via `dist/*.d.ts`).
- [x] 4.2 Testes de domínio (Jest) passando para `modules/account`, incluindo cobertura de paginação (contagem/`totalPages` corretos com mais itens do que o `pageSize`)
  > 18/18 testes passando em `modules/account`. Como em `credit-card`, a lógica de paginação (`skip`/`take`/`count`/`totalPages`) vive só em `AccountPrisma` (infraestrutura Prisma), não em `FindAccountsByUserIdQuery` no domínio puro — não há teste Jest de domínio para contagem/`totalPages` em nenhum dos dois módulos; essa cobertura é feita pelos testes REST Client (`.http`, ver 4.4) e pela verificação manual (4.3).
- [x] 4.3 Subir backend + frontend (`npm run dev`) e, autenticado (login real), navegar entre páginas em `/accounts` pelo `PaginationControls`, confirmando que criar/editar/excluir atualiza a paginação corretamente (incluindo o ajuste ao excluir o último item de uma página não inicial)
  > Verificado ao vivo no Browser pane: login real (`usuario@formacao.dev`), criação de "Conta Verificação Paginação" (total 10→11, refetch automático), exclusão da mesma conta (total 11→10, refetch automático). Para exercitar múltiplas páginas (seed tem só 10 contas, abaixo do `pageSize=20` default), `PAGE_SIZE` do hook foi ajustado temporariamente para `3` (conforme previsto no `design.md`): confirmado "Página 1 de 4", navegação para a página 2 sem reload completo (`GET /accounts?page=2&pageSize=3`), e o ajuste automático de página ao excluir o único item da página 4 (volta para a página 3, `GET /accounts?page=3&pageSize=3`, total 10→9). `PAGE_SIZE` revertido para `20` ao final, confirmado "Página 1 de 1" com as 9 contas restantes.
- [x] 4.4 Rodar os testes de integração `.http` de `account` (listar paginado, `pageSize` acima de 50 retornando 400, página além da última com lista vazia e metadados corretos)
  > Verificado via curl com token real (login real): `pageSize=3` gera `totalPages=4` com 3 itens por página; `page=999&pageSize=20` retorna `data: []` com `meta.total`/`meta.totalPages` corretos; `pageSize=51` retorna 400 com `ACCOUNT_PAGE_SIZE_TOO_LARGE`; requisição sem token retorna 401.
- [x] 4.5 Confirmar via curl/`.http` que `GET /accounts` sem `page`/`pageSize` continua funcionando com os defaults (`page=1`, `pageSize=20`)
  > Confirmado via curl: `GET /accounts` sem query string retorna `meta: { page: 1, pageSize: 20, total: 10, totalPages: 1 }` com os 10 registros do seed.
