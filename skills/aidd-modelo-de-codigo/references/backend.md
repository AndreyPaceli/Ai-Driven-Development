# Domínio e backend

## Domínio

- **VO**: `tryCreate(valor, config?)` devolve `Result`; `create` lança e serve só para seed, constante e teste. Um código por regra. Procure em `packages/shared/src/vo` antes de criar. Metadado de erro não leva dado pessoal.
- **Entidade**: construtor privado, `tryCreate` com `Result.combine`, sem setter. Grava o valor já normalizado. Mudança é `cloneWith` ou método com nome do negócio.
- `cloneWith` com `Date`: confira o `deepMerge` do shared. Se ele trata `Date` como objeto, a alteração se perde em silêncio; corrija o shared ou recrie com `tryCreate`.
- **Erros**: `export const XErrors = { NOT_FOUND: 'X_NOT_FOUND', ... } as const`. Texto só no frontend.
- **Contrato do repositório**: `findById` sem registro → `fail(NOT_FOUND)`. Falha de banco → `fail` com outro código. Quem chama distingue pelo código.

```ts
const existing = await this.repository.findById(data.id);
if (existing.isOk) return this.update(existing.instance, data);
if (!existing.errors!.includes(XErrors.NOT_FOUND)) return existing.withFail;
return this.create(data);
```

Use o mesmo corte na busca de nome duplicado. Crie ou clone a entidade **antes** dessa busca e procure por `entity.name`.

- Código assíncrono usa `Result.tryAsync`; `Result.try(async ...)` dá sempre sucesso.
- Id obrigatório de fora (`userId`, chaves estrangeiras): recuse vazio antes e só então `Id.tryCreate`. Confira se um `Id.required` do shared devolve `Result` ou lança quando o id é malformado.
- `Result.ok(undefined).instance` é `null`, não `undefined`: cuidado em campo opcional.
- Testes: `makeSut()`, repositório em memória em `test/mock`, um caso para cada erro, dono errado, `findById` que falha e busca de duplicado que falha.

## Raiz com filhos

Pergunta de corte: algum fluxo grava um filho sem a raiz? Se não:

- Um repositório, da raiz. `PUT` recebe a lista completa; `order` sai da posição.
- `id` conhecido → atualiza; sem `id` → novo; `id` desconhecido → recusa; ausente da lista → removido.
- `id` repetido na lista: recusa. Lista ausente no `PUT`: recusa ou mantém a atual, decidido e testado; ausente nunca apaga tudo.
- Índice único em nome ou ordem do filho quebra quando dois trocam de lugar no mesmo salvamento. Valide na raiz.
- Gravação em uma transação. O `upsert` do filho fica aninhado no pai, para não alcançar filho alheio.
- Outro módulo aponta para o filho? Decida antes entre desativar e apagar: apagar pode zerar o histórico.

## Vínculo com outro módulo

O módulo que precisa declara a pergunta (`accountBelongsToUser(id, userId)`); o adapter do backend responde. Módulo não importa módulo. Entre eles passam id, DTO copiado e nada mais.

## Prisma

- Um arquivo por model, uuid, tabela no plural, `@map` em snake_case, `@@unique([userId, name])`.
- Opcional vazio grava `null`, para o usuário conseguir limpar.
- `createdAt` e `updatedAt` ficam com o banco no `update`.
- Traduza violações dentro do adapter, antes de virar texto:

```ts
async create(x: X, tx?: TransactionContext): Promise<Result<void>> {
  try {
    await this.client(tx).x.create({ data: this.toCreate(x) });
    return Result.ok();
  } catch (error) {
    return Result.fail(this.toErrorCode(error, { P2002: XErrors.DUPLICATE_NAME }));
  }
}

private toErrorCode(error: unknown, known: Record<string, string> = {}): string {
  const code = (error as { code?: string })?.code;
  if (code && known[code]) return known[code];
  this.logger.error(error);
  return 'DATABASE_ERROR';
}
```

Cada operação declara só o que ela pode provocar, porque o mesmo código muda de sentido:

| Operação | Mapa |
|---|---|
| criar | `P2002` nome duplicado |
| atualizar | `P2002` nome duplicado; `P2025` não encontrado |
| excluir | `P2003` em uso; `P2025` não encontrado |
| ler | vazio |

Mais de um índice único na tabela: descubra qual foi violado. Com `@prisma/adapter-pg` (Prisma 7) as colunas ficam em `error.meta.driverAdapterError.cause.constraint.fields`; no motor antigo, em `error.meta.target`. Confira na versão instalada.

- Registro do banco que não passa na entidade (`toDomain` falhou) é dado corrompido: log e `DATABASE_ERROR`, nunca o código de validação, que viraria 400.
- Dinheiro em centavos num `Int` vai até 2147483647 (cerca de R$ 21 milhões). A entidade recusa acima disso, ou use `BigInt`.

- Lista: `skip/take` com `count`, ordem com desempate por `id`, filtro pelo dono.
- Seed idempotente e com dados que passam nas regras da entidade.

## Controller

- Campo a campo, `userId` do token. `POST` 201, `PUT` 404 se não existe (avise o use case que é edição, para ele não criar se o registro sumir no meio), `DELETE` 204, `pageSize` com teto.
- O corpo chega sem validação de tipo, e VO que recebe número no lugar de texto devolve a mensagem de um `TypeError` como se fosse código. A entidade confere `typeof` antes de criar cada VO; o controller confere antes de `.trim()`. Data: exija `AAAA-MM-DD` por inteiro, porque há VO que aceita `2027`.
- `:id` que não é uuid responde 404 sem ir ao banco.
- Catálogo explícito nas duas pontas. O que não está em nenhuma lista vira 500:

```ts
private toHttpException(result: Result<unknown>): Error {
  const errors = result.errors ?? [];
  if (errors.includes(XErrors.NOT_FOUND)) return new NotFoundException(errors);
  if (errors.includes(XErrors.FORBIDDEN)) return new ForbiddenException(errors);
  if (errors.some((e) => e === XErrors.DUPLICATE_NAME || e === XErrors.IN_USE)) return new ConflictException(errors);
  if (errors.length && errors.every((e) => VALIDATION_ERRORS.has(e))) return new BadRequestException(errors);
  this.logger.error(errors);
  return new InternalServerErrorException(['DEFAULT_API_ERROR']);
}
```

`VALIDATION_ERRORS` reúne os códigos da entidade e dos VOs que ela usa; um teste percorre cada regra e confere que o código está lá. Use como genérico o código que o frontend já traduz (no Poupig, `DEFAULT_API_ERROR`).

- Autenticação é padrão global; rota pública é a exceção marcada. Confira se `APP_GUARD` continua registrado depois de rodar skill `config-*`.
