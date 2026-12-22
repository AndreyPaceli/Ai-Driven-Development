import { Result, TransactionContext } from '@poupig/shared';
import { CreditCard, CreditCardErrors, CreditCardRepository } from '../../src/credit-card';

export class InMemoryCreditCardRepository implements CreditCardRepository {
  readonly items = new Map<string, CreditCard>();
  failOnCreate = false;
  failOnUpdate = false;

  async create(entity: CreditCard, _tx?: TransactionContext): Promise<Result<void>> {
    if (this.failOnCreate) {
      return Result.fail('CREDIT_CARD_CREATE_FAILED');
    }
    this.items.set(entity.id, entity);
    return Result.ok();
  }

  async update(entity: CreditCard, _tx?: TransactionContext): Promise<Result<void>> {
    if (this.failOnUpdate) {
      return Result.fail('CREDIT_CARD_UPDATE_FAILED');
    }
    this.items.set(entity.id, entity);
    return Result.ok();
  }

  async findById(id: string): Promise<Result<CreditCard>> {
    const creditCard = this.items.get(id);
    if (!creditCard) {
      return Result.fail(CreditCardErrors.NOT_FOUND);
    }
    return Result.ok(creditCard);
  }

  async delete(id: string, _tx?: TransactionContext): Promise<Result<void>> {
    this.items.delete(id);
    return Result.ok();
  }

  async findByUserIdAndName(userId: string, name: string): Promise<Result<CreditCard>> {
    const normalized = name.trim();
    for (const creditCard of this.items.values()) {
      if (creditCard.userId === userId && creditCard.name === normalized) {
        return Result.ok(creditCard);
      }
    }
    return Result.fail(CreditCardErrors.NOT_FOUND);
  }
}
