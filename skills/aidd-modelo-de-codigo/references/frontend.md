# Frontend de cadastro

`app/(private)/<plural>/page.tsx` só importa a página. `pages` junta hooks e componentes. `components` recebe dados por prop e não faz `fetch`; o formulário é a exceção e pode chamar o próprio hook. `data` tem cliente, schema, hooks e funções puras.

## Cliente de API

Procure um `request` compartilhado. Se já existem dois ou mais módulos com o cliente copiado, extraia o comum (URL, token, erro de rede, corpo vazio, leitura de `message[]`) para `shared/lib` e use no módulo novo; migrar os antigos fica como sugestão, fora desta tarefa.

Todo código que o backend pode devolver tem tradução em pt e en. Resposta 5xx, ou texto que não tem forma de código (`MAIUSCULAS_COM_SUBLINHADO`), vira a mensagem genérica: não mostre o texto recebido.

## Schema

- Use os VOs do domínio; não reescreva a regra. Módulo de domínio ainda não existe? Use os VOs do shared e anote os limites que você supôs.
- O resolver devolve só os campos declarados: `isActive`, `order` e `id` de filho somem. Monte o payload a partir de `form.getValues()` e sobreponha os campos validados, nunca a lista de filhos (aplique `trim` nos textos dos filhos à mão).
- Id obrigatório: use `Text`, porque `Id` vazio gera um uuid.
- Texto auxiliar do campo diz o limite real do VO.

## Hook de leitura

```ts
type State<T> = { key: string; data: T | null; error: string | null };

const [state, setState] = useState<State<T>>({ key: '', data: null, error: null });
const [reload, setReload] = useState(0);
const key = JSON.stringify([page, reload]);

useEffect(() => {
  let current = true;
  listX({ page, pageSize: PAGE_SIZE })
    .then((data) => current && setState({ key, data, error: null }))
    .catch((e) => current && setState({ key, data: null, error: resolveXErrorMessage(e) }));
  return () => { current = false; };
}, [key, page]);

return { data: state.data, isLoading: state.key !== key, error: state.key === key ? state.error : null,
         refetch: () => setReload((n) => n + 1) };
```

Trocar de página muda só `page`; todo carregamento passa por este efeito. Não crie uma segunda função que busca fora dele, porque ela escapa do descarte.

Excluiu o último item da página: volte uma página.

## Formulário

- `defaultValues` uma vez; o pai passa `key={x?.id ?? 'new'}`. Sem `reset` em efeito.
- Opcional vazio: siga o valor até o adapter e confirme que chega ao banco como `null`. Se omitir o campo mantém o valor antigo, envie `null`. Teste limpando.
- Botão desabilitado durante o envio; em erro, o formulário continua aberto.

## Lista e página

- Ordem de decisão: carregando → erro com "Tentar de novo" → vazio → dados.
- Formulário na página, não em modal. Diálogo só para confirmar exclusão, desmontado ao fechar para não guardar a palavra digitada.
- Excluir o registro aberto no formulário fecha o formulário.

## Filhos ordenáveis

Use o componente de lista ordenável do shared, se houver (no Poupig, `OrderableObjectList`), com `useFieldArray` e `replace`. `order` sai da posição.

`useFieldArray` usa `id` como chave própria e sobrescreve o `id` do banco. Passe `keyName: 'key'`, ou guarde o do banco com outro nome (`subcategoryId`). No payload, `id` vai só nos que já existem.

## Data e dinheiro

- Data trafega como `YYYY-MM-DD` e é comparada como texto. `toISOString()` e `new Date('YYYY-MM-DD')` mudam o dia conforme o fuso.
- Some em centavos inteiros. Confira a unidade de cada campo: a mesma API pode usar reais em um e centavos em outro.
