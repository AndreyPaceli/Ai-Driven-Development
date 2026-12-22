## Context

Terceira feature de cadastro sobre a fundação do Poupig, logo depois de `account-management` (contas). O módulo já foi scaffoldado (skill `config-new-module`) com o nome `credit-card` — pacote `@poupig/credit-card` em `modules/credit-card`, stub backend em `apps/backend/src/modules/credit-card` (`CreditCardController`, `CreditCardModule`, `CreditCardPrisma`), stub frontend em `apps/frontend/src/modules/credit-card`, rota inicial `/credit-card` e item de menu — mesma sequência usada para `account`. Esta mudança segue o mesmo padrão DDD já estabelecido: domínio puro (sem framework) em `modules/*`, `Result` para erros (sem exceções no domínio), infraestrutura (Prisma/Nest) em `apps/*`, VOs reutilizados de `@poupig/shared`.

O prompt de origem (`.docs/prompts/08-cadastro-cartao.md`) repete, quase palavra por palavra, as duas mesmas inconsistências já resolvidas em `account-management`: (1) a exclusão é descrita ora como soft delete via `deletedAt`, ora como campo `isActive`, e o texto chama o endpoint de "desativar cartão"; (2) o `save-card.use-case` (aqui, `save-credit-card.use-case`) diz que "o id sempre é informado", mas o endpoint de criação é descrito como "sem id". Este documento aplica diretamente as mesmas resoluções já validadas (ver Decisions), em vez de tratá-las como perguntas em aberto.

Além disso, depois de usar `account-management` na prática, o usuário pediu para trocar o botão "Desativar" (que duplicava a flag `isActive`) por uma exclusão permanente de verdade — decisão já incorporada ao `design.md`/spec de `account-management`. Esta entrega já nasce com esse desenho (ver Decisions), em vez de repetir o ciclo de "soft delete → usuário pede exclusão real → retrabalho".

**Nomenclatura**: o módulo de código é `credit-card` (`CreditCard` em PascalCase, `credit-card` em kebab-case para arquivos/rotas) — não `card`. A capability/change do OpenSpec continua se chamando `card-management` (nome do change, não do código).

## Goals / Non-Goals

**Goals:**

- Preencher o módulo `credit-card` (já scaffoldado) com o cadastro completo de negócio (mesma sequência usada para `account`).
- Modelar um único agregado `credit-card` (entidade `CreditCard`), validado por Value Objects já existentes (nenhum VO novo em `@poupig/shared`, exceto validações inline específicas do cartão que não têm VO genérico correspondente).
- Um único use case (`SaveCreditCardUseCase`) cobre criação e atualização, decidido pela existência prévia do cartão.
- `isActive` (ativar/desativar/reativar um cartão sem apagar) via `PUT`/`SaveCreditCardUseCase`; exclusão (`DELETE`) é permanente desde o início.
- Expor os 4 endpoints CRUD protegidos por JWT (`/credit-cards`), todos verificando posse.
- `FindCreditCardsByUserIdQuery` e `GET /credit-cards` são paginados desde o início, com `pageSize` máximo de 50 validado na API.
- Popular a base com cartões de exemplo (seed) e cobrir os 4 endpoints com testes de integração REST Client.
- Entregar listagem paginada (via `PaginationControls`) + formulário (criar/editar) no frontend, na rota `/credit-cards`, com item de menu ao lado de "Contas" no grupo "Cadastros" já existente.

**Non-Goals:**

- Qualquer regra de fatura, lançamento ou vínculo com transações/categorias: esta entrega cadastra apenas os dados descritivos do cartão.
- Cálculo de fatura atual/próxima com base em `closingDay`/`dueDay`: esses campos são apenas armazenados e validados (1–31), sem nenhuma lógica de cálculo de datas nesta entrega.
- Upload de ícone customizado: `icon` é apenas um identificador/nome (ex.: de um set do `lucide-react`), sem upload de arquivo.
- Máscara/validação de segurança de `lastFourDigits` além do formato (exatamente 4 dígitos numéricos) — não é o número completo do cartão, não há preocupação de PCI-DSS aqui.

## Decisions

