'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { v } from '@/shared/components/form/validator';
import {
  createAccount,
  resolveAccountErrorMessage,
  updateAccount,
  type AccountDTO,
  type AccountPayload,
} from './account-api.client';
import { accountSchema, type AccountFormData, type AccountTypeValue } from './account.schema';

/**
 * Campos do formulário fora do `accountSchema`: sem VO/regra de formato
 * conhecida (decisão do `design.md` da mudança `account-management`),
 * geridos como campos controlados comuns do `react-hook-form`. `isActive`
 * só é exibido/enviado no fluxo de edição.
 */
export type AccountFormValues = AccountFormData & {
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  icon?: string;
  isActive?: boolean;
};

const EMPTY_VALUES: AccountFormValues = {
  name: '',
  type: '' as AccountTypeValue,
  description: '',
  color: '',
  accountNumber: '',
  agency: '',
  financialInstitution: '',
  icon: '',
  isActive: true,
};

function toFormValues(account?: AccountDTO): AccountFormValues {
  if (!account) {
    return EMPTY_VALUES;
  }

  return {
    name: account.name,
    type: account.type,
    description: account.description ?? '',
    color: account.color ?? '',
    accountNumber: account.accountNumber ?? '',
    agency: account.agency ?? '',
    financialInstitution: account.financialInstitution ?? '',
    icon: account.icon ?? '',
    isActive: account.isActive,
  };
}

function toPayload(data: AccountFormValues, isEditing: boolean): AccountPayload {
  return {
    name: data.name,
    description: data.description || undefined,
    type: data.type,
    accountNumber: data.accountNumber || undefined,
    agency: data.agency || undefined,
    financialInstitution: data.financialInstitution || undefined,
    color: data.color || undefined,
    icon: data.icon || undefined,
    ...(isEditing ? { isActive: data.isActive } : {}),
  };
}

type UseAccountFormOptions = {
  account?: AccountDTO;
  onSuccess?: () => void;
};

/**
 * Fluxo de CRIAR/EDITAR conta: um único hook cobre os dois casos, decidido
 * pela presença de `account` (mesmo espírito do `SaveAccountUseCase` no
 * domínio: um único fluxo, decidido pela existência da conta). Em sucesso,
 * mostra o toaster e aciona `onSuccess` — a página decide se fecha o
 * formulário e atualiza a lista.
 */
export function useAccountForm({ account, onSuccess }: UseAccountFormOptions = {}) {
  const isEditing = Boolean(account);

  const form = useForm<AccountFormValues>({
    resolver: v.resolver(accountSchema),
    defaultValues: toFormValues(account),
  });

  useEffect(() => {
    form.reset(toFormValues(account));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.id]);

  const onSubmit = form.handleSubmit(async (data) => {
    try {
      // O resolver (`v.resolver`) só devolve os campos presentes no schema
      // (name/type/description/color) — campos sem VO (isActive,
      // accountNumber, agency, financialInstitution, icon) não entram em
      // `data` e seriam perdidos no submit. `form.getValues()` traz o
      // formulário completo (não validado); mesclamos os dois, priorizando
      // os valores já validados/normalizados de `data` para os campos que
      // passam pelo schema.
      const payload = toPayload({ ...form.getValues(), ...data }, isEditing);

      if (isEditing && account) {
        await updateAccount(account.id, payload);
        toast.success('Conta atualizada com sucesso!');
      } else {
        await createAccount(payload);
        toast.success('Conta criada com sucesso!');
        form.reset(EMPTY_VALUES);
      }

      onSuccess?.();
    } catch (error) {
      toast.error(resolveAccountErrorMessage(error));
    }
  });

  return { form, onSubmit, isEditing };
}
