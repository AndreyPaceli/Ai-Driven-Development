import { CrudRepository, Result } from '@poupig/shared';
import { CreditCard } from '../model';

export interface CreditCardRepository extends CrudRepository<CreditCard> {
  /**
   * Not part of the generic `CrudRepository` — needed by `SaveCreditCardUseCase` to
   * enforce that a credit card name is unique per user, both on creation and update.
   */
  findByUserIdAndName(userId: string, name: string): Promise<Result<CreditCard>>;
}
