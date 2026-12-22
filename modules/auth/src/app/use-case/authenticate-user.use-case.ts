import { Result, UseCase } from '@poupig/shared';
import { PasswordCryptoProvider, PasswordRepository } from '../../password';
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
 * Authenticates a registered user by email + password.
 *
 * Flow (each step short-circuits on the first failure):
 * 1. find the user by email
 * 2. find the password linked to that user
 * 3. compare the given plain password against the stored hash
 * 4. return the user's public data (never the password/hash)
 *
 * Security note: every failure path (email not found, password not found,
 * comparison error, wrong password) returns the exact same
 * `UserErrors.INVALID_CREDENTIALS` result. `UserErrors.NOT_FOUND` is
 * intentionally never used here — revealing "email not found" vs "wrong
 * password" would allow enumerating which emails are registered.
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
      return Result.fail(UserErrors.INVALID_CREDENTIALS);
    }
    const user = userResult.instance;

    const passwordResult = await this.passwordRepository.findByUserId(user.id);
    if (passwordResult.isFailure) {
      return Result.fail(UserErrors.INVALID_CREDENTIALS);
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
}
