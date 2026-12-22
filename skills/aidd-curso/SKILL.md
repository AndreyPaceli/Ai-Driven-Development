---
name: aidd-curso
description: Use quando o pedido citar o curso AI Driven Development, Formação Dev, Leonardo Leitão ou Cod3r, a metodologia do curso, "o jeito do curso", "qual o próximo passo" num projeto desse método, ou quando não estiver claro qual skill aidd-* se aplica.
---

# AI Driven Development: mapa do método

Princípio: **construir a máquina que constrói**. O valor está em modelagem, specs, skills e verificação; o código é consequência. A IA pilota rápido, mas é novata; a pessoa é o copiloto experiente que decide e confere.

## Qual skill usar

| Momento | Skill |
|---|---|
| Pedido solto, falado ou confuso | `aidd-estruturar-pedido` |
| Entender o problema, dividir em módulos e agregados | `aidd-modelar-dominio` |
| Virar PRD, spec ou change do OpenSpec | `aidd-escrever-spec` |
| Já existe uma feature parecida pronta | `aidd-clonar-feature` |
| Implementar uma spec com verificação | `aidd-executar-spec` |
| Escrever cadastro, API, tela ou regra no padrão do curso | `aidd-modelo-de-codigo` |
| Conferir se a arquitetura foi respeitada | `aidd-revisar-fronteiras` |
| O mesmo passo manual se repetiu | `aidd-criar-skills-do-projeto` |
| Rodar várias specs sem supervisão | `aidd-loop-engineering` |
| A IA esquece o que o sistema é | `aidd-memoria-projeto` |
| Adotar um template visual pronto | `aidd-migrar-template-ui` |

Pedido falado, mas com um assunto só: vá direto à skill do momento. Serve mais de uma: use a que vem antes no ciclo.

Implementação de cada peça (entidade, use case, controller, Prisma, formulário): use as skills do próprio projeto (`module-*`, `backend-*`, `frontend-*`, `config-*`), se existirem, e confira o resultado com `aidd-modelo-de-codigo`.

## Ciclo

modelar → spec por área (negócio → backend → frontend) → executar com evidência → corrigir → revisar fronteiras → arquivar → transformar repetição em skill.

## Quando o método é exagero

App de poucas telas, protótipo descartável ou script: faça direto. O custo de módulos e specs só se paga em sistema que vai crescer.
