---
name: aidd-estruturar-pedido
description: Use quando o pedido vier falado, transcrito de áudio, longo, misturando assuntos ou vago para uma tarefa grande; quando o usuário pedir para montar ou melhorar um prompt; ou quando a IA estiver se perdendo, ignorando instruções ou misturando features na mesma conversa.
---

# Estruturar o pedido e o contexto

O modelo só sabe o que está na entrada, e o fim da entrada pesa mais.

## Formato do prompt

Escreva nesta ordem, omitindo o que não se aplica:

1. **Contexto**: sistema, módulo, caminhos relativos de pastas e arquivos de referência.
2. **Objetivo**: uma frase.
3. **Passos**: numerados, na ordem de execução, cada um com a skill entre parênteses.
4. **Regras**: no positivo ("retorne só códigos de erro"); negativo apenas para limite real.
5. **Exemplo**: um caso de entrada e saída, quando o formato importa.
6. **Saída esperada**: formato e onde salvar.
7. **Pedido final**: repita em uma ou duas linhas o que realmente importa.

## Pedido falado

1. Separe o que é **pedido**, **contexto** e **pensamento em voz alta**.
2. Se o usuário se corrigiu no meio, vale a última versão.
3. Liste as suposições que você fez. Pergunte só o que mudaria o resultado; o resto, assuma e diga.
4. Vários assuntos independentes: um prompt para cada.

Exemplo. Fala: "faz a tela de conta, ah, e a paginação tá quebrada, na verdade primeiro arruma a paginação".
Vira dois prompts: (1) corrigir a paginação, com arquivo que já funciona como referência; (2) tela de conta.

## Gestão de contexto

| Situação | Ação |
|---|---|
| Feature nova | sessão nova |
| Etapas negócio, backend, frontend | um subagente por etapa, contexto limpo |
| Erro antigo contaminando respostas | sessão nova com o diagnóstico resumido, sem o histórico |
| Tarefa grande demais | encadear prompts e conferir a saída de cada um |
| Decisão com vários caminhos | pedir 2 ou 3 alternativas com critérios antes de escolher |

O mesmo prompt repetido pela terceira vez: vire skill (`aidd-criar-skills-do-projeto`).
