## Why

O Poupig já entrega cadastro de usuário/login e cadastro de contas financeiras (`account-management`). Cartões de crédito são outra entidade fundamental de organização financeira — sem eles não há como registrar fatura, limite ou vincular futuros lançamentos a um cartão específico. Esta mudança entrega o cadastro completo de cartões (criar, listar, editar, excluir), descrito em `.docs/prompts/08-cadastro-cartao.md`, seguindo exatamente o mesmo padrão arquitetural já validado em `account-management` (mesmo agregado único, mesmo CRUD, mesmo grupo de menu "Cadastros").

## What Changes

- **Scaffold**: o módulo já foi criado via skill `config-new-module` com o nome `credit-card` (pacote `@poupig/credit-card` em `modules/credit-card`, stub backend em `apps/backend/src/modules/credit-card` com `CreditCardController`/`CreditCardModule`/`CreditCardPrisma`, stub frontend em `apps/frontend/src/modules/credit-card`, rota inicial `/credit-card` e item de menu), do mesmo jeito que `account` foi criado antes de ganhar sua entrega de negócio.
- **Domínio (`modules/credit-card`)**: cria o agregado `credit-card` (sem casos de uso próprios inicialmente) com entidade `CreditCard` validada por Value Objects reutilizados de `@poupig/shared` (`Id`, `Text`, `Description`, `HexColor`, `DayOfMonth`, `PositiveInteger`) e o enum `CreditCardBrand` (`VISA`, `MASTERCARD`, `ELO`, `AMEX`, `HIPERCARD`, `DINERS`, `OTHER`). Define `CreditCardRepository` (create/update/findById/delete + checagem de nome duplicado) e a query **paginada** `FindCreditCardsByUserIdQuery` (CQRS de leitura, reaproveitando `PaginatedInputDTO`/`PaginatedResultDTO` de `@poupig/shared`) e dois use cases: `SaveCreditCardUseCase` (cria ou atualiza, decidido pela existência do cartão buscado por id) e `RemoveCreditCardUseCase` (exclusão permanente — ver Decisions no `design.md` sobre por que não é soft delete).
- **Backend (`apps/backend`)**: mapeia `CreditCard` no Prisma (relação com `User`, enum `CreditCardBrand`), roda a migration, implementa `CreditCardPrisma` (repositório + query paginada, injetado via DI do Nest — mesmo padrão de `account.controller`). Atualiza `credit-card.controller` (substituindo o stub) com os 4 endpoints protegidos por JWT (`POST/GET/PUT/DELETE /credit-cards`), extraindo `userId` sempre do token JWT. `GET /credit-cards` aceita `page`/`pageSize` via query string e **rejeita (400) qualquer `pageSize` maior que 50**. Adiciona seed de 5+ cartões de exemplo para `usuario@formacao.dev` e testes de integração REST Client.
- **Frontend (`apps/frontend`)**: cria a listagem (`credit-cards.page.tsx`, rota `/credit-cards`) com `credit-card-list.component` e `credit-card-form.component` (criar/editar, sem modal, usando `form-section-layout`, com `ColorInput`/`IconCombobox`/`IconColorBadge` reaproveitados de `account`). A listagem é **paginada** na UI, usando o componente compartilhado `PaginationControls` (já existente, ainda sem nenhum consumidor). Separa API/estado/schema em `modules/credit-card/data`. Adiciona o item "Cartões" ao grupo de menu "Cadastros" já existente (ao lado de "Contas").

## Capabilities

### New Capabilities

- `card-management`: um usuário autenticado pode criar, listar, atualizar e excluir permanentemente seus cartões de crédito (`credit-card`), cada um com nome, bandeira, descrição, últimos 4 dígitos, dias de fechamento/vencimento da fatura, limite, cor e ícone, além de poder ativar/desativar sem excluir. Cobre o domínio (agregado/entidade/VOs/use cases/repositório/query), os 4 endpoints protegidos por JWT, a persistência Prisma, o seed inicial e a UI de listagem/formulário no frontend.

### Modified Capabilities

<!-- Nenhuma spec existente tem requisitos alterados. O item de menu "Cartões" é adicionado ao grupo "Cadastros" já criado por account-management — detalhe de implementação de UI, não uma capability especificada em openspec/specs/. -->

## Impact

- **Domínio**: novo conteúdo em `modules/credit-card/src/credit-card/` (`model/credit-card.entity.ts`, `model/credit-card.errors.ts`, `provider/credit-card.repository.ts`, `provider/find-credit-cards-by-user-id.query.ts`, `dto/credit-card.dto.ts`, `use-case/save-credit-card.use-case.ts`, `use-case/remove-credit-card.use-case.ts`).
- **Backend**: `apps/backend/prisma/models/credit-card.model.prisma` (model `CreditCard` + enum `CreditCardBrand` + relação com `User`), nova migration, `apps/backend/src/modules/credit-card/credit-card.prisma.ts` (substitui o stub gerado pelo scaffold), `credit-card.controller.ts` atualizado com os 4 endpoints, `prisma/seed/data/credit-cards.json` + wiring do seed, testes `.http` (REST Client).
- **Frontend**: `apps/frontend/src/modules/credit-card/pages/credit-cards.page.tsx`, `components/credit-card-list.component.tsx`, `components/credit-card-form.component.tsx` (substituem o dashboard vazio gerado pelo scaffold), `data/credit-card-api.client.ts`, `data/credit-card.schema.ts` + hooks, rota `apps/frontend/src/app/(private)/credit-cards/page.tsx` (substitui a rota stub `/credit-card`), item "Cartões" adicionado a `NAVIGATION_SECTIONS` em `app/(private)/layout.tsx`.
- **Banco**: nova tabela `CreditCard` (via migration) com enum `CreditCardBrand`; base populada com cartões de exemplo pelo seed.
- **Autorização**: todos os 4 endpoints exigem JWT; toda operação verifica que o cartão pertence ao usuário autenticado.
- **Paginação**: `FindCreditCardsByUserIdQuery`, `GET /credit-cards` e a listagem no frontend são paginados desde o início (não é um filtro opcional adicionado depois); `pageSize` acima de 50 é rejeitado pela API.
