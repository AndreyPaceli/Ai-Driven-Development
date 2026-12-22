'use client';

import { Controller } from 'react-hook-form';
import { ArrowRight, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { ColorInput } from '@/shared/components/ui/color-input';
import { FormErrorMessage } from '@/shared/components/ui/form-error-message';
import { FormSectionLayout } from '@/shared/components/ui/form-section-layout';
import { IconCombobox } from '@/shared/components/ui/icon-combobox';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Textarea } from '@/shared/components/ui/textarea';
import { cn } from '@/shared/lib/class-name.util';
import type { CreditCardDTO } from '../data/credit-card-api.client';
import { CREDIT_CARD_BRAND_LABELS, CREDIT_CARD_BRAND_VALUES } from '../data/credit-card.schema';
import { useCreditCardForm } from '../data/use-credit-card-form.hook';

type CreditCardFormComponentProps = {
  /** Cartão existente: presente = edição, ausente = criação. */
  creditCard?: CreditCardDTO;
  onSuccess?: () => void;
  onCancel?: () => void;
};

/**
 * Converte o valor bruto de um input numérico (string) para `number` (ou
 * `undefined` quando vazio), para que o schema (`DayOfMonth`) trate o campo
 * como obrigatório de verdade (string vazia viraria `NaN`, que não é
 * reconhecido como "vazio" pelo validador compartilhado).
 */
function setDayValueAs(value: string): number | undefined {
  if (value === '' || value === null || value === undefined) {
    return undefined;
  }
  return Number(value);
}

/**
 * Formulário de cartão de crédito (criação e edição), sem modal — layout via
 * `FormSectionLayout`. O campo `isActive` só aparece no fluxo de edição (não
 * faz sentido desativar um cartão que ainda não existe).
 */
export function CreditCardFormComponent({ creditCard, onSuccess, onCancel }: CreditCardFormComponentProps) {
  const { form, onSubmit, isEditing } = useCreditCardForm({ creditCard, onSuccess });
  const {
    control,
    register,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <FormSectionLayout
        title={isEditing ? 'Editar cartão' : 'Novo cartão'}
        description="Dados básicos do cartão de crédito."
      >
        <div className="space-y-1.5">
          <Label htmlFor="credit-card-name">Nome</Label>
          <Input id="credit-card-name" placeholder="Ex.: Nubank Ultravioleta" autoComplete="off" {...register('name')} />
          {errors.name?.message ? <FormErrorMessage>{String(errors.name.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="credit-card-brand">Bandeira</Label>
          <select
            id="credit-card-brand"
            className={cn(
              'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
            {...register('brand')}
          >
            <option value="" disabled>
              Selecione uma bandeira
            </option>
            {CREDIT_CARD_BRAND_VALUES.map((brand) => (
              <option key={brand} value={brand}>
                {CREDIT_CARD_BRAND_LABELS[brand]}
              </option>
            ))}
          </select>
          {errors.brand?.message ? <FormErrorMessage>{String(errors.brand.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="credit-card-description">Descrição</Label>
          <Textarea id="credit-card-description" placeholder="Descrição opcional" {...register('description')} />
          {errors.description?.message ? (
            <FormErrorMessage>{String(errors.description.message)}</FormErrorMessage>
          ) : null}
        </div>
      </FormSectionLayout>

      <FormSectionLayout title="Fatura" description="Datas de fechamento e vencimento (dia do mês, de 1 a 31).">
        <div className="space-y-1.5">
          <Label htmlFor="credit-card-closing-day">Dia de fechamento</Label>
          <Input
            id="credit-card-closing-day"
            type="number"
            min={1}
            max={31}
            placeholder="Ex.: 20"
            autoComplete="off"
            {...register('closingDay', { setValueAs: setDayValueAs })}
          />
          {errors.closingDay?.message ? <FormErrorMessage>{String(errors.closingDay.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="credit-card-due-day">Dia de vencimento</Label>
          <Input
            id="credit-card-due-day"
            type="number"
            min={1}
            max={31}
            placeholder="Ex.: 27"
            autoComplete="off"
            {...register('dueDay', { setValueAs: setDayValueAs })}
          />
          {errors.dueDay?.message ? <FormErrorMessage>{String(errors.dueDay.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="credit-card-last-four-digits">Últimos 4 dígitos</Label>
          <Input
            id="credit-card-last-four-digits"
            placeholder="Ex.: 1234"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            {...register('lastFourDigits')}
          />
          {errors.lastFourDigits?.message ? (
            <FormErrorMessage>{String(errors.lastFourDigits.message)}</FormErrorMessage>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="credit-card-limit">Limite (R$)</Label>
          <Input
            id="credit-card-limit"
            type="number"
            min={0}
            step="0.01"
            placeholder="Ex.: 5000.00"
            autoComplete="off"
            {...register('limit')}
          />
        </div>
      </FormSectionLayout>

      <FormSectionLayout
        title="Aparência"
        description="Cor e ícone usados para identificar o cartão na listagem."
        showDivider={isEditing}
      >
        <div className="space-y-1.5">
          <Label htmlFor="credit-card-color">Cor</Label>
          <Controller
            control={control}
            name="color"
            render={({ field }) => <ColorInput id="credit-card-color" value={field.value} onChange={field.onChange} />}
          />
          {errors.color?.message ? <FormErrorMessage>{String(errors.color.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="credit-card-icon">Ícone</Label>
          <Controller
            control={control}
            name="icon"
            render={({ field }) => <IconCombobox id="credit-card-icon" value={field.value} onChange={field.onChange} />}
          />
        </div>
      </FormSectionLayout>

      {isEditing ? (
        <FormSectionLayout
          title="Status"
          description="Reative um cartão desativado marcando esta opção."
          showDivider={false}
        >
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Checkbox
                  id="credit-card-is-active"
                  checked={field.value ?? true}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              )}
            />
            <Label htmlFor="credit-card-is-active" className="cursor-pointer font-normal">
              Cartão ativo
            </Label>
          </div>
        </FormSectionLayout>
      ) : null}

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            <X className="size-4" />
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Criar cartão'}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </form>
  );
}
