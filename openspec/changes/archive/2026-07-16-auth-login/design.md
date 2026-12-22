## Context

Terceira feature de negócio sobre a fundação do Poupig, e a que fecha o ciclo de autenticação começado em `user-registration` (registro) e usado por `account-management` (endpoints protegidos por JWT). Hoje `JwtGuard` já é global (corrigido durante `account-management`) e `JwtStrategy`/`JwtModule` já estão configurados em `SharedModule` — falta só emitir o token (login) e o frontend guardar/usar essa sessão. O prompt de origem é `.docs/prompts/04-auth-login-usuario.md`.

## Goals / Non-Goals

**Goals:**
- Autenticar um usuário já registrado por email + senha, sem vazar qual dos dois está errado.
- Emitir um JWT real no login, com o mesmo payload já esperado pelo `JwtStrategy` (`sub`, `name`, `email`).
- Persistir a sessão no frontend de forma que sobreviva a reload sem "piscar" um estado deslogado (guard não pode redirecionar incorretamente).
- Proteger o grupo de rotas `(private)` com um guard de fato.
- Fazer o cabeçalho (`AdminShell`) e o logout refletirem o usuário logado de verdade.

**Non-Goals:**
- Refresh token / renovação automática de sessão — o JWT expira em 7 dias (mesma config já existente em `SharedModule`) e, ao expirar, o usuário simplesmente precisa logar de novo.
- Tela de perfil de usuário (explicitamente fora, per prompt).
- "Lembrar-me" / múltiplas sessões / logout em outros dispositivos.
- Rate limiting / bloqueio por tentativas de login — fora de escopo desta entrega.

## Decisions

- **Erro genérico de credencial inválida, não `NOT_FOUND`.** `AuthenticateUserUseCase` retorna o mesmo código (`UserErrors.INVALID_CREDENTIALS`) tanto quando o email não existe quanto quando a senha está errada. Vazar "email não encontrado" vs "senha errada" permite enumerar quais emails estão cadastrados (user enumeration) — mitigado unificando a resposta. *Alternativa descartada:* reutilizar `UserErrors.NOT_FOUND` — vazaria a distinção pelo próprio código de erro.

- **`PasswordRepository` ganha `findByUserId`.** Hoje só tem `create` (usado no registro). O login precisa buscar a senha do usuário encontrado por email. Adicionar o método é uma extensão da interface já existente, no mesmo espírito de `AccountRepository.findByUserIdAndName` em `account-management`.

- **Fluxo do `AuthenticateUserUseCase`:** buscar usuário por email (`UserRepository.findByEmail`) → se falhar, `INVALID_CREDENTIALS` → buscar senha por `userId` (`PasswordRepository.findByUserId`) → comparar (`PasswordCryptoProvider.compare`) → se não bater, `INVALID_CREDENTIALS` → retornar `{ id, name, email, avatarUrl }` do usuário (nunca a senha/hash). Curto-circuito em `Result`, sem exceções no domínio — mesmo padrão de `CreateUserUseCase`.

- **JWT emitido pelo controller, não pelo domínio.** `AuthController.login` instancia `AuthenticateUserUseCase` manualmente (mesmo padrão de `register`), e, em caso de sucesso, usa o `JwtService` do Nest (injetado via construtor, já disponível globalmente por `SharedModule` exportar `JwtModule`) para assinar `{ sub: user.id, name: user.name, email: user.email }` — o mesmo shape de `JwtPayload` já consumido por `JwtStrategy`. O domínio não sabe o que é um JWT (mantém a regra de não depender de framework/infra).

- **Resposta do login:** `{ accessToken: string, user: { id, name, email, avatarUrl? } }`. O frontend não precisa decodificar o JWT para exibir nome/e-mail no cabeçalho — os dados já vêm explícitos na resposta, evitando adicionar uma lib de decode de JWT no cliente.

