'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { FormErrorMessage } from '@/shared/components/ui/form-error-message';
import { PageSectionHeader } from '@/shared/components/ui/page-section-header';
import { AccountFormComponent } from '../components/account-form.component';
import { AccountListComponent } from '../components/account-list.component';
import type { AccountDTO } from '../data/account-api.client';
import { useAccountList } from '../data/use-account-list.hook';

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; account: AccountDTO };

/**
 * Página de cadastro de contas (rota `/accounts`). Mostra a lista e, quando
 * "criando/editando", o formulário logo abaixo (sem modal, ver
 * `FormSectionLayout`). Ao sucesso de qualquer operação, a lista é
 * atualizada (refetch) e um toaster de sucesso já é disparado pelos hooks
 * de `data`.
 */
export function AccountsPage() {
  const {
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
  } = useAccountList();
  const [formState, setFormState] = useState<FormState>({ mode: 'closed' });

  function handleFormSuccess() {
    setFormState({ mode: 'closed' });
    void refetch();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageSectionHeader
        badge="Cadastros"
        title="Contas"
        subtitle="Cadastre e gerencie as contas financeiras usadas para organizar categorias e lançamentos."
        aside={
          formState.mode === 'closed' ? (
            <Button onClick={() => setFormState({ mode: 'create' })}>
              <Plus className="size-4" />
              Nova conta
            </Button>
          ) : null
        }
      />

      {errorMessage ? <FormErrorMessage size="sm">{errorMessage}</FormErrorMessage> : null}

      {formState.mode !== 'closed' ? (
        <AccountFormComponent
          key={formState.mode === 'edit' ? formState.account.id : 'create'}
          account={formState.mode === 'edit' ? formState.account : undefined}
          onSuccess={handleFormSuccess}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      ) : null}

      <AccountListComponent
        accounts={accounts}
        isLoading={isLoading}
        removingId={removingId}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={goToPage}
        onEdit={(account) => setFormState({ mode: 'edit', account })}
        onConfirmDelete={(account) => void remove(account)}
      />
    </div>
  );
}
