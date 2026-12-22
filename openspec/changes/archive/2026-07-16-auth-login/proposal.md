## Why

O registro de usuário (`user-registration`) e o cadastro de contas (`account-management`) já existem, mas não há autenticação real: o backend não emite JWT e o frontend não guarda sessão nenhuma — o formulário de login é apenas navegação (UI-only), decisão explicitamente adiada em `user-registration`. Consequência visível: qualquer rota privada (ex. `/accounts`) mostra "sessão não autenticada" para todo mundo, mesmo depois de "logar", porque não existe sessão de fato. Esta mudança entrega o login real de ponta a ponta, descrito em `.docs/prompts/04-auth-login-usuario.md`, destravando o uso de qualquer endpoint protegido por JWT já construído (contas) e dos que vierem depois.

## What Changes

- **Domínio (`modules/auth`)**: cria o use case `AuthenticateUserUseCase` (em `modules/auth/src/app/use-case`), orquestrando `UserRepository` + `PasswordRepository` + `PasswordCryptoProvider` para validar email/senha e retornar os dados do usuário autenticado (nunca a senha). Estende `PasswordRepository` com `findByUserId`.
- **Backend (`apps/backend`)**: adiciona `POST /auth/login` (público) em `auth.controller`, instanciando o use case e emitindo um JWT real (`JwtService`, já configurado em `SharedModule`) como resposta. Testes de integração REST Client para o novo endpoint.
- **Frontend (`apps/frontend`)**: integra o fluxo de login real no `auth-form.component` (chama a API, guarda token + usuário). Cria `auth.context.tsx` (Context API + hook `useAuth`) com inicialização síncrona a partir de cookies (lazy initializer do `useState`, nunca `useEffect`, para não causar redirect incorreto no reload). Cria `auth-guard.component` protegendo o grupo `(private)`, redirecionando para `/join` quando não autenticado. Integra nome/e-mail do usuário logado no menu do cabeçalho (`AdminShell`, via `PrivateGroupLayout`) e faz o logout de fato limpar a sessão.
- **Integração com `account-management`**: `account-api.client.ts` (já existente) passa a ler o token da mesma fonte usada pelo `auth.context` (cookie), não mais de `localStorage` isoladamente — sem isso, o login funcionaria mas a tela de contas continuaria "não autenticada".

## Capabilities

### New Capabilities

- `auth-login`: um usuário registrado pode autenticar-se com email e senha; o sistema valida as credenciais (sem revelar se o email existe ou a senha é que está errada), emite um JWT e o frontend mantém essa sessão (cookie, sobrevive a reload), protegendo as rotas privadas e exibindo o usuário logado no cabeçalho.

### Modified Capabilities

<!-- Nenhuma spec existente tem requisitos alterados. `user-registration` já previa login como fora de escopo (não-goal); esta mudança apenas cumpre o que já estava planejado, sem alterar o comportamento de registro. -->

## Impact

- **Domínio**: `modules/auth/src/app/use-case/authenticate-user.use-case.ts`; `PasswordRepository` ganha `findByUserId`; possível novo código de erro (`UserErrors.INVALID_CREDENTIALS`) para não vazar qual dado está errado.
- **Backend**: `apps/backend/src/modules/auth/auth.controller.ts` (novo endpoint `login`), `PasswordPrisma` (implementa `findByUserId`), testes `.http`.
- **Frontend**: `apps/frontend/src/modules/auth/data/auth.context.tsx`, `use-auth-form.hook.ts` (login real), `auth.api.ts` (`loginUser`), `apps/frontend/src/modules/auth/components/auth-guard.component.tsx`, `apps/frontend/src/app/layout.tsx` (provider global), `apps/frontend/src/app/(private)/layout.tsx` (guard + dados reais no `AdminShell`), `apps/frontend/src/modules/account/data/account-api.client.ts` (fonte do token).
- **Segurança**: JWT assinado com `JWT_SECRET` (já configurado); cookie de sessão no frontend; nenhuma senha em texto puro trafega além do payload de login (já era assim no registro).
