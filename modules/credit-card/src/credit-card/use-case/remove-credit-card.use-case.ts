import { Result, UseCase } from '@poupig/shared';
import { CreditCardErrors } from '../model';
import { CreditCardRepository } from '../provider';

export interface RemoveCreditCardIn {
  id: string;
  userId: string;
}

/**
 * Permanently removes a `credit-card` owned by `userId` (hard delete —
 * `repository.delete`, physical removal). Deactivating a credit card without
 * removing it is a separate concern, handled by `SaveCreditCardUseCase`
 * (`isActive` toggled through the regular update flow); this use case is
 * only for the user-initiated, irreversible "excluir" action.
 */
export class RemoveCreditCardUseCase implements UseCase<RemoveCreditCardIn, void> {
  constructor(private readonly creditCardRepository: CreditCardRepository) {}

  async execute(data: RemoveCreditCardIn): Promise<Result<void>> {
    const existing = await this.creditCardRepository.findById(data.id);
    if (existing.isFailure) {
      return Result.fail(CreditCardErrors.NOT_FOUND);
    }
    const creditCard = existing.instance;

    if (creditCard.userId !== data.userId) {
      return Result.fail(CreditCardErrors.FORBIDDEN);
    }

    const removed = await this.creditCardRepository.delete(creditCard.id);
    if (removed.isFailure) {
      return removed.withFail;
    }

    return Result.ok();
  }
}
