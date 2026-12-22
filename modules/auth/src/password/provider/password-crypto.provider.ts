import { Result } from '@poupig/shared';

export interface PasswordCryptoProvider {
  /**
   * Encrypts a plain password, returning the resulting hash.
   */
  encrypt(plain: string): Promise<Result<string>>;

  /**
   * Compares a plain password against a stored hash.
   */
  compare(plain: string, encrypted: string): Promise<Result<boolean>>;
}
