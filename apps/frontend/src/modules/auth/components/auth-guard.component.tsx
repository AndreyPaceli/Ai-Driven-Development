'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../data/auth.context';

const LOGIN_ROUTE = '/join';

/**
 * Protege as rotas privadas. A leitura da sessão (`useAuth`) é síncrona no
 * client (cookie via `document.cookie`), mas no server (SSR) `document` não
 * existe — o servidor sempre "vê" `isAuthenticated = false`. Se decidíssemos
 * o que renderizar direto a partir de `isAuthenticated`, um usuário realmente
 * autenticado teria a primeira renderização do client (hidratação)
 * divergindo da árvore enviada pelo servidor (erro de hydration mismatch).
 *
 * Por isso o gate usa `hasMounted`: tanto o servidor quanto a primeira
 * renderização do client SEMPRE retornam `null` (idêntico, sem mismatch).
 * Só depois de montado (`useEffect`, que só roda no client, após a
 * hidratação) é que decidimos entre mostrar os children ou redirecionar —
 * nesse ponto `isAuthenticated` já reflete o cookie real, então não há risco
 * do redirect disparar incorretamente por causa do gate em si.
 */
export function AuthGuardComponent({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (hasMounted && !isAuthenticated) {
      router.push(LOGIN_ROUTE);
    }
  }, [hasMounted, isAuthenticated, router]);

  if (!hasMounted || !isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