- **Sessão no frontend via cookie, lida sincronamente.** `AuthProvider` (`auth.context.tsx`) usa `useState(readAuthFromCookies)` como inicializador (nunca `useEffect`) — exigência explícita do prompt: inicializar via efeito causaria um primeiro render com `user = null`, e o `AuthGuard` redirecionaria para `/join` mesmo com sessão válida, antes do efeito rodar. Implementação de cookie **sem lib externa** (`document.cookie` parse/serialize nativo, poucas linhas) — consistente com o restante do projeto, que evita dependências novas quando dá para resolver com poucas linhas de JS puro. Duas chaves: `poupig.token` (JWT) e `poupig.user` (JSON de `{ id, name, email, avatarUrl }`). `AuthProvider` fica no `app/layout.tsx` raiz (não só no grupo `(private)`), porque o formulário de login vive em `(public)/join`, fora do grupo privado, e também precisa gravar a sessão.

- **`AuthGuard` como componente que envolve o conteúdo do layout `(private)`**, não um middleware do Next — mais simples, consistente com "NÃO criar proteção de rotas" ter sido adiado no registro e agora ser pedido como componente de UI (`auth-guard.component`). Ele lê `useAuth()`; se `user` for `null` (após a leitura síncrona do cookie), redireciona para `/join` via `useRouter` dentro de um `useEffect` (aqui SIM é apropriado usar efeito, pois é uma ação de navegação, não inicialização de estado).

- **Integração com `account-management`:** `account-api.client.ts` já lê um token para o header `Authorization`, mas hoje de `localStorage`. Esta mudança troca essa leitura para a mesma fonte do `auth.context` (cookie `poupig.token`), via a mesma função utilitária de leitura de cookie — uma única fonte de verdade para o token em todo o frontend. Sem isso, o login funcionaria mas `/accounts` continuaria "não autenticado".

- **Cabeçalho (`AdminShell`) com dados reais.** `PrivateGroupLayout` (`app/(private)/layout.tsx`) passa `userName`/`userEmail`/`userAvatarUrl` vindos de `useAuth()` (em vez dos defaults hardcoded atuais) e `onLogout` chama `logout()` do contexto (limpa os cookies) antes de redirecionar para `/`.

## Risks / Trade-offs

- **[JWT em cookie não-`httpOnly` (lido via `document.cookie` no client)]** → tecnicamente exposto a XSS, diferente de um cookie `httpOnly` setado pelo servidor. Aceito conscientemente nesta entrega: o backend é uma API separada (não Next.js API routes) e não tem como setar cookie `httpOnly` para o domínio do frontend sem CORS/infra adicional; mitigação real (CSP, sanitização de output) é preocupação geral da aplicação, não específica desta feature. Documentado como trade-off consciente, não como descuido.
- **[Sem refresh token]** → sessão expira em 7 dias e o usuário é deslogado sem aviso prévio; aceitável para o estágio atual do produto.
- **[Erro genérico de credencial pode frustrar UX ("email ou senha inválidos" sem apontar qual)]** → intencional (mitiga user enumeration); a mensagem no frontend deve deixar claro que é "email ou senha incorretos", cobrindo os dois casos com uma frase só.

## Migration Plan

Executar em **três subagentes com contexto limpo** (ordem sequencial), mesmo padrão de `user-registration`/`account-management`:

1. **Negócio** (`modules/auth`): `AuthenticateUserUseCase`, extensão de `PasswordRepository` com `findByUserId`, novo `UserErrors.INVALID_CREDENTIALS` (skill `module-use-case`/`module-repository`).
2. **Backend** (`apps/backend`): `PasswordPrisma.findByUserId`, endpoint `POST /auth/login` com emissão de JWT via `JwtService`, testes `.http`.
3. **Frontend** (`apps/frontend`): `auth.context.tsx` + `useAuth`, `auth-guard.component`, integração do login real em `use-auth-form.hook.ts`/`auth.api.ts`, wiring do `AdminShell`/logout, e atualização de `account-api.client.ts` para ler o token do cookie.

Pré-requisitos: nenhum além dos já existentes (Postgres no ar, dependências instaladas). Rollback: reverter o endpoint de login e o `AuthProvider`/`AuthGuard` não afeta dados persistidos (não há migration de banco nesta mudança).

## Open Questions

- Nome exato das chaves de cookie (`poupig.token`/`poupig.user`) — assumido esse padrão; pode ser ajustado na implementação sem impacto no restante do design.
- Duração do cookie/JWT — assumida igual à já configurada no `JwtModule` (7 dias), sem criar uma política nova.
