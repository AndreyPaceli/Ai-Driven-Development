## Context

Primeira feature de negócio sobre a fundação do Poupig. O módulo `auth` já foi scaffoldado (domínio em `modules/auth`, backend em `apps/backend/src/modules/auth`, frontend em `apps/frontend/src/modules/auth`, rota `/auth` e menu). Esta mudança preenche esse esqueleto com o fluxo de **registro de usuário** ponta a ponta, respeitando a arquitetura DDD do projeto: domínio puro (sem framework) em `modules/*`, `Result` para erros (sem exceções no domínio), infraestrutura (Prisma/Nest) em `apps/*`, e VOs reutilizados de `@poupig/shared`.

## Goals / Non-Goals

**Goals:**
- Modelar dois agregados independentes — `user` e `password` — com entidades validadas por Value Objects.
- Orquestrar a criação transacional dos dois via um único use case (`CreateUserUseCase`).
- Expor um endpoint público de registro e persistir com Prisma.
- Popular a base com 80 usuários (seed) e cobrir o registro com testes de integração REST Client.
- Entregar um formulário de autenticação (registrar/login) na rota `/join` com validação e feedback.

**Non-Goals:**
- Proteção de rotas / route guard no frontend (feature futura, explicitamente fora).
- Autenticação de login no backend (emissão de JWT / `login.usecase`): esta entrega implementa **registro**; o fluxo de login no formulário é de UI/navegação e sua autenticação real fica para uma mudança futura.
- Casos de uso dentro dos agregados `user`/`password` (eles nascem sem use cases próprios; a orquestração vive em `modules/auth/src/app/usecase`).

## Decisions

- **Dois agregados separados (`user` e `password`), não um só.** A senha tem ciclo de vida e requisitos de segurança distintos do perfil do usuário; isolá-la evita vazar hash junto de leituras de usuário e mantém os agregados coesos. *Alternativa descartada:* senha como VO dentro de `user` — acopla segurança ao perfil e complica futuras políticas de senha.
- **Use case orquestrador em `modules/auth/src/app/usecase/create-user.usecase.ts`.** Recebe por parâmetro (inversão de dependência) `UserRepository`, `PasswordRepository` e `PasswordCryptoProvider` — interfaces do domínio. O domínio não conhece Prisma nem bcrypt. *Alternativa descartada:* use case dentro de um dos agregados — ele cruza dois agregados, então pertence à camada de aplicação do módulo.
- **Fluxo do use case com `Result` e curto-circuito:** verificar email inexistente (pode falhar) → validar nome → validar email → validar senha forte → criptografar → criar `password` → criar `user` → persistir os dois em transação. Cada passo retorna `Result`; a primeira falha interrompe. Persistência atômica via `TransactionManager`/`runInTransaction` de `@poupig/shared`.
- **Value Objects reutilizados de `@poupig/shared`:** `Id`, `PersonName`, `Email`, `Url` (para `avatarUrl`, opcional), `StrongPassword` (política de senha forte). Não criar VOs novos salvo necessidade — o kit já cobre o caso.
- **Controller instancia o use case diretamente (padrão Genérico).** `auth.controller` recebe as implementações Prisma concretas (`UserPrisma`, `PasswordPrisma`) e o provider bcrypt e, no método público de registro, instancia o `CreateUserUseCase` na própria ação. Sem registrar o use case no container Nest e sem interface no nível do controller — decisão explícita do pedido, mantém o wiring simples e visível. Mapeia falha de `Result` para exceção HTTP.
- **`bcrypt` para criptografia de senha.** Hash com salt, padrão de mercado. Interface `PasswordCryptoProvider` (`encrypt`/`compare`) no domínio; implementação `BcryptPasswordCryptoProvider` no backend. *Alternativa considerada:* `argon2` — mais forte, mas adiciona dependência nativa mais pesada; bcrypt é suficiente e já previsto no pedido/VOs.
- **Prisma: `User` e `Password` com relação 1:1** (`Password.userId` → `User.id`, único). Modelos em `apps/backend/prisma/models/auth.model.prisma` (schema modular por domínio). Migration criada e executada manualmente (com Postgres via `docker compose`), pois o projeto não roda migrations automaticamente.
- **Seed data-driven:** `apps/backend/prisma/seed/data/users.json` (80 registros; primeiro `usuario@formacao.dev`) consumido pelo seed técnico em `prisma/seed/main.ts`, que aplica bcrypt em `#Senha123` para cada senha.
- **Frontend:** `auth-form.component` com `react-hook-form` + validador compartilhado; schema em `modules/auth/data/*.schema.ts`; chamadas de API e estado em `modules/auth/data` (client + hook, ex. `use-auth-form`); toaster via `sonner`; redirect com `useRouter` para `/dashboard` no login correto. A rota `(public)/join/page.tsx` referencia o componente.

## Risks / Trade-offs

- **[bcrypt tem build nativo e o npm bloqueia postinstall neste projeto]** → o pacote pode não compilar/instalar na 1ª tentativa (mesmo sintoma do Prisma). Mitigação: liberar o script de instalação do bcrypt (ou usar `bcryptjs` puro-JS como fallback) e validar no build.
- **[Transação cruzando dois repositórios]** → exige que `UserPrisma`/`PasswordPrisma` compartilhem o mesmo contexto transacional do `PrismaService`. Mitigação: usar `runInTransaction`/`TransactionManager` passando o client transacional às implementações.
- **[Controller instanciando use case manualmente]** → foge da DI do Nest e dificulta troca de implementação/testes unitários do controller. Trade-off aceito por decisão explícita do pedido; mitigado pelos testes de integração REST Client.
- **[Fluxo de login sem backend]** → o formulário terá aba de login que redireciona, mas sem autenticação real. Risco de expectativa; mitigação: deixar claro que login é UI-only nesta entrega (ver Non-Goals).
- **[Seed de 80 usuários com bcrypt]** → hashing em série é lento; aceitável para seed. Mitigação: rodar hashing com custo padrão e, se necessário, em paralelo controlado.

## Migration Plan

Executar em **três subagentes com contexto limpo** (ordem sequencial; cada um usa as skills indicadas):

1. **Negócio** (`modules/auth`): agregados `user` e `password` (skill `module-aggregate`), entidades e VOs (`module-entity`), repositórios e provider de cripto (`module-repository`), e o `CreateUserUseCase` (`module-use-case`).
2. **Backend** (`apps/backend`): mapeamento Prisma de `user`/`password` (skill `backend-prisma-data`), migrations, `UserPrisma`/`PasswordPrisma`, `BcryptPasswordCryptoProvider`, atualização do `auth.controller` (endpoint público de registro), seed (`users.json` + execução) e testes de integração `.http`.
3. **Frontend** (`apps/frontend`): `auth-form.component` (skill `frontend-form-schema` para os schemas), camada `data` (API/estado/hooks), referência na rota `/join` e redirect para `/dashboard`.

Pré-requisitos operacionais: Postgres no ar (`npm run db:start` em `apps/backend`), `npx prisma generate` após instalar dependências. Rollback: as tabelas novas podem ser removidas via migration reversa; o seed é idempotente-friendly (recriar base limpa).

## Open Questions

- Formato exato do endpoint de registro (`POST /auth/register` vs `POST /auth`) e o shape do payload/resposta — definir na implementação do controller.
- O login do formulário: apenas navegação para `/dashboard` nesta entrega, ou stub de verificação? Assumido **navegação/UI-only** (autenticação real é feature futura).
