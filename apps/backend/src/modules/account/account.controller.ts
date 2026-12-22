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
  AccountDTO,
  AccountErrors,
  AccountType,
  RemoveAccountUseCase,
  SaveAccountUseCase,
} from '@poupig/account';
import { CurrentUser } from '../../shared/decorators';
import { failureToException } from '../../shared/errors';
import { AccountPrisma } from './account.prisma';

interface SaveAccountBody {
  name: string;
  description?: string;
  type: AccountType;
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;
const MAX_PAGE = 1_000_000;

@Controller('accounts')
export class AccountController {
  constructor(private readonly accountPrisma: AccountPrisma) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() body: SaveAccountBody,
    @CurrentUser('id') userId: string,
  ): Promise<{ id: string }> {
    const useCase = new SaveAccountUseCase(this.accountPrisma);

    const result = await useCase.execute({
      id: Id.create().value,
      userId,
      name: body?.name,
      description: body?.description,
      type: body?.type,
      accountNumber: body?.accountNumber,
      agency: body?.agency,
      financialInstitution: body?.financialInstitution,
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
  ): Promise<PaginatedResultDTO<AccountDTO>> {
    const page = Math.min(
      this.parsePositiveInt(pageQuery, DEFAULT_PAGE),
      MAX_PAGE,
    );
    const pageSize = this.parsePositiveInt(pageSizeQuery, DEFAULT_PAGE_SIZE);

    if (pageSize > MAX_PAGE_SIZE) {
      throw new BadRequestException(['ACCOUNT_PAGE_SIZE_TOO_LARGE']);
    }

    const result = await this.accountPrisma.findAccountsByUserId.execute(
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
    @Body() body: SaveAccountBody,
    @CurrentUser('id') userId: string,
  ): Promise<{ id: string }> {
    // `SaveAccountUseCase` treats "id not found" as a creation flow (by design,
    // it powers both POST and PUT). For PUT specifically the id always comes
    // from the route param (never server-generated), so an unknown id here
    // must fail with 404 instead of silently creating a record at that id.
    const existing = await this.accountPrisma.findById(id);
    if (existing.isFailure) {
      throw this.toHttpException(existing);
    }

    const useCase = new SaveAccountUseCase(this.accountPrisma);

    const result = await useCase.execute({
      id,
      userId,
      name: body?.name,
      description: body?.description,
      type: body?.type,
      accountNumber: body?.accountNumber,
      agency: body?.agency,
      financialInstitution: body?.financialInstitution,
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
    const useCase = new RemoveAccountUseCase(this.accountPrisma);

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

    if (errors.includes(AccountErrors.NOT_FOUND)) {
      return new NotFoundException(errors);
    }
    if (errors.includes(AccountErrors.FORBIDDEN)) {
      return new ForbiddenException(errors);
    }
    if (errors.includes(AccountErrors.DUPLICATE_NAME)) {
      return new ConflictException(errors);
    }
    return failureToException(errors);
  }
}
