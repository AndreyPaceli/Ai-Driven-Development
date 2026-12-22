import { Injectable } from '@nestjs/common';
import { Result } from '@poupig/shared';
import { PasswordCryptoProvider } from '@poupig/auth';
import * as bcrypt from 'bcryptjs';

/**
 * bcrypt implementation of the domain `PasswordCryptoProvider`.
 *
 * Uses `bcryptjs` (pure JS, drop-in for `bcrypt`) so it works in environments
 * where the native bcrypt build / postinstall is blocked. Produces a standard
 * bcrypt hash ($2b$NN$...) compatible with the shared `EncryptedPassword` VO.
 */
@Injectable()
export class BcryptPasswordCryptoProvider implements PasswordCryptoProvider {
  private static readonly SALT_ROUNDS = 10;

  async encrypt(plain: string): Promise<Result<string>> {
    return Result.tryAsync(() =>
      bcrypt.hash(plain, BcryptPasswordCryptoProvider.SALT_ROUNDS),
    );
  }

  async compare(plain: string, encrypted: string): Promise<Result<boolean>> {
    return Result.tryAsync(() => bcrypt.compare(plain, encrypted));
  }
}
