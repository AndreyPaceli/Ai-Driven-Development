import { DayOfMonth, Description, HexColor, Text } from '@poupig/shared';
import { v, type ValueObjectClass, type VOResult } from '@/shared/components/form/validator';

/**
 * Os 7 valores de `CreditCardBrand` (mesmo enum do domínio, `modules/credit-card`).
 * Mantido aqui como literal de string (não importa o enum do domínio) porque o
 * frontend não depende de `@poupig/credit-card` — apenas do contrato HTTP
 * (mesma decisão de `ACCOUNT_TYPE_VALUES` em `account.schema.ts`).
 */
export const CREDIT_CARD_BRAND_VALUES = [
  'VISA',
  'MASTERCARD',
  'ELO',
  'AMEX',
  'HIPERCARD',
  'DINERS',
  'OTHER',
] as const;

export type CreditCardBrandValue = (typeof CREDIT_CARD_BRAND_VALUES)[number];

/** Rótulos em PT-BR usados no select do formulário e na listagem. */
export const CREDIT_CARD_BRAND_LABELS: Record<CreditCardBrandValue, string> = {
  VISA: 'Visa',
  MASTERCARD: 'Mastercard',
  ELO: 'Elo',
  AMEX: 'American Express',
  HIPERCARD: 'Hipercard',
  DINERS: 'Diners Club',
  OTHER: 'Outro',
};

const CREDIT_CARD_BRAND_INVALID = 'CREDIT_CARD_BRAND_INVALID';

/**
 * `brand` é um enum fechado (sem VO pronta em `@poupig/shared`, mesma decisão
 * do domínio — ver `modules/credit-card/src/credit-card/model/credit-card.entity.ts`,
 * método `tryCreateBrand`). Adaptado ao formato `{ tryCreate(value) }` exigido
 * pelo validador compartilhado (`v.defineObject`), mesmo padrão de `AccountTypeVO`.
 */
export const CreditCardBrandVO: ValueObjectClass<CreditCardBrandValue> = {
  tryCreate(value): VOResult<CreditCardBrandValue> {
    if (typeof value === 'string' && (CREDIT_CARD_BRAND_VALUES as readonly string[]).includes(value)) {
      return { isFailure: false, isOk: true, instance: { value: value as CreditCardBrandValue } };
    }

    return { isFailure: true, isOk: false, errors: [CREDIT_CARD_BRAND_INVALID] };
  },
};

const LAST_FOUR_DIGITS_REGEX = /^\d{4}$/;
const CREDIT_CARD_LAST_FOUR_DIGITS_INVALID = 'CREDIT_CARD_LAST_FOUR_DIGITS_INVALID';

/**
 * `lastFourDigits` não tem VO genérico equivalente em `@poupig/shared` (formato
 * bem específico: exatamente 4 dígitos numéricos, não é o número completo do
 * cartão — mesma decisão do `credit-card.entity.ts`, método
 * `tryCreateLastFourDigits`). Adaptado localmente ao formato `{ tryCreate }`
 * para reaproveitar o mesmo `v.resolver` dos demais campos.
 */
export const LastFourDigitsVO: ValueObjectClass<string> = {
  tryCreate(value): VOResult<string> {
    if (typeof value === 'string' && LAST_FOUR_DIGITS_REGEX.test(value.trim())) {
      return { isFailure: false, isOk: true, instance: { value: value.trim() } };
    }

    return { isFailure: true, isOk: false, errors: [CREDIT_CARD_LAST_FOUR_DIGITS_INVALID] };
  },
};

/**
 * Schema de validação do cartão de crédito (criação e edição).
 *
 * `closingDay`/`dueDay` reaproveitam `DayOfMonth` diretamente de `@poupig/shared`
 * (já valida inteiro 1–31, mesmo VO usado no domínio) — ao contrário de
 * `lastFourDigits`/`brand`, não precisam de adaptador local. `limit` e `icon`
 * ficam de fora (sem VO/regra de formato exigida aqui — `limit` é convertido de
 * reais para centavos manualmente em `use-credit-card-form.hook.ts`, mesmo
 * espírito de `accountNumber`/`icon` em `account.schema.ts`) e são geridos via
 * `register`/`Controller` comuns do `react-hook-form`. `isActive` também não
 * entra aqui: só existe no fluxo de edição e é tratado como campo controlado
 * simples (`Checkbox`) fora do schema.
 */
export const creditCardSchema = v.defineObject({
  name: { vo: Text, config: { minLength: 1, maxLength: 120 } },
  brand: CreditCardBrandVO,
  closingDay: DayOfMonth,
  dueDay: DayOfMonth,
  description: { vo: Description, optional: true },
  lastFourDigits: { vo: LastFourDigitsVO, optional: true },
  color: { vo: HexColor, optional: true },
});

export type CreditCardFormData = v.infer<typeof creditCardSchema>;
