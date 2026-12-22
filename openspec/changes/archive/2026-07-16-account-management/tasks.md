# Execução

> IMPORTANTE: executar as três frentes (Negócio, Backend, Frontend) em **subagentes separados, com contexto limpo em cada um**, na ordem abaixo. Cada tarefa indica a skill preferencial entre parênteses. O módulo `account` já foi scaffoldado (`config-new-module`) — os arquivos stub existentes (`account.controller.ts`, `account.prisma.ts`, `account.module.ts`, dashboard vazio, rota `/account`) são **substituídos**, não recriados do zero.

## 1. Negócio — `modules/account` (subagente 1: domínio)

- [x] 1.1 Criar o agregado `account` sem casos de uso (skill `module-aggregate`)
- [x] 1.2 Alterar a entidade `account` com os atributos `id`, `userId`, `name`, `description` (opcional), `type` (enum `AccountType`: `CHECKING`, `SAVINGS`, `CASH`, `INVESTMENT`, `OTHER`), `accountNumber` (opcional), `agency` (opcional), `financialInstitution` (opcional), `color` (opcional), `icon` (opcional), `isActive` (padrão `true`), validando via VOs de `@poupig/shared` (`Id`, `Text` para `name` com `{ minLength: 1, maxLength: 120 }`, `Description` para `description`, `HexColor` para `color`) e retornando `Result` (skill `module-entity`)
- [x] 1.3 Criar `account.errors.ts` com `AccountErrors = { NOT_FOUND, FORBIDDEN, DUPLICATE_NAME }`, seguindo o padrão de `UserErrors`
- [x] 1.4 Criar a interface `AccountRepository` para persistir `account` (save/findById/delete) (skill `module-repository`)
- [x] 1.5 Criar o DTO `AccountDTO` em `modules/account/src/account/dto/account.dto.ts` (skill `module-dto`)
- [x] 1.6 Criar a interface de query `FindAccountsByUserIdQuery` (`execute(userId: string): Promise<Result<AccountDTO[]>>`) em `modules/account/src/account/provider/find-accounts-by-user-id.query.ts` (skill `module-query-cqrs`)
- [x] 1.7 Criar `save-account.use-case.ts` recebendo por parâmetro `AccountRepository`; o `id` é sempre informado pelo chamador. Fluxo: buscar por id — se **não existir**, é criação (verificar nome duplicado para o usuário → pode falhar; criar entidade com `isActive = true`; persistir); se **existir**, é atualização (verificar posse do `userId` autenticado → pode falhar com `FORBIDDEN`; verificar nome duplicado se o nome mudou; aplicar alterações; persistir) (skill `module-use-case`)
- [x] 1.8 Criar `delete-account.use-case.ts` recebendo por parâmetro `AccountRepository`; fluxo: buscar por id (pode falhar com `NOT_FOUND`) → verificar posse do `userId` autenticado (pode falhar com `FORBIDDEN`) → definir `isActive = false` e persistir (soft delete) (skill `module-use-case`)
- [x] 1.9 Cobrir a entidade e os dois use cases com testes (sucesso de criação, sucesso de atualização, nome duplicado, posse divergente, conta inexistente, validações inválidas de VO)

## 2. Backend — `apps/backend` (subagente 2: infraestrutura)

- [x] 2.1 Mapear a entidade `Account` no Prisma em `prisma/models/account.model.prisma` (substituindo o stub gerado pelo scaffold), incluindo o enum `AccountType` e a relação `userId` → `User` (skill `backend-prisma-data`)
- [x] 2.2 Executar as migrations do Prisma para criar a tabela `Account` (Postgres via `docker compose up -d postgres` em `apps/backend`; `npx prisma migrate dev`)
- [x] 2.3 Implementar `AccountPrisma` (`apps/backend/src/modules/account/account.prisma.ts`, substituindo o stub) com `toDomain`/`fromDomain`, os métodos do `AccountRepository` e a query `findAccountsByUserId: FindAccountsByUserIdQuery` retornando `AccountDTO[]`
- [x] 2.4 Atualizar `account.controller.ts` (substituindo o stub) injetando `AccountPrisma` via construtor (DI do Nest), com os 4 endpoints protegidos por JWT: `POST /accounts` (gera um novo `Id`, instancia `new SaveAccountUseCase(...)`), `GET /accounts` (chama `findAccountsByUserId` diretamente, sem use case), `PUT /accounts/:id` (instancia `new SaveAccountUseCase(...)` com o `id` do parâmetro de rota), `DELETE /accounts/:id` (instancia `new DeleteAccountUseCase(...)`) — `userId` sempre extraído do JWT, nunca do body
- [x] 2.5 Mapear falhas de `Result` para exceções HTTP (`NOT_FOUND` → `NotFoundException`, `FORBIDDEN` → `ForbiddenException`, `DUPLICATE_NAME` → `ConflictException`, demais validações → `BadRequestException`)
- [x] 2.6 Criar `apps/backend/prisma/seed/data/accounts.json` com ao menos 5 contas vinculadas a `usuario@formacao.dev`, distribuindo os 5 valores de `AccountType`, e integrar ao seed técnico em `prisma/seed/main.ts`
- [x] 2.7 Executar o seed preenchendo o banco (`npm run prisma:seed`) e conferir as contas de exemplo
- [x] 2.8 Criar testes de integração no padrão REST Client (`.http`) para os 4 endpoints (criar, listar, atualizar, desativar, incluindo nome duplicado, posse divergente e não encontrado)

