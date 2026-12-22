'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { v } from '@/shared/components/form/validator';
import {
  createCreditCard,
  resolveCreditCardErrorMessage,
  updateCreditCard,
  type CreditCardDTO,
  type CreditCardPayload,
} from './credit-card-api.client';
import { creditCardSchema, type CreditCardBrandValue, type CreditCardFormData } from './credit-card.schema';

/**
 * Campos do formulário fora do `creditCardSchema`: `limit` é digitado em reais
 * (ex.: "199.90") e convertido para centavos (inteiro) só no submit — o
 * backend armazena `limit` em centavos, mas exigir esse formato do usuário
 * seria uma péssima UX; `icon` não tem VO/regra de formato conhecida (mesma
 * decisão de `account.schema.ts`). `isActive` só é exibido/enviado no fluxo de
 * edição.
 */
export type CreditCardFormValues = CreditCardFormData & {
  limit?: string;
  icon?: string;
  isActive?: boolean;
};

// `closingDay`/`dueDay` são `number` no schema (obrigatórios, `DayOfMonth`),
// mas o estado inicial do formulário (antes de qualquer digitação) precisa
// representar "vazio" — mesmo truque de cast usado em `type: '' as
// AccountTypeValue` em `account.schema.ts`/`use-account-form.hook.ts` para
// campos obrigatórios sem valor inicial óbvio.
const EMPTY_DAY = '' as unknown as number;

const EMPTY_VALUES: CreditCardFormValues = {
  name: '',
  brand: '' as CreditCardBrandValue,
  closingDay: EMPTY_DAY,
  dueDay: EMPTY_DAY,
  description: '',
  lastFourDigits: '',
  color: '',
  limit: '',
  icon: '',
  isActive: true,
};

/** Converte centavos (armazenados pelo backend) para o valor exibido no input em reais. */
function centsToReaisInputValue(cents?: number): string {
  if (typeof cents !== 'number') {
    return '';
  }
  return (cents / 100).toFixed(2);
}

/** Converte o valor digitado em reais (ex.: "199.9") para centavos (inteiro), como o backend espera. */
function reaisInputValueToCents(value?: string): number | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  return Math.round(parsed * 100);
}

function toFormValues(creditCard?: CreditCardDTO): CreditCardFormValues {
  if (!creditCard) {
    return EMPTY_VALUES;
  }

  return {
    name: creditCard.name,
    brand: creditCard.brand,
    closingDay: creditCard.closingDay,
    dueDay: creditCard.dueDay,
    description: creditCard.description ?? '',
    lastFourDigits: creditCard.lastFourDigits ?? '',
    color: creditCard.color ?? '',
    limit: centsToReaisInputValue(creditCard.limit),
    icon: creditCard.icon ?? '',
    isActive: creditCard.isActive,
  };
}

function toPayload(data: CreditCardFormValues, isEditing: boolean): CreditCardPayload {
  return {
    name: data.name,
    description: data.description || undefined,
    brand: data.brand,
    lastFourDigits: data.lastFourDigits || undefined,
    closingDay: data.closingDay,
    dueDay: data.dueDay,
    limit: reaisInputValueToCents(data.limit),
    color: data.color || undefined,
    icon: data.icon || undefined,
    ...(isEditing ? { isActive: data.isActive } : {}),
  };
}

type UseCreditCardFormOptions = {
  creditCard?: CreditCardDTO;
  onSuccess?: () => void;
};

/**
 * Fluxo de CRIAR/EDITAR cartão: um único hook cobre os dois casos, decidido
 * pela presença de `creditCard` (mesmo espírito do `SaveCreditCardUseCase` no
 * domínio: um único fluxo, decidido pela existência do cartão). Em sucesso,
 * mostra o toaster e aciona `onSuccess` — a página decide se fecha o
 * formulário e atualiza a lista.
 */
export function useCreditCardForm({ creditCard, onSuccess }: UseCreditCardFormOptions = {}) {
  const isEditing = Boolean(creditCard);

  const form = useForm<CreditCardFormValues>({
    resolver: v.resolver(creditCardSchema),
    defaultValues: toFormValues(creditCard),
  });

  useEffect(() => {
    form.reset(toFormValues(creditCard));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creditCard?.id]);

  const onSubmit = form.handleSubmit(async (data) => {
    try {
      // O resolver (`v.resolver`) só devolve os campos presentes no schema
      // (name/brand/closingDay/dueDay/description/lastFourDigits/color) —
      // campos sem VO (isActive, limit, icon) não entram em `data` e seriam
      // perdidos no submit. `form.getValues()` traz o formulário completo
      // (não validado); mesclamos os dois, priorizando os valores já
      // validados/normalizados de `data` para os campos que passam pelo
      // schema.
      const payload = toPayload({ ...form.getValues(), ...data }, isEditing);

      if (isEditing && creditCard) {
        await updateCreditCard(creditCard.id, payload);
        toast.success('Cartão atualizado com sucesso!');
      } else {
        await createCreditCard(payload);
        toast.success('Cartão criado com sucesso!');
        form.reset(EMPTY_VALUES);
      }

      onSuccess?.();
    } catch (error) {
      toast.error(resolveCreditCardErrorMessage(error));
    }
  });

  return { form, onSubmit, isEditing };
}
