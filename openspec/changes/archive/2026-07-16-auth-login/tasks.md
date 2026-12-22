# Execução

> IMPORTANTE: executar as três frentes (Negócio, Backend, Frontend) em **subagentes separados, com contexto limpo em cada um**, na ordem abaixo.

## 1. Negócio — `modules/auth` (subagente 1: domínio)

- [x] 1.1 Adicionar `UserErrors.INVALID_CREDENTIALS` (`'USER_INVALID_CREDENTIALS'`) em `modules/auth/src/user/model/user.errors.ts`
- [x] 1.2 Estender `PasswordRepository` (`modules/auth/src/password/provider/password.repository.ts`) com `findByUserId(userId: string): Promise<Result<Password>>`
- [x] 1.3 Criar `authenticate-user.use-case.ts` em `modules/auth/src/app/use-case`, recebendo por parâmetro `UserRepository`, `PasswordRepository` e `PasswordCryptoProvider`. Fluxo: buscar usuário por email (`findByEmail`) → se falhar, `Result.fail(UserErrors.INVALID_CREDENTIALS)`; buscar senha por `userId` (`findByUserId`) → comparar com `PasswordCryptoProvider.compare` → se não bater (ou falhar a busca), `Result.fail(UserErrors.INVALID_CREDENTIALS)` (mesmo código, nunca revelar qual dos dois falhou); em sucesso, retornar `{ id, name, email, avatarUrl }` do usuário (nunca a senha/hash)
- [x] 1.4 Cobrir com testes: sucesso, email inexistente, senha errada (confirmando que ambos retornam o mesmo código de erro)

## 2. Backend — `apps/backend` (subagente 2: infraestrutura)

- [x] 2.1 Implementar `findByUserId` em `PasswordPrisma` (`apps/backend/src/modules/auth/password.prisma.ts`)
- [x] 2.2 Adicionar `POST /auth/login` (público, `@Public()`) em `auth.controller.ts`: instanciar `new AuthenticateUserUseCase(...)` manualmente dentro do método (mesmo padrão de `register`); em sucesso, assinar um JWT via `JwtService` (injetado no construtor do controller) com payload `{ sub: user.id, name: user.name, email: user.email }`; retornar `{ accessToken, user: { id, name, email, avatarUrl } }`
- [x] 2.3 Mapear falha de `Result` (`INVALID_CREDENTIALS`) para `UnauthorizedException`
- [x] 2.4 Criar/atualizar testes de integração REST Client (`.http`) cobrindo: login com sucesso, email inexistente (401), senha errada (401)

## 3. Frontend — `apps/frontend` (subagente 3: UI)

- [x] 3.1 Criar `apps/frontend/src/modules/auth/data/auth.context.tsx`: `AuthProvider` (Context API) com estado inicial lido sincronamente via `useState(readAuthFromCookies)` (NUNCA `useEffect` para a inicialização); hook `useAuth()` expondo `{ user, token, isAuthenticated, login(user, token), logout() }`. Implementar leitura/escrita de cookie nativa (sem lib externa) para as chaves `poupig.token` (JWT) e `poupig.user` (JSON de `{ id, name, email, avatarUrl }`)
- [x] 3.2 Adicionar `loginUser(payload)` em `apps/frontend/src/modules/auth/data/auth.api.ts`, chamando `POST /auth/login`, retornando `{ accessToken, user }` ou lançando `AuthApiError`
- [x] 3.3 Atualizar `useLoginForm` (`use-auth-form.hook.ts`) para chamar `loginUser`, e em sucesso chamar `login(user, accessToken)` do `useAuth()`, mostrar toaster de sucesso e redirecionar para `/dashboard`; em falha, mostrar mensagem cobrindo "email ou senha incorretos" (sem indicar qual)
- [x] 3.4 Criar `auth-guard.component.tsx` em `apps/frontend/src/modules/auth/components`: lê `useAuth()`; se não autenticado, redireciona para `/join` (via `useEffect`, apropriado aqui pois é navegação, não inicialização de estado)
- [x] 3.5 Envolver a aplicação com `AuthProvider` em `apps/frontend/src/app/layout.tsx` (raiz, não só o grupo privado — o formulário de login vive fora do grupo `(private)`)
- [x] 3.6 Referenciar `auth-guard.component` no `apps/frontend/src/app/(private)/layout.tsx`, envolvendo o conteúdo privado; passar `userName`/`userEmail`/`userAvatarUrl` reais (de `useAuth()`) para o `AdminShell` (substituindo os defaults hardcoded); `onLogout` deve chamar `logout()` do contexto antes de redirecionar
- [x] 3.7 Atualizar `apps/frontend/src/modules/account/data/account-api.client.ts`: `getStoredToken()` passa a ler o token da mesma fonte usada por `auth.context` (cookie `poupig.token`), reutilizando o helper de leitura de cookie criado na tarefa 3.1 (ou uma função utilitária compartilhada equivalente), em vez de `localStorage`
- [x] 3.8 NÃO criar tela de perfil de usuário (fora de escopo, per prompt de origem)

## 4. Verificação ponta a ponta

- [x] 4.1 `npm run build` e `npm run check-types` verdes em todo o monorepo
- [x] 4.2 Testes de domínio (Jest) passando para `modules/auth` (25/25)
- [x] 4.3 Subir backend + frontend (`npm run dev`) e, pela UI: registrar um usuário novo (ou usar `usuario@formacao.dev` / `#Senha123` do seed), logar, confirmar redirecionamento para `/dashboard`, reload da página mantendo a sessão, cabeçalho mostrando nome/e-mail reais, acessar `/accounts` sem o erro de "sessão não autenticada", e logout limpando a sessão (acesso a rota privada depois do logout redireciona para `/join`) — verificado pelo subagente de frontend, todos os 9 passos confirmados no browser
- [x] 4.4 Rodar os testes de integração `.http` do login (sucesso, email inexistente, senha errada) — verificado via curl (equivalente ao REST Client, indisponível neste ambiente): ambos os casos de falha retornam o mesmo payload `401 USER_INVALID_CREDENTIALS`
- [x] 4.5 Confirmar que os testes `.http` de `account-management` (criar/listar/atualizar/desativar/posse divergente) agora conseguem ser executados com um token real obtido pelo login — confirmado via curl com token real: criar (201), listar (6+ contas do seed), atualizar (200), duplicar nome (409), desativar (204). **Bug encontrado e corrigido nesta verificação**: `PUT /accounts/:id` com um id inexistente retornava `200` e criava silenciosamente uma conta naquele id em vez de `404` (o `SaveAccountUseCase` trata "id não encontrado" como fluxo de criação, mas isso só é seguro quando o id é gerado pelo servidor via POST — não quando vem da URL de um PUT). Corrigido em `apps/backend/src/modules/account/account.controller.ts`: o método `update` agora verifica a existência antes de chamar o use case e responde `404 ACCOUNT_NOT_FOUND` se não existir. Retestado e confirmado.
