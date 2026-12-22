---
name: aidd-migrar-template-ui
description: Use quando o usuário quiser adotar, copiar ou migrar um template admin, tema, dashboard ou design pronto (HTML, repositório, export do Claude Design) para o próprio projeto React/Next, ou criar o design system e as telas antes de codar.
---

# Migrar um template de UI

Extraia do **código-fonte** do template, não de imagem: print perde espaçamento, estado e comportamento. Confira antes se a licença permite o uso.

## Antes da primeira camada

1. Pergunte tudo de uma vez: temas, idioma dos textos, telas que importam, o que descartar, bibliotecas permitidas. Camada rodando em subagente não tem a quem perguntar. Sem ninguém para responder: assuma, escreva no contrato e siga.
2. Escreva o **contrato** em um arquivo do projeto e atualize a cada camada: pastas, grupo de rota, onde ficam os tokens (Tailwind v4 usa `@theme` no CSS, sem `tailwind.config`), nomes e props dos componentes, respostas assumidas, e por camada: pronta, aprovada ou o que falta conferir. Toda camada lê o contrato antes de começar e para se faltar algo que ela precisa.

## Ordem

Uma camada por vez, cada uma aprovada antes da próxima. O que uma camada precisa de outra que ainda não existe (botão do menu, troca de tema) entra provisório e anotado no contrato.

1. Tokens: cores, fontes, espaços, raios, claro/escuro
2. Casca: layout, áreas fixas, responsivo
3. Menu lateral e navegação
4. Primitivos: botão, input, badge
5. Compostos: tabela, formulário, cartão, diálogo
6. Gráficos
7. Barra superior
8. Páginas

## Em cada camada

1. Liste os arquivos de origem e o que será descartado.
2. Compare com o que o projeto já tem em shared; reaproveite em vez de duplicar.
3. Porte para os padrões do projeto: tokens no lugar de cor fixa, textos no i18n.
4. Compare lado a lado no navegador: desktop, celular, claro, escuro.
5. Defeito do template: corrija e anote; não copie.
6. Teste comportamento: abrir, fechar, foco, teclado, vazio, carregando, erro.

Build verde não prova fidelidade. Confira também:

| Camada | Costuma passar errado |
|---|---|
| Tokens | fonte declarada e nunca carregada; `white`, `black` ou cor fixa em hover e fundo |
| Menu | gaveta do celular sem botão que a abra; versão estreita sem acesso aos subitens; item sem nome acessível; item ativo e hover |
| Primitivos e compostos | botão destrutivo clicável durante o envio; prop declarada que não faz nada |
| Páginas | link do menu sem rota; data um dia antes por causa do fuso |

Camadas dependem umas das outras: subagentes em sequência, nunca em paralelo.

## Sem template pronto

Primeiro design system e telas principais (Claude Design ou similar), aprovação visual, e só então código, em fases com critério de pronto.

## No final

Remova exemplos, componentes sem uso, título e `lang` do projeto gerado.

Se vai repetir em outros projetos, transforme cada camada em skill com os arquivos como modelo (`aidd-criar-skills-do-projeto`).
