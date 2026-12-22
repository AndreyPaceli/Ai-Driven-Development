# Fluxo em grafo

O processo fica num arquivo; o executor é um programa comum; a IA só trabalha dentro de um nó, em sessão nova. Formato abaixo é proposta nossa, não um padrão de mercado.

```yaml
formato: 1
status: rascunho          # só roda depois de a pessoa trocar para aprovado
escopo: [apps, packages, modules]   # padrão; cada etapa pode ter o seu
verificacoes:
  - { id: tipos, comando: "<comando real do projeto>" }
limites: { sessoes: 40, custo_usd: 20, minutos: 120, minutos_por_no: 30 }
etapas:
  - { id: e1, spec: openspec/changes/exemplo, depende: [] }
inicio: partida
nos:
  partida:   { tipo: comando, pos: verificacoes_ok, ok: aplicar,   falha: corrigir_base }
  corrigir_base: { tipo: agente, ok: partida, max: 3, esgotou: aguardar }
  aplicar:   { tipo: agente,  pos: tarefas_feitas,  ok: verificar, falha: corrigir, bloqueado: aguardar }
  verificar: { tipo: comando, pos: verificacoes_e_tarefas_ok, ok: escopo,    falha: corrigir }
  corrigir:  { tipo: agente,  ok: verificar, max: 3, esgotou: aguardar }
  escopo:    { tipo: local,   pos: diff_no_escopo,  ok: entregar,  falha: aguardar }
  entregar:  { tipo: local,   ok: fim }             # arquiva e faz commit só do escopo
  aguardar:  { tipo: pessoa }
```

O fluxo inteiro roda uma vez por etapa, na ordem de `depende`. `fim` encerra a etapa.

`verificar` confere também tarefas e antitrapaça (testes comparados pelo nome), porque `corrigir` volta para ele sem passar por `aplicar`.

## Contrato com a IA

- Bloqueio: a resposta termina com `BLOQUEADO: <decisão que falta>`.
- Custo: sai do JSON da CLI, não do texto.
- `tarefas_feitas`: o executor lê a spec e confere que não há `[ ]`, e que o texto das tarefas não mudou.

## O executor

1. Valida o arquivo: todo nó alcançável, toda seta com destino, todo ciclo com `max`, status aprovado.
2. Pega uma trava para não rodar duas vezes e faz o pré-voo.
3. Grava o estado **antes** e **depois** de cada nó. Ao retomar um nó que ficou "rodando", confere disco e git antes de decidir se refaz.
4. Roda o nó e calcula a condição de saída (`pos`) por conta própria. O que a IA respondeu não vale como resultado.
5. Escolhe a próxima seta:

| Situação | O que faz |
|---|---|
| Condição atendida | segue `ok` |
| Rede, limite de uso, tempo do serviço | espera e repete o mesmo nó |
| Erro na solução | segue `falha` com o erro |
| Mesmo erro de novo (compare o texto sem datas, durações, caminhos temporários e linha:coluna; mantenha os outros números, porque `4 !== 6` e `103 !== 6` são erros diferentes) | `aguardar` |
| Falta decisão de uma pessoa | `aguardar`, dizendo qual |

6. Retomada depois de `aguardar`: volta ao nó que parou, com as tentativas zeradas e os limites relidos do arquivo. Custo e sessões continuam somando. Árvore suja só é aceita aqui, e só na etapa interrompida.
7. Relatório: entregues, parados, bloqueados, custo. "Concluído" só se toda etapa passou por `verificar` e gerou commit.

Dependência nova é um nó à parte, aprovado pela pessoa e instalado pelo executor.
