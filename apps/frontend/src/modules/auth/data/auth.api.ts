import { getErrorMessage } from '@/shared/i18n';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  avatarUrl?: string;
};

export type RegisterResponse = {
  id: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginResponse = {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
};

/**
 * Envelope de erro padrão da API do backend (Poupig).
 * Ex.: `{ statusCode: 409, error, message: ['USER_EMAIL_ALREADY_EXISTS'], ... }`
 */
export type ApiErrorEnvelope = {
  statusCode: number;
  error: string;
  message: string[];
  path: string;
  timestamp: string;
};

/**
 * Erro tipado da API de autenticação. Carrega o statusCode e os códigos de erro
 * (`message[]`) para que a UI possa traduzi-los via i18n (`getErrorMessage`).
 */
export class AuthApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly codes: string[],
  ) {
    super(codes.join(', '));
    this.name = 'AuthApiError';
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

/**
 * Registra um novo usuário no backend (`POST /auth/register`, público).
 * Em falha, lança `AuthApiError` com os códigos vindos do envelope.
 */
export async function registerUser(payload: RegisterPayload): Promise<RegisterResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Falha de rede / servidor fora do ar.
    throw new AuthApiError(0, ['DEFAULT_API_ERROR']);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new AuthApiError(response.status, extractCodes(body, 'DEFAULT_API_ERROR'));
  }

  return (await response.json()) as RegisterResponse;
}

/**
 * Autentica um usuário já registrado (`POST /auth/login`, público). Em falha
 * (email inexistente OU senha errada — sempre o mesmo código de erro,
 * `USER_INVALID_CREDENTIALS`), lança `AuthApiError`.
 */
export async function loginUser(payload: LoginPayload): Promise<LoginResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Falha de rede / servidor fora do ar.
    throw new AuthApiError(0, ['DEFAULT_API_ERROR']);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new AuthApiError(response.status, extractCodes(body, 'DEFAULT_API_ERROR'));
  }

  return (await response.json()) as LoginResponse;
}

/**
 * Converte um erro (idealmente `AuthApiError`) numa mensagem legível em PT-BR,
 * traduzindo os códigos conhecidos (ex.: `USER_EMAIL_ALREADY_EXISTS`,
 * `INVALID_EMAIL`, `WEAK_PASSWORD`) via dicionário i18n compartilhado.
 */
export function resolveAuthErrorMessage(error: unknown): string {
  if (error instanceof AuthApiError) {
    return getErrorMessage({ errors: error.codes });
  }
  return getErrorMessage(error);
}
