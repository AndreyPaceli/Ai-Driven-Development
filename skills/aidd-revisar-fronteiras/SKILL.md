---
name: aidd-revisar-fronteiras
description: Use depois de a IA implementar uma feature em monorepo modular (modules/, apps/, packages/shared), antes de arquivar a spec ou commitar, ou quando houver suspeita de regra de negócio no lugar errado, módulo importando outro, entidade anêmica, duplicação ou mensagem de erro fora do padrão.
---

# Revisar fronteiras da arquitetura

Teste verde prova que funciona, não que está no lugar certo. Aqui se confere o lugar. **Somente leitura**: relate e só corrija se pedirem.

## Regra central

A dependência aponta para dentro: `apps/` → `modules/` → `packages/shared`. Nunca o contrário, e nunca módulo → módulo.

Entre módulos passam só **id** e **dados copiados** (DTO). Quem liga um ao outro é o backend, implementando a query que o módulo consumidor declarou.

## Checagem automática

Na raiz do monorepo:

```bash
node <pasta-desta-skill>/scripts/checar-fronteiras.mjs
```

Aponta, em `modules/` e `packages/shared`: import de framework, import de `apps/` e import de outro módulo. Sai com código 1 se achar algo.

## Checagem por leitura

| Onde | Pergunta | Se falhar |
|---|---|---|
| Entidade | tem regra e comportamento ou só dados? | mover a regra para VO ou entidade |
| Use case | chama regras ou as implementa? | regra desce para VO → entidade → serviço de domínio, nessa preferência |
| Use case | busca, valida, decide, grava, e devolve `Result`? | reorganizar; não lançar exceção |
| Leitura | listagem usa query + DTO? | não reconstruir entidade para listar |
| Controller | só traduz HTTP e escolhe status? | mover lógica para dentro |
| Controller | id do usuário vem do token? | nunca do body |
| Erro | é código do início à borda? | tradução só no frontend |
| Agregado | existe um repositório por raiz? | remover repositório de entidade filha |
| Frontend | repete formatação ou componente já em shared? | reaproveitar |

Rigor: máximo em domínio e use case (testados), médio em controller e repositório, tolerante em componente visual.

## Saída

Lista por gravidade, cada item com `arquivo:linha`, o que viola e a correção. Termine dizendo o que não foi verificado.
