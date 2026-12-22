## Why

O caso de uso `CreateUserUseCase` foi implementado em `modules/auth/src/app/usecase/create-user.usecase.ts`, mas o padrão do projeto para casos de uso que orquestram múltiplos agregados (aqui, `user` e `password`) é a pasta `app/use-case` (kebab-case), como já usado nos templates da skill `module-aggregate` (`use-case/`, `*.use-case.ts`). O nome atual (`usecase`, sem hífen) diverge dessa convenção e cria inconsistência de nomenclatura dentro do próprio módulo `auth`, que já usa kebab-case em todo o resto (`*.entity.ts`, `*.repository.ts`, etc.).

## What Changes

- Renomear a pasta `modules/auth/src/app/usecase` para `modules/auth/src/app/use-case`.
- Renomear o arquivo `create-user.usecase.ts` para `create-user.use-case.ts` (mesma classe `CreateUserUseCase`, mesmo comportamento — só o nome do arquivo/pasta muda).
- Renomear o teste correspondente `modules/auth/test/app/create-user.usecase.test.ts` para `modules/auth/test/app/create-user.use-case.test.ts`.
- Atualizar os imports internos afetados (`modules/auth/src/app/index.ts`, `modules/auth/src/app/use-case/index.ts` e o import no arquivo de teste).
- Nenhuma mudança de comportamento, assinatura pública ou contrato de API: o pacote `@poupig/auth` continua exportando `CreateUserUseCase` pelo mesmo barrel (`modules/auth/src/index.ts`), então consumidores como `apps/backend/src/modules/auth/auth.controller.ts` (que importam de `@poupig/auth`, não do caminho interno) não precisam de alteração.

## Capabilities

### New Capabilities

<!-- Nenhuma. Este change não introduz nem altera comportamento observável — é uma reorganização de arquivos internos ao módulo `auth`. -->

### Modified Capabilities

<!-- Nenhuma. O requisito "Register a new user" (spec `user-registration`) e os demais requisitos dessa capability continuam satisfeitos sem alteração; nada no nível de spec muda, apenas a localização/nome do arquivo que implementa o use case. -->

## Impact

- **Domínio (`modules/auth`)**: move/renomeia `src/app/usecase/create-user.usecase.ts` → `src/app/use-case/create-user.use-case.ts` e atualiza os barrels (`src/app/index.ts`, `src/app/use-case/index.ts`).
- **Testes (`modules/auth/test`)**: move/renomeia `test/app/create-user.usecase.test.ts` → `test/app/create-user.use-case.test.ts` e ajusta o import do arquivo movido.
- **Backend/Frontend**: nenhum impacto — nada importa o caminho interno diretamente; todo consumo é via `@poupig/auth` (barrel do pacote).
- **Specs**: nenhuma spec nova ou alterada; a spec `user-registration` já existente permanece válida como está.
