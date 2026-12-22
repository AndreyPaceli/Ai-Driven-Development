## Context

Segunda feature de negócio sobre a fundação do Poupig (a primeira foi `user-registration`). O módulo `account` já foi scaffoldado pela skill `config-new-module` (domínio em `modules/account`, backend em `apps/backend/src/modules/account` com um controller/provider/module stub, frontend em `apps/frontend/src/modules/account` com um dashboard vazio, rota `/account` e item de menu "Contas"). Esta mudança preenche esse esqueleto com o cadastro completo de contas (criar, listar, editar, desativar), respeitando a mesma arquitetura DDD usada em `user-registration`: domínio puro (sem framework) em `modules/*`, `Result` para erros (sem exceções no domínio), infraestrutura (Prisma/Nest) em `apps/*`, VOs reutilizados de `@poupig/shared`.

O prompt de origem (`.docs/prompts/07-cadastro-conta.md`) contém duas inconsistências que este documento resolve explicitamente (ver Decisions): (1) a exclusão é descrita ora como soft delete via `deletedAt`, ora como campo `isActive` — o próprio texto chama o endpoint de "desativar conta"; (2) o `save-account.use-case` diz que "o id sempre é informado", mas o endpoint de criação é descrito como "sem id".

## Goals / Non-Goals

**Goals:**

- Modelar um único agregado `account`, mais simples que `user`/`password` (que precisou de dois agregados e transação): uma entidade, validada por Value Objects já existentes.
- Um único use case (`SaveAccountUseCase`) cobre criação e atualização, decidido pela existência prévia da conta.
- Expor os 4 endpoints CRUD protegidos por JWT, todos verificando posse (a conta pertence ao usuário autenticado).
- Popular a base com contas de exemplo (seed) e cobrir os 4 endpoints com testes de integração REST Client.
- Entregar listagem + formulário (criar/editar) no frontend, na rota `/accounts`, com um grupo de menu "Cadastros" preparado para acomodar futuros módulos de cadastro.

**Non-Goals:**

- Qualquer regra de saldo, lançamento ou vínculo com categorias/transações: esta entrega cadastra apenas os dados descritivos da conta.
- Upload de ícone customizado: `icon` é apenas um identificador/nome (ex.: de um set do `lucide-react`), sem upload de arquivo.

> Atualização pós-entrega: a versão original desta entrega tratava `DELETE /accounts/:id` como desativação lógica (`isActive = false`) e listava "exclusão física" e "reativar via endpoint dedicado" como não-goals. Após o uso real da feature, ficou claro que o botão "Desativar" e a flag "Conta ativa" no formulário de edição faziam exatamente a mesma coisa — redundante. A decisão final (ver Decisions) é: `isActive` (ativar/desativar/reativar) é tratado inteiramente pelo fluxo de atualização (`PUT`, via `SaveAccountUseCase`); `DELETE /accounts/:id` passou a ser exclusão física de verdade (`RemoveAccountUseCase`), disponível para contas ativas e inativas. Reativar uma conta já não é mais non-goal — acontece via `PUT` com `isActive: true`.

## Decisions

- **Um agregado só (`account`), sem sub-agregados.** Diferente de `user`/`password`, não há necessidade de separar dados sensíveis — todos os atributos (nome, tipo, descrição, número, agência, instituição, cor, ícone, `isActive`) pertencem à mesma entidade e ao mesmo ciclo de vida. _Alternativa descartada:_ separar dados "sensíveis" (número/agência) em um VO complexo — desnecessário, são strings opcionais simples.

- **Desativação lógica via `isActive = false`, não `deletedAt`.** O prompt de origem menciona `deletedAt` como exemplo, mas a entidade só lista `isActive` (padrão `true`). Resolvido a favor de `isActive`: mais simples, já está na lista de atributos, e contas desativadas continuam existindo para consistência histórica (ex.: uma transação futura pode referenciar uma conta desativada). `GET /accounts` retorna também as contas com `isActive = false` (o frontend decide como exibir/filtrar); não é escopo desta entrega adicionar um filtro de query string. _Alternativa descartada:_ campo `deletedAt` adicional — redundante com `isActive` para o mesmo propósito nesta entrega.

