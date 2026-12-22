import { ConfigService } from '@nestjs/config';

const PLACEHOLDER = 'YOUR_SECRET_HERE';
const MIN_LENGTH = 32;

/**
 * There is no default on purpose: with a known secret anyone could forge a
 * token for any user, so the app refuses to start without a real one.
 */
export function getJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET')?.trim();

  if (!secret || secret === PLACEHOLDER || secret.length < MIN_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to a random value with at least ${MIN_LENGTH} characters.`,
    );
  }

  return secret;
}
