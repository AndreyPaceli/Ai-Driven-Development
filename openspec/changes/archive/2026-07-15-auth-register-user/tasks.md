# Execução

> IMPORTANTE: executar as três frentes (Negócio, Backend, Frontend) em **subagentes separados, com contexto limpo em cada um**, na ordem abaixo. Cada tarefa indica a skill preferencial entre parênteses.

## 1. Negócio — `modules/auth` (subagente 1: domínio)

- [x] 1.1 Criar o agregado `user` sem casos de uso (skill `module-aggregate`)
- [x] 1.2 Alterar a entidade `user` com os atributos `id`, `name`, `email`, `avatarUrl` (opcional), validando via VOs de `@poupig/shared` (`Id`, `PersonName`, `Email`, `Url`) e retornando `Result` (skill `module-entity`)
- [x] 1.3 Criar a interface `UserRepository` para persistir `user` e adicionar a consulta por email seguindo a nomenclatura do projeto (ex. `findByEmail`) (skill `module-repository`)
- [x] 1.4 Criar o agregado `password` sem casos de uso (skill `module-aggregate`)
- [x] 1.5 Alterar a entidade `password` com os atributos `id`, `value`, validando via VO (senha forte — `StrongPassword`) e retornando `Result` (skill `module-entity`)
- [x] 1.6 Criar a interface `PasswordRepository` para persistir `password` (skill `module-repository`)
- [x] 1.7 Criar a interface `PasswordCryptoProvider` com operações de criptografar e comparar senha
- [x] 1.8 Criar `create-user.usecase.ts` em `modules/auth/src/app/usecase`, recebendo por parâmetro `UserRepository`, `PasswordRepository` e `PasswordCryptoProvider`; fluxo: verificar email inexistente (pode falhar) → validar nome → validar email → validar senha forte → criptografar → criar `password` → criar `user` → persistir os dois em transação (`runInTransaction`), com curto-circuito em `Result` de falha (skill `module-use-case`)
- [x] 1.9 Cobrir a entidade e o use case com testes (sucesso, email duplicado, nome/email/senha inválidos, rollback de transação)

## 2. Backend — `apps/backend` (subagente 2: infraestrutura)

- [x] 2.1 Mapear a entidade `user` no Prisma em `prisma/models/auth.model.prisma` (skill `backend-prisma-data`)
- [x] 2.2 Mapear a entidade `password` no Prisma com relação 1:1 para `user` (`Password.userId` único) (skill `backend-prisma-data`)
- [x] 2.3 Executar as migrations do Prisma para criar as tabelas (Postgres via `npm run db:start`; `npx prisma migrate dev`)
- [x] 2.4 Implementar o repositório `UserPrisma` (`apps/backend/src/modules/auth/user.prisma`) com `toDomain`/`fromDomain` e `findByEmail`
- [x] 2.5 Implementar o repositório `PasswordPrisma` (`apps/backend/src/modules/auth/password.prisma`)
- [x] 2.6 Implementar `BcryptPasswordCryptoProvider` (bcrypt) para `PasswordCryptoProvider` (adicionar `bcrypt` + `@types/bcrypt`; liberar postinstall ou usar fallback)
- [x] 2.7 Atualizar `auth.controller` para receber diretamente as implementações `*.prisma` e o provider bcrypt (sem interface no controller)
- [x] 2.8 Adicionar em `auth.controller` o método público (`@Public`) de registro que instancia o `CreateUserUseCase` dentro do método e mapeia falha de `Result` para exceção HTTP
- [x] 2.9 Criar `apps/backend/prisma/seed/data/users.json` com 80 usuários (senha `#Senha123`; primeiro email `usuario@formacao.dev`) e integrar ao seed técnico em `prisma/seed/main.ts` (hash bcrypt por senha)
- [x] 2.10 Executar o seed preenchendo o banco (`npm run prisma:seed`) e conferir 80 usuários + `usuario@formacao.dev`
- [x] 2.11 Criar testes de integração no padrão REST Client (`.http`) para o endpoint de registro (sucesso, email duplicado, payload inválido)

## 3. Frontend — `apps/frontend` (subagente 3: UI)

- [x] 3.1 Criar o schema de validação de autenticação em `apps/frontend/src/modules/auth/data/*.schema.ts` (skill `frontend-form-schema`), cobrindo registrar e login
- [x] 3.2 Criar a camada `data`: client de API (registro/login) e gerenciamento de estado (hooks React, ex. `use-auth-form`) em `apps/frontend/src/modules/auth/data`
- [x] 3.3 Criar `auth-form.component` em `apps/frontend/src/modules/auth/components` suportando os fluxos de registrar e login, com todas as validações necessárias
- [x] 3.4 Ao sucesso, exibir o toaster de sucesso (`sonner`); no login correto, redirecionar para `/dashboard` (`useRouter`)
- [x] 3.5 Referenciar o `auth-form.component` na rota `(public)/join/page.tsx`
- [x] 3.6 NÃO criar proteção de rotas / route guard (fora de escopo — feature futura)

## 4. Verificação ponta a ponta

- [x] 4.1 `npm run build` e `npm run check-types` verdes em todo o monorepo
- [x] 4.2 Testes de domínio (Jest) passando para `modules/auth`
- [x] 4.3 Subir backend + frontend (`npm run dev`) e registrar um usuário pelo formulário `/join`, confirmando toaster de sucesso e persistência no banco
- [x] 4.4 Rodar os testes de integração `.http` do registro (sucesso, email duplicado, inválido)
