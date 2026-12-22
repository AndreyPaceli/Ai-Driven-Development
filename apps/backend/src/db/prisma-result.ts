import { Logger } from '@nestjs/common';
import { Result } from '@poupig/shared';
import { Prisma } from '@prisma/client';

export const DATABASE_ERROR = 'DATABASE_ERROR';

const logger = new Logger('Prisma');

interface KnownErrors {
  /** Domain code for a unique constraint violation (P2002). */
  unique?: string;
  /** Domain code for a record that no longer exists (P2025). */
  notFound?: string;
}

/**
 * Runs a Prisma operation and never lets the raw driver message (table names,
 * columns, host) reach the domain or the client: known failures become domain
 * codes, everything else is logged here and becomes `DATABASE_ERROR`.
 */
export async function prismaResult<T>(
  operation: () => Promise<T>,
  known: KnownErrors = {},
): Promise<Result<T>> {
  try {
    return Result.ok(await operation());
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002' && known.unique) {
        return Result.fail(known.unique);
      }
      if (error.code === 'P2025' && known.notFound) {
        return Result.fail(known.notFound);
      }
    }

    logger.error(
      error instanceof Error ? (error.stack ?? error.message) : error,
    );
    return Result.fail(DATABASE_ERROR);
  }
}