- **Nome do módulo: `credit-card`, não `card`.** O scaffold (`config-new-module`) já foi gerado com esse nome (`@poupig/credit-card`, `CreditCardController`, `CreditCardModule`, `CreditCardPrisma`, rota `/credit-card`). Todo o domínio, backend e frontend desta entrega usam essa nomenclatura de forma consistente (`CreditCard`, `credit-card.*`, `/credit-cards`), mesmo o prompt de origem e a capability do OpenSpec (`card-management`) usando "cartão"/"card" em prosa.

- **Scaffold já existe — entrega de negócio preenche por cima.** Os stubs gerados (`credit-card.controller.ts`, `credit-card.prisma.ts`, `credit-card.module.ts`, dashboard vazio, rota `/credit-card`) são **substituídos**, não recriados do zero — mesmo tratamento dado a `account`.

- **`isActive` via `PUT`, exclusão (`DELETE`) permanente desde o início — mesma decisão final de `account-management`.** O prompt de origem descreve o `DELETE` como "desativar cartão (exclusão lógica)" e menciona `deletedAt` como exemplo de soft delete, mas a entidade só lista `isActive`. Em vez de implementar soft delete e depois trocar para exclusão física (como aconteceu com `account-management`, a pedido do usuário após o uso real da feature), esta entrega já nasce com a divisão final: `SaveCreditCardUseCase` aplica qualquer alteração de `isActive` (ativar/desativar/reativar) via `PUT`; `RemoveCreditCardUseCase` (chamado pelo `DELETE`) remove o registro permanentemente (`creditCardRepository.delete(id)`), disponível para cartões ativos e inativos. _Alternativa descartada:_ replicar o soft delete original do prompt e esperar o mesmo pedido de mudança depois — evitável já que o padrão final já está validado.

- **`SaveCreditCardUseCase` sempre recebe um `id`; o controller decide de onde ele vem — mesma reconciliação usada em `account`.** No `POST /credit-cards` (criação), o **controller** gera um novo `Id` (via `Id.create()`) antes de instanciar o use case — por isso o endpoint é "sem id" do ponto de vista do payload da API. No `PUT /credit-cards/:id` (atualização), o `id` vem do parâmetro de rota. Em ambos os casos, o use case recebe um `id` não-vazio e decide o fluxo (criar vs. atualizar) buscando esse id no repositório. **Importante (lição aplicada de `account-management`):** o controller do `PUT` deve checar explicitamente se o cartão existe **antes** de chamar `SaveCreditCardUseCase` e responder `404` se não existir — sem essa checagem, um `PUT` para um id inexistente cria silenciosamente um registro naquele id (bug real encontrado e corrigido em `account-management`, ver seu `tasks.md` item 4.4).

- **VOs reutilizados de `@poupig/shared`, quase nenhum VO novo.** `Id` para `id`/`userId`; `Text.create(value, { minLength: 1, maxLength: 120 })` para `name` (mesma configuração de `account`); `Description` (opcional) para `description`; `HexColor` (opcional) para `color`; `DayOfMonth` (já existe, valida inteiro 1–31) para `closingDay` e `dueDay`, ambos obrigatórios; `PositiveInteger` (opcional) para `limit` (valor em centavos, se informado deve ser positivo). `lastFourDigits` (opcional) não tem VO genérico equivalente (é um formato bem específico: exatamente 4 dígitos numéricos) — validado inline na entidade via um método privado (`tryCreateLastFourDigits`), no mesmo espírito da validação inline de `AccountType` em `account.entity.ts` (não é VO, é uma checagem de formato local). `brand` é o enum TypeScript `CreditCardBrand` (não é VO — conjunto fechado de valores, mapeado 1:1 para um enum do Prisma, mesmo tratamento de `AccountType`).

- **Erros de domínio seguindo o padrão `AccountErrors`:** `CreditCardErrors = { NOT_FOUND, FORBIDDEN, DUPLICATE_NAME }` em `modules/credit-card/src/credit-card/model/credit-card.errors.ts`.

- **Controller: repositório/query via DI do Nest, use case instanciado manualmente — mesmo padrão de `account.controller`/`auth.controller`.** `CreditCardController` injeta `CreditCardPrisma` (repositório + query) via construtor; cada método instancia `new SaveCreditCardUseCase(...)` ou `new RemoveCreditCardUseCase(...)` diretamente.

