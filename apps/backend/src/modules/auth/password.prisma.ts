import { Injectable } from '@nestjs/common';
import { Result, TransactionContext } from '@poupig/shared';
import { Password, PasswordErrors, PasswordRepository } from '@poupig/auth';
import type { Prisma, Password as PasswordRecord } from '@prisma/client';
import { prismaResult } from '../../db/prisma-result';
import {
  PrismaService,
  PrismaTransactionContext,
} from '../../db/prisma.service';

type PrismaClientLike = Prisma.TransactionClient;

@Injectable()
export class PasswordPrisma implements PasswordRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    password: Password,
    userId: string,
    tx?: TransactionContext,
  ): Promise<Result<void>> {
    return prismaResult(async () => {
      await this.client(tx).password.create({
        data: this.fromDomain(password, userId),
      });
    });
  }

  async findByUserId(userId: string): Promise<Result<Password>> {
    const lookup = await prismaResult(() =>
      this.prisma.client.password.findUnique({ where: { userId } }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(PasswordErrors.NOT_FOUND);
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