- **`DELETE /accounts/:id` é exclusão física (hard delete), não desativação.** Decisão revisada após a entrega inicial: o endpoint `DELETE` originalmente fazia desativação lógica (`isActive = false`) via `DeleteAccountUseCase`, mas isso duplicava exatamente o que o campo "Conta ativa" do formulário de edição já fazia via `PUT`/`SaveAccountUseCase` — duas ações de UI para o mesmo efeito. Resolvido separando as responsabilidades: `isActive` (ativar/desativar/reativar) é sempre via `PUT`; `DELETE` agora remove o registro permanentemente (`RemoveAccountUseCase`, chamando `accountRepository.delete(id)` — método que já existia na infraestrutura Prisma, implementado desde o início mas não utilizado por nenhum use case). Disponível tanto para contas ativas quanto inativas, já que é uma ação independente do status. _Alternativa descartada:_ manter `DELETE` como desativação e não expor exclusão física — mantém a redundância de UI que motivou esta revisão.

- **`SaveAccountUseCase` sempre recebe um `id`; o controller decide de onde ele vem.** Reconciliação da contradição do prompt: no `POST /accounts` (criação), o **controller** gera um novo `Id` (via `Id.create()` de `@poupig/shared`, mesmo padrão de `Id` usado em `user`/`password`) antes de instanciar o use case — por isso o endpoint é "sem id" do ponto de vista do payload da API (o cliente nunca envia/escolhe o id). No `PUT /accounts/:id` (atualização), o `id` vem do parâmetro de rota. Em ambos os casos, o use case recebe um `id` não-vazio e decide o fluxo (criar vs. atualizar) buscando esse id no repositório — por isso "o id sempre é informado" ao use case. _Alternativa descartada:_ dois use cases separados (`create-account`/`update-account`) — o prompt pede explicitamente um único use case decidido pela busca; manter essa decisão original.

- **VOs reutilizados de `@poupig/shared`, nenhum VO novo.** `Id` para `id`/`userId`; `Text.create(value, { minLength: 1, maxLength: 120 })` para `name` (não usar `Alias`, que é slug kebab-case — errado para "Conta Corrente Nubank"; não usar `ShortDescription`, cujo mínimo de 15 caracteres rejeitaria nomes curtos como "Caixa"); `Description` (min 20 / max 2000, já pronta) para `description` opcional; `HexColor` (já existe) para `color` opcional. `accountNumber`, `agency` e `financialInstitution` são strings simples opcionais (sem VO — não há regra de formato conhecida a validar) armazenadas diretamente na entidade. `type` é o enum TypeScript `AccountType` (não é VO — conjunto fechado de valores, mapeado 1:1 para um enum do Prisma).

- **Erros de domínio seguindo o padrão `UserErrors`:** `AccountErrors = { NOT_FOUND, FORBIDDEN, DUPLICATE_NAME }` em `modules/account/src/account/model/account.errors.ts`. `FORBIDDEN` é usado quando a conta existe mas não pertence ao usuário autenticado (fluxo novo em relação a `user-registration`, que não tinha checagem de posse).

- **Controller: repositório/query via DI do Nest, use case instanciado manualmente — mesmo padrão real do `auth.controller`.** Inspecionado o código atual: `AuthController` já injeta `UserPrisma`/`PasswordPrisma`/`BcryptPasswordCryptoProvider` pelo construtor (DI normal do Nest), mas instancia `new CreateUserUseCase(...)` manualmente dentro do método `register`. `AccountController` replica exatamente isso: `AccountPrisma` (repositório + query) é injetado via construtor; cada método do controller faz `new SaveAccountUseCase(this.accountRepository)` ou `new DeleteAccountUseCase(this.accountRepository)` diretamente. Mantém consistência entre os dois únicos módulos de negócio existentes até agora. _Alternativa descartada:_ registrar os use cases como providers do Nest — divergiria do precedente já estabelecido em `auth.controller` sem motivo novo.

- **`GET /accounts` chama a query diretamente no controller, sem use case** — mesmo padrão CQRS de leitura descrito em `openspec/project.md` (leitura via `*.query.ts`, sem passar por caso de uso).

- **Prisma: model `Account` com `userId` referenciando `User`.** Definido em `apps/backend/prisma/models/account.model.prisma` (schema modular por domínio, mesmo padrão de `auth.model.prisma`). Enum `AccountType` mapeado como enum nativo do Prisma. Migration criada e executada manualmente (Postgres via `docker compose`), pois o projeto não roda migrations automaticamente.

- **Seed data-driven:** `apps/backend/prisma/seed/data/accounts.json` (ao menos 5 contas, cobrindo os 5 valores de `AccountType`, vinculadas a `usuario@formacao.dev`) consumido pelo seed técnico em `prisma/seed/main.ts` — mesmo padrão do seed de usuários.

