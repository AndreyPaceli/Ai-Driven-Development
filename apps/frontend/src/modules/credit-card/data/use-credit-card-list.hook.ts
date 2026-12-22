'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  CreditCardApiError,
  deleteCreditCard,
  listCreditCards,
  resolveCreditCardErrorMessage,
  type CreditCardDTO,
} from './credit-card-api.client';

/**
 * Tamanho de página fixo da listagem (bem abaixo do teto de 50 aceito pela
 * API). Propositalmente menor que os 7 cartões do seed para exercitar a
 * paginação (`PaginationControls`) já na primeira verificação manual.
 */
const PAGE_SIZE = 5;
const DEFAULT_PAGE = 1;

const UNAUTHENTICATED_MESSAGE =
  'Sua sessão não está autenticada. Faça login novamente para ver e gerenciar seus cartões.';

function resolveListErrorMessage(error: unknown): string {
  if (error instanceof CreditCardApiError && error.statusCode === 401) {
    return UNAUTHENTICATED_MESSAGE;
  }
  return resolveCreditCardErrorMessage(error);
}

/**
 * Busca e mantém a lista PAGINADA de cartões do usuário autenticado, com
 * `goToPage`, refetch (da página atual) e a ação de excluir (permanente —
 * chamada somente após confirmação no `DeleteConfirmationDialog`, feita pelo
 * componente/página).
 */
export function useCreditCardList() {
  const [creditCards, setCreditCards] = useState<CreditCardDTO[]>([]);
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
        const result = await listCreditCards({ page: DEFAULT_PAGE, pageSize: PAGE_SIZE });
        if (ignore) return;
        setCreditCards(result.data);
        setPage(result.meta.page);
        setTotalPages(result.meta.totalPages);
        setTotalItems(result.meta.total);
        setErrorMessage(null);
      } catch (error) {
        if (ignore) return;
        setCreditCards([]);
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
      const result = await listCreditCards({ page: targetPage, pageSize: PAGE_SIZE });
      setCreditCards(result.data);
      setPage(result.meta.page);
      setTotalPages(result.meta.totalPages);
      setTotalItems(result.meta.total);
      setErrorMessage(null);
    } catch (error) {
      setCreditCards([]);
      setErrorMessage(resolveListErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  /** Refaz a busca da página atual (usado após criar/editar um cartão). */
  const refetch = useCallback(() => fetchPage(page), [fetchPage, page]);

  /** Navega para outra página (ligado ao `onPageChange` do `PaginationControls`). */
  const goToPage = useCallback(
    (nextPage: number) => {
      void fetchPage(nextPage);
    },
    [fetchPage],
  );

  const remove = useCallback(
    async (creditCard: CreditCardDTO) => {
      setRemovingId(creditCard.id);
      try {
        await deleteCreditCard(creditCard.id);
        toast.success('Cartão excluído com sucesso!');

        // Se a página atual ficar vazia (excluiu o último item dela) e não for
        // a primeira página, volta para a anterior antes de refazer a busca —
        // evita ficar numa página que deixou de existir.
        const isLastItemOfPage = creditCards.length === 1;
        const nextPage = isLastItemOfPage && page > 1 ? page - 1 : page;
        await fetchPage(nextPage);
      } catch (error) {
        toast.error(resolveCreditCardErrorMessage(error));
      } finally {
        setRemovingId(null);
      }
    },
    [creditCards.length, fetchPage, page],
  );

  return {
    creditCards,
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
