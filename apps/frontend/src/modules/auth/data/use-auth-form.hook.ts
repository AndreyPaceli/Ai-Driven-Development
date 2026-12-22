'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { v } from '@/shared/components/form/validator';
import { useAuth } from './auth.context';
import { loginUser, registerUser, resolveAuthErrorMessage } from './auth.api';
import { loginSchema, type LoginFormData } from './login.schema';
import { registerSchema, type RegisterFormData } from './register.schema';

/**
 * Fluxo de REGISTRO: chama a API pública de registro; em sucesso, mostra o
 * toaster e limpa o formulário.
 */
export function useRegisterForm() {
  const form = useForm<RegisterFormData>({
    resolver: v.resolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', avatarUrl: '' },
  });

  const onSubmit = form.handleSubmit(async (data) => {
    try {
      await registerUser(data);
      toast.success('Cadastro realizado com sucesso!');
      form.reset();
    } catch (error) {
      toast.error(resolveAuthErrorMessage(error));
    }
  });

  return { form, onSubmit };
}

/**
 * Fluxo de LOGIN: chama a API real (`POST /auth/login`); em sucesso, grava a
 * sessão via `useAuth().login`, mostra o toaster e redireciona para
 * `/dashboard`. Em falha (email inexistente OU senha errada), mostra uma
 * mensagem genérica — `resolveAuthErrorMessage` traduz `USER_INVALID_CREDENTIALS`
 * sem indicar qual dos dois campos está incorreto.
 */
export function useLoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const form = useForm<LoginFormData>({
    resolver: v.resolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = form.handleSubmit(async (data) => {
    try {
      const { accessToken, user } = await loginUser(data);
      login(user, accessToken);
      toast.success('Login realizado com sucesso!');
      router.push('/dashboard');
    } catch (error) {
      toast.error(resolveAuthErrorMessage(error));
    }
  });

  return { form, onSubmit };
}
