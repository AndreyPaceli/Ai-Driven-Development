'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  AccountApiError,
  deleteAccount,
  listAccounts,
  resolveAccountErrorMessage,
  type AccountDTO,
} from './account-api.client';

/** Tamanho de página fixo da listagem — mesmo default aceito pela API (`DEFAULT_PAGE_SIZE`). */
const PAGE_SIZE = 20;
const DEFAULT_PAGE = 1;

const UNAUTHENTICATED_MESSAGE =
  'Sua sessão não está autenticada. Faça login novamente para ver e gerenciar suas contas.';

function resolveListErrorMessage(error: unknown): string {
  if (error instanceof AccountApiError && error.statusCode === 401) {
    return UNAUTHENTICATED_MESSAGE;
  }
  return resolveAccountErrorMessage(error);
}

/**
 * Busca e mantém a lista PAGINADA de contas do usuário autenticado, com
 * `goToPage`, refetch (da página atual) e a ação de excluir (permanente —
 * chamada somente após confirmação no `DeleteConfirmationDialog`, feita pelo
 * componente/página).
 */
export function useAccountList() {
  const [accounts, setAccounts] = useState<AccountDTO[]>([]);
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Busca inicial (mount): efeito de sincronização com o servidor no padrão
  // documentado pelo React (fetch inline no efeito, com flag de
  // cancelamento para evitar condição de corrida / setState após unmount).
  useEffect(() => {
    let ignore = false;

    async function loadOnMount() {
      try {
        const result = await listAccounts({ page: DEFAULT_PAGE, pageSize: PAGE_SIZE });
        if (ignore) return;
        setAccounts(result.data);
        setPage(result.meta.page);
        setTotalPages(result.meta.totalPages);
        setTotalItems(result.meta.total);
        setErrorMessage(null);
      } catch (error) {
        if (ignore) return;
        setAccounts([]);
        setErrorMessage(resolveListErrorMessage(error));
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    void loadOnMount();

    return () => {
      ignore = true;
    };
  }, []);

  // Busca de uma página específica, disparada por handlers de evento
  // (mudança de página, refetch manual, exclusão) — não por um efeito —
  // então pode atualizar `isLoading` livremente.
  const fetchPage = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    try {
      const result = await listAccounts({ page: targetPage, pageSize: PAGE_SIZE });
      setAccounts(result.data);
      setPage(result.meta.page);
      setTotalPages(result.meta.totalPages);
      setTotalItems(result.meta.total);
      setErrorMessage(null);
    } catch (error) {
      setAccounts([]);
      setErrorMessage(resolveListErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  /** Refaz a busca da página atual (usado após criar/editar uma conta). */
  const refetch = useCallback(() => fetchPage(page), [fetchPage, page]);

  /** Navega para outra página (ligado ao `onPageChange` do `PaginationControls`). */
  const goToPage = useCallback(
    (nextPage: number) => {
      void fetchPage(nextPage);
    },
    [fetchPage],
  );

  const remove = useCallback(
    async (account: AccountDTO) => {
      setRemovingId(account.id);
      try {
        await deleteAccount(account.id);
        toast.success('Conta excluída com sucesso!');

        // Se a página atual ficar vazia (excluiu o último item dela) e não for
        // a primeira página, volta para a anterior antes de refazer a busca —
        // evita ficar numa página que deixou de existir.
        const isLastItemOfPage = accounts.length === 1;
        const nextPage = isLastItemOfPage && page > 1 ? page - 1 : page;
        await fetchPage(nextPage);
      } catch (error) {
        toast.error(resolveAccountErrorMessage(error));
      } finally {
        setRemovingId(null);
      }
    },
    [accounts.length, fetchPage, page],
  );

  return {
    accounts,
    isLoading,
    errorMessage,
    page,
    totalPages,
    totalItems,
    goToPage,
    refetch,
    remove,
    removingId,
  };
}
