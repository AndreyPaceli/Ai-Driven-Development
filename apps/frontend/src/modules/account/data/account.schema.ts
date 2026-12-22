import { Description, HexColor, Text } from '@poupig/shared';
import { v, type ValueObjectClass, type VOResult } from '@/shared/components/form/validator';

/**
 * Os 5 valores de `AccountType` (mesmo enum do domínio, `modules/account`).
 * Mantido aqui como literal de string (não importa o enum do domínio) porque o
 * frontend não depende de `@poupig/account` — apenas do contrato HTTP.
 */
export const ACCOUNT_TYPE_VALUES = ['CHECKING', 'SAVINGS', 'CASH', 'INVESTMENT', 'OTHER'] as const;

export type AccountTypeValue = (typeof ACCOUNT_TYPE_VALUES)[number];

/** Rótulos em PT-BR usados no select do formulário e na listagem. */
export const ACCOUNT_TYPE_LABELS: Record<AccountTypeValue, string> = {
  CHECKING: 'Conta Corrente',
  SAVINGS: 'Poupança',
  CASH: 'Dinheiro Físico',
  INVESTMENT: 'Investimento',
  OTHER: 'Outro',
};

const ACCOUNT_TYPE_INVALID = 'ACCOUNT_TYPE_INVALID';

/**
 * `type` é um enum fechado (sem VO pronta em `@poupig/shared`, mesma decisão do
 * domínio — ver `modules/account/src/account/model/account.entity.ts`). O
 * validador compartilhado (`v.defineObject`) só aceita campos no formato
 * `{ tryCreate(value, config?) }`, então este objeto adapta a checagem do enum
 * a essa forma para que `type` seja validado pelo mesmo `v.resolver` dos
 * demais campos, sem misturar dois sistemas de validação no mesmo formulário.
 */
export const AccountTypeVO: ValueObjectClass<AccountTypeValue> = {
  tryCreate(value): VOResult<AccountTypeValue> {
    if (typeof value === 'string' && (ACCOUNT_TYPE_VALUES as readonly string[]).includes(value)) {
      return { isFailure: false, isOk: true, instance: { value: value as AccountTypeValue } };
    }

    return { isFailure: true, isOk: false, errors: [ACCOUNT_TYPE_INVALID] };
  },
};

/**
 * Schema de validação da conta (criação e edição).
 *
 * `accountNumber`, `agency`, `financialInstitution` e `icon` ficam de fora
 * (sem VO, sem regra de formato conhecida — decisão registrada no
 * `design.md` da mudança `account-management`) e são geridos via
 * `register`/`Controller` comuns do `react-hook-form`. `isActive` também não
 * entra aqui: só existe no fluxo de edição e é tratado como campo controlado
 * simples (`Checkbox`) fora do schema.
 */
export const accountSchema = v.defineObject({
  name: { vo: Text, config: { minLength: 1, maxLength: 120 } },
  type: AccountTypeVO,
  description: { vo: Description, optional: true },
  color: { vo: HexColor, optional: true },
});

export type AccountFormData = v.infer<typeof accountSchema>;
