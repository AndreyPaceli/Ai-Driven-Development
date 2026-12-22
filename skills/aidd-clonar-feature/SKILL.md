---
name: aidd-clonar-feature
description: Use quando o usuário pedir uma feature "igual", "parecida" ou "no mesmo padrão" de outra já pronta no projeto, um novo cadastro ou CRUD com specs arquivadas disponíveis, ou para replicar algo (paginação, filtro, exclusão) de um módulo para outro.
---

# Clonar uma feature pronta

Feature entregue e corrigida é o melhor template. O que quase sempre se perde na cópia são as **diferenças** e as **correções feitas depois**.

## Passos

1. **Ache a referência.** Specs em `openspec/changes/archive/` ou `specs/archive/`, e o código atual do módulo.
2. **Código vence spec.** Procure correções posteriores: changes arquivadas depois, `git log` e mudanças não commitadas, evidências e desvios anotados nas tarefas. Copie a versão corrigida.
3. **Monte a tabela de diferenças** (abaixo) e coloque-a no topo da entrega, seguida das decisões que você tomou. Só pare para esperar resposta se uma diferença mudar a estrutura do agregado e não houver desenho nem pista no projeto.
4. **Escreva a spec** com o contrato de `aidd-escrever-spec`, apontando os arquivos da referência em vez de descrever tudo de novo. O desenho existente ou a tabela preenchida valem como modelagem.
5. **Divida se crescer.** Negócio, backend e frontend podem ser três specs; cada uma só começa com a anterior concluída.

## Tabela de diferenças (obrigatória)

| Aspecto | Referência | Nova | Efeito nas tarefas |
|---|---|---|---|
| Nome: módulo, pasta, rota, tabela, singular/plural | | | |
| Estrutura do agregado | | | |
| Atributos e validações | | | |
| Regras e códigos de erro | | | |
| Leituras: lista, árvore, paginação, ordem | | | |
| Exclusão: física, lógica, com vínculos | | | |
| Tela | | | |
| **Correções herdadas** (spec original → como está hoje) | | | |

Linha sem diferença: escreva "igual". Linha em que você não sabe: vire pergunta com recomendação.

## Cuidados

- Entidade com filhos não é o mesmo CRUD com um campo a mais: muda repositório, transação, tela e exclusão.
- Decida singular/plural uma vez, na tabela, e use igual em todas as camadas.
- Buscar restos do nome antigo no final: `grep -rni "<nome-da-referencia>" <pastas novas>`.
- Trecho idêntico pela terceira vez: levar para shared ou virar skill (`aidd-criar-skills-do-projeto`).
