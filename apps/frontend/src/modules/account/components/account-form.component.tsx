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
import type { AccountDTO } from '../data/account-api.client';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPE_VALUES } from '../data/account.schema';
import { useAccountForm } from '../data/use-account-form.hook';

type AccountFormComponentProps = {
  /** Conta existente: presente = edição, ausente = criação. */
  account?: AccountDTO;
  onSuccess?: () => void;
  onCancel?: () => void;
};

/**
 * Formulário de conta (criação e edição), sem modal — layout via
 * `FormSectionLayout`. O campo `isActive` só aparece no fluxo de edição
 * (não faz sentido desativar uma conta que ainda não existe).
 */
export function AccountFormComponent({ account, onSuccess, onCancel }: AccountFormComponentProps) {
  const { form, onSubmit, isEditing } = useAccountForm({ account, onSuccess });
  const {
    control,
    register,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <FormSectionLayout
        title={isEditing ? 'Editar conta' : 'Nova conta'}
        description="Dados básicos da conta financeira."
      >
        <div className="space-y-1.5">
          <Label htmlFor="account-name">Nome</Label>
          <Input id="account-name" placeholder="Ex.: Nubank" autoComplete="off" {...register('name')} />
          {errors.name?.message ? <FormErrorMessage>{String(errors.name.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-type">Tipo</Label>
          <select
            id="account-type"
            className={cn(
              'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
            {...register('type')}
          >
            <option value="" disabled>
              Selecione um tipo
            </option>
            {ACCOUNT_TYPE_VALUES.map((type) => (
              <option key={type} value={type}>
                {ACCOUNT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
          {errors.type?.message ? <FormErrorMessage>{String(errors.type.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="account-description">Descrição</Label>
          <Textarea id="account-description" placeholder="Descrição opcional" {...register('description')} />
          {errors.description?.message ? (
            <FormErrorMessage>{String(errors.description.message)}</FormErrorMessage>
          ) : null}
        </div>
      </FormSectionLayout>

      <FormSectionLayout
        title="Dados da instituição"
        description="Campos livres, sem validação de formato (opcionais)."
      >
        <div className="space-y-1.5">
          <Label htmlFor="account-financial-institution">Instituição financeira</Label>
          <Input
            id="account-financial-institution"
            placeholder="Ex.: Nu Pagamentos S.A."
            autoComplete="off"
            {...register('financialInstitution')}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-number">Número da conta</Label>
          <Input id="account-number" placeholder="Ex.: 00012345-6" autoComplete="off" {...register('accountNumber')} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-agency">Agência</Label>
          <Input id="account-agency" placeholder="Ex.: 0001" autoComplete="off" {...register('agency')} />
        </div>
      </FormSectionLayout>

      <FormSectionLayout title="Aparência" description="Cor e ícone usados para identificar a conta na listagem." showDivider={isEditing}>
        <div className="space-y-1.5">
          <Label htmlFor="account-color">Cor</Label>
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <ColorInput id="account-color" value={field.value} onChange={field.onChange} />
            )}
          />
          {errors.color?.message ? <FormErrorMessage>{String(errors.color.message)}</FormErrorMessage> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-icon">Ícone</Label>
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <IconCombobox id="account-icon" value={field.value} onChange={field.onChange} />
            )}
          />
        </div>
      </FormSectionLayout>

      {isEditing ? (
        <FormSectionLayout title="Status" description="Reative uma conta desativada marcando esta opção." showDivider={false}>
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Checkbox
                  id="account-is-active"
                  checked={field.value ?? true}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              )}
            />
            <Label htmlFor="account-is-active" className="cursor-pointer font-normal">
              Conta ativa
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
          {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Criar conta'}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </form>
  );
}
