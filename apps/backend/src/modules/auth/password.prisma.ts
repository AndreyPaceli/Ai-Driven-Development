import { Injectable } from '@nestjs/common';
import { Result, TransactionContext } from '@poupig/shared';
import { Password, PasswordRepository } from '@poupig/auth';
import type { Prisma, Password as PasswordRecord } from '@prisma/client';
import { PrismaService, PrismaTransactionContext } from '../../db/prisma.service';

type PrismaClientLike = Prisma.TransactionClient;

// Generic "not found" code for this adapter. This never leaks to the client:
// AuthenticateUserUseCase converts any failure here into UserErrors.INVALID_CREDENTIALS
// before it reaches the controller.
const PASSWORD_NOT_FOUND = 'PASSWORD_NOT_FOUND';

@Injectable()
export class PasswordPrisma implements PasswordRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    password: Password,
    userId: string,
    tx?: TransactionContext,
  ): Promise<Result<void>> {
    return Result.tryAsync(async () => {
      await this.client(tx).password.create({
        data: this.fromDomain(password, userId),
      });
    });
  }

  async findByUserId(userId: string): Promise<Result<Password>> {
    const lookup = await Result.tryAsync(() =>
      this.prisma.client.password.findUnique({ where: { userId } }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(PASSWORD_NOT_FOUND);
    }

    return this.toDomain(record);
  }

  private toDomain(record: PasswordRecord): Result<Password> {
    return Password.tryCreate({
      id: record.id,
      value: record.value,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      deletedAt: record.deletedAt,
    });
  }

  private fromDomain(
    password: Password,
    userId: string,
  ): Prisma.PasswordUncheckedCreateInput {
    return {
      id: password.id,
      value: password.value,
      userId,
      createdAt: password.createdAt,
      updatedAt: password.updatedAt,
      deletedAt: password.deletedAt,
    };
  }

  private client(tx?: TransactionContext): PrismaClientLike {
    const ctx = tx as PrismaTransactionContext | undefined;
    return ctx?.client ?? this.prisma.client;
  }
}
