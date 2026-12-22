import { Id, Result } from '@poupig/shared';
import { CreditCard, CreditCardBrand, CreditCardErrors, SaveCreditCardUseCase } from '../../src/credit-card';
import { InMemoryCreditCardRepository } from '../mock/in-memory-credit-card.repository';

const userId = '11111111-1111-1111-1111-111111111111';
const otherUserId = '22222222-2222-2222-2222-222222222222';

function makeSut() {
  const creditCardRepository = new InMemoryCreditCardRepository();
  const useCase = new SaveCreditCardUseCase(creditCardRepository);
  return { useCase, creditCardRepository };
}

describe('SaveCreditCardUseCase', () => {
  it('creates a new credit card when the id does not exist yet', async () => {
    const { useCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();

    const result = await useCase.execute({
      id,
      userId,
      name: 'Nubank Roxinho',
      brand: CreditCardBrand.MASTERCARD,
      closingDay: 10,
      dueDay: 17,
    });

    expect(result.isOk).toBe(true);
    expect(result.instance.id).toBe(id);
    expect(creditCardRepository.items.size).toBe(1);
    expect(creditCardRepository.items.get(id)!.isActive).toBe(true);
  });

  it('fails to create with a name that is already used by the same user', async () => {
    const { useCase, creditCardRepository } = makeSut();

    const first = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });
    expect(first.isOk).toBe(true);

    const second = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.ELO,
      closingDay: 5,
      dueDay: 12,
    });

    expect(second.isFailure).toBe(true);
    expect(second.errors).toContain(CreditCardErrors.DUPLICATE_NAME);
    expect(creditCardRepository.items.size).toBe(1);
  });

  it('updates an existing credit card owned by the same user', async () => {
    const { useCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();

    await useCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    const result = await useCase.execute({
      id,
      userId,
      name: 'Cartao Principal Atualizado',
      brand: CreditCardBrand.VISA,
      closingDay: 8,
      dueDay: 15,
      limit: 300000,
    });

    expect(result.isOk).toBe(true);
    const updated = creditCardRepository.items.get(id)!;
    expect(updated.name).toBe('Cartao Principal Atualizado');
    expect(updated.closingDay).toBe(8);
    expect(updated.dueDay).toBe(15);
    expect(updated.limit).toBe(300000);
  });

  it('toggles isActive on update', async () => {
    const { useCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();

    await useCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    const deactivated = await useCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
      isActive: false,
    });
    expect(deactivated.isOk).toBe(true);
    expect(creditCardRepository.items.get(id)!.isActive).toBe(false);

    const reactivated = await useCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
      isActive: true,
    });
    expect(reactivated.isOk).toBe(true);
    expect(creditCardRepository.items.get(id)!.isActive).toBe(true);
  });

  it('fails to update to a name already used by another credit card of the same user', async () => {
    const { useCase, creditCardRepository } = makeSut();
    const idA = Id.createUUID();
    const idB = Id.createUUID();

    await useCase.execute({
      id: idA,
      userId,
      name: 'Cartao A',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });
    await useCase.execute({ id: idB, userId, name: 'Cartao B', brand: CreditCardBrand.ELO, closingDay: 5, dueDay: 12 });

    const result = await useCase.execute({
      id: idB,
      userId,
      name: 'Cartao A',
      brand: CreditCardBrand.ELO,
      closingDay: 5,
      dueDay: 12,
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(CreditCardErrors.DUPLICATE_NAME);
    expect(creditCardRepository.items.get(idB)!.name).toBe('Cartao B');
  });

  it('fails to update a credit card owned by a different user', async () => {
    const { useCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();

    await useCase.execute({
      id,
      userId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    const result = await useCase.execute({
      id,
      userId: otherUserId,
      name: 'Cartao Principal',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    expect(result.isFailure).toBe(true);
    expect(result.errors).toContain(CreditCardErrors.FORBIDDEN);
    expect(creditCardRepository.items.get(id)!.userId).toBe(userId);
  });

  it('fails on invalid input and persists nothing', async () => {
    const { useCase, creditCardRepository } = makeSut();

    const result = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: '',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    expect(result.isFailure).toBe(true);
    expect(creditCardRepository.items.size).toBe(0);
  });

  it('does not treat a repository failure on findById as "not found"', async () => {
    const { useCase, creditCardRepository } = makeSut();
    jest.spyOn(creditCardRepository, 'findById').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: 'Teste',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
    expect(creditCardRepository.items.size).toBe(0);
  });

  it('does not ignore a repository failure on the duplicated name check', async () => {
    const { useCase, creditCardRepository } = makeSut();
    jest.spyOn(creditCardRepository, 'findByUserIdAndName').mockResolvedValue(Result.fail('DATABASE_ERROR'));

    const result = await useCase.execute({
      id: Id.createUUID(),
      userId,
      name: 'Teste',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    expect(result.errors).toEqual(['DATABASE_ERROR']);
    expect(creditCardRepository.items.size).toBe(0);
  });

  it('refreshes updatedAt and keeps createdAt on update', async () => {
    const { useCase, creditCardRepository } = makeSut();
    const id = Id.createUUID();
    const old = new Date('2020-01-01T00:00:00Z');
    creditCardRepository.items.set(
      id,
      CreditCard.create({
        id,
        userId,
        name: 'Antigo',
        brand: CreditCardBrand.VISA,
        closingDay: 5,
        dueDay: 12,
        createdAt: old,
        updatedAt: old,
      }),
    );

    const result = await useCase.execute({
      id,
      userId,
      name: 'Novo',
      brand: CreditCardBrand.VISA,
      closingDay: 5,
      dueDay: 12,
    });

    expect(result.isOk).toBe(true);
    expect(creditCardRepository.items.get(id)!.createdAt).toEqual(old);
    expect(creditCardRepository.items.get(id)!.updatedAt.getTime()).toBeGreaterThan(old.getTime());
  });
});
