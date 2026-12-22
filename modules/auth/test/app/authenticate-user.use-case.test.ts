import { Result } from '@poupig/shared';
import { AuthenticateUserUseCase, CreateUserUseCase } from '../../src/app';
import { UserErrors } from '../../src/user';
import { FakePasswordCryptoProvider } from '../mock/fake-password-crypto.provider';
import { FakeTransactionManager } from '../mock/fake-transaction.manager';
import { InMemoryPasswordRepository } from '../mock/in-memory-password.repository';
import { InMemoryUserRepository } from '../mock/in-memory-user.repository';

interface Sut {
  useCase: AuthenticateUserUseCase;
  userRepository: InMemoryUserRepository;
  passwordRepository: InMemoryPasswordRepository;
  cryptoProvider: FakePasswordCryptoProvider;
}

function makeSut(): Sut {
  const userRepository = new InMemoryUserRepository();
  const passwordRepository = new InMemoryPasswordRepository();
  const cryptoProvider = new FakePasswordCryptoProvider();

  const useCase = new AuthenticateUserUseCase(userRepository, passwordRepository, cryptoProvider);

  return { useCase, userRepository, passwordRepository, cryptoProvider };
}

const validInput = {
  name: 'Ada Lovelace',
  email: 'ada@poupig.dev',
  password: '#Senha123',
};

/**
 * Registers a user through `CreateUserUseCase`, sharing the same in-memory
 * repositories/crypto provider used by the `AuthenticateUserUseCase` under
 * test, so the stored password hash is one `FakePasswordCryptoProvider.compare`
 * can actually resolve.
 */
async function registerUser(
  userRepository: InMemoryUserRepository,
  passwordRepository: InMemoryPasswordRepository,
  cryptoProvider: FakePasswordCryptoProvider,
): Promise<void> {
  const transactionManager = new FakeTransactionManager(userRepository, passwordRepository);
  const createUserUseCase = new CreateUserUseCase(
    userRepository,
    passwordRepository,
    cryptoProvider,
    transactionManager,
  );
  const result = await createUserUseCase.execute(validInput);
  expect(result.isOk).toBe(true);
}

describe('AuthenticateUserUseCase', () => {
  it('authenticates a registered user with the correct password', async () => {
    const { useCase, userRepository, passwordRepository, cryptoProvider } = makeSut();
    await registerUser(userRepository, passwordRepository, cryptoProvider);

    const result = await useCase.execute({
      email: validInput.email,
      password: validInput.password,
    });

    expect(result.isOk).toBe(true);
    expect(result.instance).toEqual({
      id: expect.any(String),
      name: validInput.name,
      email: validInput.email,
      avatarUrl: undefined,
    });
    // Never leak the password/hash in the use case output.
    expect(result.instance).not.toHaveProperty('password');
  });

  it('fails with INVALID_CREDENTIALS when the email is not registered', async () => {
    const { useCase } = makeSut();

    const result = await useCase.execute({
      email: 'unknown@poupig.dev',
      password: validInput.password,
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(UserErrors.INVALID_CREDENTIALS);
  });

  it('fails with INVALID_CREDENTIALS when the password is wrong', async () => {
    const { useCase, userRepository, passwordRepository, cryptoProvider } = makeSut();
    await registerUser(userRepository, passwordRepository, cryptoProvider);

    const result = await useCase.execute({
      email: validInput.email,
      password: 'wrong-password',
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(UserErrors.INVALID_CREDENTIALS);
  });

  it('never returns UserErrors.NOT_FOUND and never distinguishes email vs password failures', async () => {
    const { useCase, userRepository, passwordRepository, cryptoProvider } = makeSut();
    await registerUser(userRepository, passwordRepository, cryptoProvider);

    const wrongEmail = await useCase.execute({
      email: 'unknown@poupig.dev',
      password: validInput.password,
    });
    const wrongPassword = await useCase.execute({
      email: validInput.email,
      password: 'wrong-password',
    });

    expect(wrongEmail.isFailure).toBe(true);
    expect(wrongPassword.isFailure).toBe(true);
    expect(wrongEmail.errors).not.toContain(UserErrors.NOT_FOUND);
    expect(wrongPassword.errors).not.toContain(UserErrors.NOT_FOUND);
    // Both failure scenarios must be indistinguishable: same error code.
    expect(wrongEmail.errors).toEqual(wrongPassword.errors);
    expect(wrongEmail.errors).toContain(UserErrors.INVALID_CREDENTIALS);
  });

  it('fails with INVALID_CREDENTIALS when the password lookup fails', async () => {
    const { useCase, userRepository, passwordRepository, cryptoProvider } = makeSut();
    await registerUser(userRepository, passwordRepository, cryptoProvider);
    passwordRepository.failOnFindByUserId = true;

    const result = await useCase.execute({
      email: validInput.email,
      password: validInput.password,
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(UserErrors.INVALID_CREDENTIALS);
  });

  it('runs the password comparison even when the email is not registered', async () => {
    const { useCase, cryptoProvider } = makeSut();
    const compare = jest.spyOn(cryptoProvider, 'compare');

    const result = await useCase.execute({ email: 'ninguem@poupig.dev', password: 'x' });

    expect(result.errors).toEqual([UserErrors.INVALID_CREDENTIALS]);
    expect(compare).toHaveBeenCalledTimes(1);
  });

  it('does not report a repository failure as invalid credentials', async () => {
    const { useCase, userRepository } = makeSut();
    jest.spyOn(userRepository, 'findByEmail').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await useCase.execute({ email: validInput.email, password: validInput.password });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
  });
});
