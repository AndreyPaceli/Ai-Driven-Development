import { Id, Result } from '@poupig/shared';
import {
  CreditCardBrand,
  CreditCardErrors,
  RemoveCreditCardUseCase,
  SaveCreditCardUseCase,
} from '../../src/credit-card';
import { InMemoryCreditCardRepository } from '../mock/in-memory-credit-card.repository';

const userId = '11111111-1111-1111-1111-111111111111';
const otherUserId = '22222222-2222-2222-2222-222222222222';

function makeSut() {
  const creditCardRepository = new InMemoryCreditCardRepository();
  const saveUseCase = new SaveCreditCardUseCase(creditCardRepository);
  const removeUseCase = new RemoveCreditCardUseCase(creditCardRepository);
  return { saveUseCase, removeUseCase, creditCardRepository };
}

describe('RemoveCreditCardUseCase', () => {
  it('permanently removes a credit card owned by the authenticated user', async () => {
    const { saveUseCase, removeUseCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();
    await saveUseCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    const result = await removeUseCase.execute({ id, userId });

    expect(result.isOk).toBe(true);
    expect(creditCardRepository.items.has(id)).toBe(false);
  });

  it('fails when the credit card does not exist', async () => {
    const { removeUseCase } = makeSut();

    const result = await removeUseCase.execute({ id: Id.createUUID(), userId });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(CreditCardErrors.NOT_FOUND);
  });

  it('fails when the credit card belongs to a different user and keeps it untouched', async () => {
    const { saveUseCase, removeUseCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();
    await saveUseCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    const result = await removeUseCase.execute({ id, userId: otherUserId });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(CreditCardErrors.FORBIDDEN);
    expect(creditCardRepository.items.has(id)).toBe(true);
  });

  it('does not report a repository failure as "not found"', async () => {
    const { removeUseCase, creditCardRepository } = makeSut();
    jest.spyOn(creditCardRepository, 'findById').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await removeUseCase.execute({ id: Id.createUUID(), userId });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
  });
});
