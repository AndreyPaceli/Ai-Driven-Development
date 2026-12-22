import { Result, StrongPassword, TransactionManager, UseCase } from '@poupig/shared';
import { Password, PasswordCryptoProvider, PasswordRepository } from '../../password';
import { User, UserErrors, UserRepository } from '../../user';

export interface CreateUserIn {
  name: string;
  email: string;
  password: string;
  avatarUrl?: string;
}

export interface CreateUserOut {
  id: string;
}

/**
 * Orchestrates the atomic creation of a `user` and its `password`.
 *
 * Flow (each step short-circuits on the first `Result` failure):
 * 1. ensure the email is not already registered
 * 2. validate name + email (via the User entity / shared VOs)
 * 3. validate the strong-password policy on the plain password
 * 4. encrypt the plain password
 * 5. build the `password` entity from the resulting hash
 * 6. persist `user` and `password` inside a single transaction
 */
export class CreateUserUseCase implements UseCase<CreateUserIn, CreateUserOut> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordRepository: PasswordRepository,
    private readonly passwordCryptoProvider: PasswordCryptoProvider,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(data: CreateUserIn): Promise<Result<CreateUserOut>> {
    const existing = await this.userRepository.findByEmail(data.email);
    if (existing.isOk) {
      return Result.fail(UserErrors.EMAIL_ALREADY_EXISTS);
    }
    if (!existing.errors.includes(UserErrors.NOT_FOUND)) {
      return existing.withFail;
    }

    const userResult = User.tryCreate({
      name: data.name,
      email: data.email,
      avatarUrl: data.avatarUrl?.trim() || undefined,
    });
    if (userResult.isFailure) {
      return userResult.withFail;
    }
    const user = userResult.instance;

    const strongPassword = StrongPassword.tryCreate(data.password);
    if (strongPassword.isFailure) {
      return strongPassword.withFail;
    }

    const encrypted = await this.passwordCryptoProvider.encrypt(strongPassword.instance.value);
    if (encrypted.isFailure) {
      return encrypted.withFail;
    }

    const passwordResult = Password.tryCreate({ value: encrypted.instance });
    if (passwordResult.isFailure) {
      return passwordResult.withFail;
    }
    const password = passwordResult.instance;

    const persisted = await Result.tryAsync(async () => {
      await this.transactionManager.runInTransaction(async (tx) => {
        const createUser = await this.userRepository.create(user, tx);
        createUser.validator.throwsIfFailed();

        const createPassword = await this.passwordRepository.create(password, user.id, tx);
        createPassword.validator.throwsIfFailed();
      });
    });
    if (persisted.isFailure) {
      return persisted.withFail;
    }

    return Result.ok({ id: user.id });
  }
}
