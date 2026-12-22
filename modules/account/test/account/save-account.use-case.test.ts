import { Id, Result } from '@poupig/shared';
import { Account, AccountErrors, AccountType, SaveAccountUseCase } from '../../src/account';
import { InMemoryAccountRepository } from '../mock/in-memory-account.repository';

const userId = '11111111-1111-1111-1111-111111111111';
const otherUserId = '22222222-2222-2222-2222-222222222222';

function makeSut() {
  const accountRepository = new InMemoryAccountRepository();
  const useCase = new SaveAccountUseCase(accountRepository);
  return { useCase, accountRepository };
}

describe('SaveAccountUseCase', () => {
  it('creates a new account when the id does not exist yet', async () => {
    const { useCase, accountRepository } = makeSut();
    const id = Id.createUUID();

    const result = await useCase.execute({
      id,
      userId,
      name: 'Conta Corrente Nubank',
      type: AccountType.CHECKING,
    });

    expect(result.isOk).toBe(true);
    expect(result.instance.id).toBe(id);
    expect(accountRepository.items.size).toBe(1);
    expect(accountRepository.items.get(id)!.isActive).toBe(true);
  });

  it('fails to create with a name that is already used by the same user', async () => {
    const { useCase, accountRepository } = makeSut();

    const first = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: 'Conta Corrente',
      type: AccountType.CHECKING,
    });
    expect(first.isOk).toBe(true);

    const second = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: 'Conta Corrente',
      type: AccountType.SAVINGS,
    });

    expect(second.isFailure).toBe(true);
    expect(second.errors).toContain(AccountErrors.DUPLICATE_NAME);
    expect(accountRepository.items.size).toBe(1);
  });

  it('updates an existing account owned by the same user', async () => {
    const { useCase, accountRepository } = makeSut();
    const id = Id.createUUID();

    await useCase.execute({
      id,
      userId,
      name: 'Conta Corrente',
      type: AccountType.CHECKING,
    });

    const result = await useCase.execute({
      id,
      userId,
      name: 'Conta Corrente Atualizada',
      type: AccountType.CHECKING,
      financialInstitution: 'Itau',
    });

    expect(result.isOk).toBe(true);
    const updated = accountRepository.items.get(id)!;
    expect(updated.name).toBe('Conta Corrente Atualizada');
    expect(updated.financialInstitution).toBe('Itau');
  });

  it('fails to update to a name already used by another account of the same user', async () => {
    const { useCase, accountRepository } = makeSut();
    const idA = Id.createUUID();
    const idB = Id.createUUID();

    await useCase.execute({ id: idA, userId, name: 'Conta A', type: AccountType.CHECKING });
    await useCase.execute({ id: idB, userId, name: 'Conta B', type: AccountType.SAVINGS });

    const result = await useCase.execute({
      id: idB,
      userId,
      name: 'Conta A',
      type: AccountType.SAVINGS,
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(AccountErrors.DUPLICATE_NAME);
    expect(accountRepository.items.get(idB)!.name).toBe('Conta B');
  });

  it('fails to update an account owned by a different user', async () => {
    const { useCase, accountRepository } = makeSut();
    const id = Id.createUUID();

    await useCase.execute({ id, userId, name: 'Conta Corrente', type: AccountType.CHECKING });

    const result = await useCase.execute({
      id,
      userId: otherUserId,
      name: 'Conta Corrente',
      type: AccountType.CHECKING,
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(AccountErrors.FORBIDDEN);
    expect(accountRepository.items.get(id)!.userId).toBe(userId);
  });

  it('fails on invalid input and persists nothing', async () => {
    const { useCase, accountRepository } = makeSut();

    const result = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: '',
      type: AccountType.CHECKING,
    });

    expect(result.isFailure).toBe(true);
    expect(accountRepository.items.size).toBe(0);
  });

  it('does not treat a repository failure on findById as "not found"', async () => {
    const { useCase, accountRepository } = makeSut();
    jest.spyOn(accountRepository, 'findById').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await useCase.execute({ id: Id.createUUID(), userId, name: 'Teste', type: AccountType.CHECKING });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
    expect(accountRepository.items.size).toBe(0);
  });

  it('does not ignore a repository failure on the duplicated name check', async () => {
    const { useCase, accountRepository } = makeSut();
    jest.spyOn(accountRepository, 'findByUserIdAndName').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await useCase.execute({ id: Id.createUUID(), userId, name: 'Teste', type: AccountType.CHECKING });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
    expect(accountRepository.items.size).toBe(0);
  });

  it('refreshes updatedAt and keeps createdAt on update', async () => {
    const { useCase, accountRepository } = makeSut();
    const id = Id.createUUID();
    const old = new Date('2020-01-01T00:00:00Z');
    accountRepository.items.set(
      id,
      Account.create({ id, userId, name: 'Antigo', type: AccountType.CHECKING, createdAt: old, updatedAt: old }),
    );

    const result = await useCase.execute({ id, userId, name: 'Novo', type: AccountType.CHECKING });

    expect(result.isOk).toBe(true);
    expect(accountRepository.items.get(id)!.createdAt).toEqual(old);
    expect(accountRepository.items.get(id)!.updatedAt.getTime()).toBeGreaterThan(old.getTime());
  });
});
