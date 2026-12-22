import type { PaginatedResultDTO } from '@poupig/shared';
import { getErrorMessage } from '@/shared/i18n';
import { getCookie } from '@/shared/lib/cookie.util';
import type { CreditCardBrandValue } from './credit-card.schema';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

/**
 * Chave do cookie onde o token JWT é gravado pelo `auth.context` (`AuthProvider`)
 * no login — mesma fonte usada em toda a aplicação (ver `account-api.client.ts`).
 */
const TOKEN_COOKIE_KEY = 'poupig.token';

export function getStoredToken(): string | null {
  return getCookie(TOKEN_COOKIE_KEY);
}

export type CreditCardPayload = {
  name: string;
  description?: string;
  brand: CreditCardBrandValue;
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive?: boolean;
};

export type CreditCardDTO = {
  id: string;
  userId: string;
  name: string;
  description?: string;
  brand: CreditCardBrandValue;
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreditCardIdResponse = {
  id: string;
};

export type ListCreditCardsParams = {
  page: number;
  pageSize: number;
};

/**
 * Envelope de erro padrão da API do backend (Poupig), mesmo formato de `account`.
 * Ex.: `{ statusCode: 409, error, message: ['CREDIT_CARD_DUPLICATE_NAME'], ... }`
 */
export type ApiErrorEnvelope = {
  statusCode: number;
  error: string;
  message: string[];
  path: string;
  timestamp: string;
};

/**
 * Erro tipado da API de cartões. Carrega o statusCode e os códigos de erro
 * (`message[]`) para que a UI possa traduzi-los via i18n (`getErrorMessage`).
 */
export class CreditCardApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly codes: string[],
  ) {
    super(codes.join(', '));
    this.name = 'CreditCardApiError';
  }
}

function extractCodes(payload: unknown, fallback: string): string[] {
  if (payload && typeof payload === 'object') {
    const message = (payload as Partial<ApiErrorEnvelope>).message as unknown;
    if (Array.isArray(message) && message.length > 0) {
      return message.filter((code): code is string => typeof code === 'string');
    }
    if (typeof message === 'string' && message.length > 0) {
      return [message];
    }
  }
  return [fallback];
}

function buildHeaders(): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getStoredToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new CreditCardApiError(response.status, extractCodes(body, 'DEFAULT_API_ERROR'));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...buildHeaders(), ...init?.headers },
    });
  } catch {
    // Falha de rede / servidor fora do ar.
    throw new CreditCardApiError(0, ['DEFAULT_API_ERROR']);
  }

  return handleResponse<T>(response);
}

/**
 * `GET /credit-cards?page=X&pageSize=Y` — lista paginada dos cartões (ativos e
 * inativos) do usuário autenticado. Diferente de `listAccounts` (não paginado):
 * retorna o envelope `{ data, meta }` diretamente do backend.
 */
export function listCreditCards({ page, pageSize }: ListCreditCardsParams): Promise<PaginatedResultDTO<CreditCardDTO>> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return request<PaginatedResultDTO<CreditCardDTO>>(`/credit-cards?${query.toString()}`, { method: 'GET' });
}

/** `POST /credit-cards` — cria um novo cartão para o usuário autenticado. */
export function createCreditCard(payload: CreditCardPayload): Promise<CreditCardIdResponse> {
  return request<CreditCardIdResponse>('/credit-cards', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** `PUT /credit-cards/:id` — atualiza (ou reativa, via `isActive: true`) um cartão existente. */
export function updateCreditCard(id: string, payload: CreditCardPayload): Promise<CreditCardIdResponse> {
  return request<CreditCardIdResponse>(`/credit-cards/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** `DELETE /credit-cards/:id` — remove permanentemente (hard delete) um cartão existente. */
export function deleteCreditCard(id: string): Promise<void> {
  return request<void>(`/credit-cards/${id}`, { method: 'DELETE' });
}

/**
 * Converte um erro (idealmente `CreditCardApiError`) numa mensagem legível em
 * PT-BR, traduzindo os códigos conhecidos (ex.: `CREDIT_CARD_DUPLICATE_NAME`,
 * `CREDIT_CARD_FORBIDDEN`, `CREDIT_CARD_NOT_FOUND`) via dicionário i18n
 * compartilhado.
 */
export function resolveCreditCardErrorMessage(error: unknown): string {
  if (error instanceof CreditCardApiError) {
    return getErrorMessage({ errors: error.codes });
  }
  return getErrorMessage(error);
}
