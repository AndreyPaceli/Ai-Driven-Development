## Why

O Poupig tem a fundação pronta (monorepo, camadas compartilhadas, Prisma, e o módulo `auth` já scaffoldado), mas nenhuma funcionalidade de negócio. Sem cadastro de usuário não há como ter uma base de contas nem evoluir para as features financeiras. Esta mudança entrega o **primeiro fluxo de negócio ponta a ponta — registro de usuário** — exercitando a arquitetura DDD (agregados, entidades, VOs, use case, repositórios) do domínio até a UI.

## What Changes

- **Domínio (`modules/auth`)**: cria os agregados `user` e `password` (sem casos de uso próprios), com entidades validadas por Value Objects de `@poupig/shared` (`PersonName`, `Email`, `Url`, `StrongPassword`, `Id`). Define as interfaces `UserRepository` (com consulta por email), `PasswordRepository` e o provider `PasswordCryptoProvider` (criptografar/comparar). Cria o use case `CreateUserUseCase` (em `modules/auth/src/app/usecase`) que orquestra múltiplos agregados de forma transacional.
- **Backend (`apps/backend`)**: mapeia `user` e `password` no Prisma (com relação `password → user`), roda migrations, implementa `UserPrisma`/`PasswordPrisma` e `BcryptPasswordCryptoProvider`. Atualiza `auth.controller` com um endpoint **público** de registro que instancia o `CreateUserUseCase` diretamente. Adiciona seed de 80 usuários (senha padrão `#Senha123`, primeiro email `usuario@formacao.dev`) e testes de integração no padrão REST Client.
- **Frontend (`apps/frontend`)**: cria `auth-form.component` (fluxos de registrar e login) na rota `/join`, com validações e toaster de sucesso; separa chamadas de API/estado em `modules/auth/data` (com hooks quando necessário); no login correto, redireciona para `/dashboard`.
- **Fora de escopo (feature futura)**: proteção de rotas / route guard no frontend **não** será feita.

## Capabilities

### New Capabilities

- `user-registration`: um novo usuário pode se registrar informando nome, e-mail e senha forte; o sistema garante e-mail único, valida os dados, criptografa a senha e persiste `user` + `password` atomicamente (transação). Cobre o domínio (agregados/entidades/VOs/use case/repositórios/provider), a API pública de registro, a persistência Prisma, o seed inicial de base e o formulário de autenticação no frontend (registrar/login) na rota `/join`.

### Modified Capabilities

<!-- Nenhuma. As specs existentes (monorepo-bootstrap, prisma-setup, backend/frontend-shared-layer, shared-package-import) descrevem a fundação e não têm requisitos alterados por esta mudança. -->

## Impact

- **Domínio**: novo conteúdo em `modules/auth/src/` (agregados `user` e `password`, `app/usecase/create-user.usecase.ts`, interfaces de repositório e provider).
- **Backend**: `apps/backend/prisma/models/auth.model.prisma` (models `User` e `Password` + relação), nova migration, `apps/backend/src/modules/auth/{user,password}.prisma.ts`, `password-crypto.provider` (bcrypt), `auth.controller` (endpoint público de registro), `prisma/seed/data/users.json` + wiring do seed, testes `.http` (REST Client).
- **Frontend**: `apps/frontend/src/modules/auth/components/auth-form.component.tsx`, `modules/auth/data/*` (API client, schema de validação, hooks), rota `apps/frontend/src/app/(public)/join/page.tsx` referenciando o form.
- **Dependências**: `bcrypt` (+ `@types/bcrypt`) no backend. VOs reutilizados de `@poupig/shared`.
- **Banco**: novas tabelas `User` e `Password` (via migration); base populada com 80 usuários pelo seed.
- **Segurança**: senhas nunca em texto puro (bcrypt); endpoint de registro é público (`@Public`). Sem route guard nesta entrega.
