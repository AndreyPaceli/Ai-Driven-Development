import { Result, UseCase } from '@poupig/shared';
import { CreditCard, CreditCardBrand, CreditCardErrors } from '../model';
import { CreditCardRepository } from '../provider';

export interface SaveCreditCardIn {
  id: string;
  userId: string;
  name: string;
  description?: string;
  brand: CreditCardBrand;
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

export interface SaveCreditCardOut {
  id: string;
}

/**
 * Creates or updates a `credit-card`, decided by whether `data.id` already exists.
 *
 * The `id` is always provided by the caller (the backend controller decides whether it is
 * freshly generated for a `POST` or taken from the route param for a `PUT` — out of scope here).
 *
 * Flow (each step short-circuits on the first `Result` failure):
 * - not found by id -> creation: reject a duplicated name for the same user, then persist.
 * - found by id -> update: reject if the credit card does not belong to `data.userId`, reject a
 *   duplicated name when it is changing, then apply the changes (including `isActive`, to
 *   activate/deactivate/reactivate without deleting) and persist.
 */
export class SaveCreditCardUseCase implements UseCase<SaveCreditCardIn, SaveCreditCardOut> {
  constructor(private readonly creditCardRepository: CreditCardRepository) {}

  async execute(data: SaveCreditCardIn): Promise<Result<SaveCreditCardOut>> {
    const existing = await this.creditCardRepository.findById(data.id);

    if (existing.isFailure) {
      return existing.errors.includes(CreditCardErrors.NOT_FOUND) ? this.create(data) : existing.withFail;
    }

    return this.update(existing.instance, data);
  }

  private async create(data: SaveCreditCardIn): Promise<Result<SaveCreditCardOut>> {
    const duplicate = await this.creditCardRepository.findByUserIdAndName(data.userId, data.name);
    if (duplicate.isOk) {
      return Result.fail(CreditCardErrors.DUPLICATE_NAME);
    }
    if (!duplicate.errors.includes(CreditCardErrors.NOT_FOUND)) {
      return duplicate.withFail;
    }

    const creditCardResult = CreditCard.tryCreate({
      id: data.id,
      userId: data.userId,
      name: data.name,
      description: data.description,
      brand: data.brand,
      lastFourDigits: data.lastFourDigits,
      closingDay: data.closingDay,
      dueDay: data.dueDay,
      limit: data.limit,
      color: data.color,
      icon: data.icon,
      isActive: true,
    });
    if (creditCardResult.isFailure) {
      return creditCardResult.withFail;
    }
    const creditCard = creditCardResult.instance;

    const persisted = await this.creditCardRepository.create(creditCard);
    if (persisted.isFailure) {
      return persisted.withFail;
    }

    return Result.ok({ id: creditCard.id });
  }

  private async update(existing: CreditCard, data: SaveCreditCardIn): Promise<Result<SaveCreditCardOut>> {
    if (existing.userId !== data.userId) {
      return Result.fail(CreditCardErrors.FORBIDDEN);
    }

    const isNameChanging = existing.name !== data.name?.trim();
    if (isNameChanging) {
      const duplicate = await this.creditCardRepository.findByUserIdAndName(data.userId, data.name);
      if (duplicate.isOk && duplicate.instance.id !== existing.id) {
        return Result.fail(CreditCardErrors.DUPLICATE_NAME);
      }
      if (duplicate.isFailure && !duplicate.errors.includes(CreditCardErrors.NOT_FOUND)) {
        return duplicate.withFail;
      }
    }

    const updatedResult = existing.cloneWith({
      name: data.name,
      description: data.description,
      brand: data.brand,
      lastFourDigits: data.lastFourDigits,
      closingDay: data.closingDay,
      dueDay: data.dueDay,
      limit: data.limit,
      color: data.color,
      icon: data.icon,
      isActive: data.isActive ?? existing.isActive,
      updatedAt: new Date(),
    });
    if (updatedResult.isFailure) {
      return updatedResult.withFail;
    }
    const updated = updatedResult.instance;

    const persisted = await this.creditCardRepository.update(updated);
    if (persisted.isFailure) {
      return persisted.withFail;
    }

    return Result.ok({ id: updated.id });
  }
}