- **`GET /credit-cards` chama a query diretamente no controller, sem use case** — mesmo padrão CQRS de leitura de `account`.

- **`FindCreditCardsByUserIdQuery` é paginada desde o início, reaproveitando os contratos genéricos já existentes em `@poupig/shared` (`packages/shared/src/query/pagination.dto.ts`), que hoje não têm nenhum consumidor real.** Assinatura: `execute(userId: string, pagination: PaginatedInputDTO): Promise<Result<PaginatedResultDTO<CreditCardDTO>>>`, onde `PaginatedInputDTO = { page, pageSize }` e `PaginatedResultDTO<T> = { data: T[], meta: { page, pageSize, total, totalPages } }`. Diferente de `FindAccountsByUserIdQuery` (que retorna um array simples, sem paginação — decisão anterior de `account-management`, não revisada por esta mudança). _Alternativa descartada:_ manter `Promise<Result<CreditCardDTO[]>>` simples como em `account` — o pedido explícito desta mudança é que a consulta de cartões seja paginada; não retroagir em `account` mantém o escopo restrito ao que foi pedido.

- **Limite de `pageSize` = 50, validado na API (controller), não no domínio.** `GET /credit-cards` aceita `page`/`pageSize` via query string (`?page=1&pageSize=20`). O controller faz o parse e a validação manual (mesmo estilo do resto do projeto — sem `class-validator`/DTO com decorators, que não é usado em nenhum controller existente): `page` padrão `1` (mínimo `1`); `pageSize` padrão `20`, mínimo `1`, **máximo `50`** — qualquer valor de `pageSize` acima de 50 é rejeitado com `400 Bad Request` (`BadRequestException`) antes de chamar a query. `CreditCardPrisma` (infraestrutura) recebe `page`/`pageSize` já validados e faz `skip`/`take` no Prisma (`findMany` + `count` para o total). _Alternativa descartada:_ silenciosamente limitar (clamp) `pageSize` para 50 em vez de rejeitar — o pedido é explícito por "validação para evitar", ou seja, um erro visível ao cliente, não um comportamento silencioso que mascara o problema.

- **Frontend: paginação via o componente compartilhado `PaginationControls`** (`shared/components/ui/pagination-controls.tsx`, já existente, hoje sem nenhum consumidor). `credit-card-list.component` recebe `page`/`totalPages`/`totalItems` e um `onPageChange`; o hook de listagem (`use-credit-card-list.hook.ts`) mantém o estado de página atual e refaz a busca (`listCreditCards({ page, pageSize })`) a cada mudança de página, resetando para a página 1 sempre que a lista for atualizada após criar/editar/excluir (evita ficar numa página que deixou de existir).

- **Prisma: model `CreditCard` com `userId` referenciando `User`.** Enum `CreditCardBrand` mapeado como enum nativo do Prisma. Migration criada e executada manualmente.

- **Seed data-driven:** `apps/backend/prisma/seed/data/credit-cards.json` (ao menos 5 cartões, cobrindo múltiplas bandeiras de `CreditCardBrand`, vinculados a `usuario@formacao.dev`) consumido pelo seed técnico em `prisma/seed/main.ts`.

- **Frontend: reaproveita os componentes já criados para `account`.** `ColorInput`, `IconCombobox`, `IconColorBadge` (badge de ícone com contraste automático sobre a cor de fundo), `DeleteConfirmationDialog` e `form-section-layout` são reutilizados diretamente — nenhum componente novo de UI genérico é necessário. `credit-card-form.component` segue a mesma estrutura de `account-form.component`: campo `isActive` só no fluxo de edição, botão de excluir disponível para cartões ativos e inativos, com confirmação obrigatória (`confirmWord="excluir"`).

- **Rota final `/credit-cards` (plural), substituindo a rota stub `/credit-card` (singular) gerada pelo scaffold** — mesmo padrão de `account` (`/account` → `/accounts`).

