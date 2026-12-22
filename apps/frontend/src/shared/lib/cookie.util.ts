/**
 * Helpers nativos de cookie (sem lib externa), usados como fonte única de
 * verdade da sessão no client: `auth.context.tsx` grava/lê `poupig.token` e
 * `poupig.user`; `account-api.client.ts` (e qualquer outro client de API)
 * apenas lê `poupig.token` a partir daqui, para não duplicar o parse.
 *
 * SSR-safe: cada função verifica `typeof document === 'undefined'` antes de
 * tocar em `document.cookie`.
 */

/** `Secure` só em HTTPS: em `http://localhost` o navegador poderia descartar o cookie. */
function secureFlag(): string {
  return window.location.protocol === 'https:' ? '; Secure' : '';
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const match = document.cookie.match(new RegExp(`(?:^|; )${encodeURIComponent(name)}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCookie(name: string, value: string, days: number): void {
  if (typeof document === 'undefined') {
    return;
  }

  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax${secureFlag()}`;
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.cookie = `${encodeURIComponent(name)}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax${secureFlag()}`;
}
