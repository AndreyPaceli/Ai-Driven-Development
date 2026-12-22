import { Injectable } from '@nestjs/common';
import {
  Id,
  PaginatedInputDTO,
  PaginatedResultDTO,
  Result,
  TransactionContext,
} from '@poupig/shared';
import {
  CreditCard,
  CreditCardBrand,
  CreditCardDTO,
  CreditCardErrors,
  CreditCardRepository,
  FindCreditCardsByUserIdQuery,
} from '@poupig/credit-card';
import type { CreditCard as CreditCardRecord, Prisma } from '@prisma/client';
import { prismaResult } from '../../db/prisma-result';
import {
  PrismaService,
  PrismaTransactionContext,
} from '../../db/prisma.service';

type PrismaClientLike = Prisma.TransactionClient;

@Injectable()
export class CreditCardPrisma implements CreditCardRepository {
  /**
   * Paginated CQRS read query, exposed as a public typed property on the same adapter
   * (mirrors `AccountPrisma.findAccountsByUserId`), so the controller can call
   * `this.creditCardPrisma.findCreditCardsByUserId.execute(userId, { page, pageSize })`
   * without a use case.
   */
  readonly findCreditCardsByUserId: FindCreditCardsByUserIdQuery;

  constructor(private readonly prisma: PrismaService) {
    this.findCreditCardsByUserId = {
      execute: (userId: string, pagination: PaginatedInputDTO) =>
        this._findCreditCardsByUserId(userId, pagination),
    };
  }

  async create(
    creditCard: CreditCard,
    tx?: TransactionContext,
  ): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).creditCard.create({
          data: this.fromDomain(creditCard),
        });
      },
      { unique: CreditCardErrors.DUPLICATE_NAME },
    );
  }

  async update(
    creditCard: CreditCard,
    tx?: TransactionContext,
  ): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).creditCard.update({
          where: { id: creditCard.id },
          data: this.fromDomain(creditCard),
        });
      },
      {
        unique: CreditCardErrors.DUPLICATE_NAME,
        notFound: CreditCardErrors.NOT_FOUND,
      },
    );
  }

  async findById(id: string): Promise<Result<CreditCard>> {
    if (Id.tryCreate(id).isFailure) {
      return Result.fail(CreditCardErrors.NOT_FOUND);
    }

    const lookup = await prismaResult(() =>
      this.prisma.client.creditCard.findUnique({ where: { id } }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(CreditCardErrors.NOT_FOUND);
    }

    return this.toDomain(record);
  }

  async findByUserIdAndName(
    userId: string,
    name: string,
  ): Promise<Result<CreditCard>> {
    // Without this, Prisma would drop the undefined filter and match any record of the user.
    if (!name?.trim()) {
      return Result.fail(CreditCardErrors.NOT_FOUND);
    }

    const lookup = await prismaResult(() =>
      this.prisma.client.creditCard.findFirst({
        where: { userId, name: name.trim() },
      }),
    );
    if (lookup.isFailure) {
      return lookup.withFail;
    }

    const record = lookup.instance;
    if (!record) {
      return Result.fail(CreditCardErrors.NOT_FOUND);
    }

    return this.toDomain(record);
  }

  /**
   * Physical removal. Used by `RemoveCreditCardUseCase` for the user-initiated,
   * irreversible "excluir" action. Deactivating a credit card without removing it
   * (`isActive = false`) is a separate concern, handled by `SaveCreditCardUseCase`
   * via `update`, never this method.
   */
  async delete(id: string, tx?: TransactionContext): Promise<Result<void>> {
    return prismaResult(
      async () => {
        await this.client(tx).creditCard.delete({ where: { id } });
      },
      { notFound: CreditCardErrors.NOT_FOUND },
    );
  }

  private async _findCreditCardsByUserId(
    userId: string,
    pagination: PaginatedInputDTO,
  ): Promise<Result<PaginatedResultDTO<CreditCardDTO>>> {
    const { page, pageSize } = pagination;
    const skip = (page - 1) * pageSize;

    const lookup = await prismaResult(() =>
      Promise.all([
        this.prisma.client.creditCard.findMany({
          where: { userId },
          orderBy: { createdAt: 'asc' },
          skip,
          take: pageSize,
        }),
        this.prisma.client.creditCard.count({ where: { userId } }),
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

  private toDomain(record: CreditCardRecord): Result<CreditCard> {
    return CreditCard.tryCreate({
      id: record.id,
      userId: record.userId,
      name: record.name,
      description: record.description ?? undefined,
      brand: record.brand as CreditCardBrand,
      lastFourDigits: record.lastFourDigits ?? undefined,
      closingDay: record.closingDay,
      dueDay: record.dueDay,
      limit: record.limit ?? undefined,
      color: record.color ?? undefined,
      icon: record.icon ?? undefined,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      deletedAt: record.deletedAt,
    });
  }

  private toDTO(record: CreditCardRecord): CreditCardDTO {
    return {
      id: record.id,
      userId: record.userId,
      name: record.name,
      description: record.description ?? undefined,
      brand: record.brand as CreditCardBrand,
      lastFourDigits: record.lastFourDigits ?? undefined,
      closingDay: record.closingDay,
      dueDay: record.dueDay,
      limit: record.limit ?? undefined,
      color: record.color ?? undefined,
      icon: record.icon ?? undefined,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  private fromDomain(
    creditCard: CreditCard,
  ): Prisma.CreditCardUncheckedCreateInput {
    return {
      id: creditCard.id,
      userId: creditCard.userId,
      name: creditCard.name,
      description: creditCard.description ?? null,
      brand: creditCard.brand,
      lastFourDigits: creditCard.lastFourDigits ?? null,
      closingDay: creditCard.closingDay,
      dueDay: creditCard.dueDay,
      limit: creditCard.limit ?? null,
      color: creditCard.color ?? null,
      icon: creditCard.icon ?? null,
      isActive: creditCard.isActive,
      createdAt: creditCard.createdAt,
      updatedAt: creditCard.updatedAt,
      deletedAt: creditCard.deletedAt,
    };
  }

  private client(tx?: TransactionContext): PrismaClientLike {
    const ctx = tx as PrismaTransactionContext | undefined;
    return ctx?.client ?? this.prisma.client;
  }
}
