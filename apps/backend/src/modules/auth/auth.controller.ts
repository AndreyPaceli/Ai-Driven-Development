import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticateUserUseCase, CreateUserUseCase, UserErrors } from '@poupig/auth';
import { Public } from '../../shared/decorators';
import { PrismaService } from '../../db/prisma.service';
import { BcryptPasswordCryptoProvider } from './bcrypt-password-crypto.provider';
import { PasswordPrisma } from './password.prisma';
import { UserPrisma } from './user.prisma';

interface RegisterUserBody {
  name: string;
  email: string;
  password: string;
  avatarUrl?: string;
}

interface LoginUserBody {
  email: string;
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly userRepository: UserPrisma,
    private readonly passwordRepository: PasswordPrisma,
    private readonly passwordCryptoProvider: BcryptPasswordCryptoProvider,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() body: RegisterUserBody): Promise<{ id: string }> {
    const useCase = new CreateUserUseCase(
      this.userRepository,
      this.passwordRepository,
      this.passwordCryptoProvider,
      this.prisma,
    );

    const result = await useCase.execute({
      name: body?.name,
      email: body?.email,
      password: body?.password,
      avatarUrl: body?.avatarUrl,
    });

    if (result.isFailure) {
      const errors = result.errors ?? [];
      if (errors.includes(UserErrors.EMAIL_ALREADY_EXISTS)) {
        throw new ConflictException(errors);
      }
      throw new BadRequestException(errors);
    }

    return { id: result.instance.id };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: LoginUserBody): Promise<{
    accessToken: string;
    user: { id: string; name: string; email: string; avatarUrl?: string };
  }> {
    const useCase = new AuthenticateUserUseCase(
      this.userRepository,
      this.passwordRepository,
      this.passwordCryptoProvider,
    );

    const result = await useCase.execute({
      email: body?.email,
      password: body?.password,
    });

    if (result.isFailure) {
      // AuthenticateUserUseCase only ever fails with UserErrors.INVALID_CREDENTIALS
      // (email not found, password not found, or wrong password all map to the
      // same code, so the client can never tell which one it was).
      throw new UnauthorizedException(result.errors ?? [UserErrors.INVALID_CREDENTIALS]);
    }

    const accessToken = this.jwtService.sign({
      sub: result.instance.id,
      name: result.instance.name,
      email: result.instance.email,
    });

    return {
      accessToken,
      user: {
        id: result.instance.id,
        name: result.instance.name,
        email: result.instance.email,
        avatarUrl: result.instance.avatarUrl,
      },
    };
  }
}
