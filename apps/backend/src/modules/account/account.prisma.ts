import { Injectable } from '@nestjs/common';
import {
  Id,
  PaginatedInputDTO,
  PaginatedResultDTO,
  Result,
  TransactionContext,
} from '@poupig/shared';
import {
  Account,
  AccountDTO,
  AccountErrors,
  AccountRepository,
  AccountType,
  FindAccountsByUserIdQuery,
} from '@poupig/account';
import type { Account as AccountRecord, Prisma } from '@prisma/client';
import { prismaResult } from '../../db/prisma-result';
import {
  PrismaService,
  PrismaTransactionContext,
} from '../../db/prisma.service';

type PrismaClientLike = Prisma.TransactionClient;

@Injectable()
export class AccountPrisma implements AccountRepository {
  /**
   * Paginated CQRS read query, exposed as a public typed property on the same adapter
   * (mirrors the pattern requested for `AccountRepository` + `FindAccountsByUserIdQuery`
   * coexisting in one class, and `CreditCardPrisma.findCreditCardsByUserId`), so the
   * controller can call `this.accountPrisma.findAccountsByUserId.execute(userId, { page, pageSize })`
   * without a use case.
   */
  readonly findAccountsByUserId: FindAccountsByUserIdQuery;

  constructor(private readonly prisma: PrismaService) {
    this.findAccountsByUserId = {
      execute: (userId: string, pagination: PaginatedInputDTO) =>
        this._findAccountsByUserId(userId, pagination),
    };
  }

  async create(
    account: Account,
    tx?: TransactionContext,
  ): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).account.create({
          data: this.fromDomain(account),
        });
      },
      { unique: AccountErrors.DUPLICATE_NAME },
    );
  }

  async update(
    account: Account,
    tx?: TransactionContext,
  ): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).account.update({
          where: { id: account.id },
          data: this.fromDomain(account),
        });
      },
      {
        unique: AccountErrors.DUPLICATE_NAME,
        notFound: AccountErrors.NOT_FOUND,
      },
    );
  }

  async findById(id: string): Promise<Result<Account>> {
    if (Id.tryCreate(id).isFailure) {
      return Result.fail(AccountErrors.NOT_FOUND);
    }

    const lookup = await prismaResult(() =>
      this.prisma.client.account.findUnique({ where: { id } }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(AccountErrors.NOT_FOUND);
    }

    return this.toDomain(record);
  }

  async findByUserIdAndName(
    userId: string,
    name: string,
  ): Promise<Result<Account>> {
    // Without this, Prisma would drop the undefined filter and match any record of the user.
    if (!name?.trim()) {
      return Result.fail(AccountErrors.NOT_FOUND);
    }

    const lookup = await prismaResult(() =>
      this.prisma.client.account.findFirst({
        where: { userId, name: name.trim() },
      }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(AccountErrors.NOT_FOUND);
    }

    return this.toDomain(record);
  }

  /**
   * Physical removal. Used by `RemoveAccountUseCase` for the user-initiated,
   * irreversible "excluir" action. Deactivating an account without removing it
   * (`isActive = false`) is a separate concern, handled by `SaveAccountUseCase`
   * via `update`, never this method.
   */
  async delete(id: string, tx?: TransactionContext): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).account.delete({ where: { id } });
      },
      { notFound: AccountErrors.NOT_FOUND },
    );
  }

  private async _findAccountsByUserId(
    userId: string,
    pagination: PaginatedInputDTO,
  ): Promise<Result<PaginatedResultDTO<AccountDTO>>> {
    const { page, pageSize } = pagination;
    const skip = (page - 1) * pageSize;

    const lookup = await prismaResult(() =>
      Promise.all([
        this.prisma.client.account.findMany({
          where: { userId },
          orderBy: { createdAt: 'asc' },
          skip,
          take: pageSize,
        }),
        this.prisma.client.account.count({ where: { userId } }),
      ]),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const [records, total] = lookup.instance;
    const dtos = records.map((record) => this.toDTO(record));

    return Result.ok({
      data: dtos,
      meta: {
        page,
        pageSize,
        total,
        // At least 1 so a caller can always render a page indicator, even for an
        // empty list (mirrors "page 1 of 1, no results" rather than "page 1 of 0").
        totalPages: total === 0 ? 1 : Math.ceil(total / pageSize),
      },
    });
  }

  private toDomain(record: AccountRecord): Result<Account> {
    return Account.tryCreate({
      id: record.id,
      userId: record.userId,
      name: record.name,
      description: record.description ?? undefined,
      type: record.type as AccountType,
      accountNumber: record.accountNumber ?? undefined,
      agency: record.agency ?? undefined,
      financialInstitution: record.financialInstitution ?? undefined,
      color: record.color ?? undefined,
      icon: record.icon ?? undefined,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      deletedAt: record.deletedAt,
    });
  }

  private toDTO(record: AccountRecord): AccountDTO {
    return {
      id: record.id,
      userId: record.userId,
      name: record.name,
      description: record.description ?? undefined,
      type: record.type as AccountType,
      accountNumber: record.accountNumber ?? undefined,
      agency: record.agency ?? undefined,
      financialInstitution: record.financialInstitution ?? undefined,
      color: record.color ?? undefined,
      icon: record.icon ?? undefined,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  private fromDomain(account: Account): Prisma.AccountUncheckedCreateInput {
    return {
      id: account.id,
      userId: account.userId,
      name: account.name,
      description: account.description ?? null,
      type: account.type,
      accountNumber: account.accountNumber ?? null,
      agency: account.agency ?? null,
      financialInstitution: account.financialInstitution ?? null,
      color: account.color ?? null,
      icon: account.icon ?? null,
      isActive: account.isActive,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
      deletedAt: account.deletedAt,
    };
  }

  private client(tx?: TransactionContext): PrismaClientLike {
    const ctx = tx as PrismaTransactionContext | undefined;
    return ctx?.client ?? this.prisma.client;
  }
}
