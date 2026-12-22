'use client';

import { ArrowRight } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { FormErrorMessage } from '@/shared/components/ui/form-error-message';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import { useLoginForm, useRegisterForm } from '../data';

/**
 * Formulário de autenticação da rota `/join`, com os fluxos de REGISTRAR e
 * ENTRAR em abas. Ambos os fluxos chamam a API real (`auth.api.ts`).
 */
export function AuthFormComponent() {
  return (
    <Tabs defaultValue="register" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="register">Criar conta</TabsTrigger>
        <TabsTrigger value="login">Entrar</TabsTrigger>
      </TabsList>

      <TabsContent value="register" className="mt-6">
        <RegisterFormFields />
      </TabsContent>

      <TabsContent value="login" className="mt-6">
        <LoginFormFields />
      </TabsContent>
    </Tabs>
  );
}

function RegisterFormFields() {
  const { form, onSubmit } = useRegisterForm();
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 text-left" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="register-name">Nome completo</Label>
        <Input id="register-name" placeholder="Nome e sobrenome" autoComplete="name" {...register('name')} />
        {errors.name?.message ? <FormErrorMessage>{String(errors.name.message)}</FormErrorMessage> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-email">E-mail</Label>
        <Input
          id="register-email"
          type="email"
          placeholder="voce@email.com"
          autoComplete="email"
          {...register('email')}
        />
        {errors.email?.message ? <FormErrorMessage>{String(errors.email.message)}</FormErrorMessage> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-password">Senha</Label>
        <Input
          id="register-password"
          type="password"
          placeholder="Mín. 8 caracteres, com maiúscula, número e símbolo"
          autoComplete="new-password"
          {...register('password')}
        />
        {errors.password?.message ? <FormErrorMessage>{String(errors.password.message)}</FormErrorMessage> : null}
      </div>

      <Button type="submit" disabled={isSubmitting} className="mt-2">
        {isSubmitting ? 'Criando conta...' : 'Criar conta'}
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}

function LoginFormFields() {
  const { form, onSubmit } = useLoginForm();
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 text-left" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="login-email">E-mail</Label>
        <Input id="login-email" type="email" placeholder="voce@email.com" autoComplete="email" {...register('email')} />
        {errors.email?.message ? <FormErrorMessage>{String(errors.email.message)}</FormErrorMessage> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="login-password">Senha</Label>
        <Input
          id="login-password"
          type="password"
          placeholder="Sua senha"
          autoComplete="current-password"
          {...register('password')}
        />
        {errors.password?.message ? <FormErrorMessage>{String(errors.password.message)}</FormErrorMessage> : null}
      </div>

      <Button type="submit" disabled={isSubmitting} className="mt-2">
        {isSubmitting ? 'Entrando...' : 'Entrar'}
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
