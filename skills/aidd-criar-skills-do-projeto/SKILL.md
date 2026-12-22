---
name: aidd-criar-skills-do-projeto
description: Use quando o usuário quiser extrair skills ou regras do próprio código, padronizar o que a IA gera num projeto, parar de repetir o mesmo prompt ou a mesma correção, ou decidir se algo deve ser regra, skill, script, comando, hook ou subagente.
---

# Criar skills a partir do código bom

Skill boa é **extraída** de código que compila e foi revisado, não inventada. Se a referência é ruim, melhore-a antes: a skill multiplica o que ela copia.

## Que formato usar

| Necessidade | Formato |
|---|---|
| Restrição permanente ("controller não importa entidade") | regra (CLAUDE.md, AGENTS.md ou arquivo citado pela skill), um assunto por regra |
| Processo com passos | skill |
| Resultado sempre idêntico | script ou arquivo-modelo copiado; a skill só o chama |
| Parte fixa, parte encaixada em arquivo existente | skill híbrida: script + instrução de encaixe |
| Tem que acontecer sempre, sem depender da IA | hook |
| Trabalho longo que polui o contexto | subagente |
| Várias skills em ordem | skill orquestradora, que só chama as outras |

## Passos

1. Escolha a feature de referência e confirme que build e testes passam.
2. Liste as skills candidatas com nome, gatilho e formato. Compare com as que já existem; atualizar vence criar. **Mostre a lista antes de gerar.**
3. Para cada uma: um propósito, passos, um exemplo real do projeto e checklist. Detalhe longo vai em `references/`.
4. Nome por família: `config-*` (fundação), `module-*` (domínio), `backend-*`/`frontend-*` (bordas), `spec-*` (orquestração).
5. `description` diz **quando** usar, com as palavras que o usuário fala.
6. **Valide recriando:** sessão ou subagente limpo refaz a peça só com a skill, em pasta temporária. Compare com a referência.
7. Rode cada comando escrito na skill e confira cada caminho citado. Skill que copia arquivos: rode de novo no projeto já alterado e veja se ela apaga personalização.
8. Cada diferença vira ajuste na skill. Repita até a recriação sair certa.

Para escrever o SKILL.md em si, use a skill `writing-skills` ou `skill-creator`, se disponíveis.

## Armadilhas

- Skill genérica ("boas práticas de API"): o modelo já sabe. Escreva o que é **deste** projeto.
- Skill que faz cinco coisas: divida.
- Exemplo que não compila.
- Corrigir o código gerado e esquecer de corrigir a skill.
