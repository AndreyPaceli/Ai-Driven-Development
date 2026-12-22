## Context

`account-management` entregou `FindAccountsByUserIdQuery` retornando um array simples (`Promise<Result<AccountDTO[]>>`), decisão registrada à época como aceitável enquanto a base de contas por usuário fosse pequena. Em seguida, `card-management` implementou o mesmo tipo de listagem (`FindCreditCardsByUserIdQuery`) já paginada desde o início, reaproveitando os contratos genéricos `PaginatedInputDTO`/`PaginatedResultDTO` de `@poupig/shared` (`packages/shared/src/query/pagination.dto.ts`) e o componente de UI `PaginationControls` (`apps/frontend/src/shared/components/ui/pagination-controls.tsx`), até então sem nenhum consumidor. O `design.md` de `card-management` já registrou explicitamente essa divergência como um risco aceito, com "paginar `account` também" citado como follow-up fora daquele escopo. Esta mudança é esse follow-up: leva `account` para o mesmo padrão já validado (implementação + testes + verificação manual) em `credit-card`.

Por ser uma mudança que reaproveita um padrão já implementado e testado ponta a ponta (não uma decisão nova), o design aqui é deliberadamente curto — a maior parte das decisões já foi tomada e documentada no `design.md` de `card-management`; este documento aponta para lá e registra apenas o que é específico de aplicá-las em `account`.

## Goals / Non-Goals

**Goals:**

- Paginar `FindAccountsByUserIdQuery`, `GET /accounts` e a listagem no frontend, replicando exatamente a implementação já existente em `credit-card` (mesmos nomes de conceito: `page`/`pageSize`, defaults `1`/`20`, teto `50` validado no controller, resposta `{ data, meta }`).
- Manter `account.controller` e `AccountPrisma` no mesmo estilo dos demais métodos (sem introduzir `class-validator`, DI do Nest para repositório/query, use case instanciado manualmente).
- Cobrir a paginação com o mesmo nível de teste já aplicado a `credit-card` (domínio, REST Client, verificação manual na UI).

**Non-Goals:**

- Qualquer outro requisito de `account-management` (criação, atualização, exclusão, toggle de `isActive`, unicidade de nome) — nenhum desses fluxos muda nesta entrega.
- Extrair um helper/decorator genérico de paginação compartilhado entre `account` e `credit-card` (ex.: um `@Paginated()` decorator ou uma função utilitária para o parse/validação de `page`/`pageSize` nos controllers). A duplicação entre os dois controllers já existe hoje (`credit-card.controller.ts`) e não é resolvida por esta mudança — ver Risks.
- Mudar o `pageSize` fixo usado hoje pelo frontend de `credit-card` (`PAGE_SIZE = 5`) ou introduzir um seletor de tamanho de página na UI; `account` usa o mesmo valor fixo no hook, seguindo o padrão existente.

## Decisions

- **Reaproveitar `PaginatedInputDTO`/`PaginatedResultDTO` de `@poupig/shared`, exatamente como `FindCreditCardsByUserIdQuery`.** Nova assinatura: `execute(userId: string, pagination: PaginatedInputDTO): Promise<Result<PaginatedResultDTO<AccountDTO>>>`. Isso é uma mudança **breaking** de contrato (a assinatura anterior recebia só `userId` e retornava um array), mas não há nenhum outro consumidor de `FindAccountsByUserIdQuery` além de `AccountPrisma` (implementação) e `account.controller` (uso) — ambos atualizados nesta mesma mudança, então não há inconsistência intermediária.

- **`GET /accounts` ganha `page`/`pageSize` via query string com o mesmo parsing manual e o mesmo teto de `CreditCardController`.** `page` padrão `1` (mínimo `1`), `pageSize` padrão `20` (mínimo `1`, **máximo `50`** — acima disso, `400 Bad Request` com o código `ACCOUNT_PAGE_SIZE_TOO_LARGE`, espelhando `CREDIT_CARD_PAGE_SIZE_TOO_LARGE`). O parse (`parsePositiveInt`) é duplicado no `AccountController` em vez de extraído para um utilitário compartilhado — ver Non-Goals/Risks.

