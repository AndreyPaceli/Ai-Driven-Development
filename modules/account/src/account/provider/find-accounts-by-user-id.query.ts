import { PaginatedInputDTO, PaginatedResultDTO, Result } from '@poupig/shared';
import { AccountDTO } from '../dto';

/**
 * Paginated CQRS read query — mirrors `FindCreditCardsByUserIdQuery`, reusing
 * `PaginatedInputDTO`/`PaginatedResultDTO` from `@poupig/shared`.
 */
export interface FindAccountsByUserIdQuery {
  execute(userId: string, pagination: PaginatedInputDTO): Promise<Result<PaginatedResultDTO<AccountDTO>>>;
}
