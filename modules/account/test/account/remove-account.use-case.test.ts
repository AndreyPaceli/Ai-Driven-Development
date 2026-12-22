import { Id, Result } from '@poupig/shared';
import { AccountErrors, AccountType, RemoveAccountUseCase, SaveAccountUseCase } from '../../src/account';
import { InMemoryAccountRepository } from '../mock/in-memory-account.repository';

const userId = '11111111-1111-1111-1111-111111111111';
const otherUserId = '22222222-2222-2222-2222-222222222222';

function makeSut() {
  const accountRepository = new InMemoryAccountRepository();
  const saveUseCase = new SaveAccountUseCase(accountRepository);
  const removeUseCase = new RemoveAccountUseCase(accountRepository);
  return { saveUseCase, removeUseCase, accountRepository };
}

describe('RemoveAccountUseCase', () => {
  it('permanently removes an account owned by the authenticated user', async () => {
    const { saveUseCase, removeUseCase, accountRepository } = makeSut();
    const id = Id.createUUID();
    await saveUseCase.execute({ id, userId, name: 'Conta Corrente', type: AccountType.CHECKING });

    const result = await removeUseCase.execute({ id, userId });

    expect(result.isOk).toBe(true);
    expect(accountRepository.items.has(id)).toBe(false);
  });

  it('fails when the account does not exist', async () => {
    const { removeUseCase } = makeSut();

    const result = await removeUseCase.execute({ id: Id.createUUID(), userId });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(AccountErrors.NOT_FOUND);
  });

  it('fails when the account belongs to a different user and keeps it untouched', async () => {
    const { saveUseCase, removeUseCase, accountRepository } = makeSut();
    const id = Id.createUUID();
    await saveUseCase.execute({ id, userId, name: 'Conta Corrente', type: AccountType.CHECKING });

    const result = await removeUseCase.execute({ id, userId: otherUserId });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(AccountErrors.FORBIDDEN);
    expect(accountRepository.items.has(id)).toBe(true);
  });

  it('does not report a repository failure as "not found"', async () => {
    const { removeUseCase, accountRepository } = makeSut();
    jest.spyOn(accountRepository, 'findById').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await removeUseCase.execute({ id: Id.createUUID(), userId });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
  });
});
