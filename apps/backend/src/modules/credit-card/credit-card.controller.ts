import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Id, PaginatedResultDTO, Result } from '@poupig/shared';
import {
  CreditCardBrand,
  CreditCardDTO,
  CreditCardErrors,
  RemoveCreditCardUseCase,
  SaveCreditCardUseCase,
} from '@poupig/credit-card';
import { CurrentUser } from '../../shared/decorators';
import { failureToException } from '../../shared/errors';
import { CreditCardPrisma } from './credit-card.prisma';

interface SaveCreditCardBody {
  name: string;
  description?: string;
  brand: CreditCardBrand;
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;
const MAX_PAGE = 1_000_000;

@Controller('credit-cards')
export class CreditCardController {
  constructor(private readonly creditCardPrisma: CreditCardPrisma) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() body: SaveCreditCardBody,
    @CurrentUser('id') userId: string,
  ): Promise<{ id: string }> {
    const useCase = new SaveCreditCardUseCase(this.creditCardPrisma);

    const result = await useCase.execute({
      id: Id.create().value,
      userId,
      name: body?.name,
      description: body?.description,
      brand: body?.brand,
      lastFourDigits: body?.lastFourDigits,
      closingDay: body?.closingDay,
      dueDay: body?.dueDay,
      limit: body?.limit,
      color: body?.color,
      icon: body?.icon,
    });

    if (result.isFailure) {
      throw this.toHttpException(result);
    }

    return { id: result.instance.id };
  }

  @Get()
  async list(
    @Query('page') pageQuery: string | undefined,
    @Query('pageSize') pageSizeQuery: string | undefined,
    @CurrentUser('id') userId: string,
  ): Promise<PaginatedResultDTO<CreditCardDTO>> {
    const page = Math.min(
      this.parsePositiveInt(pageQuery, DEFAULT_PAGE),
      MAX_PAGE,
    );
    const pageSize = this.parsePositiveInt(pageSizeQuery, DEFAULT_PAGE_SIZE);

    if (pageSize > MAX_PAGE_SIZE) {
      throw new BadRequestException(['CREDIT_CARD_PAGE_SIZE_TOO_LARGE']);
    }

    const result = await this.creditCardPrisma.findCreditCardsByUserId.execute(
      userId,
      { page, pageSize },
    );

    if (result.isFailure) {
      throw this.toHttpException(result);
    }

    return result.instance;
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() body: SaveCreditCardBody,
    @CurrentUser('id') userId: string,
  ): Promise<{ id: string }> {
    // `SaveCreditCardUseCase` treats "id not found" as a creation flow (by design,
    // it powers both POST and PUT). For PUT specifically the id always comes
    // from the route param (never server-generated), so an unknown id here
    // must fail with 404 instead of silently creating a record at that id
    // (same fix applied in `account-management`).
    const existing = await this.creditCardPrisma.findById(id);
    if (existing.isFailure) {
      throw this.toHttpException(existing);
    }

    const useCase = new SaveCreditCardUseCase(this.creditCardPrisma);

    const result = await useCase.execute({
      id,
      userId,
      name: body?.name,
      description: body?.description,
      brand: body?.brand,
      lastFourDigits: body?.lastFourDigits,
      closingDay: body?.closingDay,
      dueDay: body?.dueDay,
      limit: body?.limit,
      color: body?.color,
      icon: body?.icon,
      isActive: body?.isActive,
    });

    if (result.isFailure) {
      throw this.toHttpException(result);
    }

    return { id: result.instance.id };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<void> {
    const useCase = new RemoveCreditCardUseCase(this.creditCardPrisma);

    const result = await useCase.execute({ id, userId });

    if (result.isFailure) {
      throw this.toHttpException(result);
    }
  }

  private parsePositiveInt(
    value: string | undefined,
    fallback: number,
  ): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
      return fallback;
    }
    return parsed;
  }

  private toHttpException(result: Result<unknown>): Error {
    const errors = result.errors ?? [];

    if (errors.includes(CreditCardErrors.NOT_FOUND)) {
      return new NotFoundException(errors);
    }
    if (errors.includes(CreditCardErrors.FORBIDDEN)) {
      return new ForbiddenException(errors);
    }
    if (errors.includes(CreditCardErrors.DUPLICATE_NAME)) {
      return new ConflictException(errors);
    }
    return failureToException(errors);
  }
}
