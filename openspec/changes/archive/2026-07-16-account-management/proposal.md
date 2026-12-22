## Why

O Poupig já entrega o primeiro fluxo de negócio (registro/login de usuário), mas ainda não existe nenhuma entidade financeira para o usuário organizar. Sem uma conta (corrente, poupança, dinheiro físico, investimento) não há onde vincular categorias, lançamentos ou orçamentos — **conta é o alicerce de todas as próximas features financeiras**. Esta mudança entrega o cadastro completo de contas (criar, listar, editar, desativar), descrito em `.docs/prompts/07-cadastro-conta.md`.

## What Changes

- **Domínio (`modules/account`)**: cria o agregado `account` (sem casos de uso próprios inicialmente) com entidade validada por Value Objects reutilizados de `@poupig/shared` (`Id`, `Text`, `Description`, `HexColor`) e o enum `AccountType` (`CHECKING`, `SAVINGS`, `CASH`, `INVESTMENT`, `OTHER`). Define `AccountRepository` (save/findById/delete), a query `FindAccountsByUserIdQuery` (CQRS de leitura) e dois use cases: `SaveAccountUseCase` (cria ou atualiza, decidido pela existência da conta buscada por id) e `DeleteAccountUseCase` (desativação lógica via `isActive = false`).
- **Backend (`apps/backend`)**: mapeia `Account` no Prisma (relação com `User`, enum `AccountType`), roda a migration, implementa `AccountPrisma` (repositório + query, injetado via DI do Nest — mesmo padrão do `auth.controller`). Atualiza `account.controller` (já scaffoldado) com os 4 endpoints protegidos por JWT (`POST/GET/PUT/DELETE /accounts`), extraindo `userId` sempre do token JWT. Adiciona seed de 5+ contas de exemplo para `usuario@formacao.dev` e testes de integração REST Client.
- **Frontend (`apps/frontend`)**: substitui o dashboard vazio do módulo `account` (já scaffoldado) por uma página de listagem (`accounts.page.tsx`, rota `/accounts`) com `account-list.component` e `account-form.component` (criar/editar, sem modal, usando `form-section-layout`). Separa API/estado/schema em `modules/account/data`. Atualiza o menu lateral com um label de agrupamento para cadastros (conta é o primeiro de vários).
- **Modificação de capability existente**: o item de menu `Contas` (`href: /account`, criado pelo scaffold do módulo) muda para `/accounts` e passa a ficar sob um grupo "Cadastros" no menu de navegação.

## Capabilities

### New Capabilities

- `account-management`: um usuário autenticado pode criar, listar, atualizar e desativar (soft delete) suas contas financeiras, cada uma com nome, tipo, descrição, número/agência/instituição opcionais, cor e ícone. Cobre o domínio (agregado/entidade/VOs/use cases/repositório/query), os 4 endpoints protegidos por JWT, a persistência Prisma, o seed inicial e a UI de listagem/formulário no frontend.

### Modified Capabilities

<!-- Nenhuma spec existente tem requisitos alterados. A navegação do menu (rota /account -> /accounts e agrupamento "Cadastros") é um detalhe de implementação de UI, não uma capability especificada em openspec/specs/. -->

## Impact

- **Domínio**: novo conteúdo em `modules/account/src/account/` (`model/account.entity.ts`, `model/account.errors.ts`, `provider/account.repository.ts`, `provider/find-accounts-by-user-id.query.ts`, `dto/account.dto.ts`, `use-case/save-account.use-case.ts`, `use-case/delete-account.use-case.ts`).
- **Backend**: `apps/backend/prisma/models/account.model.prisma` (model `Account` + enum `AccountType` + relação com `User`), nova migration, `apps/backend/src/modules/account/account.prisma.ts` (substitui o stub gerado pelo scaffold), `account.controller.ts` atualizado com os 4 endpoints, `prisma/seed/data/accounts.json` + wiring do seed, testes `.http` (REST Client).
- **Frontend**: `apps/frontend/src/modules/account/pages/accounts.page.tsx`, `components/account-list.component.tsx`, `components/account-form.component.tsx` (substituem o dashboard vazio gerado pelo scaffold), `data/account-api.client.ts`, `data/account.schema.ts` + hooks, rota `apps/frontend/src/app/(private)/accounts/page.tsx`, atualização do item de menu em `app/(private)/layout.tsx`.
- **Banco**: nova tabela `Account` (via migration) com enum `AccountType`; base populada com contas de exemplo pelo seed.
- **Autorização**: todos os 4 endpoints exigem JWT; toda operação de leitura/escrita/exclusão verifica que a conta pertence ao usuário autenticado (erro de autorização em caso de posse divergente).