- **Frontend: formulário sem modal, usando `form-section-layout`.** `account-form.component` cobre criação e edição; o campo `isActive` só aparece no fluxo de edição (não faz sentido desativar uma conta que ainda não existe). Schema de validação em `modules/account/data/account.schema.ts` com o validador compartilhado (`v`), mesmo padrão de `frontend-form-schema`. Rota muda de `/account` (gerada pelo scaffold) para `/accounts` (plural, consistente com a lista) — o arquivo de rota antigo é removido/substituído.

- **Menu: item "Contas" passa a ficar sob um grupo "Cadastros".** O scaffold criou o item na primeira seção (`Navegação`). Esta mudança adiciona uma nova seção `cadastros` (`label: 'Cadastros'`) em `NAVIGATION_SECTIONS` e move o item de `Contas` para lá, com `href: '/accounts'` — preparando o menu para os próximos módulos de cadastro (categorias, cartões, etc.), conforme pedido explícito no prompt de origem.

## Risks / Trade-offs

- **[Menu muda de estrutura (nova seção "Cadastros")]** → risco de a skill `config-new-module` (usada em módulos futuros) não saber inserir itens na seção certa automaticamente, já que ela hoje sempre anexa à primeira seção. Mitigação: este é um ajuste manual único nesta entrega; se o padrão "Cadastros" se confirmar, atualizar a skill depois é um follow-up separado, fora do escopo aqui.
- **[Rota muda de `/account` para `/accounts`]** → o scaffold já criou `/account`; é preciso remover o `page.tsx` antigo (e o diretório) para não deixar rota morta. Mitigação: tarefa explícita em tasks.md.
- **[`isActive = false` mantém a conta legível para todo `GET /accounts`]** → sem filtro, o frontend precisa distinguir visualmente contas desativadas (ou o usuário verá contas "excluídas" na lista). Mitigação: o `account-list.component` deve indicar visualmente `isActive = false` (ex.: badge "Inativa"); adicionar filtro de query string fica como Open Question.
- **[Controller com use case instanciado manualmente]** → mesmo trade-off já aceito em `user-registration` (foge da DI do Nest, dificulta troar implementação/testar o controller isoladamente). Mitigado pelos testes de integração REST Client, como no auth.
- **[Strings livres sem VO para `accountNumber`/`agency`/`financialInstitution`]** → sem validação de formato, dados inconsistentes podem ser salvos (ex.: número de conta com caracteres inválidos). Aceito conscientemente: não há regra de formato conhecida/pedida; se surgir necessidade futura (ex.: validar por banco), criar VO dedicado depois.

## Migration Plan

Executar em **três subagentes com contexto limpo** (ordem sequencial; cada um usa as skills indicadas), mesmo padrão de `user-registration`:

1. **Negócio** (`modules/account`): entidade e VOs da conta (skill `module-entity`), erros de domínio, repositório e query (`module-repository`, `module-query-cqrs`), DTO (`module-dto`), `SaveAccountUseCase` e `DeleteAccountUseCase` (`module-use-case`).
2. **Backend** (`apps/backend`): mapeamento Prisma de `Account` + enum `AccountType` (skill `backend-prisma-data`), migration, `AccountPrisma` (substitui o stub do scaffold), atualização de `account.controller` com os 4 endpoints, seed (`accounts.json` + execução), testes de integração `.http`.
3. **Frontend** (`apps/frontend`): `account-list.component` e `account-form.component` (skill `frontend-form-schema` para o schema), camada `data` (API/estado/hooks), `accounts.page.tsx` na rota `/accounts` (substitui `/account`), atualização do menu (`layout.tsx`) com o grupo "Cadastros".

Pré-requisitos operacionais: Postgres no ar (`docker compose up -d postgres` em `apps/backend`, ou `npm run setup`), `npx prisma generate` após instalar dependências. Rollback: a tabela `Account` pode ser removida via migration reversa; o seed é idempotente-friendly (recriar base limpa).

## Open Questions

- Filtro de `isActive` em `GET /accounts` (ex.: `?includeInactive=true`) — assumido **fora de escopo** nesta entrega; o endpoint sempre retorna todas as contas do usuário.
- Validação de formato de `accountNumber`/`agency` (ex.: por instituição financeira) — assumido **sem validação de formato** nesta entrega, campos livres.
- Se/quando reativar uma conta desativada será necessário, ou se `PUT /accounts/:id` já cobre isso implicitamente (o form de edição pode alternar `isActive` de volta para `true`) — assumido que **`PUT` já cobre reativação** (o campo `isActive` é editável no fluxo de atualização), sem endpoint dedicado.
