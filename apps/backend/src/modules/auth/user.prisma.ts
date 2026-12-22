import { Injectable } from '@nestjs/common';
import { Result, TransactionContext } from '@poupig/shared';
import { User, UserErrors, UserRepository } from '@poupig/auth';
import type { Prisma, User as UserRecord } from '@prisma/client';
import { prismaResult } from '../../db/prisma-result';
import {
  PrismaService,
  PrismaTransactionContext,
} from '../../db/prisma.service';

type PrismaClientLike = Prisma.TransactionClient;

@Injectable()
export class UserPrisma implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: User, tx?: TransactionContext): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).user.create({ data: this.fromDomain(user) });
      },
      { unique: UserErrors.EMAIL_ALREADY_EXISTS },
    );
  }

  async findByEmail(email: string): Promise<Result<User>> {
    if (typeof email !== 'string') {
      return Result.fail(UserErrors.NOT_FOUND);
    }
    const normalized = email.trim().toLowerCase();

    const lookup = await prismaResult(() =>
      this.prisma.client.user.findUnique({ where: { email: normalized } }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(UserErrors.NOT_FOUND);
    }

    return this.toDomain(record);
  }

  private toDomain(record: UserRecord): Result<User> {
    return User.tryCreate({
      id: record.id,
      name: record.name,
      email: record.email,
      avatarUrl: record.avatarUrl ?? undefined,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      deletedAt: record.deletedAt,
    });
  }

  private fromDomain(user: User): Prisma.UserCreateInput {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      deletedAt: user.deletedAt,
    };
  }

  private client(tx?: TransactionContext): PrismaClientLike {
    const ctx = tx as PrismaTransactionContext | undefined;
    return ctx?.client ?? this.prisma.client;
  }
}
