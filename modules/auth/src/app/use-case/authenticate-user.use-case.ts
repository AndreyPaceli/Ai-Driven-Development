import { Result, UseCase } from '@poupig/shared';
import { PasswordCryptoProvider, PasswordErrors, PasswordRepository } from '../../password';
import { UserErrors, UserRepository } from '../../user';

export interface AuthenticateUserIn {
  email: string;
  password: string;
}

export interface AuthenticateUserOut {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

/**
 * Valid bcrypt hash (cost 10) of a random value nobody knows. Compared when there is
 * no user/password, so the response takes as long as a wrong password would.
 */
const DUMMY_HASH = '$2b$10$FWxVuTd8uCNkCOR43DLJAOPsts.vaiN6Xh4XUUhRJMuKQnvaTfofC';

/**
 * Authenticates a registered user by email + password.
 *
 * Flow (each step short-circuits on the first failure):
 * 1. find the user by email
 * 2. find the password linked to that user
 * 3. compare the given plain password against the stored hash
 * 4. return the user's public data (never the password/hash)
 *
 * Security note: every credential failure (email not found, password not found,
 * comparison error, wrong password) returns the exact same
 * `UserErrors.INVALID_CREDENTIALS` result. `UserErrors.NOT_FOUND` is
 * intentionally never used here — revealing "email not found" vs "wrong
 * password" would allow enumerating which emails are registered. An infrastructure
 * failure is propagated as is: it says nothing about the credentials.
 */
export class AuthenticateUserUseCase implements UseCase<AuthenticateUserIn, AuthenticateUserOut> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordRepository: PasswordRepository,
    private readonly passwordCryptoProvider: PasswordCryptoProvider,
  ) {}

  async execute(data: AuthenticateUserIn): Promise<Result<AuthenticateUserOut>> {
    const userResult = await this.userRepository.findByEmail(data.email);
    if (userResult.isFailure) {
      return userResult.errors.includes(UserErrors.NOT_FOUND)
        ? this.rejectInConstantTime(data.password)
        : userResult.withFail;
    }
    const user = userResult.instance;

    const passwordResult = await this.passwordRepository.findByUserId(user.id);
    if (passwordResult.isFailure) {
      return passwordResult.errors.includes(PasswordErrors.NOT_FOUND)
        ? this.rejectInConstantTime(data.password)
        : passwordResult.withFail;
    }
    const password = passwordResult.instance;

    const comparison = await this.passwordCryptoProvider.compare(data.password, password.value);
    if (comparison.isFailure || !comparison.instance) {
      return Result.fail(UserErrors.INVALID_CREDENTIALS);
    }

    return Result.ok({
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    });
  }

  private async rejectInConstantTime(password: string): Promise<Result<AuthenticateUserOut>> {
    await this.passwordCryptoProvider.compare(password, DUMMY_HASH);
    return Result.fail(UserErrors.INVALID_CREDENTIALS);
  }
}
