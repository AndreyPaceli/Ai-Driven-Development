import { PaginatedInputDTO, PaginatedResultDTO, Result } from '@poupig/shared';
import { CreditCardDTO } from '../dto';

/**
 * Paginated CQRS read query — unlike `FindAccountsByUserIdQuery` (a plain array), this
 * is the first consumer of `PaginatedInputDTO`/`PaginatedResultDTO` from `@poupig/shared`,
 * per the explicit pagination requirement of this change (see design.md).
 */
export interface FindCreditCardsByUserIdQuery {
  execute(userId: string, pagination: PaginatedInputDTO): Promise<Result<PaginatedResultDTO<CreditCardDTO>>>;
}
