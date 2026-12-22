---
name: aidd-executar-spec
description: Use ao implementar, executar, aplicar ou retomar uma spec, change do OpenSpec ou tasks.md com caixas de seleção, inclusive ao delegar as etapas para subagentes, e quando o usuário perguntar se uma spec está realmente concluída ou pode ser arquivada.
---

# Executar uma spec com evidência

Marcado sem evidência é igual a não feito. Com OpenSpec, use junto com `openspec-apply-change`; aqui estão as regras de qualidade.

## Antes

1. Leia objetivo, contexto, decisões e todas as tarefas.
2. Rode build e testes **antes** de mexer. Se já estiver quebrado, avise: corrija primeiro ou registre a linha de base.
3. Busque no projeto cada skill, arquivo, rota, classe e função que a spec diz que já existe. Não achou? Peça pequena e de comportamento óbvio: crie o mínimo e registre `Desvio:`. Muda regra de negócio, ou é um módulo inteiro: pergunte antes de começar.

## Durante

- Na ordem. Negócio, backend e frontend em subagentes separados e em sequência, contexto limpo em cada um.
- Use a skill indicada na tarefa como caminho principal.
- Ao concluir, marque e escreva a evidência logo abaixo:

```markdown
- [x] 2.4 Criar os endpoints de categoria (skill: backend-controller)
  > AAAA-MM-DD HH:MM. `npm test -w @app/category`: 22 passed. Com token real: criar 201, nome repetido 409, id inexistente 404.
  > Desvio: PUT checa existência antes do use case, para não criar sem querer.
```

- Evidência é comando mais resultado colado da ferramenta; a hora vem do relógio, ao terminar cada tarefa.
- Precisa de navegador? Tente primeiro com as ferramentas que você tem. Depende de uma pessoa ou de ambiente que não há? Use `- [~]` com o que falta conferir. Não conta como concluída.
- Não apague nem reescreva tarefa. Impossível? Deixe desmarcada com o motivo.
- Ao fim de cada área: build, tipos e testes, os que o projeto tiver; diga quais não existem. Vermelho não passa para a próxima.
- A mesma falha 3 vezes: pare, descreva causa provável e opções.

## Brief de cada subagente

Inclua: área e números das tarefas; pastas que **pode** alterar; o que já ficou pronto; comandos de verificação; e este limite:

> Trabalhe só nas pastas indicadas. Se o ambiente falhar (Docker, banco, porta, instalação), pare e relate. Não mate processos que você não iniciou nem crie ou altere arquivos fora do projeto, nem temporários. Escreva a evidência de cada tarefa ao concluí-la.

## Verificar

| Área | Prova mínima |
|---|---|
| Negócio (código: `aidd-modelo-de-codigo`) | testes de entidade e use case, sucesso e cada erro |
| Backend | chamadas reais a cada endpoint, incluindo erro e sem token |
| Frontend | navegador: criar, listar, editar, excluir e recarregar |
| Arquitetura | `aidd-revisar-fronteiras`, se o projeto tem módulos em `modules/` |

Quem implementa tende a aprovar o próprio trabalho: em spec grande, um subagente separado, sem o histórico, faz a verificação. Confira você o resultado dele antes de repetir.

## Encerrar

Só arquive com tudo marcado `[x]`, evidência presente e confirmação do usuário. Sobrou tarefa, `[~]` ou falta evidência: diga quais.

Arquivar é conciliar. Antes de mover:

1. Leve cada `Desvio:` para a spec permanente (`openspec/specs/`; sem OpenSpec, `specs/<assunto>.md`), que deve descrever o que o código faz hoje.
2. Tire dela o que era instrução do dia ("não usar o navegador", "registrar evidência").
3. Preencha o `Purpose`; o OpenSpec deixa "TBD".
4. Sem OpenSpec, mova a pasta para `specs/archive/AAAAMMDDHHMMSS-nome/`.

Correção que apareceu aqui e apareceria de novo: ajuste a **skill** que gerou o erro, não só o código.
