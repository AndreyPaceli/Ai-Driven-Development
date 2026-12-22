import { Result } from '@poupig/shared';
import { PasswordCryptoProvider } from '../../src/password';

/**
 * Deterministic fake for tests. `encrypt` returns a value with a valid bcrypt
 * hash shape (so the Password entity's EncryptedPassword validation passes) and
 * records the plain->hash mapping so `compare` can be exercised.
 */
export class FakePasswordCryptoProvider implements PasswordCryptoProvider {
  private readonly BASE_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
  private readonly plainByHash = new Map<string, string>();
  failOnEncrypt = false;

  async encrypt(plain: string): Promise<Result<string>> {
    if (this.failOnEncrypt) {
      return Result.fail('ENCRYPT_FAILED');
    }
    this.plainByHash.set(this.BASE_HASH, plain);
    return Result.ok(this.BASE_HASH);
  }

  async compare(plain: string, encrypted: string): Promise<Result<boolean>> {
    return Result.ok(this.plainByHash.get(encrypted) === plain);
  }
}
