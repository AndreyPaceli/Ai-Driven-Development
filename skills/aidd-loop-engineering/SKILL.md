---
name: aidd-loop-engineering
description: Use quando o usuário quiser rodar várias specs em sequência sem supervisão, automatizar o ciclo implementar-testar-corrigir-arquivar, criar um script de loop com claude -p ou Agent SDK, deixar a IA trabalhando sozinha à noite, ou falar em loop engineering ou harness.
---

# Loop engineering

Um programa simples controla a IA: ele decide a ordem, verifica e para. A IA só implementa. Quem diz "pronto" é o comando de teste, nunca o modelo.

## Vale a pena?

Só com specs já aprovadas, testes que falham quando deveriam e o ciclo manual já feito algumas vezes. Faltando algum, resolva isso primeiro.

## Loop ou grafo?

Loop: toda spec passa pelas mesmas etapas, em fila. Grafo: há desvios (aprovação humana no meio, corrigir volta a um ponto específico, etapas que dependem de outras) ou é preciso retomar de onde parou. Comece pelo loop; se precisar de grafo, leia `references/grafo.md`.

## O loop

1. **Pré-voo:** ferramentas instaladas e logadas, git limpo, em branch própria (de preferência worktree), dependências instaladas, serviços no ar e cada comando de verificação existindo. Nenhuma verificação para rodar é erro, não sucesso.
2. **Linha de base:** build e testes verdes. Vermelho: corrigir com até N tentativas, senão parar.
3. **Próxima spec** pendente, na ordem das dependências.
4. **Implementar** em sessão nova, com limite de tempo.
5. **Verificar:** build, tipos, testes, fronteiras.
6. **Falhou:** devolver só o erro à IA, até N tentativas. Mesmo erro duas vezes seguidas ou tentativas esgotadas: parar tudo, sem pular para a próxima.
7. **Conferir o escopo:** compare com o commit em que a spec começou (a IA pode ter feito commit). Os arquivos alterados são os que a spec previa? Na própria spec, só vale trocar `[ ]` por `[x]`. Fora dela: parar e mostrar.
8. **Passou:** commit local da spec, registrar no log, arquivar, voltar ao 3.
9. **Fim:** relatório do que foi feito, o que parou e por quê.

## Travas obrigatórias

- Limite de tentativas, de tempo por etapa, de specs por rodada e de **custo somado da rodada inteira**, não só por chamada. O teto barra a próxima chamada, então a última pode passar um pouco; chamada morta conta pelo limite dela.
- Três resultados: feito, falhou, bloqueado (depende de uma pessoa). Bloqueado nunca conta como feito.
- Limite de uso, login ou rede: esperar ou parar, sem gastar tentativa de correção.
- Sem push, deploy, migração em banco real ou exclusão fora do projeto.
- Permissões restritas às ferramentas necessárias, em vez de liberar tudo. MCPs e plugins pessoais ficam de fora.
- Detectar trapaça: comparar **nomes** e número de testes, e cobertura, antes e depois (um teste apagado e outro criado mantêm o número); teste apagado ou pulado é falha.
- Log em arquivo, com início, fim e resultado de cada etapa.
- `--dry-run` que mostra o plano sem chamar a IA. É a primeira execução.

## Construção

Pergunte o que ainda não souber: comandos de verificação, onde ficam as specs, limites e se pode commitar. Confira as opções atuais com `claude --help` e `openspec --help` antes de escrever o script. Entregue em `scripts/loop.*`, com entrada no `package.json`, e teste nesta ordem: dry-run, rodada com IA falsa (o comando da IA vem de uma variável de ambiente e, no teste, aponta para um script que finge sucesso, falha, demora e bloqueio), uma spec pequena com a pessoa olhando, várias.

Consome bastante uso do plano: avise antes da primeira rodada real.
