import { Email, PersonName, StrongPassword, Url } from '@poupig/shared';
import { v } from '@/shared/components/form/validator';

/**
 * Schema de validação do fluxo de REGISTRO.
 *
 * Reutiliza os Value Objects compartilhados (`@poupig/shared`) para manter a
 * validação do front alinhada com o domínio/back:
 * - `name`     → `PersonName` (nome + sobrenome)
 * - `email`    → `Email`
 * - `password` → `StrongPassword` (>=8, maiúscula, minúscula, dígito e símbolo)
 * - `avatarUrl`→ `Url` (opcional)
 */
export const registerSchema = v.defineObject({
  name: PersonName,
  email: Email,
  password: StrongPassword,
  avatarUrl: { vo: Url, optional: true },
});

export type RegisterFormData = v.infer<typeof registerSchema>;