- **Menu: item "Cartões" na mesma seção "Cadastros" de `account-management`, não uma seção nova.** Diferente de `account-management` (que criou a seção "Cadastros" do zero), esta entrega apenas adiciona um item à seção já existente, ao lado de "Contas" — não há necessidade de nova estrutura de menu. O label do menu continua em português ("Cartões"); é a nomenclatura de código (`credit-card`) que muda, não o texto exibido ao usuário.

## Risks / Trade-offs

- **[Nome do módulo (`credit-card`) diverge do nome da capability/change no OpenSpec (`card-management`)]** → pode gerar confusão ao ler os artefatos depois. Mitigação: este documento deixa a distinção explícita logo no início (Context) e reforça em cada Decision relevante.
- **[Reaproveitar componentes de UI genéricos de `account`]** → acopla `credit-card` a decisões de implementação de `account` (ex.: se `IconColorBadge` mudar de assinatura, `credit-card` precisa acompanhar). Aceito conscientemente: esses componentes já são `shared/components/ui/*`, feitos para reuso entre módulos — é exatamente o caso de uso pretendido.
- **[`lastFourDigits` sem VO compartilhado]** → validação inline específica da entidade, não reutilizável por outro módulo que precise do mesmo formato. Aceito: não há outro caso de uso conhecido no momento para justificar um VO genérico em `@poupig/shared`.
- **[`FindCreditCardsByUserIdQuery` paginada diverge de `FindAccountsByUserIdQuery` (não paginada)]** → duas queries de listagem por usuário com contratos diferentes no mesmo produto. Aceito nesta entrega, já que o pedido de paginação foi específico para cartões; se o padrão se confirmar útil, paginar `account` também fica como um follow-up separado (fora do escopo desta mudança).
- **[`CreditCardPrisma` primeiro consumidor real de `PaginatedInputDTO`/`PaginatedResultDTO` e o frontend primeiro consumidor de `PaginationControls`]** → sem precedente de uso no código para validar a integração ponta a ponta. Mitigação: cobrir com teste de domínio (contagem/`totalPages` corretos) e verificação manual na UI (trocar de página, criar/excluir e confirmar que a paginação se ajusta).
- **[Exclusão permanente desde o início, sem soft delete intermediário]** → se o usuário quiser um histórico de cartões excluídos no futuro (ex.: para consistência com lançamentos antigos que referenciem um cartão), a exclusão física não permite recuperação. Mitigação: `isActive = false` (via edição) continua disponível para "arquivar" um cartão sem apagar — a exclusão é uma ação explícita e separada, com confirmação textual.

## Migration Plan

Executar em **três subagentes com contexto limpo** (ordem sequencial; cada um usa as skills indicadas):

1. **Negócio** (`modules/credit-card`, já scaffoldado): entidade `CreditCard` e VOs (`module-entity`), erros de domínio, repositório e query (`module-repository`, `module-query-cqrs`), DTO (`module-dto`), `SaveCreditCardUseCase` e `RemoveCreditCardUseCase` (`module-use-case`).
2. **Backend** (`apps/backend`): mapeamento Prisma de `CreditCard` + enum `CreditCardBrand` (skill `backend-prisma-data`), migration, `CreditCardPrisma` (substitui o stub do scaffold), atualização de `credit-card.controller` com os 4 endpoints em `/credit-cards` (incluindo a checagem de existência no `PUT` antes de chamar o use case), seed (`credit-cards.json` + execução), testes de integração `.http`.
3. **Frontend** (`apps/frontend`): `credit-card-list.component` e `credit-card-form.component` (skill `frontend-form-schema` para o schema, reaproveitando `ColorInput`/`IconCombobox`/`IconColorBadge`/`DeleteConfirmationDialog`), camada `data` (API/estado/hooks), `credit-cards.page.tsx` na rota `/credit-cards` (substitui a rota stub `/credit-card`), item "Cartões" adicionado à seção "Cadastros" existente em `layout.tsx`.

Pré-requisitos operacionais: Postgres no ar, `npx prisma generate` após instalar dependências, sessão autenticada (via `auth-login`, já implementado) para testar os endpoints protegidos.

## Open Questions

- Nenhuma pendente — as ambiguidades do prompt de origem já foram resolvidas diretamente nas Decisions acima, aplicando o precedente de `account-management`, e o nome do módulo já foi confirmado como `credit-card` pelo scaffold existente.
