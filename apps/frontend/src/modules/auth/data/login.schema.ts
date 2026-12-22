import { Email, Password } from '@poupig/shared';
import { v } from '@/shared/components/form/validator';

/**
 * Schema de validação do fluxo de LOGIN.
 *
 * Validamos apenas o formato — `email` válido e `password` preenchida —
 * antes de chamar `POST /auth/login`. Usamos `Password` (não vazio) em vez de
 * `StrongPassword`: não é papel do login reimpor a política de senha forte,
 * que é responsabilidade do registro.
 */
export const loginSchema = v.defineObject({
  email: Email,
  password: Password,
});

export type LoginFormData = v.infer<typeof loginSchema>;