- **`AccountPrisma._findAccountsByUserId` usa `skip`/`take` (calculados a partir de `page`/`pageSize`) + `count` no Prisma**, mesmo padrão de `CreditCardPrisma._findCreditCardsByUserId`, incluindo `totalPages = total === 0 ? 1 : Math.ceil(total / pageSize)` (página 1 de 1 em vez de "página 1 de 0" quando a lista está vazia).

- **Frontend: `use-account-list.hook.ts` ganha o mesmo formato de estado e API que `use-credit-card-list.hook.ts`** (`page`, `totalPages`, `totalItems`, `goToPage`, `fetchPage` interno, ajuste de página ao excluir o último item de uma página que não é a primeira). `account-list.component.tsx` ganha as mesmas props (`page`/`totalPages`/`totalItems`/`onPageChange`) e passa a renderizar `PaginationControls` no `footer` do `TableCard`, com `totalLabel="contas"`. `PAGE_SIZE` do hook fica em `20` (o padrão do backend), diferente do `5` usado propositalmente em `credit-card` para forçar múltiplas páginas no seed — o seed de contas já tem 5+ itens; se não for suficiente para exercitar a navegação entre páginas na verificação manual, a tarefa de verificação ajusta o `PAGE_SIZE` do hook temporariamente ou aumenta o seed, sem que isso mude o valor final ficar em produção (ver `card-management` para o precedente de usar um valor baixo deliberadamente — aqui a escolha é manter o mesmo default do backend por não haver um motivo específico para divergir).

- **`AccountDTO` e o shape de resposta do frontend (`listAccounts`) mudam de `AccountDTO[]` para `PaginatedResultDTO<AccountDTO>`.** Isso é breaking no cliente HTTP (`account-api.client.ts`), mas como não há nenhum outro consumidor de `listAccounts()` além de `use-account-list.hook.ts` (atualizado nesta mesma mudança), não há inconsistência intermediária no frontend.

## Risks / Trade-offs

- **[Duplicação do parsing/validação de paginação entre `account.controller` e `credit-card.controller`]** → os dois controllers agora têm um `parsePositiveInt` privado quase idêntico e a mesma constante `MAX_PAGE_SIZE = 50`. Aceito conscientemente: extrair um utilitário compartilhado é uma decisão de escopo maior (onde viveria — `@poupig/shared`? um helper de `apps/backend/src/shared`?) que nenhuma das duas entregas pediu explicitamente; fica como possível follow-up se um terceiro módulo paginado repetir o padrão.
- **[Mudança breaking em `FindAccountsByUserIdQuery` e em `GET /accounts`]** → qualquer script, teste `.http` antigo ou integração externa que dependa do formato de array simples quebra. Mitigação: nenhum consumidor externo conhecido (produto ainda não lançado); os testes REST Client (`account.http`) e os testes de domínio são atualizados nesta mesma mudança para o novo formato.
- **[Padrão já validado em `credit-card`, risco de regressão baixo]** → como a implementação é uma réplica direta de um padrão já testado ponta a ponta (domínio + REST Client + UI), o risco principal é um deslize mecânico ao portar (ex.: esquecer de atualizar um dos três testes de integração de paginação). Mitigação: mesma checklist de verificação usada em `card-management` (seção 4 do `tasks.md` daquela mudança), adaptada para `account`.

## Migration Plan

Implementação direta (sem feature flag, sem período de convivência dos dois formatos — o produto não está em produção com usuários reais consumindo o formato anterior):

1. Domínio (`modules/account`): atualizar `FindAccountsByUserIdQuery` e os testes que dependem dela.
2. Backend (`apps/backend`): atualizar `AccountPrisma` (query paginada) e `AccountController` (`GET /accounts` com `page`/`pageSize`/validação), atualizar `account.http`.
3. Frontend (`apps/frontend`): atualizar `account-api.client.ts`, `use-account-list.hook.ts`, `account-list.component.tsx`, `accounts.page.tsx`.
4. Verificação ponta a ponta: build/check-types/testes do monorepo, testes REST Client, verificação manual na UI (login real, navegar entre páginas, criar/editar/excluir refletindo na paginação).

Sem rollback automatizado — em caso de problema, reverter o commit desta mudança restaura o comportamento anterior (array simples), já que nenhuma migration de banco é necessária (nenhuma alteração de schema Prisma).

## Open Questions

Nenhuma. O padrão a seguir já está integralmente definido e implementado em `credit-card` (`card-management`); esta mudança aplica o mesmo padrão a `account`.
