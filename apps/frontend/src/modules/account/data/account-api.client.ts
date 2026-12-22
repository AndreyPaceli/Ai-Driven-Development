import type { PaginatedResultDTO } from '@poupig/shared';
import { getErrorMessage } from '@/shared/i18n';
import { getCookie } from '@/shared/lib/cookie.util';
import type { AccountTypeValue } from './account.schema';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

/**
 * Chave do cookie onde o token JWT é gravado pelo `auth.context` (`AuthProvider`)
 * no login — mesma fonte usada em toda a aplicação, para não ter dois lugares
 * divergentes guardando a sessão.
 */
const TOKEN_COOKIE_KEY = 'poupig.token';

export function getStoredToken(): string | null {
  return getCookie(TOKEN_COOKIE_KEY);
}

export type AccountPayload = {
  name: string;
  description?: string;
  type: AccountTypeValue;
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
};

export type AccountDTO = {
  id: string;
  userId: string;
  name: string;
  description?: string;
  type: AccountTypeValue;
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  color?: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AccountIdResponse = {
  id: string;
};

export type ListAccountsParams = {
  page: number;
  pageSize: number;
};

/**
 * Envelope de erro padrão da API do backend (Poupig), mesmo formato de `auth`.
 * Ex.: `{ statusCode: 409, error, message: ['ACCOUNT_DUPLICATE_NAME'], ... }`
 */
export type ApiErrorEnvelope = {
  statusCode: number;
  error: string;
  message: string[];
  path: string;
  timestamp: string;
};

/**
 * Erro tipado da API de contas. Carrega o statusCode e os códigos de erro
 * (`message[]`) para que a UI possa traduzi-los via i18n (`getErrorMessage`).
 */
export class AccountApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly codes: string[],
  ) {
    super(codes.join(', '));
    this.name = 'AccountApiError';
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
    throw new AccountApiError(response.status, extractCodes(body, 'DEFAULT_API_ERROR'));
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
    throw new AccountApiError(0, ['DEFAULT_API_ERROR']);
  }

  return handleResponse<T>(response);
}

/**
 * `GET /accounts?page=X&pageSize=Y` — lista paginada das contas (ativas e
 * inativas) do usuário autenticado. Retorna o envelope `{ data, meta }`
 * diretamente do backend (mesmo padrão de `listCreditCards`).
 */
export function listAccounts({ page, pageSize }: ListAccountsParams): Promise<PaginatedResultDTO<AccountDTO>> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return request<PaginatedResultDTO<AccountDTO>>(`/accounts?${query.toString()}`, { method: 'GET' });
}

/** `POST /accounts` — cria uma nova conta para o usuário autenticado. */
export function createAccount(payload: AccountPayload): Promise<AccountIdResponse> {
  return request<AccountIdResponse>('/accounts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** `PUT /accounts/:id` — atualiza (ou reativa, via `isActive: true`) uma conta existente. */
export function updateAccount(id: string, payload: AccountPayload): Promise<AccountIdResponse> {
  return request<AccountIdResponse>(`/accounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** `DELETE /accounts/:id` — remove permanentemente (hard delete) uma conta existente. */
export function deleteAccount(id: string): Promise<void> {
  return request<void>(`/accounts/${id}`, { method: 'DELETE' });
}

/**
 * Converte um erro (idealmente `AccountApiError`) numa mensagem legível em
 * PT-BR, traduzindo os códigos conhecidos (ex.: `ACCOUNT_DUPLICATE_NAME`,
 * `ACCOUNT_FORBIDDEN`, `ACCOUNT_NOT_FOUND`) via dicionário i18n compartilhado.
 */
export function resolveAccountErrorMessage(error: unknown): string {
  if (error instanceof AccountApiError) {
    return getErrorMessage({ errors: error.codes });
  }
  return getErrorMessage(error);
}