## 3. Frontend — `apps/frontend` (subagente 3: UI)

- [x] 3.1 Criar o schema de validação da conta em `apps/frontend/src/modules/account/data/account.schema.ts` (skill `frontend-form-schema`), com `type` como select traduzido de `AccountType` para português e `color` aceitando hex
- [x] 3.2 Criar a camada `data`: `account-api.client.ts` (criar/listar/atualizar/desativar) e hooks React necessários em `apps/frontend/src/modules/account/data`
- [x] 3.3 Criar `account-list.component.tsx` em `apps/frontend/src/modules/account/components`, exibindo nome, tipo, instituição financeira, cor (indicador visual) e ícone, com indicação visual de contas com `isActive = false`; a ação de desativar deve abrir o componente compartilhado `delete-confirmation-dialog` (`apps/frontend/src/shared/components/ui/delete-confirmation-dialog.tsx`) e só chamar a API de desativação após a confirmação (palavra digitada)
- [x] 3.4 Criar `account-form.component.tsx` em `apps/frontend/src/modules/account/components` suportando criação e edição, usando `form-section-layout` (sem modal); campo `isActive` visível apenas na edição
- [x] 3.5 Criar `accounts.page.tsx` em `apps/frontend/src/modules/account/pages`, referenciando lista e formulário; ao sucesso de qualquer operação (criar/editar/desativar), exibir toaster de sucesso e atualizar a lista
- [x] 3.6 Substituir a rota `apps/frontend/src/app/(private)/account/page.tsx` (gerada pelo scaffold) por `apps/frontend/src/app/(private)/accounts/page.tsx` referenciando `accounts.page.tsx`; remover o diretório antigo `(private)/account`
- [x] 3.7 Atualizar `NAVIGATION_SECTIONS` em `app/(private)/layout.tsx`: criar a seção "Cadastros" e mover o item de conta para lá com `href: '/accounts'` (removendo a entrada antiga em `/account`)

## 4. Verificação ponta a ponta

- [x] 4.1 `npm run build` e `npm run check-types` verdes em todo o monorepo
- [x] 4.2 Testes de domínio (Jest) passando para `modules/account`
- [x] 4.3 Subir backend + frontend (`npm run dev`) e, autenticado, criar, listar, editar e desativar uma conta pela UI em `/accounts`, confirmando toaster de sucesso e persistência no banco
  > Desbloqueado pela mudança `auth-login` (login real com emissão de JWT). Verificado pela UI: login com `usuario@formacao.dev`, `/accounts` carrega os 6 registros do seed sem erro de sessão. Verificado via curl com token real: criar (201), listar, atualizar (200), desativar (204) — todos persistindo no Postgres.
- [x] 4.4 Rodar os testes de integração `.http` dos 4 endpoints de conta (sucesso, nome duplicado, posse divergente, não encontrado)
  > Desbloqueado pela mudança `auth-login`. Confirmado via curl (equivalente ao REST Client, indisponível neste ambiente) com token real: criar (201), listar, atualizar (200), nome duplicado (409 `ACCOUNT_DUPLICATE_NAME`), desativar (204), sem token (401), com token inválido (401). **Bug encontrado e corrigido durante esta verificação**: `PUT /accounts/:id` com id inexistente retornava `200` e criava a conta silenciosamente em vez de `404` — corrigido em `account.controller.ts` (checagem de existência antes de chamar `SaveAccountUseCase` no `update`), documentado em `openspec/changes/auth-login/tasks.md` (item 4.5). Cenário de posse divergente (403) também confirmado ao vivo: registrado um segundo usuário de teste, criada uma conta com o usuário seed e tentado editar/desativar com o token do segundo usuário — ambos retornaram `403 ACCOUNT_FORBIDDEN`.
- [x] 4.5 Confirmar que o menu lateral mostra "Contas" sob o grupo "Cadastros" apontando para `/accounts`, e que a rota antiga `/account` não existe mais

## 5. Ajuste pós-entrega: `DELETE` vira exclusão física

> Feedback do usuário depois de usar a feature: o botão "Desativar" da lista e a flag "Conta ativa" do formulário de edição faziam exatamente a mesma coisa (redundante). Decisão (ver `design.md`): `isActive` passa a ser tratado inteiramente pelo `PUT` (`SaveAccountUseCase`); `DELETE /accounts/:id` passa a ser exclusão física de verdade, confirmada explicitamente pelo usuário como irreversível.

- [x] 5.1 Renomear `DeleteAccountUseCase` (soft delete) para `RemoveAccountUseCase` em `modules/account/src/account/use-case/remove-account.use-case.ts`, chamando `accountRepository.delete(id)` (já implementado na infraestrutura, antes não utilizado) em vez de `update` com `isActive = false`
- [x] 5.2 Atualizar `account.controller.ts`: `DELETE /accounts/:id` instancia `RemoveAccountUseCase`
- [x] 5.3 Frontend: renomear `deactivateAccount` → `deleteAccount`, botão "Desativar" → "Excluir" (ícone `Trash2`, `variant="destructive"`), exibido para contas ativas e inativas; `DeleteConfirmationDialog` com copy de exclusão permanente
- [x] 5.4 Atualizar `specs/account-management/spec.md` e `design.md` para refletir a nova divisão de responsabilidade (`isActive` via `PUT`, exclusão física via `DELETE`)
- [x] 5.5 Testes de domínio (`remove-account.use-case.test.ts`) e type-check/build do monorepo verdes
