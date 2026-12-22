import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AppLogo } from '@/shared/components/branding/app-logo.component';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { AuthFormComponent } from '@/modules/auth';

/**
 * Tela de autenticação (rota `/join`).
 *
 * Renderiza o `AuthFormComponent` com os fluxos de registrar e entrar.
 */
export default function AuthPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black px-6 text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.16),transparent_45%)]" />

      <Card className="relative w-full max-w-md border-white/10 bg-zinc-950/80 p-8 backdrop-blur-xl">
        <div className="flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-6 text-center">
            <AppLogo size="lg" priority />

            <div className="space-y-1">
              <h1 className="text-2xl font-semibold">Bem-vindo ao Poupig</h1>
              <p className="text-sm text-muted-foreground">Crie sua conta ou entre para continuar.</p>
            </div>
          </div>

          <AuthFormComponent />

          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="size-4" />
              Voltar
            </Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
