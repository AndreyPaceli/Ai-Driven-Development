---
name: aidd-escrever-spec
description: Use quando o usuário quiser transformar uma ideia ou modelagem em PRD, especificação, spec, proposta ou change do OpenSpec, quebrar uma feature em tarefas, escrever o prompt de uma feature em .docs/prompts, ou praticar Spec Driven Development (SDD).
---

# Escrever PRD e spec

**PRD** = o quê, por quê, para quem; sem tecnologia. **Spec** = como, em tarefas verificáveis. O PRD alimenta a spec. Mudança pequena em sistema existente dispensa PRD.

## Passos

1. Leia o contexto do projeto (`openspec/project.md`, `.docs/`, memória) e as skills disponíveis em `.claude/skills`.
2. Já existe outra feature do mesmo tipo (cadastro igual a cadastro)? Comece por `aidd-clonar-feature`; ela volta para cá na hora de escrever.
3. Senão, módulo novo sem modelagem aprovada: use antes `aidd-modelar-dominio`.
4. PRD, se couber: `references/template-prd.md`.
5. Spec:
   - projeto com pasta `openspec/`: escreva o prompt com as seções de `references/template-spec.md`, trocando a linha "Local" pelo nome da change em kebab-case, sem começar por número. Salve onde o projeto guarda prompts (`.docs/prompts/`). Só chame `openspec-propose` se pediram a change, não apenas o prompt.
   - sem OpenSpec: `references/template-spec.md` como está.
   - pediram só para ver: entregue na conversa e diga que nada foi gravado.
6. Mostre o resumo, as decisões tomadas e o que ficou de fora. Não implemente sem aprovação.

## Duas seções obrigatórias no documento

Quem executa começa com contexto limpo: o que ficar só na conversa se perde.

1. **Contexto verificado no código**: o que você conferiu que existe hoje, com caminho; o que é suposição leva `(confirmar)`; dívida conhecida que não é para corrigir agora. Pré-requisito que não está no código: escreva "se não existir, pare e avise".
2. **Decisões**: uma linha por escolha que mudaria o resultado.

| Decisão | Alternativa descartada | Motivo |
|---|---|---|
| Compra no cartão conta no mês da compra (confirmar) | mês do vencimento da fatura | fatura está fora do escopo |

Assunto grande vira várias specs, uma por entrega que dá para ver funcionando: cadastro → tela de consulta → massa de dados → próximo agregado → relatórios. Change arquivada não se edita; correção entra na próxima.

## Contrato de cada tarefa

`verbo + artefato + caminho + regra que não é óbvia (skill: nome)`

> Criar a query paginada `FindCategoriesByUserIdQuery` em `modules/category/src/category/provider/`, limite de 50 por página (skill: module-query-cqrs)

- Agrupe em **Negócio → Backend → Frontend → Verificação**, nessa ordem. Cada grupo é executável por um subagente com contexto limpo.
- Se a skill citada exige uma escolha (modo, nome), escreva a escolha na tarefa, para o subagente não travar.
- Cite a skill em vez de repetir as instruções dela. Não há skill para a peça? Aponte o arquivo a imitar.
- Diga os casos de erro de cada fluxo e o código que cada um devolve.
- Aponte um arquivo existente como referência quando houver.
- A Verificação tem comandos e resultados esperados: build, tipos, testes, API e tela.

## Tamanho

Mais de ~30 tarefas ou mais de um módulo: divida em specs em sequência e escreva qual depende de qual.

## Antes de entregar

- [ ] Objetivo em uma frase
- [ ] Fora do escopo explícito
- [ ] Toda suposição está escrita no documento, com `(confirmar)`
- [ ] Toda skill citada existe
- [ ] Todo caminho citado existe ou está marcado como novo
- [ ] Nenhuma tarefa do tipo "ajustar o que for necessário"
- [ ] Cada critério de aceite tem como ser verificado
