---
name: aidd-memoria-projeto
description: Use quando o usuário quiser documentar o projeto para a IA, criar ou atualizar project.md, CLAUDE.md, contexto ou memória de módulos, quando cada sessão nova exigir reexplicar o sistema, ou quando a documentação existente estiver desatualizada em relação ao código.
---

# Memória do projeto

Registre só o que é durável e não se descobre rápido lendo o código. Documento que ninguém revisou é pior que nenhum: a IA vai acreditar nele.

## Onde

Se já existe (`openspec/project.md`, `CLAUDE.md`, `AGENTS.md`), **atualize**; não crie um segundo lugar. Senão:

```
memory/
  produto.md       problema, público, o que não é
  arquitetura.md   camadas, direção das dependências, decisões e porquês
  modulos/
    index.md       uma linha por módulo
    <modulo>.md
```

## Arquivo de módulo (até ~40 linhas)

1. Para que existe, em uma frase
2. Agregados e o papel de cada um
3. Regras que surpreendem quem lê
4. Fronteiras: o que não faz, que dados recebe e de quem
5. Decisões e o motivo

Fica de fora: lista de atributos, nomes de arquivos, trechos de código, endpoints. Isso muda e o código já mostra.

## Passos

1. Leia o código e as specs arquivadas. Extraia do que **existe**, não do que foi planejado.
2. Para cada frase: "continua verdade daqui a seis meses?" Se não, corte.
3. Marque com `(confirmar)` o que for inferência sua.
4. Peça a revisão do usuário, começando pelos itens marcados.
5. Atualize ao arquivar uma spec que mudou regra, fronteira ou decisão. Procure também frases que ficaram falsas, como "estado atual" e "próxima feature".
