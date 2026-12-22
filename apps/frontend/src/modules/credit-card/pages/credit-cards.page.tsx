'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { FormErrorMessage } from '@/shared/components/ui/form-error-message';
import { PageSectionHeader } from '@/shared/components/ui/page-section-header';
import { CreditCardFormComponent } from '../components/credit-card-form.component';
import { CreditCardListComponent } from '../components/credit-card-list.component';
import type { CreditCardDTO } from '../data/credit-card-api.client';
import { useCreditCardList } from '../data/use-credit-card-list.hook';

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; creditCard: CreditCardDTO };

/**
 * Página de cadastro de cartões de crédito (rota `/credit-cards`). Mostra a
 * lista paginada e, quando "criando/editando", o formulário logo abaixo (sem
 * modal, ver `FormSectionLayout`). Ao sucesso de qualquer operação
 * (criar/editar), a página atual da lista é atualizada (`refetch`); a
 * exclusão já ajusta a página sozinha (`use-credit-card-list.hook.ts`) quando
 * a página atual deixa de existir. Um toaster de sucesso já é disparado pelos
 * hooks de `data`.
 */
export function CreditCardsPage() {
  const {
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
  } = useCreditCardList();
  const [formState, setFormState] = useState<FormState>({ mode: 'closed' });

  function handleFormSuccess() {
    setFormState({ mode: 'closed' });
    void refetch();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageSectionHeader
        badge="Cadastros"
        title="Cartões"
        subtitle="Cadastre e gerencie os cartões de crédito usados para organizar faturas e limites."
        aside={
          formState.mode === 'closed' ? (
            <Button onClick={() => setFormState({ mode: 'create' })}>
              <Plus className="size-4" />
              Novo cartão
            </Button>
          ) : null
        }
      />

      {errorMessage ? <FormErrorMessage size="sm">{errorMessage}</FormErrorMessage> : null}

      {formState.mode !== 'closed' ? (
        <CreditCardFormComponent
          key={formState.mode === 'edit' ? formState.creditCard.id : 'create'}
          creditCard={formState.mode === 'edit' ? formState.creditCard : undefined}
          onSuccess={handleFormSuccess}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      ) : null}

      <CreditCardListComponent
        creditCards={creditCards}
        isLoading={isLoading}
        removingId={removingId}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={goToPage}
        onEdit={(creditCard) => setFormState({ mode: 'edit', creditCard })}
        onConfirmDelete={(creditCard) => void remove(creditCard)}
      />
    </div>
  );
}
