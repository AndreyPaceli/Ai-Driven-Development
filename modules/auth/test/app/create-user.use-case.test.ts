import { EncryptedPassword, Result } from '@poupig/shared';
import { CreateUserUseCase } from '../../src/app';
import { UserErrors } from '../../src/user';
import { FakePasswordCryptoProvider } from '../mock/fake-password-crypto.provider';
import { FakeTransactionManager } from '../mock/fake-transaction.manager';
import { InMemoryPasswordRepository } from '../mock/in-memory-password.repository';
import { InMemoryUserRepository } from '../mock/in-memory-user.repository';

interface Sut {
  useCase: CreateUserUseCase;
  userRepository: InMemoryUserRepository;
  passwordRepository: InMemoryPasswordRepository;
  cryptoProvider: FakePasswordCryptoProvider;
}

function makeSut(): Sut {
  const userRepository = new InMemoryUserRepository();
  const passwordRepository = new InMemoryPasswordRepository();
  const cryptoProvider = new FakePasswordCryptoProvider();
  const transactionManager = new FakeTransactionManager(userRepository, passwordRepository);

  const useCase = new CreateUserUseCase(userRepository, passwordRepository, cryptoProvider, transactionManager);

  return { useCase, userRepository, passwordRepository, cryptoProvider };
}

const validInput = {
  name: 'Ada Lovelace',
  email: 'ada@poupig.dev',
  password: '#Senha123',
};

describe('CreateUserUseCase', () => {
  it('registers a user, encrypting the password and persisting both entities', async () => {
    const { useCase, userRepository, passwordRepository } = makeSut();

    const result = await useCase.execute(validInput);

    expect(result.isOk).toBe(true);
    expect(result.instance.id).toBeDefined();
    expect(userRepository.items.size).toBe(1);
    expect(passwordRepository.items.size).toBe(1);

    const stored = [...passwordRepository.items.values()][0]!;
    expect(stored.userId).toBe(result.instance.id);
    // Stored password must be an encrypted hash, never the plain text.
    expect(stored.password.value).not.toBe(validInput.password);
    expect(EncryptedPassword.isValid(stored.password.value)).toBe(true);
  });

  it('fails when the email is already registered and persists nothing new', async () => {
    const { useCase, userRepository, passwordRepository } = makeSut();

    const first = await useCase.execute(validInput);
    expect(first.isOk).toBe(true);

    const second = await useCase.execute({ ...validInput, name: 'Ada Byron' });

    expect(second.isFailure).toBe(true);
    expect(second.errors).toContain(UserErrors.EMAIL_ALREADY_EXISTS);
    expect(userRepository.items.size).toBe(1);
    expect(passwordRepository.items.size).toBe(1);
  });

  it('fails on an invalid name and persists nothing', async () => {
    const { useCase, userRepository, passwordRepository } = makeSut();

    const result = await useCase.execute({ ...validInput, name: 'Ada' });

    expect(result.isFailure).toBe(true);
    expect(userRepository.items.size).toBe(0);
    expect(passwordRepository.items.size).toBe(0);
  });

  it('fails on an invalid email and persists nothing', async () => {
    const { useCase, userRepository, passwordRepository } = makeSut();

    const result = await useCase.execute({ ...validInput, email: 'not-an-email' });

    expect(result.isFailure).toBe(true);
    expect(userRepository.items.size).toBe(0);
    expect(passwordRepository.items.size).toBe(0);
  });

  it('fails on a weak password without encrypting or persisting', async () => {
    const { useCase, userRepository, passwordRepository, cryptoProvider } = makeSut();
    const encryptSpy = jest.spyOn(cryptoProvider, 'encrypt');

    const result = await useCase.execute({ ...validInput, password: 'weak' });

    expect(result.isFailure).toBe(true);
    expect(encryptSpy).not.toHaveBeenCalled();
    expect(userRepository.items.size).toBe(0);
    expect(passwordRepository.items.size).toBe(0);
  });

  it('rolls back the transaction when the password write fails', async () => {
    const { useCase, userRepository, passwordRepository } = makeSut();
    passwordRepository.failOnCreate = true;

    const result = await useCase.execute(validInput);

    expect(result.isFailure).toBe(true);
    expect(userRepository.items.size).toBe(0);
    expect(passwordRepository.items.size).toBe(0);
  });

  it('rolls back the transaction when the user write fails', async () => {
    const { useCase, userRepository, passwordRepository } = makeSut();
    userRepository.failOnCreate = true;

    const result = await useCase.execute(validInput);

    expect(result.isFailure).toBe(true);
    expect(userRepository.items.size).toBe(0);
    expect(passwordRepository.items.size).toBe(0);
  });

  it('stops when the email lookup fails', async () => {
    const { useCase, userRepository } = makeSut();
    jest.spyOn(userRepository, 'findByEmail').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await useCase.execute(validInput);

    expect(result.errors).toEqual(['DATABASE_ERROR']);
    expect(userRepository.items.size).toBe(0);
  });
});
