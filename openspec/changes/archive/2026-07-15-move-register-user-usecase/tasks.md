## 1. Renomear o caso de uso

- [x] 1.1 Criar `modules/auth/src/app/use-case/create-user.use-case.ts` com o conteúdo exato de `modules/auth/src/app/usecase/create-user.usecase.ts` (mesma classe `CreateUserUseCase`, sem alterar lógica) e remover o arquivo/pasta antigos (`modules/auth/src/app/usecase/`)
- [x] 1.2 Criar `modules/auth/src/app/use-case/index.ts` reexportando `./create-user.use-case` (substituindo `modules/auth/src/app/usecase/index.ts`)
- [x] 1.3 Atualizar `modules/auth/src/app/index.ts` para reexportar `./use-case` (em vez de `./usecase`)

## 2. Renomear o teste correspondente

- [x] 2.1 Renomear `modules/auth/test/app/create-user.usecase.test.ts` para `modules/auth/test/app/create-user.use-case.test.ts`, ajustando o import para `../../src/app/use-case/create-user.use-case` (ou caminho equivalente já usado no arquivo)

## 3. Verificação

- [x] 3.1 Rodar `npm test` em `modules/auth` (Jest) e confirmar que os 20 testes continuam passando
- [x] 3.2 Rodar `npm run check-types` na raiz do monorepo e confirmar que fica verde
- [x] 3.3 Rodar `npm run build` na raiz do monorepo (garante que `@poupig/auth` compila e que `apps/backend` continua consumindo `CreateUserUseCase` via `@poupig/auth` sem erros)
- [x] 3.4 Conferir com `git status`/`grep -r "usecase" modules/auth/src modules/auth/test` que não sobrou nenhuma referência ao caminho/nome antigo (sem hífen)
