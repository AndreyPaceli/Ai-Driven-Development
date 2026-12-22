---
name: aidd-modelar-dominio
description: Use antes de escrever spec ou código de um módulo novo, ou quando o usuário descrever um problema de negócio e pedir "como fica isso", modelagem, entidades, módulos, agregados, contextos, relacionamento entre tabelas, ou estiver em dúvida se algo é entidade, objeto de valor ou módulo separado.
---

# Modelar o domínio antes do código

A IA implementa rápido o modelo errado. Esta etapa termina num desenho aprovado pela pessoa, não em arquivos de código.

## Passos

0. **O que já existe.** Procure desenhos e rascunhos (`.docs/desenhos`, `*.excalidraw`, specs, memória) e os módulos atuais. Parta deles e diga onde discorda.
1. **Problema.** Em 3 a 5 frases, nas palavras do negócio. Liste os cenários reais citados e acrescente os que faltam (cancelar, atrasar, alterar só uma ocorrência, excluir com vínculos).
2. **Linguagem.** Tabela termo → significado → nome no código. A mesma palavra pode ser outra coisa em outro módulo; registre as duas. Anote também o nome descartado, para a IA não voltar a usá-lo.
3. **Entidades e relações.** Primeiro só os nomes, depois as relações, por último os atributos.
4. **Agregados.** Pergunta de corte: *existe algum fluxo que grava um sem o outro?* Se não, é um agregado: uma raiz, um repositório, uma transação. Se sim, são separados e se ligam por id. Nascer junto não basta: parcelas criadas de uma vez, mas pagas uma a uma, são separadas e ligadas por um id de grupo.
5. **Módulos.** Veja também o que a novidade quebra nos módulos prontos (exclusão com vínculos, campo que falta). Divida por contexto do negócio, nunca por camada. Desenhe quem fornece dado para quem; sem ciclos. Entre módulos passam só id ou dados copiados.
6. **Regras.** Cada regra vai para o primeiro lugar que servir: objeto de valor → entidade → serviço de domínio. Caso de uso só orquestra.
7. **Fluxos.** Escritas viram casos de uso (verbo + substantivo). Leituras viram queries com DTO, sem passar por entidade.
8. **Alternativas.** Para o ponto mais difícil, compare 2 opções com prós e contras e recomende uma.

## Decisões que costumam dar errado

| Sinal | Caminho |
|---|---|
| Muitos campos nulos conforme o "tipo" | conceitos diferentes: separe e use composição, não herança |
| O dado original muda depois (preço, endereço, texto) | copie o valor no momento do fato (snapshot) |
| Algo que se repete no tempo | a regra é uma entidade; a ocorrência é calculada e só vira linha quando alguém a altera. Decida por escrito o que editar, encerrar e excluir a regra faz com o **passado** já calculado: sem isso, um reajuste muda meses antigos |
| Relatório que junta vários módulos | mora no módulo da pergunta que ele responde e lê por uma query própria |
| "Tudo depende de usuário" | guarde só `userId`; não importe o módulo de usuário |
| Módulo que só existe por ter tabela | provavelmente é parte de outro agregado |
| Um fato dispara vários efeitos | evento de domínio no passado (`pedido.pago`) |

## Entrega

Resumo do problema, termos, diagrama de módulos e agregados, regras, escritas e leituras, impacto no que já existe, alternativas do ponto difícil, **suposições**, **fora do escopo** e **perguntas em aberto** (no máximo 5, só as que mudam o desenho, cada uma com a sua recomendação).

Teste final: dá para explicar o desenho em poucos minutos sem abrir o código? Se não, simplifique.

Pare e peça aprovação. Depois: `aidd-escrever-spec`.
